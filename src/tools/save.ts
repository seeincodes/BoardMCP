import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { buildToolResponse, type ToolResponse } from "../response-builder.js";

export function registerSaveTools(server: McpServer) {
  server.registerTool("board_save_create", {
    title: "Create Save Game",
    description:
      "Explains how to create a new cloud-backed save game with BoardSaveGameManager.CreateSaveGame(), including payload, description, and optional cover image.",
    inputSchema: {
      payload: z.string().describe("Description of the save game payload data format."),
      description: z.string().describe("Human-readable save name (max 100 chars)."),
      coverImage: z.string().optional().describe("Whether to include a cover image."),
    },
  }, async (args) => {
    const response: ToolResponse = {
      summary:
        "Creates a new cloud-backed save game. Automatically associates current BoardSession.players with the save.",
      api_signature:
        "BoardSaveGameManager.CreateSaveGame(byte[] payload, string description, Texture2D coverImage = null) → Task<BoardSaveGameMetadata>",
      code_example: `using Board.Save;
using Board.Session;
using UnityEngine;
using System.Text;

public class SaveGameCreator : MonoBehaviour
{
    public async void CreateNewSave()
    {
        // Serialize your game state to bytes
        string gameStateJson = JsonUtility.ToJson(myGameState);
        byte[] payload = Encoding.UTF8.GetBytes(gameStateJson);

        // Create the save (players are auto-associated)
        var metadata = await BoardSaveGameManager.CreateSaveGame(
            payload,
            "${args.description}"${args.coverImage ? ",\n            capturedScreenshot" : ""}
        );

        Debug.Log($"Save created: {metadata.id}");
        Debug.Log($"  Description: {metadata.description}");
        Debug.Log($"  Players: {metadata.playerIds.Length}");
        Debug.Log($"  Checksum: {metadata.payloadChecksum}");
    }
}`,
      parameters: [
        {
          name: "payload",
          type: "byte[]",
          description: "Serialized game state. Max 16MB (GetMaxPayloadSize()).",
          required: true,
        },
        {
          name: "description",
          type: "string",
          description: "Human-readable save name. Max 100 characters.",
          required: true,
        },
        {
          name: "coverImage",
          type: "Texture2D",
          description:
            "Optional cover image. Will be resized to 432x243 PNG by ImageProcessor.",
          required: false,
        },
      ],
      returns: {
        type: "Task<BoardSaveGameMetadata>",
        description:
          "Metadata of the created save including id, description, checksum, playerIds, timestamps.",
      },
      caveats: [
        "Automatically associates BoardSession.players with the save — you do not need to pass player IDs manually.",
        "Payload max size is 16MB (check GetMaxPayloadSize()). Total app storage is 64MB (GetMaxAppStorage()).",
        "Cover images are standardized to 432x243 PNG regardless of input size.",
        "The returned metadata.payloadChecksum is a SHA-256 hex of the payload for integrity verification.",
        "This is an async operation — must be awaited. Fires network requests to Board cloud storage.",
      ],
      related_tools: [
        "board_save_update",
        "board_save_load",
        "board_save_storage_info",
        "board_save_cover_image",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_save_update", {
    title: "Update Save Game",
    description:
      "Explains how to update an existing save game's payload and metadata using BoardSaveGameManager.UpdateSaveGame().",
    inputSchema: {
      saveId: z.string().describe("The GUID string of the save game to update."),
    },
  }, async (args) => {
    const response: ToolResponse = {
      summary:
        "Updates an existing save game's payload and/or metadata. Regenerates the SHA-256 checksum.",
      api_signature:
        "BoardSaveGameManager.UpdateSaveGame(string saveId, byte[] payload, string description = null, Texture2D coverImage = null) → Task<BoardSaveGameMetadata>",
      code_example: `using Board.Save;
using UnityEngine;
using System.Text;

public class SaveGameUpdater : MonoBehaviour
{
    public async void UpdateExistingSave(string saveId)
    {
        string gameStateJson = JsonUtility.ToJson(myGameState);
        byte[] payload = Encoding.UTF8.GetBytes(gameStateJson);

        var metadata = await BoardSaveGameManager.UpdateSaveGame(
            "${args.saveId}",
            payload,
            "Updated save - Level 5 complete"
        );

        Debug.Log($"Save updated: {metadata.id}");
        Debug.Log($"  New checksum: {metadata.payloadChecksum}");
        Debug.Log($"  Updated at: {metadata.updatedAt}");
    }
}`,
      parameters: [
        {
          name: "saveId",
          type: "string",
          description: "GUID of the save game to update.",
          required: true,
        },
        {
          name: "payload",
          type: "byte[]",
          description: "New serialized game state. Replaces the previous payload entirely.",
          required: true,
        },
        {
          name: "description",
          type: "string",
          description: "Optional new description. Pass null to keep existing.",
          required: false,
        },
        {
          name: "coverImage",
          type: "Texture2D",
          description: "Optional new cover image. Pass null to keep existing.",
          required: false,
        },
      ],
      returns: {
        type: "Task<BoardSaveGameMetadata>",
        description: "Updated metadata with new checksum, updatedAt timestamp.",
      },
      caveats: [
        "The payload is fully replaced — there is no partial/delta update. Send the complete game state.",
        "The SHA-256 checksum is regenerated from the new payload automatically.",
        "updatedAt timestamp is set server-side. playedTime is not automatically updated — manage it yourself.",
        "Player associations are NOT changed by UpdateSaveGame(). Use RemovePlayersFromSaveGame() to modify them.",
      ],
      related_tools: [
        "board_save_create",
        "board_save_load",
        "board_save_list",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_save_load", {
    title: "Load Save Game",
    description:
      "Explains how to load a save game with BoardSaveGameManager.LoadSaveGame(), including the critical player activation side-effect.",
    inputSchema: {
      saveId: z.string().describe("The GUID string of the save game to load."),
    },
  }, async (args) => {
    const response: ToolResponse = {
      summary:
        "Loads a save game's payload from cloud storage. IMPORTANT: Also activates the save's associated players, modifying BoardSession.players.",
      api_signature:
        "BoardSaveGameManager.LoadSaveGame(string saveId) → Task<byte[]>",
      code_example: `using Board.Save;
using Board.Session;
using UnityEngine;
using System.Text;

public class SaveGameLoader : MonoBehaviour
{
    void Start()
    {
        // IMPORTANT: Subscribe to player changes BEFORE loading
        BoardSession.playersChanged += OnPlayersChanged;
    }

    void OnDestroy()
    {
        BoardSession.playersChanged -= OnPlayersChanged;
    }

    public async void LoadSave(string saveId)
    {
        // This modifies BoardSession.players as a side-effect!
        byte[] payload = await BoardSaveGameManager.LoadSaveGame("${args.saveId}");

        string gameStateJson = Encoding.UTF8.GetString(payload);
        var gameState = JsonUtility.FromJson<MyGameState>(gameStateJson);

        Debug.Log($"Save loaded. Payload size: {payload.Length} bytes");
        Debug.Log($"Active players now: {BoardSession.players.Length}");
    }

    void OnPlayersChanged()
    {
        // This WILL fire when LoadSaveGame completes
        Debug.Log("Player roster changed after save load!");
        UpdatePlayerUI();
    }
}`,
      parameters: [
        {
          name: "saveId",
          type: "string",
          description: "GUID of the save game to load.",
          required: true,
        },
      ],
      returns: {
        type: "Task<byte[]>",
        description:
          "The raw payload bytes. Deserialize using the same format you used to create the save.",
      },
      caveats: [
        "CRITICAL SIDE-EFFECT: LoadSaveGame() activates the save's associated players, replacing BoardSession.players. The playersChanged event fires.",
        "Always subscribe to BoardSession.playersChanged BEFORE calling LoadSaveGame() to handle the roster change.",
        "The returned byte[] is the raw payload — you must deserialize it yourself (e.g., JsonUtility, BinaryFormatter).",
        "If the save's checksum doesn't match the payload, the load may fail. Handle exceptions.",
        "Loading a save does NOT automatically update your game state UI — you must process the payload and refresh manually.",
      ],
      related_tools: [
        "board_save_create",
        "board_save_list",
        "board_session_get_players",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_save_list", {
    title: "List Save Games",
    description:
      "Explains how to retrieve metadata for all save games using BoardSaveGameManager.GetSaveGamesMetadata().",
  }, async () => {
    const response: ToolResponse = {
      summary:
        "Retrieves metadata for all save games associated with the active profile. Returns hydrated player info.",
      api_signature:
        "BoardSaveGameManager.GetSaveGamesMetadata() → Task<BoardSaveGameMetadata[]>",
      code_example: `using Board.Save;
using UnityEngine;

public class SaveGameList : MonoBehaviour
{
    public async void RefreshSaveList()
    {
        var saves = await BoardSaveGameManager.GetSaveGamesMetadata();

        Debug.Log($"Found {saves.Length} save game(s):");
        foreach (var save in saves)
        {
            Debug.Log($"  [{save.id}] {save.description}");
            Debug.Log($"    Version: {save.gameVersion}, Played: {save.playedTime}s");
            Debug.Log($"    Created: {save.createdAt}, Updated: {save.updatedAt}");
            Debug.Log($"    Players: {save.playerIds.Length}, Has cover: {save.hasCoverImage}");
        }
    }
}`,
      parameters: [],
      returns: {
        type: "Task<BoardSaveGameMetadata[]>",
        description:
          "Array of save metadata. Each entry includes: id, description, gameVersion, playedTime, createdAt, updatedAt, playerIds, players (hydrated), hasCoverImage, payloadChecksum.",
      },
      caveats: [
        "Returns metadata only — does NOT load the actual payload bytes. Use LoadSaveGame() for that.",
        "The players[] field is hydrated with full BoardSaveGamePlayer objects (name, avatar), not just IDs.",
        "Results include all saves accessible to the active profile. Sort client-side by updatedAt or playedTime.",
        "This is a network call — cache results if displaying in a list that users scroll through frequently.",
      ],
      related_tools: [
        "board_save_load",
        "board_save_cover_image",
        "board_save_create",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_save_cover_image", {
    title: "Load Cover Image",
    description:
      "Explains how to load a save game's cover image as a Texture2D using BoardSaveGameManager.LoadSaveGameCoverImage().",
    inputSchema: {
      saveId: z.string().describe("The GUID string of the save game."),
    },
  }, async (args) => {
    const response: ToolResponse = {
      summary:
        "Loads a save game's cover image as a Texture2D. Images are stored as 432x243 PNG.",
      api_signature:
        "BoardSaveGameManager.LoadSaveGameCoverImage(string saveId) → Task<Texture2D>",
      code_example: `using Board.Save;
using UnityEngine;
using UnityEngine.UI;

public class SaveCoverDisplay : MonoBehaviour
{
    [SerializeField] private RawImage coverImageDisplay;

    public async void LoadCover(string saveId)
    {
        var metadata = await BoardSaveGameManager.GetSaveGamesMetadata();
        var save = System.Array.Find(metadata, s => s.id == saveId);

        if (save == null || !save.hasCoverImage)
        {
            Debug.Log("No cover image available for this save");
            return;
        }

        Texture2D cover = await BoardSaveGameManager.LoadSaveGameCoverImage("${args.saveId}");
        coverImageDisplay.texture = cover;
    }
}`,
      parameters: [
        {
          name: "saveId",
          type: "string",
          description: "GUID of the save game whose cover image to load.",
          required: true,
        },
      ],
      returns: {
        type: "Task<Texture2D>",
        description: "A 432x243 PNG image as a Unity Texture2D.",
      },
      caveats: [
        "Always check metadata.hasCoverImage before calling — returns null or throws if no image exists.",
        "Cover images are standardized to 432x243 pixels regardless of the original image dimensions.",
        "The returned Texture2D must be managed (destroyed) by your code to avoid memory leaks.",
        "Consider caching loaded textures if displaying a scrollable save game list.",
      ],
      related_tools: [
        "board_save_list",
        "board_save_create",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_save_storage_info", {
    title: "Storage Info",
    description:
      "Explains how to check storage limits and current usage with GetMaxPayloadSize(), GetMaxAppStorage(), and GetAppStorageInfo().",
  }, async () => {
    const response: ToolResponse = {
      summary:
        "Retrieves storage limits and current usage for save games. Max payload: 16MB. Max total storage: 64MB.",
      api_signature:
        "BoardSaveGameManager.GetAppStorageInfo() → Task<AppStorageInfo>\nBoardSaveGameManager.GetMaxPayloadSize() → long\nBoardSaveGameManager.GetMaxAppStorage() → long",
      code_example: `using Board.Save;
using UnityEngine;

public class StorageCheck : MonoBehaviour
{
    public async void CheckStorage()
    {
        long maxPayload = BoardSaveGameManager.GetMaxPayloadSize();
        long maxStorage = BoardSaveGameManager.GetMaxAppStorage();
        var storageInfo = await BoardSaveGameManager.GetAppStorageInfo();

        Debug.Log($"Max payload size: {maxPayload / 1024 / 1024}MB");
        Debug.Log($"Max app storage: {maxStorage / 1024 / 1024}MB");
        Debug.Log($"Current usage: {storageInfo.usedBytes / 1024}KB of {maxStorage / 1024 / 1024}MB");

        if (storageInfo.usedBytes > maxStorage * 0.8)
        {
            Debug.LogWarning("Storage usage above 80% — consider deleting old saves");
        }
    }
}`,
      parameters: [],
      returns: {
        type: "AppStorageInfo / long",
        description:
          "GetMaxPayloadSize() returns 16MB (16777216 bytes). GetMaxAppStorage() returns 64MB. GetAppStorageInfo() returns current usage.",
      },
      caveats: [
        "In editor, these return mock values (16MB payload, 64MB total). Production values may differ by Board hardware tier.",
        "GetMaxPayloadSize() is per-save. GetMaxAppStorage() is total across all saves for your app.",
        "GetAppStorageInfo() is a network call — cache the result rather than calling every frame.",
        "If a CreateSaveGame() call would exceed storage limits, it fails with an exception. Check proactively.",
      ],
      related_tools: [
        "board_save_create",
        "board_save_list",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_save_remove_players", {
    title: "Remove Players from Save",
    description:
      "Explains how to remove players from a save game using BoardSaveGameManager.RemovePlayersFromSaveGame(), including auto-delete behavior.",
    inputSchema: {
      saveId: z.string().describe("The GUID string of the save game."),
    },
  }, async (args) => {
    const response: ToolResponse = {
      summary:
        "Removes specified players from a save game's association list. If no players remain, the save is automatically deleted.",
      api_signature:
        "BoardSaveGameManager.RemovePlayersFromSaveGame(string saveId, string[] playerIds) → Task",
      code_example: `using Board.Save;
using Board.Session;
using UnityEngine;

public class SavePlayerManager : MonoBehaviour
{
    public async void RemovePlayerFromSave(string saveId, string playerId)
    {
        await BoardSaveGameManager.RemovePlayersFromSaveGame(
            "${args.saveId}",
            new[] { playerId }
        );

        // Check if the save still exists (auto-deleted if no players remain)
        var saves = await BoardSaveGameManager.GetSaveGamesMetadata();
        var save = System.Array.Find(saves, s => s.id == "${args.saveId}");

        if (save != null)
        {
            Debug.Log($"Save still exists with {save.playerIds.Length} player(s)");
        }
        else
        {
            Debug.Log("Save was auto-deleted (no players remaining)");
        }
    }
}`,
      parameters: [
        {
          name: "saveId",
          type: "string",
          description: "GUID of the save game.",
          required: true,
        },
        {
          name: "playerIds",
          type: "string[]",
          description: "Array of player IDs to remove from the save's association.",
          required: true,
        },
      ],
      returns: {
        type: "Task",
        description: "Completes when the players are removed. No return value.",
      },
      caveats: [
        "If removing players leaves zero players associated, the save game is AUTOMATICALLY DELETED.",
        "This is irreversible — there is no undo or trash/recycle bin for removed save associations.",
        "Does not affect BoardSession.players — only the save's stored playerIds list.",
        "Use GetSaveGamesMetadata() after removal to verify the save still exists.",
      ],
      related_tools: [
        "board_save_remove_profile",
        "board_save_list",
        "board_save_create",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_save_remove_profile", {
    title: "Remove Active Profile from Save",
    description:
      "Explains how to remove the active profile from a save game using BoardSaveGameManager.RemoveActiveProfileFromSaveGame().",
    inputSchema: {
      saveId: z.string().describe("The GUID string of the save game."),
    },
  }, async (args) => {
    const response: ToolResponse = {
      summary:
        "Removes the current active profile from a save game. Convenience method equivalent to removing activeProfile.id via RemovePlayersFromSaveGame().",
      api_signature:
        "BoardSaveGameManager.RemoveActiveProfileFromSaveGame(string saveId) → Task",
      code_example: `using Board.Save;
using Board.Session;
using UnityEngine;

public class ProfileSaveManager : MonoBehaviour
{
    public async void LeaveSharedSave(string saveId)
    {
        var profile = BoardSession.activeProfile;
        Debug.Log($"Removing {profile.name} from save {saveId}");

        await BoardSaveGameManager.RemoveActiveProfileFromSaveGame("${args.saveId}");

        Debug.Log("Profile removed from save");
        // If this was the last profile, the save is deleted
    }
}`,
      parameters: [
        {
          name: "saveId",
          type: "string",
          description: "GUID of the save game to remove the active profile from.",
          required: true,
        },
      ],
      returns: {
        type: "Task",
        description: "Completes when the profile is removed.",
      },
      caveats: [
        "Equivalent to RemovePlayersFromSaveGame(saveId, new[] { BoardSession.activeProfile.id }).",
        "If the active profile is the ONLY player associated with the save, the save is DELETED.",
        "Use this for 'leave game' or 'delete my data' flows in multiplayer save scenarios.",
        "The save may still exist for other players even after the active profile is removed.",
      ],
      related_tools: [
        "board_save_remove_players",
        "board_session_active_profile",
        "board_save_list",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });
}
