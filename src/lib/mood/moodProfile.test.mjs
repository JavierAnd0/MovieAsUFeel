import test from "node:test";
import assert from "node:assert/strict";
import { mergeMoodProfiles, suitsMood } from "./moodProfile.ts";

const suits = (genres, ...moods) => suitsMood(genres, mergeMoodProfiles(moods));

test("genres that contradict the mood are out", () => {
  assert.equal(suits([18], "excited"), false);               // American History X
  assert.equal(suits([28, 12, 878], "thoughtful"), false);   // Mad Max: Fury Road
  assert.equal(suits([35, 27], "relaxed"), false);
});

test("genres that carry the mood are in", () => {
  assert.equal(suits([12, 18, 878], "thoughtful"), true);    // Interstellar
  assert.equal(suits([18, 37], "frustrated"), true);         // Django Unchained
  assert.equal(suits([27, 9648, 53], "anxious"), true);      // Hereditary
});

test("opposite moods still leave something to watch", () => {
  assert.equal(suits([18, 10749], "sad", "excited"), true);
  assert.equal(suits([12, 14], "sad", "excited"), true);
});
