import assert from "node:assert/strict";
import { parseRoute } from "../src/hooks/useHashRoute.ts";

const tests = [
  ["", { page: "home" }],
  ["#/", { page: "home" }],
  ["#/review", { page: "other", slug: "review" }],
  ["#/unit-2", { page: "unit", unit: 2, skill: "vocabulary" }],
  ["#/unit-2/reading", { page: "unit", unit: 2, skill: "reading" }],
  ["#/unit-2/reading/", { page: "unit", unit: 2, skill: "reading" }],
  // Updated expectation: includes default level 1
  ["#/unit-2/reading/exercises", { page: "exercises", unit: 2, skill: "reading", level: 1 }],

  // New cases for vocabulary exercises with level handling
  ["#/unit-2/vocabulary/exercises/level-2", { page: "exercises", unit: 2, skill: "vocabulary", level: 2 }],
  ["#/unit-2/vocabulary/exercises/level-2/", { page: "exercises", unit: 2, skill: "vocabulary", level: 2 }],
  ["#/unit-2/vocabulary/exercises/level-3", { page: "notFound" }],
  ["#/unit-2/vocabulary/exercises/level-2/extra", { page: "notFound" }],

  // New cases for writing/live routes
  ["#/unit-2/writing/live", { page: "live", unit: 2 }],
  ["#/unit-2/writing/live/", { page: "live", unit: 2 }],
  ["#/unit-2/reading/live", { page: "notFound" }],

  // New quiz route cases
  ["#/unit-2/quiz", { page: "quiz", unit: 2 }],
  ["#/unit-2/quiz/", { page: "quiz", unit: 2 }],
  ["#/unit-2/quiz/extra", { page: "notFound" }],
  ["#/unit-9/quiz", { page: "notFound" }],

  ["#/unit-9", { page: "notFound" }],
  ["#/unit-2/music", { page: "notFound" }],
  ["#/unit-2/reading/exercises/extra", { page: "notFound" }],
  ["#/unit-0", { page: "notFound" }],
  ["#/nothing", { page: "notFound" }],

  // Added reading test cases
  ["#/reading-test-1", { page: "readingQuiz", id: 1 }],
  ["#/reading-test-12/", { page: "readingQuiz", id: 12 }],
  ["#/reading-test-1/extra", { page: "notFound" }],
  ["#/reading-test-x", { page: "notFound" }],
];

for (const [hash, expected] of tests) {
  assert.deepStrictEqual(parseRoute(hash), expected, `Failed for ${hash}`);
}

console.log("route check passed");
