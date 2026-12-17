import assert from "node:assert/strict";
import { parseRoute } from "../src/hooks/useHashRoute.ts";

const tests = [
  ["", { page: "home" }],
  ["#/", { page: "home" }],
  ["#/review", { page: "other", slug: "review" }],
  ["#/unit-2", { page: "unit", unit: 2, skill: "vocabulary" }],
  ["#/unit-2/reading", { page: "unit", unit: 2, skill: "reading" }],
  ["#/unit-2/reading/", { page: "unit", unit: 2, skill: "reading" }],
  ["#/unit-2/reading/exercises", { page: "exercises", unit: 2, skill: "reading" }],
  ["#/unit-9", { page: "notFound" }],
  ["#/unit-2/music", { page: "notFound" }],
  ["#/unit-2/reading/exercises/extra", { page: "notFound" }],
  ["#/unit-0", { page: "notFound" }],
  ["#/nothing", { page: "notFound" }],
];

for (const [hash, expected] of tests) {
  assert.deepStrictEqual(parseRoute(hash), expected, `Failed for ${hash}`);
}

console.log("route check passed");
