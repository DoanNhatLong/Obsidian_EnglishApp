1. Uses non‑existent tables `GrammarWords` and `GrammarSentences` instead of the required `Words` and `Level2Sentences`, violating the prescribed schema.  
2. The query `ROW_NUMBER() OVER (PARTITION BY s.WordId ORDER BY RAND())` is invalid in MySQL (RAND() cannot be used in a window ORDER BY), causing a runtime SQL error.  
3. Unused using directive `using Microsoft.AspNetCore.Http.HttpResults;` breaches the “no unused usings” rule.
