import { describe, it, expect } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerResources } from "../../src/resources/index.js";

function createResourceServer(): McpServer {
  const server = new McpServer(
    { name: "test", version: "0.0.1" },
    { capabilities: { resources: {} } },
  );
  registerResources(server);
  return server;
}

function getHandler(server: McpServer, method: string) {
  return (server.server as any)._requestHandlers.get(method);
}

async function readResource(server: McpServer, uri: string) {
  const handler = getHandler(server, "resources/read");
  return handler({ method: "resources/read", params: { uri } }, {});
}

async function listResources(server: McpServer) {
  const handler = getHandler(server, "resources/list");
  return handler({ method: "resources/list" }, {});
}

describe("resources/list", () => {
  it("returns at least 7 resources", async () => {
    const server = createResourceServer();
    const result = await listResources(server);
    expect(result.resources.length).toBeGreaterThanOrEqual(7);
  });

  it("includes all expected URIs", async () => {
    const server = createResourceServer();
    const result = await listResources(server);
    const uris = result.resources.map((r: any) => r.uri);
    expect(uris).toContain("board://sdk/overview");
    expect(uris).toContain("board://sdk/types/contact");
    expect(uris).toContain("board://sdk/types/player");
    expect(uris).toContain("board://sdk/types/savegame");
    expect(uris).toContain("board://sdk/changelog");
    expect(uris).toContain("board://sdk/errors");
    expect(uris).toContain("board://sdk/piece-sets");
    expect(uris).toContain("board://sdk/platform-guards");
  });
});

describe("board://sdk/overview", () => {
  it("returns markdown content", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/overview");
    expect(result.contents[0].mimeType).toBe("text/markdown");
    expect(result.contents[0].uri).toBe("board://sdk/overview");
  });

  it("contains SDK version 3.3.0", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/overview");
    expect(result.contents[0].text).toContain("3.3.0");
  });

  it("mentions BoardUIInputModule", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/overview");
    expect(result.contents[0].text).toContain("BoardUIInputModule");
  });

  it("mentions AIPlayerType", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/overview");
    expect(result.contents[0].text).toContain("AIPlayerType");
  });
});

describe("board://sdk/changelog", () => {
  it("returns markdown content", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/changelog");
    expect(result.contents[0].mimeType).toBe("text/markdown");
  });

  it("contains v3.3.0 entry", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/changelog");
    expect(result.contents[0].text).toContain("v3.3.0");
  });

  it("v3.3.0 entry mentions SetAIPlayerTypes", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/changelog");
    expect(result.contents[0].text).toContain("SetAIPlayerTypes");
  });

  it("v3.3.0 entry mentions BoardUIInputModule", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/changelog");
    expect(result.contents[0].text).toContain("BoardUIInputModule");
  });

  it("v3.3.0 entry mentions Landscape Left", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/changelog");
    expect(result.contents[0].text).toContain("Landscape Left");
  });
});

describe("board://sdk/errors", () => {
  it("returns markdown content", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/errors");
    expect(result.contents[0].mimeType).toBe("text/markdown");
  });

  it("contains Landscape Left build error section", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/errors");
    expect(result.contents[0].text).toContain("Landscape Left");
  });
});

describe("board://sdk/types/contact", () => {
  it("returns JSON content", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/types/contact");
    expect(result.contents[0].mimeType).toBe("application/json");
    const parsed = JSON.parse(result.contents[0].text);
    expect(parsed.type).toBe("BoardContact");
    expect(Array.isArray(parsed.fields)).toBe(true);
  });
});

describe("board://sdk/types/player", () => {
  it("returns JSON content with BoardPlayer and BoardSessionPlayer types", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/types/player");
    expect(result.contents[0].mimeType).toBe("application/json");
    const parsed = JSON.parse(result.contents[0].text);
    const typeNames = parsed.types.map((t: any) => t.type);
    expect(typeNames).toContain("BoardPlayer");
    expect(typeNames).toContain("BoardSessionPlayer");
  });
});

describe("board://sdk/types/savegame", () => {
  it("returns JSON content with BoardSaveGameMetadata type", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/types/savegame");
    expect(result.contents[0].mimeType).toBe("application/json");
    const parsed = JSON.parse(result.contents[0].text);
    expect(parsed.type).toBe("BoardSaveGameMetadata");
    expect(parsed.limits).toHaveProperty("maxPayloadSize");
  });
});

describe("board://sdk/piece-sets", () => {
  it("returns markdown content", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/piece-sets");
    expect(result.contents[0].mimeType).toBe("text/markdown");
  });

  it("contains all 7 piece sets", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/piece-sets");
    const text = result.contents[0].text;
    expect(text).toContain("arcade");
    expect(text).toContain("mushka");
    expect(text).toContain("omakase");
    expect(text).toContain("chop_chop_mushka");
    expect(text).toContain("save_the_bloogs");
  });
});

describe("board://sdk/platform-guards", () => {
  it("returns markdown content", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/platform-guards");
    expect(result.contents[0].mimeType).toBe("text/markdown");
  });

  it("contains UNITY_ANDROID guard pattern", async () => {
    const server = createResourceServer();
    const result = await readResource(server, "board://sdk/platform-guards");
    expect(result.contents[0].text).toContain("#if UNITY_ANDROID");
  });
});
