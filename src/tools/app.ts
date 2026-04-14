import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { buildToolResponse, type ToolResponse } from "../response-builder.js";

export function registerAppTools(server: McpServer) {
  server.registerTool("board_app_pause_screen", {
    title: "Pause Screen",
    description:
      "Explains how to configure the Board pause screen using SetPauseScreenContext() (full replace) vs UpdatePauseScreenContext() (partial merge).",
    inputSchema: {
      context: z
        .record(z.string(), z.unknown())
        .optional()
        .describe("Example pause screen context fields to include in the code example."),
    },
  }, async (args) => {
    const response: ToolResponse = {
      summary:
        "Configures the Board system pause screen overlay. SetPauseScreenContext() replaces all context; UpdatePauseScreenContext() merges partial updates.",
      api_signature:
        "BoardApplication.SetPauseScreenContext(PauseScreenContext context)\nBoardApplication.UpdatePauseScreenContext(PauseScreenContext context)",
      code_example: `using Board.Core;
using UnityEngine;

public class PauseScreenSetup : MonoBehaviour
{
    void Start()
    {
        // Full replacement — sets ALL pause screen fields
        BoardApplication.SetPauseScreenContext(new PauseScreenContext
        {
            gameName = "My Board Game",
            gameVersion = Application.version,
            playerCount = 2
        });
    }

    void OnScoreChanged(int newScore)
    {
        // Partial merge — only updates the fields you specify
        BoardApplication.UpdatePauseScreenContext(new PauseScreenContext
        {
            score = newScore
        });
    }
}`,
      parameters: [
        {
          name: "context",
          type: "PauseScreenContext",
          description:
            "Object with fields to display on the pause screen. Structure depends on your game.",
          required: false,
        },
      ],
      returns: {
        type: "void",
        description: "Context is applied immediately to the pause screen overlay.",
      },
      caveats: [
        "SetPauseScreenContext() is a FULL REPLACEMENT — any fields not included are cleared.",
        "UpdatePauseScreenContext() is a PARTIAL MERGE — only the fields you pass are updated, others remain.",
        "Use Set for initial configuration (e.g., in Start()). Use Update for incremental changes during gameplay.",
        "Pause screen events are polled via NativePollingBehaviour every frame — there may be a 1-frame delay.",
        "The pause screen is a Board system overlay — you cannot customize its visual appearance, only its data.",
      ],
      related_tools: [
        "board_app_pause_events",
        "board_app_profile_switcher",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_app_profile_switcher", {
    title: "Profile Switcher",
    description:
      "Explains how to show or hide the Board profile switcher overlay button using ShowProfileSwitcher() / HideProfileSwitcher().",
    inputSchema: {
      visible: z.boolean().describe("Whether to show (true) or hide (false) the profile switcher."),
    },
  }, async (args) => {
    const response: ToolResponse = {
      summary:
        "Controls visibility of the Board profile switcher overlay button. Show it to let users switch the active profile without leaving your game.",
      api_signature:
        "BoardApplication.ShowProfileSwitcher()\nBoardApplication.HideProfileSwitcher()",
      code_example: `using Board.Core;
using UnityEngine;

public class ProfileSwitcherController : MonoBehaviour
{
    void Start()
    {
        // Show the profile switcher during menu screens
        BoardApplication.${args.visible ? "ShowProfileSwitcher" : "HideProfileSwitcher"}();
    }

    public void OnGameStarted()
    {
        // Hide during active gameplay to avoid accidental profile switches
        BoardApplication.HideProfileSwitcher();
    }

    public void OnReturnToMenu()
    {
        // Show again when returning to menu
        BoardApplication.ShowProfileSwitcher();
    }
}`,
      parameters: [
        {
          name: "visible",
          type: "bool",
          description: "true to show the switcher button, false to hide it.",
          required: true,
        },
      ],
      returns: {
        type: "void",
        description: "The profile switcher overlay visibility changes immediately.",
      },
      caveats: [
        "The profile switcher is a system overlay button — you cannot customize its position or appearance.",
        "Hide it during active gameplay to prevent accidental profile switches mid-game.",
        "Switching profiles may affect BoardSession.activeProfile — subscribe to changes if needed.",
        "The switcher button is hidden by default — you must explicitly call ShowProfileSwitcher() to display it.",
      ],
      related_tools: [
        "board_app_pause_screen",
        "board_session_active_profile",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_app_exit", {
    title: "Exit Application",
    description:
      "Explains how to cleanly exit the Board application using BoardApplication.Exit(), including platform behavior differences.",
  }, async () => {
    const response: ToolResponse = {
      summary:
        "Cleanly exits the Board application. Uses Application.Quit() on Android and EditorApplication.isPlaying = false in the Unity Editor.",
      api_signature: "BoardApplication.Exit()",
      code_example: `using Board.Core;
using UnityEngine;
using UnityEngine.UI;

public class ExitHandler : MonoBehaviour
{
    [SerializeField] private Button exitButton;

    void Start()
    {
        exitButton.onClick.AddListener(OnExitClicked);
    }

    void OnExitClicked()
    {
        // Save any pending state before exiting
        SavePendingState();

        // Clean exit — handles platform differences automatically
        BoardApplication.Exit();
    }

    void SavePendingState()
    {
        // Ensure game state is saved before exit
        PlayerPrefs.Save();
    }
}`,
      parameters: [],
      returns: {
        type: "void",
        description: "Terminates the application. Does not return.",
      },
      caveats: [
        "In the Unity Editor, this sets EditorApplication.isPlaying = false (stops play mode).",
        "On Android, this calls Application.Quit() which terminates the process.",
        "Save any pending game state BEFORE calling Exit() — there is no callback or grace period.",
        "Do not rely on OnApplicationQuit() for critical saves — call them explicitly before Exit().",
      ],
      related_tools: [
        "board_app_pause_screen",
        "board_save_update",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_app_pause_events", {
    title: "Pause Events",
    description:
      "Explains how to subscribe to Board pause screen events and handle them in your game.",
  }, async () => {
    const response: ToolResponse = {
      summary:
        "Describes how pause screen events are delivered via NativePollingBehaviour per-frame polling and how to subscribe to them.",
      api_signature:
        "BoardApplication.pauseScreenEventReceived += Action<PauseScreenEvent>",
      code_example: `using Board.Core;
using UnityEngine;

public class PauseHandler : MonoBehaviour
{
    void Start()
    {
        BoardApplication.pauseScreenEventReceived += OnPauseScreenEvent;
    }

    void OnDestroy()
    {
        BoardApplication.pauseScreenEventReceived -= OnPauseScreenEvent;
    }

    void OnPauseScreenEvent(PauseScreenEvent evt)
    {
        switch (evt.type)
        {
            case PauseScreenEventType.Opened:
                Debug.Log("Pause screen opened — consider pausing game logic");
                Time.timeScale = 0f;
                break;

            case PauseScreenEventType.Closed:
                Debug.Log("Pause screen closed — resume game");
                Time.timeScale = 1f;
                break;

            case PauseScreenEventType.ExitRequested:
                Debug.Log("User requested exit from pause screen");
                BoardApplication.Exit();
                break;
        }
    }
}`,
      parameters: [],
      returns: {
        type: "PauseScreenEvent",
        description:
          "Event object with a type field: Opened, Closed, ExitRequested.",
      },
      caveats: [
        "Events are polled via NativePollingBehaviour every frame — there may be a 1-frame delay between the system event and your handler.",
        "Always unsubscribe in OnDestroy() to prevent memory leaks and null reference exceptions.",
        "The pause screen is a system overlay — your game continues rendering behind it unless you set Time.timeScale = 0.",
        "ExitRequested means the user tapped 'Quit' in the pause screen. You should call BoardApplication.Exit() in response.",
        "Pause events fire on the main thread — safe to call Unity APIs directly in the handler.",
      ],
      related_tools: [
        "board_app_pause_screen",
        "board_app_exit",
      ],
      since_version: "2.0.0",
    };

    return buildToolResponse(response);
  });

  server.registerTool("board_app_input_module", {
    title: "Input Module Management",
    description:
      "Explains how BoardUIInputModule automatically disables competing Unity input modules (such as InputSystemUIInputModule) on Board hardware. No manual toggling or platform conditionals needed.",
  }, async () => {
    const response: ToolResponse = {
      summary:
        "BoardUIInputModule automatically disables competing input modules (e.g., InputSystemUIInputModule) on Board hardware. Add it to your EventSystem and remove any manual input module management code.",
      api_signature: "BoardUIInputModule (Unity EventSystem component)",
      code_example: `// In the Unity Editor:
// 1. Select your EventSystem GameObject
// 2. Add Component > Board > BoardUIInputModule
// 3. Remove any manual input module toggling code — the SDK handles it

// Remove code like this (no longer needed):
// #if UNITY_ANDROID
//     inputSystemModule.enabled = false;
//     boardModule.enabled = true;
// #else
//     inputSystemModule.enabled = true;
//     boardModule.enabled = false;
// #endif

// After adding BoardUIInputModule, your EventSystem setup is simply:
using UnityEngine;
using UnityEngine.EventSystems;

public class InputSetup : MonoBehaviour
{
    void Start()
    {
        // BoardUIInputModule on the EventSystem handles everything automatically.
        // No platform guards, no manual enable/disable.
        Debug.Log("Input module management is automatic on Board hardware.");
    }
}`,
      parameters: [],
      returns: {
        type: "void",
        description:
          "BoardUIInputModule manages competing input modules automatically at runtime on Board hardware.",
      },
      caveats: [
        "No manual toggling or #if UNITY_ANDROID platform guards needed — the SDK handles competing module detection automatically.",
        "In the Unity Editor, competing input modules are left alone (not disabled). Editor input works as normal.",
        "Add BoardUIInputModule to your EventSystem GameObject. It coexists with other components on the same GameObject.",
        "If you previously used #if UNITY_ANDROID to swap input modules manually, that code can be safely deleted.",
        "InputSystemUIInputModule is the most common competing module — BoardUIInputModule specifically detects and disables it on Board hardware.",
      ],
      related_tools: [
        "board_app_pause_events",
        "board_input_get_contacts",
      ],
      since_version: "3.3.0",
    };

    return buildToolResponse(response);
  });
}
