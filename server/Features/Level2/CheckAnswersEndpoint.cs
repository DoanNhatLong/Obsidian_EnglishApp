using Dapper;
using FastEndpoints;
using MySqlConnector;

namespace Server.Features.Level2;

public sealed class CheckAnswersEndpoint : Endpoint<CheckAnswersEndpoint.Request, CheckAnswersEndpoint.CheckResponse>
{
    private readonly MySqlDataSource _db;

    public CheckAnswersEndpoint(MySqlDataSource db) => _db = db;

    public override void Configure()
    {
        Post("/api/units/{unit}/{skill}/level2/check");
        AllowAnonymous();
        Description(d => d.ClearDefaultProduces(StatusCodes.Status200OK)
            .Produces<CheckResponse>(StatusCodes.Status200OK)
            .Produces<ErrorResponse>(StatusCodes.Status400BadRequest)
            .Produces<ErrorResponse>(StatusCodes.Status404NotFound)
            .Produces<ErrorResponse>(StatusCodes.Status500InternalServerError));
    }

    public override async Task HandleAsync(Request req, CancellationToken ct)
    {
        // unit validation
        if (req.Unit < 1 || req.Unit > 255)
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Unit must be between 1 and 255."), statusCode: 400));
            return;
        }

        // skill validation – reuse the dictionary from GetRoundEndpoint
        if (!GetRoundEndpoint.Skills.TryGetValue(req.Skill, out var tableConfig))
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Skill not found."), statusCode: 404));
            return;
        }

        // answers array validation
        if (req.Answers == null)
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Answers are required."), statusCode: 400));
            return;
        }

        if (req.Answers.Count < 1 || req.Answers.Count > 100)
        {
            await SendResultAsync(Results.Json(new ErrorResponse("Answers count must be between 1 and 100."), statusCode: 400));
            return;
        }

        var idSet = new HashSet<int>();
        foreach (var a in req.Answers)
        {
            if (a == null)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("Answer items must not be null."), statusCode: 400));
                return;
            }

            if (string.IsNullOrWhiteSpace(a.Word))
            {
                await SendResultAsync(Results.Json(new ErrorResponse("Answer word must not be empty."), statusCode: 400));
                return;
            }

            if (!idSet.Add(a.Id))
            {
                await SendResultAsync(Results.Json(new ErrorResponse("Duplicate answer ids are not allowed."), statusCode: 400));
                return;
            }
        }

        try
        {
            await using var conn = await _db.OpenConnectionAsync(ct);

            var ids = req.Answers.Select(a => a.Id).ToArray();

            var sql = $@"
                SELECT s.Id, w.Word
                FROM {tableConfig.WordsTable} w
                JOIN {tableConfig.SentencesTable} s ON s.WordId = w.Id
                WHERE w.Unit = @unit AND s.Id IN @ids;";

            var rows = await conn.QueryAsync<Row>(sql, new { unit = req.Unit, ids });

            var correctMap = rows.ToDictionary(r => r.Id, r => r.Word);

            if (correctMap.Count != ids.Length)
            {
                await SendResultAsync(Results.Json(new ErrorResponse("Some ids not found."), statusCode: 400));
                return;
            }

            var results = new List<ResultItem>(req.Answers.Count);
            int score = 0;

            foreach (var answer in req.Answers)
            {
                var correctWord = correctMap[answer.Id];
                var isCorrect = string.Equals(answer.Word.Trim(), correctWord.Trim(), StringComparison.OrdinalIgnoreCase);
                if (isCorrect) score++;

                results.Add(new ResultItem
                {
                    Id = answer.Id,
                    Correct = isCorrect,
                    Answer = correctWord
                });
            }

            var resp = new CheckResponse
            {
                Score = score,
                Total = req.Answers.Count,
                Results = results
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
        public List<AnswerItem> Answers { get; init; } = null!;
    }

    public sealed record AnswerItem
    {
        public int Id { get; init; }
        public string Word { get; init; } = string.Empty;
    }

    public sealed record CheckResponse
    {
        public int Score { get; init; }
        public int Total { get; init; }
        public List<ResultItem> Results { get; init; } = [];
    }

    public sealed record ResultItem
    {
        public int Id { get; init; }
        public bool Correct { get; init; }
        public string Answer { get; init; } = string.Empty;
    }

    public sealed record ErrorResponse(string Error);

    private sealed record Row(int Id, string Word);
}
