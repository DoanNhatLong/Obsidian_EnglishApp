using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Server;
using Xunit;

namespace Server.Tests;

public sealed class RoundEndpointTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public RoundEndpointTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Unit2_Returns200_WithValidStructure()
    {
        var resp = await _client.GetAsync("/api/units/2/vocabulary/level2/round");
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);

        using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
        var root = doc.RootElement;

        Assert.Equal(2, root.EnumerateObject().Count());
        Assert.True(root.TryGetProperty("words", out _));
        Assert.True(root.TryGetProperty("questions", out _));
        Assert.False(root.TryGetProperty("error", out _));

        var words = root.GetProperty("words").EnumerateArray().Select(x => x.GetString()!).ToList();
        var questions = root.GetProperty("questions").EnumerateArray().ToList();

        Assert.Equal(words.Count, questions.Count);
        Assert.Equal(words.Count, words.Distinct().Count());

        Assert.InRange(questions.Count, 1, 10);

        for (int i = 0; i < questions.Count; i++)
        {
            var q = questions[i];
            Assert.Equal(3, q.EnumerateObject().Count());
            Assert.True(q.TryGetProperty("id", out var id) && id.ValueKind == JsonValueKind.Number);
            Assert.True(q.TryGetProperty("number", out var num) && num.ValueKind == JsonValueKind.Number);
            Assert.Equal(i + 1, num.GetInt32());
            Assert.True(q.TryGetProperty("sentence", out var sent) && sent.ValueKind == JsonValueKind.String);
            var s = sent.GetString()!;
            Assert.Equal(1, s.Count(c => c == '_') / 3);
            Assert.Contains("___", s);
        }
    }

    [Fact]
    public async Task Rounds_AreRandom()
    {
        var firstIds = await GetQuestionIdsAsync();
        var different = false;
        for (int i = 0; i < 10; i++)
        {
            var nextIds = await GetQuestionIdsAsync();
            if (!firstIds.SequenceEqual(nextIds)) { different = true; break; }
        }
        Assert.True(different);
    }

    [Fact]
    public async Task Questions_ContainNoWord()
    {
        var resp = await _client.GetAsync("/api/units/2/vocabulary/level2/round");
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);

        using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
        var root = doc.RootElement;

        var words = root.GetProperty("words").EnumerateArray().Select(x => x.GetString()!).ToList();
        var questions = root.GetProperty("questions").EnumerateArray().ToList();

        foreach (var q in questions)
        {
            var sentence = q.GetProperty("sentence").GetString()!;
            foreach (var w in words)
            {
                Assert.DoesNotContain(w, sentence);
            }
        }
    }

    [Theory]
    [InlineData(0)]
    [InlineData(256)]
    [InlineData(99)]
    public async Task InvalidUnit_ReturnsErrorResponse(int unit)
    {
        var resp = await _client.GetAsync($"/api/units/{unit}/vocabulary/level2/round");
        Assert.True(resp.StatusCode == HttpStatusCode.BadRequest || resp.StatusCode == HttpStatusCode.NotFound);

        using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
        var root = doc.RootElement;

        Assert.Equal(1, root.EnumerateObject().Count());
        Assert.True(root.TryGetProperty("error", out var errorProp));
        Assert.Equal(JsonValueKind.String, errorProp.ValueKind);
        Assert.False(string.IsNullOrEmpty(errorProp.GetString()));
        Assert.False(root.TryGetProperty("words", out _));
        Assert.False(root.TryGetProperty("questions", out _));
    }

    [Fact]
    public async Task NonNumericUnit_Returns400()
    {
        var resp = await _client.GetAsync("/api/units/abc/vocabulary/level2/round");
        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
    }

    private async Task<List<int>> GetQuestionIdsAsync()
    {
        var resp = await _client.GetAsync("/api/units/2/vocabulary/level2/round");
        resp.EnsureSuccessStatusCode();
        using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
        return doc.RootElement.GetProperty("questions")
            .EnumerateArray()
            .Select(q => q.GetProperty("id").GetInt32())
            .ToList();
    }
}
