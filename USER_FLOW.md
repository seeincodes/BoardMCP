# User Flow — Board SDK MCP Server

## Primary Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    Developer + AI Assistant Workflow                 │
└─────────────────────────────────────────────────────────────────────┘

 ┌───────────────────┐     ┌───────────────────┐     ┌───────────────────┐
 │  1. SETUP         │     │  2. CONNECT       │     │  3. ASK           │
 │                   │     │                   │     │                   │
 │  Developer adds   │────→│  AI assistant     │────→│  Developer asks   │
 │  board-sdk MCP    │     │  discovers 24     │     │  "How do I detect │
 │  to Claude config │     │  tools + 7        │     │  piece contacts?" │
 │                   │     │  resources         │     │                   │
 │  ~2 min           │     │  ~instant         │     │  ~10 sec          │
 └───────────────────┘     └───────────────────┘     └───────────────────┘
                                                              │
         ┌────────────────────────────────────────────────────┘
         ▼
 ┌───────────────────┐     ┌───────────────────┐     ┌───────────────────┐
 │  4. RESOLVE       │     │  5. GENERATE      │     │  6. INTEGRATE     │
 │                   │     │                   │     │                   │
 │  MCP server calls │────→│  AI generates C#  │────→│  Developer pastes │
 │  board_input_*    │     │  code with correct│     │  code into Unity  │
 │  tools, reads     │     │  platform guards, │     │  project; code    │
 │  board://sdk/*    │     │  async patterns,  │     │  compiles on      │
 │  resources        │     │  caveats inline   │     │  first attempt    │
 │                   │     │                   │     │                   │
 │  ~100ms           │     │  ~5 sec           │     │  ~30 sec          │
 └───────────────────┘     └───────────────────┘     └───────────────────┘
```

## MCP Tool Endpoints

### Input Tools

| Tool | Input Parameters | Response Summary |
|---|---|---|
| `board_input_get_contacts` | `contactTypes?: string[]` | Active contact schema, `Update()` polling example, empty-array-on-non-Android caveat |
| `board_input_contact_lifecycle` | _(none)_ | `BoardContactPhase` state machine diagram, handler code with `Began→Moved→Ended` |
| `board_input_configure_settings` | `smoothing?: number, rotation?: number, pieceSetFile?: string` | `BoardInputSettings` property guide with default values |
| `board_input_simulator_setup` | _(none)_ | Editor simulator activation steps, platform detection code |
| `board_input_glyph_setup` | `pieceSetFilename: string` | Glyph piece model configuration, model file download instructions |
| `board_input_debug_view` | _(none)_ | `enableDebugView` flag usage, development-only build flag setup |

### Session Tools

| Tool | Input Parameters | Response Summary |
|---|---|---|
| `board_session_get_players` | _(none)_ | `players[]` array schema, distinction from `activeProfile`, initial state (1 Profile player) |
| `board_session_add_player` | _(none)_ | `PresentAddPlayerSelector()` async/await pattern, `Task<bool>` return handling |
| `board_session_replace_player` | `sessionId: number` | `PresentReplacePlayerSelector()` usage, IL2CPP compatibility note |
| `board_session_reset_players` | _(none)_ | `ResetPlayers()` behavior, when to call (e.g., returning to main menu) |
| `board_session_player_types` | _(none)_ | `BoardPlayerType.Profile` vs `BoardPlayerType.Guest` explanation and use cases |
| `board_session_active_profile` | _(none)_ | `activeProfile` usage for save game UI vs `players[]` for in-game roster |

### Save Game Tools

| Tool | Input Parameters | Response Summary |
|---|---|---|
| `board_save_create` | `payload: string, description: string, coverImage?: string` | `CreateSaveGame()` with auto player association, metadata construction |
| `board_save_update` | `saveId: string, payload: string, metadata?: object` | `UpdateSaveGame()` with SHA-256 checksum regeneration behavior |
| `board_save_load` | `saveId: string` | `LoadSaveGame()` with player activation side-effect, `playersChanged` event warning |
| `board_save_list` | _(none)_ | `GetSaveGamesMetadata()` return schema, sort order, pagination |
| `board_save_cover_image` | `saveId: string` | `LoadSaveGameCoverImage()` returning `Texture2D`, 432x243 PNG spec |
| `board_save_storage_info` | _(none)_ | `GetAppStorageInfo()` with 16MB payload / 64MB total limits |
| `board_save_remove_players` | `saveId: string` | `RemovePlayersFromSaveGame()` with auto-delete-if-empty behavior |
| `board_save_remove_profile` | `saveId: string` | `RemoveActiveProfileFromSaveGame()` with deletion cascade |

### Application Tools

| Tool | Input Parameters | Response Summary |
|---|---|---|
| `board_app_pause_screen` | `context?: PauseScreenContext` | `SetPauseScreenContext()` (full replace) vs `UpdatePauseScreenContext()` (partial merge) |
| `board_app_profile_switcher` | `visible: boolean` | `ShowProfileSwitcher()` / `HideProfileSwitcher()` overlay button control |
| `board_app_exit` | _(none)_ | `Exit()` with platform differences (`EditorApplication.isPlaying = false` in editor) |
| `board_app_pause_events` | _(none)_ | Pause screen event subscription via `NativePollingBehaviour` per-frame polling |

## MCP Resources

| Resource URI | MIME Type | Contents |
|---|---|---|
| `board://sdk/overview` | `text/markdown` | SDK description, version 3.2.1, namespace map (Input, Session, Save, Core) |
| `board://sdk/types/contact` | `application/json` | `BoardContact` struct — all 10 fields with types and descriptions |
| `board://sdk/types/player` | `application/json` | `BoardPlayer` + `BoardSessionPlayer` schemas |
| `board://sdk/types/savegame` | `application/json` | `BoardSaveGameMetadata` — all 11 fields with types |
| `board://sdk/changelog` | `text/markdown` | Full changelog v2.0 → v3.2.1 |
| `board://sdk/errors` | `text/markdown` | Common errors and resolutions catalog |
| `board://sdk/platform-guards` | `text/markdown` | `#if UNITY_ANDROID && !UNITY_EDITOR` guard reference |

## Example Queries

| Developer Query | Expected Tool(s) Called | Expected Answer Contains |
|---|---|---|
| "How do I detect piece contacts on the board?" | `board_input_get_contacts`, `board_input_contact_lifecycle` | `GetActiveContacts()` polling in `Update()`, `BoardContactPhase` state machine, `#if UNITY_ANDROID` guard |
| "Set up save game with cover image" | `board_save_create`, `board_save_cover_image` | `CreateSaveGame()` with payload + description, 432x243 PNG spec, auto player association |
| "Add a second player to my game session" | `board_session_add_player`, `board_session_player_types` | `await PresentAddPlayerSelector()`, `Task<bool>` return, Profile vs Guest types |
| "Why are my contacts returning empty?" | `board_input_get_contacts`, `board_input_simulator_setup` | Empty array on non-Android caveat, editor simulator activation steps |
| "How do I handle the pause screen?" | `board_app_pause_screen`, `board_app_pause_events` | `SetPauseScreenContext()` vs `UpdatePauseScreenContext()`, `NativePollingBehaviour` pattern |
| "Migrate my v2 code to v3" | prompt: `board/upgrade-from-v2` | Namespace changes, renamed classes, breaking API changes |
| "What's the max save file size?" | `board_save_storage_info` | 16MB per payload, 64MB total app storage, `GetMaxPayloadSize()` / `GetMaxAppStorage()` |
