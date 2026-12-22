/**
 * Standalone Progressive Skill-Routing MCP Proxy for https://mcp.linear.app/mcp
 *
 * Fixes five live contract issues observed against linear-agent v0.1.0:
 *  1. BUG-MCP-01: Serves ReadSkillGuide({ skill: "rich-text-editing" }) locally.
 *  2. BUG-MCP-02: Replaces the flat 138-tool (520.5 KB / ~130k token) tools/list dump
 *     with progressive disclosure (core search-and-retrieve + meta-tools + mounted skills).
 *  3. BUG-MCP-03 (#1327): Reclassifies destructiveHint on non-destructive creates/updates
 *     while keeping deletes, removals, merges, retires, bulk updates, and automation runs destructive.
 *  4. BUG-MCP-05a: Strips the dangling GetCodeWidgetGuide instruction from initialize.instructions.
 *  5. BUG-MCP-05b: Normalizes RetrieveEntities Document payloads to mirror `body` -> `content`
 *     while keeping `body` intact for backwards compatibility.
 *  6. Optional v4a patch pre-flight normalizer: strips trailing `@@` on hunk headers and adds
 *     leading space to blank context lines before forwarding patch operations upstream.
 */

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: Record<string, unknown>;
  error?: { code: number; message: string; data?: unknown };
}

export interface UpstreamMcpTool {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
  annotations?: {
    readOnlyHint?: boolean;
    destructiveHint?: boolean;
    idempotentHint?: boolean;
    openWorldHint?: boolean;
  };
}

export const RICH_TEXT_EDITING_GUIDE = `# Linear Rich-Text Editing Skill Guide (v4a Patch Format)

Prefer \`patch\` operations over full-body \`replace\` when updating existing Linear Documents, Issues, Projects, Milestones, Document Templates, User Skills, or Automations so the server preserves Yjs CRDT state, persistent block UUIDs, inline comment anchors, and \`user_with_agent\` attribution.

## v4a Patch Grammar
- Start each hunk with \`@@ <anchor>\` (or \`@@\`).
- NEVER append a trailing \`@@\` (write \`@@ ## Sync Guarantees\`, NOT \`@@ ## Sync Guarantees @@\` and NOT unified-diff \`@@ -1,4 +1,5 @@\`).
- Prefix every line inside a hunk with \` \` (context), \`-\` (remove), or \`+\` (insert).
- Blank context lines MUST start with a single leading space (\`" "\`), never \`""\`.

## Extended Markdown Markers
- Table column widths: \`<!-- linear:table-colwidths:197,223,264 -->\` immediately above Markdown tables.
- Collapsible sections: \`+++ Section Title\` ... \`+++\` (or \`>>> Section Title\` ... \`>>>\`).
- Callouts: \`> [!NOTE]\`, \`> [!TIP]\`, \`> [!IMPORTANT]\`, \`> [!WARNING]\`, \`> [!CAUTION]\`.
- Highlights & dates: \`<linear-highlight color="yellow">...</linear-highlight>\`, \`<linear-date date="YYYY-MM-DD" />\`.
`;

const CORE_SKILL_ID = "search-and-retrieve";

