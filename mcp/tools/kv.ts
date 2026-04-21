import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { kvGet, kvSet, kvList } from "../store.ts";

const kvSetSchema = {
  key: z.string().describe("Storage key"),
  value: z.any().describe("Value to store (any JSON-serializable type)"),
  ttl_seconds: z
    .number()
    .optional()
    .describe("Optional TTL in seconds. Omit for no expiry."),
};

const kvGetSchema = {
  key: z.string().describe("Storage key to retrieve"),
};

const kvListSchema = {
  prefix: z.string().describe("Key prefix to list (e.g. 'sessions/')"),
  limit: z
    .number()
    .optional()
    .describe("Max keys to return. Default: 20"),
};

type KvSetArgs = { key: string; value: unknown; ttl_seconds?: number };
type KvGetArgs = { key: string };
type KvListArgs = { prefix: string; limit?: number };

export function registerKvTools(server: McpServer) {
  server.tool(
    "kv_set",
    "Store a value in persistent KV storage. Survives across sessions.",
    kvSetSchema,
    async ({ key, value, ttl_seconds }: KvSetArgs) => {
      const result = await kvSet(key, value, ttl_seconds);
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
      };
    },
  );

  server.tool(
    "kv_get",
    "Retrieve a value from persistent KV storage.",
    kvGetSchema,
    async ({ key }: KvGetArgs) => {
      const result = await kvGet(key);
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
      };
    },
  );

  server.tool(
    "kv_list",
    "List keys in persistent KV storage under a given prefix.",
    kvListSchema,
    async ({ prefix, limit }: KvListArgs) => {
      const result = await kvList(prefix, limit ?? 20);
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
      };
    },
  );
}
