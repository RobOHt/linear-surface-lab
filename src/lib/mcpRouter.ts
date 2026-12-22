import {
  CAPTURE_METADATA,
  LIVE_MCP_SKILLS,
  LIVE_MCP_TOOLS,
} from "../data/liveMcpSnapshot";
import type { McpRouteResult, McpToolRecord } from "./contracts";

export const RICH_TEXT_EDITING_SKILL_GUIDE = `# Linear Rich-Text Editing Skill Guide (v4a Patch Format)

Use \`patch\` operations instead of full-body \`replace\` whenever editing existing Linear Documents, Issues, Projects, Milestones, Document Templates, User Skills, or Automations so the server preserves Yjs CRDT state, persistent heading/code/collapsible UUIDs, inline comment anchors, and \`user_with_agent\` attribution.

## 1. Canonical v4a Patch Grammar

- Start each hunk with \`@@ <anchor>\` (or bare \`@@\` when context uniquely identifies the target).
- **NEVER append a trailing \`@@\`** to hunk headers. Write \`@@ ## Sync Guarantees\`, NOT \`@@ ## Sync Guarantees @@\` and NOT unified-diff line numbers like \`@@ -1,5 +1,6 @@\`.
- Every line inside a hunk MUST start with a single-character prefix:
  - \` \` (single space): unchanged context line
  - \`-\`: line to remove
  - \`+\`: line to insert
- **Blank context lines MUST start with a single space (\`" "\`)**, never an empty zero-length line (\`""\`).

### Valid Example
\`\`\`diff
@@ ## Sync Guarantees
 
-Clients cache workspace entities in IndexedDB and reconcile deltas via monotonic lastSyncId.
+Clients cache workspace entities in IndexedDB, verify checksums, and reconcile deltas via monotonic lastSyncId.
\`\`\`

## 2. Linear Extended Markdown Markers

- **Table column widths**: preserve the \`<!-- linear:table-colwidths:197,223,264 -->\` HTML comment immediately above a Markdown table so dragged ProseMirror column widths survive edits.
- **Collapsible sections**: wrap expandable blocks in \`+++ Section Title\` ... \`+++\` (or legacy \`>>> Section Title\` ... \`>>>\`).
- **Callouts**: use GitHub-style alerts \`> [!NOTE]\`, \`> [!TIP]\`, \`> [!IMPORTANT]\`, \`> [!WARNING]\`, or \`> [!CAUTION]\`.
- **Inline highlights**: \`<linear-highlight color="yellow">highlighted text</linear-highlight>\`.
- **Structured dates**: \`<linear-date date="2026-12-22" />\`.
`;

function utf8ByteLength(text: string): number {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(text).length;
  }
  return text.length;
}

const CORE_SKILL_ID = "search-and-retrieve";
const FALLBACK_DOMAIN_SKILLS = ["issues", "documents"] as const;

