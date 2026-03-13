import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import type {
  Tool,
  Resource,
  CallToolResult,
  ReadResourceResult,
} from "@modelcontextprotocol/sdk/types.js";
import { EventEmitter } from "node:events";

const INITIAL_RETRY_MS = 2_000;
const MAX_RETRY_MS = 30_000;
const RETRY_BACKOFF = 1.5;

export type UnityProxyEvents = {
  connected: [];
  disconnected: [];
};

/**
 * MCP Client wrapper that maintains a connection to the Unity MCP server
 * running inside Unity Editor. Handles reconnection with exponential backoff
 * and caches discovered tools/resources.
 */
export class UnityMcpClient extends EventEmitter<UnityProxyEvents> {
  private client: Client | null = null;
  private url: URL;
  private tools: Tool[] = [];
  private resources: Resource[] = [];
  private _connected = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryDelay = INITIAL_RETRY_MS;
  private stopping = false;

  constructor(url: string) {
    super();
    this.url = new URL(url);
  }

  get connected(): boolean {
    return this._connected;
  }

  getCachedTools(): Tool[] {
    return this.tools;
  }

  getCachedResources(): Resource[] {
    return this.resources;
  }

  hasToolName(name: string): boolean {
    return this.tools.some((t) => t.name === name);
  }

  hasResourceUri(uri: string): boolean {
    return this.resources.some((r) => r.uri === uri);
  }

  /**
   * Begin connecting to Unity MCP. Non-blocking -- retries in background
   * if Unity isn't available yet.
   */
  async start(): Promise<void> {
    this.stopping = false;
    await this.tryConnect();
  }

  async stop(): Promise<void> {
    this.stopping = true;
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    await this.disconnect();
  }

  async callTool(
    name: string,
    args?: Record<string, unknown>,
  ): Promise<CallToolResult> {
    if (!this.client || !this._connected) {
      return {
        content: [
          {
            type: "text",
            text: `Unity Editor is not connected. Start Unity with MCPForUnity and ensure the bridge is running at ${this.url.href}`,
          },
        ],
        isError: true,
      };
    }

    const result = await this.client.callTool({ name, arguments: args });
    return result as CallToolResult;
  }

  async readResource(uri: string): Promise<ReadResourceResult> {
    if (!this.client || !this._connected) {
      throw new Error(
        `Unity Editor is not connected. Cannot read resource ${uri}`,
      );
    }

    return (await this.client.readResource({ uri })) as ReadResourceResult;
  }

  private async tryConnect(): Promise<void> {
    if (this.stopping) return;

    try {
      const client = new Client(
        { name: "board-sdk-unity-proxy", version: "0.1.0" },
        { capabilities: {} },
      );

      let transport;
      try {
        transport = new StreamableHTTPClientTransport(this.url);
        await client.connect(transport);
      } catch {
        // Streamable HTTP failed -- try legacy SSE transport
        transport = new SSEClientTransport(this.url);
        await client.connect(transport);
      }

      this.client = client;
      this._connected = true;
      this.retryDelay = INITIAL_RETRY_MS;

      transport.onclose = () => {
        this.handleDisconnect();
      };

      await this.discoverCapabilities();
      this.emit("connected");

      log("info", `Connected to Unity MCP at ${this.url.href}`);
    } catch {
      log(
        "debug",
        `Unity MCP not available at ${this.url.href}, retrying in ${this.retryDelay}ms`,
      );
      this.scheduleRetry();
    }
  }

  private async discoverCapabilities(): Promise<void> {
    if (!this.client) return;

    try {
      const [toolsResult, resourcesResult] = await Promise.all([
        this.client.listTools(),
        this.client.listResources(),
      ]);
      this.tools = toolsResult.tools;
      this.resources = resourcesResult.resources;
      log("info", `Discovered ${this.tools.length} Unity tools, ${this.resources.length} Unity resources`);
    } catch (err) {
      log("warn", `Failed to discover Unity capabilities: ${err}`);
      this.tools = [];
      this.resources = [];
    }
  }

  private handleDisconnect(): void {
    if (!this._connected) return;

    const hadTools = this.tools.length > 0 || this.resources.length > 0;
    this._connected = false;
    this.client = null;
    this.tools = [];
    this.resources = [];

    if (hadTools) {
      this.emit("disconnected");
    }

    log("info", "Unity MCP disconnected");

    if (!this.stopping) {
      this.scheduleRetry();
    }
  }

  private async disconnect(): Promise<void> {
    const hadTools = this.tools.length > 0 || this.resources.length > 0;
    this._connected = false;
    this.tools = [];
    this.resources = [];

    if (this.client) {
      try {
        await this.client.close();
      } catch {
        // ignore close errors
      }
      this.client = null;
    }

    if (hadTools) {
      this.emit("disconnected");
    }
  }

  private scheduleRetry(): void {
    if (this.stopping || this.retryTimer) return;

    this.retryTimer = setTimeout(async () => {
      this.retryTimer = null;
      await this.tryConnect();
    }, this.retryDelay);

    this.retryDelay = Math.min(this.retryDelay * RETRY_BACKOFF, MAX_RETRY_MS);
  }
}

function log(level: string, message: string): void {
  const logLevel = process.env.LOG_LEVEL ?? "info";
  const levels = ["debug", "info", "warn", "error"];
  if (levels.indexOf(level) >= levels.indexOf(logLevel)) {
    console.error(`[unity-proxy] [${level}] ${message}`);
  }
}
