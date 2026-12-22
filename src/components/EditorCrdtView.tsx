import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  ChevronRight,
  Code2,
  Copy,
  FileText,
  Layers,
  MessageSquare,
  PanelRight,
  PictureInPicture2,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Table2,
  User,
  XCircle,
} from "lucide-react";
import type {
  AttributionMeta,
  CrdtDocSnapshot,
  DocBlock,
  EditMode,
  EditSimulationResult,
  InlineCommentAnchor,
  TableBlock,
} from "../lib/contracts";
import { EDIT_PRESETS, LinearCrdtStore } from "../lib/crdtEngine";

export interface EditorCrdtViewProps {
  drawerMode: "docked" | "floating";
  onChangeDrawerMode: (mode: "docked" | "floating") => void;
  externalPresetRequest: { presetId: string; nonce: number } | null;
}

type InspectorTab = "yjs" | "mcp_md" | "gql_md";

const MODE_OPTIONS: { id: EditMode; label: string; hint: string }[] = [
  {
    id: "crdt_surgical_bridge",
    label: "CRDT Bridge (Fix)",
    hint: "Surgical Yjs transaction preserving colwidths, UUIDs & comments",
  },
  {
    id: "graphql_rmw",
    label: "GraphQL RMW (#1206)",
    hint: "Asymmetric read-modify-write that strips table colwidths",
  },
  {
    id: "mcp_patch_unassisted",
    label: "MCP Patch (No Guide)",
    hint: "Raw v4a patch sent without rich-text-editing skill guide",
  },
];

function AttributionBadge({
  attribution,
  show,
}: {
  attribution: AttributionMeta;
  show: boolean;
}) {
  if (!show) return null;
  const isAgent = attribution.actorType === "user_with_agent";
  return (
    <span
      className={`pill ${isAgent ? "pill-agent" : ""}`}
      style={{ fontSize: "10.5px", padding: "1px 6px" }}
    >
      {isAgent ? <Bot size={10} /> : <User size={10} />}
      <span>{isAgent ? "User + Agent" : "User"}</span>
    </span>
  );
}

function renderParagraphWithComments(
  text: string,
  comments: InlineCommentAnchor[],
  activeCommentId: string | null,
  onSelectComment: (commentId: string) => void,
): ReactNode {
  const attached = comments.filter(
    (c) => c.attached && c.quote.trim().length > 0,
  );
  if (attached.length === 0) return text;

  const matches: { start: number; end: number; comment: InlineCommentAnchor }[] =
    [];
  for (const comment of attached) {
    const idx = text.indexOf(comment.quote);
    if (idx !== -1) {
      matches.push({ start: idx, end: idx + comment.quote.length, comment });
    }
  }
  if (matches.length === 0) return text;

  matches.sort((a, b) => a.start - b.start);

  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const match of matches) {
    if (match.start < cursor) continue;
    if (match.start > cursor) {
      nodes.push(text.slice(cursor, match.start));
    }
    const { comment } = match;
    const isActive = activeCommentId === comment.id;
    nodes.push(
      <mark
        key={`${comment.id}-${match.start}`}
        className={`comment-anchor-mark ${isActive ? "is-active" : ""} ${
          comment.resolved ? "is-resolved" : ""
        }`}
        onClick={() => onSelectComment(comment.id)}
        title={`Inline comment by ${comment.author}: ${comment.body}`}
      >
        {text.slice(match.start, match.end)}
      </mark>,
    );
    cursor = match.end;
  }
  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }
  return nodes;
}

