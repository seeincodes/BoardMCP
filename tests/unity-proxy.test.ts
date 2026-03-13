import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { UnityMcpClient } from "../src/unity-proxy/client.js";
import { installGateway } from "../src/unity-proxy/gateway.js";
import type { Tool, Resource } from "@modelcontextprotocol/sdk/types.js";

function createTestServer(): McpServer {
  const server = new McpServer(
    { name: "test-server", version: "0.0.1" },
    { capabilities: { tools: {}, resources: {} } },
  );

  server.registerTool("board_test_tool", {
    title: "Test Tool",
    description: "A test Board SDK tool",
  }, async () => ({
    content: [{ type: "text" as const, text: "board-tool-result" }],
  }));

  server.registerResource("Test Resource", "board://test/resource", {
    description: "A test Board SDK resource",
    mimeType: "text/plain",
  }, async () => ({
    contents: [{ uri: "board://test/resource", mimeType: "text/plain", text: "board-resource-data" }],
  }));

  return server;
}

const FAKE_UNITY_TOOL: Tool = {
  name: "manage_gameobject",
  description: "Create/modify Unity GameObjects",
  inputSchema: {
    type: "object" as const,
    properties: {
      action: { type: "string", description: "Action to perform" },
      name: { type: "string", description: "GameObject name" },
    },
    required: ["action"],
  },
};

const FAKE_UNITY_RESOURCE: Resource = {
  uri: "mcpforunity://editor/state",
  name: "Editor State",
  description: "Current Unity Editor state",
};

function getHandlerMap(server: McpServer): Map<string, (req: any, extra: any) => Promise<any>> {
  return (server.server as any)._requestHandlers;
}

describe("Unity Proxy Gateway", () => {
  let mcpServer: McpServer;
  let unityClient: UnityMcpClient;

  beforeEach(() => {
    mcpServer = createTestServer();
    unityClient = new UnityMcpClient("http://127.0.0.1:9999/mcp");
  });

  afterEach(async () => {
    await unityClient.stop();
  });

  describe("installGateway", () => {
    it("should install without errors when Board SDK handlers exist", () => {
      expect(() => installGateway(mcpServer, unityClient)).not.toThrow();
    });

    it("should throw if Board SDK tool handlers are missing", () => {
      const emptyServer = new McpServer(
        { name: "empty", version: "0.0.1" },
        { capabilities: { tools: {}, resources: {} } },
      );
      expect(() => installGateway(emptyServer, unityClient)).toThrow(
        /Board SDK tool handlers not found/,
      );
    });
  });

  describe("tools/list merging", () => {
    it("should return only Board SDK tools when Unity is disconnected", async () => {
      installGateway(mcpServer, unityClient);

      const handlers = getHandlerMap(mcpServer);
      const listHandler = handlers.get("tools/list")!;
      const result = await listHandler({ method: "tools/list" }, {});

      expect(result.tools).toHaveLength(1);
      expect(result.tools[0].name).toBe("board_test_tool");
    });

    it("should merge Unity tools when Unity is connected", async () => {
      installGateway(mcpServer, unityClient);

      // Simulate Unity connection by injecting cached tools
      (unityClient as any).tools = [FAKE_UNITY_TOOL];
      (unityClient as any)._connected = true;

      const handlers = getHandlerMap(mcpServer);
      const listHandler = handlers.get("tools/list")!;
      const result = await listHandler({ method: "tools/list" }, {});

      expect(result.tools).toHaveLength(2);
      const names = result.tools.map((t: Tool) => t.name);
      expect(names).toContain("board_test_tool");
      expect(names).toContain("manage_gameobject");
    });

    it("should preserve Unity tool JSON Schema verbatim", async () => {
      installGateway(mcpServer, unityClient);
      (unityClient as any).tools = [FAKE_UNITY_TOOL];

      const handlers = getHandlerMap(mcpServer);
      const listHandler = handlers.get("tools/list")!;
      const result = await listHandler({ method: "tools/list" }, {});

      const unityTool = result.tools.find((t: Tool) => t.name === "manage_gameobject");
      expect(unityTool.inputSchema).toEqual(FAKE_UNITY_TOOL.inputSchema);
    });
  });

  describe("tools/call routing", () => {
    it("should route Board SDK tool calls to the original handler", async () => {
      installGateway(mcpServer, unityClient);

      const handlers = getHandlerMap(mcpServer);
      const callHandler = handlers.get("tools/call")!;
      const result = await callHandler(
        { method: "tools/call", params: { name: "board_test_tool" } },
        {},
      );

      expect(result.content[0].text).toBe("board-tool-result");
    });

    it("should route Unity tool calls to the Unity client", async () => {
      installGateway(mcpServer, unityClient);
      (unityClient as any).tools = [FAKE_UNITY_TOOL];
      (unityClient as any)._connected = true;

      const mockResult = {
        content: [{ type: "text", text: "unity-result" }],
      };
      vi.spyOn(unityClient, "callTool").mockResolvedValue(mockResult);

      const handlers = getHandlerMap(mcpServer);
      const callHandler = handlers.get("tools/call")!;
      const result = await callHandler(
        {
          method: "tools/call",
          params: { name: "manage_gameobject", arguments: { action: "create" } },
        },
        {},
      );

      expect(unityClient.callTool).toHaveBeenCalledWith("manage_gameobject", { action: "create" });
      expect(result.content[0].text).toBe("unity-result");
    });

    it("should return an error when calling Unity tool while disconnected", async () => {
      installGateway(mcpServer, unityClient);
      (unityClient as any).tools = [FAKE_UNITY_TOOL];
      // _connected is false by default

      const handlers = getHandlerMap(mcpServer);
      const callHandler = handlers.get("tools/call")!;
      const result = await callHandler(
        {
          method: "tools/call",
          params: { name: "manage_gameobject", arguments: { action: "create" } },
        },
        {},
      );

      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain("Unity Editor is not connected");
    });
  });

  describe("resources/list merging", () => {
    it("should return only Board SDK resources when Unity is disconnected", async () => {
      installGateway(mcpServer, unityClient);

      const handlers = getHandlerMap(mcpServer);
      const listHandler = handlers.get("resources/list")!;
      const result = await listHandler({ method: "resources/list" }, {});

      expect(result.resources).toHaveLength(1);
      expect(result.resources[0].uri).toBe("board://test/resource");
    });

    it("should merge Unity resources when connected", async () => {
      installGateway(mcpServer, unityClient);
      (unityClient as any).resources = [FAKE_UNITY_RESOURCE];

      const handlers = getHandlerMap(mcpServer);
      const listHandler = handlers.get("resources/list")!;
      const result = await listHandler({ method: "resources/list" }, {});

      expect(result.resources).toHaveLength(2);
      const uris = result.resources.map((r: Resource) => r.uri);
      expect(uris).toContain("board://test/resource");
      expect(uris).toContain("mcpforunity://editor/state");
    });
  });

  describe("resources/read routing", () => {
    it("should route Board SDK resource reads to the original handler", async () => {
      installGateway(mcpServer, unityClient);

      const handlers = getHandlerMap(mcpServer);
      const readHandler = handlers.get("resources/read")!;
      const result = await readHandler(
        { method: "resources/read", params: { uri: "board://test/resource" } },
        {},
      );

      expect(result.contents[0].text).toBe("board-resource-data");
    });

    it("should route Unity resource reads to the Unity client", async () => {
      installGateway(mcpServer, unityClient);
      (unityClient as any).resources = [FAKE_UNITY_RESOURCE];
      (unityClient as any)._connected = true;

      const mockResult = {
        contents: [{ uri: "mcpforunity://editor/state", text: '{"ready": true}' }],
      };
      vi.spyOn(unityClient, "readResource").mockResolvedValue(mockResult);

      const handlers = getHandlerMap(mcpServer);
      const readHandler = handlers.get("resources/read")!;
      const result = await readHandler(
        { method: "resources/read", params: { uri: "mcpforunity://editor/state" } },
        {},
      );

      expect(unityClient.readResource).toHaveBeenCalledWith("mcpforunity://editor/state");
      expect(result.contents[0].text).toBe('{"ready": true}');
    });
  });

  describe("list_changed notifications", () => {
    it("should call sendToolListChanged on Unity connect", async () => {
      installGateway(mcpServer, unityClient);
      const spy = vi.spyOn(mcpServer, "sendToolListChanged");

      unityClient.emit("connected");

      expect(spy).toHaveBeenCalledOnce();
    });

    it("should call sendToolListChanged on Unity disconnect", async () => {
      installGateway(mcpServer, unityClient);
      const spy = vi.spyOn(mcpServer, "sendToolListChanged");

      unityClient.emit("disconnected");

      expect(spy).toHaveBeenCalledOnce();
    });

    it("should call sendResourceListChanged on Unity connect", async () => {
      installGateway(mcpServer, unityClient);
      const spy = vi.spyOn(mcpServer, "sendResourceListChanged");

      unityClient.emit("connected");

      expect(spy).toHaveBeenCalledOnce();
    });
  });
});

