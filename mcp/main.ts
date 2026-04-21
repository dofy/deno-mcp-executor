import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerRunTool } from "./tools/run.ts";
import { registerKvTools } from "./tools/kv.ts";

const server = new McpServer({
  name: "deno-executor",
  version: "0.1.0",
});

registerRunTool(server);
registerKvTools(server);

const transport = new StdioServerTransport();
await server.connect(transport);
