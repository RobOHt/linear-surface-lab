import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  EDIT_PRESETS,
  LinearCrdtStore,
  SEEDED_COLLAPSIBLE_ID,
  SEEDED_HEADING_ID,
} from "../crdtEngine";
import { runAllEvals } from "../evalSuite";
import { MCP_ROUTER_PRESETS, routeMcpPrompt } from "../mcpRouter";
import {
  BuggyConnection,
  PatchedConnection,
  SDK_PAGINATION_SCENARIOS,
} from "../sdkPagination";

const evalReport = runAllEvals();

describe("Deterministic 48-Case Eval Suite", () => {
  it("executes exactly 48 cases with expected per-category counts and 0 failures", () => {
    expect(evalReport.total).toBe(48);
    expect(evalReport.passed).toBe(48);
    expect(evalReport.failed).toBe(0);
    expect(evalReport.byCategory["crdt-roundtrip"]).toEqual({
      total: 14,
      passed: 14,
    });
    expect(evalReport.byCategory["v4a-patch"]).toEqual({
      total: 12,
      passed: 12,
    });
    expect(evalReport.byCategory["mcp-router"]).toEqual({
      total: 12,
      passed: 12,
    });
    expect(evalReport.byCategory["sdk-pagination"]).toEqual({
      total: 10,
      passed: 10,
    });
  });

  for (const result of evalReport.results) {
    it(`[${result.category}] ${result.id}: ${result.name}`, () => {
      expect(result.passed, result.detail).toBe(true);
      expect(result.durationMs).toBeGreaterThan(0);
    });
  }
});

describe("Direct Y.Doc Binary CRDT Encoding & Sync", () => {
  it("transfers Y.XmlFragment('prosemirror'), Y.Map('comments'), and Y.Map('agentEdits') via Y.encodeStateAsUpdate", () => {
    const store = LinearCrdtStore.createSeeded();
    store.setTableColwidths([175, 245, 315]);
    store.toggleCollapsible(SEEDED_COLLAPSIBLE_ID);
    store.addInlineComment("PostgreSQL", "Verify connection pooler overhead.");

    const binary = store.encodeStateAsUpdate();
    expect(binary).toBeInstanceOf(Uint8Array);
    expect(binary.byteLength).toBeGreaterThan(250);

    const peerDoc = new Y.Doc();
    Y.applyUpdate(peerDoc, binary);

    const frag = peerDoc.getXmlFragment("prosemirror");
    expect(frag.length).toBe(6);

    const heading = frag.get(0);
    expect(heading).toBeInstanceOf(Y.XmlElement);
    expect((heading as Y.XmlElement).getAttribute("id")).toBe(SEEDED_HEADING_ID);

    const table = frag.get(3) as Y.XmlElement;
    const headerRow = table.get(0) as Y.XmlElement;
    const col0 = headerRow.get(0) as Y.XmlElement;
    expect(col0.getAttribute("colwidth")).toBe("175");

    const comments = peerDoc.getMap("comments");
    expect(comments.size).toBe(2);

    const agentEdits = peerDoc.getMap("agentEdits");
    expect(agentEdits.size).toBe(2);
  });

  it("all 4 EDIT_PRESETS execute predictably in crdt_surgical_bridge mode", () => {
    expect(EDIT_PRESETS).toHaveLength(4);
    for (const preset of EDIT_PRESETS) {
      const store = LinearCrdtStore.createSeeded();
      const res = store.simulateEdit({
        mode: "crdt_surgical_bridge",
        patchText: preset.patchText,
      });
      expect(res.ok, `Preset ${preset.id} failed: ${res.error}`).toBe(true);
      expect(res.after.tableColwidths).toEqual([197, 223, 264]);
      expect(res.after.preservedHeadingIds).toContain(SEEDED_HEADING_ID);
    }
  });
});

describe("Direct BuggyConnection vs PatchedConnection Unit Checks (#1361)", () => {
  it("handles repeated empty pages in forward pagination without cursor drift", () => {
    const initial = {
      label: "p1",
      nodes: ["A", "B"],
      startCursor: "cur-a",
      endCursor: "cur-b",
      hasNextPage: true,
      hasPreviousPage: false,
    };
    const empty = {
      label: "empty",
      nodes: [],
      startCursor: null,
      endCursor: null,
      hasNextPage: true,
      hasPreviousPage: true,
    };
    const tail = {
      label: "p4",
      nodes: ["C"],
      startCursor: "cur-c",
      endCursor: "cur-c",
      hasNextPage: false,
      hasPreviousPage: true,
    };

    const buggy = new BuggyConnection(initial);
    const patched = new PatchedConnection(initial);

    const bStep1 = buggy.fetchNext(empty);
    const pStep1 = patched.fetchNext(empty);
    expect(bStep1.sentAfter).toBe("cur-b");
    expect(pStep1.sentAfter).toBe("cur-b");
    expect(buggy.pageInfo.endCursor).toBe("cur-a"); // regressed!
    expect(patched.pageInfo.endCursor).toBe("cur-b"); // preserved!

    const bStep2 = buggy.fetchNext(tail);
    const pStep2 = patched.fetchNext(tail);
    expect(bStep2.sentAfter).toBe("cur-a"); // wrong cursor sent!
    expect(pStep2.sentAfter).toBe("cur-b"); // exact right cursor sent!
    expect(patched.nodes).toEqual(["A", "B", "C"]);
    expect(patched.pageInfo.startCursor).toBe("cur-a");
    expect(patched.pageInfo.endCursor).toBe("cur-c");
  });

  it("handles all 4 SDK_PAGINATION_SCENARIOS and all 5 MCP_ROUTER_PRESETS", () => {
    expect(SDK_PAGINATION_SCENARIOS).toHaveLength(4);
    expect(MCP_ROUTER_PRESETS).toHaveLength(5);
    for (const preset of MCP_ROUTER_PRESETS) {
      const routed = routeMcpPrompt(preset.prompt);
      expect(routed.selectedSkills[0]).toBe("search-and-retrieve");
      expect(routed.reductionPct).toBeGreaterThan(70);
    }
  });
});
