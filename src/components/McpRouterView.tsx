import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Network,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  CAPTURE_METADATA,
  LIVE_CONTRACT_BUGS,
  LIVE_MCP_SKILLS,
  LIVE_MCP_TOOLS,
} from "../data/liveMcpSnapshot";
import {
  MCP_ROUTER_PRESETS,
  RICH_TEXT_EDITING_SKILL_GUIDE,
  auditMcpCatalog,
  routeMcpPrompt,
} from "../lib/mcpRouter";

export interface McpRouterViewProps {
  externalPresetRequest: { prompt: string; nonce: number } | null;
}

type ToolFilter =
  | "all"
  | "misclassified"
  | "rich-text"
  | "heaviest"
  | "readonly";
type SortMode = "bytes-desc" | "bytes-asc" | "name-asc";

export function McpRouterView({ externalPresetRequest }: McpRouterViewProps) {
  const audit = useMemo(() => auditMcpCatalog(), []);
  const skillById = useMemo(() => {
    const map = new Map(LIVE_MCP_SKILLS.map((s) => [s.id, s]));
    return map;
  }, []);

  const [prompt, setPrompt] = useState(
    MCP_ROUTER_PRESETS[0]?.prompt ??
      "Update a Linear document table and fix formatting without losing column widths",
  );
  const [fixAnnotations, setFixAnnotations] = useState(true);
  const [injectRichTextGuide, setInjectRichTextGuide] = useState(true);
  const [guideOpen, setGuideOpen] = useState(false);

  const [expandedBugs, setExpandedBugs] = useState<Record<string, boolean>>({
    "BUG-MCP-01": true,
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [toolFilter, setToolFilter] = useState<ToolFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("bytes-desc");

  useEffect(() => {
    if (externalPresetRequest) {
      setPrompt(externalPresetRequest.prompt);
    }
  }, [externalPresetRequest]);

  const routeResult = useMemo(
    () =>
      routeMcpPrompt(prompt, {
        maxSkills: 3,
        fixAnnotations,
        injectRichTextGuide,
      }),
    [prompt, fixAnnotations, injectRichTextGuide],
  );

  const maxToolBytes = useMemo(
    () => Math.max(...LIVE_MCP_TOOLS.map((t) => t.bytes), 1),
    [],
  );

  const heaviestCount = useMemo(
    () => LIVE_MCP_TOOLS.filter((t) => t.bytes > 10_000).length,
    [],
  );

  const readOnlyCount = useMemo(
    () => LIVE_MCP_TOOLS.filter((t) => t.readOnlyHint).length,
    [],
  );

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = LIVE_MCP_TOOLS.filter((tool) => {
      if (toolFilter === "misclassified" && !tool.misclassifiedDestructive) {
        return false;
      }
      if (toolFilter === "rich-text" && !tool.referencesRichTextSkill) {
        return false;
      }
      if (toolFilter === "heaviest" && tool.bytes <= 10_000) {
        return false;
      }
      if (toolFilter === "readonly" && !tool.readOnlyHint) {
        return false;
      }
      if (q) {
        return (
          tool.name.toLowerCase().includes(q) ||
          tool.skill.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const sorted = [...list];
    if (sortMode === "bytes-desc") {
      sorted.sort((a, b) => b.bytes - a.bytes);
    } else if (sortMode === "bytes-asc") {
      sorted.sort((a, b) => a.bytes - b.bytes);
    } else {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    }
    return sorted;
  }, [searchQuery, toolFilter, sortMode]);

  const routedBarPct = Math.max(
    1.5,
    Math.min(100, (routeResult.loadedBytes / routeResult.baselineBytes) * 100),
  );

  const toggleBug = (id: string) => {
    setExpandedBugs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <>
      <header className="view-topbar">
        <div className="breadcrumb">
          <Network size={14} style={{ color: "var(--text-muted)" }} />
          <span className="breadcrumb-muted">MCP Surface Audit</span>
          <span className="breadcrumb-sep">›</span>
          <span className="breadcrumb-current">
            Progressive-Disclosure Skill Router
          </span>
          <span className="pill pill-mono">
            {CAPTURE_METADATA.mcpEndpoint}
          </span>
        </div>
        <div className="topbar-controls">
          <span className="pill pill-mono">
            {CAPTURE_METADATA.serverName} v{CAPTURE_METADATA.serverVersion}
          </span>
          <span className="pill pill-emerald">
            -{routeResult.reductionPct.toFixed(1)}% prompt schema cost
          </span>
        </div>
      </header>

      <div className="view-scroll">
        <div className="view-inner">
          {/* KPI Strip */}
          <section className="kpi-grid" aria-label="Live MCP audit metrics">
            <div className="kpi-card">
              <div className="kpi-label">
                <span>Live MCP Catalog</span>
                <span className="pill pill-mono">tools/list</span>
              </div>
              <div className="kpi-value">{audit.totalTools} tools</div>
              <div className="kpi-sub mono">
                {(audit.totalBytes / 1000).toFixed(1)} KB (~
                {(audit.totalTokens / 1000).toFixed(1)}k tokens)
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Destructive Write Bias (#1327)</span>
                <ShieldAlert size={13} style={{ color: "var(--accent-crimson)" }} />
              </div>
              <div className="kpi-value crimson">
                {CAPTURE_METADATA.destructiveAnnotatedCount} /{" "}
                {CAPTURE_METADATA.destructiveAnnotatedCount}
              </div>
              <div className="kpi-sub">
                {CAPTURE_METADATA.nonDestructiveWriteCount} non-destructive
                writes · {audit.misclassifiedTools.length} misclassified
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Dangling Skill Guides</span>
                <AlertTriangle size={13} style={{ color: "var(--accent-amber)" }} />
              </div>
              <div className="kpi-value amber">
                {audit.danglingRichTextTools.length} tools
              </div>
              <div className="kpi-sub">
                Missing <code className="mono">rich-text-editing</code> +{" "}
                <code className="mono">
                  {audit.danglingInstructionTools[0] ?? "GetCodeWidgetGuide"}
                </code>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Routed Context Savings</span>
                <Sparkles size={13} style={{ color: "var(--accent-emerald)" }} />
              </div>
              <div
                className="kpi-value emerald"
                data-testid="mcp-reduction-kpi"
              >
                {routeResult.reductionPct.toFixed(1)}%
              </div>
              <div className="kpi-sub mono">
                {(routeResult.loadedBytes / 1000).toFixed(1)} KB (~
                {(routeResult.loadedTokens / 1000).toFixed(1)}k tok) loaded
              </div>
            </div>
          </section>

          {/* Interactive Progressive-Disclosure Skill Router */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">
                  <Sparkles size={14} style={{ color: "var(--accent-indigo-hover)" }} />
                  <span>Interactive Progressive-Disclosure Skill Router</span>
                </h2>
                <p className="card-subtitle">
                  Routes user intent to 1–3 Linear System Skills on demand, fixes
                  misclassified <code className="mono">destructiveHint</code>{" "}
                  flags, and injects the missing{" "}
                  <code className="mono">rich-text-editing</code> guide.
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={fixAnnotations}
                    onChange={(e) => setFixAnnotations(e.target.checked)}
                    data-testid="toggle-fix-annotations"
                  />
                  <span>Fix destructiveHint annotations</span>
                </label>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={injectRichTextGuide}
                    onChange={(e) => setInjectRichTextGuide(e.target.checked)}
                    data-testid="toggle-inject-guide"
                  />
                  <span>Inject rich-text-editing guide</span>
                </label>
              </div>
            </div>

            <div
              className="card-body"
              style={{ display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <input
                  type="text"
                  className="input-field"
                  style={{ fontSize: "13px", padding: "9px 11px" }}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe an agent task (e.g., edit a Linear doc table, create an issue label, filter active sprint issues)..."
                  data-testid="mcp-prompt-input"
                />
                <div className="preset-grid">
                  {MCP_ROUTER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={`preset-chip ${
                        prompt === preset.prompt ? "is-active" : ""
                      }`}
                      onClick={() => setPrompt(preset.prompt)}
                      data-testid={`mcp-preset-${preset.id}`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Before / After Comparison Bars */}
              <div className="bar-compare-stack">
                <div className="bar-row">
                  <div className="bar-row-meta">
                    <span style={{ color: "var(--text-secondary)" }}>
                      Upstream Flat Catalog ({CAPTURE_METADATA.totalTools} tools
                      dumped upfront)
                    </span>
                    <span className="mono" style={{ color: "var(--accent-crimson)" }}>
                      {(routeResult.baselineBytes / 1000).toFixed(1)} KB (~
                      {(routeResult.baselineTokens / 1000).toFixed(1)}k tok)
                    </span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill baseline" style={{ width: "100%" }} />
                  </div>
                </div>

                <div className="bar-row">
                  <div className="bar-row-meta">
                    <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                      Progressive Skill Router ({routeResult.loadedTools.length}{" "}
                      tools across {routeResult.selectedSkills.length} skill
                      {routeResult.selectedSkills.length === 1 ? "" : "s"})
                    </span>
                    <span
                      style={{ display: "flex", alignItems: "center", gap: 8 }}
                    >
                      <span
                        className="mono"
                        style={{ color: "var(--accent-emerald)" }}
                      >
                        {(routeResult.loadedBytes / 1000).toFixed(1)} KB (~
                        {(routeResult.loadedTokens / 1000).toFixed(1)}k tok)
                      </span>
                      <span className="pill pill-emerald pill-mono">
                        -{routeResult.reductionPct.toFixed(1)}% saved
                      </span>
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill routed"
                      style={{ width: `${routedBarPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Matched Skill Chips & Normalization Summary */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                    Mounted skills:
                  </span>
                  {routeResult.selectedSkills.map((skillId) => {
                    const meta = skillById.get(skillId);
                    return (
                      <span
                        key={skillId}
                        className="pill pill-indigo pill-mono"
                        title={meta?.description}
                        data-testid={`routed-skill-${skillId}`}
                      >
                        {skillId}
                      </span>
                    );
                  })}
                  {routeResult.correctedAnnotationsCount > 0 && (
                    <span className="pill pill-emerald">
                      <ShieldCheck size={11} />
                      <span>
                        {routeResult.correctedAnnotationsCount} destructiveHint
                        fixed
                      </span>
                    </span>
                  )}
                  {routeResult.injectedGuides.map((g) => (
                    <span key={g.name} className="pill pill-agent pill-mono">
                      + guide:{g.name} ({(g.bytes / 1000).toFixed(1)} KB)
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  className="btn btn-xs"
                  onClick={() => setGuideOpen((o) => !o)}
                  data-testid="toggle-rich-text-guide"
                >
                  <BookOpen size={12} />
                  <span>
                    {guideOpen ? "Hide" : "Inspect"} Synthesized{" "}
                    <code className="mono">rich-text-editing</code> Guide
                  </span>
                </button>
              </div>

              {routeResult.normalizedFieldMappings.length > 0 && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    flexWrap: "wrap",
                    fontSize: "11.5px",
                    color: "var(--text-secondary)",
                  }}
                >
                  <Wrench size={12} style={{ color: "var(--accent-agent)" }} />
                  <span>Schema shims active:</span>
                  {routeResult.normalizedFieldMappings.map((mapping) => (
                    <span key={mapping} className="pill pill-mono">
                      {mapping}
                    </span>
                  ))}
                </div>
              )}

              {guideOpen && (
                <div
                  style={{
                    border: "1px solid var(--accent-indigo-border)",
                    borderRadius: "var(--radius-md)",
                    background: "var(--bg-canvas)",
                    padding: 12,
                  }}
                  data-testid="rich-text-guide-drawer"
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 8,
                    }}
                  >
                    <span className="pill pill-indigo pill-mono">
                      Synthesized Skill Guide · rich-text-editing
                    </span>
                    <span className="mono" style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                      {RICH_TEXT_EDITING_SKILL_GUIDE.length.toLocaleString()} chars
                    </span>
                  </div>
                  <pre
                    className="inspector-code-box"
                    style={{ maxHeight: 260, border: "none", padding: 0 }}
                  >
                    {RICH_TEXT_EDITING_SKILL_GUIDE}
                  </pre>
                </div>
              )}

              {/* Loaded Tools Mini-List */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
                  gap: 8,
                }}
                data-testid="routed-tools-list"
              >
                {routeResult.loadedTools.map((tool) => {
                  const effectiveDestructive = fixAnnotations
                    ? tool.recommendedDestructiveHint
                    : tool.destructiveHint;
                  const wasCorrected =
                    fixAnnotations && tool.misclassifiedDestructive;
                  return (
                    <div
                      key={tool.name}
                      style={{
                        padding: "8px 10px",
                        borderRadius: "var(--radius-sm)",
                        border: "1px solid var(--border-hairline)",
                        background: "var(--bg-elevated)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 5,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 6,
                        }}
                      >
                        <span
                          className="mono"
                          style={{
                            fontSize: "11.5px",
                            fontWeight: 500,
                            color: "var(--text-primary)",
                          }}
                        >
                          {tool.name}
                        </span>
                        <span
                          className="mono"
                          style={{ fontSize: "10.5px", color: "var(--text-muted)" }}
                        >
                          {(tool.bytes / 1000).toFixed(1)} KB
                        </span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
                        <span className="pill pill-mono">{tool.skill}</span>
                        {tool.readOnlyHint ? (
                          <span className="pill">readOnly</span>
                        ) : effectiveDestructive ? (
                          <span className="pill pill-crimson">destructive</span>
                        ) : (
                          <span className="pill pill-emerald">
                            {wasCorrected ? "safe write (fixed)" : "safe write"}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Live Contract Bug Inspector */}
          <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <h2 className="card-title">
                <ShieldAlert size={14} style={{ color: "var(--accent-crimson)" }} />
                <span>Live Contract Bug Inspector ({LIVE_CONTRACT_BUGS.length} Verified)</span>
              </h2>
              <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                Captured verbatim from mcp.linear.app &amp; api.linear.app/graphql
              </span>
            </div>

            <div className="bug-grid">
              {LIVE_CONTRACT_BUGS.map((bug) => {
                const isOpen = Boolean(expandedBugs[bug.id]);
                return (
                  <div
                    key={bug.id}
                    className="bug-card"
                    data-testid={`bug-card-${bug.id}`}
                  >
                    <button
                      type="button"
                      className="bug-card-header"
                      onClick={() => toggleBug(bug.id)}
                      aria-expanded={isOpen}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          minWidth: 0,
                        }}
                      >
                        {isOpen ? (
                          <ChevronDown size={14} style={{ color: "var(--text-muted)" }} />
                        ) : (
                          <ChevronRight size={14} style={{ color: "var(--text-muted)" }} />
                        )}
                        <span
                          className={`pill pill-mono ${
                            bug.severity === "high" ? "pill-crimson" : "pill-amber"
                          }`}
                        >
                          {bug.id}
                        </span>
                        <span
                          style={{
                            fontWeight: 500,
                            color: "var(--text-primary)",
                            fontSize: "13px",
                          }}
                        >
                          {bug.title}
                        </span>
                      </div>
                      <span
                        className="mono"
                        style={{
                          fontSize: "11px",
                          color: "var(--text-muted)",
                          flexShrink: 0,
                        }}
                      >
                        {bug.affectedSurface}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="bug-card-details">
                        <div className="bug-detail-grid">
                          <div>
                            <div
                              style={{
                                fontSize: "11px",
                                color: "var(--text-muted)",
                                marginBottom: 4,
                              }}
                            >
                              Observed Live
                            </div>
                            <div
                              style={{
                                fontSize: "12px",
                                color: "var(--text-secondary)",
                                lineHeight: 1.5,
                              }}
                            >
                              {bug.observedLive}
                            </div>
                          </div>
                          <div>
                            <div
                              style={{
                                fontSize: "11px",
                                color: "var(--text-muted)",
                                marginBottom: 4,
                              }}
                            >
                              Expected Contract
                            </div>
                            <div
                              style={{
                                fontSize: "12px",
                                color: "var(--text-secondary)",
                                lineHeight: 1.5,
                              }}
                            >
                              {bug.expected}
                            </div>
                          </div>
                        </div>

                        <div className="bug-detail-grid">
                          <div>
                            <div
                              style={{
                                fontSize: "11px",
                                color: "var(--text-muted)",
                                marginBottom: 4,
                              }}
                            >
                              Verbatim JSON-RPC / Repro Payload
                            </div>
                            <pre className="inspector-code-box">{bug.reproPayload}</pre>
                          </div>
                          <div>
                            <div
                              style={{
                                fontSize: "11px",
                                color: "var(--accent-crimson)",
                                marginBottom: 4,
                              }}
                            >
                              Live Server Response
                            </div>
                            <pre
                              className="inspector-code-box"
                              style={{
                                borderColor: "var(--accent-crimson-border)",
                                color: "#f6b1b4",
                              }}
                            >
                              {bug.liveErrorOrResponse}
                            </pre>
                          </div>
                        </div>

                        <div
                          style={{
                            padding: "8px 10px",
                            borderRadius: "var(--radius-sm)",
                            border: "1px solid var(--accent-emerald-border)",
                            background: "var(--accent-emerald-soft)",
                            color: "#ace6c8",
                            fontSize: "12px",
                          }}
                        >
                          <strong>Fix Summary:</strong> {bug.fixSummary}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Full 138-Tool Schema Audit Table */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">
                  <span>Full {audit.totalTools}-Tool Schema Audit</span>
                </h2>
                <p className="card-subtitle">
                  Inspect exact byte footprints, token overhead, destructive
                  annotation drift, and dangling skill guide references.
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div style={{ position: "relative" }}>
                  <Search
                    size={13}
                    style={{
                      position: "absolute",
                      left: 9,
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "var(--text-muted)",
                    }}
                  />
                  <input
                    type="text"
                    className="input-field"
                    style={{ paddingLeft: 28, width: 220 }}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter tool or skill..."
                    data-testid="tool-audit-search"
                  />
                </div>
                <div className="segmented">
                  <button
                    type="button"
                    className={`segmented-btn ${
                      sortMode === "bytes-desc" ? "is-active" : ""
                    }`}
                    onClick={() => setSortMode("bytes-desc")}
                  >
                    Size ↓
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${
                      sortMode === "bytes-asc" ? "is-active" : ""
                    }`}
                    onClick={() => setSortMode("bytes-asc")}
                  >
                    Size ↑
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${
                      sortMode === "name-asc" ? "is-active" : ""
                    }`}
                    onClick={() => setSortMode("name-asc")}
                  >
                    Name A–Z
                  </button>
                </div>
              </div>
            </div>

            <div
              className="card-body"
              style={{
                paddingBottom: 10,
                borderBottom: "1px solid var(--border-hairline)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <div className="preset-grid">
                <button
                  type="button"
                  className={`preset-chip ${toolFilter === "all" ? "is-active" : ""}`}
                  onClick={() => setToolFilter("all")}
                  data-testid="audit-filter-all"
                >
                  All ({audit.totalTools})
                </button>
                <button
                  type="button"
                  className={`preset-chip ${
                    toolFilter === "misclassified" ? "is-active" : ""
                  }`}
                  onClick={() => setToolFilter("misclassified")}
                  data-testid="audit-filter-misclassified"
                >
                  Misclassified Destructive ({audit.misclassifiedTools.length})
                </button>
                <button
                  type="button"
                  className={`preset-chip ${
                    toolFilter === "rich-text" ? "is-active" : ""
                  }`}
                  onClick={() => setToolFilter("rich-text")}
                  data-testid="audit-filter-rich-text"
                >
                  Dangling rich-text-editing ({audit.danglingRichTextTools.length})
                </button>
                <button
                  type="button"
                  className={`preset-chip ${
                    toolFilter === "heaviest" ? "is-active" : ""
                  }`}
                  onClick={() => setToolFilter("heaviest")}
                  data-testid="audit-filter-heaviest"
                >
                  Heaviest &gt;10KB ({heaviestCount})
                </button>
                <button
                  type="button"
                  className={`preset-chip ${
                    toolFilter === "readonly" ? "is-active" : ""
                  }`}
                  onClick={() => setToolFilter("readonly")}
                  data-testid="audit-filter-readonly"
                >
                  Read-Only ({readOnlyCount})
                </button>
              </div>
              <span className="mono" style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                Showing {filteredTools.length} of {audit.totalTools}
              </span>
            </div>

            <div
              className="data-table-wrap"
              style={{ maxHeight: 460, overflowY: "auto" }}
            >
              <table className="data-table" data-testid="tool-audit-table">
                <thead>
                  <tr>
                    <th>Tool Name</th>
                    <th>Skill Group</th>
                    <th>Bytes</th>
                    <th>Est. Tokens</th>
                    <th>Footprint</th>
                    <th>Current Hint</th>
                    <th>Recommended</th>
                    <th>Flags</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTools.map((tool) => {
                    const pct = Math.max(
                      3,
                      Math.round((tool.bytes / maxToolBytes) * 100),
                    );
                    return (
                      <tr key={tool.name}>
                        <td className="mono" style={{ fontWeight: 500 }}>
                          {tool.name}
                        </td>
                        <td>
                          <span className="pill pill-mono">{tool.skill}</span>
                        </td>
                        <td className="mono">
                          {tool.bytes.toLocaleString()} B
                        </td>
                        <td className="mono" style={{ color: "var(--text-secondary)" }}>
                          {tool.estTokens.toLocaleString()}
                        </td>
                        <td>
                          <div className="mini-bar-track">
                            <div
                              className="bar-fill size-mini"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td>
                          {tool.readOnlyHint ? (
                            <span className="pill">readOnly</span>
                          ) : tool.destructiveHint ? (
                            <span className="pill pill-crimson">destructive</span>
                          ) : (
                            <span className="pill pill-emerald">safe write</span>
                          )}
                        </td>
                        <td>
                          {tool.readOnlyHint ? (
                            <span className="pill">readOnly</span>
                          ) : tool.recommendedDestructiveHint ? (
                            <span className="pill pill-crimson">destructive</span>
                          ) : (
                            <span className="pill pill-emerald">safe write</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                            {tool.misclassifiedDestructive && (
                              <span className="pill pill-amber">misclassified</span>
                            )}
                            {tool.referencesRichTextSkill && (
                              <span className="pill pill-crimson">
                                dangling guide
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