const SKILL_KEYWORDS: Record<string, { terms: string[]; weight?: number }> = {
  automations: {
    terms: [
      "automation",
      "automations",
      "loop",
      "loops",
      "trigger",
      "workflow",
      "schedule",
      "cron",
      "repository",
      "repositories",
      "agent prompt",
    ],
    weight: 3,
  },
  issues: {
    terms: [
      "issue",
      "issues",
      "bug",
      "bugs",
      "triage",
      "ticket",
      "backlog",
      "priority",
      "assignee",
      "sla",
      "snooze",
      "attachment",
      "attachments",
      "sub-issue",
    ],
    weight: 2,
  },
  documents: {
    terms: [
      "document",
      "documents",
      "doc",
      "docs",
      "spec",
      "specs",
      "rfc",
      "prd",
      "markdown",
      "patch",
      "colwidth",
      "colwidths",
      "wiki",
      "table",
    ],
    weight: 2,
  },
  projects: {
    terms: [
      "project",
      "projects",
      "milestone",
      "milestones",
      "roadmap",
      "slack channel",
      "aggregate",
      "deadline",
    ],
    weight: 2,
  },
  "project-updates": {
    terms: [
      "project update",
      "project status",
      "status update",
      "weekly update",
      "draft update",
      "health",
    ],
    weight: 4,
  },
  "issue-labels": {
    terms: [
      "issue label",
      "issue labels",
      "label",
      "labels",
      "merge label",
      "retire label",
      "duplicate label",
      "cleanup",
      "tag",
      "tags",
    ],
    weight: 3,
  },
  "project-labels": {
    terms: ["project label", "project labels"],
    weight: 4,
  },
  "initiative-labels": {
    terms: ["initiative label", "initiative labels", "initiative"],
    weight: 4,
  },
  "review-criteria": {
    terms: [
      "review criteria",
      "review criterion",
      "criteria",
      "criterion",
      "risk assessment",
      "linear review",
    ],
    weight: 4,
  },
  "code-review": {
    terms: [
      "pull request",
      "pr review",
      "review finding",
      "findings",
      "rerun review",
      "code review",
    ],
    weight: 4,
  },
  comments: {
    terms: [
      "comment",
      "comments",
      "inline comment",
      "resolve comment",
      "reply",
      "thread",
    ],
    weight: 3,
  },
  cycles: {
    terms: ["cycle", "cycles", "sprint", "sprints", "iteration"],
    weight: 3,
  },
  teams: {
    terms: ["team", "teams", "member", "members", "membership", "role"],
    weight: 2,
  },
  "issue-templates": {
    terms: ["issue template", "issue templates", "form field"],
    weight: 4,
  },
  "project-templates": {
    terms: ["project template", "project templates"],
    weight: 4,
  },
  "document-templates": {
    terms: ["document template", "document templates", "doc template"],
    weight: 4,
  },
  "issue-views": {
    terms: ["issue view", "issue views", "custom view", "saved view"],
    weight: 4,
  },
  "project-views": {
    terms: ["project view", "project views"],
    weight: 4,
  },
  "workspace-ai-usage": {
    terms: ["credit", "credits", "spend", "billing", "ai usage", "usage"],
    weight: 3,
  },
  "manage-user-skills": {
    terms: ["user skill", "user skills", "ai prompt", "skill sharing"],
    weight: 4,
  },
  "team-resources": {
    terms: ["team resource", "team resources", "team home", "folder"],
    weight: 4,
  },
  "workspace-resources": {
    terms: ["workspace resource", "workspace resources", "workspace home"],
    weight: 4,
  },
  users: {
    terms: ["current user", "whoami", "list users", "workspace users"],
    weight: 3,
  },
  "inbox-notifications": {
    terms: ["inbox", "notification", "notifications", "unread"],
    weight: 3,
  },
  files: {
    terms: ["file upload", "prepare upload", "read file", "asseturl"],
    weight: 3,
  },
  "tool-feedback": {
    terms: ["tool feedback", "submit feedback"],
    weight: 4,
  },
  reminders: {
    terms: ["reminder", "reminders", "remind me"],
    weight: 3,
  },
  "triage-responsibility": {
    terms: ["triage responsibility", "triage schedule", "on-call rotation"],
    weight: 4,
  },
  media: {
    terms: ["view image", "extract images", "screenshot"],
    weight: 3,
  },
  "linear-documentation": {
    terms: ["linear docs", "product documentation", "search documentation"],
    weight: 3,
  },
  icons: {
    terms: ["icon", "icons", "color palette"],
    weight: 3,
  },
  "skill-guides": {
    terms: ["skill guide", "entity-filtering", "custom-views"],
    weight: 3,
  },
};

function matchesTerm(normalizedPrompt: string, term: string): boolean {
  if (term.includes(" ")) {
    return normalizedPrompt.includes(term);
  }
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`\\b${escaped}\\b`, "i");
  return re.test(normalizedPrompt);
}

