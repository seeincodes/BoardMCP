# Error & Fix Log — Board SDK MCP Server

## Template

```
### [CATEGORY-NNN] Error Title
- **Date:** YYYY-MM-DD
- **Error:** Error message or symptom description
- **Context:** What was being done when the error occurred
- **Root Cause:** Why the error happened
- **Fix:** What was changed to resolve it
- **Prevention:** How to avoid this in the future
```

## Log

*No errors logged yet.*

## Common Issues to Watch For

### TypeScript / Build

- **TS2307: Cannot find module** — Missing `@types/*` package or incorrect `tsconfig.json` path mapping. Check `moduleResolution` is set to `"node16"` or `"bundler"`.
- **ESM/CJS interop** — `@modelcontextprotocol/sdk` is ESM-only. Ensure `"type": "module"` in `package.json` and `tsconfig.json` uses `"module": "node16"`.
- **Zod `.parse()` vs `.safeParse()`** — Use `.safeParse()` in tool handlers to return structured errors instead of throwing. Uncaught Zod errors crash the MCP server process.

### MCP Protocol

- **Tool not found** — Tool name registered in server doesn't match what the AI assistant calls. Names are case-sensitive and must use `snake_case`.
- **Transport hang on startup** — stdio transport blocks if anything writes to stdout before the MCP handshake. Ensure no `console.log()` statements execute before `server.connect()`.
- **SSE CORS errors** — When using SSE transport with web clients, CORS headers must be configured. Add `Access-Control-Allow-Origin` to the SSE endpoint.
- **MCP Inspector connection refused** — Inspector expects the server to be running. Use `npx @modelcontextprotocol/inspector` with the correct server command.

### Zod Validation

- **ZodError not serializable** — Zod error objects contain circular references. Use `error.flatten()` or `error.format()` before including in MCP tool responses.
- **Optional vs. nullable** — `z.optional()` allows `undefined`, `z.nullable()` allows `null`. Board SDK tools should use `z.optional()` for omitted parameters (AI assistants send `undefined`, not `null`).

### Board SDK Content

- **Incorrect platform guard** — `#if UNITY_ANDROID` is incomplete; the full guard is `#if UNITY_ANDROID && !UNITY_EDITOR`. Missing the editor exclusion causes code to run in editor builds where native APIs aren't available.
- **Stale code examples** — If SDK data files are updated without rebuilding, the server serves cached old data. Always rebuild (`npm run build`) after changing SDK content.
- **`async void` in code examples** — Unity event handlers (`Start`, `Update`) cannot be `async Task`. Use `async void` only for Unity lifecycle methods; use `async Task` for everything else. Getting this wrong in generated code causes silent failures.

### Node.js / Runtime

- **`npx` cache stale** — After publishing a new version, `npx -y @board/mcp-server` may serve a cached old version. Users should run `npx -y @board/mcp-server@latest` or clear the npx cache.
- **Process exit on unhandled rejection** — Node.js 20+ exits on unhandled promise rejections. Wrap all async tool handlers in try/catch to prevent server crashes.
