import assert from "node:assert/strict";
import test from "node:test";
import { parseReadyzUrl, summarizeReadiness } from "../lib/health.mjs";

test("accepts only a public HTTPS /readyz endpoint", () => {
  assert.equal(parseReadyzUrl("https://rea.example.com/readyz"), "https://rea.example.com/readyz");
  assert.equal(parseReadyzUrl(""), null);
});

test("rejects HTTP, credentials, alternate paths, query strings and private hostnames", () => {
  const invalid = [
    "http://rea.example.com/readyz",
    "https://user:pass@rea.example.com/readyz",
    "https://rea.example.com/healthz",
    "https://rea.example.com/readyz?token=secret",
    "https://localhost/readyz",
    "https://rea.local/readyz",
    "https://10.0.0.5/readyz",
  ];
  for (const value of invalid) assert.throws(() => parseReadyzUrl(value));
});

test("marks only successful ready payloads as ready", () => {
  assert.deepEqual(
    summarizeReadiness({ statusCode: 200, body: { ok: true, service: "rea-auth-proxy" } }),
    { state: "ready", httpStatus: 200, service: "rea-auth-proxy", ready: true },
  );
  assert.equal(summarizeReadiness({ statusCode: 503, body: { ok: true } }).state, "unready");
  assert.equal(summarizeReadiness({ statusCode: 200, body: { ok: false } }).ready, false);
});
