import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { buildToolResponse, type ToolResponse } from "../response-builder.js";

export function registerSessionTools(server: McpServer) {
  server.registerTool("board_session_get_players", {
    title: "Get Players",
    description:
      "Returns guidance on accessing the current player roster via BoardSession.players and understanding the distinction from activeProfile.",
  }, async () => {
    const response: ToolResponse = {
      summary:
        "Accesses the current list of players in the Board session. Populated at launch with one Profile player; more can be added via PresentAddPlayerSelector().",
      api_signature: "BoardSession.players (BoardSessionPlayer[])",
      code_example: `using Board.Session;
using UnityEngine;

public class PlayerRoster : MonoBehaviour
{
    void Start()
    {
        // Subscribe to roster changes
        BoardSession.playersChanged += OnPlayersChanged;

        // Read initial roster (always has at least one Profile player)
        DisplayPlayers();
    }

    void OnDestroy()
    {
        BoardSession.playersChanged -= OnPlayersChanged;
    }

    void OnPlayersChanged()
    {
        DisplayPlayers();
    }

    void DisplayPlayers()
    {
        var players = BoardSession.players;
        Debug.Log($"Session has {players.Length} player(s):");

        foreach (var player in players)
        {
            Debug.Log($"  {player.name} (type: {player.type}, id: {player.id})");
        }
    }
}`,
      parameters: [],
      returns: {
        type: "BoardSessionPlayer[]",
        description:
          "Array of players currently in the session. Each player has: id, name, type (Profile or Guest), avatarUrl.",
      },
      caveats: [
        "players[] always contains at least one Profile player at launch.",
        "players[] is distinct from activeProfile — the active profile is the system-level profile used for save game ownership, not the in-game roster.",
        "LoadSaveGame() modifies players[] to match the save's player list, triggering the playersChanged event.",
        "Always subscribe to playersChanged to react to roster changes from any source (add, replace, reset, load).",
      ],
      related_tools: [
        "board_session_add_player",
        "board_session_active_profile",
        "board_session_player_types",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_session_add_player", {
    title: "Add Player",
    description:
      "Explains how to present the Board player selector UI to add an additional player to the session using PresentAddPlayerSelector().",
  }, async () => {
    const response: ToolResponse = {
      summary:
        "Presents the Board system's player selector UI to add a new player to the session. Returns Task<bool> indicating success.",
      api_signature:
        "BoardSession.PresentAddPlayerSelector() → Task<bool>",
      code_example: `using Board.Session;
using UnityEngine;
using UnityEngine.UI;

public class AddPlayerButton : MonoBehaviour
{
    [SerializeField] private Button addButton;

    void Start()
    {
        addButton.onClick.AddListener(OnAddPlayerClicked);
    }

    async void OnAddPlayerClicked()
    {
        addButton.interactable = false;

        bool success = await BoardSession.PresentAddPlayerSelector();

        if (success)
        {
            Debug.Log($"Player added! Session now has {BoardSession.players.Length} player(s)");
        }
        else
        {
            Debug.Log("Player addition was canceled");
        }

        addButton.interactable = true;
    }
}`,
      parameters: [],
      returns: {
        type: "Task<bool>",
        description:
          "true if a player was added, false if the user canceled the selector. Must be awaited.",
      },
      caveats: [
        "Returns Task<bool> — must be awaited. Do not fire-and-forget.",
        "The selector UI is a system overlay managed by the Board platform — your game is paused while it's visible.",
        "On success, the playersChanged event fires automatically. Do not manually poll players[] after calling.",
        "Use async void only on Unity lifecycle methods (button handlers via AddListener). For other contexts, use async Task.",
        "IL2CPP: This method works with IL2CPP but requires the Board SDK's link.xml to preserve reflection metadata.",
        "AI player types registered via SetAIPlayerTypes() appear as options in this selector alongside Profile and Guest players.",
      ],
      related_tools: [
        "board_session_get_players",
        "board_session_replace_player",
        "board_session_player_types",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_session_replace_player", {
    title: "Replace Player",
    description:
      "Explains how to replace an existing player in the session using PresentReplacePlayerSelector().",
    inputSchema: {
      sessionId: z
        .number()
        .describe("The session index of the player to replace (0-based index into BoardSession.players)."),
    },
  }, async (args) => {
    const response: ToolResponse = {
      summary:
        "Presents the Board system's player selector UI to replace an existing player at a specific session index.",
      api_signature:
        "BoardSession.PresentReplacePlayerSelector(int sessionId) → Task<bool>",
      code_example: `using Board.Session;
using UnityEngine;

public class ReplacePlayerHandler : MonoBehaviour
{
    public async void ReplacePlayer(int sessionIndex)
    {
        if (sessionIndex < 0 || sessionIndex >= BoardSession.players.Length)
        {
            Debug.LogError($"Invalid session index: {sessionIndex}");
            return;
        }

        var playerToReplace = BoardSession.players[sessionIndex];
        Debug.Log($"Replacing player: {playerToReplace.name}");

        bool success = await BoardSession.PresentReplacePlayerSelector(${args.sessionId});

        if (success)
        {
            var newPlayer = BoardSession.players[${args.sessionId}];
            Debug.Log($"Replaced with: {newPlayer.name}");
        }
        else
        {
            Debug.Log("Replacement was canceled");
        }
    }
}`,
      parameters: [
        {
          name: "sessionId",
          type: "int",
          description:
            "0-based index into BoardSession.players[] identifying which player slot to replace.",
          required: true,
        },
      ],
      returns: {
        type: "Task<bool>",
        description:
          "true if the player was replaced, false if the user canceled. Must be awaited.",
      },
      caveats: [
        "Returns Task<bool> — must be awaited. Same async pattern as PresentAddPlayerSelector().",
        "The sessionId is a 0-based index into the current players[] array, not a player ID.",
        "If the sessionId is out of range, the method may throw or silently fail depending on SDK version.",
        "IL2CPP: Requires Board SDK's link.xml for reflection preservation. Without it, the Task<bool> return may fail at runtime on IL2CPP builds.",
        "The playersChanged event fires on success. The replaced player object at players[sessionId] is a new instance.",
      ],
      related_tools: [
        "board_session_add_player",
        "board_session_get_players",
        "board_session_reset_players",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_session_reset_players", {
    title: "Reset Players",
    description:
      "Explains when and how to use BoardSession.ResetPlayers() to restore the player roster to its initial state.",
  }, async () => {
    const response: ToolResponse = {
      summary:
        "Resets the session's player roster to its initial state (one Profile player). Use when returning to the main menu or starting a new game.",
      api_signature: "BoardSession.ResetPlayers()",
      code_example: `using Board.Session;
using UnityEngine;

public class MainMenu : MonoBehaviour
{
    public void OnReturnToMainMenu()
    {
        // Reset to initial state: single profile player
        BoardSession.ResetPlayers();
        Debug.Log($"Players reset. Now has {BoardSession.players.Length} player(s)");
    }
}`,
      parameters: [],
      returns: {
        type: "void",
        description:
          "Resets players[] to contain only the original Profile player. Fires playersChanged.",
      },
      caveats: [
        "Triggers the playersChanged event — any UI bound to the player roster will update automatically.",
        "Call this when returning to the main menu, starting a new game, or abandoning a session.",
        "After reset, players[] will have exactly one entry: the system profile player.",
        "Does NOT affect save games — saved player associations remain intact in cloud storage.",
      ],
      related_tools: [
        "board_session_get_players",
        "board_session_add_player",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_session_player_types", {
    title: "Player Types",
    description:
      "Explains the BoardPlayerType enum (Profile vs Guest) and when each type appears in the session.",
  }, async () => {
    const response: ToolResponse = {
      summary:
        "Describes the two player types in Board sessions: Profile (signed-in users with persistent identity) and Guest (anonymous temporary players).",
      api_signature: "BoardPlayerType { Profile, Guest }",
      code_example: `using Board.Session;
using UnityEngine;

public class PlayerTypeHandler : MonoBehaviour
{
    void DisplayPlayerInfo()
    {
        foreach (var player in BoardSession.players)
        {
            switch (player.type)
            {
                case BoardPlayerType.Profile:
                    // Persistent user — has unique ID, name, avatar
                    Debug.Log($"Profile: {player.name} (id: {player.id})");
                    break;
                case BoardPlayerType.Guest:
                    // Temporary player — no persistent identity
                    Debug.Log($"Guest: {player.name} (session-only)");
                    break;
            }
        }
    }
}`,
      parameters: [],
      returns: {
        type: "BoardPlayerType",
        description:
          "Enum: Profile (signed-in user with persistent ID) or Guest (anonymous, session-only).",
      },
      caveats: [
        "The initial player is always a Profile. Guest players can be added via PresentAddPlayerSelector().",
        "Guest players have a name but no persistent ID — their identity does not survive app restarts.",
        "Save games associate with player IDs. Guest players can be part of a save, but cannot be restored across sessions.",
        "Use player.type to decide whether to show profile-specific UI (e.g., achievements, friend lists).",
        "BoardPlayerType.AI players are added when a user selects an AI type from the player selector. The game is responsible for all AI behavior.",
      ],
      related_tools: [
        "board_session_get_players",
        "board_session_active_profile",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_session_active_profile", {
    title: "Active Profile",
    description:
      "Explains the distinction between BoardSession.activeProfile and BoardSession.players, and when to use each.",
  }, async () => {
    const response: ToolResponse = {
      summary:
        "BoardSession.activeProfile is the system-level signed-in profile — distinct from players[] which is the in-game roster. Use activeProfile for save game ownership UI.",
      api_signature: "BoardSession.activeProfile (BoardPlayer)",
      code_example: `using Board.Session;
using UnityEngine;

public class SaveGameUI : MonoBehaviour
{
    void ShowSaveGameScreen()
    {
        // Use activeProfile for save game ownership/attribution
        var profile = BoardSession.activeProfile;
        Debug.Log($"Saving for profile: {profile.name} (id: {profile.id})");

        // Use players[] for the in-game roster
        Debug.Log($"Current game has {BoardSession.players.Length} player(s):");
        foreach (var player in BoardSession.players)
        {
            Debug.Log($"  {player.name} ({player.type})");
        }
    }
}`,
      parameters: [],
      returns: {
        type: "BoardPlayer",
        description:
          "The system-level active profile. Always a Profile type (never Guest). Has id, name, avatarUrl.",
      },
      caveats: [
        "activeProfile is always the device owner's profile — it does NOT change when players are added/replaced.",
        "players[] can contain multiple players including guests; activeProfile is always exactly one Profile.",
        "Use activeProfile for save game attribution, leaderboard submissions, and profile-specific settings.",
        "Use players[] for in-game rosters, turn order, and multiplayer game logic.",
        "activeProfile is available immediately at app launch — no async loading required.",
      ],
      related_tools: [
        "board_session_get_players",
        "board_session_player_types",
        "board_save_create",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_session_ai_players", {
    title: "AI Players",
    description:
      "Explains how to register AI player types with the Board session using BoardSession.SetAIPlayerTypes(), so they appear as options in the platform player selector.",
    inputSchema: {
      types: z
        .array(
          z.object({
            name: z.string().max(100).describe("Display name for this AI type (e.g. 'Easy', 'Hard')."),
            description: z.string().max(200).optional().describe("Optional description shown in the selector UI."),
          })
        )
        .describe("AI player types to register. These appear as options in the Board player selector UI."),
    },
  }, async (args) => {
    const typeEntries = args.types
      .map((t) => {
        const escapedName = t.name.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
        if (t.description) {
          const escapedDesc = t.description.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
          return `new AIPlayerType { name = "${escapedName}", description = "${escapedDesc}" }`;
        }
        return `new AIPlayerType { name = "${escapedName}" }`;
      })
      .join(",\n        ");

    const response: ToolResponse = {
      summary:
        "Registers AI player types with the Board session. Registered types appear as options in the platform player selector UI. The game is fully responsible for all AI behavior — the SDK provides UI and session integration only.",
      api_signature: "BoardSession.SetAIPlayerTypes(AIPlayerType[] types)",
      code_example: `using Board.Session;
using UnityEngine;

public class AIPlayerSetup : MonoBehaviour
{
    void Start()
    {
        // Subscribe to roster changes to detect when AI players are added
        BoardSession.playersChanged += OnPlayersChanged;

        // Register AI player types before presenting the player selector
        BoardSession.SetAIPlayerTypes(new[]
        {
        ${typeEntries}
        });
    }

    void OnDestroy()
    {
        BoardSession.playersChanged -= OnPlayersChanged;
    }

    void OnPlayersChanged()
    {
        // Check for newly added AI players and start your AI controller
        foreach (var player in BoardSession.players)
        {
            if (player.type == BoardPlayerType.AI)
            {
                // Your game is responsible for all AI behavior
                Debug.Log($"AI player in session: {player.name}");
            }
        }
    }
}`,
      parameters: [
        {
          name: "types",
          type: "AIPlayerType[]",
          description:
            "Array of AI player type definitions. Each has a name (displayed in the selector) and optional description.",
          required: true,
        },
      ],
      returns: {
        type: "void",
        description: "Registered types appear immediately as options in the Board player selector UI.",
      },
      caveats: [
        "The SDK provides UI and session integration only. Your game is fully responsible for all AI behavior — movement, decisions, and game logic.",
        "Registered types persist until the next SetAIPlayerTypes() call. Call again to update the available types.",
        "Call SetAIPlayerTypes() before presenting the player selector, not after.",
        "AI players appear alongside Profile and Guest options in the Board player selector UI.",
        "AI players added to the session have BoardPlayerType.AI. Check player.type to distinguish them from human players.",
        "AI players do not have persistent IDs — they are session-only, similar to Guest players.",
      ],
      related_tools: [
        "board_session_add_player",
        "board_session_get_players",
        "board_session_player_types",
      ],
      since_version: "3.3.0",
    };

    return buildToolResponse(response);
  });
}
