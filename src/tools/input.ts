import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { buildToolResponse, type ToolResponse } from "../response-builder.js";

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
        .describe("Filename of the piece set model for glyph recognition."),
    },
  }, async (args) => {
    const response: ToolResponse = {
      summary:
        "Configures BoardInput settings for translation/rotation smoothing and glyph piece set model selection.",
      api_signature:
        "BoardInputSettings { translationSmoothing, rotationSmoothing, pieceSetModelFilename }",
      code_example: `using Board.Input;

// Configure input settings before polling contacts
var settings = new BoardInputSettings
{
    translationSmoothing = ${args.smoothing ?? "0.5f"},
    rotationSmoothing = ${args.rotation ?? "0.5f"},
    pieceSetModelFilename = ${args.pieceSetFile ? `"${args.pieceSetFile}"` : '"default_piece_set"'}
};

BoardInput.Settings = settings;`,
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
            "Filename of the glyph recognition model. Must match a .bytes file bundled in StreamingAssets.",
          required: false,
        },
      ],
      returns: {
        type: "void",
        description: "Settings are applied immediately and affect all subsequent GetActiveContacts() calls.",
      },
      caveats: [
        "Settings persist for the lifetime of the application — they are not reset between scenes.",
        "The pieceSetModelFilename must match a model file (.bytes) in StreamingAssets. If the file is missing, glyph detection silently fails.",
        "Lower smoothing values give more responsive but noisier input. Higher values add latency but reduce jitter.",
        "Settings changes take effect on the next frame's contact polling.",
      ],
      related_tools: [
        "board_input_get_contacts",
        "board_input_glyph_setup",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_input_simulator_setup", {
    title: "Editor Simulator Setup",
    description:
      "Provides instructions for setting up the Board Input simulator in the Unity Editor for testing without a physical Board device.",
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
      "Explains how to set up glyph (physical game piece) detection including piece set model configuration and download.",
    inputSchema: {
      pieceSetFilename: z
        .string()
        .describe("The filename of the piece set model to configure."),
    },
  }, async (args) => {
    const response: ToolResponse = {
      summary:
        "Configures glyph (physical game piece) detection with a specific piece set model file for the Board's camera-based recognition system.",
      api_signature:
        "BoardInputSettings.pieceSetModelFilename = string",
      code_example: `using Board.Input;
using UnityEngine;

public class GlyphSetup : MonoBehaviour
{
    void Start()
    {
        // Configure the piece set model for glyph recognition
        var settings = BoardInput.Settings;
        settings.pieceSetModelFilename = "${args.pieceSetFilename}";
        BoardInput.Settings = settings;
    }

    void Update()
    {
#if UNITY_ANDROID && !UNITY_EDITOR
        // Filter for glyph contacts only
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
            "Filename of the .bytes glyph recognition model. Must be placed in StreamingAssets/Board/PieceSets/.",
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
        "Each game piece has a unique glyphId assigned by the model. The mapping depends on the specific piece set.",
        "Glyph contacts include an 'orientation' field (radians clockwise from vertical) not available for finger contacts.",
        "The 'isTouched' field indicates whether a finger is also touching the glyph piece — useful for detecting piece manipulation.",
        "Glyph detection only works on Android with Board hardware. In editor, use the simulator's glyph palette.",
      ],
      related_tools: [
        "board_input_get_contacts",
        "board_input_configure_settings",
        "board_input_simulator_setup",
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
