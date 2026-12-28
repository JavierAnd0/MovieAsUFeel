import test from "node:test";
import assert from "node:assert/strict";
import { readBody } from "./readBody.ts";

const post = (chunks) => new Request("http://localhost", {
  method: "POST",
  duplex: "half",
  body: ReadableStream.from(chunks.map((c) => new TextEncoder().encode(c))), // no content-length
});

test("a body within the limit is returned whole", async () => {
  assert.equal(await readBody(post(['{"a":', '"ñ"}']), 10), '{"a":"ñ"}');
});

test("a body over the limit is refused, counting bytes and not characters", async () => {
  assert.equal(await readBody(post(["aaaaaa", "aaaaaa"]), 10), null);
  assert.equal(await readBody(post(["ññññññ"]), 10), null);
});
