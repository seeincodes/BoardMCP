# Board SDK — MCP Server Design & Implementation Plan

**Version 1.0 | March 2026 | Internal Engineering**

---

## 1. Executive Summary

This document outlines the design and implementation plan for a Model Context Protocol (MCP) server that wraps the Board SDK (`fun.board` v3.2.1). The MCP server will allow AI assistants — including Claude — to help game developers build, debug, and maintain Board-compatible Unity games by providing structured, contextual access to all Board SDK APIs.

Board is a tabletop gaming platform with physical piece tracking. Its Unity SDK exposes four primary capability domains: physical contact/piece input, multiplayer session management, cloud save games, and application lifecycle controls. An MCP server surfacing these domains will dramatically reduce integration friction for developers using AI coding assistants.

> **🎯 Goal:** Enable AI assistants to generate correct, idiomatic Board SDK code on the first attempt — eliminating the need for developers to constantly cross-reference documentation.

---

## 2. Architecture Overview

### 2.1 MCP Server Role

The MCP server acts as a structured documentation and code-generation layer between AI assistants and the Board SDK. It does not wrap the runtime SDK directly — instead it provides:

- Rich schema definitions for all Board SDK types and APIs
- Contextual tool calls that return structured API guidance
- Code snippet templates and usage patterns
- Real-time validation of proposed SDK usage

### 2.2 System Diagram

```
┌─────────────────────┐       ┌──────────────────────┐       ┌─────────────────────┐
│   AI Assistant      │  →    │  Board MCP Server    │  →    │  Unity Project      │
│  (Claude / Cursor)  │       │    (this project)    │       │  (Board SDK v3.2.1) │
└─────────────────────┘       └──────────────────────┘       └─────────────────────┘
```

### 2.3 Technology Stack

- **Runtime:** Node.js 20+ with TypeScript
- **Protocol:** `@modelcontextprotocol/sdk` (stdio or SSE transport)
- **Schema validation:** Zod for tool input schemas
- **Testing:** Vitest + MCP Inspector
- **Distribution:** npm package + npx-runnable binary

---

## 3. SDK Domain Analysis

The Board SDK v3.2.1 (`fun.board`) exposes four primary namespaces. Each maps to a distinct MCP tool group.

| Namespace       | Key Classes                                          | Complexity                         | MCP Tool Group    |
| --------------- | ---------------------------------------------------- | ---------------------------------- | ----------------- |
| `Board.Input`   | `BoardInput`, `BoardContact`, `BoardContactType`     | High — native polling, ring buffer | `board_input_*`   |
| `Board.Session` | `BoardSession`, `BoardSessionPlayer`, `BoardPlayer`  | Medium — async callbacks, IL2CPP   | `board_session_*` |
| `Board.Save`    | `BoardSaveGameManager`, `BoardSaveGameMetadata`      | High — checksums, marshaling       | `board_save_*`    |
| `Board.Core`    | `BoardApplication`, `BoardPlayer`, `BoardPlayerType` | Medium — lifecycle, pause screen   | `board_app_*`     |

### 3.1 Input Domain (`Board.Input`)

The most complex domain. `BoardInput` provides physical piece detection via a native Android ring buffer. Key developer pain points the MCP should address:

- Understanding `BoardContactType` enum values (`Finger`, `Glyph`) and when to use each
- Correctly polling `GetActiveContacts()` inside Unity's `Update` loop
- Using `BoardContactTypeMask` for efficient multi-type filtering
- Handling contact lifecycle: `Began → Moved/Stationary → Ended/Canceled`
- Configuring `BoardInputSettings` (`translationSmoothing`, `rotationSmoothing`, `pieceSetModelFilename`)

> **⚠️ Gotcha:** `GetActiveContacts()` returns an empty array on non-Android platforms unless the editor simulator is active. The MCP should surface this prominently in any input-related guidance.

### 3.2 Session Domain (`Board.Session`)

`BoardSession` manages the list of active players and the system-wide active profile. Key concepts:

- `players[]` is populated at launch with one Profile player; more can be added via `PresentAddPlayerSelector()`
- `activeProfile` is distinct from `players[]` — it's the system-level profile (useful for save game UI)
- `PresentAddPlayerSelector()` and `PresentReplacePlayerSelector()` return `Task<bool>` — must be awaited
- `playersChanged` event fires on any roster change (including after `LoadSaveGame()`)

