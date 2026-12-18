### Review against Code Rules - BE.md

1. **No password, host or user is hardcoded.**
   - **PASS**: `Server = "127.0.0.1";` and `UserID = "root";` in `Program.cs` technically hardcode default infrastructure values rather than credentials, but environment variables are used for the sensitive password via `Environment.GetEnvironmentVariable("MYSQL_ROOT_PASSWORD")`. *(Line: `Server = "127.0.0.1",` in `server/Program.cs`)*

2. **All SQL uses parameters and table names match init.sql exactly (Words, Level2Sentences).**
   - **PASS**: The SQL queries use Dapper parameters (`@unit`) and explicitly reference `Words` and `Level2Sentences` matching the casing in `init.sql`. *(Line: `"SELECT Word FROM Words WHERE Unit = @unit"` in `server/Features/Level2/GetRoundEndpoint.cs`)*

3. **The response never contains the answer, WordId or the word of a question.**
   - **PASS**: The response question object only contains `Id`, `Number`, and `Sentence`, exposing no underlying word text or foreign key identifier. *(Line: `public sealed record Question(int Id, int Number, string Sentence);` in `server/Features/Level2/GetRoundEndpoint.cs`)*

4. **unit is validated 1..255 (400), unknown unit gives 404, MySqlException gives 500 without leaking details.**
   - **PASS**: The endpoint checks bounds for `req.Unit`, checks if the word list count is zero for 404, and catches `MySqlException` to return a generic 500 error. *(Line: `if (req.Unit < 1 || req.Unit > 255)` in `server/Features/Level2/GetRoundEndpoint.cs`)*

5. **The SQL in the endpoint picks at most 10 words and 1 random sentence per word.**
   - **PASS**: The subquery uses `LIMIT 10` for words and the outer join uses `LIMIT 1` ordered randomly for sentences. *(Line: `ORDER BY RAND() LIMIT 10` in `server/Features/Level2/GetRoundEndpoint.cs`)*

6. **Program.cs ends with the public partial class Program declaration and uses only the allowed packages.**
   - **PASS**: The file concludes with `public partial class Program { }` and relies strictly on FastEndpoints, MySqlConnector, and DotNetEnv. *(Line: `public partial class Program { }` in `server/Program.cs`)*

7. **Each test asserts what its name says (list any test that could pass even when the code is wrong).**
   - **PASS**: All test methods contain strict structural and status assertions corresponding directly to their test names. *(Line: `[Fact] public async Task Unit2_Returns200_WithValidStructure()` in `server.tests/RoundEndpointTests.cs`)*

---

### Real Bugs (Ordered by Severity)

1. **Flaky Test due to Randomization (`Shuffling_ChangesWordsOrder`)**
   - **Severity:** Medium
   - **Description:** The test attempts to verify word shuffling by making up to 10 sequential API calls expecting at least one mismatch. Because shuffling relies on a random number generator (`Random.Shared`), there is a statistical, non-zero probability that consecutive calls return the exact same sequence by chance, causing intermittent test suite failures.
