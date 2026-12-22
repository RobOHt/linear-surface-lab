# `@linear-surface-lab/mcp-skill-router`

Standalone Streamable HTTP / JSON-RPC 2.0 proxy wrapping `https://mcp.linear.app/mcp` (`linear-agent v0.1.0`) to eliminate schema bloat and live contract bugs without waiting for upstream server changes.

## What It Fixes

| Live Issue | Observed Against `https://mcp.linear.app/mcp` | Proxy Behavior |
| --- | --- | --- |
| **BUG-MCP-02 (Schema Bloat)** | `tools/list` dumps **138 tools / 520,564 bytes (~130,141 tokens)** upfront. `CreateAutomation` + `EditAutomation` alone consume 92,845 bytes (17.8%). | Progressive disclosure: exposes `ListSkills`, `LoadSkill`, `ReadSkillGuide`, and core `search-and-retrieve` (`~18 KB`, **~96% initial reduction**) and mounts domain skills on demand while preserving prefix-cache ordering. |
| **BUG-MCP-01 (Dangling Skill Guide)** | 7 core tools instruct callers to follow `rich-text-editing`, but `ReadSkillGuide` rejects `"rich-text-editing"` (enum only allows `"entity-filtering"` \| `"custom-views"`). | Advertises `"rich-text-editing"` in `ReadSkillGuide` input schema and serves the canonical v4a patch & extended Markdown guide locally. |
| **BUG-MCP-03 (`#1327` Annotations)** | **92 / 92** non-read tools set `destructiveHint: true` (0 non-destructive writes, including `CreateIssue`, `CreateDocument`, `PrepareFileUpload`). | Reclassifies additive creates, restores, and single-entity edits to `destructiveHint: false`; keeps `Delete*`, `Remove*`, `Merge*`, `Retire*`, `BulkUpdate*`, and `RunAutomation` as `destructiveHint: true`. |
| **BUG-MCP-05 (Instructions + Field Drift)** | `initialize.instructions` tells agents to call missing `GetCodeWidgetGuide`; `RetrieveEntities` returns Document Markdown under `body` even when `content: true` is selected. | Strips the dangling `GetCodeWidgetGuide` sentence from `initialize.instructions`, and mirrors `Document.body -> content` on `RetrieveEntities` responses while preserving `body`. |
| **v4a Patch Pre-Flight Normalizer** | Live MCP rejects trailing `@@` on hunk headers (`Invalid Anchor`) and bare empty context lines (`Invalid Context 1`). | Automatically strips trailing `@@`, converts unified-diff ranges, and adds a leading space to blank context lines inside `patch` ops before forwarding upstream. |

## Usage

Requires Node.js 22.6+ (built-in `fetch` and `--experimental-strip-types`) or `tsx`:

```bash
LINEAR_API_KEY=lin_api_... PORT=8787 node --experimental-strip-types src/proxy.ts
```

Environment variables:

- `PORT` (default `8787`): local HTTP listen port.
- `UPSTREAM_MCP_URL` (default `https://mcp.linear.app/mcp`): upstream Linear MCP endpoint.
- `LINEAR_API_KEY` (optional): fallback Bearer token when the client does not pass an `Authorization` header.

## Example JSON-RPC Flow

1. **Discover skills** (compact initial catalog):
   ```bash
   curl -s http://127.0.0.1:8787/mcp \
     -H "content-type: application/json" \
     -H "mcp-session-id: demo-1" \
     -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"ListSkills","arguments":{}}}'
   ```

2. **Mount `documents` + `issues` on demand**:
   ```bash
   curl -s http://127.0.0.1:8787/mcp \
     -H "content-type: application/json" \
     -H "mcp-session-id: demo-1" \
     -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"LoadSkill","arguments":{"skills":["issues","documents"]}}}'
   ```

3. **Read the previously missing `rich-text-editing` guide**:
   ```bash
   curl -s http://127.0.0.1:8787/mcp \
     -H "content-type: application/json" \
     -H "mcp-session-id: demo-1" \
     -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"ReadSkillGuide","arguments":{"skill":"rich-text-editing"}}}'
   ```
