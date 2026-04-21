import { assertEquals } from "jsr:@std/assert";
import { executeCode } from "./executor.ts";

Deno.test("executeCode returns stdout", async () => {
  const result = await executeCode('console.log("hello")', "sess-1");
  assertEquals(result.output.trim(), "hello");
  assertEquals(result.exit_code, 0);
  assertEquals(result.error.includes("Error"), false);
});

Deno.test("executeCode captures stderr on error", async () => {
  const result = await executeCode("throw new Error('boom')", "sess-2");
  assertEquals(result.exit_code !== 0, true);
  assertEquals(result.error.includes("boom"), true);
});

Deno.test("executeCode returns duration_ms", async () => {
  const result = await executeCode("console.log(1)", "sess-3");
  assertEquals(typeof result.duration_ms, "number");
  assertEquals(result.duration_ms >= 0, true);
});

Deno.test("executeCode times out", async () => {
  const result = await executeCode(
    "await new Promise(r => setTimeout(r, 60000))",
    "sess-4",
    2,
  );
  assertEquals(result.exit_code, -1);
  assertEquals(result.error.includes("timeout"), true);
});
