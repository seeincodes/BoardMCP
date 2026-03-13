# Task List — Board SDK MCP Server

## Phase 1: MVP

### 1. Project Setup
- [x] Initialize Node.js project with TypeScript (`tsconfig.json`, `package.json`)
- [x] Install core dependencies: `@modelcontextprotocol/sdk`, `zod`, `typescript`
- [x] Install dev dependencies: `vitest`, `@modelcontextprotocol/inspector`
- [x] Configure build pipeline (`tsc` → `dist/`, `bin` entry in `package.json`)
- [x] Set up `.gitignore` (node_modules, dist, .env)
- [x] Create `src/index.ts` with MCP server skeleton (stdio transport)

### 2. SDK Type Definitions
- [ ] Define `BoardContact` schema (all 10 fields: contactId, screenPosition, previousScreenPosition, orientation, phase, type, glyphId, isTouched, bounds, timestamp)
- [ ] Define `BoardContactPhase` enum (`None | Began | Moved | Stationary | Ended | Canceled`)
- [ ] Define `BoardContactType` enum (`Finger | Glyph`)
- [ ] Define `BoardPlayer` and `BoardSessionPlayer` schemas
- [ ] Define `BoardPlayerType` enum (`Profile | Guest`)
- [ ] Define `BoardSaveGameMetadata` schema (all 11 fields)
- [ ] Define `BoardSaveGamePlayer` schema
- [ ] Define `BoardInputSettings` schema (`translationSmoothing`, `rotationSmoothing`, `pieceSetModelFilename`)
- [ ] Define `PauseScreenContext` schema

### 3. MCP Resources
- [ ] Implement `board://sdk/overview` resource (SDK description, version, namespace map)
- [ ] Implement `board://sdk/types/contact` resource (`BoardContact` struct schema)
- [ ] Implement `board://sdk/types/player` resource (`BoardPlayer` + `BoardSessionPlayer` schemas)
- [ ] Implement `board://sdk/types/savegame` resource (`BoardSaveGameMetadata` full schema)
- [ ] Implement `board://sdk/changelog` resource (v2.0 → v3.2.1)
- [ ] Implement `board://sdk/errors` resource (common errors + resolutions)
- [ ] Implement `board://sdk/platform-guards` resource (`#if UNITY_ANDROID` guards reference)

### 4. Input Tools (`board_input_*`)
- [ ] Implement `board_input_get_contacts` tool (active contact schema + polling example)
- [ ] Implement `board_input_contact_lifecycle` tool (phase state machine + handler example)
- [ ] Implement `board_input_configure_settings` tool (`BoardInputSettings` config guide)
- [ ] Implement `board_input_simulator_setup` tool (editor simulator setup instructions)
- [ ] Implement `board_input_glyph_setup` tool (glyph detection setup + model download)
- [ ] Implement `board_input_debug_view` tool (`enableDebugView` usage + build flags)
- [ ] Write tests for all 6 input tools

### 5. Session Tools (`board_session_*`)
- [ ] Implement `board_session_get_players` tool (`players[]` schema + active profile distinction)
- [ ] Implement `board_session_add_player` tool (`PresentAddPlayerSelector()` + async pattern)
- [ ] Implement `board_session_replace_player` tool (`PresentReplacePlayerSelector()` + IL2CPP note)
- [ ] Implement `board_session_reset_players` tool (`ResetPlayers()` + when to use)
- [ ] Implement `board_session_player_types` tool (`BoardPlayerType` enum explanation)
- [ ] Implement `board_session_active_profile` tool (`activeProfile` vs `players[]` use cases)
- [ ] Write tests for all 6 session tools

### 6. Save Game Tools (`board_save_*`)
- [ ] Implement `board_save_create` tool (`CreateSaveGame()` + metadata schema)
- [ ] Implement `board_save_update` tool (`UpdateSaveGame()` + checksum behavior)
- [ ] Implement `board_save_load` tool (`LoadSaveGame()` + player activation side-effect)
- [ ] Implement `board_save_list` tool (`GetSaveGamesMetadata()` + sort order)
- [ ] Implement `board_save_cover_image` tool (`LoadSaveGameCoverImage()` + `Texture2D` handling)
- [ ] Implement `board_save_storage_info` tool (`GetAppStorageInfo()` + size limits)
- [ ] Implement `board_save_remove_players` tool (`RemovePlayersFromSaveGame()` + deletion logic)
- [ ] Implement `board_save_remove_profile` tool (`RemoveActiveProfileFromSaveGame()`)
- [ ] Write tests for all 8 save game tools

### 7. Application Tools (`board_app_*`)
- [ ] Implement `board_app_pause_screen` tool (`SetPauseScreenContext()` vs `UpdatePauseScreenContext()`)
- [ ] Implement `board_app_profile_switcher` tool (`ShowProfileSwitcher()` / `HideProfileSwitcher()`)
- [ ] Implement `board_app_exit` tool (`Exit()` + platform behavior differences)
- [ ] Implement `board_app_pause_events` tool (pause screen event subscription patterns)
- [ ] Write tests for all 4 application tools

### 8. Tool Response Schema
- [ ] Implement consistent JSON response builder (summary, api_signature, code_example, parameters, returns, caveats, related_tools, since_version)
- [ ] Add Zod validation schemas for all tool input parameters
- [ ] Verify all 24 tools conform to the response schema

## Phase 2: Polish

### 9. Prompt Templates
- [ ] Implement `board/setup-new-project` prompt template
- [ ] Implement `board/implement-input` prompt template (turn-based vs real-time variants)
- [ ] Implement `board/implement-save` prompt template (player association + cover image)
- [ ] Implement `board/implement-multiplayer` prompt template (add/replace player selectors)
- [ ] Implement `board/debug-contacts` prompt template (diagnostic guide)
- [ ] Implement `board/upgrade-from-v2` prompt template (namespace changes, renamed classes)

### 10. Transport & Configuration
- [ ] Add SSE transport option alongside stdio
- [ ] Implement `BOARD_SDK_VERSION` env var branching (v2.x vs v3.x responses)
- [ ] Add `claude_desktop_config.json` example to README

### 11. Code Quality
- [ ] Ensure 100% platform guard coverage in all generated code snippets
- [ ] Add inline caveats for editor-only vs Android behavior differences
- [ ] Review all `async/await` patterns match SDK's `Task<T>` return types
- [ ] Validate `GetActiveContacts()` empty-array caveat appears in all input tool responses

## Phase 3: Final

### 12. Integration Testing
- [ ] Test all 24 tools with MCP Inspector
- [ ] Integration test with Claude Desktop (install via `claude_desktop_config.json`)
- [ ] Verify resource endpoints return valid JSON/Markdown
- [ ] Test version branching with `BOARD_SDK_VERSION=2.0.0` and `3.2.1`
- [ ] Measure p95 response latency (target < 200ms)

### 13. Distribution & Packaging
- [ ] Configure `package.json` for npm publish (`@board/mcp-server`)
- [ ] Add `bin` field for `npx` execution
- [ ] Write README with quick-start, usage examples, Claude Desktop config
- [ ] Add LICENSE file
- [ ] Publish to npm registry
- [ ] Submit to MCP server registry

### 14. Validation
- [ ] Verify first-attempt code correctness rate with sample prompts
- [ ] Check all generated C# snippets compile against Board SDK v3.2.1 API surface
- [ ] Confirm `#if UNITY_ANDROID` guards present in all platform-dependent snippets
- [ ] Run full test suite and verify 24/24 tools passing
