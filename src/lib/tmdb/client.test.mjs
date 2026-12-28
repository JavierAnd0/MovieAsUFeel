import test from "node:test";
import assert from "node:assert/strict";
import { searchKeyword } from "./client.ts";

test("never more than 15 requests at once, and failures free their slot", async (t) => {
  process.env.TMDB_API_KEY = "test";
  let inFlight = 0, peak = 0, calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    const ok = ++calls % 2 === 0;
    peak = Math.max(peak, ++inFlight);
    await new Promise((resolve) => setTimeout(resolve, 1));
    inFlight--;
    return new Response('{"results":[]}', { status: ok ? 200 : 500 });
  });
  const settled = await Promise.allSettled(Array.from({ length: 60 }, () => searchKeyword("x")));
  assert.equal(peak, 15);
  assert.equal(settled.filter((r) => r.status === "fulfilled").length, 30);
});
