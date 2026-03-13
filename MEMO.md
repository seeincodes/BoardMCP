# Architecture Memo — Board SDK MCP Server

## Project Summary

This project builds an MCP server that acts as a structured documentation and code-generation layer for the Board SDK (`fun.board` v3.2.1). Rather than wrapping the live Unity/Android runtime, the server compiles all SDK knowledge — API signatures, code examples, platform caveats, and type schemas — into 24 tools and 7 resources that AI assistants can query to generate correct, idiomatic Board SDK code on the first attempt.

## Key Architecture Decisions

### 1. Documentation Server vs. Runtime Bridge

**Decision:** Build a stateless documentation server, not a live SDK runtime wrapper.

**Why:** The Board SDK runs inside Unity on Android. A runtime bridge would require a running Unity instance, Android device connectivity, and complex IPC — making it unusable in CI, incompatible with most AI assistant environments, and fragile across SDK versions. A documentation server has zero runtime dependencies, sub-200ms response times, and can be distributed as a simple `npx` command.

**Rejected:** Live runtime bridge via Unity's managed plugin API. This would have provided real-time state inspection but at the cost of requiring a running Unity project, Android emulator, and complex socket-based IPC — none of which are practical for AI-assisted code generation workflows.

### 2. stdio Transport as Primary, SSE as Secondary

**Decision:** Default to stdio transport; offer SSE as an opt-in alternative.

**Why:** Claude Desktop and Cursor both use stdio as their default MCP transport. It requires zero network configuration, works behind firewalls, and has the lowest latency for local development. SSE is provided for web-based AI clients that cannot use subprocess communication.

**Rejected:** HTTP/REST-only server. While simpler to debug with tools like `curl`, it would not integrate natively with Claude Desktop or Cursor's MCP client, requiring developers to write custom bridge code.

### 3. Single Server with Version Branching vs. Separate Packages Per SDK Version

**Decision:** Single `@board/mcp-server` package with `BOARD_SDK_VERSION` environment variable for version-specific branching.

**Why:** The Board SDK v2.x → v3.x migration involved namespace renames but the API surface is structurally similar. Maintaining separate npm packages would double maintenance burden with minimal benefit. A single server with version-aware responses can handle migration guidance (via the `board/upgrade-from-v2` prompt) while keeping the distribution simple.

**Rejected:** Separate `@board/mcp-server-v2` and `@board/mcp-server-v3` packages. Would fragment the user base and require maintaining two nearly-identical codebases.

### 4. Zod for Schema Validation

**Decision:** Use Zod for all tool input parameter validation.

**Why:** Zod integrates natively with the MCP SDK's tool definition API, provides runtime type checking that catches malformed AI-generated tool calls before they reach handler logic, and generates TypeScript types from schemas (single source of truth). The alternative — manual validation with `if/else` — would be error-prone and verbose across 24 tools.

**Rejected:** `joi` (no native TypeScript inference), `ajv` (JSON Schema syntax is verbose and harder to maintain alongside TypeScript types), manual validation (too error-prone at scale).

### 5. C# `async/await` over Coroutines in Code Examples

**Decision:** All generated code examples use `async Task` / `await` patterns, not Unity coroutines (`IEnumerator` / `yield`).

**Why:** The Board SDK natively returns `Task<T>` from async methods (`PresentAddPlayerSelector()`, `PresentReplacePlayerSelector()`). Using `async/await` matches the SDK's own API surface, produces cleaner code, and avoids the need for coroutine-to-task bridge utilities. Unity 2021+ supports `async/await` without issues.

**Rejected:** `IEnumerator`-based coroutines. While traditional in Unity, they would require wrapping every `Task<T>` return in a coroutine adapter — adding unnecessary complexity and diverging from the SDK's intended usage pattern.

## Processing Strategy

The MCP server operates as a stateless request-response pipeline:

1. **AI assistant** sends a tool call or resource read via MCP protocol (stdio or SSE)
2. **Transport layer** deserializes the MCP message and routes to the appropriate handler
3. **Router** maps tool names (`board_input_*`, `board_session_*`, etc.) to handler functions
4. **Handler** validates input parameters via Zod, then constructs a response from compiled SDK data
5. **Response builder** formats the output into the consistent JSON schema (summary, api_signature, code_example, parameters, returns, caveats, related_tools, since_version)
6. **Transport layer** serializes and returns the response to the AI assistant

No external API calls, database queries, or filesystem reads occur at runtime — all SDK data is embedded in the compiled server binary.

## Known Failure Modes

### 1. Version Mismatch
**Issue:** Developer's Unity project uses SDK v2.x but `BOARD_SDK_VERSION` defaults to v3.2.1, generating code with v3 namespaces that won't compile.
**Mitigation:** Prominently document `BOARD_SDK_VERSION` in README. Include version-detection hints in the `board/setup-new-project` prompt. The `board/upgrade-from-v2` prompt provides migration guidance.

### 2. Platform Guard Omission
**Issue:** AI assistant generates code that works in reasoning but fails on device because `#if UNITY_ANDROID && !UNITY_EDITOR` guards are missing.
**Mitigation:** Every tool response that involves platform-dependent APIs includes an inline caveat. The `board://sdk/platform-guards` resource provides a comprehensive reference. Goal: 100% platform guard coverage in generated snippets.

### 3. `GetActiveContacts()` Empty Array Confusion
**Issue:** Developer tests input code in Unity Editor, gets empty arrays, and assumes the code is broken.
**Mitigation:** The `board_input_get_contacts` tool prominently surfaces the "returns empty on non-Android unless simulator is active" caveat. The `board_input_simulator_setup` tool is listed as a related tool.

### 4. `LoadSaveGame()` Player Side-Effect
**Issue:** Developer calls `LoadSaveGame()` without expecting it to modify `BoardSession.players`, causing unexpected UI state changes.
**Mitigation:** The `board_save_load` tool explicitly documents the player activation side-effect and recommends subscribing to the `playersChanged` event before calling `LoadSaveGame()`.

### 5. Stale SDK Data After SDK Update
**Issue:** Board SDK releases v3.3.0 but the MCP server still serves v3.2.1 data, generating outdated code.
**Mitigation:** Version is pinned and documented. Server changelog tracks which SDK version each MCP server release targets. Developers can check `board://sdk/overview` for the supported version.
