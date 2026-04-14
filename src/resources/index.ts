import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { formatPieceSetCatalog } from "../piece-sets.js";

export function registerResources(server: McpServer) {
  server.registerResource("SDK Overview", "board://sdk/overview", {
    description: "Board SDK description, version, and namespace map",
    mimeType: "text/markdown",
  }, async () => ({
    contents: [
      {
        uri: "board://sdk/overview",
        mimeType: "text/markdown",
        text: OVERVIEW_CONTENT,
      },
    ],
  }));

  server.registerResource("Contact Types", "board://sdk/types/contact", {
    description: "BoardContact struct schema with all fields",
    mimeType: "application/json",
  }, async () => ({
    contents: [
      {
        uri: "board://sdk/types/contact",
        mimeType: "application/json",
        text: JSON.stringify(CONTACT_SCHEMA, null, 2),
      },
    ],
  }));

  server.registerResource("Player Types", "board://sdk/types/player", {
    description: "BoardPlayer and BoardSessionPlayer schemas",
    mimeType: "application/json",
  }, async () => ({
    contents: [
      {
        uri: "board://sdk/types/player",
        mimeType: "application/json",
        text: JSON.stringify(PLAYER_SCHEMA, null, 2),
      },
    ],
  }));

  server.registerResource("Save Game Types", "board://sdk/types/savegame", {
    description: "BoardSaveGameMetadata full schema",
    mimeType: "application/json",
  }, async () => ({
    contents: [
      {
        uri: "board://sdk/types/savegame",
        mimeType: "application/json",
        text: JSON.stringify(SAVEGAME_SCHEMA, null, 2),
      },
    ],
  }));

  server.registerResource("Changelog", "board://sdk/changelog", {
    description: "Board SDK changelog from v2.0 to v3.3.0",
    mimeType: "text/markdown",
  }, async () => ({
    contents: [
      {
        uri: "board://sdk/changelog",
        mimeType: "text/markdown",
        text: CHANGELOG_CONTENT,
      },
    ],
  }));

  server.registerResource("Common Errors", "board://sdk/errors", {
    description: "Common Board SDK errors and resolutions",
    mimeType: "text/markdown",
  }, async () => ({
    contents: [
      {
        uri: "board://sdk/errors",
        mimeType: "text/markdown",
        text: ERRORS_CONTENT,
      },
    ],
  }));

  server.registerResource("Piece Sets", "board://sdk/piece-sets", {
    description:
      "Catalog of available Board piece set models for physical game piece (glyph) recognition",
    mimeType: "text/markdown",
  }, async () => ({
    contents: [
      {
        uri: "board://sdk/piece-sets",
        mimeType: "text/markdown",
        text: formatPieceSetCatalog(),
      },
    ],
  }));

  server.registerResource("Platform Guards", "board://sdk/platform-guards", {
    description: "#if UNITY_ANDROID && !UNITY_EDITOR guards reference",
    mimeType: "text/markdown",
  }, async () => ({
    contents: [
      {
        uri: "board://sdk/platform-guards",
        mimeType: "text/markdown",
        text: PLATFORM_GUARDS_CONTENT,
      },
    ],
  }));
}

const OVERVIEW_CONTENT = `# Board SDK Overview

**Package:** \`fun.board\`
**Version:** 3.3.0
**Platform:** Unity (Android)

Board is a tabletop gaming platform with physical piece tracking. The SDK provides Unity developers with APIs for physical input detection (including glyph/piece recognition via piece set models), multiplayer session management, cloud save games, and application lifecycle controls.

## Namespaces

| Namespace | Purpose | Key Classes |
|---|---|---|
| \`Board.Input\` | Physical contact/piece detection | \`BoardInput\`, \`BoardContact\`, \`BoardContactType\`, \`BoardInputSettings\`, \`BoardUIInputModule\` |
| \`Board.Session\` | Multiplayer player management | \`BoardSession\`, \`BoardSessionPlayer\`, \`BoardPlayer\`, \`AIPlayerType\` |
| \`Board.Save\` | Cloud-backed save games | \`BoardSaveGameManager\`, \`BoardSaveGameMetadata\`, \`BoardSaveGamePlayer\` |
| \`Board.Core\` | App lifecycle and pause screen | \`BoardApplication\`, \`PauseScreenContext\`, \`PauseScreenEvent\` |

## Piece Sets

Physical game pieces (glyphs) are recognized via TensorFlow Lite models placed in \`StreamingAssets/Board/PieceSets/\` as \`.bytes\` files. Available piece sets: **arcade**, **thrasos_arcade**, **chop_chop**, **mushka**, **chop_chop_mushka** (combined), **omakase**, **save_the_bloogs**. See \`board://sdk/piece-sets\` resource for full catalog with versions and game associations.

## Critical Platform Note

All Board SDK methods with real behavior are wrapped in \`#if UNITY_ANDROID && !UNITY_EDITOR\`. On non-Android platforms and in the Unity Editor (without the simulator), SDK methods either return empty/default values or are no-ops.
`;

