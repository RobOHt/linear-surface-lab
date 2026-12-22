import type { ReactNode } from "react";
import {
  CheckCircle2,
  Command,
  FileCode2,
  GitPullRequest,
  Network,
} from "lucide-react";
import { CAPTURE_METADATA } from "../data/liveMcpSnapshot";

export type NavTab = "editor" | "mcp" | "sdk" | "evals";

export interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenCommandPalette: () => void;
  evalTotalCount: number;
  evalAllPassed: boolean;
}

interface NavItemConfig {
  id: NavTab;
  label: string;
  shortcut: string;
  icon: ReactNode;
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    id: "editor",
    label: "Editor & CRDT",
    shortcut: "1",
    icon: <FileCode2 size={15} className="sidebar-nav-icon" />,
  },
  {
    id: "mcp",
    label: "MCP Skill Router",
    shortcut: "2",
    icon: <Network size={15} className="sidebar-nav-icon" />,
  },
  {
    id: "sdk",
    label: "SDK #1361 Fix",
    shortcut: "3",
    icon: <GitPullRequest size={15} className="sidebar-nav-icon" />,
  },
  {
    id: "evals",
    label: "Eval Suite",
    shortcut: "4",
    icon: <CheckCircle2 size={15} className="sidebar-nav-icon" />,
  },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  onOpenCommandPalette,
  evalTotalCount,
  evalAllPassed,
}: SidebarProps) {
  return (
    <aside className="sidebar" aria-label="Primary workspace navigation">
      <div className="sidebar-header">
        <div className="workspace-brand">
          <div className="workspace-badge" aria-hidden="true">
            RL
          </div>
          <div className="workspace-title-group">
            <span className="workspace-title">Linear Surface Lab</span>
            <span className="workspace-subtitle">Robin Lab · Surface Audit</span>
          </div>
        </div>
        <button
          type="button"
          className="cmdk-trigger-btn"
          onClick={onOpenCommandPalette}
          data-testid="open-cmdk-btn"
          title="Open Command Palette (Cmd+K / Ctrl+K)"
        >
          <Command size={11} />
          <span>K</span>
        </button>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-label">Workbench</div>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-nav-item ${isActive ? "is-active" : ""}`}
                onClick={() => onSelectTab(item.id)}
                data-testid={`nav-${item.id}`}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="sidebar-nav-left">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                <span className="sidebar-nav-right">
                  {item.id === "evals" && (
                    <span
                      className={`sidebar-count-pill ${evalAllPassed ? "" : "is-fail"}`}
                      data-testid="sidebar-eval-badge"
                    >
                      {evalTotalCount}
                    </span>
                  )}
                  <kbd className="kbd-hint">{item.shortcut}</kbd>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-surface-notes">
          <div className="sidebar-surface-notes-title">
            <span className="status-dot emerald" />
            <span>Live Surface Telemetry</span>
          </div>
          <div className="sidebar-note-row">
            <span>MCP schema</span>
            <strong>{(CAPTURE_METADATA.totalBytes / 1000).toFixed(1)} KB</strong>
          </div>
          <div className="sidebar-note-row">
            <span>Destructive writes</span>
            <strong>
              {CAPTURE_METADATA.destructiveAnnotatedCount}/
              {CAPTURE_METADATA.destructiveAnnotatedCount}
            </strong>
          </div>
          <div className="sidebar-note-row">
            <span>Missing skill refs</span>
            <strong>{CAPTURE_METADATA.richTextSkillRefCount} tools</strong>
          </div>
          <div className="sidebar-note-row">
            <span>Upstream issues</span>
            <strong>#1206 · #1327 · #1361</strong>
          </div>
        </div>
      </div>

      <footer className="sidebar-footer">
        <div className="sidebar-footer-line">
          <span>MCP Server</span>
          <span className="sidebar-footer-code">
            {CAPTURE_METADATA.serverName} v{CAPTURE_METADATA.serverVersion}
          </span>
        </div>
        <div className="sidebar-footer-line">
          <span>{CAPTURE_METADATA.totalTools} tools audited</span>
          <span>Dec 22, 2026</span>
        </div>
      </footer>
    </aside>
  );
}
