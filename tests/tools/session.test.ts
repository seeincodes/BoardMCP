import { describe, it, expect } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerSessionTools } from "../../src/tools/session.js";

function createSessionServer(): McpServer {
  const server = new McpServer(
    { name: "test", version: "0.0.1" },
    { capabilities: { tools: {} } },
  );
  registerSessionTools(server);
  return server;
}

function getHandler(server: McpServer, method: string) {
  return (server.server as any)._requestHandlers.get(method);
}

async function callTool(server: McpServer, name: string, args: Record<string, unknown> = {}) {
  const handler = getHandler(server, "tools/call");
  const result = await handler({ method: "tools/call", params: { name, arguments: args } }, {});
  const parsed = JSON.parse(result.content[0].text);
  return parsed;
}

async function listTools(server: McpServer) {
  const handler = getHandler(server, "tools/list");
  return handler({ method: "tools/list" }, {});
}

describe("board_session_get_players", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_get_players");
    expect(result.summary).toBeTruthy();
    expect(result.api_signature).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(Array.isArray(result.parameters)).toBe(true);
    expect(result.returns).toHaveProperty("type");
    expect(result.returns).toHaveProperty("description");
    expect(Array.isArray(result.caveats)).toBe(true);
    expect(Array.isArray(result.related_tools)).toBe(true);
    expect(result.since_version).toBeTruthy();
  });

  it("since_version is 2.0.0", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_get_players");
    expect(result.since_version).toBe("2.0.0");
  });
});

describe("board_session_add_player", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_add_player");
    expect(result.summary).toBeTruthy();
    expect(result.api_signature).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(Array.isArray(result.caveats)).toBe(true);
  });

  it("caveats mention IL2CPP", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_add_player");
    const caveatText = result.caveats.join(" ");
    expect(caveatText).toContain("IL2CPP");
  });

  it("caveats mention AI player types", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_add_player");
    const caveatText = result.caveats.join(" ");
    expect(caveatText).toContain("AI player types");
  });
});

describe("board_session_replace_player", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_replace_player", { sessionId: 0 });
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
  });

  it("injects sessionId into code example", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_replace_player", { sessionId: 2 });
    expect(result.code_example).toContain("2");
  });
});

describe("board_session_reset_players", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_reset_players");
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });
});

describe("board_session_player_types", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_player_types");
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
  });

  it("caveats mention AI player type", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_player_types");
    const caveatText = result.caveats.join(" ");
    expect(caveatText).toContain("AI");
  });
});

describe("board_session_active_profile", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_active_profile");
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });
});

describe("board_session_ai_players", () => {
  it("is registered as a tool", async () => {
    const server = createSessionServer();
    const result = await listTools(server);
    const names = result.tools.map((t: any) => t.name);
    expect(names).toContain("board_session_ai_players");
  });

  it("returns valid ToolResponse shape", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_ai_players", {
      types: [{ name: "Easy" }, { name: "Hard" }],
    });
    expect(result.summary).toBeTruthy();
    expect(result.api_signature).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(Array.isArray(result.parameters)).toBe(true);
    expect(result.returns).toHaveProperty("type");
    expect(Array.isArray(result.caveats)).toBe(true);
    expect(Array.isArray(result.related_tools)).toBe(true);
    expect(result.since_version).toBe("3.3.0");
  });

  it("injects type names into code example", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_ai_players", {
      types: [{ name: "Easy" }, { name: "Hard" }],
    });
    expect(result.code_example).toContain("Easy");
    expect(result.code_example).toContain("Hard");
  });

  it("caveats say game is responsible for AI behavior", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_ai_players", {
      types: [{ name: "Easy" }],
    });
    const caveatText = result.caveats.join(" ");
    expect(caveatText).toMatch(/responsible/i);
  });

  it("related_tools includes board_session_add_player", async () => {
    const server = createSessionServer();
    const result = await callTool(server, "board_session_ai_players", {
      types: [{ name: "Easy" }],
    });
    expect(result.related_tools).toContain("board_session_add_player");
  });
});