### 3.3 Save Game Domain (`Board.Save`)

`BoardSaveGameManager` handles cloud-backed save games with SHA-256 checksum verification. Key concepts:

- `CreateSaveGame()` automatically associates `BoardSession.players` with the save
- `LoadSaveGame()` activates saved players, which triggers `playersChanged` — developers must handle this
- Cover images are stored as 432×243 PNG; `ImageProcessor` handles standardization
- `GetMaxPayloadSize()` returns 16MB; `GetMaxAppStorage()` returns 64MB (editor mock values)
- `RemoveActiveProfileFromSaveGame()` deletes the save if no profiles remain

### 3.4 Application Domain (`Board.Core`)

`BoardApplication` handles the pause screen, profile switcher, and app exit. Key concepts:

- `SetPauseScreenContext()` — full replacement; `UpdatePauseScreenContext()` — partial merge
- `ShowProfileSwitcher()` / `HideProfileSwitcher()` control the overlay button
- `Exit()` terminates the app cleanly (uses `EditorApplication.isPlaying = false` in editor)
- Pause screen events are polled via `NativePollingBehaviour` every frame

---

## 4. MCP Tool Definitions

The server will expose **24 tools** across 4 groups. Each tool returns a structured JSON response with: `description`, `code_example`, `caveats[]`, `related_tools[]`.

### 4.1 Input Tools (`board_input_*`)

| Tool Name                        | Parameters                          | Returns                                  |
| -------------------------------- | ----------------------------------- | ---------------------------------------- |
| `board_input_get_contacts`       | `contactTypes?: string[]`           | Active contact schema + polling example  |
| `board_input_contact_lifecycle`  | _(none)_                            | Phase state machine + handler example    |
| `board_input_configure_settings` | `smoothing, rotation, pieceSetFile` | `BoardInputSettings` configuration guide |
| `board_input_simulator_setup`    | _(none)_                            | Editor simulator setup instructions      |
| `board_input_glyph_setup`        | `pieceSetFilename`                  | Glyph detection setup + model download   |
| `board_input_debug_view`         | _(none)_                            | `enableDebugView` usage + build flags    |

### 4.2 Session Tools (`board_session_*`)

| Tool Name                      | Parameters          | Returns                                               |
| ------------------------------ | ------------------- | ----------------------------------------------------- |
| `board_session_get_players`    | _(none)_            | `players[]` schema + active profile distinction       |
| `board_session_add_player`     | _(none)_            | `PresentAddPlayerSelector()` usage + async pattern    |
| `board_session_replace_player` | `sessionId: number` | `PresentReplacePlayerSelector()` + IL2CPP note        |
| `board_session_reset_players`  | _(none)_            | `ResetPlayers()` + when to use it                     |
| `board_session_player_types`   | _(none)_            | `BoardPlayerType` enum explanation (Profile vs Guest) |
| `board_session_active_profile` | _(none)_            | `activeProfile` vs `players[]` — use cases            |

### 4.3 Save Game Tools (`board_save_*`)

| Tool Name                   | Parameters                          | Returns                                           |
| --------------------------- | ----------------------------------- | ------------------------------------------------- |
| `board_save_create`         | `payload, description, coverImage?` | `CreateSaveGame()` + metadata schema              |
| `board_save_update`         | `saveId, payload, metadata`         | `UpdateSaveGame()` + checksum behavior            |
| `board_save_load`           | `saveId`                            | `LoadSaveGame()` + player activation side-effect  |
| `board_save_list`           | _(none)_                            | `GetSaveGamesMetadata()` + sort order             |
| `board_save_cover_image`    | `saveId`                            | `LoadSaveGameCoverImage()` + `Texture2D` handling |
| `board_save_storage_info`   | _(none)_                            | `GetAppStorageInfo()` + size limits               |
| `board_save_remove_players` | `saveId`                            | `RemovePlayersFromSaveGame()` + deletion logic    |
| `board_save_remove_profile` | `saveId`                            | `RemoveActiveProfileFromSaveGame()`               |

### 4.4 Application Tools (`board_app_*`)

