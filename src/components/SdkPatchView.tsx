import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  GitPullRequest,
  Play,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { PaginationStepState } from "../lib/contracts";
import {
  SDK_PAGINATION_SCENARIOS,
  UPSTREAM_SDK_PATCH_DIFF,
  runPaginationScenario,
} from "../lib/sdkPagination";

function formatCursor(cursor: string | null): string {
  return cursor === null ? "null" : `"${cursor}"`;
}

export function SdkPatchView() {
  const [scenarioId, setScenarioId] = useState(
    SDK_PAGINATION_SCENARIOS[0]?.id ?? "",
  );
  const comparison = useMemo(
    () => runPaginationScenario(scenarioId),
    [scenarioId],
  );

  const maxSteps = comparison.buggySteps.length;
  const [visibleSteps, setVisibleSteps] = useState(maxSteps);
  const [copiedPatch, setCopiedPatch] = useState(false);

  const handleSelectScenario = (nextId: string) => {
    setScenarioId(nextId);
    const nextComparison = runPaginationScenario(nextId);
    setVisibleSteps(nextComparison.buggySteps.length);
  };

  const handleCopyPatch = () => {
    void navigator.clipboard?.writeText(UPSTREAM_SDK_PATCH_DIFF);
    setCopiedPatch(true);
    window.setTimeout(() => setCopiedPatch(false), 1500);
  };

  const clampedVisible = Math.min(Math.max(1, visibleSteps), maxSteps);
  const buggyVisible = comparison.buggySteps.slice(0, clampedVisible);
  const patchedVisible = comparison.patchedSteps.slice(0, clampedVisible);
  const diffLines = useMemo(() => UPSTREAM_SDK_PATCH_DIFF.split("\n"), []);

  const renderStepCard = (
    step: PaginationStepState,
    variant: "buggy" | "patched",
    peerRegressed: boolean,
  ) => {
    const isRegressed = variant === "buggy" && step.cursorRegressed;
    const isHeldFix =
      variant === "patched" && peerRegressed && !step.cursorRegressed;

    return (
      <div
        key={`${variant}-${step.stepIndex}`}
        className={`sdk-step-card ${
          isRegressed ? "is-regressed" : isHeldFix ? "is-held" : ""
        }`}
        data-testid={`sdk-step-${variant}-${step.stepIndex}`}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span className="pill pill-mono">Step {step.stepIndex + 1}</span>
            <span style={{ fontWeight: 600, fontSize: "12.5px" }}>
              {step.action}
            </span>
          </div>
          {isRegressed && (
            <span className="pill pill-crimson">
              <XCircle size={11} />
              <span>endCursor regressed!</span>
            </span>
          )}
          {isHeldFix && (
            <span className="pill pill-emerald">
              <CheckCircle2 size={11} />
              <span>endCursor preserved</span>
            </span>
          )}
        </div>

        <div className="sdk-kv-row">
          <div className="sdk-kv-cell">
            <span className="sdk-kv-key">sent after</span>
            <span className="sdk-kv-val">{formatCursor(step.sentAfter)}</span>
          </div>
          <div className="sdk-kv-cell">
            <span className="sdk-kv-key">startCursor</span>
            <span className="sdk-kv-val">{formatCursor(step.startCursor)}</span>
          </div>
          <div className="sdk-kv-cell">
            <span className="sdk-kv-key">endCursor</span>
            <span
              className="sdk-kv-val"
              style={{
                color: isRegressed
                  ? "var(--accent-crimson)"
                  : isHeldFix
                    ? "var(--accent-emerald)"
                    : "var(--text-primary)",
              }}
            >
              {formatCursor(step.endCursor)}
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
            <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              nodes:
            </span>
            {step.nodes.length === 0 ? (
              <span className="pill pill-mono pill-amber">[] empty page</span>
            ) : (
              step.nodes.map((node) => (
                <span key={node} className="pill pill-mono">
                  {node}
                </span>
              ))
            )}
          </div>
          <span className="mono" style={{ fontSize: "11px", color: "var(--text-muted)" }}>
            hasNextPage: {String(step.hasNextPage)}
          </span>
        </div>

        <div style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
          {step.note}
        </div>
      </div>
    );
  };

  return (
    <>
      <header className="view-topbar">
        <div className="breadcrumb">
          <GitPullRequest size={14} style={{ color: "var(--text-muted)" }} />
          <span className="breadcrumb-muted">linear/linear#1361</span>
          <span className="breadcrumb-sep">›</span>
          <span className="breadcrumb-current">
            @linear/sdk Pagination Cursor Regression Fix
          </span>
          <span className="pill pill-mono">
            packages/codegen-sdk/src/print-connection.ts
          </span>
        </div>

        <div className="topbar-controls">
          <span className="pill pill-mono">
            Step {clampedVisible} / {maxSteps}
          </span>
          <button
            type="button"
            className="btn"
            onClick={() => setVisibleSteps((v) => Math.max(1, v - 1))}
            disabled={clampedVisible <= 1}
            data-testid="sdk-step-back"
          >
            <ArrowLeft size={12} />
            <span>Step Back</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setVisibleSteps((v) => Math.min(maxSteps, v + 1))}
            disabled={clampedVisible >= maxSteps}
            data-testid="sdk-step-forward"
          >
            <span>Step Forward</span>
            <ArrowRight size={12} />
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setVisibleSteps(maxSteps)}
            data-testid="sdk-run-all"
          >
            <Play size={12} />
            <span>Run All</span>
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setVisibleSteps(1)}
            data-testid="sdk-reset"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        </div>
      </header>

      <div className="view-scroll">
        <div className="view-inner">
          {/* Scenario Switcher Card */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Pagination Replay Scenarios</h2>
                <p className="card-subtitle">{comparison.description}</p>
              </div>
              {comparison.regressionDetected ? (
                <span
                  className="pill pill-crimson"
                  data-testid="sdk-regression-status"
                >
                  <AlertTriangle size={12} />
                  <span>
                    Upstream Bug Triggered: {formatCursor(comparison.buggyFinalEndCursor)}{" "}
                    vs Patched {formatCursor(comparison.patchedFinalEndCursor)}
                  </span>
                </span>
              ) : (
                <span
                  className="pill pill-emerald"
                  data-testid="sdk-regression-status"
                >
                  <CheckCircle2 size={12} />
                  <span>
                    Parity Confirmed (Final endCursor:{" "}
                    {formatCursor(comparison.patchedFinalEndCursor)})
                  </span>
                </span>
              )}
            </div>

            <div className="card-body">
              <div className="preset-grid">
                {SDK_PAGINATION_SCENARIOS.map((scenario) => (
                  <button
                    key={scenario.id}
                    type="button"
                    className={`preset-chip ${
                      scenario.id === scenarioId ? "is-active" : ""
                    }`}
                    onClick={() => handleSelectScenario(scenario.id)}
                    data-testid={`sdk-scenario-${scenario.id}`}
                  >
                    {scenario.name}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Side-by-Side Comparison Timeline */}
          <section className="sdk-compare-grid" aria-label="Upstream vs Patched pagination comparison">
            <div className="sdk-column">
              <div className="sdk-column-header">
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <XCircle size={14} style={{ color: "var(--accent-crimson)" }} />
                  <span style={{ fontWeight: 600 }}>
                    Upstream @linear/sdk v104.3.0 (Buggy)
                  </span>
                </div>
                <span className="pill pill-mono pill-crimson">
                  final: {formatCursor(comparison.buggyFinalEndCursor)}
                </span>
              </div>
              <div className="sdk-step-list">
                {buggyVisible.map((step) =>
                  renderStepCard(step, "buggy", step.cursorRegressed),
                )}
              </div>
            </div>

            <div className="sdk-column">
              <div className="sdk-column-header">
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <CheckCircle2 size={14} style={{ color: "var(--accent-emerald)" }} />
                  <span style={{ fontWeight: 600 }}>
                    Patched print-connection.ts (Fix)
                  </span>
                </div>
                <span className="pill pill-mono pill-emerald">
                  final: {formatCursor(comparison.patchedFinalEndCursor)}
                </span>
              </div>
              <div className="sdk-step-list">
                {patchedVisible.map((step, idx) =>
                  renderStepCard(
                    step,
                    "patched",
                    Boolean(comparison.buggySteps[idx]?.cursorRegressed),
                  ),
                )}
              </div>
            </div>
          </section>

          {/* Syntax-Colored Unified Diff Viewer */}
          <section className="diff-viewer">
            <div className="card-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <GitPullRequest
                  size={14}
                  style={{ color: "var(--accent-indigo-hover)" }}
                />
                <span className="mono" style={{ fontSize: "12px", fontWeight: 500 }}>
                  packages/codegen-sdk/src/print-connection.ts
                </span>
                <span className="pill pill-emerald">Upstream PR Patch</span>
              </div>
              <button
                type="button"
                className="btn btn-xs"
                onClick={handleCopyPatch}
                data-testid="copy-sdk-patch-btn"
              >
                {copiedPatch ? (
                  <>
                    <Check size={12} style={{ color: "var(--accent-emerald)" }} />
                    <span>Copied patch</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    <span>Copy patch</span>
                  </>
                )}
              </button>
            </div>

            <div className="diff-lines" data-testid="sdk-patch-diff">
              {diffLines.map((line, index) => {
                let lineClass = "";
                if (
                  line.startsWith("+++") ||
                  line.startsWith("---") ||
                  line.startsWith("diff ") ||
                  line.startsWith("index ")
                ) {
                  lineClass = "is-meta";
                } else if (line.startsWith("@@")) {
                  lineClass = "is-hunk";
                } else if (line.startsWith("+")) {
                  lineClass = "is-add";
                } else if (line.startsWith("-")) {
                  lineClass = "is-del";
                }
                return (
                  <div key={index} className={`diff-line ${lineClass}`}>
                    <span className="diff-line-num">{index + 1}</span>
                    <span>{line}</span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