const CONTACT_SCHEMA = {
  type: "BoardContact",
  namespace: "Board.Input",
  description: "Represents a single physical contact on the Board surface",
  fields: [
    { name: "contactId", type: "int", description: "Unique identifier for this contact in the current session" },
    { name: "screenPosition", type: "Vector2", description: "Current position in screen-space pixel coordinates" },
    { name: "previousScreenPosition", type: "Vector2", description: "Position in the previous frame" },
    { name: "orientation", type: "float", description: "Orientation in radians clockwise from vertical" },
    { name: "phase", type: "BoardContactPhase", description: "Contact lifecycle phase", enum: ["None", "Began", "Moved", "Stationary", "Ended", "Canceled"] },
    { name: "type", type: "BoardContactType", description: "Type of contact", enum: ["Finger", "Glyph"] },
    { name: "glyphId", type: "int", description: "Glyph piece identifier; -1 for non-Glyph contacts" },
    { name: "isTouched", type: "bool", description: "Whether the piece is being physically touched (Glyph only)" },
    { name: "bounds", type: "Bounds", description: "Screen-space bounding box encapsulating the contact" },
    { name: "timestamp", type: "double", description: "Realtime seconds (same timeline as Time.realtimeSinceStartup)" },
  ],
};

const PLAYER_SCHEMA = {
  types: [
    {
      type: "BoardPlayer",
      namespace: "Board.Core",
      description: "A Board platform user profile",
      fields: [
        { name: "id", type: "string", description: "Unique persistent player identifier" },
        { name: "name", type: "string", description: "Display name" },
        { name: "avatarUrl", type: "string", description: "URL to the player's avatar image" },
      ],
    },
    {
      type: "BoardSessionPlayer",
      namespace: "Board.Session",
      description: "A player in the current game session",
      fields: [
        { name: "id", type: "string", description: "Unique player identifier" },
        { name: "name", type: "string", description: "Display name" },
        { name: "type", type: "BoardPlayerType", description: "Player type", enum: ["Profile", "Guest"] },
        { name: "avatarUrl", type: "string", description: "URL to the player's avatar image" },
      ],
    },
    {
      type: "BoardPlayerType",
      namespace: "Board.Session",
      description: "Enum distinguishing signed-in profiles, anonymous guests, and AI players",
      values: [
        { name: "Profile", description: "Signed-in user with persistent identity across sessions" },
        { name: "Guest", description: "Anonymous temporary player, identity does not persist" },
        { name: "AI", description: "AI player registered via SetAIPlayerTypes(). Session-only, no persistent ID. Game is responsible for all AI behavior." },
      ],
    },
  ],
};

const SAVEGAME_SCHEMA = {
  type: "BoardSaveGameMetadata",
  namespace: "Board.Save",
  description: "Metadata for a cloud-backed save game",
  fields: [
    { name: "id", type: "string", description: "Unique save game identifier (GUID string)" },
    { name: "description", type: "string", description: "Human-readable save name (max 100 chars)" },
    { name: "gameVersion", type: "string", description: "Developer-supplied game version string" },
    { name: "playedTime", type: "ulong", description: "Total played time in seconds" },
    { name: "createdAt", type: "ulong", description: "Unix timestamp in milliseconds" },
    { name: "updatedAt", type: "ulong", description: "Unix timestamp in milliseconds" },
    { name: "playerIds", type: "string[]", description: "IDs of players associated with this save" },
    { name: "players", type: "BoardSaveGamePlayer[]", description: "Hydrated player info (populated by GetSaveGamesMetadata)" },
    { name: "hasCoverImage", type: "bool", description: "Whether a 432x243 PNG cover image exists" },
    { name: "payloadChecksum", type: "string", description: "SHA-256 hex of save payload for integrity verification" },
  ],
  limits: {
    maxPayloadSize: "16MB (16777216 bytes)",
    maxAppStorage: "64MB",
    coverImageDimensions: "432x243 PNG",
    maxDescriptionLength: 100,
  },
};