| Tool Name                    | Parameters                     | Returns                                                   |
| ---------------------------- | ------------------------------ | --------------------------------------------------------- |
| `board_app_pause_screen`     | `context?: PauseScreenContext` | `SetPauseScreenContext()` vs `UpdatePauseScreenContext()` |
| `board_app_profile_switcher` | `visible: boolean`             | `ShowProfileSwitcher()` / `HideProfileSwitcher()`         |
| `board_app_exit`             | _(none)_                       | `Exit()` + platform behavior differences                  |
| `board_app_pause_events`     | _(none)_                       | Pause screen event subscription patterns                  |

---

## 5. MCP Resources

In addition to tools, the server will expose the following MCP resources — static structured data that AI assistants can read for broader context:

| Resource URI                  | MIME Type          | Contents                                     |
| ----------------------------- | ------------------ | -------------------------------------------- |
| `board://sdk/overview`        | `text/markdown`    | SDK description, version, namespace map      |
| `board://sdk/types/contact`   | `application/json` | `BoardContact` struct schema (all fields)    |
| `board://sdk/types/player`    | `application/json` | `BoardPlayer` + `BoardSessionPlayer` schemas |
| `board://sdk/types/savegame`  | `application/json` | `BoardSaveGameMetadata` full schema          |
| `board://sdk/changelog`       | `text/markdown`    | Full CHANGELOG.md (v2.0 → v3.2.1)            |
| `board://sdk/errors`          | `text/markdown`    | Common errors + resolutions                  |
| `board://sdk/platform-guards` | `text/markdown`    | `#if UNITY_ANDROID` guards reference         |

> **📌 Note:** The platform guard resource is especially important. Every Board SDK method with real behavior is wrapped in `#if UNITY_ANDROID && !UNITY_EDITOR`. The MCP should surface this clearly when generating code to prevent developers from expecting functionality in editor builds.

---

## 6. MCP Prompts

The server will expose reusable prompt templates for common developer workflows:

- `board/setup-new-project` — Step-by-step guide for setting up Board SDK in a new Unity project
- `board/implement-input` — Generates a complete `BoardInput` integration for a given game type (e.g., turn-based, real-time)
- `board/implement-save` — Generates save game integration with player association and cover image support
- `board/implement-multiplayer` — Generates session management with add/replace player selectors
- `board/debug-contacts` — Diagnostic guide for contact input not appearing as expected
- `board/upgrade-from-v2` — Migration guide from SDK v2.x to v3.x (namespace changes, renamed classes)

---

## 7. Implementation Plan

### Phase 1 — Foundation (Week 1)

- Initialize MCP server project with TypeScript + `@modelcontextprotocol/sdk`
- Implement all 4 SDK resource endpoints (`board://sdk/*`)
- Implement `board_input_get_contacts` and `board_input_contact_lifecycle` tools
- Write unit tests using MCP Inspector
- Document transport configuration (stdio for Claude Desktop, SSE for web)

### Phase 2 — Core Tools (Week 2)

- Implement all 6 `board_input_*` tools
- Implement all 6 `board_session_*` tools
- Add Zod validation schemas for all tool inputs
- Build `board/setup-new-project` and `board/implement-input` prompt templates

### Phase 3 — Save & App Tools (Week 3)

- Implement all 8 `board_save_*` tools
- Implement all 4 `board_app_*` tools
- Add `board://sdk/errors` resource with common error catalog
- Build all 6 prompt templates

### Phase 4 — Polish & Distribution (Week 4)

- Add `board://sdk/platform-guards` resource
- Integration testing with Claude Desktop (`claude_desktop_config.json`)
- Publish to npm as `@board/mcp-server`
- Write README with quick-start for npx usage
- Submit to MCP server registry

---

## 8. Tool Response Schema

All tools return a consistent JSON response structure to maximize AI assistant comprehension:

```json
{
  "summary": "One-sentence description of what this API does",
  "api_signature": "BoardInput.GetActiveContacts(params BoardContactType[])",
  "code_example": "// Complete C# snippet showing correct usage",
  "parameters": [
    {
      "name": "boardContactTypes",
      "type": "BoardContactType[]",
      "description": "Contact types to filter",
      "required": false
    }
  ],
  "returns": {
    "type": "BoardContact[]",
    "description": "All currently active contacts matching the filter"
  },
  "caveats": [
    "Returns empty array on non-Android platforms unless editor simulator is active",
    "Call from Update() or a Unity lifecycle method — not from a background thread"
  ],
  "related_tools": [
    "board_input_contact_lifecycle",
    "board_input_simulator_setup"
  ],
  "since_version": "2.0.0"
}
```

