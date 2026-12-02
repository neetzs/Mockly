using Mockly.Domain.Enums;
using Mockly.Infrastructure.AI;

namespace Mockly.UnitTests.Infrastructure;

public class SeniorityEvaluationTests
{
    [Theory]
    [InlineData(ChallengeDifficulty.Junior)]
    [InlineData(ChallengeDifficulty.MidLevel)]
    [InlineData(ChallengeDifficulty.Senior)]
    public void EveryLevel_HasPromptExpectations(ChallengeDifficulty difficulty)
    {
        Assert.False(string.IsNullOrWhiteSpace(OpenAiInterviewEvaluationService.SeniorityExpectations(difficulty)));
    }

    [Fact]
    public async Task FakeEvaluator_SameCode_ScoresSeniorBelowJunior()
    {
        var evaluator = new FakeInterviewEvaluationService();
        const string code = "public int Sum(int a, int b) { return a + b; }";

        var junior = await evaluator.EvaluateSubmissionAsync("Sumar", ProgrammingLanguage.CSharp, ChallengeDifficulty.Junior, code);
        var senior = await evaluator.EvaluateSubmissionAsync("Sumar", ProgrammingLanguage.CSharp, ChallengeDifficulty.Senior, code);

        Assert.True(senior.OverallScore < junior.OverallScore);
    }
}
