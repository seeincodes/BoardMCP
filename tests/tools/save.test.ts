import { describe, it, expect } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerSaveTools } from "../../src/tools/save.js";

function createSaveServer(): McpServer {
  const server = new McpServer(
    { name: "test", version: "0.0.1" },
    { capabilities: { tools: {} } },
  );
  registerSaveTools(server);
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

describe("board_save_create", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_create", {
      payload: "JSON game state",
      description: "Slot 1",
    });
    expect(result.summary).toBeTruthy();
    expect(result.api_signature).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(Array.isArray(result.parameters)).toBe(true);
    expect(result.returns).toHaveProperty("type");
    expect(Array.isArray(result.caveats)).toBe(true);
    expect(result.since_version).toBe("2.0.0");
  });

  it("injects description into code example", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_create", {
      payload: "game state",
      description: "Level 5 complete",
    });
    expect(result.code_example).toContain("Level 5 complete");
  });
});

describe("board_save_update", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_update", {
      saveId: "test-guid-1234",
    });
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });

  it("injects saveId into code example", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_update", {
      saveId: "abc-123",
    });
    expect(result.code_example).toContain("abc-123");
  });
});

describe("board_save_load", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_load", { saveId: "test-guid" });
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });

  it("caveats contain CRITICAL SIDE-EFFECT warning", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_load", { saveId: "test-guid" });
    const caveatText = result.caveats.join(" ");
    expect(caveatText).toContain("CRITICAL SIDE-EFFECT");
  });
});

describe("board_save_list", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_list");
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });
});

describe("board_save_cover_image", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_cover_image", { saveId: "test-guid" });
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });

  it("mentions 432x243 image dimensions", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_cover_image", { saveId: "test-guid" });
    const fullText = JSON.stringify(result);
    expect(fullText).toContain("432x243");
  });
});

describe("board_save_storage_info", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_storage_info");
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });

  it("mentions both storage limits", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_storage_info");
    const fullText = JSON.stringify(result);
    expect(fullText).toContain("16");
    expect(fullText).toContain("64");
  });
});

describe("board_save_remove_players", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_remove_players", { saveId: "test-guid" });
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });

  it("caveats warn about auto-delete", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_remove_players", { saveId: "test-guid" });
    const caveatText = result.caveats.join(" ");
    expect(caveatText).toMatch(/automatically deleted/i);
  });
});

describe("board_save_remove_profile", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createSaveServer();
    const result = await callTool(server, "board_save_remove_profile", { saveId: "test-guid" });
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });
});
