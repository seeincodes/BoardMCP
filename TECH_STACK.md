# Technology Stack — Board SDK MCP Server

## Architecture Overview

```
┌─────────────────────┐       ┌──────────────────────────────────┐       ┌─────────────────────┐
│   AI Assistant      │       │      Board MCP Server            │       │   Unity Project     │
│  (Claude / Cursor)  │       │                                  │       │  (Board SDK v3.2.1) │
│                     │       │  ┌────────────┐  ┌────────────┐  │       │                     │
│  Sends tool calls   │──────→│  │ Transport  │  │   Router   │  │       │  Developer uses     │
│  Reads resources    │       │  │ stdio/SSE  │→ │ tools/     │  │       │  generated code     │
│  Uses prompts       │       │  └────────────┘  │ resources/ │  │       │  in their project   │
│                     │       │                  │ prompts    │  │       │                     │
│  Receives:          │←──────│  ┌────────────┐  └─────┬──────┘  │       └─────────────────────┘
│  - JSON responses   │       │  │  Response   │←───────┘        │
│  - Code snippets    │       │  │  Builder    │                 │
│  - Caveats          │       │  │  (schema)   │  ┌────────────┐ │
│                     │       │  └────────────┘  │ SDK Data   │ │
│                     │       │                  │ (types,    │ │
│                     │       │                  │  examples, │ │
│                     │       │                  │  caveats)  │ │
│                     │       │                  └────────────┘ │
└─────────────────────┘       └──────────────────────────────────┘
```

## Stack Decisions

| Layer | Technology | Version | Rationale |
|---|---|---|---|
| Runtime | Node.js | 20+ | LTS, native ESM, fast startup for CLI tools |
| Language | TypeScript | 5.x | Type safety for SDK schema definitions, IDE support |
| MCP SDK | `@modelcontextprotocol/sdk` | latest | Official MCP protocol implementation |
| Schema Validation | Zod | 3.x | Runtime type validation for tool inputs, integrates with MCP SDK |
| Testing | Vitest | 1.x | Fast, TypeScript-native, ESM support |
| Integration Testing | MCP Inspector | latest | Official MCP protocol testing tool |
| Transport (primary) | stdio | — | Claude Desktop default, simplest integration |
| Transport (secondary) | SSE | — | Web-based AI client support |
| Package Manager | npm | 10+ | Standard Node.js ecosystem, `npx` support for distribution |

## Key Dependencies

### Runtime
- `@modelcontextprotocol/sdk` — MCP protocol server implementation
- `zod` — Schema validation for tool input parameters

### Development
- `typescript` — Type-safe development
- `vitest` — Unit and integration testing
- `@modelcontextprotocol/inspector` — MCP tool testing and debugging
- `@types/node` — Node.js type definitions
- `tsx` — TypeScript execution for development

## Environment Variables

```bash
# Board SDK Configuration
BOARD_SDK_VERSION=          # SDK version to target (e.g., "3.2.1" or "2.0.0")

# Server Configuration
MCP_TRANSPORT=              # Transport mode: "stdio" (default) or "sse"
MCP_SSE_PORT=               # SSE server port (default: 3000, only used when MCP_TRANSPORT=sse)

# Development
NODE_ENV=                   # "development" or "production"
LOG_LEVEL=                  # "debug", "info", "warn", "error" (default: "info")
```

## Database Schema

Not applicable — this is a stateless documentation server. All SDK data (types, code examples, caveats) is compiled into the server binary at build time. No database or persistent storage required.

## Cost Estimates

| Scale Tier | Monthly Cost | Notes |
|---|---|---|
| Development | $0 | Local stdio transport, no infrastructure |
| Single Developer | $0 | Runs locally via `npx`, no server needed |
| Team (CI/CD) | $0 | npm package install, runs in local process |
| SSE Deployment | ~$5/mo | Single small VPS if hosting SSE transport for web clients |

> The MCP server is a documentation-only server with no external API calls, databases, or cloud dependencies. Costs are effectively zero for the standard stdio use case.
