using System.Text.Json;
using FastEndpoints;

namespace Server.Features.Writing;

public sealed class SuggestSentenceEndpoint : Endpoint<SuggestSentenceEndpoint.Request, SuggestSentenceEndpoint.SuggestResponse>
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private static readonly string[] StepRoles =
    [
        "Introduction sentence 1: a general neutral sentence that restates the topic in other words, with no personal opinion, may start with \"Nowadays,\".",
        "Introduction sentence 2: the learner's own opinion with one reason, for example \"In my opinion, ... because ...\".",
        "Body sentence 1, the topic sentence: the main idea of the body in one sentence.",
        "Body sentence 2, the explanation: explain the main idea.",
        "Body sentence 3, an example: a simple real-life example.",
        "Body sentence 4, the effect: the result of the example.",
        "Body sentence 5, the link: link the body back to the topic and the opinion.",
        "Conclusion sentence: it starts with \"In conclusion,\" and repeats the opinion in other words."
    ];

    public override void Configure()
    {
        Post("/api/writing/suggest");
        AllowAnonymous();
        Description(d => d.ClearDefaultProduces(StatusCodes.Status200OK)
            .Produces<SuggestResponse>(StatusCodes.Status200OK)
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

        if (req.Text == null || req.Text.Length > 3000)
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Text must be at most 3000 characters."), statusCode: 400));
            return;
        }

        if (req.Provider != "groq" && req.Provider != "gemini")
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Provider must be exactly \"groq\" or \"gemini\"."), statusCode: 400));
            return;
        }

        if (req.Step < 1 || req.Step > 8)
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Step must be from 1 to 8."), statusCode: 400));
            return;
        }

        if (!AiJson.IsConfigured(req.Provider))
        {
            await SendResultAsync(Results.Json(new ErrorResponse("This AI is not configured."), statusCode: 503));
            return;
        }

        var role = StepRoles[req.Step - 1];
        var prompt = $"You help a learner at IELTS band 5.0 to 6.0 write an agree or disagree essay with this structure: Introduction 2 sentences, Body 5 sentences, Conclusion 1 sentence. Essay topic: {req.Topic}. What the learner has written so far (may be empty): {req.Text}. Write options for sentence number {req.Step} of 8. Its job: {role}. Rules: give exactly 3 different options, each ONE sentence; use simple, common words and short sentences that a band 5 to 6 learner already knows; keep the same opinion and side as the learner's text; do not repeat words and phrases already used in the learner's text, use simple different wording; do not copy the learner's sentences. Reply with ONLY a JSON object {{\"options\": [\"...\", \"...\", \"...\"]}}.";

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

            if (parsed?.Options == null)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("The AI returned an invalid answer."), statusCode: 502));
                return;
            }

            var validOptions = new List<string>();
            foreach (var opt in parsed.Options)
            {
                if (string.IsNullOrWhiteSpace(opt)) continue;

                var trimmed = opt.Trim();
                if (trimmed.Length > 0 && trimmed.Length <= 300)
                {
                    validOptions.Add(trimmed);
                    if (validOptions.Count >= 3) break;
                }
            }

            if (validOptions.Count == 0)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("The AI returned an invalid answer."), statusCode: 502));
                return;
            }

            await SendAsync(new SuggestResponse { Options = validOptions }, 200, ct);
        }
        catch (Exception)
        {
            await SendResultAsync(Results.Json(new ErrorResponse("The AI service is not available. Try again or use the other one."), statusCode: 502));
        }
    }

    public sealed record Request
    {
        public string Topic { get; init; } = string.Empty;
        public string Text { get; init; } = string.Empty;
        public string Provider { get; init; } = string.Empty;
        public int Step { get; init; }
    }

    public sealed record SuggestResponse
    {
        public List<string> Options { get; init; } = [];
    }

    private sealed record ParsedResult
    {
        public List<string>? Options { get; init; }
    }

    public sealed record ErrorResponse(string Error);
}
