import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { executeCode } from "../executor.ts";

const runSchema = {
  code: z.string().describe("TypeScript or JavaScript code to execute"),
  session_id: z
    .string()
    .optional()
    .describe("Session ID for grouping executions. Auto-generated if omitted."),
  timeout: z
    .number()
    .optional()
    .describe("Timeout in seconds. Default: 30"),
};

type RunArgs = {
  code: string;
  session_id?: string;
  timeout?: number;
};

export function registerRunTool(server: McpServer) {
  server.tool(
    "execute_code",
    "Execute TypeScript or JavaScript code in an isolated subprocess. Returns stdout, stderr, exit code, and duration.",
    runSchema,
    async ({ code, session_id, timeout }: RunArgs) => {
      const sid = session_id ?? crypto.randomUUID();
      const result = await executeCode(code, sid, timeout ?? 30);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
