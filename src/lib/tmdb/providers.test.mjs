import test from "node:test";
import assert from "node:assert/strict";
import { providersFor } from "./providers.ts";

const p = (id) => ({ provider_id: id, provider_name: `P${id}`, logo_path: `/${id}.jpg` });
const out = (id) => ({ id, name: `P${id}`, logoPath: `/${id}.jpg` });
const data = {
  results: {
    ES: { link: "https://example.test/es", flatrate: [p(1), p(2)], free: [p(3)], ads: [p(2), p(4)], rent: [p(1)] },
    MX: { link: "https://example.test/mx" },
  },
};

test("stream merges flatrate, free and ads without duplicates", () => {
  assert.deepEqual(providersFor(data, "ES"), {
    link: "https://example.test/es",
    stream: [out(1), out(2), out(3), out(4)],
    rent: [out(1)],
    buy: [],
  });
});

test("null when the region has no providers", () => {
  assert.equal(providersFor(data, "FR"), null);
  assert.equal(providersFor(data, "MX"), null);
  assert.equal(providersFor(undefined, "ES"), null);
});
