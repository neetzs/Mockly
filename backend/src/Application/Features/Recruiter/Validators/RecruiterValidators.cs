// backend/src/Application/Features/Recruiter/Validators/RecruiterValidators.cs
using FluentValidation;
using Mockly.Application.Features.Recruiter.DTOs;
using Mockly.Domain.Entities;

namespace Mockly.Application.Features.Recruiter.Validators;

public sealed class CreateJobOpeningRequestValidator : AbstractValidator<CreateJobOpeningRequest>
{
    public CreateJobOpeningRequestValidator()
    {
        // Los máximos coinciden con las columnas de la base (JobOpeningConfiguration).
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("El título es obligatorio.")
            .MaximumLength(200).WithMessage("El título no puede superar los 200 caracteres.");

        RuleFor(x => x.Description)
            .MaximumLength(4000).WithMessage("La descripción no puede superar los 4000 caracteres.");

        // Stop: si la lista falta (null), las reglas siguientes no se evalúan (si no, revientan con NullReference).
        RuleFor(x => x.ChallengeIds)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage("Elegí al menos un reto.")
            .Must(ids => ids.Distinct().Count() == ids.Count)
                .WithMessage("Hay retos repetidos.");

        // El tope cuenta los de la biblioteca más los propios.
        RuleFor(x => x.ChallengeIds.Count + (x.CustomChallenges == null ? 0 : x.CustomChallenges.Count))
            .GreaterThan(0).WithMessage("Elegí o creá al menos un reto.")
            .LessThanOrEqualTo(JobOpening.MaxChallenges)
                .WithMessage($"Una búsqueda puede tener como máximo {JobOpening.MaxChallenges} retos.")
            .OverridePropertyName("Challenges")
            .When(x => x.ChallengeIds != null);

        RuleForEach(x => x.CustomChallenges).SetValidator(new CustomChallengeRequestValidator());
    }
}

public sealed class CustomChallengeRequestValidator : AbstractValidator<CustomChallengeRequest>
{
    public CustomChallengeRequestValidator()
    {
        // Los máximos coinciden con las columnas de la base (TechnicalChallengeConfiguration).
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("El reto necesita un título.")
            .MaximumLength(200).WithMessage("El título del reto no puede superar los 200 caracteres.");

        RuleFor(x => x.Description)
            .NotEmpty().WithMessage("El reto necesita una consigna.")
            .MaximumLength(5000).WithMessage("La consigna no puede superar los 5000 caracteres.");

        RuleFor(x => x.InitialCodeTemplate)
            .MaximumLength(10000).WithMessage("El código inicial no puede superar los 10000 caracteres.");

        RuleFor(x => x.Difficulty).IsInEnum().WithMessage("El nivel del reto no es válido.");
        RuleFor(x => x.Language).IsInEnum().WithMessage("El lenguaje del reto no es válido.");
    }
}

public sealed class InviteCandidateRequestValidator : AbstractValidator<InviteCandidateRequest>
{
    public InviteCandidateRequestValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("El email es obligatorio.")
            .EmailAddress().WithMessage("El email no tiene un formato válido.");
    }
}
