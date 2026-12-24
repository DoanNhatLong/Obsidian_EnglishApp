# Code Rules - Backend

Rules for every AI that writes or reviews code in `server/`. Output only code unless told otherwise.

## Stack
- .NET 8, one project in `server/`, no layers (no Domain/Application/Infrastructure split).
- FastEndpoints: one class per endpoint, grouped by feature in `server/Features/<Feature>/`.
- MySqlConnector + Dapper for data access, DotNetEnv to load `.env`. Add no other package.
- Nullable and implicit usings on. Code, comments, log and error messages are in English.

## Database
- The schema is `init.sql` (tables `Words`, `Level2Sentences`, PascalCase). Use exactly those names: the server is case sensitive.
- Plain SQL with Dapper and parameters. Never build SQL by joining strings with user input.
- Read the connection settings from environment variables (`MYSQL_ROOT_PASSWORD`, `MYSQL_DATABASE`, `MYSQL_PORT`) loaded from `.env`. Never write a password in code. The host (127.0.0.1) and user (root) are fixed local defaults for this practice database and may appear in code.
- Never change the schema from the server. Schema changes belong to `init.sql`.

## Endpoints
- Routes start with `/api`. Validate every input (route values, body) and return 400 with a short message when it is wrong.
- Unknown data returns 404, not an empty success. A database failure returns 500 without leaking SQL or connection details.
- Answers to exercises are never sent to the browser before the user checks.

## Minimal code
- Smallest change that fully works. No abstraction, option or config nobody asked for.
- Comment only the why, in one line. No leftover code, no unused usings.
- Do not add extra features, retries or caching that were not requested.

## AI providers (writing grammar check)
- The server may call Groq and Gemini at run time. Keys and model names come only from environment variables: `GROQ_API_KEY`, `GROQ_MODEL`, `GEMINI_API_KEY`, `GEMINI_MODEL` (loaded from `.env`). Never write them in code, never log them, never return them or upstream error bodies to the browser.
- Use a static `HttpClient` with a 30 second timeout. No extra package.
- Never log the text the user sent.