const CHANGELOG_CONTENT = `# Board SDK Changelog

## v3.3.0 (Current)
- Added \`BoardSession.SetAIPlayerTypes()\` for registering AI player types in the platform player selector
- Added \`BoardPlayerType.AI\` enum value for AI session players
- \`BoardUIInputModule\` now automatically disables competing input modules (e.g., \`InputSystemUIInputModule\`) on Board hardware — no manual toggling needed
- Android builds now fail at build time if default screen orientation is not Landscape Left
- New input simulator icon sets for Omakase and Thrasos Arcade piece sets
- Contact type and Glyph ID overlay added to input simulator UI

## v3.2.1
- Fixed race condition in \`BoardSaveGameManager.LoadSaveGame()\` when called during scene transitions
- Improved \`BoardInput\` contact deduplication for simultaneous glyph + finger contacts
- Updated \`ImageProcessor\` to handle non-standard PNG color spaces in cover images

## v3.2.0
- Added \`BoardApplication.UpdatePauseScreenContext()\` for partial context merges
- Added \`BoardInput.enableDebugView\` for visual contact debugging
- Improved \`BoardContactTypeMask\` performance for multi-type filtering

## v3.1.0
- Added \`BoardSaveGameManager.RemoveActiveProfileFromSaveGame()\` convenience method
- Added \`BoardSession.activeProfile\` property for direct system profile access
- Fixed \`playersChanged\` event not firing after \`ResetPlayers()\` in some edge cases

## v3.0.0 (Breaking)
- **BREAKING:** Renamed namespace \`Board.SDK\` → \`Board.Core\`
- **BREAKING:** Renamed \`BoardSDK\` class → \`BoardApplication\`
- **BREAKING:** Renamed \`BoardSDK.Quit()\` → \`BoardApplication.Exit()\`
- **BREAKING:** Moved \`BoardPlayer\` from \`Board.SDK\` to \`Board.Core\`
- **BREAKING:** \`BoardSaveGameManager\` methods now return \`Task<T>\` instead of using callbacks
- Added \`Board.Input\` namespace (previously part of \`Board.SDK\`)
- Added \`Board.Session\` namespace (previously part of \`Board.SDK\`)
- Added \`Board.Save\` namespace (previously part of \`Board.SDK\`)

## v2.0.0
- Initial public release
- \`BoardInput.GetActiveContacts()\` for physical contact detection
- \`BoardSession\` for player management
- \`BoardSaveGameManager\` for cloud save games
- \`BoardSDK\` for application lifecycle
`;

