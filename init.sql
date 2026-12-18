-- English app: database for Level 2 exercise sentences (MySQL 8).
-- Level 1 is fixed and lives in the front end, so it is not stored here.
-- Content is authored in the vault; the import script will later fill these tables.

CREATE DATABASE IF NOT EXISTS `english_app` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `english_app`;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS Level2Sentences;
DROP TABLE IF EXISTS Words;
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

-- Sample data (replaced later by the vault import): the 20 words of Unit 2 and 5 trial sentences for one word.
INSERT INTO Words (Unit, Word) VALUES
    (2, 'take up'), (2, 'give up'), (2, 'take part in'), (2, 'attend'), (2, 'regularly'),
    (2, 'improve'), (2, 'afford'), (2, 'encourage'), (2, 'leisure'), (2, 'compulsory'),
    (2, 'optional'), (2, 'equipment'), (2, 'fee'), (2, 'membership'), (2, 'participant'),
    (2, 'survey'), (2, 'evidence'), (2, 'precious'), (2, 'confidence'), (2, 'voluntary');

INSERT INTO Level2Sentences (WordId, Sentence)
SELECT Id, 'Maths is ___ at our school, so every student has to take it.' FROM Words WHERE Unit = 2 AND Word = 'compulsory';
INSERT INTO Level2Sentences (WordId, Sentence)
SELECT Id, 'Wearing a seat belt is ___ in most countries, and drivers can be fined if they ignore the rule.' FROM Words WHERE Unit = 2 AND Word = 'compulsory';
INSERT INTO Level2Sentences (WordId, Sentence)
SELECT Id, 'Attendance at the safety training is ___: nobody is allowed to skip it.' FROM Words WHERE Unit = 2 AND Word = 'compulsory';
INSERT INTO Level2Sentences (WordId, Sentence)
SELECT Id, 'Unlike the clubs you can choose, swimming lessons are ___ for all first-year students.' FROM Words WHERE Unit = 2 AND Word = 'compulsory';
INSERT INTO Level2Sentences (WordId, Sentence)
SELECT Id, 'It is ___ to wear a uniform on school trips, so no one can come in casual clothes.' FROM Words WHERE Unit = 2 AND Word = 'compulsory';
