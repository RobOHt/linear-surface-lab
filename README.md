# Linear Surface Lab

**Live workbench:** https://roboht.github.io/linear-surface-lab/

An interactive engineering workbench, progressive MCP skill router, and upstream SDK patch built from hands-on testing of Linear (`linear.app` client `v1.102637.0`), `https://api.linear.app/graphql`, `https://mcp.linear.app/mcp` (`linear-agent v0.1.0`), and `@linear/sdk` `v104.3.0` on December 22, 2026.

![Linear Surface Lab Editor and CRDT Workbench](docs/uat/01-editor-crdt-fix.png)

## What hands-on testing surfaced

Testing a live Free-tier workspace (`Sync Engine & Agent Spec` Document + Issues + `Ctrl+J` Linear Agent + GraphQL + hosted MCP) revealed a clear gap between Linear's internal ProseMirror/Yjs editor experience and its external agent and API surfaces.

1. **Asymmetric GraphQL read/write serializer wipes table column widths (`linear/linear#1206`).** Linear stores Documents and Issue descriptions as binary Yjs CRDT updates (`contentState`) with per-cell `colwidth`, persistent heading/code/collapsible UUIDs, inline comment marks, and per-span `attribution` (`user` vs `user_with_agent`). GraphQL writes (`documentUpdate` / `issueUpdate`) parse `<!-- linear:table-colwidths:180,240,300 -->` into Yjs, and MCP `RetrieveEntities` emits it on read, yet GraphQL reads (`document.content` / `issue.description`) strip it. Any GraphQL or `@linear/sdk` read-modify-write silently wipes every user-dragged column width.
2. **Flat 138-tool MCP catalog dumps 520,564 bytes (~130,141 tokens) upfront.** Live `tools/list` on `https://mcp.linear.app/mcp` returns 138 tool schemas (`520,840` JSON array bytes). `CreateAutomation` (47,397 B) and `EditAutomation` (45,448 B) alone take ~23.2k tokens. Even `/mcp/readonly` exposes 44 tools (133,807 B / ~33.5k tokens).
3. **92 of 92 non-read MCP tools declare `destructiveHint: true` (`linear/linear#1327`).** Zero write tools carry `destructiveHint: false`. Non-destructive creation and utility tools (`CreateIssue`, `CreateDocument`, `CreateIssueLabel`, `PrepareFileUpload`, `CreateFile`, `SubmitToolFeedback`) trigger destructive-action confirmation prompts in MCP hosts.
4. **Dangling skill and tool references break external v4a patching.** Seven core editing tools (`UpdateDocument`, `UpdateIssue`, `UpdateProject`, `UpdateProjectMilestone`, `UpdateDocumentTemplate`, `UpdateUserSkill`, `EditAutomation`) instruct agents to follow the `rich-text-editing` skill's v4a patch format, yet `ReadSkillGuide` rejects `"rich-text-editing"` with `expected one of "entity-filtering"|"custom-views"`. Separately, `initialize.instructions` tells agents to call `GetCodeWidgetGuide`, which is absent from `tools/list`, and `RetrieveEntities` returns Document Markdown under `body` even when requested with `selectByType: { Document: { content: true } }`.
5. **Upstream `@linear/sdk` pagination cursor regression (`linear/linear#1361`).** In `packages/codegen-sdk/src/print-connection.ts`, `_appendPageInfo` falls back to `this.pageInfo.startCursor` when an empty final page returns `endCursor: null`, moving `endCursor` backward from `c2` to `c1`.
6. **Floating Agent drawer overlap on desktop.** On a 1682x1052 viewport, opening the `Ctrl+J` Agent drawer over a Document floats directly across both the right-margin inline comment thread (`Reply` occluded) and the right edge of wide body blocks.

## Modules inside the workbench

| View | Shortcut | What it lets you run |
| --- | --- | --- |
| **Editor & CRDT** | `1` | Live `Y.Doc`-backed Linear Document editor with draggable table columns, persistent heading/code/collapsible UUIDs, inline comment anchors, `user_with_agent` blue diff bars (`Highlight changes`), Docked vs Floating Agent drawer toggle, 3-way edit simulator (`CRDT Bridge Fix` vs `GraphQL RMW #1206` vs `MCP Patch No Guide`), and live Yjs binary + Markdown inspector. |
| **MCP Skill Router** | `2` | Full audit of the live 138-tool `mcp.linear.app/mcp` snapshot, interactive progressive-disclosure skill router cutting 520.6 KB (~130.1k tokens) by 80.0%-94.3% across realistic workflows while injecting the missing `rich-text-editing` guide and fixing `destructiveHint` metadata, plus verbatim JSON-RPC contract bug reproducers. |
| **SDK #1361 Fix** | `3` | Interactive step-through comparison of upstream `@linear/sdk v104.3.0` vs patched `print-connection.ts` across empty final page, empty first page, double empty tail, and multi-page sync scenarios, alongside the unified diff patch. |
| **Eval Suite (48)** | `4` | Live in-browser runner executing all 48 deterministic verification cases (`14` CRDT round-trip, `12` v4a patch, `12` MCP router/schema, `10` SDK pagination). |

Press `Cmd+K` / `Ctrl+K` anywhere to open the keyboard command palette.

## Standalone deliverables

- **Progressive MCP Skill Router proxy:** [`packages/mcp-skill-router/src/proxy.ts`](packages/mcp-skill-router/src/proxy.ts) — wraps `https://mcp.linear.app/mcp` with on-demand skill mounting, local `ReadSkillGuide("rich-text-editing")`, corrected `destructiveHint` annotations, `GetCodeWidgetGuide` instruction cleanup, v4a patch pre-flight normalization, and `RetrieveEntities` `body` -> `content` normalization.
- **Upstream `@linear/sdk` patch:** [`patches/linear-codegen-sdk-1361.patch`](patches/linear-codegen-sdk-1361.patch) — fixes both `_appendPageInfo` and `_prependPageInfo` in `packages/codegen-sdk/src/print-connection.ts`.

## Screenshots & live UAT evidence

### Live `mcp.linear.app/mcp` Schema X-Ray & Progressive Skill Router
![MCP Skill Router](docs/uat/03-mcp-skill-router.png)

### Upstream `@linear/sdk` `#1361` Step-Through & Unified Diff
![SDK 1361 Patch Visualizer](docs/uat/04-sdk-1361-patch.png)

### 48-Case Deterministic Verification Suite
![Eval Suite 48 Checks](docs/uat/05-eval-suite-48.png)

## Local development & testing

```bash
npm install
npm test        # Runs all 53 Vitest assertions (48 eval cases + 5 unit/CRDT/SDK suites)
npm run build   # Strict TypeScript check (tsc -b) + production Vite bundle
npm run dev     # Local dev server
```

Live end-to-end UAT was verified directly against `https://roboht.github.io/linear-surface-lab/` in Chromium with zero console or network errors (screenshots saved under `docs/uat/`).
