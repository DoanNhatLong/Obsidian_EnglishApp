export const SITE_TITLE = "IELTS Self-Study";

export const SITE_INTRO = "This is a self-study site built from the user's own notes.";

export const HOME_HEADING = "Choose a section";

export const UNITS = [
  { slug: "unit-1", title: "Unit 1" },
  { slug: "unit-2", title: "Unit 2" },
  { slug: "unit-3", title: "Unit 3" },
  { slug: "unit-4", title: "Unit 4" },
  { slug: "unit-5", title: "Unit 5" },
  { slug: "unit-6", title: "Unit 6" },
  { slug: "unit-7", title: "Unit 7" },
  { slug: "unit-8", title: "Unit 8" }
] as const;

export const OTHER_PAGES = [
  { slug: "review", title: "Review" },
  { slug: "test", title: "Test" }
] as const;

export const SKILLS = [
  { slug: "vocabulary", title: "Vocabulary" },
  { slug: "reading", title: "Reading" },
  { slug: "writing", title: "Writing" },
  { slug: "grammar", title: "Grammar" }
] as const;

export const TEXT = {
  backHome: "Back to home",
  backToUnit: "Back to unit",
  homeNav: "Sections",
  unitNav: "Unit sections",
  noContent: "No content yet.",
  exercisesLabel: "Exercises",
  exercisesHint: "Open the practice page",
  exercisesPlaceholder: "Exercises for this section are not ready yet.",
  otherPlaceholder: "This page has no content yet.",
  notFoundTitle: "Page not found",
  notFoundBody: "The page you are looking for does not exist.",
  allWords: "Words",
  keyWords: "Key words",
  otherWords: "Other words",
  tableScrollLabel: "Vocabulary table, scrollable",
  colNumber: "#",
  colWord: "Word",
  colType: "Type",
  colMeaning: "Meaning",
  colExample: "Example",
  homeBadge: "IELTS self-study",
  studyChip: "Study",
  practiceChip: "Practice",
  levelTitle: "Level 1",
  wordBankHeading: "Word bank",
  sentencesHeading: "Sentences",
  checkButton: "Check",
  resetButton: "Reset",
  checkHint: "Place every word to check your answers.",
  scoreLabel: "Score",
  correctLabel: "Correct",
  wrongLabel: "Wrong",
  answerLabel: "Answer",
  blankLabel: "Blank",
  emptyBlank: "Choose a word",
  dragHint: "Drag a word into a blank, or click a word and then a blank.",
  nextLevelButton: "Go to Level 2",
  nextLevelHint: "Get every answer right to unlock Level 2.",
  levelTwoTitle: "Level 2",
  agreeButton: "I agree",
  disagreeButton: "I disagree",
  opinionPrompt: "Choose a side.",
  starterHeading: "Opening sentences you could use",
  levelNotReady: "Level 2 is not ready yet.",
  backToLevelOne: "Back to Level 1",
  level2Instruction: "Fill each blank with the word that fits best. Each word in the bank is used exactly once.",
  roundLoading: "Loading sentences...",
  roundError: "Cannot reach the server. Start it with dotnet run in the server folder.",
  checkError: "Could not check your answers. Try again.",
  roundRetry: "Try again",
  roundEmpty: "No sentences are available for this unit yet.",
  speakLabel: "Listen to",
  grammarRoundInstruction: "Choose the correct word for each sentence.",
  grammarAnswered: "Answered",
  newRoundButton: "New round",
  grammarHeading: "Grammar check",
  grammarHint: "Write your paragraph, then check it. Groq is the default; use Gemini if Groq is out of requests.",
  grammarLabel: "Your paragraph",
  grammarGroqButton: "Check with Groq",
  grammarGeminiButton: "Check with Gemini",
  grammarChecking: "Checking...",
  grammarNoIssues: "No grammar errors found.",
  grammarIssuesTitle: "Issues found",
  grammarCheckedBy: "Checked by",
  grammarEmptyText: "Write something first.",
  writingLiveTitle: "Writing live",
  writingLiveHint: "Choose a topic, write your answer and check your grammar.",
  topicLabel: "Choose a topic",
  topicRandom: "Random topic",
  topicYours: "Your topic",
  topicsEmpty: "No topics are available for this unit yet.",
  saveProgressButton: "Save progress",
  progressSavedAt: "Saved at",
  progressRestored: "Your saved draft was restored.",
  progressSaveFailed: "Could not save. The browser blocked storage."
} as const;