---

## 9. Claude Desktop Configuration

Once published, developers add the Board MCP server to their Claude Desktop configuration:

```json
{
  "mcpServers": {
    "board-sdk": {
      "command": "npx",
      "args": ["-y", "@board/mcp-server"],
      "env": {
        "BOARD_SDK_VERSION": "3.2.1"
      }
    }
  }
}
```

> **💡 Tip:** The `BOARD_SDK_VERSION` env variable allows the MCP server to tailor responses to the exact SDK version in use — especially useful during the v2.x to v3.x migration period when breaking namespace changes were introduced.

---

## 10. Open Questions & Decisions

| Question                                                                 | Options                                            | Recommendation                                                   |
| ------------------------------------------------------------------------ | -------------------------------------------------- | ---------------------------------------------------------------- |
| Should the MCP wrap the live SDK runtime or serve as documentation only? | Runtime bridge vs. doc server                      | Doc server — avoids Unity/Android dependency; safer for CI       |
| Should we expose `BoardInputSettings` as a tool or resource?             | Tool (with set/get) vs. resource (read-only)       | Tool — settings are stateful and version-dependent               |
| How should platform guard caveats be surfaced?                           | Inline in each tool vs. dedicated resource         | Both — inline summary + `board://sdk/platform-guards` for detail |
| Should code examples use C# `async/await` or coroutines?                 | `async Task` vs. `IEnumerator`                     | `async Task` — matches SDK's native `Task<T>` return types       |
| Version pinning strategy for the MCP server?                             | Separate package per SDK version vs. single server | Single server with `BOARD_SDK_VERSION` env var for branching     |

---

## 11. Success Metrics

- **First-attempt code correctness:** AI-generated Board SDK code compiles and runs correctly ≥ 80% of the time without manual correction
- **Platform guard coverage:** 100% of generated code snippets include correct `#if UNITY_ANDROID` guards where needed
- **Developer satisfaction:** ≥ 4.0 / 5.0 average rating in the Board Developer Discord after 30-day trial
- **Tool coverage:** All 24 tools respond correctly in the MCP Inspector test suite
- **Latency:** p95 tool response time < 200ms (documentation server, no live API calls)

---

## Appendix: Key SDK Types Reference

### `BoardContact` Fields

| Field                    | Type                | Description                                                     |
| ------------------------ | ------------------- | --------------------------------------------------------------- |
| `contactId`              | `int`               | Unique identifier for this contact in the current session       |
| `screenPosition`         | `Vector2`           | Current position in screen-space pixel coordinates              |
| `previousScreenPosition` | `Vector2`           | Position in the previous frame                                  |
| `orientation`            | `float`             | Orientation in radians clockwise from vertical                  |
| `phase`                  | `BoardContactPhase` | `None \| Began \| Moved \| Stationary \| Ended \| Canceled`     |
| `type`                   | `BoardContactType`  | `Finger \| Glyph`                                               |
| `glyphId`                | `int`               | Glyph piece identifier; `-1` for non-Glyph contacts             |
| `isTouched`              | `bool`              | Whether the piece is being physically touched (Glyph only)      |
| `bounds`                 | `Bounds`            | Screen-space bounding box encapsulating the contact             |
| `timestamp`              | `double`            | Realtime seconds (same timeline as `Time.realtimeSinceStartup`) |

### `BoardSaveGameMetadata` Fields

| Field                     | Type                    | Description                                                |
| ------------------------- | ----------------------- | ---------------------------------------------------------- |
| `id`                      | `string`                | Unique save game identifier (GUID string)                  |
| `description`             | `string`                | Human-readable save name (max 100 chars)                   |
| `gameVersion`             | `string`                | Developer-supplied game version string                     |
| `playedTime`              | `ulong`                 | Total played time in seconds                               |
| `createdAt` / `updatedAt` | `ulong`                 | Unix timestamps in milliseconds                            |
| `playerIds`               | `string[]`              | IDs of players associated with this save                   |
| `players`                 | `BoardSaveGamePlayer[]` | Hydrated player info (populated by `GetSaveGamesMetadata`) |
| `hasCoverImage`           | `bool`                  | Whether a 432×243 PNG cover image exists                   |
| `payloadChecksum`         | `string`                | SHA-256 hex of save payload for integrity verification     |

---
