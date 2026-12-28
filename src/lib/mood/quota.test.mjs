import test from "node:test";
import assert from "node:assert/strict";
import { quotaPauseMs } from "./quota.ts";

test("a per-minute limit pauses for one minute", () => {
  assert.equal(quotaPauseMs("Rate limit exceeded: free-models-per-min."), 60_000);
  assert.equal(quotaPauseMs('{"quotaId":"GenerateRequestsPerMinutePerProjectPerModel-FreeTier"}'), 60_000);
  assert.equal(quotaPauseMs("HTTP 429"), 60_000);
});

test("a daily quota pauses for longer", () => {
  assert.equal(quotaPauseMs("Rate limit exceeded: free-models-per-day"), 1_800_000);
  assert.equal(quotaPauseMs('{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}'), 1_800_000);
});
