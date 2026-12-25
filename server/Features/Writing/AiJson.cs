using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace Server.Features.Writing;

internal static class AiJson
{
    private static readonly HttpClient HttpClient = new()
    {
        Timeout = TimeSpan.FromSeconds(30)
    };

    public static bool IsConfigured(string provider)
    {
        if (provider.Equals("groq", StringComparison.OrdinalIgnoreCase))
        {
            var apiKey = Environment.GetEnvironmentVariable("GROQ_API_KEY");
            var model = Environment.GetEnvironmentVariable("GROQ_MODEL");
            return !string.IsNullOrEmpty(apiKey) && !string.IsNullOrEmpty(model);
        }

        if (provider.Equals("gemini", StringComparison.OrdinalIgnoreCase))
        {
            var apiKey = Environment.GetEnvironmentVariable("GEMINI_API_KEY");
            var model = Environment.GetEnvironmentVariable("GEMINI_MODEL");
            return !string.IsNullOrEmpty(apiKey) && !string.IsNullOrEmpty(model);
        }

        return false;
    }

    public static async Task<string> CompleteAsync(string provider, string prompt, CancellationToken ct)
    {
        string? apiKey;
        string? model;
        bool isGroq = provider.Equals("groq", StringComparison.OrdinalIgnoreCase);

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
            throw new InvalidOperationException("AI provider is not configured.");

        HttpRequestMessage request;

        if (isGroq)
        {
            var payload = new
            {
                model,
                messages = new[] { new { role = "user", content = prompt } },
                response_format = new { type = "json_object" }
            };

            request = new HttpRequestMessage(HttpMethod.Post, "https://api.groq.com/openai/v1/chat/completions")
            {
                Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
            };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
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

            request = new HttpRequestMessage(HttpMethod.Post, $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent")
            {
                Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
            };
            request.Headers.Add("x-goog-api-key", apiKey);
        }

        using var response = await HttpClient.SendAsync(request, ct).ConfigureAwait(false);
        response.EnsureSuccessStatusCode();

        var jsonStr = await response.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
        using var doc = JsonDocument.Parse(jsonStr);

        string contentString = isGroq
            ? doc.RootElement.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString() ?? string.Empty
            : doc.RootElement.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString() ?? string.Empty;

        return contentString;
    }
}