export function routeMcpPrompt(
  prompt: string,
  options?: {
    maxSkills?: number;
    fixAnnotations?: boolean;
    injectRichTextGuide?: boolean;
  }
): McpRouteResult {
  const maxSkills = Math.max(1, Math.min(options?.maxSkills ?? 3, 6));
  const fixAnnotations = options?.fixAnnotations !== false;
  const injectRichTextGuide = options?.injectRichTextGuide !== false;

  const normalizedPrompt = prompt.trim().toLowerCase();

  const scored: { skillId: string; score: number; bytes: number }[] = [];

  if (normalizedPrompt.length > 0) {
    // Pass 1: score compound multi-word phrases and strip matched compound phrases
    // so e.g. "issue labels" routes to `issue-labels` without falsely mounting `issues`.
    const scoreMap = new Map<string, number>();
    let residualPrompt = normalizedPrompt;

    for (const group of LIVE_MCP_SKILLS) {
      if (group.id === CORE_SKILL_ID || group.toolNames.length === 0) {
        continue;
      }
      const kw = SKILL_KEYWORDS[group.id];
      if (!kw) continue;
      const baseWeight = kw.weight ?? 2;
      let compoundScore = 0;

      for (const term of kw.terms) {
        if (term.includes(" ") && matchesTerm(normalizedPrompt, term)) {
          compoundScore += baseWeight * 2.5;
          const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          residualPrompt = residualPrompt.replace(new RegExp(escaped, "gi"), " ");
        }
      }

      if (compoundScore > 0) {
        scoreMap.set(group.id, compoundScore);
      }
    }

    // Pass 2: score single-word terms against residualPrompt and direct tool names against full prompt
    for (const group of LIVE_MCP_SKILLS) {
      if (group.id === CORE_SKILL_ID || group.toolNames.length === 0) {
        continue;
      }

      let score = scoreMap.get(group.id) ?? 0;
      const kw = SKILL_KEYWORDS[group.id];
      if (kw) {
        const baseWeight = kw.weight ?? 2;
        for (const term of kw.terms) {
          if (!term.includes(" ") && matchesTerm(residualPrompt, term)) {
            score += baseWeight;
          }
        }
      }

      // Direct tool name mention gets strong signal
      for (const toolName of group.toolNames) {
        if (normalizedPrompt.includes(toolName.toLowerCase())) {
          score += 8;
        }
      }

      if (score > 0) {
        scored.push({ skillId: group.id, score, bytes: group.totalBytes });
      }
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.bytes - b.bytes;
  });

  const domainSkills =
    scored.length > 0
      ? scored.slice(0, maxSkills).map((s) => s.skillId)
      : FALLBACK_DOMAIN_SKILLS.slice(0, maxSkills);

  const selectedSkills = [CORE_SKILL_ID, ...domainSkills];
  const selectedSet = new Set(selectedSkills);

  // Preserve deterministic skill order (core first, then domain skills) for prompt prefix caching
  const rawTools: McpToolRecord[] = [];
  for (const skillId of selectedSkills) {
    for (const tool of LIVE_MCP_TOOLS) {
      if (tool.skill === skillId && selectedSet.has(tool.skill)) {
        rawTools.push(tool);
      }
    }
  }

  let correctedAnnotationsCount = 0;
  const loadedTools: McpToolRecord[] = rawTools.map((tool) => {
    if (
      fixAnnotations &&
      tool.destructiveHint !== tool.recommendedDestructiveHint
    ) {
      correctedAnnotationsCount += 1;
      return {
        ...tool,
        destructiveHint: tool.recommendedDestructiveHint,
      };
    }
    return { ...tool };
  });

  const richTextTools = loadedTools.filter((t) => t.referencesRichTextSkill);
  const injectedGuides: McpRouteResult["injectedGuides"] = [];

  if (injectRichTextGuide && richTextTools.length > 0) {
    injectedGuides.push({
      name: "rich-text-editing",
      bytes: utf8ByteLength(RICH_TEXT_EDITING_SKILL_GUIDE),
      reason: `Loaded tools (${richTextTools.map((t) => t.name).join(", ")}) reference rich-text-editing v4a patch skill missing from live ReadSkillGuide`,
    });
  }

  const toolBytes = loadedTools.reduce((sum, t) => sum + t.bytes, 0);
  const guideBytes = injectedGuides.reduce((sum, g) => sum + g.bytes, 0);
  const loadedBytes = toolBytes + guideBytes;

  const toolTokens = loadedTools.reduce((sum, t) => sum + t.estTokens, 0);
  const guideTokens = Math.round(guideBytes / 4);
  const loadedTokens = toolTokens + guideTokens;

  const baselineBytes = CAPTURE_METADATA.totalBytes;
  const baselineTokens = CAPTURE_METADATA.totalEstTokens;
  const reductionPct = Number(
    (((baselineBytes - loadedBytes) / baselineBytes) * 100).toFixed(1)
  );

  const normalizedFieldMappings = [
    "RetrieveEntities(Document): mirrored body -> content (preserving body for backwards compatibility)",
    "initialize.instructions: stripped dangling GetCodeWidgetGuide tool instruction",
  ];

  return {
    prompt,
    selectedSkills,
    loadedTools,
    loadedBytes,
    loadedTokens,
    baselineBytes,
    baselineTokens,
    reductionPct,
    injectedGuides,
    correctedAnnotationsCount,
    normalizedFieldMappings,
  };
}

