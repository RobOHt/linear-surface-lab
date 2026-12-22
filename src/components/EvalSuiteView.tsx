import { useMemo, useState } from "react";
import { CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import type { EvalCategory, EvalSuiteReport } from "../lib/contracts";

export interface EvalSuiteViewProps {
  report: EvalSuiteReport;
  onRerun: () => void;
}

type CategoryFilter = "all" | EvalCategory;

const CATEGORY_META: Record<
  EvalCategory,
  { label: string; pillClass: string }
> = {
  "crdt-roundtrip": { label: "CRDT Round-Trip", pillClass: "pill-agent" },
  "v4a-patch": { label: "v4a Patch", pillClass: "pill-indigo" },
  "mcp-router": { label: "MCP Router", pillClass: "pill-emerald" },
  "sdk-pagination": { label: "SDK Pagination", pillClass: "pill-amber" },
};

const CATEGORY_ORDER: EvalCategory[] = [
  "crdt-roundtrip",
  "v4a-patch",
  "mcp-router",
  "sdk-pagination",
];

export function EvalSuiteView({ report, onRerun }: EvalSuiteViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");

  const visibleResults = useMemo(() => {
    if (categoryFilter === "all") return report.results;
    return report.results.filter((item) => item.category === categoryFilter);
  }, [report.results, categoryFilter]);

  const allPassed = report.failed === 0 && report.passed === report.total;

  return (
    <>
      <header className="view-topbar">
        <div className="breadcrumb">
          {allPassed ? (
            <CheckCircle2 size={14} style={{ color: "var(--accent-emerald)" }} />
          ) : (
            <XCircle size={14} style={{ color: "var(--accent-crimson)" }} />
          )}
          <span className="breadcrumb-muted">Deterministic Verification</span>
          <span className="breadcrumb-sep">›</span>
          <span className="breadcrumb-current">
            Eval Suite ({report.passed} / {report.total} Passed)
          </span>
        </div>

        <div className="topbar-controls">
          <span className="pill pill-mono">
            {report.totalDurationMs.toFixed(1)} ms
          </span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onRerun}
            data-testid="rerun-evals-btn"
          >
            <RefreshCw size={12} />
            <span>Re-run All {report.total} Checks</span>
          </button>
        </div>
      </header>

      <div className="view-scroll">
        <div className="view-inner">
          {/* Overall Verdict Banner + All 4 Category KPI Cards */}
          <section className="card">
            <div
              className="card-body"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span
                  className={`pill ${allPassed ? "pill-emerald" : "pill-crimson"}`}
                  style={{ fontSize: "12px", padding: "4px 10px" }}
                >
                  {allPassed ? (
                    <CheckCircle2 size={13} />
                  ) : (
                    <XCircle size={13} />
                  )}
                  <span>{allPassed ? "ALL CHECKS PASSED" : "FAILURES DETECTED"}</span>
                </span>
                <div>
                  <div
                    style={{ fontSize: "15px", fontWeight: 600, letterSpacing: "-0.015em" }}
                    data-testid="eval-pass-summary"
                  >
                    {report.passed} / {report.total} Passed
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                    Deterministic in-browser suite across CRDT round-trip, v4a
                    patching, MCP skill routing &amp; SDK #1361 pagination
                  </div>
                </div>
              </div>
              <span className="pill pill-mono">
                Runtime: {report.totalDurationMs.toFixed(1)} ms
              </span>
            </div>
          </section>

          <section className="kpi-grid" aria-label="Eval category breakdown">
            {CATEGORY_ORDER.map((cat) => {
              const stat = report.byCategory[cat];
              const ok = stat.passed === stat.total;
              return (
                <div key={cat} className="kpi-card">
                  <div className="kpi-label">
                    <span>{CATEGORY_META[cat].label}</span>
                    <span className={`pill ${CATEGORY_META[cat].pillClass}`}>
                      {stat.total} checks
                    </span>
                  </div>
                  <div className={`kpi-value ${ok ? "emerald" : "crimson"}`}>
                    {stat.passed} / {stat.total}
                  </div>
                  <div className="kpi-sub">
                    {ok ? "All invariants verified" : "Regressions detected"}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Filter Tabs + Dense Assertion Table */}
          <section className="card">
            <div className="card-header">
              <div className="preset-grid">
                <button
                  type="button"
                  className={`preset-chip ${
                    categoryFilter === "all" ? "is-active" : ""
                  }`}
                  onClick={() => setCategoryFilter("all")}
                  data-testid="eval-tab-all"
                >
                  All ({report.total})
                </button>
                {CATEGORY_ORDER.map((cat) => {
                  const stat = report.byCategory[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      className={`preset-chip ${
                        categoryFilter === cat ? "is-active" : ""
                      }`}
                      onClick={() => setCategoryFilter(cat)}
                      data-testid={`eval-tab-${cat}`}
                    >
                      {CATEGORY_META[cat].label} ({stat.total})
                    </button>
                  );
                })}
              </div>

              <span
                className="mono"
                style={{ fontSize: "11px", color: "var(--text-muted)" }}
              >
                Showing {visibleResults.length} assertions
              </span>
            </div>

            <div data-testid="eval-results-list">
              {visibleResults.map((item) => (
                <div
                  key={item.id}
                  className="eval-row"
                  data-testid={`eval-row-${item.id}`}
                >
                  <div style={{ display: "flex", alignItems: "center" }}>
                    {item.passed ? (
                      <CheckCircle2
                        size={14}
                        style={{ color: "var(--accent-emerald)" }}
                      />
                    ) : (
                      <XCircle
                        size={14}
                        style={{ color: "var(--accent-crimson)" }}
                      />
                    )}
                  </div>

                  <span
                    className="mono"
                    style={{
                      fontSize: "11px",
                      color: "var(--text-secondary)",
                      fontWeight: 500,
                    }}
                  >
                    {item.id}
                  </span>

                  <div className="eval-cat-col">
                    <span
                      className={`pill ${CATEGORY_META[item.category].pillClass}`}
                    >
                      {CATEGORY_META[item.category].label}
                    </span>
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        color: "var(--text-primary)",
                        fontWeight: 500,
                      }}
                    >
                      {item.name}
                    </div>
                    <div className="eval-detail">{item.detail}</div>
                  </div>

                  <span
                    className="mono"
                    style={{
                      textAlign: "right",
                      fontSize: "11px",
                      color: "var(--text-muted)",
                    }}
                  >
                    {item.durationMs.toFixed(2)} ms
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
