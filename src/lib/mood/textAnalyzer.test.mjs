import test from "node:test";
import assert from "node:assert/strict";
import { analyzeText } from "./textAnalyzer.ts";

test("words ending in -no are not a negation", () => {
  const intent = analyzeText("cine coreano de venganza");
  assert.deepEqual(intent.keywords, ["revenge"]);
  assert.deepEqual(intent.excludeKeywords, []);
  assert.deepEqual(analyzeText("algo de cine contemporáneo mexicano de terror").genreIds, [27]);
});

test("real negations still exclude", () => {
  assert.deepEqual(analyzeText("no terror").excludeGenreIds, [27]);
  assert.deepEqual(analyzeText("algo tranquilo, sin romance").excludeGenreIds, [10749]);
  assert.deepEqual(analyzeText("nada de venganza").excludeKeywords, ["revenge"]);
});
