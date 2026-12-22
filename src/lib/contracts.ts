// Shared contracts between core engines (src/lib/*) and React UI views (src/components/*)

export type ActorType = "user" | "user_with_agent";

export interface AttributionMeta {
  userId: string;
  actorType: ActorType;
}

export interface InlineCommentAnchor {
  id: string;
  quote: string;
  body: string;
  author: string;
  createdAt: string;
  resolved: boolean;
  /** True when the anchored quote still resolves cleanly in the current Yjs document */
  attached: boolean;
}

export interface HeadingBlock {
  kind: "heading";
  id: string;
  level: 2 | 3;
  text: string;
  attribution: AttributionMeta;
}

export interface ParagraphBlock {
  kind: "paragraph";
  id: string;
  text: string;
  attribution: AttributionMeta;
}

export interface BulletListBlock {
  kind: "bullet_list";
  id: string;
  items: { id: string; text: string; indent: 0 | 1; attribution: AttributionMeta }[];
}

export interface TableBlock {
  kind: "table";
  id: string;
  colwidths: number[];
  headers: string[];
  rows: { id: string; cells: string[]; attribution: AttributionMeta }[];
}

export interface CodeBlock {
  kind: "code_block";
  id: string;
  language: string;
  code: string;
  attribution: AttributionMeta;
}

export interface CollapsibleBlock {
  kind: "collapsible";
  id: string;
  title: string;
  body: string;
  open: boolean;
  attribution: AttributionMeta;
}

export type DocBlock =
  | HeadingBlock
  | ParagraphBlock
  | BulletListBlock
  | TableBlock
  | CodeBlock
  | CollapsibleBlock;

export interface CrdtDocSnapshot {
  title: string;
  blocks: DocBlock[];
  comments: InlineCommentAnchor[];
  yjsByteLength: number;
  yjsBase64Preview: string;
  preservedHeadingIds: string[];
  tableColwidths: number[] | null;
  agentEditCount: number;
  markdownGql: string;
  markdownMcp: string;
}

export type EditMode =
  | "graphql_rmw"
  | "mcp_patch_unassisted"
  | "crdt_surgical_bridge";

export interface EditSimulationRequest {
  mode: EditMode;
  patchText: string;
  actorUserId?: string;
}

export interface EditDiffCheck {
  label: string;
  preserved: boolean;
  before: string;
  after: string;
}

export interface EditSimulationResult {
  ok: boolean;
  mode: EditMode;
  error?: string;
  before: CrdtDocSnapshot;
  after: CrdtDocSnapshot;
  checks: EditDiffCheck[];
  appliedHunks: number;
  summary: string;
}

// --- MCP Schema X-Ray & Progressive Skill Router ---

export interface McpToolRecord {
  name: string;
  skill: string;
  bytes: number;
  estTokens: number;
  readOnlyHint: boolean;
  destructiveHint: boolean;
  idempotentHint: boolean;
  props: string[];
  referencesRichTextSkill: boolean;
  /** True when the tool is a non-delete creation/utility action misclassified as destructiveHint=true */
  misclassifiedDestructive: boolean;
  recommendedDestructiveHint: boolean;
}

export interface McpSkillGroup {
  id: string;
  description: string;
  toolNames: string[];
  totalBytes: number;
  estTokens: number;
  requiresGuide?: boolean;
  /** Present when initialize.instructions or tool schemas point to a missing tool/guide */
  danglingReference?: string;
}

export interface McpRouteResult {
  prompt: string;
  selectedSkills: string[];
  loadedTools: McpToolRecord[];
  loadedBytes: number;
  loadedTokens: number;
  baselineBytes: number;
  baselineTokens: number;
  reductionPct: number;
  injectedGuides: { name: string; bytes: number; reason: string }[];
  correctedAnnotationsCount: number;
  normalizedFieldMappings: string[];
}

export interface McpContractBug {
  id: string;
  severity: "high" | "medium";
  title: string;
  affectedSurface: string;
  observedLive: string;
  expected: string;
  reproPayload: string;
  liveErrorOrResponse: string;
  fixSummary: string;
}

// --- SDK #1361 Pagination Visualizer ---

export interface PageFixture {
  label: string;
  nodes: string[];
  startCursor: string | null;
  endCursor: string | null;
  hasNextPage: boolean;
  hasPreviousPage?: boolean;
}

export interface PaginationStepState {
  stepIndex: number;
  action: string;
  sentAfter: string | null;
  nodes: string[];
  startCursor: string | null;
  endCursor: string | null;
  hasNextPage: boolean;
  cursorRegressed: boolean;
  note: string;
}

export interface PaginationComparison {
  scenarioName: string;
  description: string;
  buggySteps: PaginationStepState[];
  patchedSteps: PaginationStepState[];
  buggyFinalEndCursor: string | null;
  patchedFinalEndCursor: string | null;
  regressionDetected: boolean;
}

// --- Deterministic Eval Suite ---

export type EvalCategory =
  | "crdt-roundtrip"
  | "v4a-patch"
  | "mcp-router"
  | "sdk-pagination";

export interface EvalCaseResult {
  id: string;
  category: EvalCategory;
  name: string;
  passed: boolean;
  durationMs: number;
  detail: string;
}

export interface EvalSuiteReport {
  total: number;
  passed: number;
  failed: number;
  totalDurationMs: number;
  byCategory: Record<EvalCategory, { total: number; passed: number }>;
  results: EvalCaseResult[];
}