const SKILL_TOOL_MAP: Record<string, { description: string; tools: string[] }> = {
  "search-and-retrieve": {
    description: "Core search, entity retrieval, and filter schema inspection.",
    tools: ["SearchEntities", "RetrieveEntities", "DescribeEntityTypes"],
  },
  issues: {
    description: "Create, update, bulk-update, list, restore, and inspect issues and attachments.",
    tools: [
      "SuggestIssueProperties",
      "UpdateIssue",
      "BulkUpdateIssue",
      "DeleteAttachment",
      "DeleteIssue",
      "RestoreIssue",
      "CreateAttachmentFromUpload",
      "QueryIssueActivity",
      "CreateIssue",
      "ListIssues",
    ],
  },
  documents: {
    description: "List, create, patch/update, share, pin, restore, and delete Linear Documents.",
    tools: [
      "ListDocuments",
      "SuggestDocumentProperties",
      "CreateDocument",
      "UpdateDocument",
      "DeleteDocument",
      "RestoreDocument",
      "ShareDocument",
      "PinDocument",
    ],
  },
  projects: {
    description: "Manage projects, milestones, Slack channels, and project activity.",
    tools: [
      "SuggestProjectProperties",
      "CreateProject",
      "CreateProjectSlackChannel",
      "UpdateProject",
      "DeleteProject",
      "RestoreProject",
      "CreateProjectMilestone",
      "UpdateProjectMilestone",
      "DeleteProjectMilestone",
      "QueryProjectActivity",
      "ListProjects",
      "AggregateProjects",
    ],
  },
  "project-updates": {
    description: "List, draft, publish, update, and delete project status updates.",
    tools: [
      "ListProjectUpdates",
      "CreateProjectUpdate",
      "GetProjectUpdateDraft",
      "UpsertProjectUpdateDraft",
      "DeleteProjectUpdateDraft",
      "UpdateProjectUpdate",
      "DeleteProjectUpdate",
    ],
  },
  automations: {
    description: "Create, edit, list, enable, delete, and trigger Linear Automations.",
    tools: [
      "ListAutomations",
      "CreateAutomation",
      "ListAutomationRepositories",
      "UpdateAutomation",
      "EditAutomation",
      "DeleteAutomation",
      "RunAutomation",
    ],
  },
  "issue-labels": {
    description: "Create, update, merge, retire, restore, and delete issue labels.",
    tools: [
      "ListIssueLabels",
      "CreateIssueLabel",
      "UpdateIssueLabel",
      "DeleteIssueLabel",
      "MergeIssueLabels",
      "RetireIssueLabel",
      "RestoreIssueLabel",
    ],
  },
  comments: {
    description: "Post, edit, resolve, and delete issue, PR, and inline document comments.",
    tools: ["PostComment", "EditComment", "DeleteComment", "ResolveComment"],
  },
  "review-criteria": {
    description: "Manage Linear Review criteria and risk assessment rules.",
    tools: [
      "ListReviewCriteria",
      "SaveReviewCriterion",
      "DeleteReviewCriterion",
      "GetRiskAssessment",
      "UpdateRiskAssessment",
    ],
  },
  "code-review": {
    description: "Update pull request review findings and rerun reviews.",
    tools: ["UpdatePullRequestReviewFinding", "RerunPullRequestReview"],
  },
  teams: {
    description: "Manage teams and team memberships.",
    tools: [
      "ListTeams",
      "ListTeamMembers",
      "CreateTeam",
      "UpdateTeam",
      "AddTeamMember",
      "BulkAddTeamMember",
      "UpdateTeamMemberRole",
      "RemoveTeamMember",
    ],
  },
  cycles: {
    description: "List and update team cycles.",
    tools: ["ListCycles", "UpdateCycle"],
  },
  "skill-guides": {
    description: "Read on-demand Linear MCP skill guides (entity-filtering, custom-views, rich-text-editing).",
    tools: ["ReadSkillGuide"],
  },
};

const DESTRUCTIVE_NAME_PATTERN =
  /^(Delete|Remove|Merge|Retire|BulkUpdate|RunAutomation)/;

export function classifyDestructiveHint(tool: UpstreamMcpTool): boolean {
  if (tool.annotations?.readOnlyHint) {
    return false;
  }
  return DESTRUCTIVE_NAME_PATTERN.test(tool.name);
}

