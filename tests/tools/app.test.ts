import { describe, it, expect } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerAppTools } from "../../src/tools/app.js";

function createAppServer(): McpServer {
  const server = new McpServer(
    { name: "test", version: "0.0.1" },
    { capabilities: { tools: {} } },
  );
  registerAppTools(server);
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

describe("board_app_pause_screen", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createAppServer();
    const result = await callTool(server, "board_app_pause_screen");
    expect(result.summary).toBeTruthy();
    expect(result.api_signature).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(Array.isArray(result.parameters)).toBe(true);
    expect(result.returns).toHaveProperty("type");
    expect(Array.isArray(result.caveats)).toBe(true);
    expect(result.since_version).toBe("2.0.0");
  });

  it("returns valid response without context arg", async () => {
    const server = createAppServer();
    const result = await callTool(server, "board_app_pause_screen", {});
    expect(result.summary).toBeTruthy();
  });

  it("mentions SetPauseScreenContext in api_signature", async () => {
    const server = createAppServer();
    const result = await callTool(server, "board_app_pause_screen");
    expect(result.api_signature).toContain("SetPauseScreenContext");
  });
});

describe("board_app_profile_switcher", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createAppServer();
    const result = await callTool(server, "board_app_profile_switcher", { visible: true });
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });

  it("uses ShowProfileSwitcher when visible is true", async () => {
    const server = createAppServer();
    const result = await callTool(server, "board_app_profile_switcher", { visible: true });
    expect(result.code_example).toContain("ShowProfileSwitcher");
  });

  it("uses HideProfileSwitcher when visible is false", async () => {
    const server = createAppServer();
    const result = await callTool(server, "board_app_profile_switcher", { visible: false });
    expect(result.code_example).toContain("HideProfileSwitcher");
  });
});

describe("board_app_exit", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createAppServer();
    const result = await callTool(server, "board_app_exit");
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });

  it("mentions Application.Quit in caveats", async () => {
    const server = createAppServer();
    const result = await callTool(server, "board_app_exit");
    const caveatText = result.caveats.join(" ");
    expect(caveatText).toContain("Application.Quit");
  });
});

describe("board_app_pause_events", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createAppServer();
    const result = await callTool(server, "board_app_pause_events");
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });
});

describe("board_app_input_module", () => {
  it("is registered as a tool", async () => {
    const server = createAppServer();
    const result = await listTools(server);
    const names = result.tools.map((t: any) => t.name);
    expect(names).toContain("board_app_input_module");
  });

  it("returns valid ToolResponse shape", async () => {
    const server = createAppServer();
    const result = await callTool(server, "board_app_input_module");
    expect(result.summary).toBeTruthy();
    expect(result.api_signature).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(Array.isArray(result.parameters)).toBe(true);
    expect(result.returns).toHaveProperty("type");
    expect(Array.isArray(result.caveats)).toBe(true);
    expect(Array.isArray(result.related_tools)).toBe(true);
    expect(result.since_version).toBe("3.3.0");
  });

  it("caveats mention no manual toggling", async () => {
    const server = createAppServer();
    const result = await callTool(server, "board_app_input_module");
    const caveatText = result.caveats.join(" ");
    expect(caveatText).toMatch(/no manual toggling/i);
  });

  it("mentions BoardUIInputModule in summary", async () => {
    const server = createAppServer();
    const result = await callTool(server, "board_app_input_module");
    expect(result.summary).toContain("BoardUIInputModule");
  });

  it("mentions InputSystemUIInputModule", async () => {
    const server = createAppServer();
    const result = await callTool(server, "board_app_input_module");
    const fullText = JSON.stringify(result);
    expect(fullText).toContain("InputSystemUIInputModule");
  });
});