export const MCP_ROUTER_PRESETS: {
  id: string;
  label: string;
  prompt: string;
}[] = [
  {
    id: "triage-and-spec",
    label: "Triage + Spec Edit",
    prompt:
      "Triage incoming sync latency bug issues and patch the Sync Engine spec document table.",
  },
  {
    id: "create-automation",
    label: "Create Automation",
    prompt:
      "Create a Linear Automation loop triggered on repository schedules and edit its agent prompt.",
  },
  {
    id: "pr-review-criteria",
    label: "PR Review Criteria",
    prompt:
      "Update Linear Review criteria, adjust risk assessment instructions, and rerun pull request review findings.",
  },
  {
    id: "project-milestone",
    label: "Project Milestone Update",
    prompt:
      "Update the Sync Engine project milestone deadline and draft a weekly project status update.",
  },
  {
    id: "label-cleanup",
    label: "Label Cleanup",
    prompt:
      "List issue labels, merge duplicate labels, and retire unused legacy labels.",
  },
];

export interface McpCatalogAudit {
  totalTools: number;
  totalBytes: number;
  totalTokens: number;
  misclassifiedTools: McpToolRecord[];
  danglingRichTextTools: McpToolRecord[];
  danglingInstructionTools: string[];
  topHeaviest: McpToolRecord[];
}

export function auditMcpCatalog(): McpCatalogAudit {
  const misclassifiedTools = LIVE_MCP_TOOLS.filter(
    (t) => t.misclassifiedDestructive
  );
  const danglingRichTextTools = LIVE_MCP_TOOLS.filter(
    (t) => t.referencesRichTextSkill
  );
  const topHeaviest = [...LIVE_MCP_TOOLS]
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 10);

  return {
    totalTools: CAPTURE_METADATA.totalTools,
    totalBytes: CAPTURE_METADATA.totalBytes,
    totalTokens: CAPTURE_METADATA.totalEstTokens,
    misclassifiedTools,
    danglingRichTextTools,
    danglingInstructionTools: ["GetCodeWidgetGuide"],
    topHeaviest,
  };
}

export function normalizeRetrieveEntitiesPayload<
  T extends Record<string, unknown>,
>(entity: T): T & { content?: unknown } {
  const normalized: T & { content?: unknown } = { ...entity };
  const entityType =
    typeof entity.type === "string" ? entity.type : undefined;
  const isDocument =
    entityType === "Document" ||
    (entityType === undefined && Object.prototype.hasOwnProperty.call(entity, "body"));

  if (
    isDocument &&
    Object.prototype.hasOwnProperty.call(entity, "body") &&
    normalized.content === undefined
  ) {
    normalized.content = entity.body;
  }

  return normalized;
}