export function EditorCrdtView({
  drawerMode,
  onChangeDrawerMode,
  externalPresetRequest,
}: EditorCrdtViewProps) {
  const storeRef = useRef<LinearCrdtStore>(LinearCrdtStore.createSeeded());
  const [snapshot, setSnapshot] = useState<CrdtDocSnapshot>(() =>
    storeRef.current.getSnapshot(),
  );
  const [highlightChanges, setHighlightChanges] = useState(true);
  const [showAttribution, setShowAttribution] = useState(true);

  const initialPreset = EDIT_PRESETS[0];
  const [selectedPresetId, setSelectedPresetId] = useState(
    initialPreset?.id ?? "",
  );
  const [editMode, setEditMode] = useState<EditMode>(
    initialPreset?.modeDefault ?? "crdt_surgical_bridge",
  );
  const [patchText, setPatchText] = useState(initialPreset?.patchText ?? "");
  const [lastResult, setLastResult] = useState<EditSimulationResult | null>(
    null,
  );
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("yjs");

  const [activeCommentId, setActiveCommentId] = useState<string | null>(null);
  const [newCommentOpen, setNewCommentOpen] = useState(false);
  const [newCommentQuote, setNewCommentQuote] = useState("");
  const [newCommentBody, setNewCommentBody] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [draggingCol, setDraggingCol] = useState<number | null>(null);

  // Clean up any active drag listeners on unmount
  const dragCleanupRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
    };
  }, []);

  // Respond to Command Palette preset jumps
  useEffect(() => {
    if (!externalPresetRequest) return;
    const preset = EDIT_PRESETS.find(
      (p) => p.id === externalPresetRequest.presetId,
    );
    if (preset) {
      setSelectedPresetId(preset.id);
      setEditMode(preset.modeDefault);
      setPatchText(preset.patchText);
      setLastResult(null);
    }
  }, [externalPresetRequest]);

  const attachedCommentsCount = useMemo(
    () => snapshot.comments.filter((c) => c.attached).length,
    [snapshot.comments],
  );

  const defaultParagraphSnippet = useMemo(() => {
    const para = snapshot.blocks.find((b) => b.kind === "paragraph");
    if (!para || para.kind !== "paragraph") return "";
    const words = para.text.split(/\s+/).slice(0, 5).join(" ");
    return words;
  }, [snapshot.blocks]);

  const handleSelectPreset = (presetId: string) => {
    const preset = EDIT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setEditMode(preset.modeDefault);
    setPatchText(preset.patchText);
  };

  const handleResetDoc = () => {
    storeRef.current = LinearCrdtStore.createSeeded();
    setSnapshot(storeRef.current.getSnapshot());
    setLastResult(null);
    setActiveCommentId(null);
  };

  const handleApplyEdit = () => {
    const result = storeRef.current.simulateEdit({
      mode: editMode,
      patchText,
      actorUserId: "usr_robin_agent",
    });
    setLastResult(result);
    setSnapshot(storeRef.current.getSnapshot());
  };

  const handleToggleCollapsible = (blockId: string) => {
    storeRef.current.toggleCollapsible(blockId);
    setSnapshot(storeRef.current.getSnapshot());
  };

  const handleToggleCommentResolved = (commentId: string) => {
    storeRef.current.toggleCommentResolved(commentId);
    setSnapshot(storeRef.current.getSnapshot());
  };

  const handleCreateComment = () => {
    const quote = newCommentQuote.trim();
    const body = newCommentBody.trim();
    if (!quote || !body) return;
    storeRef.current.addInlineComment(quote, body);
    setSnapshot(storeRef.current.getSnapshot());
    setNewCommentQuote("");
    setNewCommentBody("");
    setNewCommentOpen(false);
  };

  const handleCopyId = (value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedId(value);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === value ? null : curr));
    }, 1200);
  };

  const handleStartColResize = (
    event: ReactPointerEvent<HTMLDivElement>,
    table: TableBlock,
    colIndex: number,
  ) => {
    event.preventDefault();
    dragCleanupRef.current?.();

    const startX = event.clientX;
    const baseWidths =
      table.colwidths.length === table.headers.length
        ? [...table.colwidths]
        : table.headers.map(() => 210);

    setDraggingCol(colIndex);

    const onPointerMove = (moveEvent: PointerEvent) => {
      const delta = Math.round(moveEvent.clientX - startX);
      const next = [...baseWidths];
      next[colIndex] = Math.max(96, Math.min(460, baseWidths[colIndex] + delta));
      storeRef.current.setTableColwidths(next);
      setSnapshot(storeRef.current.getSnapshot());
    };

    const onPointerUp = () => {
      setDraggingCol(null);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      dragCleanupRef.current = null;
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    dragCleanupRef.current = onPointerUp;
  };

  const renderBlock = (block: DocBlock) => {
    switch (block.kind) {
      case "heading": {
        const isAgent =
          highlightChanges && block.attribution.actorType === "user_with_agent";
        return (
          <div
            key={block.id}
            className={`doc-block ${isAgent ? "is-agent-highlighted" : ""}`}
            data-testid={`doc-block-${block.id}`}
          >
            <div className="doc-heading-row">
              {block.level === 2 ? (
                <h2 className="doc-h2">{block.text}</h2>
              ) : (
                <h3 className="doc-h3">{block.text}</h3>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <AttributionBadge
                  attribution={block.attribution}
                  show={showAttribution}
                />
                <button
                  type="button"
                  className="uuid-chip"
                  onClick={() => handleCopyId(block.id)}
                  title="Copy persistent Yjs heading UUID"
                >
                  {copiedId === block.id ? (
                    <Check size={10} style={{ color: "var(--accent-emerald)" }} />
                  ) : (
                    <Copy size={10} />
                  )}
                  <span>#{block.id}</span>
                </button>
              </div>
            </div>
          </div>
        );
      }

      case "paragraph": {
        const isAgent =
          highlightChanges && block.attribution.actorType === "user_with_agent";
        return (
          <div
            key={block.id}
            className={`doc-block ${isAgent ? "is-agent-highlighted" : ""}`}
            data-testid={`doc-block-${block.id}`}
          >
            {showAttribution && (
              <div className="doc-block-meta-row">
                <span
                  className="mono"
                  style={{ fontSize: "10px", color: "var(--text-muted)" }}
                >
                  {block.id}
                </span>
                <AttributionBadge
                  attribution={block.attribution}
                  show={showAttribution}
                />
              </div>
            )}
            <p className="doc-paragraph">
              {renderParagraphWithComments(
                block.text,
                snapshot.comments,
                activeCommentId,
                setActiveCommentId,
              )}
            </p>
          </div>
        );
      }

      case "bullet_list": {
        return (
          <div key={block.id} className="doc-block" style={{ paddingLeft: 6 }}>
            <ul className="doc-bullet-list">
              {block.items.map((item) => {
                const isAgent =
                  highlightChanges &&
                  item.attribution.actorType === "user_with_agent";
                return (
                  <li
                    key={item.id}
                    className={`doc-bullet-item ${
                      item.indent === 1 ? "is-indent-1" : ""
                    } ${isAgent ? "is-agent-highlighted" : ""}`}
                  >
                    <span className="doc-bullet-content">
                      <span className="doc-bullet-dot">
                        {item.indent === 1 ? "◦" : "•"}
                      </span>
                      <span>{item.text}</span>
                    </span>
                    <AttributionBadge
                      attribution={item.attribution}
                      show={showAttribution}
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        );
      }

      case "table": {
        const hasColwidths =
          snapshot.tableColwidths !== null && block.colwidths.length > 0;
        const displayWidths = hasColwidths ? block.colwidths : null;

        return (
          <div
            key={block.id}
            className="doc-block"
            data-testid={`doc-table-${block.id}`}
          >
            <div className="doc-table-wrapper">
              <div className="table-colwidth-bar">
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Table2 size={13} style={{ color: "var(--text-muted)" }} />
                  {displayWidths ? (
                    <span
                      className="pill pill-mono pill-emerald"
                      data-testid="table-colwidths-readout"
                    >
                      colwidths: {displayWidths.map((w) => `${w}px`).join(" | ")}
                    </span>
                  ) : (
                    <span
                      className="pill pill-mono pill-crimson"
                      data-testid="table-colwidths-readout"
                    >
                      colwidths: WIPED (null — auto layout)
                    </span>
                  )}
                </div>
                <span
                  style={{ fontSize: "11px", color: "var(--text-muted)" }}
                >
                  Drag column dividers to resize Yjs cell attrs
                </span>
              </div>

              <div className="table-scroll-container">
                <table
                  className={`linear-doc-table ${
                    displayWidths ? "" : "is-auto-layout"
                  }`}
                >
                  {displayWidths && (
                    <colgroup>
                      {displayWidths.map((w, idx) => (
                        <col key={idx} style={{ width: `${w}px` }} />
                      ))}
                    </colgroup>
                  )}
                  <thead>
                    <tr>
                      {block.headers.map((header, colIdx) => (
                        <th key={colIdx}>
                          <span>{header}</span>
                          <div
                            className={`col-resize-handle ${
                              draggingCol === colIdx ? "is-dragging" : ""
                            }`}
                            onPointerDown={(e) =>
                              handleStartColResize(e, block, colIdx)
                            }
                            data-testid={`col-resize-handle-${colIdx}`}
                            title={`Drag to resize "${header}" column`}
                          />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row) => {
                      const isAgent =
                        highlightChanges &&
                        row.attribution.actorType === "user_with_agent";
                      return (
                        <tr
                          key={row.id}
                          className={isAgent ? "is-agent-highlighted" : ""}
                          data-testid={`table-row-${row.id}`}
                        >
                          {row.cells.map((cell, cellIdx) => (
                            <td key={cellIdx}>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "flex-start",
                                  justifyContent: "space-between",
                                  gap: 6,
                                }}
                              >
                                <span>{cell}</span>
                                {cellIdx === row.cells.length - 1 && (
                                  <AttributionBadge
                                    attribution={row.attribution}
                                    show={showAttribution}
                                  />
                                )}
                              </div>
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      }

      case "code_block": {
        const isAgent =
          highlightChanges && block.attribution.actorType === "user_with_agent";
        return (
          <div
            key={block.id}
            className={`doc-block ${isAgent ? "is-agent-highlighted" : ""}`}
          >
            <div className="doc-code-frame">
              <div className="doc-code-header">
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Code2 size={12} style={{ color: "var(--text-muted)" }} />
                  <span className="pill pill-mono">{block.language}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <AttributionBadge
                    attribution={block.attribution}
                    show={showAttribution}
                  />
                  <button
                    type="button"
                    className="uuid-chip"
                    onClick={() => handleCopyId(block.id)}
                  >
                    {copiedId === block.id ? (
                      <Check
                        size={10}
                        style={{ color: "var(--accent-emerald)" }}
                      />
                    ) : (
                      <Copy size={10} />
                    )}
                    <span>#{block.id}</span>
                  </button>
                </div>
              </div>
              <pre className="doc-code-pre">
                <code>{block.code}</code>
              </pre>
            </div>
          </div>
        );
      }

      case "collapsible": {
        const isAgent =
          highlightChanges && block.attribution.actorType === "user_with_agent";
        return (
          <div
            key={block.id}
            className={`doc-block ${isAgent ? "is-agent-highlighted" : ""}`}
          >
            <div className="doc-collapsible">
              <button
                type="button"
                className="doc-collapsible-header"
                onClick={() => handleToggleCollapsible(block.id)}
                data-testid={`collapsible-toggle-${block.id}`}
                aria-expanded={block.open}
              >
                <span className="doc-collapsible-left">
                  <ChevronRight
                    size={14}
                    className={`doc-collapsible-chevron ${
                      block.open ? "is-open" : ""
                    }`}
                  />
                  <span>{block.title}</span>
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <AttributionBadge
                    attribution={block.attribution}
                    show={showAttribution}
                  />
                  <span className="uuid-chip">#{block.id}</span>
                </span>
              </button>
              {block.open && (
                <div className="doc-collapsible-body">{block.body}</div>
              )}
            </div>
          </div>
        );
      }
    }
  };

  const allChecksPreserved =
    lastResult !== null &&
    lastResult.ok &&
    lastResult.checks.every((c) => c.preserved);

  const selectedPreset = EDIT_PRESETS.find((p) => p.id === selectedPresetId);

  return (
    <>
      <header className="view-topbar">
        <div className="breadcrumb">
          <FileText size={14} style={{ color: "var(--text-muted)" }} />
          <span className="breadcrumb-muted">My documents</span>
          <span className="breadcrumb-sep">›</span>
          <span className="breadcrumb-current">{snapshot.title}</span>
          <span className="pill pill-mono" style={{ marginLeft: 4 }}>
            {snapshot.yjsByteLength.toLocaleString()} B Y.Doc
          </span>
        </div>

        <div className="topbar-controls">
          <button
            type="button"
            className={`btn btn-toggle ${highlightChanges ? "is-on" : ""}`}
            onClick={() => setHighlightChanges((v) => !v)}
            data-testid="toggle-highlight-changes"
          >
            <span
              className="status-dot agent"
              style={{ opacity: highlightChanges ? 1 : 0.35 }}
            />
            <span>Highlight changes</span>
          </button>

          <button
            type="button"
            className={`btn btn-toggle-indigo ${showAttribution ? "is-on" : ""}`}
            onClick={() => setShowAttribution((v) => !v)}
            data-testid="toggle-author-attribution"
          >
            <Bot size={13} />
            <span>Show author attribution</span>
          </button>

          <div
            className="segmented"
            role="group"
            aria-label="Agent drawer layout mode"
          >
            <button
              type="button"
              className={`segmented-btn ${
                drawerMode === "docked" ? "is-active" : ""
              }`}
              onClick={() => onChangeDrawerMode("docked")}
              data-testid="drawer-mode-docked"
            >
              <PanelRight size={12} />
              <span>Docked</span>
            </button>
            <button
              type="button"
              className={`segmented-btn ${
                drawerMode === "floating" ? "is-active-amber" : ""
              }`}
              onClick={() => onChangeDrawerMode("floating")}
              data-testid="drawer-mode-floating"
              title="Reproduces the real Robin Lab floating agent overlay clipping inline comments"
            >
              <PictureInPicture2 size={12} />
              <span>Floating</span>
            </button>
          </div>

          <button
            type="button"
            className="btn"
            onClick={handleResetDoc}
            data-testid="reset-ydoc-btn"
          >
            <RotateCcw size={12} />
            <span>Reset Y.Doc</span>
          </button>
        </div>
      </header>

      <div
        className="editor-workspace"
        data-drawer-mode={drawerMode}
        data-testid="editor-workspace"
      >
        {/* Document Canvas + Inline Comments Margin */}
        <div className="editor-scroll-pane">
          <div className="doc-and-comments-layout">
            <article className="doc-canvas" aria-label="Linear CRDT Document">
              <div className="doc-header-block">
                <h1 className="doc-title">{snapshot.title}</h1>
                <div className="doc-meta-strip">
                  <span className="pill pill-mono">
                    {snapshot.preservedHeadingIds.length} persistent heading UUIDs
                  </span>
                  <span
                    className={`pill pill-mono ${
                      snapshot.agentEditCount > 0 ? "pill-agent" : ""
                    }`}
                  >
                    {snapshot.agentEditCount} agent CRDT marks
                  </span>
                  <span
                    className={`pill pill-mono ${
                      attachedCommentsCount === snapshot.comments.length
                        ? "pill-emerald"
                        : "pill-crimson"
                    }`}
                  >
                    {attachedCommentsCount}/{snapshot.comments.length} comments
                    attached
                  </span>
                </div>
              </div>

              {snapshot.blocks.map((block) => renderBlock(block))}
            </article>

            {/* Right-Margin Inline Comments Rail */}
            <aside
              className="comments-rail"
              aria-label="Inline comments"
              data-testid="inline-comments-rail"
            >
              <div className="comments-rail-header">
                <span className="comments-rail-title">
                  <MessageSquare size={13} />
                  <span>Inline Comments</span>
                  <span className="pill pill-mono">
                    {attachedCommentsCount}/{snapshot.comments.length}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn btn-xs"
                  onClick={() => {
                    setNewCommentOpen((open) => {
                      const next = !open;
                      if (next && !newCommentQuote && defaultParagraphSnippet) {
                        setNewCommentQuote(defaultParagraphSnippet);
                      }
                      return next;
                    });
                  }}
                  data-testid="add-comment-toggle-btn"
                >
                  <Plus size={11} />
                  <span>Add</span>
                </button>
              </div>

              {newCommentOpen && (
                <div className="comment-form" data-testid="add-comment-form">
                  <label style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                    Anchored quote in document
                  </label>
                  <input
                    type="text"
                    className="input-field mono"
                    value={newCommentQuote}
                    onChange={(e) => setNewCommentQuote(e.target.value)}
                    placeholder="Exact phrase from a paragraph..."
                    data-testid="new-comment-quote-input"
                  />
                  <textarea
                    className="input-field"
                    rows={2}
                    value={newCommentBody}
                    onChange={(e) => setNewCommentBody(e.target.value)}
                    placeholder="Leave a review comment..."
                    data-testid="new-comment-body-input"
                  />
                  <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      className="btn btn-xs"
                      onClick={() => setNewCommentOpen(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-xs btn-primary"
                      onClick={handleCreateComment}
                      data-testid="submit-comment-btn"
                    >
                      Anchor Comment
                    </button>
                  </div>
                </div>
              )}

              {snapshot.comments.map((comment) => (
                <div
                  key={comment.id}
                  className={`comment-card ${
                    activeCommentId === comment.id ? "is-active" : ""
                  } ${!comment.attached ? "is-detached" : ""} ${
                    comment.resolved ? "is-resolved" : ""
                  }`}
                  onClick={() => setActiveCommentId(comment.id)}
                  data-testid={`comment-card-${comment.id}`}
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
                      className={`pill ${
                        comment.attached ? "pill-emerald" : "pill-crimson"
                      }`}
                    >
                      <span
                        className={`status-dot ${
                          comment.attached ? "emerald" : "crimson"
                        }`}
                      />
                      <span>{comment.attached ? "Attached" : "Detached"}</span>
                    </span>
                    <button
                      type="button"
                      className="btn btn-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleCommentResolved(comment.id);
                      }}
                      data-testid={`comment-resolve-${comment.id}`}
                    >
                      {comment.resolved ? "Reopen" : "Resolve"}
                    </button>
                  </div>

                  <div className="comment-quote-chip">“{comment.quote}”</div>
                  <p className="comment-body-text">{comment.body}</p>

                  <div className="comment-meta-footer">
                    <span>{comment.author}</span>
                    <span className="mono">{comment.createdAt}</span>
                  </div>
                </div>
              ))}
            </aside>
          </div>
        </div>

        {/* 3-Way Agent Edit Simulator & Yjs Inspector Drawer */}
        <aside
          className={`agent-drawer ${
            drawerMode === "docked" ? "is-docked" : "is-floating"
          }`}
          aria-label="3-Way Agent Edit Simulator and Yjs Inspector"
          data-testid="agent-edit-drawer"
        >
          <div className="drawer-header">
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <Sparkles size={14} style={{ color: "var(--accent-indigo-hover)" }} />
              <span style={{ fontWeight: 600, fontSize: "13px" }}>
                Agent Edit Simulator
              </span>
            </div>
            <span
              className={`pill ${
                drawerMode === "docked" ? "pill-emerald" : "pill-amber"
              }`}
            >
              {drawerMode === "docked" ? "Docked · Zero Clipping" : "Floating Overlay"}
            </span>
          </div>

          {drawerMode === "floating" && (
            <div className="drawer-section" style={{ paddingBottom: 10 }}>
              <div
                className="floating-overlap-banner"
                data-testid="floating-overlap-callout"
              >
                <div style={{ display: "flex", gap: 7 }}>
                  <AlertTriangle
                    size={14}
                    style={{ flexShrink: 0, marginTop: 2 }}
                  />
                  <span>
                    <strong>Robin Lab overlap rough edge:</strong> Floating
                    drawer occludes inline comments and bottom-right canvas
                    blocks. Dock to reflow cleanly.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-xs"
                  onClick={() => onChangeDrawerMode("docked")}
                >
                  Dock
                </button>
              </div>
            </div>
          )}

          {/* Presets + 3-Way Mode Switch + Patch Input */}
          <div className="drawer-section">
            <div
              style={{
                fontSize: "11px",
                fontWeight: 600,
                color: "var(--text-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Scenario Presets
            </div>
            <div className="preset-grid">
              {EDIT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-chip ${
                    selectedPresetId === preset.id ? "is-active" : ""
                  }`}
                  onClick={() => handleSelectPreset(preset.id)}
                  data-testid={`edit-preset-${preset.id}`}
                  title={preset.description}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            {selectedPreset && (
              <div style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                {selectedPreset.description}
              </div>
            )}

            <div
              style={{
                fontSize: "11px",
                fontWeight: 600,
                color: "var(--text-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                marginTop: 4,
              }}
            >
              Execution Path
            </div>
            <div className="segmented" style={{ width: "100%" }}>
              {MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  style={{ flex: 1, justifyContent: "center" }}
                  className={`segmented-btn ${
                    editMode === opt.id ? "is-active" : ""
                  }`}
                  onClick={() => setEditMode(opt.id)}
                  data-testid={`mode-${opt.id}`}
                  title={opt.hint}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <textarea
              className="patch-textarea"
              value={patchText}
              onChange={(e) => setPatchText(e.target.value)}
              spellCheck={false}
              aria-label="v4a patch payload"
              data-testid="patch-textarea"
            />

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={handleApplyEdit}
                data-testid="apply-edit-btn"
              >
                <Play size={12} />
                <span>Apply Edit</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={handleResetDoc}
                title="Reset seeded Y.Doc state"
              >
                <RotateCcw size={12} />
              </button>
            </div>
          </div>

          {/* Live Result Panel */}
          {lastResult && (
            <div className="drawer-section" data-testid="edit-result-panel">
              <div
                className={`result-banner ${
                  !lastResult.ok
                    ? "is-err"
                    : allChecksPreserved
                      ? "is-ok"
                      : "is-warn"
                }`}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 6,
                    fontWeight: 600,
                  }}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {!lastResult.ok ? (
                      <XCircle size={14} />
                    ) : allChecksPreserved ? (
                      <CheckCircle2 size={14} />
                    ) : (
                      <AlertTriangle size={14} />
                    )}
                    <span>
                      {!lastResult.ok
                        ? "Patch Rejected (Live MCP Error)"
                        : allChecksPreserved
                          ? "CRDT Transaction Preserved All Metadata"
                          : "Edit Applied — Metadata Regression Detected"}
                    </span>
                  </span>
                  <span className="pill pill-mono">
                    {lastResult.appliedHunks} hunk
                    {lastResult.appliedHunks === 1 ? "" : "s"}
                  </span>
                </div>
                <div>{lastResult.summary}</div>
                {lastResult.error && (
                  <pre
                    className="inspector-code-box"
                    style={{
                      marginTop: 4,
                      borderColor: "var(--accent-crimson-border)",
                      color: "#ffb4b7",
                    }}
                  >
                    {lastResult.error}
                  </pre>
                )}
              </div>

              {lastResult.checks.length > 0 && (
                <table className="checks-table">
                  <thead>
                    <tr>
                      <th>Invariant</th>
                      <th>After</th>
                      <th style={{ textAlign: "right" }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lastResult.checks.map((check) => (
                      <tr key={check.label}>
                        <td style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                          {check.label}
                        </td>
                        <td
                          className="mono"
                          style={{ fontSize: "10.5px", color: "var(--text-secondary)" }}
                          title={`Before: ${check.before}`}
                        >
                          {check.after}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <span
                            className={`pill ${
                              check.preserved ? "pill-emerald" : "pill-crimson"
                            }`}
                          >
                            {check.preserved ? "Preserved" : "Wiped"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Tabbed Yjs / Markdown Inspector */}
          <div className="drawer-section">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 6,
              }}
            >
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <Layers size={12} />
                <span>Live Serializer Inspector</span>
              </span>

              <div className="segmented">
                <button
                  type="button"
                  className={`segmented-btn ${
                    inspectorTab === "yjs" ? "is-active" : ""
                  }`}
                  onClick={() => setInspectorTab("yjs")}
                  data-testid="inspector-tab-yjs"
                >
                  Yjs Binary
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${
                    inspectorTab === "mcp_md" ? "is-active" : ""
                  }`}
                  onClick={() => setInspectorTab("mcp_md")}
                  data-testid="inspector-tab-mcp"
                >
                  MCP MD
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${
                    inspectorTab === "gql_md" ? "is-active" : ""
                  }`}
                  onClick={() => setInspectorTab("gql_md")}
                  data-testid="inspector-tab-gql"
                >
                  GraphQL MD
                </button>
              </div>
            </div>

            {inspectorTab === "yjs" && (
              <>
                <div className="inspector-stat-grid">
                  <div className="inspector-stat">
                    <div className="inspector-stat-label">Encoded Y.Doc</div>
                    <div className="inspector-stat-value">
                      {snapshot.yjsByteLength} B
                    </div>
                  </div>
                  <div className="inspector-stat">
                    <div className="inspector-stat-label">agentEdits</div>
                    <div className="inspector-stat-value">
                      {snapshot.agentEditCount}
                    </div>
                  </div>
                  <div className="inspector-stat">
                    <div className="inspector-stat-label">Heading UUIDs</div>
                    <div className="inspector-stat-value">
                      {snapshot.preservedHeadingIds.length}
                    </div>
                  </div>
                </div>
                <pre className="inspector-code-box" data-testid="inspector-yjs-preview">
                  {snapshot.yjsBase64Preview}
                </pre>
              </>
            )}

            {inspectorTab === "mcp_md" && (
              <pre className="inspector-code-box" data-testid="inspector-mcp-md">
                {snapshot.markdownMcp.split("\n").map((line, i) => {
                  const isDirective = line.includes("linear:table-colwidths");
                  return (
                    <div
                      key={i}
                      style={
                        isDirective
                          ? {
                              color: "var(--accent-emerald)",
                              background: "rgba(76, 183, 130, 0.12)",
                              padding: "1px 4px",
                              borderRadius: 3,
                            }
                          : undefined
                      }
                    >
                      {line || " "}
                    </div>
                  );
                })}
              </pre>
            )}

            {inspectorTab === "gql_md" && (
              <>
                <div
                  style={{
                    fontSize: "11px",
                    color: "var(--accent-amber)",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <AlertTriangle size={12} />
                  <span>
                    GraphQL read serializer strips{" "}
                    <code className="mono">&lt;!-- linear:table-colwidths --&gt;</code>
                  </span>
                </div>
                <pre className="inspector-code-box" data-testid="inspector-gql-md">
                  {snapshot.markdownGql}
                </pre>
              </>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
