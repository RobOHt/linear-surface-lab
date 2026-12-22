import { useCallback, useEffect, useMemo, useState } from "react";
import { CommandPalette, type CommandAction } from "./components/CommandPalette";
import { EditorCrdtView } from "./components/EditorCrdtView";
import { EvalSuiteView } from "./components/EvalSuiteView";
import { McpRouterView } from "./components/McpRouterView";
import { SdkPatchView } from "./components/SdkPatchView";
import { Sidebar, type NavTab } from "./components/Sidebar";
import { EDIT_PRESETS } from "./lib/crdtEngine";
import { runAllEvals } from "./lib/evalSuite";
import { MCP_ROUTER_PRESETS } from "./lib/mcpRouter";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>("editor");
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<"docked" | "floating">("docked");

  const [editorPresetReq, setEditorPresetReq] = useState<{
    presetId: string;
    nonce: number;
  } | null>(null);

  const [mcpPresetReq, setMcpPresetReq] = useState<{
    prompt: string;
    nonce: number;
  } | null>(null);

  const [evalReport, setEvalReport] = useState(() => runAllEvals());

  const handleRerunEvals = useCallback(() => {
    setEvalReport(runAllEvals());
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCmdkOpen((open) => !open);
        return;
      }

      if (
        cmdkOpen ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isTypingTarget(event.target)
      ) {
        return;
      }

      if (event.key === "1") {
        setActiveTab("editor");
      } else if (event.key === "2") {
        setActiveTab("mcp");
      } else if (event.key === "3") {
        setActiveTab("sdk");
      } else if (event.key === "4") {
        setActiveTab("evals");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cmdkOpen]);

  const commandActions = useMemo<CommandAction[]>(() => {
    const navActions: CommandAction[] = [
      {
        id: "go-editor",
        group: "Navigation",
        label: "Go to Editor & CRDT",
        subtitle: "Interactive Yjs document, table colwidths & 3-way edit simulator",
        shortcut: "1",
        keywords: "crdt yjs table colwidths comments editor",
        run: () => setActiveTab("editor"),
      },
      {
        id: "go-mcp",
        group: "Navigation",
        label: "Go to MCP Skill Router",
        subtitle: "138-tool schema audit, progressive router & 5 live contract bugs",
        shortcut: "2",
        keywords: "mcp router skill tokens destructiveHint rich-text-editing",
        run: () => setActiveTab("mcp"),
      },
      {
        id: "go-sdk",
        group: "Navigation",
        label: "Go to SDK #1361 Fix",
        subtitle: "@linear/sdk fetchNext() cursor regression step-through & patch diff",
        shortcut: "3",
        keywords: "sdk pagination cursor 1361 print-connection diff",
        run: () => setActiveTab("sdk"),
      },
      {
        id: "go-evals",
        group: "Navigation",
        label: "Go to Eval Suite",
        subtitle: `Inspect all ${evalReport.total} deterministic verification checks`,
        shortcut: "4",
        keywords: "evals tests assertions verification",
        run: () => setActiveTab("evals"),
      },
    ];

    const editorActions: CommandAction[] = [
      {
        id: "toggle-drawer-mode",
        group: "Editor & CRDT",
        label:
          drawerMode === "docked"
            ? "Switch Agent Drawer to Floating (Repro Overlap)"
            : "Switch Agent Drawer to Docked (Fix Overlap)",
        subtitle: "Demonstrate Robin Lab floating overlay clipping vs docked reflow",
        keywords: "drawer docked floating overlap robin lab",
        run: () => {
          setActiveTab("editor");
          setDrawerMode((mode) => (mode === "docked" ? "floating" : "docked"));
        },
      },
      ...EDIT_PRESETS.map((preset) => ({
        id: `editor-preset-${preset.id}`,
        group: "Editor & CRDT" as const,
        label: `Load Editor Preset: ${preset.label}`,
        subtitle: preset.description,
        keywords: `preset edit patch ${preset.modeDefault}`,
        run: () => {
          setActiveTab("editor");
          setEditorPresetReq({ presetId: preset.id, nonce: Date.now() });
        },
      })),
    ];

    const mcpActions: CommandAction[] = MCP_ROUTER_PRESETS.map((preset) => ({
      id: `mcp-preset-${preset.id}`,
      group: "MCP Skill Router" as const,
      label: `Route MCP Prompt: ${preset.label}`,
      subtitle: preset.prompt,
      keywords: "mcp route skill tokens",
      run: () => {
        setActiveTab("mcp");
        setMcpPresetReq({ prompt: preset.prompt, nonce: Date.now() });
      },
    }));

    const evalActions: CommandAction[] = [
      {
        id: "rerun-all-evals",
        group: "Eval Suite",
        label: `Run All ${evalReport.total} Eval Checks`,
        subtitle: "Re-execute CRDT, v4a patch, MCP router, and SDK #1361 test suite",
        keywords: "run test eval suite verify",
        run: () => {
          handleRerunEvals();
          setActiveTab("evals");
        },
      },
    ];

    return [...navActions, ...editorActions, ...mcpActions, ...evalActions];
  }, [drawerMode, evalReport.total, handleRerunEvals]);

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenCommandPalette={() => setCmdkOpen(true)}
        evalTotalCount={evalReport.total}
        evalAllPassed={evalReport.failed === 0}
      />

      <main className="main-viewport">
        {activeTab === "editor" && (
          <EditorCrdtView
            drawerMode={drawerMode}
            onChangeDrawerMode={setDrawerMode}
            externalPresetRequest={editorPresetReq}
          />
        )}
        {activeTab === "mcp" && (
          <McpRouterView externalPresetRequest={mcpPresetReq} />
        )}
        {activeTab === "sdk" && <SdkPatchView />}
        {activeTab === "evals" && (
          <EvalSuiteView report={evalReport} onRerun={handleRerunEvals} />
        )}
      </main>

      <CommandPalette
        open={cmdkOpen}
        onClose={() => setCmdkOpen(false)}
        actions={commandActions}
      />
    </div>
  );
}
