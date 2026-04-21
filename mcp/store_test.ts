import { assertEquals } from "jsr:@std/assert";
import { kvSet, kvGet, kvList, appendHistory } from "./store.ts";

Deno.test("kvSet and kvGet round-trip", async () => {
  const key = `test-key-${crypto.randomUUID()}`;
  await kvSet(key, { hello: "world" });
  const result = await kvGet(key);
  assertEquals(result, { found: true, value: { hello: "world" } });
});

Deno.test("kvGet missing key returns found: false", async () => {
  const key = `nonexistent-${crypto.randomUUID()}`;
  const result = await kvGet(key);
  assertEquals(result, { found: false, value: null });
});

Deno.test("kvList returns keys under prefix", async () => {
  const prefix = `prefix-${crypto.randomUUID()}:`;
  await kvSet(`${prefix}a`, 1);
  await kvSet(`${prefix}b`, 2);
  const result = await kvList(prefix, 10);
  assertEquals(result.keys.includes(`${prefix}a`), true);
  assertEquals(result.keys.includes(`${prefix}b`), true);
});

Deno.test("appendHistory stores entries under session key", async () => {
  const sessionId = `sess-${crypto.randomUUID()}`;
  const entry = { output: "hello", error: "", exit_code: 0, duration_ms: 10 };
  await appendHistory(sessionId, entry);
  const result = await kvGet(`sessions/${sessionId}/history`);
  assertEquals(Array.isArray(result.value as unknown[]), true);
});
