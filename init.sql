-- English app: database for Level 2 exercise sentences (MySQL 8).
-- Level 1 is fixed and lives in the front end, so it is not stored here.
-- Content is authored in the vault; scripts/seed-level2.mjs generates db/seed-level2.sql to fill these tables.

CREATE DATABASE IF NOT EXISTS `english_app` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `english_app`;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS Level2Sentences;
DROP TABLE IF EXISTS Words;
DROP TABLE IF EXISTS GrammarSentences;
DROP TABLE IF EXISTS GrammarWords;
SET FOREIGN_KEY_CHECKS = 1;

-- One row per vocabulary word of a unit (20 per unit).
CREATE TABLE Words (
    Id INT AUTO_INCREMENT PRIMARY KEY,
    Unit TINYINT UNSIGNED NOT NULL,
    Word VARCHAR(50) NOT NULL,
    CONSTRAINT UQ_Words_Unit_Word UNIQUE (Unit, Word)
) ENGINE=InnoDB;

-- Several fill-in-the-blank sentences per word (5 per word is the target).
-- The "exactly 5 per word" rule is not enforceable by a plain constraint: the import script checks it.
CREATE TABLE Level2Sentences (
    Id INT AUTO_INCREMENT PRIMARY KEY,
    WordId INT NOT NULL,
    Sentence VARCHAR(300) NOT NULL,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_Level2Sentences_Word FOREIGN KEY (WordId) REFERENCES Words(Id) ON DELETE CASCADE,
    CONSTRAINT UQ_Level2Sentences_Word_Sentence UNIQUE (WordId, Sentence),
    -- The sentence must contain exactly one blank, written as ___ (three underscores).
    CONSTRAINT CK_Level2Sentences_OneBlank CHECK (CHAR_LENGTH(Sentence) - CHAR_LENGTH(REPLACE(Sentence, '___', '')) = 3)
) ENGINE=InnoDB;

-- Grammar is kept apart from vocabulary: its words must not enter the vocabulary round,
-- and reseeding one must not delete the other.
CREATE TABLE GrammarWords (
    Id INT AUTO_INCREMENT PRIMARY KEY,
    Unit TINYINT UNSIGNED NOT NULL,
    Word VARCHAR(50) NOT NULL,
    Pair VARCHAR(20) NOT NULL,
    CONSTRAINT UQ_GrammarWords_Unit_Word UNIQUE (Unit, Word)
) ENGINE=InnoDB;

-- 10 sentences per word (checked by scripts/seed-grammar.mjs).
CREATE TABLE GrammarSentences (
    Id INT AUTO_INCREMENT PRIMARY KEY,
    WordId INT NOT NULL,
    Sentence VARCHAR(300) NOT NULL,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_GrammarSentences_Word FOREIGN KEY (WordId) REFERENCES GrammarWords(Id) ON DELETE CASCADE,
    CONSTRAINT UQ_GrammarSentences_Word_Sentence UNIQUE (WordId, Sentence),
    CONSTRAINT CK_GrammarSentences_OneBlank CHECK (CHAR_LENGTH(Sentence) - CHAR_LENGTH(REPLACE(Sentence, '___', '')) = 3)
) ENGINE=InnoDB;

-- Content is loaded from the vault: run `node scripts/seed-level2.mjs`, then apply db/seed-level2.sql.
