#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerInputTools } from "./tools/input.js";
import { registerSessionTools } from "./tools/session.js";
import { registerSaveTools } from "./tools/save.js";
import { registerAppTools } from "./tools/app.js";
import { registerResources } from "./resources/index.js";
import { initUnityProxy } from "./unity-proxy/index.js";

const server = new McpServer(
  {
    name: "board-sdk-mcp-server",
    version: "0.3.0",
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

registerResources(server);
registerInputTools(server);
registerSessionTools(server);
registerSaveTools(server);
registerAppTools(server);

async function main() {
  await initUnityProxy(server);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("Fatal error starting Board MCP server:", error);
  process.exit(1);
});
