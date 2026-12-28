using System.Text.Json;
using FastEndpoints;

namespace Server.Features.Writing;

public sealed class StructureCheckEndpoint : Endpoint<StructureCheckEndpoint.Request, StructureCheckEndpoint.StructureCheckResponse>
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private static readonly string[] StepRoles =
    [
        "a general neutral sentence that restates the topic in other words, no personal opinion",
        "the learner's own opinion with one reason",
        "body topic sentence: the main idea",
        "body explanation: explains the main idea",
        "body example: a real-life example",
        "body effect: the result of the example",
        "body link: links the body back to the topic and the opinion",
        "conclusion: starts with \"In conclusion,\" and repeats the opinion in other words"
    ];

    public override void Configure()
    {
        Post("/api/writing/structure-check");
        AllowAnonymous();
        Description(d => d.ClearDefaultProduces(StatusCodes.Status200OK)
            .Produces<StructureCheckResponse>(StatusCodes.Status200OK)
            .Produces<ErrorResponse>(StatusCodes.Status400BadRequest)
            .Produces<ErrorResponse>(StatusCodes.Status502BadGateway)
            .Produces<ErrorResponse>(StatusCodes.Status503ServiceUnavailable));
    }

    public override async Task HandleAsync(Request req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Topic) || req.Topic.Length > 500)
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Topic must not be blank and at most 500 characters."), statusCode: 400));
            return;
        }

        if (req.Sentences == null || req.Sentences.Count < 1 || req.Sentences.Count > 12)
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Sentences must contain between 1 and 12 items."), statusCode: 400));
            return;
        }

        foreach (var s in req.Sentences)
        {
            if (string.IsNullOrWhiteSpace(s) || s.Length > 500)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("Each sentence must not be blank and at most 500 characters."), statusCode: 400));
                return;
            }
        }

        if (req.Provider != "groq" && req.Provider != "gemini")
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Provider must be exactly \"groq\" or \"gemini\"."), statusCode: 400));
            return;
        }

        if (!AiJson.IsConfigured(req.Provider))
        {
            await SendResultAsync(Results.Json(new ErrorResponse("This AI is not configured."), statusCode: 503));
            return;
        }

        var sentencesLines = new System.Text.StringBuilder();
        for (int i = 0; i < req.Sentences.Count; i++)
        {
            sentencesLines.AppendLine($"{i + 1}. {req.Sentences[i]}");
        }

        var prompt = $"You check an agree or disagree essay written by a learner at IELTS band 5.0 to 6.0. The plan has 8 sentences: Introduction 2 sentences, Body 5 sentences, Conclusion 1 sentence. Essay topic: {req.Topic}. The learner's sentences, numbered:\n{sentencesLines}For each numbered sentence, say whether it does the job of the same number in the plan. Jobs: 1 {StepRoles[0]}; 2 {StepRoles[1]}; 3 {StepRoles[2]}; 4 {StepRoles[3]}; 5 {StepRoles[4]}; 6 {StepRoles[5]}; 7 {StepRoles[6]}; 8 {StepRoles[7]}. Judge only the job, not grammar. Reason: at most 12 words, simple English; when ok is false say what is missing. Reply with ONLY a JSON object {{\"results\": [{{\"step\": 1, \"ok\": true, \"reason\": \"...\"}}, ...]}} with one item per numbered sentence (only the first 8 if there are more).";

        try
        {
            var contentString = await AiJson.CompleteAsync(req.Provider, prompt, ct);

            ParsedResult? parsed;
            try
            {
                parsed = JsonSerializer.Deserialize<ParsedResult>(contentString, JsonOptions);
            }
            catch (JsonException)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("The AI returned an invalid answer."), statusCode: 502));
                return;
            }

            if (parsed?.Results == null)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("The AI returned an invalid answer."), statusCode: 502));
                return;
            }

            var maxStep = Math.Min(req.Sentences.Count, 8);
            var validResults = new List<SentenceResult>();
            var seenSteps = new HashSet<int>();

            foreach (var item in parsed.Results)
            {
                if (item.Step < 1 || item.Step > maxStep) continue;
                if (!seenSteps.Add(item.Step)) continue;

                var trimmedReason = item.Reason?.Trim() ?? string.Empty;
                if (trimmedReason.Length > 120)
                {
                    trimmedReason = trimmedReason[..120];
                }

                validResults.Add(new SentenceResult
                {
                    Step = item.Step,
                    Ok = item.Ok,
                    Reason = trimmedReason
                });
            }

            validResults.Sort((a, b) => a.Step.CompareTo(b.Step));

            if (validResults.Count == 0)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("The AI returned an invalid answer."), statusCode: 502));
                return;
            }

            await SendAsync(new StructureCheckResponse { Results = validResults }, 200, ct);
        }
        catch (Exception)
        {
            await SendResultAsync(Results.Json(new ErrorResponse("The AI service is not available. Try again or use the other one."), statusCode: 502));
        }
    }

    public sealed record Request
    {
        public string Topic { get; init; } = string.Empty;
        public List<string> Sentences { get; init; } = [];
        public string Provider { get; init; } = string.Empty;
    }

    public sealed record SentenceResult
    {
        public int Step { get; init; }
        public bool Ok { get; init; }
        public string Reason { get; init; } = string.Empty;
    }

    public sealed record StructureCheckResponse
    {
        public List<SentenceResult> Results { get; init; } = [];
    }

    private sealed record ParsedResultItem
    {
        public int Step { get; init; }
        public bool Ok { get; init; }
        public string? Reason { get; init; }
    }

    private sealed record ParsedResult
    {
        public List<ParsedResultItem>? Results { get; init; }
    }

    public sealed record ErrorResponse(string Error);
}
