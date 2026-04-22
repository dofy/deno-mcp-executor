# deno-mcp-executor

A [Model Context Protocol](https://modelcontextprotocol.io) server written in Deno that exposes two capabilities to MCP clients:

- **`execute_code`** — run TypeScript / JavaScript in an isolated `deno run` subprocess, with per-call timeout and captured stdout/stderr.
- **`kv_set` / `kv_get` / `kv_list`** — persistent key-value storage backed by [Deno KV](https://docs.deno.com/deploy/kv/manual), including per-session execution history.

## Requirements

- [Deno](https://deno.com) ≥ 1.45 (uses `--unstable-kv`)

## Getting started

```bash
cd mcp
deno task start        # launch the MCP server on stdio
deno task test         # run the test suite
```

The server speaks MCP over stdio, so plug it into any MCP-capable client.

### Example MCP client config

```json
{
  "mcpServers": {
    "deno-executor": {
      "command": "deno",
      "args": ["run", "--allow-all", "--unstable-kv", "/absolute/path/to/mcp/main.ts"]
    }
  }
}
```

## Tools

### `execute_code`

Run a snippet of TS/JS in a fresh subprocess. Output, errors, exit code and duration are returned, and each call is appended to a session history in Deno KV.

| Field | Type | Notes |
|-------|------|-------|
| `code` | string | TS or JS source to execute |
| `session_id` | string? | Groups executions; auto-generated if omitted |
| `timeout` | number? | Seconds before the subprocess is killed (default `30`) |

### `kv_set` / `kv_get` / `kv_list`

Thin wrappers over Deno KV for persistent storage that survives across sessions. `kv_set` supports an optional `ttl_seconds`; `kv_list` scans by string prefix.

## Project layout

```
mcp/
├── main.ts            # MCP server entry point (stdio transport)
├── executor.ts        # Subprocess runner with timeout & stream handling
├── store.ts           # Deno KV wrapper + session history
├── tools/
│   ├── run.ts         # execute_code tool registration
│   └── kv.ts          # kv_set / kv_get / kv_list registration
├── executor_test.ts
├── store_test.ts
└── deno.json          # tasks & dependencies
```

## License

MIT
