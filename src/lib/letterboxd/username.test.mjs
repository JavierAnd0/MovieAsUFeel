import test from "node:test";
import assert from "node:assert/strict";
import { normalizeUsername } from "./username.ts";

test("usernames, handles and profile URLs all work", () => {
  for (const input of [
    "dave", " @dave ", "letterboxd.com/dave/", "www.letterboxd.com/dave",
    "https://letterboxd.com/dave/", "http://letterboxd.com/dave/films/diary/", "https://Letterboxd.com/dave?x=1",
  ]) assert.equal(normalizeUsername(input), "dave", input);
});

test("anything else is refused", () => {
  for (const input of ["", "@", "a", "dave smith", "dave/films", "letterboxd.com/", "https://example.com/dave", "../dave", "x".repeat(31)]) {
    assert.equal(normalizeUsername(input), null, input);
  }
});
