import * as Y from "yjs";
import type {
  EvalCaseResult,
  EvalCategory,
  EvalSuiteReport,
  TableBlock,
} from "./contracts";
import {
  EDIT_PRESETS,
  LinearCrdtStore,
  parseAndApplyV4aPatch,
  SEEDED_CODE_BLOCK_ID,
  SEEDED_COLLAPSIBLE_ID,
  SEEDED_COMMENT_ID,
  SEEDED_HEADING_ID,
  SEEDED_TABLE_COLWIDTHS,
} from "./crdtEngine";
import {
  auditMcpCatalog,
  MCP_ROUTER_PRESETS,
  normalizeRetrieveEntitiesPayload,
  RICH_TEXT_EDITING_SKILL_GUIDE,
  routeMcpPrompt,
} from "./mcpRouter";
import {
  BuggyConnection,
  PatchedConnection,
  runPaginationScenario,
  UPSTREAM_SDK_PATCH_DIFF,
} from "./sdkPagination";

function nowMs(): number {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

interface EvalSpec {
  id: string;
  category: EvalCategory;
  name: string;
  run: () => string;
}

const EVAL_SPECS: EvalSpec[] = [
  // =========================================================================
  // 1. CRDT ROUNDTRIP (14 cases)
  // =========================================================================
  {
    id: "crdt-01",
    category: "crdt-roundtrip",
    name: "Seeded Y.Doc encodes real Yjs binary state & base64 preview",
    run: () => {
      const store = LinearCrdtStore.createSeeded();
      const snap = store.getSnapshot();
      const rawBytes = store.encodeStateAsUpdate();
      assert(rawBytes.byteLength > 200, `Expected >200 Yjs bytes, got ${rawBytes.byteLength}`);
      assert(
        snap.yjsByteLength === rawBytes.byteLength,
        `Snapshot byteLength mismatch: ${snap.yjsByteLength} !== ${rawBytes.byteLength}`
      );
      assert(
        /^[A-Za-z0-9+/]+(\.\.\.)?=?=?$/.test(snap.yjsBase64Preview),
        `Invalid base64 preview: ${snap.yjsBase64Preview}`
      );
      const replica = new Y.Doc();
      Y.applyUpdate(replica, rawBytes);
      assert(replica.getXmlFragment("prosemirror").length === 6, "Expected 6 XmlElements in prosemirror fragment");
      assert(replica.getMap("comments").size === 1, "Expected 1 seeded comment in Y.Map('comments')");
      assert(replica.getMap("agentEdits").size === 2, "Expected 2 seeded audit entries in Y.Map('agentEdits')");
      return `Encoded ${rawBytes.byteLength} B real Yjs update and verified XmlFragment/Map replica decode`;
    },
  },
  {
    id: "crdt-02",
    category: "crdt-roundtrip",
    name: "clone() replicates via Yjs binary update into isolated Y.Doc",
    run: () => {
      const source = LinearCrdtStore.createSeeded();
      const copy = source.clone();
      copy.setTableColwidths([140, 260, 310]);
      const srcSnap = source.getSnapshot();
      const copySnap = copy.getSnapshot();
      assert(
        JSON.stringify(srcSnap.tableColwidths) === JSON.stringify([...SEEDED_TABLE_COLWIDTHS]),
        `Source colwidths mutated: ${JSON.stringify(srcSnap.tableColwidths)}`
      );
      assert(
        JSON.stringify(copySnap.tableColwidths) === JSON.stringify([140, 260, 310]),
        `Clone colwidths mismatch: ${JSON.stringify(copySnap.tableColwidths)}`
      );
      return "Mutating cloned Y.Doc left source tableColwidths untouched ([197,223,264])";
    },
  },
  {
    id: "crdt-03",
    category: "crdt-roundtrip",
    name: "Seeded Robin Lab doc contains exact persistent UUIDs and content",
    run: () => {
      const snap = LinearCrdtStore.createSeeded().getSnapshot();
      assert(snap.title === "Sync Engine & Agent Spec", `Unexpected title: ${snap.title}`);
      assert(snap.preservedHeadingIds.includes(SEEDED_HEADING_ID), "Missing seeded heading UUID");
      const codeBlock = snap.blocks.find((b) => b.kind === "code_block");
      const collapsible = snap.blocks.find((b) => b.kind === "collapsible");
      const table = snap.blocks.find((b): b is TableBlock => b.kind === "table");
      assert(codeBlock?.id === SEEDED_CODE_BLOCK_ID, "Missing seeded code block UUID");
      assert(collapsible?.id === SEEDED_COLLAPSIBLE_ID, "Missing seeded collapsible UUID");
      assert(table !== undefined, "Missing seeded table block");
      assert(table.rows.length === 4, `Expected 4 seeded table rows, got ${table.rows.length}`);
      assert(
        table.rows[3].attribution.actorType === "user_with_agent",
        "Expected row 4 (Offline Queue) to have user_with_agent attribution"
      );
      assert(snap.comments[0]?.id === SEEDED_COMMENT_ID, "Missing seeded inline comment UUID");
      return "Verified all 3 persistent UUIDs, 4-row table, agent row attribution, and comment UUID";
    },
  },
  {
    id: "crdt-04",
    category: "crdt-roundtrip",
    name: "markdownMcp emits colwidths comment while markdownGql strips it (#1206)",
    run: () => {
      const snap = LinearCrdtStore.createSeeded().getSnapshot();
      assert(
        snap.markdownMcp.includes("<!-- linear:table-colwidths:197,223,264 -->"),
        "markdownMcp missing colwidths comment"
      );
      assert(
        !snap.markdownGql.includes("linear:table-colwidths"),
        "markdownGql should strip colwidths comment to match live GraphQL"
      );
      return "Confirmed GraphQL/MCP serializer asymmetry on table-colwidths directive";
    },
  },
  {
    id: "crdt-05",
    category: "crdt-roundtrip",
    name: "setTableColwidths mutates real Yjs cell colwidth attributes",
    run: () => {
      const store = LinearCrdtStore.createSeeded();
      const snap = store.setTableColwidths([160, 280, 320]);
      assert(
        JSON.stringify(snap.tableColwidths) === JSON.stringify([160, 280, 320]),
        `Unexpected tableColwidths: ${JSON.stringify(snap.tableColwidths)}`
      );
      assert(
        snap.markdownMcp.includes("<!-- linear:table-colwidths:160,280,320 -->"),
        "Updated colwidths did not serialize into markdownMcp"
      );
      assert(!snap.markdownGql.includes("160,280,320"), "markdownGql should still omit colwidths");
      return "Updated Yjs table_header/table_cell colwidth attributes to [160, 280, 320]";
    },
  },
  {
    id: "crdt-06",
    category: "crdt-roundtrip",
    name: "toggleCollapsible flips open state while preserving UUID & body",
    run: () => {
      const store = LinearCrdtStore.createSeeded();
      const initial = store.getSnapshot().blocks.find((b) => b.kind === "collapsible");
      assert(initial?.kind === "collapsible" && initial.open === false, "Expected collapsed initially");
      const after1 = store.toggleCollapsible(SEEDED_COLLAPSIBLE_ID);
      const c1 = after1.blocks.find((b) => b.kind === "collapsible");
      assert(c1?.kind === "collapsible" && c1.open === true && c1.id === SEEDED_COLLAPSIBLE_ID, "Expected open=true");
      const after2 = store.toggleCollapsible(SEEDED_COLLAPSIBLE_ID);
      const c2 = after2.blocks.find((b) => b.kind === "collapsible");
      assert(c2?.kind === "collapsible" && c2.open === false, "Expected open=false on second toggle");
      return "Toggled collapsible open state false -> true -> false cleanly";
    },
  },
  {
    id: "crdt-07",
    category: "crdt-roundtrip",
    name: "addInlineComment & toggleCommentResolved persist in Y.Map('comments')",
    run: () => {
      const store = LinearCrdtStore.createSeeded();
      const s1 = store.addInlineComment("turbopuffer", "Check p99 budget under 10k workspaces.");
      const added = s1.comments.find((c) => c.quote === "turbopuffer");
      assert(Boolean(added), "New inline comment not found");
      assert(added!.attached === true, "Expected existing quote 'turbopuffer' to be attached");
      assert(added!.resolved === false, "Expected new comment unresolved");

      const s2 = store.toggleCommentResolved(added!.id);
      const toggled = s2.comments.find((c) => c.id === added!.id);
      assert(toggled?.resolved === true, "Expected comment resolved=true after toggle");

      const s3 = store.addInlineComment("non-existent-phrase-xyz", "Detached test");
      const detached = s3.comments.find((c) => c.quote === "non-existent-phrase-xyz");
      assert(detached?.attached === false, "Expected non-existent quote to report attached=false");
      return "Verified comment creation, attached detection, and resolve state toggle";
    },
  },
  {
    id: "crdt-08",
    category: "crdt-roundtrip",
    name: "graphql_rmw reproduces #1206 by wiping table colwidths to null",
    run: () => {
      const store = LinearCrdtStore.createSeeded();
      const preset = EDIT_PRESETS.find((p) => p.id === "graphql-colwidth-wipe-1206")!;
      const res = store.simulateEdit({ mode: "graphql_rmw", patchText: preset.patchText });
      assert(res.ok === true, `Expected graphql_rmw to succeed, got error: ${res.error}`);
      assert(res.after.tableColwidths === null, `Expected wiped colwidths=null, got ${res.after.tableColwidths}`);
      const colCheck = res.checks.find((c) => c.label.startsWith("Table colwidths"));
      assert(Boolean(colCheck) && colCheck!.preserved === false, "Expected Table colwidths check preserved=false");
      return "Confirmed graphql_rmw wiped [197,223,264] -> null and flagged check preserved=false";
    },
  },
  {
    id: "crdt-09",
    category: "crdt-roundtrip",
    name: "graphql_rmw loses persistent block UUIDs and user_with_agent attribution",
    run: () => {
      const store = LinearCrdtStore.createSeeded();
      const res = store.simulateEdit({
        mode: "graphql_rmw",
        patchText: "Appended release note via GraphQL mutation.",
      });
      assert(res.ok, "Expected plain-text GraphQL append to succeed");
      assert(
        !res.after.preservedHeadingIds.includes(SEEDED_HEADING_ID),
        "Expected rebuilt heading ID to replace original UUID"
      );
      assert(res.after.agentEditCount === 0, `Expected agentEditCount=0 after rebuild, got ${res.after.agentEditCount}`);
      const uuidCheck = res.checks.find((c) => c.label === "Heading & block UUIDs");
      const attrCheck = res.checks.find((c) => c.label.includes("Agent attribution"));
      assert(uuidCheck?.preserved === false, "Expected UUID check preserved=false");
      assert(attrCheck?.preserved === false, "Expected attribution check preserved=false");
      return "Confirmed plain-Markdown GraphQL rebuild dropped UUIDs and agent attribution";
    },
  },
  {
    id: "crdt-10",
    category: "crdt-roundtrip",
    name: "crdt_surgical_bridge preserves custom dragged colwidths across table + bullet edits",
    run: () => {
      const store = LinearCrdtStore.createSeeded();
      store.setTableColwidths([150, 260, 340]);
      const preset = EDIT_PRESETS.find((p) => p.id === "surgical-table-and-bullet")!;
      const res = store.simulateEdit({
        mode: "crdt_surgical_bridge",
        patchText: preset.patchText,
      });
      assert(res.ok, `Bridge edit failed: ${res.error}`);
      assert(res.appliedHunks === 2, `Expected 2 applied hunks, got ${res.appliedHunks}`);
      assert(
        JSON.stringify(res.after.tableColwidths) === JSON.stringify([150, 260, 340]),
        `Dragged colwidths lost: ${JSON.stringify(res.after.tableColwidths)}`
      );
      const table = res.after.blocks.find((b): b is TableBlock => b.kind === "table");
      assert(table !== undefined, "Missing table block after bridge edit");
      assert(table.rows.length === 5, `Expected 5 table rows, got ${table.rows.length}`);
      assert(table.rows[4].cells[0] === "Shadow Reconciler", "Missing added Shadow Reconciler row");
      return "Preserved custom [150,260,340] colwidths while adding 5th table row and 4th bullet";
    },
  },
  {
    id: "crdt-11",
    category: "crdt-roundtrip",
    name: "crdt_surgical_bridge preserves heading/code/collapsible UUIDs and open state",
    run: () => {
      const store = LinearCrdtStore.createSeeded();
      store.toggleCollapsible(SEEDED_COLLAPSIBLE_ID); // open = true
      const preset = EDIT_PRESETS.find((p) => p.id === "graphql-colwidth-wipe-1206")!;
      const res = store.simulateEdit({
        mode: "crdt_surgical_bridge",
        patchText: preset.patchText,
      });
      assert(res.ok, `Bridge edit failed: ${res.error}`);
      assert(res.after.preservedHeadingIds.includes(SEEDED_HEADING_ID), "Heading UUID lost");
      const code = res.after.blocks.find((b) => b.kind === "code_block");
      const coll = res.after.blocks.find((b) => b.kind === "collapsible");
      assert(code?.id === SEEDED_CODE_BLOCK_ID, "Code block UUID lost");
      assert(coll?.kind === "collapsible" && coll.id === SEEDED_COLLAPSIBLE_ID && coll.open === true, "Collapsible UUID or open=true state lost");
      assert(
        JSON.stringify(res.after.tableColwidths) === JSON.stringify([...SEEDED_TABLE_COLWIDTHS]),
        "Table colwidths lost"
      );
      return "All 3 persistent UUIDs, open=true toggle state, and [197,223,264] colwidths preserved";
    },
  },
  {
    id: "crdt-12",
    category: "crdt-roundtrip",
    name: "crdt_surgical_bridge stamps changed/added nodes user_with_agent & records audit entry",
    run: () => {
      const store = LinearCrdtStore.createSeeded();
      const beforeEdits = store.getSnapshot().agentEditCount;
      const preset = EDIT_PRESETS.find((p) => p.id === "surgical-table-and-bullet")!;
      const res = store.simulateEdit({
        mode: "crdt_surgical_bridge",
        patchText: preset.patchText,
      });
      assert(res.ok, `Bridge edit failed: ${res.error}`);
      assert(
        res.after.agentEditCount === beforeEdits + 1,
        `Expected agentEditCount=${beforeEdits + 1}, got ${res.after.agentEditCount}`
      );
      const table = res.after.blocks.find((b): b is TableBlock => b.kind === "table")!;
      assert(table.rows[0].attribution.actorType === "user", "Untouched human row 1 should stay 'user'");
      assert(table.rows[4].attribution.actorType === "user_with_agent", "Inserted row 5 must be 'user_with_agent'");
      return `Untouched rows kept actorType='user'; new row stamped 'user_with_agent'; auditCount=${res.after.agentEditCount}`;
    },
  },
  {
    id: "crdt-13",
    category: "crdt-roundtrip",
    name: "Inline comment stays attached when surrounding paragraph text is edited",
    run: () => {
      const store = LinearCrdtStore.createSeeded();
      const preset = EDIT_PRESETS.find((p) => p.id === "inline-comment-anchor-edit")!;
      const res = store.simulateEdit({
        mode: "crdt_surgical_bridge",
        patchText: preset.patchText,
      });
      assert(res.ok, `Bridge edit failed: ${res.error}`);
      const cmt = res.after.comments.find((c) => c.id === SEEDED_COMMENT_ID);
      assert(cmt?.attached === true, "Expected seeded inline comment to stay attached");
      const commentCheck = res.checks.find((c) => c.label === "Inline comment anchors");
      assert(commentCheck?.preserved === true, "Expected inline comment check preserved=true");
      return "Paragraph edited cleanly while keeping 'monotonic lastSyncId' comment attached";
    },
  },
  {
    id: "crdt-14",
    category: "crdt-roundtrip",
    name: "Removing quoted phrase accurately detaches inline comment anchor",
    run: () => {
      const store = LinearCrdtStore.createSeeded();
      const patch = [
        "@@ ## Sync Guarantees",
        " ",
        "-Clients cache workspace entities in IndexedDB and reconcile deltas via monotonic lastSyncId.",
        "+Clients cache workspace entities in IndexedDB and reconcile deltas via opaque cursor tokens.",
      ].join("\n");
      const res = store.simulateEdit({ mode: "crdt_surgical_bridge", patchText: patch });
      assert(res.ok, `Edit failed: ${res.error}`);
      const cmt = res.after.comments.find((c) => c.id === SEEDED_COMMENT_ID);
      assert(cmt?.attached === false, "Expected comment to become detached when quoted phrase removed");
      const commentCheck = res.checks.find((c) => c.label === "Inline comment anchors");
      assert(commentCheck?.preserved === false, "Expected inline comment check preserved=false");
      return "Verified comment attachment accurately transitioned true -> false when quote deleted";
    },
  },

  // =========================================================================
  // 2. V4A PATCH ENGINE (12 cases)
  // =========================================================================
  {
    id: "v4a-01",
    category: "v4a-patch",
    name: "Strict mode accepts canonical Linear v4a patch (no trailing @@, space-prefixed blank)",
    run: () => {
      const md = LinearCrdtStore.createSeeded().getSnapshot().markdownMcp;
      const patch = EDIT_PRESETS.find((p) => p.id === "inline-comment-anchor-edit")!.patchText;
      const res = parseAndApplyV4aPatch(md, patch, { strictLinearMcp: true });
      assert(res.ok === true, `Expected strict mode accept, got: ${!res.ok ? res.error : ""}`);
      assert(res.hunksApplied === 1, "Expected 1 hunk applied");
      assert(res.nextMarkdown.includes("verify snapshot checksums"), "Expected updated text in output");
      return "Canonical v4a patch accepted cleanly under strictLinearMcp=true";
    },
  },
  {
    id: "v4a-02",
    category: "v4a-patch",
    name: "Strict mode rejects trailing '@@' anchor with live Invalid Anchor error",
    run: () => {
      const md = LinearCrdtStore.createSeeded().getSnapshot().markdownMcp;
      const patch = [
        "@@ ## Sync Guarantees @@",
        " ",
        "-Clients cache workspace entities in IndexedDB and reconcile deltas via monotonic lastSyncId.",
        "+Clients cache workspace entities in IndexedDB.",
      ].join("\n");
      const res = parseAndApplyV4aPatch(md, patch, { strictLinearMcp: true });
      assert(res.ok === false, "Expected strict mode to reject trailing @@");
      assert(
        res.error.includes("Invalid Anchor:") && res.error.includes("## Sync Guarantees @@"),
        `Unexpected strict error: ${res.error}`
      );
      return `Matched live MCP error: ${res.error}`;
    },
  },
  {
    id: "v4a-03",
    category: "v4a-patch",
    name: "Strict mode rejects unified-diff numeric header (@@ -1,4 +1,5 @@)",
    run: () => {
      const md = LinearCrdtStore.createSeeded().getSnapshot().markdownMcp;
      const patch = [
        "@@ -1,4 +1,4 @@",
        " ## Sync Guarantees",
        " ",
        "-Clients cache workspace entities in IndexedDB and reconcile deltas via monotonic lastSyncId.",
        "+Updated intro.",
      ].join("\n");
      const res = parseAndApplyV4aPatch(md, patch, { strictLinearMcp: true });
      assert(res.ok === false, "Expected strict mode to reject unified diff line range");
      assert(res.error.includes("Invalid Anchor:"), `Unexpected error: ${res.error}`);
      return `Rejected unified-diff range header cleanly: ${res.error}`;
    },
  },
  {
    id: "v4a-04",
    category: "v4a-patch",
    name: "Strict mode rejects unprefixed blank context line with Invalid Context error",
    run: () => {
      const md = LinearCrdtStore.createSeeded().getSnapshot().markdownMcp;
      const patch = [
        "@@ ## Sync Guarantees",
        "",
        "-Clients cache workspace entities in IndexedDB and reconcile deltas via monotonic lastSyncId.",
        "+Updated intro.",
      ].join("\n");
      const res = parseAndApplyV4aPatch(md, patch, { strictLinearMcp: true });
      assert(res.ok === false, "Expected strict mode to reject bare empty line inside hunk");
      assert(res.error.includes("Invalid Context 1:"), `Unexpected error: ${res.error}`);
      return `Rejected bare blank line cleanly: ${res.error}`;
    },
  },
  {
    id: "v4a-05",
    category: "v4a-patch",
    name: "Normalized mode strips trailing '@@' and records normalization note",
    run: () => {
      const md = LinearCrdtStore.createSeeded().getSnapshot().markdownMcp;
      const preset = EDIT_PRESETS.find((p) => p.id === "trailing-at-anchor-bug")!;
      const res = parseAndApplyV4aPatch(md, preset.patchText, { strictLinearMcp: false });
      assert(res.ok === true, `Expected normalized mode to succeed, got: ${!res.ok ? res.error : ""}`);
      assert(
        res.normalizedNotes.some((n) => n.includes("trailing '@@'")),
        `Expected trailing @@ normalization note, got ${JSON.stringify(res.normalizedNotes)}`
      );
      assert(res.nextMarkdown.includes("Reject stale mutations"), "Expected inserted bullet in output");
      return `Normalized trailing @@ and applied patch (${res.normalizedNotes.length} notes)`;
    },
  },
  {
    id: "v4a-06",
    category: "v4a-patch",
    name: "Normalized mode converts unprefixed blank lines to context lines",
    run: () => {
      const md = LinearCrdtStore.createSeeded().getSnapshot().markdownMcp;
      const patch = [
        "@@ ## Sync Guarantees",
        "",
        "-Clients cache workspace entities in IndexedDB and reconcile deltas via monotonic lastSyncId.",
        "+Clients cache workspace entities in IndexedDB with strict monotonic lastSyncId checks.",
      ].join("\n");
      const res = parseAndApplyV4aPatch(md, patch, { strictLinearMcp: false });
      assert(res.ok === true, `Expected normalized blank-line patch to succeed: ${!res.ok ? res.error : ""}`);
      assert(
        res.normalizedNotes.some((n) => n.includes("unprefixed blank line")),
        "Missing blank-line normalization note"
      );
      assert(res.nextMarkdown.includes("strict monotonic lastSyncId checks"), "Replacement text missing");
      return "Auto-converted bare empty line inside hunk to space-prefixed blank context";
    },
  },
  {
    id: "v4a-07",
    category: "v4a-patch",
    name: "Normalized mode strips *** Begin Patch / *** End Patch diff envelopes",
    run: () => {
      const md = LinearCrdtStore.createSeeded().getSnapshot().markdownMcp;
      const patch = [
        "*** Begin Patch",
        "*** Update File: sync-spec.md",
        "@@ -1,3 +1,3 @@ ## Sync Guarantees",
        " ",
        "-Clients cache workspace entities in IndexedDB and reconcile deltas via monotonic lastSyncId.",
        "+Clients cache entities locally via monotonic lastSyncId.",
        "*** End Patch",
      ].join("\n");
      const res = parseAndApplyV4aPatch(md, patch, { strictLinearMcp: false });
      assert(res.ok === true, `Expected wrapped patch to apply: ${!res.ok ? res.error : ""}`);
      assert(res.normalizedNotes.length >= 3, `Expected >=3 normalization notes, got ${res.normalizedNotes.length}`);
      assert(res.nextMarkdown.includes("Clients cache entities locally via monotonic lastSyncId."), "Patch not applied");
      return `Stripped envelope & range header (${res.normalizedNotes.length} normalizations)`;
    },
  },
  {
    id: "v4a-08",
    category: "v4a-patch",
    name: "Multi-hunk patch atomically updates bullet list and table rows",
    run: () => {
      const md = LinearCrdtStore.createSeeded().getSnapshot().markdownMcp;
      const preset = EDIT_PRESETS.find((p) => p.id === "surgical-table-and-bullet")!;
      const res = parseAndApplyV4aPatch(md, preset.patchText, { strictLinearMcp: false });
      assert(res.ok === true, `Multi-hunk patch failed: ${!res.ok ? res.error : ""}`);
      assert(res.hunksApplied === 2, `Expected 2 hunks, got ${res.hunksApplied}`);
      assert(res.nextMarkdown.includes("Verify Yjs colwidth parity"), "Hunk 1 missing");
      assert(res.nextMarkdown.includes("| Shadow Reconciler | Yjs CRDT | < 8ms |"), "Hunk 2 missing");
      return "Applied 2-hunk patch atomically across bullet list and Markdown table";
    },
  },
  {
    id: "v4a-09",
    category: "v4a-patch",
    name: "Anchor-repeated first context line matches cleanly without duplicating row",
    run: () => {
      const md = LinearCrdtStore.createSeeded().getSnapshot().markdownMcp;
      const patch = [
        "@@ | Offline Queue | IndexedDB | 0ms local |",
        " | Offline Queue | IndexedDB | 0ms local |",
        "+| Audit Log | ClickHouse | < 120ms |",
      ].join("\n");
      const res = parseAndApplyV4aPatch(md, patch, { strictLinearMcp: true });
      assert(res.ok === true, `Expected anchor-repeat patch to succeed: ${!res.ok ? res.error : ""}`);
      const occurrences = res.nextMarkdown.split("| Offline Queue | IndexedDB | 0ms local |").length - 1;
      assert(occurrences === 1, `Expected 1 occurrence of anchored row, got ${occurrences}`);
      assert(res.nextMarkdown.includes("| Audit Log | ClickHouse | < 120ms |"), "Inserted row missing");
      return "Matched anchor-repeated context line exactly once and inserted row below";
    },
  },
  {
    id: "v4a-10",
    category: "v4a-patch",
    name: "Pure-insertion hunk inserts lines directly below anchor",
    run: () => {
      const md = LinearCrdtStore.createSeeded().getSnapshot().markdownMcp;
      const patch = [
        "@@ | Offline Queue | IndexedDB | 0ms local |",
        "+| Presence Ephemeral | WebSockets | < 10ms |",
      ].join("\n");
      const res = parseAndApplyV4aPatch(md, patch, { strictLinearMcp: false });
      assert(res.ok === true, `Pure insertion failed: ${!res.ok ? res.error : ""}`);
      const lines = res.nextMarkdown.split("\n");
      const anchorPos = lines.indexOf("| Offline Queue | IndexedDB | 0ms local |");
      assert(anchorPos >= 0, "Anchor line missing");
      assert(
        lines[anchorPos + 1] === "| Presence Ephemeral | WebSockets | < 10ms |",
        `Expected inserted line at ${anchorPos + 1}, got ${lines[anchorPos + 1]}`
      );
      return "Inserted pure-addition hunk directly after anchored table row";
    },
  },
  {
    id: "v4a-11",
    category: "v4a-patch",
    name: "Non-existent anchor returns ok=false in both strict and normalized modes",
    run: () => {
      const md = LinearCrdtStore.createSeeded().getSnapshot().markdownMcp;
      const patch = ["@@ ## Nonexistent Section", "+New line"].join("\n");
      const strictRes = parseAndApplyV4aPatch(md, patch, { strictLinearMcp: true });
      const normRes = parseAndApplyV4aPatch(md, patch, { strictLinearMcp: false });
      assert(strictRes.ok === false && strictRes.error.includes("Invalid Anchor"), "Strict should fail on missing anchor");
      assert(normRes.ok === false && normRes.error.includes("Invalid Anchor"), "Normalized should fail on missing anchor");
      return "Both strict and normalized modes rejected missing anchor without no-oping";
    },
  },
  {
    id: "v4a-12",
    category: "v4a-patch",
    name: "mcp_patch_unassisted leaves Y.Doc unchanged when strict validation fails",
    run: () => {
      const store = LinearCrdtStore.createSeeded();
      const preset = EDIT_PRESETS.find((p) => p.id === "trailing-at-anchor-bug")!;
      const res = store.simulateEdit({
        mode: "mcp_patch_unassisted",
        patchText: preset.patchText,
      });
      assert(res.ok === false, "Expected mcp_patch_unassisted to reject trailing @@ preset");
      assert(res.appliedHunks === 0, "Expected 0 applied hunks");
      assert(
        res.before.markdownMcp === res.after.markdownMcp &&
          res.before.yjsByteLength === res.after.yjsByteLength,
        "Y.Doc was modified despite failed strict patch"
      );
      return `Rejected patch cleanly with unchanged Y.Doc (${res.after.yjsByteLength} B)`;
    },
  },

  // =========================================================================
  // 3. MCP PROGRESSIVE SKILL ROUTER (12 cases)
  // =========================================================================
  {
    id: "mcp-01",
    category: "mcp-router",
    name: "auditMcpCatalog reports exact live Linear MCP baseline metrics",
    run: () => {
      const audit = auditMcpCatalog();
      assert(audit.totalTools === 138, `Expected 138 tools, got ${audit.totalTools}`);
      assert(audit.totalBytes === 520564, `Expected 520564 bytes, got ${audit.totalBytes}`);
      assert(audit.misclassifiedTools.length === 36, `Expected 36 misclassified creates, got ${audit.misclassifiedTools.length}`);
      assert(audit.danglingRichTextTools.length === 7, `Expected 7 rich-text refs, got ${audit.danglingRichTextTools.length}`);
      assert(audit.danglingInstructionTools.includes("GetCodeWidgetGuide"), "Missing GetCodeWidgetGuide dangling ref");
      return "Verified 138 tools, 520,564 B, 36 misclassified creates, 7 rich-text refs, 1 dangling instruction";
    },
  },
  {
    id: "mcp-02",
    category: "mcp-router",
    name: "topHeaviest identifies CreateAutomation and EditAutomation as top 2 schema hogs",
    run: () => {
      const audit = auditMcpCatalog();
      assert(audit.topHeaviest[0]?.name === "CreateAutomation", `Expected #1 CreateAutomation, got ${audit.topHeaviest[0]?.name}`);
      assert(audit.topHeaviest[1]?.name === "EditAutomation", `Expected #2 EditAutomation, got ${audit.topHeaviest[1]?.name}`);
      const top2Bytes = audit.topHeaviest[0].bytes + audit.topHeaviest[1].bytes;
      assert(top2Bytes === 92845, `Expected top 2 = 92845 B, got ${top2Bytes}`);
      return "CreateAutomation (47,397 B) + EditAutomation (45,448 B) = 92,845 B (17.8% of catalog)";
    },
  },
  {
    id: "mcp-03",
    category: "mcp-router",
    name: "routeMcpPrompt always mounts search-and-retrieve core tools",
    run: () => {
      const res = routeMcpPrompt("xyzzy unrecognized query");
      assert(res.selectedSkills[0] === "search-and-retrieve", "Core skill must always be mounted first");
      const names = res.loadedTools.map((t) => t.name);
      assert(
        names.includes("SearchEntities") &&
          names.includes("RetrieveEntities") &&
          names.includes("DescribeEntityTypes"),
        "Missing core search-and-retrieve tools"
      );
      return "Core tools mounted first for prompt prefix-cache stability";
    },
  },
  {
    id: "mcp-04",
    category: "mcp-router",
    name: "Empty prompt falls back sensibly to issues + documents with >75% reduction",
    run: () => {
      const res = routeMcpPrompt("");
      assert(
        JSON.stringify(res.selectedSkills) === JSON.stringify(["search-and-retrieve", "issues", "documents"]),
        `Unexpected fallback skills: ${JSON.stringify(res.selectedSkills)}`
      );
      assert(res.reductionPct > 75, `Expected >75% reduction, got ${res.reductionPct}%`);
      return `Fallback mounted [${res.selectedSkills.join(", ")}] saving ${res.reductionPct}%`;
    },
  },
  {
    id: "mcp-05",
    category: "mcp-router",
    name: "Label cleanup preset mounts issue-labels only with >90% context reduction",
    run: () => {
      const preset = MCP_ROUTER_PRESETS.find((p) => p.id === "label-cleanup")!;
      const res = routeMcpPrompt(preset.prompt);
      assert(res.selectedSkills.includes("issue-labels"), "Expected issue-labels skill");
      assert(!res.selectedSkills.includes("automations"), "Should not mount automations");
      assert(res.reductionPct > 90, `Expected >90% reduction, got ${res.reductionPct}%`);
      return `Mounted [${res.selectedSkills.join(", ")}] (${res.loadedBytes} B, ${res.reductionPct}% reduction)`;
    },
  },
  {
    id: "mcp-06",
    category: "mcp-router",
    name: "PR review criteria preset mounts review skills without injecting rich-text guide",
    run: () => {
      const preset = MCP_ROUTER_PRESETS.find((p) => p.id === "pr-review-criteria")!;
      const res = routeMcpPrompt(preset.prompt);
      assert(res.selectedSkills.includes("review-criteria"), "Expected review-criteria");
      assert(res.selectedSkills.includes("code-review"), "Expected code-review");
      assert(res.injectedGuides.length === 0, "Should not inject rich-text guide when no loaded tool needs it");
      assert(res.reductionPct > 90, `Expected >90% reduction, got ${res.reductionPct}%`);
      return `Mounted [${res.selectedSkills.join(", ")}] with 0 extra guides and ${res.reductionPct}% savings`;
    },
  },
  {
    id: "mcp-07",
    category: "mcp-router",
    name: "Triage + spec preset injects rich-text-editing guide for UpdateIssue & UpdateDocument",
    run: () => {
      const preset = MCP_ROUTER_PRESETS.find((p) => p.id === "triage-and-spec")!;
      const res = routeMcpPrompt(preset.prompt);
      assert(res.selectedSkills.includes("issues"), "Expected issues skill");
      assert(res.selectedSkills.includes("documents"), "Expected documents skill");
      assert(
        res.injectedGuides.some((g) => g.name === "rich-text-editing" && g.bytes > 500),
        "Expected rich-text-editing guide injection"
      );
      return `Injected rich-text-editing guide (${res.injectedGuides[0].bytes} B) for UpdateIssue & UpdateDocument`;
    },
  },
  {
    id: "mcp-08",
    category: "mcp-router",
    name: "injectRichTextGuide: false suppresses rich-text guide injection",
    run: () => {
      const preset = MCP_ROUTER_PRESETS.find((p) => p.id === "triage-and-spec")!;
      const res = routeMcpPrompt(preset.prompt, { injectRichTextGuide: false });
      assert(res.injectedGuides.length === 0, "Expected 0 injected guides when disabled");
      return "Guide injection cleanly suppressed when injectRichTextGuide=false";
    },
  },
  {
    id: "mcp-09",
    category: "mcp-router",
    name: "fixAnnotations reclassifies additive creates while keeping deletes destructive",
    run: () => {
      const preset = MCP_ROUTER_PRESETS.find((p) => p.id === "triage-and-spec")!;
      const res = routeMcpPrompt(preset.prompt, { fixAnnotations: true });
      const createIssue = res.loadedTools.find((t) => t.name === "CreateIssue");
      const createDoc = res.loadedTools.find((t) => t.name === "CreateDocument");
      const deleteIssue = res.loadedTools.find((t) => t.name === "DeleteIssue");
      const deleteDoc = res.loadedTools.find((t) => t.name === "DeleteDocument");
      assert(createIssue?.destructiveHint === false, "CreateIssue must be destructiveHint=false");
      assert(createDoc?.destructiveHint === false, "CreateDocument must be destructiveHint=false");
      assert(deleteIssue?.destructiveHint === true, "DeleteIssue must stay destructiveHint=true");
      assert(deleteDoc?.destructiveHint === true, "DeleteDocument must stay destructiveHint=true");
      assert(res.correctedAnnotationsCount > 0, "Expected correctedAnnotationsCount > 0");
      return `Corrected ${res.correctedAnnotationsCount} tool annotations while keeping Delete* destructive`;
    },
  },
  {
    id: "mcp-10",
    category: "mcp-router",
    name: "fixAnnotations: false preserves raw upstream destructiveHint=true on creates",
    run: () => {
      const preset = MCP_ROUTER_PRESETS.find((p) => p.id === "triage-and-spec")!;
      const res = routeMcpPrompt(preset.prompt, { fixAnnotations: false });
      const createIssue = res.loadedTools.find((t) => t.name === "CreateIssue");
      assert(createIssue?.destructiveHint === true, "Expected raw upstream destructiveHint=true");
      assert(res.correctedAnnotationsCount === 0, `Expected 0 corrections, got ${res.correctedAnnotationsCount}`);
      return "Preserved raw upstream annotations when fixAnnotations=false";
    },
  },
  {
    id: "mcp-11",
    category: "mcp-router",
    name: "RICH_TEXT_EDITING_SKILL_GUIDE documents full v4a grammar & extended Markdown",
    run: () => {
      const requiredTokens = [
        "trailing `@@`",
        "single space",
        "<!-- linear:table-colwidths:",
        "+++",
        ">>>",
        "> [!NOTE]",
        "<linear-highlight",
        "<linear-date",
      ];
      for (const token of requiredTokens) {
        assert(
          RICH_TEXT_EDITING_SKILL_GUIDE.includes(token),
          `Guide missing required syntax documentation: ${token}`
        );
      }
      return `Verified all ${requiredTokens.length} canonical v4a & extended Markdown markers in guide`;
    },
  },
  {
    id: "mcp-12",
    category: "mcp-router",
    name: "normalizeRetrieveEntitiesPayload maps Document.body -> content without dropping body",
    run: () => {
      const doc = {
        id: "doc-1",
        type: "Document",
        title: "Sync Spec",
        body: "## Sync Guarantees",
      };
      const normDoc = normalizeRetrieveEntitiesPayload(doc);
      assert(normDoc.content === "## Sync Guarantees", "Expected content mirrored from body");
      assert(normDoc.body === "## Sync Guarantees", "Expected original body preserved");

      const issue = {
        id: "iss-1",
        type: "Issue",
        title: "Bug",
        description: "Repro",
      };
      const normIssue = normalizeRetrieveEntitiesPayload(issue);
      assert(normIssue.content === undefined, "Non-Document entity should not gain content field");
      return "Normalized Document.body -> content while preserving body and leaving Issue intact";
    },
  },

  // =========================================================================
  // 4. SDK PAGINATION #1361 (10 cases)
  // =========================================================================
  {
    id: "sdk-01",
    category: "sdk-pagination",
    name: "empty-final-page (#1361) reproduces BuggyConnection endCursor regression",
    run: () => {
      const cmp = runPaginationScenario("empty-final-page");
      assert(
        cmp.buggyFinalEndCursor === "c_001",
        `Expected buggy endCursor to regress to startCursor 'c_001', got ${cmp.buggyFinalEndCursor}`
      );
      assert(cmp.buggySteps[2].cursorRegressed === true, "Expected step 2 flagged cursorRegressed=true");
      return "BuggyConnection regressed endCursor c_004 -> c_001 on empty final page";
    },
  },
  {
    id: "sdk-02",
    category: "sdk-pagination",
    name: "empty-final-page (#1361) preserves endCursor in PatchedConnection",
    run: () => {
      const cmp = runPaginationScenario("empty-final-page");
      assert(
        cmp.patchedFinalEndCursor === "c_004",
        `Expected patched endCursor 'c_004', got ${cmp.patchedFinalEndCursor}`
      );
      assert(cmp.patchedSteps.every((s) => !s.cursorRegressed), "Patched steps must have zero regressions");
      assert(cmp.regressionDetected === true, "Expected comparison regressionDetected=true");
      return "PatchedConnection preserved endCursor 'c_004' across empty final page";
    },
  },
  {
    id: "sdk-03",
    category: "sdk-pagination",
    name: "empty-first-page initializes startCursor and prevents null endCursor wipe",
    run: () => {
      const cmp = runPaginationScenario("empty-first-page");
      assert(cmp.buggySteps[1].startCursor === null, "Buggy should leave startCursor null");
      assert(cmp.buggyFinalEndCursor === null, "Buggy should wipe final endCursor to null");
      assert(cmp.patchedSteps[1].startCursor === "c_010", "Patched should initialize startCursor to c_010");
      assert(cmp.patchedFinalEndCursor === "c_011", "Patched should preserve final endCursor c_011");
      assert(cmp.regressionDetected === true, "Expected regressionDetected=true");
      return "PatchedConnection initialized startCursor 'c_010' and preserved endCursor 'c_011'";
    },
  },
  {
    id: "sdk-04",
    category: "sdk-pagination",
    name: "double-empty-tail proves infinite-loop hazard (buggy re-sends regressed cursor)",
    run: () => {
      const cmp = runPaginationScenario("double-empty-tail");
      assert(
        cmp.buggySteps[2].sentAfter === "c_020",
        `Expected buggy step 3 to re-send regressed startCursor 'c_020', got ${cmp.buggySteps[2].sentAfter}`
      );
      assert(
        cmp.patchedSteps[2].sentAfter === "c_021",
        `Expected patched step 3 to send 'c_021', got ${cmp.patchedSteps[2].sentAfter}`
      );
      assert(cmp.patchedFinalEndCursor === "c_021", "Expected patched final endCursor 'c_021'");
      return "Buggy sent regressed after='c_020'; Patched cleanly sent after='c_021'";
    },
  },
  {
    id: "sdk-05",
    category: "sdk-pagination",
    name: "healthy-multipage control matches identically with zero regressions",
    run: () => {
      const cmp = runPaginationScenario("healthy-multipage");
      assert(cmp.regressionDetected === false, "Healthy multipage must not report regression");
      assert(cmp.buggyFinalEndCursor === "c_034" && cmp.patchedFinalEndCursor === "c_034", "Final endCursor mismatch");
      assert(cmp.patchedSteps[2].nodes.length === 5, "Expected 5 accumulated nodes");
      return "Control scenario matched identically across 3 populated pages (5 nodes, endCursor c_034)";
    },
  },
  {
    id: "sdk-06",
    category: "sdk-pagination",
    name: "Backward fetchPrevious (_prependPageInfo) reproduces symmetric bug & verifies fix",
    run: () => {
      const initial = {
        label: "Page 2",
        nodes: ["ROB-3", "ROB-4"],
        startCursor: "c_003",
        endCursor: "c_004",
        hasNextPage: false,
        hasPreviousPage: true,
      };
      const emptyPrev = {
        label: "Empty prev",
        nodes: [],
        startCursor: null,
        endCursor: null,
        hasNextPage: true,
        hasPreviousPage: false,
      };
      const buggy = new BuggyConnection(initial);
      const patched = new PatchedConnection(initial);
      buggy.fetchPrevious(emptyPrev);
      patched.fetchPrevious(emptyPrev);
      assert(
        buggy.pageInfo.startCursor === "c_004",
        `Expected buggy startCursor to regress to endCursor 'c_004', got ${buggy.pageInfo.startCursor}`
      );
      assert(
        patched.pageInfo.startCursor === "c_003",
        `Expected patched startCursor to stay 'c_003', got ${patched.pageInfo.startCursor}`
      );
      return "Verified symmetric _prependPageInfo bug (c_003 -> c_004) and patch preservation";
    },
  },
  {
    id: "sdk-07",
    category: "sdk-pagination",
    name: "PatchedConnection.fetchPrevious initializes endCursor when initial page is empty",
    run: () => {
      const emptyInit = {
        label: "Empty initial",
        nodes: [],
        startCursor: null,
        endCursor: null,
        hasNextPage: false,
        hasPreviousPage: true,
      };
      const prevPopulated = {
        label: "Prev populated",
        nodes: ["ROB-8", "ROB-9"],
        startCursor: "c_008",
        endCursor: "c_009",
        hasNextPage: true,
        hasPreviousPage: false,
      };
      const patched = new PatchedConnection(emptyInit);
      patched.fetchPrevious(prevPopulated);
      assert(patched.pageInfo.startCursor === "c_008", "Expected startCursor c_008");
      assert(patched.pageInfo.endCursor === "c_009", "Expected initialized endCursor c_009");
      return "Initialized endCursor 'c_009' from prepended page after empty initial slice";
    },
  },
  {
    id: "sdk-08",
    category: "sdk-pagination",
    name: "Node ordering stays intact across mixed forward and backward pagination",
    run: () => {
      const conn = new PatchedConnection({
        label: "Middle",
        nodes: ["N2", "N3"],
        startCursor: "c2",
        endCursor: "c3",
        hasNextPage: true,
        hasPreviousPage: true,
      });
      conn.fetchNext({
        label: "Right",
        nodes: ["N4"],
        startCursor: "c4",
        endCursor: "c4",
        hasNextPage: false,
        hasPreviousPage: true,
      });
      conn.fetchPrevious({
        label: "Left",
        nodes: ["N1"],
        startCursor: "c1",
        endCursor: "c1",
        hasNextPage: true,
        hasPreviousPage: false,
      });
      conn.fetchNext({
        label: "Empty right",
        nodes: [],
        startCursor: null,
        endCursor: null,
        hasNextPage: false,
        hasPreviousPage: true,
      });
      assert(JSON.stringify(conn.nodes) === JSON.stringify(["N1", "N2", "N3", "N4"]), "Node order corrupted");
      assert(conn.pageInfo.startCursor === "c1" && conn.pageInfo.endCursor === "c4", "Cursor window mismatch");
      return "Maintained [N1,N2,N3,N4] order and [c1..c4] cursor bounds across bidirectional fetches";
    },
  },
  {
    id: "sdk-09",
    category: "sdk-pagination",
    name: "runPaginationScenario throws cleanly on unknown scenario ID",
    run: () => {
      let threw = false;
      try {
        runPaginationScenario("does-not-exist");
      } catch (err) {
        threw = err instanceof Error && err.message.includes("Unknown SDK pagination scenario");
      }
      assert(threw, "Expected descriptive Error for unknown scenario ID");
      return "Unknown scenario ID cleanly threw descriptive Error";
    },
  },
  {
    id: "sdk-10",
    category: "sdk-pagination",
    name: "UPSTREAM_SDK_PATCH_DIFF targets print-connection.ts and fixes both helpers",
    run: () => {
      assert(
        UPSTREAM_SDK_PATCH_DIFF.includes("packages/codegen-sdk/src/print-connection.ts"),
        "Diff missing target path"
      );
      assert(
        UPSTREAM_SDK_PATCH_DIFF.includes("+      endCursor: pageInfo?.endCursor ?? this.pageInfo.endCursor,"),
        "Diff missing _appendPageInfo endCursor fix"
      );
      assert(
        UPSTREAM_SDK_PATCH_DIFF.includes("+      startCursor: pageInfo?.startCursor ?? this.pageInfo.startCursor,"),
        "Diff missing _prependPageInfo startCursor fix"
      );
      return "Verified unified diff targets print-connection.ts and patches both _appendPageInfo and _prependPageInfo";
    },
  },
];

export function runAllEvals(): EvalSuiteReport {
  const suiteStart = nowMs();
  const results: EvalCaseResult[] = [];
  const byCategory: Record<EvalCategory, { total: number; passed: number }> = {
    "crdt-roundtrip": { total: 0, passed: 0 },
    "v4a-patch": { total: 0, passed: 0 },
    "mcp-router": { total: 0, passed: 0 },
    "sdk-pagination": { total: 0, passed: 0 },
  };

  for (const spec of EVAL_SPECS) {
    const t0 = nowMs();
    let passed = false;
    let detail = "";
    try {
      detail = spec.run();
      passed = true;
    } catch (err) {
      passed = false;
      detail = err instanceof Error ? err.message : String(err);
    }
    const durationMs = Number(Math.max(0.01, nowMs() - t0).toFixed(2));
    results.push({
      id: spec.id,
      category: spec.category,
      name: spec.name,
      passed,
      durationMs,
      detail,
    });
    byCategory[spec.category].total += 1;
    if (passed) {
      byCategory[spec.category].passed += 1;
    }
  }

  const passedCount = results.filter((r) => r.passed).length;
  const totalDurationMs = Number(Math.max(0.1, nowMs() - suiteStart).toFixed(2));

  return {
    total: results.length,
    passed: passedCount,
    failed: results.length - passedCount,
    totalDurationMs,
    byCategory,
    results,
  };
}
