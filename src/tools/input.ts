import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { buildToolResponse, type ToolResponse } from "../response-builder.js";
import { PIECE_SETS, PIECE_SET_NAMES, findPieceSet } from "../piece-sets.js";

export function registerInputTools(server: McpServer) {
  server.registerTool("board_input_get_contacts", {
    title: "Get Active Contacts",
    description:
      "Returns guidance on polling active physical contacts (fingers and glyphs) from the Board surface using BoardInput.GetActiveContacts().",
    inputSchema: {
      contactTypes: z
        .array(z.enum(["Finger", "Glyph"]))
        .optional()
        .describe("Contact types to filter. Omit for all types."),
    },
  }, async (args) => {
    const filterNote = args.contactTypes
      ? `Filtering for: ${args.contactTypes.join(", ")}`
      : "No filter — returns all contact types";

    const response: ToolResponse = {
      summary:
        "Polls all currently active physical contacts on the Board surface, optionally filtered by contact type.",
      api_signature:
        "BoardInput.GetActiveContacts(params BoardContactType[] boardContactTypes)",
      code_example: `using Board.Input;
using UnityEngine;

public class ContactPoller : MonoBehaviour
{
    void Update()
    {
#if UNITY_ANDROID && !UNITY_EDITOR
        var contacts = BoardInput.GetActiveContacts(${
          args.contactTypes
            ? args.contactTypes
                .map((t) => `BoardContactType.${t}`)
                .join(", ")
            : ""
        });

        foreach (var contact in contacts)
        {
            Debug.Log($"Contact {contact.contactId} at {contact.screenPosition}, phase: {contact.phase}");

            if (contact.type == BoardContactType.Glyph)
            {
                Debug.Log($"  Glyph ID: {contact.glyphId}, touched: {contact.isTouched}");
            }
        }
#endif
    }
}`,
      parameters: [
        {
          name: "boardContactTypes",
          type: "BoardContactType[]",
          description: `Contact types to filter (Finger, Glyph). ${filterNote}`,
          required: false,
        },
      ],
      returns: {
        type: "BoardContact[]",
        description:
          "Array of all currently active contacts matching the filter. Each BoardContact contains: contactId, screenPosition, previousScreenPosition, orientation, phase, type, glyphId, isTouched, bounds, timestamp.",
      },
      caveats: [
        "Returns empty array on non-Android platforms unless the editor simulator is active. Use board_input_simulator_setup for editor testing.",
        "Must be called from Update() or another Unity lifecycle method — not from a background thread.",
        "The returned array is a snapshot; contacts are re-polled from the native ring buffer each frame.",
        "Wrap all usage in #if UNITY_ANDROID && !UNITY_EDITOR to prevent compile errors on other platforms.",
      ],
      related_tools: [
        "board_input_contact_lifecycle",
        "board_input_simulator_setup",
        "board_input_configure_settings",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_input_contact_lifecycle", {
    title: "Contact Lifecycle",
    description:
      "Explains the BoardContact phase state machine (Began → Moved/Stationary → Ended/Canceled) and provides a handler example.",
  }, async () => {
    const response: ToolResponse = {
      summary:
        "Describes the lifecycle phases of a BoardContact and how to handle each phase transition in your game logic.",
      api_signature: "BoardContact.phase (BoardContactPhase)",
      code_example: `using Board.Input;
using UnityEngine;

public class ContactLifecycleHandler : MonoBehaviour
{
    void Update()
    {
#if UNITY_ANDROID && !UNITY_EDITOR
        var contacts = BoardInput.GetActiveContacts();

        foreach (var contact in contacts)
        {
            switch (contact.phase)
            {
                case BoardContactPhase.Began:
                    OnContactBegan(contact);
                    break;
                case BoardContactPhase.Moved:
                    OnContactMoved(contact);
                    break;
                case BoardContactPhase.Stationary:
                    OnContactStationary(contact);
                    break;
                case BoardContactPhase.Ended:
                    OnContactEnded(contact);
                    break;
                case BoardContactPhase.Canceled:
                    OnContactCanceled(contact);
                    break;
            }
        }
#endif
    }

    void OnContactBegan(BoardContact contact)
    {
        // First frame this contact appeared on the surface
    }

    void OnContactMoved(BoardContact contact)
    {
        // Contact position changed since last frame
        var delta = contact.screenPosition - contact.previousScreenPosition;
    }

    void OnContactStationary(BoardContact contact)
    {
        // Contact is still on the surface but hasn't moved
    }

    void OnContactEnded(BoardContact contact)
    {
        // Contact was lifted from the surface normally
    }

    void OnContactCanceled(BoardContact contact)
    {
        // Contact was interrupted (e.g., system event)
    }
}`,
      parameters: [],
      returns: {
        type: "BoardContactPhase",
        description:
          "Enum with values: None, Began, Moved, Stationary, Ended, Canceled. Follows the same state machine as UnityEngine.TouchPhase.",
      },
      caveats: [
        "A contact always starts with Began, then transitions to Moved or Stationary each subsequent frame.",
        "Ended means the contact was lifted cleanly; Canceled means it was interrupted by the system.",
        "A contact with phase Ended or Canceled will not appear in the next frame's GetActiveContacts() results.",
        "The None phase should not appear during normal operation — treat it as an error state.",
        "Phase transitions happen between frames; you will never see Began and Ended for the same contact in the same frame.",
      ],
      related_tools: [
        "board_input_get_contacts",
        "board_input_configure_settings",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_input_configure_settings", {
    title: "Configure Input Settings",
    description:
      "Provides guidance on configuring BoardInputSettings including translation smoothing, rotation smoothing, and piece set model filename.",
    inputSchema: {
      smoothing: z
        .number()
        .optional()
        .describe("Translation smoothing factor (0-1). Lower = less smoothing."),
      rotation: z
        .number()
        .optional()
        .describe("Rotation smoothing factor (0-1). Lower = less smoothing."),
      pieceSetFile: z
        .string()
        .optional()
        .describe(
          `Filename of the piece set model for glyph recognition. Known sets: ${PIECE_SET_NAMES.join(", ")}.`
        ),
    },
  }, async (args) => {
    const response: ToolResponse = {
      summary:
        "Configures BoardInput settings for translation/rotation smoothing and glyph piece set model selection.",
      api_signature:
        "BoardInputSettings { translationSmoothing, rotationSmoothing, pieceSetModelFilename }",
      code_example: (() => {
        const resolvedFile = args.pieceSetFile
          ? findPieceSet(args.pieceSetFile)?.modelFile ?? `${args.pieceSetFile}.bytes`
          : undefined;
        return `using Board.Input;

var settings = new BoardInputSettings
{
    translationSmoothing = ${args.smoothing ?? "0.5f"},
    rotationSmoothing = ${args.rotation ?? "0.5f"},
    pieceSetModelFilename = ${resolvedFile ? `"${resolvedFile}"` : '"arcade.bytes"'}
};

BoardInput.Settings = settings;`;
      })(),
      parameters: [
        {
          name: "translationSmoothing",
          type: "float",
          description:
            "Smoothing factor for contact position (0 = no smoothing, 1 = maximum). Affects how quickly screenPosition converges to the raw sensor reading.",
          required: false,
        },
        {
          name: "rotationSmoothing",
          type: "float",
          description:
            "Smoothing factor for contact orientation (0 = no smoothing, 1 = maximum). Affects glyph rotation stability.",
          required: false,
        },
        {
          name: "pieceSetModelFilename",
          type: "string",
          description:
            `Filename of the glyph recognition model. Must match a .bytes file in StreamingAssets/Board/PieceSets/. Known models: ${PIECE_SETS.map((ps) => ps.modelFile).join(", ")}.`,
          required: false,
        },
      ],
      returns: {
        type: "void",
        description: "Settings are applied immediately and affect all subsequent GetActiveContacts() calls.",
      },
      caveats: [
        "Settings persist for the lifetime of the application — they are not reset between scenes.",
        `The pieceSetModelFilename must match a model file (.bytes) in StreamingAssets/Board/PieceSets/. Known piece sets: ${PIECE_SET_NAMES.join(", ")}. Use board_input_list_piece_sets to see the full catalog.`,
        "Lower smoothing values give more responsive but noisier input. Higher values add latency but reduce jitter.",
        "Settings changes take effect on the next frame's contact polling.",
      ],
      related_tools: [
        "board_input_get_contacts",
        "board_input_glyph_setup",
        "board_input_list_piece_sets",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_input_simulator_setup", {
    title: "Editor Simulator Setup",
    description:
      "Provides instructions for setting up the Board Input simulator in the Unity Editor for testing without a physical Board device. v3.3.0: The simulator now shows contact type and Glyph ID overlays and includes new icon sets for Omakase and Thrasos Arcade piece sets.",
  }, async () => {
    const response: ToolResponse = {
      summary:
        "How to activate the Board Input simulator in the Unity Editor so GetActiveContacts() returns test data without a physical Board device.",
      api_signature: "Board Editor Simulator (Editor-only)",
      code_example: `// No code changes needed — the simulator is configured in the Unity Editor:
//
// 1. Open Window > Board > Input Simulator
// 2. Enable "Simulate Contacts"
// 3. Use mouse clicks to simulate finger contacts
// 4. Use the glyph palette to simulate glyph contacts
//
// To detect if running in simulator vs. real device:
#if UNITY_EDITOR
    Debug.Log("Running in Board simulator mode");
#elif UNITY_ANDROID
    Debug.Log("Running on physical Board device");
#endif`,
      parameters: [],
      returns: {
        type: "void",
        description: "The simulator is a Unity Editor window, not an API call.",
      },
      caveats: [
        "The simulator is only available in the Unity Editor — it has no effect in builds.",
        "Without the simulator active, GetActiveContacts() returns an empty array in the Editor.",
        "Simulated contacts have synthetic contactIds and timestamps that differ from real device behavior.",
        "Glyph simulation requires a piece set model file configured via BoardInputSettings.pieceSetModelFilename.",
        "The simulator does not perfectly replicate real Board hardware latency or precision.",
        "v3.3.0: The simulator now shows contact type and Glyph ID overlays directly in the simulator UI, making it easier to verify piece recognition.",
        "v3.3.0: Omakase and Thrasos Arcade piece sets have new simulator icon sets for more accurate piece visualization in the editor.",
      ],
      related_tools: [
        "board_input_get_contacts",
        "board_input_configure_settings",
        "board_input_debug_view",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_input_glyph_setup", {
    title: "Glyph Detection Setup",
    description:
      "Explains how to set up glyph (physical game piece) detection including piece set model configuration. Available piece sets: " +
      PIECE_SET_NAMES.join(", ") +
      ".",
    inputSchema: {
      pieceSetName: z
        .string()
        .describe(
          `Name or model filename of the piece set to configure. Known sets: ${PIECE_SET_NAMES.join(", ")}.`
        ),
    },
  }, async (args) => {
    const match = findPieceSet(args.pieceSetName);
    const modelFile = match?.modelFile ?? `${args.pieceSetName}.bytes`;
    const pieceSetInfo = match
      ? `Using **${match.name}** piece set (v${match.version}) — ${match.description}`
      : `"${args.pieceSetName}" is not a recognized piece set. Known sets: ${PIECE_SET_NAMES.join(", ")}. Proceeding with filename "${modelFile}" — verify the file exists in StreamingAssets/Board/PieceSets/.`;

    const availableList = PIECE_SETS.map(
      (ps) => `//   ${ps.modelFile.padEnd(28)} ${ps.name} v${ps.version} (${ps.games.join(", ")})`
    ).join("\n");

    const response: ToolResponse = {
      summary: pieceSetInfo,
      api_signature:
        "BoardInputSettings.pieceSetModelFilename = string",
      code_example: `using Board.Input;
using UnityEngine;

public class GlyphSetup : MonoBehaviour
{
    // Available piece set models:
${availableList}

    void Start()
    {
        var settings = BoardInput.Settings;
        settings.pieceSetModelFilename = "${modelFile}";
        BoardInput.Settings = settings;
    }

    void Update()
    {
#if UNITY_ANDROID && !UNITY_EDITOR
        var glyphs = BoardInput.GetActiveContacts(BoardContactType.Glyph);

        foreach (var glyph in glyphs)
        {
            Debug.Log($"Glyph {glyph.glyphId} at {glyph.screenPosition}, orientation: {glyph.orientation}rad");
            Debug.Log($"  Touched: {glyph.isTouched}, bounds: {glyph.bounds}");
        }
#endif
    }
}`,
      parameters: [
        {
          name: "pieceSetModelFilename",
          type: "string",
          description:
            `Filename of the .bytes glyph recognition model. Must be placed in StreamingAssets/Board/PieceSets/. Known model files: ${PIECE_SETS.map((ps) => ps.modelFile).join(", ")}.`,
          required: true,
        },
      ],
      returns: {
        type: "void",
        description:
          "Glyph detection begins on the next frame after settings are applied.",
      },
      caveats: [
        "The model file (.bytes) must be placed in StreamingAssets/Board/PieceSets/ and match the filename exactly.",
        `Known piece sets: ${PIECE_SETS.map((ps) => `${ps.name} (${ps.modelFile})`).join(", ")}. Use board_input_list_piece_sets to see the full catalog.`,
        "Each game piece has a unique glyphId assigned by the model. The mapping depends on the specific piece set version.",
        "Glyph contacts include an 'orientation' field (radians clockwise from vertical) not available for finger contacts.",
        "The 'isTouched' field indicates whether a finger is also touching the glyph piece — useful for detecting piece manipulation.",
        "Only one piece set can be active at a time. Use a combined set (e.g., chop_chop_mushka) for multi-game piece recognition.",
        "Glyph detection only works on Android with Board hardware. In editor, use the simulator's glyph palette.",
      ],
      related_tools: [
        "board_input_list_piece_sets",
        "board_input_get_contacts",
        "board_input_configure_settings",
        "board_input_simulator_setup",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_input_list_piece_sets", {
    title: "List Piece Sets",
    description:
      "Returns the catalog of available Board piece set models for physical game piece (glyph) recognition, including model filenames, versions, and associated games.",
    inputSchema: {
      game: z
        .string()
        .optional()
        .describe(
          "Filter by game name (e.g. 'Chop Chop', 'Mushka'). Omit for all piece sets."
        ),
    },
  }, async (args) => {
    const filtered = args.game
      ? PIECE_SETS.filter((ps) =>
          ps.games.some(
            (g) => g.toLowerCase().includes(args.game!.toLowerCase())
          )
        )
      : PIECE_SETS;

    const catalogTable = filtered
      .map(
        (ps) =>
          `- **${ps.name}** (v${ps.version}): ${ps.description}\n  Model file: \`${ps.modelFile}\` | Games: ${ps.games.join(", ")}${ps.combinedSets ? ` | Combines: ${ps.combinedSets.join(" + ")}` : ""}`
      )
      .join("\n");

    const response: ToolResponse = {
      summary: `${filtered.length} piece set model(s) available for Board glyph recognition.${args.game ? ` Filtered by game: "${args.game}".` : ""}`,
      api_signature:
        "BoardInputSettings.pieceSetModelFilename = string",
      code_example: `using Board.Input;

// List of available piece set model files:
${filtered.map((ps) => `// - "${ps.modelFile}"  (${ps.name} v${ps.version} — ${ps.games.join(", ")})`).join("\n")}

// Configure glyph recognition with a piece set:
var settings = BoardInput.Settings;
settings.pieceSetModelFilename = "${filtered[0]?.modelFile ?? "arcade.bytes"}";
BoardInput.Settings = settings;

// Then detect pieces in Update():
#if UNITY_ANDROID && !UNITY_EDITOR
var glyphs = BoardInput.GetActiveContacts(BoardContactType.Glyph);
foreach (var glyph in glyphs)
{
    Debug.Log($"Piece {glyph.glyphId} at {glyph.screenPosition}, orientation: {glyph.orientation}rad");
}
#endif`,
      parameters: [
        {
          name: "game",
          type: "string",
          description:
            "Optional game name filter. Returns only piece sets associated with the specified game.",
          required: false,
        },
      ],
      returns: {
        type: "PieceSet[]",
        description: `Available piece sets:\n${catalogTable}`,
      },
      caveats: [
        "Each piece set model must be placed as a .bytes file in StreamingAssets/Board/PieceSets/ in your Unity project.",
        "Only one piece set can be active at a time. To recognize pieces from multiple games simultaneously, use a combined set (e.g., chop_chop_mushka).",
        "Piece set versions must match the physical pieces shipped with your game — mismatched versions cause incorrect glyph IDs or failed recognition.",
        "The model files originate as .tflite (TensorFlow Lite) files and are renamed to .bytes for Unity StreamingAssets compatibility.",
      ],
      related_tools: [
        "board_input_glyph_setup",
        "board_input_configure_settings",
        "board_input_get_contacts",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_input_debug_view", {
    title: "Debug View",
    description:
      "Explains how to enable the Board Input debug overlay for visualizing contact positions, glyph IDs, and bounds in development builds.",
  }, async () => {
    const response: ToolResponse = {
      summary:
        "Enables a visual debug overlay showing contact positions, types, IDs, and bounding boxes directly on the game screen.",
      api_signature: "BoardInput.enableDebugView = bool",
      code_example: `using Board.Input;
using UnityEngine;

public class DebugSetup : MonoBehaviour
{
    [SerializeField] private bool showDebugView = true;

    void Start()
    {
#if UNITY_ANDROID && !UNITY_EDITOR
        BoardInput.enableDebugView = showDebugView;
#endif
    }

#if UNITY_EDITOR || DEVELOPMENT_BUILD
    void OnGUI()
    {
        if (GUI.Button(new Rect(10, 10, 150, 30), "Toggle Debug View"))
        {
#if UNITY_ANDROID && !UNITY_EDITOR
            BoardInput.enableDebugView = !BoardInput.enableDebugView;
#endif
        }
    }
#endif
}`,
      parameters: [],
      returns: {
        type: "void",
        description: "The debug overlay is rendered on top of all game content when enabled.",
      },
      caveats: [
        "The debug view should only be enabled in development/debug builds — it renders on top of game content.",
        "Use DEVELOPMENT_BUILD or a custom scripting define to gate debug view access in non-release builds.",
        "The debug overlay shows: contact positions (circles), glyph IDs (labels), bounding boxes, and phase colors.",
        "Debug view has a minor performance cost due to the overlay rendering — disable it for performance profiling.",
      ],
      related_tools: [
        "board_input_get_contacts",
        "board_input_simulator_setup",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });
}