export function stripDanglingInstructions(instructions: string): string {
  return instructions
    .replace(/[^.\n]*GetCodeWidgetGuide[^.\n]*\.?\s*/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function normalizeV4aPatchText(patch: string): string {
  const lines = patch.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let inHunk = false;

  for (const line of lines) {
    if (
      line.startsWith("*** Begin Patch") ||
      line.startsWith("*** End Patch") ||
      line.startsWith("*** Update File:")
    ) {
      continue;
    }
    if (line === "@@" || line.startsWith("@@ ")) {
      inHunk = true;
      const body = line === "@@" ? "" : line.slice(3);
      const rangeMatch = body.match(/^-\d+(?:,\d+)?\s+\+\d+(?:,\d+)?\s*@@\s*(.*)$/);
      if (rangeMatch) {
        const anchor = rangeMatch[1].trim();
        out.push(anchor ? `@@ ${anchor}` : "@@");
      } else if (/\s@@\s*$/.test(body)) {
        const anchor = body.replace(/\s+@@\s*$/, "").trim();
        out.push(anchor ? `@@ ${anchor}` : "@@");
      } else {
        out.push(line);
      }
      continue;
    }
    if (inHunk && line === "") {
      out.push(" ");
      continue;
    }
    out.push(line);
  }

  return out.join("\n");
}

export function normalizeRetrieveEntitiesResult(
  result: Record<string, unknown>
): Record<string, unknown> {
  const structured = result.structuredContent;
  if (
    structured &&
    typeof structured === "object" &&
    Array.isArray((structured as { entities?: unknown[] }).entities)
  ) {
    const entities = (structured as { entities: Record<string, unknown>[] }).entities.map(
      (entity) => {
        if (
          entity &&
          typeof entity === "object" &&
          entity.type === "Document" &&
          "body" in entity &&
          entity.content === undefined
        ) {
          return { ...entity, content: entity.body };
        }
        return entity;
      }
    );

    return {
      ...result,
      structuredContent: {
        ...(structured as Record<string, unknown>),
        entities,
      },
    };
  }
  return result;
}

const META_TOOLS: UpstreamMcpTool[] = [
  {
    name: "ListSkills",
    description:
      "List available Linear skill domains and their byte sizes before mounting them on demand.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
  {
    name: "LoadSkill",
    description:
      "Mount one or more Linear skill groups into the active session tool catalog.",
    inputSchema: {
      type: "object",
      required: ["skills"],
      properties: {
        skills: {
          type: "array",
          items: { type: "string", enum: Object.keys(SKILL_TOOL_MAP) },
          description: "Skill group IDs to mount into tools/list.",
        },
      },
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
    },
  },
];

export function rewriteToolsListResponse(
  upstreamTools: UpstreamMcpTool[],
  mountedSkills: Set<string>
): UpstreamMcpTool[] {
  const activeSkills = new Set<string>([CORE_SKILL_ID, "skill-guides", ...mountedSkills]);
  const allowedToolNames = new Set<string>();
  for (const skill of activeSkills) {
    const def = SKILL_TOOL_MAP[skill];
    if (def) {
      for (const name of def.tools) allowedToolNames.add(name);
    }
  }

  const filtered = upstreamTools
    .filter((tool) => allowedToolNames.has(tool.name))
    .map((tool): UpstreamMcpTool => {
      const next: UpstreamMcpTool = {
        ...tool,
        annotations: {
          ...tool.annotations,
          destructiveHint: classifyDestructiveHint(tool),
        },
      };

      // Expose rich-text-editing in ReadSkillGuide schema enum
      if (tool.name === "ReadSkillGuide" && next.inputSchema) {
        const props = (next.inputSchema.properties ?? {}) as Record<
          string,
          Record<string, unknown>
        >;
        if (props.skill) {
          next.inputSchema = {
            ...next.inputSchema,
            properties: {
              ...props,
              skill: {
                ...props.skill,
                enum: ["entity-filtering", "custom-views", "rich-text-editing"],
              },
            },
          };
        }
      }

      return next;
    });

  return [...META_TOOLS, ...filtered];
}

export interface ProxyConfig {
  upstreamUrl?: string;
  port?: number;
  defaultBearerToken?: string;
}

export function createMcpSkillRouterServer(config: ProxyConfig = {}) {
  const upstreamUrl = config.upstreamUrl ?? "https://mcp.linear.app/mcp";
  const sessionMountedSkills = new Map<string, Set<string>>();

  function getMountedSet(sessionId: string): Set<string> {
    let set = sessionMountedSkills.get(sessionId);
    if (!set) {
      set = new Set<string>();
      sessionMountedSkills.set(sessionId, set);
    }
    return set;
  }

  async function forwardUpstream(
    rpc: JsonRpcRequest,
    authHeader: string | undefined,
    sessionId: string | undefined
  ): Promise<JsonRpcResponse> {
    const headers: Record<string, string> = {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    };
    const resolvedAuth =
      authHeader ??
      (config.defaultBearerToken ? `Bearer ${config.defaultBearerToken}` : undefined);
    if (resolvedAuth) headers.authorization = resolvedAuth;
    if (sessionId) headers["mcp-session-id"] = sessionId;

    const res = await fetch(upstreamUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(rpc),
    });

    if (!res.ok) {
      return {
        jsonrpc: "2.0",
        id: rpc.id ?? null,
        error: {
          code: -32000,
          message: `Upstream Linear MCP returned HTTP ${res.status}`,
        },
      };
    }

    return (await res.json()) as JsonRpcResponse;
  }

  async function handleRpc(
    rpc: JsonRpcRequest,
    authHeader: string | undefined,
    sessionId: string
  ): Promise<JsonRpcResponse> {
    const mounted = getMountedSet(sessionId);

    // 1. Intercept initialize to strip dangling GetCodeWidgetGuide instruction
    if (rpc.method === "initialize") {
      const upstream = await forwardUpstream(rpc, authHeader, sessionId);
      if (upstream.result && typeof upstream.result.instructions === "string") {
        upstream.result.instructions = stripDanglingInstructions(
          upstream.result.instructions
        );
      }
      return upstream;
    }

    // 2. Intercept tools/list to expose progressive skill catalog + fixed annotations
    if (rpc.method === "tools/list") {
      const upstream = await forwardUpstream(rpc, authHeader, sessionId);
      if (upstream.result && Array.isArray(upstream.result.tools)) {
        upstream.result.tools = rewriteToolsListResponse(
          upstream.result.tools as UpstreamMcpTool[],
          mounted
        );
      }
      return upstream;
    }

    // 3. Intercept tools/call for local meta-tools, rich-text-editing guide, v4a normalization, and Document.body -> content
    if (rpc.method === "tools/call" && rpc.params) {
      const toolName = String(rpc.params.name ?? "");
      const args = (rpc.params.arguments ?? {}) as Record<string, unknown>;

      if (toolName === "ListSkills") {
        const skills = Object.entries(SKILL_TOOL_MAP).map(([id, def]) => ({
          id,
          description: def.description,
          toolCount: def.tools.length,
          mounted: id === CORE_SKILL_ID || id === "skill-guides" || mounted.has(id),
        }));
        return {
          jsonrpc: "2.0",
          id: rpc.id ?? null,
          result: {
            content: [{ type: "text", text: JSON.stringify({ skills }, null, 2) }],
            structuredContent: { skills },
          },
        };
      }

      if (toolName === "LoadSkill") {
        const requested = Array.isArray(args.skills)
          ? args.skills.map((s) => String(s))
          : [];
        const loaded: string[] = [];
        const unknown: string[] = [];
        for (const skill of requested) {
          if (SKILL_TOOL_MAP[skill]) {
            mounted.add(skill);
            loaded.push(skill);
          } else {
            unknown.push(skill);
          }
        }
        return {
          jsonrpc: "2.0",
          id: rpc.id ?? null,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  mountedSkills: Array.from(mounted),
                  newlyLoaded: loaded,
                  unknown,
                }),
              },
            ],
            structuredContent: {
              mountedSkills: Array.from(mounted),
              newlyLoaded: loaded,
              unknown,
            },
          },
        };
      }

      if (toolName === "ReadSkillGuide" && args.skill === "rich-text-editing") {
        return {
          jsonrpc: "2.0",
          id: rpc.id ?? null,
          result: {
            content: [{ type: "text", text: RICH_TEXT_EDITING_GUIDE }],
          },
        };
      }

      // Pre-flight normalize v4a patch operations on rich-text update tools
      const forwardedRpc: JsonRpcRequest = {
        ...rpc,
        params: {
          ...rpc.params,
          arguments: normalizeToolCallPatchArgs(toolName, args),
        },
      };

      const upstream = await forwardUpstream(forwardedRpc, authHeader, sessionId);
      if (toolName === "RetrieveEntities" && upstream.result) {
        upstream.result = normalizeRetrieveEntitiesResult(upstream.result);
      }
      return upstream;
    }

    return forwardUpstream(rpc, authHeader, sessionId);
  }

  return createServer((req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== "POST") {
      res.writeHead(405, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "Method Not Allowed; POST JSON-RPC 2.0 to /mcp" }));
      return;
    }

    const chunks: Uint8Array[] = [];
    req.on("data", (chunk: Uint8Array) => chunks.push(chunk));
    req.on("end", async () => {
      try {
        const rawBody = Buffer.concat(chunks).toString("utf8");
        const rpc = JSON.parse(rawBody) as JsonRpcRequest;
        const sessionId = String(req.headers["mcp-session-id"] ?? "default");
        const authHeader =
          typeof req.headers.authorization === "string"
            ? req.headers.authorization
            : undefined;
        const response = await handleRpc(rpc, authHeader, sessionId);
        res.writeHead(200, {
          "content-type": "application/json",
          "mcp-session-id": sessionId,
        });
        res.end(JSON.stringify(response));
      } catch (err) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(
          JSON.stringify({
            jsonrpc: "2.0",
            id: null,
            error: {
              code: -32700,
              message: err instanceof Error ? err.message : "Invalid JSON-RPC payload",
            },
          })
        );
      }
    });
  });
}

