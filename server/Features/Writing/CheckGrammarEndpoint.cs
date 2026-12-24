using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using FastEndpoints;

namespace Server.Features.Writing;

public sealed class CheckGrammarEndpoint : Endpoint<CheckGrammarEndpoint.Request, CheckGrammarEndpoint.GrammarCheckResponse>
{
    private static readonly HttpClient HttpClient = new()
    {
        Timeout = TimeSpan.FromSeconds(30)
    };

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public override void Configure()
    {
        Post("/api/writing/grammar-check");
        AllowAnonymous();
        Description(d => d.ClearDefaultProduces(StatusCodes.Status200OK)
            .Produces<GrammarCheckResponse>(StatusCodes.Status200OK)
            .Produces<ErrorResponse>(StatusCodes.Status400BadRequest)
            .Produces<ErrorResponse>(StatusCodes.Status502BadGateway)
            .Produces<ErrorResponse>(StatusCodes.Status503ServiceUnavailable));
    }

    public override async Task HandleAsync(Request req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Text) || req.Text.Length > 3000)
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Text must not be blank and at most 3000 characters."), statusCode: 400));
            return;
        }

        if (req.Provider != "groq" && req.Provider != "gemini")
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Provider must be exactly \"groq\" or \"gemini\"."), statusCode: 400));
            return;
        }

        string? apiKey;
        string? model;
        bool isGroq = req.Provider.Equals("groq", StringComparison.OrdinalIgnoreCase);

        if (isGroq)
        {
            apiKey = Environment.GetEnvironmentVariable("GROQ_API_KEY");
            model = Environment.GetEnvironmentVariable("GROQ_MODEL");
        }
        else
        {
            apiKey = Environment.GetEnvironmentVariable("GEMINI_API_KEY");
            model = Environment.GetEnvironmentVariable("GEMINI_MODEL");
        }

        if (string.IsNullOrEmpty(apiKey) || string.IsNullOrEmpty(model))
        {
            await SendResultAsync(Results.Json(new ErrorResponse("This AI is not configured."), statusCode: 503));
            return;
        }

        var prompt = $"You check English grammar for a learner at IELTS band 5.0 to 6.0. Find every grammar error in the text. Also report a word or phrase that is repeated close together. Reply with ONLY a JSON object {{\"issues\": [...]}}. Each issue: {{\"wrong\": exact words copied from the text, \"fix\": the corrected words, \"reason\": at most 8 words}}. Write every fix in simple, common words and short sentences that a band 5 to 6 learner already knows. For a repeated word or phrase, \"wrong\" is the repeated words, \"fix\" is a simple different wording and \"reason\" starts with \"Repeated\". Ignore other style and word choice. If there is no error reply {{\"issues\": []}}.\n\nText:\n{req.Text}";

        try
        {
            string contentString;

            if (isGroq)
            {
                var payload = new
                {
                    model,
                    messages = new[] { new { role = "user", content = prompt } },
                    response_format = new { type = "json_object" }
                };

                using var httpReq = new HttpRequestMessage(System.Net.Http.HttpMethod.Post, "https://api.groq.com/openai/v1/chat/completions");
                httpReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
                httpReq.Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

                using var httpResp = await HttpClient.SendAsync(httpReq, ct);
                if (!httpResp.IsSuccessStatusCode)
                {
                    await SendResultAsync(Results.Json(new ErrorResponse("The AI service is not available. Try again or use the other one."), statusCode: 502));
                    return;
                }

                var jsonStr = await httpResp.Content.ReadAsStringAsync(ct);
                using var doc = JsonDocument.Parse(jsonStr);
                contentString = doc.RootElement.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString() ?? "{\"issues\":[]}";
            }
            else
            {
                var payload = new
                {
                    contents = new[]
                    {
                        new
                        {
                            parts = new[] { new { text = prompt } }
                        }
                    },
                    generationConfig = new
                    {
                        responseMimeType = "application/json"
                    }
                };

                using var httpReq = new HttpRequestMessage(System.Net.Http.HttpMethod.Post, $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent");
                httpReq.Headers.Add("x-goog-api-key", apiKey);
                httpReq.Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

                using var httpResp = await HttpClient.SendAsync(httpReq, ct);
                if (!httpResp.IsSuccessStatusCode)
                {
                    await SendResultAsync(Results.Json(new ErrorResponse("The AI service is not available. Try again or use the other one."), statusCode: 502));
                    return;
                }

                var jsonStr = await httpResp.Content.ReadAsStringAsync(ct);
                using var doc = JsonDocument.Parse(jsonStr);
                contentString = doc.RootElement.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString() ?? "{\"issues\":[]}";
            }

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

            if (parsed?.Issues == null)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("The AI returned an invalid answer."), statusCode: 502));
                return;
            }

            var validIssues = new List<IssueItem>();
            foreach (var issue in parsed.Issues)
            {
                if (issue == null || string.IsNullOrEmpty(issue.Wrong)) continue;

                if (req.Text.Contains(issue.Wrong, StringComparison.OrdinalIgnoreCase))
                {
                    validIssues.Add(issue);
                    if (validIssues.Count >= 50) break;
                }
            }

            await SendAsync(new GrammarCheckResponse { Issues = validIssues }, 200, ct);
        }
        catch (Exception)
        {
            await SendResultAsync(Results.Json(new ErrorResponse("The AI service is not available. Try again or use the other one."), statusCode: 502));
        }
    }

    public sealed record Request
    {
        public string Text { get; init; } = string.Empty;
        public string Provider { get; init; } = string.Empty;
    }

    public sealed record GrammarCheckResponse
    {
        public List<IssueItem> Issues { get; init; } = [];
    }

    public sealed record IssueItem
    {
        public string Wrong { get; init; } = string.Empty;
        public string Fix { get; init; } = string.Empty;
        public string Reason { get; init; } = string.Empty;
    }

    private sealed record ParsedResult
    {
        public List<IssueItem>? Issues { get; init; }
    }

    public sealed record ErrorResponse(string Error);
}
