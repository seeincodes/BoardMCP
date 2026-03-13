import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { UnityMcpClient } from "./client.js";
import { installGateway } from "./gateway.js";

const DEFAULT_UNITY_URL = "http://127.0.0.1:8090/mcp";

/**
 * Initializes the Unity MCP proxy. When Unity Editor is running with
 * MCPForUnity, its tools and resources are automatically merged into
 * this server's offerings. Board SDK tools remain available regardless
 * of Unity's connection state.
 *
 * Must be called AFTER all Board SDK tools and resources are registered.
 */
export async function initUnityProxy(mcpServer: McpServer): Promise<void> {
  const enabled = process.env.UNITY_MCP_ENABLED !== "false";
  if (!enabled) return;

  const url = process.env.UNITY_MCP_URL ?? DEFAULT_UNITY_URL;
  const client = new UnityMcpClient(url);

  installGateway(mcpServer, client);
  await client.start();
}
