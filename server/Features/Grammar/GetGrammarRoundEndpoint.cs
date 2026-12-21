using Dapper;
using FastEndpoints;
using MySqlConnector;
using MySqlDataSource = MySqlConnector.MySqlDataSource;

namespace Server.Features.Grammar;

public sealed class GetGrammarRoundEndpoint : Endpoint<GetGrammarRoundEndpoint.Request, GetGrammarRoundEndpoint.GrammarRoundResponse>
{
    private readonly MySqlDataSource _db;

    public GetGrammarRoundEndpoint(MySqlDataSource db) => _db = db;

    public override void Configure()
    {
        Get("/api/units/{unit}/grammar/level2/round");
        AllowAnonymous();
        Description(d => d.ClearDefaultProduces(StatusCodes.Status200OK)
            .Produces<GrammarRoundResponse>(StatusCodes.Status200OK)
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

            var words = (await conn.QueryAsync<string>(
                "SELECT Word FROM GrammarWords WHERE Unit = @unit ORDER BY Id",
                new { unit = req.Unit })).ToList();

            if (words.Count == 0)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("Unit not found."), statusCode: 404));
                return;
            }

            var rows = await conn.QueryAsync<QuestionRow>(@"
                SELECT Id, Sentence
                FROM (
                    SELECT s.Id, s.Sentence,
                           ROW_NUMBER() OVER (PARTITION BY s.WordId ORDER BY RAND()) as rn
                    FROM GrammarWords w
                    JOIN GrammarSentences s ON s.WordId = w.Id
                    WHERE w.Unit = @unit
                ) t
                WHERE rn <= 3", new { unit = req.Unit });

            var rowList = rows.ToList();
            if (rowList.Count == 0)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("Unit not found."), statusCode: 404));
                return;
            }

            var rng = Random.Shared;
            rowList.Shuffle(rng);

            var resp = new GrammarRoundResponse
            {
                Words = words,
                Questions = rowList.Select((q, i) => new GrammarRoundResponse.Question(q.Id, i + 1, q.Sentence)).ToList()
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

    public sealed record GrammarRoundResponse
    {
        public List<string> Words { get; init; } = [];
        public List<Question> Questions { get; init; } = [];

        public sealed record Question(int Id, int Number, string Sentence);
    }

    public sealed record ErrorResponse(string Error);

    private sealed record QuestionRow(int Id, string Sentence);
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
