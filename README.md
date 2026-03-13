# Board SDK MCP Server

MCP server that gives AI assistants structured access to the [Board SDK](https://board.fun) (`fun.board` v3.2.1) for Unity game development. Instead of hallucinating SDK APIs, your AI generates correct C# code with proper platform guards, async patterns, and caveats — on the first attempt.

## What's included

- **24 tools** across 4 SDK domains (Input, Session, Save Game, Application)
- **7 resources** with type schemas, changelog, error catalog, and platform guard reference
- Every tool response includes: API signature, complete C# code example, parameter docs, caveats, and related tools

## Install

```bash
npx board-sdk-mcp-server
```

No build step, no cloning. Just add the config below to your AI agent and it runs automatically.

### Prerequisites

- Node.js 20+

---

## Adding to your AI agent

### Claude Desktop

Edit `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "board-sdk": {
      "command": "npx",
      "args": ["-y", "board-sdk-mcp-server"]
    }
  }
}
```

Restart Claude Desktop. You'll see the Board SDK tools appear in the tool picker (hammer icon).

### Cursor

Create or edit `.cursor/mcp.json` in your project root:

```json
{
  "mcpServers": {
    "board-sdk": {
      "command": "npx",
      "args": ["-y", "board-sdk-mcp-server"]
    }
  }
}
```

Restart Cursor. The Board SDK tools will be available to the agent in Composer.

### Windsurf

Edit `~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "board-sdk": {
      "command": "npx",
      "args": ["-y", "board-sdk-mcp-server"]
    }
  }
}
```

### VS Code (Copilot)

Add to your VS Code `settings.json` or `.vscode/mcp.json`:

```json
{
  "mcp": {
    "servers": {
      "board-sdk": {
        "command": "npx",
        "args": ["-y", "board-sdk-mcp-server"]
      }
    }
  }
}
```

### Claude Code (CLI)

```bash
claude mcp add board-sdk -- npx -y board-sdk-mcp-server
```

### From source (development)

```bash
git clone <repo-url> && cd BoardMCP
npm install
npm run build
```

Then use `"command": "node", "args": ["/path/to/BoardMCP/dist/index.js"]` in any config above.

---

## Verifying it works

After adding the server to your agent, ask it something like:

> "How do I detect physical piece contacts on a Board?"

The agent should call `board_input_get_contacts` and return a structured response with a complete C# code example, platform guards, and caveats — not a generic guess.

Other good test prompts:

| Prompt                                 | Expected tools called                                     |
| -------------------------------------- | --------------------------------------------------------- |
| "Set up save games with cover images"  | `board_save_create`, `board_save_cover_image`             |
| "Add a second player to the session"   | `board_session_add_player`, `board_session_player_types`  |
| "Why are my contacts returning empty?" | `board_input_get_contacts`, `board_input_simulator_setup` |
| "Configure the pause screen"           | `board_app_pause_screen`, `board_app_pause_events`        |
| "What's the max save file size?"       | `board_save_storage_info`                                 |

## Available tools

### Input (`board_input_*`)

| Tool                             | What it returns                                            |
| -------------------------------- | ---------------------------------------------------------- |
| `board_input_get_contacts`       | `GetActiveContacts()` polling pattern with platform guards |
| `board_input_contact_lifecycle`  | `BoardContactPhase` state machine (Began → Moved → Ended)  |
| `board_input_configure_settings` | `BoardInputSettings` smoothing and piece set configuration |
| `board_input_simulator_setup`    | Editor simulator activation for testing without hardware   |
| `board_input_glyph_setup`        | Physical game piece detection with model file setup        |
| `board_input_debug_view`         | Visual debug overlay for contact positions and bounds      |

### Session (`board_session_*`)

| Tool                           | What it returns                                         |
| ------------------------------ | ------------------------------------------------------- |
| `board_session_get_players`    | Player roster access and `playersChanged` event pattern |
| `board_session_add_player`     | `PresentAddPlayerSelector()` with async/await pattern   |
| `board_session_replace_player` | `PresentReplacePlayerSelector()` with IL2CPP notes      |
| `board_session_reset_players`  | `ResetPlayers()` for returning to initial state         |
| `board_session_player_types`   | `BoardPlayerType` (Profile vs Guest) explanation        |
| `board_session_active_profile` | `activeProfile` vs `players[]` distinction              |

### Save Game (`board_save_*`)

| Tool                        | What it returns                                             |
| --------------------------- | ----------------------------------------------------------- |
| `board_save_create`         | `CreateSaveGame()` with auto player association             |
| `board_save_update`         | `UpdateSaveGame()` with checksum regeneration               |
| `board_save_load`           | `LoadSaveGame()` with player activation side-effect warning |
| `board_save_list`           | `GetSaveGamesMetadata()` with hydrated player info          |
| `board_save_cover_image`    | Cover image loading (432x243 PNG)                           |
| `board_save_storage_info`   | Storage limits (16MB payload, 64MB total)                   |
| `board_save_remove_players` | Player removal with auto-delete behavior                    |
| `board_save_remove_profile` | Active profile removal from save                            |

### Application (`board_app_*`)

| Tool                         | What it returns                                           |
| ---------------------------- | --------------------------------------------------------- |
| `board_app_pause_screen`     | `SetPauseScreenContext()` vs `UpdatePauseScreenContext()` |
| `board_app_profile_switcher` | Profile switcher overlay visibility control               |
| `board_app_exit`             | Clean exit with platform behavior differences             |
| `board_app_pause_events`     | Pause screen event subscription pattern                   |

## Available resources

| Resource                      | Contents                                     |
| ----------------------------- | -------------------------------------------- |
| `board://sdk/overview`        | SDK description, version, namespace map      |
| `board://sdk/types/contact`   | `BoardContact` struct — all 10 fields        |
| `board://sdk/types/player`    | `BoardPlayer` + `BoardSessionPlayer` schemas |
| `board://sdk/types/savegame`  | `BoardSaveGameMetadata` — all 11 fields      |
| `board://sdk/changelog`       | Changelog v2.0 → v3.2.1                      |
| `board://sdk/errors`          | Common errors and resolutions                |
| `board://sdk/platform-guards` | `#if UNITY_ANDROID` guard reference          |

## Development

```bash
npm run dev          # Run server with tsx (no build step)
npm run build        # Compile TypeScript to dist/
npm run typecheck    # Type-check without emitting
npm test             # Run tests
```

## Environment variables

| Variable            | Default | Description                                                |
| ------------------- | ------- | ---------------------------------------------------------- |
| `BOARD_SDK_VERSION` | `3.2.1` | SDK version to target (affects code examples for v2 vs v3) |
| `MCP_TRANSPORT`     | `stdio` | Transport mode: `stdio` or `sse`                           |
| `MCP_SSE_PORT`      | `3000`  | SSE server port (only when `MCP_TRANSPORT=sse`)            |
| `LOG_LEVEL`         | `info`  | Logging: `debug`, `info`, `warn`, `error`                  |
