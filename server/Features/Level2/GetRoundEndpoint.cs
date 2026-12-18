using System.Data;
using Dapper;
using FastEndpoints;
using Microsoft.AspNetCore.Http.HttpResults;
using MySqlConnector;
using MySqlDataSource = MySqlConnector.MySqlDataSource;

namespace Server.Features.Level2;

public sealed class GetRoundEndpoint : Endpoint<GetRoundEndpoint.Request, GetRoundEndpoint.RoundResponse>
{
    private readonly MySqlDataSource _db;

    public GetRoundEndpoint(MySqlDataSource db) => _db = db;

    public override void Configure()
    {
        Get("/api/units/{unit}/level2/round");
        AllowAnonymous();
        Description(d => d.ClearDefaultProduces(StatusCodes.Status200OK)
            .Produces<RoundResponse>(StatusCodes.Status200OK)
            .Produces<ErrorResponse>(StatusCodes.Status400BadRequest)
            .Produces<ErrorResponse>(StatusCodes.Status404NotFound)
            .Produces<ErrorResponse>(StatusCodes.Status500InternalServerError));
    }

    public override async Task HandleAsync(Request req, CancellationToken ct)
    {
        if (req.Unit < 1 || req.Unit > 255)
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Unit must be between 1 and 255."), statusCode: 400));
            return;
        }

        try
        {
            await using var conn = await _db.OpenConnectionAsync(ct);

            var count = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM Words WHERE Unit = @unit",
                new { unit = req.Unit });

            if (count == 0)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("Unit not found."), statusCode: 404));
                return;
            }

            var rows = await conn.QueryAsync<QuestionRow>(@"
                SELECT s.Id, s.Sentence, w.Word
                FROM (
                    SELECT w.Id, w.Word
                    FROM Words w
                    WHERE w.Unit = @unit
                      AND EXISTS (SELECT 1 FROM Level2Sentences x WHERE x.WordId = w.Id)
                    ORDER BY RAND()
                    LIMIT 10
                ) w
                JOIN Level2Sentences s ON s.Id = (
                    SELECT y.Id
                    FROM Level2Sentences y
                    WHERE y.WordId = w.Id
                    ORDER BY RAND()
                    LIMIT 1
                )", new { unit = req.Unit });

            var rowList = rows.ToList();
            if (rowList.Count == 0)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("Unit not found."), statusCode: 404));
                return;
            }

            var rng = Random.Shared;

            var words = rowList.Select(r => r.Word).Distinct().ToList();
            words.Shuffle(rng);

            rowList.Shuffle(rng);

            var resp = new RoundResponse
            {
                Words = words,
                Questions = rowList.Select((q, i) => new RoundResponse.Question(q.Id, i + 1, q.Sentence)).ToList()
            };

            await SendAsync(resp, 200, ct);
        }
        catch (MySqlException)
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Database error."), statusCode: 500));
        }
    }

    public sealed record Request
    {
        public int Unit { get; init; }
    }

    public sealed record RoundResponse
    {
        public List<string> Words { get; init; } = [];
        public List<Question> Questions { get; init; } = [];

        public sealed record Question(int Id, int Number, string Sentence);
    }

    public sealed record ErrorResponse(string Error);

    private sealed record QuestionRow(int Id, string Sentence, string Word);
}

file static class ListExtensions
{
    public static void Shuffle<T>(this List<T> list, Random rng)
    {
        for (int i = list.Count - 1; i > 0; i--)
        {
            int j = rng.Next(i + 1);
            (list[i], list[j]) = (list[j], list[i]);
        }
    }
}