describe("UnityMcpClient", () => {
  describe("initial state", () => {
    it("should start disconnected with empty caches", () => {
      const client = new UnityMcpClient("http://127.0.0.1:9999/mcp");
      expect(client.connected).toBe(false);
      expect(client.getCachedTools()).toEqual([]);
      expect(client.getCachedResources()).toEqual([]);
    });

    it("should report no tool/resource matches when disconnected", () => {
      const client = new UnityMcpClient("http://127.0.0.1:9999/mcp");
      expect(client.hasToolName("manage_gameobject")).toBe(false);
      expect(client.hasResourceUri("mcpforunity://editor/state")).toBe(false);
    });
  });

  describe("callTool while disconnected", () => {
    it("should return an error result", async () => {
      const client = new UnityMcpClient("http://127.0.0.1:9999/mcp");
      const result = await client.callTool("manage_gameobject", { action: "create" });

      expect(result.isError).toBe(true);
      expect(result.content[0]).toHaveProperty("text");
      expect((result.content[0] as any).text).toContain("not connected");
    });
  });

  describe("readResource while disconnected", () => {
    it("should throw an error", async () => {
      const client = new UnityMcpClient("http://127.0.0.1:9999/mcp");
      await expect(client.readResource("mcpforunity://editor/state")).rejects.toThrow(
        /not connected/,
      );
    });
  });
});

describe("initUnityProxy", () => {
  it("should skip initialization when UNITY_MCP_ENABLED=false", async () => {
    const original = process.env.UNITY_MCP_ENABLED;
    process.env.UNITY_MCP_ENABLED = "false";

    try {
      const { initUnityProxy } = await import("../src/unity-proxy/index.js");
      const server = createTestServer();

      await initUnityProxy(server);

      const handlers = getHandlerMap(server);
      const listHandler = handlers.get("tools/list")!;
      const result = await listHandler({ method: "tools/list" }, {});

      expect(result.tools).toHaveLength(1);
      expect(result.tools[0].name).toBe("board_test_tool");
    } finally {
      if (original === undefined) {
        delete process.env.UNITY_MCP_ENABLED;
      } else {
        process.env.UNITY_MCP_ENABLED = original;
      }
    }
  });
});