function normalizeToolCallPatchArgs(
  toolName: string,
  args: Record<string, unknown>
): Record<string, unknown> {
  const richTextTools = new Set([
    "UpdateDocument",
    "UpdateIssue",
    "UpdateProject",
    "UpdateProjectMilestone",
    "UpdateDocumentTemplate",
    "UpdateUserSkill",
    "EditAutomation",
  ]);
  if (!richTextTools.has(toolName)) {
    return args;
  }

  const nextArgs: Record<string, unknown> = { ...args };
  for (const field of ["content", "description", "body", "prompt"]) {
    const val = nextArgs[field];
    if (Array.isArray(val)) {
      nextArgs[field] = val.map((op) => {
        if (
          op &&
          typeof op === "object" &&
          (op as { type?: string }).type === "patch" &&
          typeof (op as { patch?: unknown }).patch === "string"
        ) {
          return {
            ...(op as Record<string, unknown>),
            patch: normalizeV4aPatchText((op as { patch: string }).patch),
          };
        }
        return op;
      });
    }
  }
  return nextArgs;
}

// Start standalone HTTP proxy when invoked directly via `node --experimental-strip-types src/proxy.ts`
const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].endsWith("proxy.ts");

if (isDirectRun) {
  const port = Number(process.env.PORT ?? 8787);
  const server = createMcpSkillRouterServer({
    upstreamUrl: process.env.UPSTREAM_MCP_URL ?? "https://mcp.linear.app/mcp",
    defaultBearerToken: process.env.LINEAR_API_KEY,
    port,
  });
  server.listen(port, () => {
    console.log(
      `[linear-mcp-skill-router] Listening on http://127.0.0.1:${port}/mcp -> ${
        process.env.UPSTREAM_MCP_URL ?? "https://mcp.linear.app/mcp"
      }`
    );
  });
}
