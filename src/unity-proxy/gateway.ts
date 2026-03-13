import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import type { UnityMcpClient } from "./client.js";

type RequestHandler = (request: any, extra: any) => Promise<any>;

/**
 * Access the private _requestHandlers map on the Protocol base class.
 * This is the only way to wrap existing handlers without losing McpServer's
 * built-in tool/resource handling logic.
 */
function getHandlerMap(server: Server): Map<string, RequestHandler> {
  return (server as any)._requestHandlers;
}

function getMethodName(schema: { shape?: any; _def?: any }): string {
  const shape = (schema as any).shape;
  if (shape?.method?._def?.value) {
    return shape.method._def.value;
  }
  if (shape?.method?.value) {
    return shape.method.value;
  }
  throw new Error("Cannot extract method name from schema");
}

/**
 * Installs gateway handlers that merge Board SDK tools/resources with Unity
 * tools/resources. Wraps the existing McpServer handlers so Board SDK logic
 * is preserved.
 */
export function installGateway(
  mcpServer: McpServer,
  unityClient: UnityMcpClient,
): void {
  const server = mcpServer.server;
  const handlers = getHandlerMap(server);

  wrapToolHandlers(server, handlers, unityClient);
  wrapResourceHandlers(server, handlers, unityClient);

  unityClient.on("connected", () => {
    mcpServer.sendToolListChanged();
    mcpServer.sendResourceListChanged();
  });

  unityClient.on("disconnected", () => {
    mcpServer.sendToolListChanged();
    mcpServer.sendResourceListChanged();
  });
}

function wrapToolHandlers(
  server: Server,
  handlers: Map<string, RequestHandler>,
  unityClient: UnityMcpClient,
): void {
  const listMethod = getMethodName(ListToolsRequestSchema);
  const callMethod = getMethodName(CallToolRequestSchema);

  const originalList = handlers.get(listMethod);
  const originalCall = handlers.get(callMethod);

  if (!originalList || !originalCall) {
    throw new Error(
      "Board SDK tool handlers not found. Register Board SDK tools before installing the Unity gateway.",
    );
  }

  handlers.set(listMethod, async (request: any, extra: any) => {
    const boardResult = await originalList(request, extra);
    const unityTools = unityClient.getCachedTools();

    if (unityTools.length === 0) return boardResult;

    return {
      ...boardResult,
      tools: [...boardResult.tools, ...unityTools],
    };
  });

  handlers.set(callMethod, async (request: any, extra: any) => {
    const toolName: string = request.params?.name;

    if (unityClient.hasToolName(toolName)) {
      return unityClient.callTool(toolName, request.params?.arguments);
    }

    return originalCall(request, extra);
  });
}

function wrapResourceHandlers(
  server: Server,
  handlers: Map<string, RequestHandler>,
  unityClient: UnityMcpClient,
): void {
  const listMethod = getMethodName(ListResourcesRequestSchema);
  const readMethod = getMethodName(ReadResourceRequestSchema);

  const originalList = handlers.get(listMethod);
  const originalRead = handlers.get(readMethod);

  if (!originalList || !originalRead) {
    throw new Error(
      "Board SDK resource handlers not found. Register Board SDK resources before installing the Unity gateway.",
    );
  }

  handlers.set(listMethod, async (request: any, extra: any) => {
    const boardResult = await originalList(request, extra);
    const unityResources = unityClient.getCachedResources();

    if (unityResources.length === 0) return boardResult;

    return {
      ...boardResult,
      resources: [...boardResult.resources, ...unityResources],
    };
  });

  handlers.set(readMethod, async (request: any, extra: any) => {
    const uri: string = request.params?.uri;

    if (unityClient.hasResourceUri(uri)) {
      return unityClient.readResource(uri);
    }

    return originalRead(request, extra);
  });
}
