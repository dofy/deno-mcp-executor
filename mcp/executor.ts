import { appendHistory } from "./store.ts";

export interface ExecuteResult {
  output: string;
  error: string;
  exit_code: number;
  duration_ms: number;
  session_id: string;
}

export async function executeCode(
  code: string,
  sessionId: string,
  timeoutSeconds = 30,
): Promise<ExecuteResult> {
  const tmpFile = await Deno.makeTempFile({ suffix: ".ts" });

  try {
    await Deno.writeTextFile(tmpFile, code);

    const start = Date.now();
    const cmd = new Deno.Command("deno", {
      args: ["run", "--allow-all", tmpFile],
      stdout: "piped",
      stderr: "piped",
    });

    const process = cmd.spawn();

    // Collect stdout and stderr via ReadableStream so we can cancel on timeout
    const stdoutChunks: Uint8Array[] = [];
    const stderrChunks: Uint8Array[] = [];

    const stdoutReader = process.stdout.getReader();
    const stderrReader = process.stderr.getReader();

    async function readAll(
      reader: ReadableStreamDefaultReader<Uint8Array>,
      chunks: Uint8Array[],
    ): Promise<void> {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }
    }

    const stdoutDone = readAll(stdoutReader, stdoutChunks);
    const stderrDone = readAll(stderrReader, stderrChunks);

    // Wait for status (exit) alongside a timeout
    let timerId: number | undefined;
    const timer = new Promise<"timeout">((resolve) => {
      timerId = setTimeout(() => resolve("timeout"), timeoutSeconds * 1000);
    });

    const race = await Promise.race([process.status, timer]);
    const duration_ms = Date.now() - start;

    if (race === "timeout") {
      // Kill the process and cancel stream readers to release resources
      try {
        process.kill("SIGTERM");
      } catch {
        // Process may have already exited
      }
      await stdoutReader.cancel().catch(() => {});
      await stderrReader.cancel().catch(() => {});
      // Wait for read loops to settle after cancellation
      await stdoutDone.catch(() => {});
      await stderrDone.catch(() => {});
      // Wait for the process to fully exit so Deno doesn't report a leak
      await process.status.catch(() => {});
      return {
        output: "",
        error: `timeout after ${timeoutSeconds}s`,
        exit_code: -1,
        duration_ms,
        session_id: sessionId,
      };
    }

    // Race was won by process.status — clear the pending timer
    clearTimeout(timerId);

    // Wait for all output to be fully read
    await stdoutDone;
    await stderrDone;

    const concat = (chunks: Uint8Array[]): Uint8Array => {
      const total = chunks.reduce((n, c) => n + c.length, 0);
      const out = new Uint8Array(total);
      let offset = 0;
      for (const c of chunks) {
        out.set(c, offset);
        offset += c.length;
      }
      return out;
    };

    const decoder = new TextDecoder();
    const result: ExecuteResult = {
      output: decoder.decode(concat(stdoutChunks)),
      error: decoder.decode(concat(stderrChunks)),
      exit_code: race.code,
      duration_ms,
      session_id: sessionId,
    };

    await appendHistory(sessionId, {
      output: result.output,
      error: result.error,
      exit_code: result.exit_code,
      duration_ms: result.duration_ms,
    });

    return result;
  } finally {
    await Deno.remove(tmpFile).catch(() => {});
  }
}
