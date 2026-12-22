import { useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, Search } from "lucide-react";

export type CommandGroup =
  | "Navigation"
  | "Editor & CRDT"
  | "MCP Skill Router"
  | "Eval Suite";

export interface CommandAction {
  id: string;
  group: CommandGroup;
  label: string;
  subtitle?: string;
  shortcut?: string;
  keywords?: string;
  run: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  actions: CommandAction[];
}

function fuzzyScore(query: string, target: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const t = target.toLowerCase();
  const idx = t.indexOf(q);
  if (idx !== -1) {
    return 100 - idx;
  }
  let qi = 0;
  let score = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      score += 5;
      qi++;
    }
  }
  return qi === q.length ? score : -1;
}

export function CommandPalette({ open, onClose, actions }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [open]);

  const filtered = useMemo(() => {
    if (!query.trim()) return actions;
    return actions
      .map((action) => {
        const haystack = `${action.group} ${action.label} ${action.subtitle ?? ""} ${action.keywords ?? ""}`;
        return { action, score: fuzzyScore(query, haystack) };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.action);
  }, [actions, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length === 0 ? 0 : (prev + 1) % filtered.length,
        );
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length === 0
            ? 0
            : (prev - 1 + filtered.length) % filtered.length,
        );
        return;
      }
      if (event.key === "Enter" && filtered.length > 0) {
        event.preventDefault();
        const chosen = filtered[selectedIndex] ?? filtered[0];
        if (chosen) {
          chosen.run();
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, filtered, selectedIndex, onClose]);

  const grouped = useMemo(() => {
    const map = new Map<CommandGroup, { action: CommandAction; flatIndex: number }[]>();
    filtered.forEach((action, flatIndex) => {
      const list = map.get(action.group) ?? [];
      list.push({ action, flatIndex });
      map.set(action.group, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  if (!open) return null;

  return (
    <div
      className="cmdk-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      data-testid="cmdk-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="cmdk-modal">
        <div className="cmdk-input-row">
          <Search size={15} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="text"
            className="cmdk-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to view, run editor preset, route MCP prompt, or run evals..."
            data-testid="cmdk-input"
          />
          <kbd className="kbd-hint">ESC</kbd>
        </div>

        <div className="cmdk-list" data-testid="cmdk-results">
          {grouped.length === 0 ? (
            <div
              style={{
                padding: "24px 12px",
                textAlign: "center",
                color: "var(--text-muted)",
                fontSize: "12.5px",
              }}
            >
              No matching commands for “{query}”
            </div>
          ) : (
            grouped.map(([group, entries]) => (
              <div key={group}>
                <div className="cmdk-group-label">{group}</div>
                {entries.map(({ action, flatIndex }) => {
                  const isSelected = flatIndex === selectedIndex;
                  return (
                    <button
                      key={action.id}
                      type="button"
                      className={`cmdk-item ${isSelected ? "is-selected" : ""}`}
                      onMouseEnter={() => setSelectedIndex(flatIndex)}
                      onClick={() => {
                        action.run();
                        onClose();
                      }}
                      data-testid={`cmdk-item-${action.id}`}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="cmdk-item-title">{action.label}</div>
                        {action.subtitle && (
                          <div className="cmdk-item-sub">{action.subtitle}</div>
                        )}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        {action.shortcut && (
                          <kbd className="kbd-hint">{action.shortcut}</kbd>
                        )}
                        {isSelected && (
                          <CornerDownLeft
                            size={12}
                            style={{ color: "var(--text-muted)" }}
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="cmdk-footer">
          <span>↑↓ navigate · ↵ execute · esc close</span>
          <span className="mono">{filtered.length} commands</span>
        </div>
      </div>
    </div>
  );
}
