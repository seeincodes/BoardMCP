# Board SDK MCP Server — Project Context

## Context

MCP server that provides AI assistants with structured access to the Board SDK (`fun.board` v3.2.1) for generating correct Unity/C# integration code.

## Codebase

- **Target:** Node.js + TypeScript MCP server (documentation-only, no runtime SDK wrapping)
- **Size:** ~24 tools, 7 resources, 6 prompt templates
- **Structure:**
  - `src/` — TypeScript source (server entry, tool handlers, resource handlers, SDK data)
  - `dist/` — Compiled JavaScript output
  - `tests/` — Vitest unit and integration tests

## Stack

- Node.js 20+ (runtime)
- TypeScript 5.x (language)
- `@modelcontextprotocol/sdk` (MCP protocol)
- Zod 3.x (schema validation)
- Vitest 1.x (testing)
- MCP Inspector (integration testing)
- stdio transport (primary) / SSE (secondary)
- npm (package manager + distribution via `npx`)

## Key Files

| File | Purpose |
|---|---|
| `PRD.md` | Product requirements, MVP checklist, scope boundaries |
| `TASK_LIST.md` | Phased implementation tasks with checklists |
| `TECH_STACK.md` | Technology decisions, architecture diagram, dependencies |
| `USER_FLOW.md` | Developer workflow, tool endpoints, example queries |
| `MEMO.md` | Architecture decisions with rationale, failure modes |
| `ERROR_FIX_LOG.md` | Error tracking template and common issues |
| `board_sdk_mcp_plan.md` | Original presearch plan with full SDK domain analysis |
| `.env` | Environment variable template |

## Processing Strategy

Stateless request-response pipeline: AI assistant sends MCP tool call or resource read → transport layer deserializes → router maps to handler → handler validates input via Zod → response builder formats output with consistent schema (summary, api_signature, code_example, parameters, returns, caveats, related_tools, since_version) → transport returns response. All SDK data is compiled into the server binary at build time — no external API calls or databases.

## Known Patterns

- **Tool naming:** `board_{domain}_{action}` (e.g., `board_input_get_contacts`, `board_save_create`)
- **Tool groups:** 4 groups matching SDK namespaces — `board_input_*` (6), `board_session_*` (6), `board_save_*` (8), `board_app_*` (4)
- **Response schema:** All tools return consistent JSON: `{ summary, api_signature, code_example, parameters, returns, caveats, related_tools, since_version }`
- **Platform guards:** Every tool involving Android-only APIs must include `#if UNITY_ANDROID && !UNITY_EDITOR` in code examples and a caveat about empty/no-op behavior on other platforms
- **Async pattern:** Use `async Task` / `await` for all async SDK methods; `async void` only for Unity lifecycle methods (`Start`, `Awake`)
- **Version branching:** `BOARD_SDK_VERSION` env var controls v2.x vs v3.x response content