const ERRORS_CONTENT = `# Board SDK Common Errors

## Input Errors

### GetActiveContacts() returns empty array
**Cause:** Running in Unity Editor without the Board simulator active, or running on a non-Android platform.
**Fix:** Enable the Board simulator (Window > Board > Input Simulator) or test on a physical Board device.

### Contact positions are jittery or unstable
**Cause:** Translation/rotation smoothing is set too low.
**Fix:** Increase \`BoardInputSettings.translationSmoothing\` and \`rotationSmoothing\` values (0.3-0.7 recommended).

### Glyph contacts not detected
**Cause:** Piece set model file not found, not configured, or version mismatch with physical pieces.
**Fix:** Ensure \`BoardInputSettings.pieceSetModelFilename\` matches a \`.bytes\` file in \`StreamingAssets/Board/PieceSets/\`. Available piece sets: arcade, thrasos_arcade, chop_chop, mushka, chop_chop_mushka, omakase, save_the_bloogs. Use the \`board://sdk/piece-sets\` resource or \`board_input_list_piece_sets\` tool to see the full catalog.

### Wrong glyph IDs returned for pieces
**Cause:** Piece set model version does not match the physical pieces being used.
**Fix:** Ensure you are using the piece set model version that matches the physical pieces shipped with your game. Each version has specific glyph ID assignments.

### BoardUIInputModule not receiving events in Landscape Left orientation
**Cause:** Device rotated to Landscape Left but input module not configured for landscape mode.
**Fix:** Ensure \`BoardUIInputModule.SetOrientation()\` is called after device rotation. For Landscape Left specifically, set \`orientation = UIOrientation.LandscapeLeft\`.

## Session Errors

### PresentAddPlayerSelector() hangs
**Cause:** Not awaiting the Task<bool> return value, or calling from a synchronous context.
**Fix:** Use \`async void\` for the calling method and \`await\` the call.

### IL2CPP build crashes on player selector
**Cause:** Board SDK reflection metadata stripped by IL2CPP linker.
**Fix:** Ensure \`link.xml\` from the Board SDK package is included in your project.

## Save Game Errors

### CreateSaveGame() throws storage limit exception
**Cause:** Payload exceeds 16MB or total app storage exceeds 64MB.
**Fix:** Check \`GetMaxPayloadSize()\` and \`GetAppStorageInfo()\` before saving. Compress or reduce payload.

### LoadSaveGame() causes unexpected player roster change
**Cause:** LoadSaveGame() activates saved players as a side-effect.
**Fix:** Subscribe to \`BoardSession.playersChanged\` before calling \`LoadSaveGame()\`.

### Checksum mismatch on load
**Cause:** Save data corruption during upload or storage.
**Fix:** Catch the exception and prompt the user to create a new save. The corrupted save should be deleted.

## Application Errors

### Pause screen context not updating
**Cause:** Using \`SetPauseScreenContext()\` when you meant \`UpdatePauseScreenContext()\`, clearing other fields.
**Fix:** Use \`UpdatePauseScreenContext()\` for partial updates; use \`SetPauseScreenContext()\` only for full replacement.

### Exit() does nothing in Editor
**Cause:** Expected behavior — \`Exit()\` sets \`EditorApplication.isPlaying = false\`, which stops play mode rather than quitting Unity.
**Fix:** This is correct. On Android, it calls \`Application.Quit()\`.
`;

const PLATFORM_GUARDS_CONTENT = `# Board SDK Platform Guards

## Critical Rule

Every Board SDK method with real behavior is wrapped in \`#if UNITY_ANDROID && !UNITY_EDITOR\`. Your code must use the same guards to prevent:
- Compile errors on non-Android platforms
- Unexpected empty/default return values in the Editor
- Silent no-ops that make debugging difficult

## Guard Pattern

\`\`\`csharp
#if UNITY_ANDROID && !UNITY_EDITOR
    // Board SDK calls go here
    var contacts = BoardInput.GetActiveContacts();
#endif
\`\`\`

## Which APIs Need Guards

### Always guard (native Android only):
- \`BoardInput.GetActiveContacts()\`
- \`BoardInput.enableDebugView\`
- \`BoardInput.Settings\` (set)
- All \`NativePollingBehaviour\` interactions

### Safe without guards (managed C# with editor mocks):
- \`BoardSession.players\`
- \`BoardSession.activeProfile\`
- \`BoardSession.PresentAddPlayerSelector()\` (returns false in editor)
- \`BoardSession.PresentReplacePlayerSelector()\` (returns false in editor)
- \`BoardSaveGameManager.*\` (uses editor mock storage)
- \`BoardApplication.SetPauseScreenContext()\` (no-op in editor)
- \`BoardApplication.Exit()\` (stops play mode in editor)

## Editor Simulator

For \`BoardInput\` testing in the Editor, use the Board Input Simulator:
1. Window > Board > Input Simulator
2. Enable "Simulate Contacts"
3. Input calls will return simulated data instead of empty arrays

## Build Configuration

For development builds that need Board SDK debug features:
\`\`\`csharp
#if UNITY_ANDROID && !UNITY_EDITOR
    BoardInput.enableDebugView = true;
#elif UNITY_EDITOR
    Debug.Log("Debug view only available on Board hardware");
#endif
\`\`\`
`;
