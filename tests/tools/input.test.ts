import { describe, it, expect } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerInputTools } from "../../src/tools/input.js";

function createInputServer(): McpServer {
  const server = new McpServer(
    { name: "test", version: "0.0.1" },
    { capabilities: { tools: {} } },
  );
  registerInputTools(server);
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

describe("board_input_get_contacts", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_get_contacts");
    expect(result.summary).toBeTruthy();
    expect(result.api_signature).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(Array.isArray(result.caveats)).toBe(true);
    expect(result.since_version).toBe("2.0.0");
  });

  it("includes BoardContactType.Glyph in code when filtered to Glyph", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_get_contacts", {
      contactTypes: ["Glyph"],
    });
    expect(result.code_example).toContain("BoardContactType.Glyph");
  });

  it("does not specify contact type filter when no contactTypes given", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_get_contacts", {});
    expect(result.code_example).toContain("GetActiveContacts(");
  });
});

describe("board_input_contact_lifecycle", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_contact_lifecycle");
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });

  it("code example covers all phases", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_contact_lifecycle");
    expect(result.code_example).toContain("Began");
    expect(result.code_example).toContain("Ended");
    expect(result.code_example).toContain("Canceled");
  });
});

describe("board_input_configure_settings", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_configure_settings");
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });

  it("resolves known piece set name to model filename", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_configure_settings", {
      pieceSetFile: "chop_chop",
    });
    expect(result.code_example).toContain("chop_chop.bytes");
  });

  it("uses default smoothing values when not provided", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_configure_settings");
    expect(result.code_example).toContain("0.5f");
  });
});

describe("board_input_simulator_setup", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_simulator_setup");
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });

  it("caveats mention Glyph ID overlay (v3.3.0)", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_simulator_setup");
    const caveatText = result.caveats.join(" ");
    expect(caveatText).toContain("Glyph ID");
  });

  it("caveats mention Omakase icon sets (v3.3.0)", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_simulator_setup");
    const caveatText = result.caveats.join(" ");
    expect(caveatText).toContain("Omakase");
  });

  it("caveats mention Thrasos icon sets (v3.3.0)", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_simulator_setup");
    const caveatText = result.caveats.join(" ");
    expect(caveatText).toContain("Thrasos");
  });
});

describe("board_input_glyph_setup", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_glyph_setup", { pieceSetName: "arcade" });
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });

  it("summary says 'Using' for known piece set", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_glyph_setup", { pieceSetName: "mushka" });
    expect(result.summary).toContain("Using");
  });

  it("summary says 'not a recognized' for unknown piece set", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_glyph_setup", { pieceSetName: "unknown_set" });
    expect(result.summary).toContain("not a recognized");
  });

  it("uses the correct model file for known piece set", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_glyph_setup", { pieceSetName: "omakase" });
    expect(result.code_example).toContain("omakase.bytes");
  });
});

describe("board_input_list_piece_sets", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_list_piece_sets");
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });

  it("returns all piece sets when no filter", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_list_piece_sets");
    expect(result.summary).toContain("7");
  });

  it("filters to mushka when game filter is Mushka", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_list_piece_sets", { game: "Mushka" });
    expect(result.returns.description).toContain("mushka");
    expect(result.summary).toContain("Mushka");
  });
});

describe("board_input_debug_view", () => {
  it("returns valid ToolResponse shape", async () => {
    const server = createInputServer();
    const result = await callTool(server, "board_input_debug_view");
    expect(result.summary).toBeTruthy();
    expect(result.code_example).toBeTruthy();
    expect(result.since_version).toBe("2.0.0");
  });
});
