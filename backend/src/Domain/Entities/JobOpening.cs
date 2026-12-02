// backend/src/Domain/Entities/JobOpening.cs
using Mockly.Domain.Common;
using Mockly.Domain.Enums;
using Mockly.Domain.Exceptions;

namespace Mockly.Domain.Entities;

/// Posición o búsqueda laboral creada por un reclutador que agrupa retos técnicos.
public class JobOpening : BaseEntity
{
    public string Title { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public Guid RecruiterId { get; private set; }
    public User Recruiter { get; private set; } = null!;
    public bool IsActive { get; private set; } = true;

    /// Token de concurrencia optimista (en PostgreSQL es la columna de sistema xmin).
    /// Si dos requests modifican la misma búsqueda a la vez (invitar dos veces, invitar y cerrar),
    /// la segunda en guardar falla en lugar de pisar a la primera con datos viejos.
    public uint RowVersion { get; private set; }

    // Colecciones asociadas
    public ICollection<TechnicalChallenge> Challenges { get; private set; } = new List<TechnicalChallenge>();
    public ICollection<InterviewSession> InterviewSessions { get; private set; } = new List<InterviewSession>();

    private JobOpening() { }

    public JobOpening(string title, string description, Guid recruiterId)
    {
        Title = title.Trim();
        Description = description.Trim();
        RecruiterId = recruiterId;
    }

    // Límite razonable para una entrevista: más retos alargan demasiado la evaluación del candidato.
    public const int MaxChallenges = 5;

    /// Agrega a la búsqueda una copia de un reto de la biblioteca.
    public void AddChallengeFromLibrary(TechnicalChallenge libraryChallenge)
    {
        EnsureRoomForChallenge();
        Challenges.Add(libraryChallenge.CopyForJobOpening(Id, Challenges.Count));
    }

    /// Agrega un reto escrito por el reclutador. Pertenece solo a esta búsqueda: no entra a la biblioteca de práctica.
    public void AddCustomChallenge(string title, string description, string initialCodeTemplate, ChallengeDifficulty difficulty, ProgrammingLanguage language)
    {
        EnsureRoomForChallenge();
        Challenges.Add(new TechnicalChallenge(title, description, initialCodeTemplate, difficulty, language, Id, Challenges.Count));
    }

    private void EnsureRoomForChallenge()
    {
        if (Challenges.Count >= MaxChallenges)
        {
            throw new DomainException($"Una búsqueda puede tener como máximo {MaxChallenges} retos.");
        }
    }

    /// Invita a un candidato: le crea una entrevista pendiente por cada reto de la búsqueda.
    /// Devuelve las sesiones nuevas para que el caso de uso las agregue al DbContext de forma explícita.
    public IReadOnlyList<InterviewSession> Invite(User candidate)
    {
        if (!IsActive)
        {
            throw new DomainException("La búsqueda está cerrada y no admite nuevos candidatos.");
        }

        if (candidate.Role != UserRole.Candidate)
        {
            throw new DomainException("Solo se pueden invitar usuarios con rol de candidato.");
        }

        if (Challenges.Count == 0)
        {
            throw new DomainException("La búsqueda no tiene retos para asignar.");
        }

        if (InterviewSessions.Any(s => s.CandidateId == candidate.Id))
        {
            throw new DomainException("Ese candidato ya está invitado a esta búsqueda.");
        }

        // Una sesión por reto, en el orden que eligió el reclutador.
        var sessions = Challenges
            .OrderBy(c => c.Position)
            .Select(challenge => new InterviewSession(candidate.Id, Id, challenge.Id))
            .ToList();

        foreach (var session in sessions)
        {
            InterviewSessions.Add(session);
        }

        UpdatedAtUtc = DateTime.UtcNow;
        return sessions;
    }

    public void Deactivate()
    {
        IsActive = false;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}