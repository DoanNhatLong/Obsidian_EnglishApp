using Dapper;
using FastEndpoints;
using MySqlConnector;
using System.Text.Json.Serialization;

namespace Server.Features.Level2;

public sealed class GetRoundEndpoint : Endpoint<GetRoundEndpoint.Request, GetRoundEndpoint.RoundResponse>
{
    private readonly MySqlDataSource _db;

    internal static readonly Dictionary<string, (string WordsTable, string SentencesTable, int DefaultCount)> Skills = new(StringComparer.OrdinalIgnoreCase)
    {
        ["vocabulary"] = ("Words", "Level2Sentences", 10),
        ["grammar"] = ("GrammarWords", "GrammarSentences", 18)
    };

    public GetRoundEndpoint(MySqlDataSource db) => _db = db;

    public override void Configure()
    {
        Get("/api/units/{unit}/{skill}/level2/round");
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

        if (!Skills.TryGetValue(req.Skill, out var tableConfig))
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Skill not found."), statusCode: 404));
            return;
        }

        int count;
        if (req.Count.HasValue)
        {
            if (req.Count.Value < 1 || req.Count.Value > 100)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("Count must be between 1 and 100."), statusCode: 400));
                return;
            }
            count = req.Count.Value;
        }
        else
        {
            count = tableConfig.DefaultCount;
        }

        try
        {
            await using var conn = await _db.OpenConnectionAsync(ct);

            var unitCheck = await conn.ExecuteScalarAsync<int>(
                $"SELECT COUNT(*) FROM {tableConfig.WordsTable} WHERE Unit = @unit",
                new { unit = req.Unit });

            if (unitCheck == 0)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("Unit not found."), statusCode: 404));
                return;
            }

            // rn = 1 for every word comes first, so the picked questions are spread evenly over the words.
            var sql = $@"
                SELECT Id, Sentence, Word
                FROM (
                    SELECT s.Id, s.Sentence, w.Word,
                           ROW_NUMBER() OVER (PARTITION BY w.Id ORDER BY RAND()) AS rn
                    FROM {tableConfig.WordsTable} w
                    JOIN {tableConfig.SentencesTable} s ON s.WordId = w.Id
                    WHERE w.Unit = @unit
                ) t
                ORDER BY rn, RAND()
                LIMIT @count";

            var rows = await conn.QueryAsync<QuestionRow>(sql, new { unit = req.Unit, count });

            var rowList = rows.ToList();
            if (rowList.Count == 0)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("Unit not found."), statusCode: 404));
                return;
            }

            // Load options for grammar skill: words sharing the same Pair, ordered by Id
            var optionsMap = new Dictionary<int, List<string>>();
            if (req.Skill.Equals("grammar", StringComparison.OrdinalIgnoreCase))
            {
                var pairData = await conn.QueryAsync<PairRow>("SELECT Word, Pair FROM GrammarWords WHERE Unit = @unit ORDER BY Id", new { unit = req.Unit });
                var wordToPair = pairData.ToDictionary(x => x.Word, x => x.Pair);
                var pairOptions = pairData
                    .GroupBy(x => x.Pair)
                    .ToDictionary(g => g.Key, g => g.Select(x => x.Word).ToList());
                foreach (var row in rowList)
                {
                    if (wordToPair.TryGetValue(row.Word, out var pair) && pairOptions.TryGetValue(pair, out var opts))
                    {
                        optionsMap[row.Id] = opts.Take(2).ToList();
                    }
                }
            }

            var rng = Random.Shared;

            var words = rowList.Select(r => r.Word).Distinct().ToList();
            words.Shuffle(rng);
            rowList.Shuffle(rng);

            var questions = rowList.Select((q, i) => new RoundResponse.Question
            {
                Id = q.Id,
                Number = i + 1,
                Sentence = q.Sentence,
                Options = optionsMap.TryGetValue(q.Id, out var opt) ? opt : null
            }).ToList();

            var resp = new RoundResponse
            {
                Words = words,
                Questions = questions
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
        public string Skill { get; init; } = string.Empty;
        public int? Count { get; init; }
    }

    public sealed record RoundResponse
    {
        public List<string> Words { get; init; } = [];
        public List<Question> Questions { get; init; } = [];

        public sealed record Question
        {
            public int Id { get; init; }
            public int Number { get; init; }
            public string Sentence { get; init; } = string.Empty;
            [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
            public List<string>? Options { get; init; } = null;
        }
    }

    public sealed record ErrorResponse(string Error);

    private sealed record QuestionRow(int Id, string Sentence, string Word);

    private sealed record PairRow(string Word, string Pair);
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
