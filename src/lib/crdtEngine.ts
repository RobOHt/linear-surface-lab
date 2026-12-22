import * as Y from "yjs";
import type {
  ActorType,
  AttributionMeta,
  BulletListBlock,
  CodeBlock,
  CollapsibleBlock,
  CrdtDocSnapshot,
  DocBlock,
  EditDiffCheck,
  EditMode,
  EditSimulationRequest,
  EditSimulationResult,
  HeadingBlock,
  InlineCommentAnchor,
  ParagraphBlock,
  TableBlock,
} from "./contracts";

export const SEEDED_DOC_TITLE = "Sync Engine & Agent Spec";
export const SEEDED_HEADING_ID = "830a26c7-2591-459a-8b34-d5e6f0033d46";
export const SEEDED_CODE_BLOCK_ID = "cfe0733c-89c8-4d9e-8a32-772791515735";
export const SEEDED_COLLAPSIBLE_ID = "828e689b-224f-41d1-a40d-8a205db3953b";
export const SEEDED_COMMENT_ID = "ac941050-b5f6-4605-8a0f-97b576f4c5cf";
export const SEEDED_TABLE_COLWIDTHS = [197, 223, 264] as const;

const DEFAULT_USER_ID = "usr_robin";

const BASE64_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function uint8ToBase64(bytes: Uint8Array): string {
  let out = "";
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i] ?? 0;
    const b1 = i + 1 < len ? (bytes[i + 1] ?? 0) : 0;
    const b2 = i + 2 < len ? (bytes[i + 2] ?? 0) : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += BASE64_ALPHABET[(triplet >> 18) & 0x3f];
    out += BASE64_ALPHABET[(triplet >> 12) & 0x3f];
    out += i + 1 < len ? BASE64_ALPHABET[(triplet >> 6) & 0x3f] : "=";
    out += i + 2 < len ? BASE64_ALPHABET[triplet & 0x3f] : "=";
  }
  return out;
}

interface StoredCommentRecord {
  id: string;
  quote: string;
  body: string;
  author: string;
  createdAt: string;
  resolved: boolean;
}

interface StoredAgentEditRecord {
  id: string;
  timestamp: string;
  actorUserId: string;
  mode: EditMode | "seeded";
  hunksApplied: number;
  summary: string;
  touchedBlockIds: string[];
}

// --- v4a Patch Parser & Applier ---

export type V4aPatchResult =
  | {
      ok: true;
      nextMarkdown: string;
      hunksApplied: number;
      normalizedNotes: string[];
    }
  | {
      ok: false;
      error: string;
    };

interface ParsedHunkLine {
  op: " " | "+" | "-";
  text: string;
}

interface ParsedHunk {
  index: number;
  rawHeader: string;
  anchor: string;
  lines: ParsedHunkLine[];
}

function normalizeNewlines(input: string): string {
  return input.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

function findAnchorIndex(
  docLines: string[],
  anchor: string,
  startFrom: number
): number {
  if (!anchor) return startFrom;
  // Exact trimmed match first from startFrom, then from top
  for (let i = startFrom; i < docLines.length; i++) {
    if (docLines[i] === anchor || docLines[i].trim() === anchor.trim()) {
      return i;
    }
  }
  for (let i = 0; i < startFrom; i++) {
    if (docLines[i] === anchor || docLines[i].trim() === anchor.trim()) {
      return i;
    }
  }
  // Substring match fallback
  for (let i = startFrom; i < docLines.length; i++) {
    if (docLines[i].includes(anchor)) {
      return i;
    }
  }
  for (let i = 0; i < startFrom; i++) {
    if (docLines[i].includes(anchor)) {
      return i;
    }
  }
  return -1;
}

function matchBlockAt(
  docLines: string[],
  expected: string[],
  startIdx: number,
  strict: boolean
): { start: number; end: number } | null {
  if (expected.length === 0) {
    return { start: startIdx, end: startIdx };
  }
  // Pass 1: exact verbatim line-by-line match
  for (let i = startIdx; i <= docLines.length - expected.length; i++) {
    let matched = true;
    for (let j = 0; j < expected.length; j++) {
      if (docLines[i + j] !== expected[j]) {
        matched = false;
        break;
      }
    }
    if (matched) {
      return { start: i, end: i + expected.length };
    }
  }

  if (strict) {
    return null;
  }

  // Pass 2 (normalized mode only): trim-end match
  for (let i = startIdx; i <= docLines.length - expected.length; i++) {
    let matched = true;
    for (let j = 0; j < expected.length; j++) {
      if (docLines[i + j].trimEnd() !== expected[j].trimEnd()) {
        matched = false;
        break;
      }
    }
    if (matched) {
      return { start: i, end: i + expected.length };
    }
  }

  // Pass 3 (normalized mode only): ignore leading/extra blank context lines in expected
  const nonBlankExpected = expected.filter((l) => l.trim().length > 0);
  if (nonBlankExpected.length > 0 && nonBlankExpected.length < expected.length) {
    for (let i = startIdx; i < docLines.length; i++) {
      if (docLines[i].trimEnd() !== nonBlankExpected[0].trimEnd()) continue;
      let docCursor = i;
      let expCursor = 0;
      let ok = true;
      while (expCursor < nonBlankExpected.length) {
        while (docCursor < docLines.length && docLines[docCursor].trim() === "") {
          docCursor++;
        }
        if (
          docCursor >= docLines.length ||
          docLines[docCursor].trimEnd() !== nonBlankExpected[expCursor].trimEnd()
        ) {
          ok = false;
          break;
        }
        docCursor++;
        expCursor++;
      }
      if (ok) {
        return { start: i, end: docCursor };
      }
    }
  }

  return null;
}

export function parseAndApplyV4aPatch(
  markdown: string,
  patchText: string,
  options?: { strictLinearMcp?: boolean }
): V4aPatchResult {
  const strict = options?.strictLinearMcp === true;
  const normalizedNotes: string[] = [];

  const cleanPatch = normalizeNewlines(patchText).replace(/\n+$/, "");
  if (!cleanPatch.trim()) {
    return {
      ok: false,
      error: "Content operation 1 (patch) could not be applied: Empty patch.",
    };
  }

  const rawLines = cleanPatch.split("\n");
  const filteredLines: string[] = [];
  for (const line of rawLines) {
    if (
      line.startsWith("*** Begin Patch") ||
      line.startsWith("*** End Patch") ||
      line.startsWith("*** Update File:") ||
      line.startsWith("--- ") ||
      line.startsWith("+++ b/")
    ) {
      if (strict) {
        return {
          ok: false,
          error: `Content operation 1 (patch) could not be applied: Unexpected diff envelope line: "${line}"`,
        };
      }
      normalizedNotes.push(`Stripped diff envelope line "${line}"`);
      continue;
    }
    filteredLines.push(line);
  }

  const hunks: ParsedHunk[] = [];
  let currentHunk: ParsedHunk | null = null;

  for (let i = 0; i < filteredLines.length; i++) {
    const line = filteredLines[i];
    if (line === "@@" || line.startsWith("@@ ")) {
      if (currentHunk) {
        hunks.push(currentHunk);
      }
      const rawAnchorPart = line === "@@" ? "" : line.slice(3);
      let anchor = rawAnchorPart;

      if (strict) {
        // Live Linear MCP passes everything after "@@ " literally as the anchor string!
        if (/^-\d+(?:,\d+)?\s+\+\d+(?:,\d+)?\s*@@/.test(rawAnchorPart.trim())) {
          return {
            ok: false,
            error: `Content operation 1 (patch) could not be applied: Invalid Anchor: "${rawAnchorPart}"`,
          };
        }
        if (/\s@@\s*$/.test(rawAnchorPart)) {
          return {
            ok: false,
            error: `Content operation 1 (patch) could not be applied: Invalid Anchor: "${rawAnchorPart}"`,
          };
        }
      } else {
        // Normalized mode: clean unified-diff ranges and trailing @@
        const rangeMatch = rawAnchorPart.match(
          /^-\d+(?:,\d+)?\s+\+\d+(?:,\d+)?\s*@@\s*(.*)$/
        );
        if (rangeMatch) {
          anchor = rangeMatch[1].trim();
          normalizedNotes.push(
            `Normalized unified-diff range header "${line}" to v4a anchor "${anchor || "(anonymous)"}"`
          );
        } else if (/\s@@\s*$/.test(rawAnchorPart)) {
          anchor = rawAnchorPart.replace(/\s+@@\s*$/, "").trim();
          normalizedNotes.push(
            `Stripped trailing '@@' from hunk header "${line}" -> "${anchor}"`
          );
        }
      }

      currentHunk = {
        index: hunks.length + 1,
        rawHeader: line,
        anchor,
        lines: [],
      };
      continue;
    }

    if (!currentHunk) {
      return {
        ok: false,
        error: `Content operation 1 (patch) could not be applied: Missing '@@' hunk header before "${line}"`,
      };
    }

    if (line.startsWith("+")) {
      currentHunk.lines.push({ op: "+", text: line.slice(1) });
    } else if (line.startsWith("-")) {
      currentHunk.lines.push({ op: "-", text: line.slice(1) });
    } else if (line.startsWith(" ")) {
      currentHunk.lines.push({ op: " ", text: line.slice(1) });
    } else if (line === "") {
      if (strict) {
        return {
          ok: false,
          error: `Content operation 1 (patch) could not be applied: Invalid Context ${currentHunk.index}: blank context line must begin with a leading space (" ")`,
        };
      }
      normalizedNotes.push(
        `Normalized unprefixed blank line inside hunk ${currentHunk.index} to space-prefixed context line`
      );
      currentHunk.lines.push({ op: " ", text: "" });
    } else {
      return {
        ok: false,
        error: `Content operation 1 (patch) could not be applied: Invalid Context ${currentHunk.index}: line missing ' ', '+', or '-' prefix ("${line}")`,
      };
    }
  }

  if (currentHunk) {
    hunks.push(currentHunk);
  }

  if (hunks.length === 0) {
    return {
      ok: false,
      error:
        "Content operation 1 (patch) could not be applied: No valid '@@' hunks found.",
    };
  }

  const docLines = normalizeNewlines(markdown).split("\n");
  let cursor = 0;

  for (const hunk of hunks) {
    const hasEdit = hunk.lines.some((l) => l.op === "+" || l.op === "-");
    if (!hasEdit) {
      return {
        ok: false,
        error: `Content operation 1 (patch) could not be applied: Hunk ${hunk.index} contains no '+' or '-' operations.`,
      };
    }

    let anchorIdx = -1;
    if (hunk.anchor.length > 0) {
      anchorIdx = findAnchorIndex(docLines, hunk.anchor, cursor);
      if (anchorIdx === -1) {
        return {
          ok: false,
          error: `Content operation 1 (patch) could not be applied: Invalid Anchor: "${hunk.anchor}"`,
        };
      }
    }

    const expectedLines = hunk.lines
      .filter((l) => l.op === " " || l.op === "-")
      .map((l) => l.text);

    // Pure insertion hunk (only '+' lines)
    if (expectedLines.length === 0) {
      const insertAt = anchorIdx >= 0 ? anchorIdx + 1 : docLines.length;
      const inserted = hunk.lines.map((l) => l.text);
      docLines.splice(insertAt, 0, ...inserted);
      cursor = insertAt + inserted.length;
      continue;
    }

    // Search starting at anchorIdx (inclusive, in case first context line repeats anchor), then from top if needed
    const searchStart = anchorIdx >= 0 ? anchorIdx : cursor;
    let match = matchBlockAt(docLines, expectedLines, searchStart, strict);

    if (!match && anchorIdx === -1 && cursor > 0) {
      match = matchBlockAt(docLines, expectedLines, 0, strict);
    }

    // In normalized mode, if a leading blank context line caused a mismatch right after anchor, try dropping leading blank context
    let effectiveHunkLines = hunk.lines;
    if (!match && !strict && hunk.lines[0]?.op === " " && hunk.lines[0].text === "") {
      const trimmedLines = hunk.lines.slice(1);
      const trimmedExpected = trimmedLines
        .filter((l) => l.op === " " || l.op === "-")
        .map((l) => l.text);
      const retry = matchBlockAt(docLines, trimmedExpected, searchStart, false);
      if (retry) {
        match = retry;
        effectiveHunkLines = trimmedLines;
        normalizedNotes.push(
          `Trimmed redundant leading blank context line in hunk ${hunk.index}`
        );
      }
    }

    if (!match) {
      return {
        ok: false,
        error: `Content operation 1 (patch) could not be applied: Invalid Context ${hunk.index}: could not match expected lines near "${hunk.anchor || expectedLines[0] || "start"}"`,
      };
    }

    // If strict mode and anchor was specified, ensure match starts at or right after anchor without skipping unmatched non-empty gap incorrectly
    // Build replacement slice
    const replacement: string[] = [];
    if (match.end - match.start === expectedLines.length) {
      for (const hl of effectiveHunkLines) {
        if (hl.op === " " || hl.op === "+") {
          replacement.push(hl.text);
        }
      }
    } else {
      // Tolerant blank-line match (normalized mode): walk matched slice preserving intermediate blank lines
      let docPos = match.start;
      for (const hl of effectiveHunkLines) {
        if (hl.op === "+") {
          replacement.push(hl.text);
        } else if (hl.op === " " && hl.text.trim() === "") {
          // Consume matching blank if present, otherwise emit
          if (docPos < match.end && docLines[docPos].trim() === "") {
            replacement.push(docLines[docPos]);
            docPos++;
          } else {
            replacement.push("");
          }
        } else {
          // Non-blank context or deletion
          while (docPos < match.end && docLines[docPos].trim() === "") {
            replacement.push(docLines[docPos]);
            docPos++;
          }
          if (hl.op === " ") {
            replacement.push(docPos < match.end ? docLines[docPos] : hl.text);
          }
          docPos++;
        }
      }
    }

    docLines.splice(match.start, match.end - match.start, ...replacement);
    cursor = match.start + replacement.length;
  }

  return {
    ok: true,
    nextMarkdown: docLines.join("\n"),
    hunksApplied: hunks.length,
    normalizedNotes,
  };
}

// --- Markdown Serialization & Parsing ---

function serializeBlocksToMarkdown(
  blocks: DocBlock[],
  includeColwidths: boolean
): string {
  const parts: string[] = [];

  for (const block of blocks) {
    switch (block.kind) {
      case "heading": {
        parts.push(`${"#".repeat(block.level)} ${block.text}`);
        break;
      }
      case "paragraph": {
        parts.push(block.text);
        break;
      }
      case "bullet_list": {
        const lines = block.items.map(
          (item) => `${"  ".repeat(item.indent)}- ${item.text}`
        );
        parts.push(lines.join("\n"));
        break;
      }
      case "table": {
        const lines: string[] = [];
        if (includeColwidths && block.colwidths.length > 0) {
          lines.push(
            `<!-- linear:table-colwidths:${block.colwidths.join(",")} -->`
          );
        }
        lines.push(`| ${block.headers.join(" | ")} |`);
        lines.push(`| ${block.headers.map(() => "---").join(" | ")} |`);
        for (const row of block.rows) {
          lines.push(`| ${row.cells.join(" | ")} |`);
        }
        parts.push(lines.join("\n"));
        break;
      }
      case "code_block": {
        parts.push(`\`\`\`${block.language}\n${block.code}\n\`\`\``);
        break;
      }
      case "collapsible": {
        parts.push(`+++ ${block.title}\n${block.body}\n+++`);
        break;
      }
    }
  }

  return parts.join("\n\n");
}

type ParsedBlock =
  | { kind: "heading"; level: 2 | 3; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "bullet_list"; items: { text: string; indent: 0 | 1 }[] }
  | {
      kind: "table";
      colwidths: number[];
      headers: string[];
      rows: string[][];
    }
  | { kind: "code_block"; language: string; code: string }
  | { kind: "collapsible"; title: string; body: string };

function splitTableRow(line: string): string[] {
  const trimmed = line.trim();
  const stripped = trimmed.replace(/^\|/, "").replace(/\|$/, "");
  return stripped.split("|").map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.startsWith("|")) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function parseColwidthsComment(line: string): number[] | null {
  const m = line
    .trim()
    .match(/^<!--\s*linear:table-colwidths:([0-9,\s]+)\s*-->$/);
  if (!m) return null;
  const widths = m[1]
    .split(",")
    .map((s) => Number.parseInt(s.trim(), 10))
    .filter((n) => Number.isFinite(n) && n > 0);
  return widths.length > 0 ? widths : null;
}

function parseMarkdownToBlocks(markdown: string): ParsedBlock[] {
  const lines = normalizeNewlines(markdown).split("\n");
  const blocks: ParsedBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i++;
      continue;
    }

    // 1. Optional colwidths directive followed by table
    const colwidthsFromComment = parseColwidthsComment(line);
    if (colwidthsFromComment && i + 2 < lines.length && lines[i + 1].trim().startsWith("|")) {
      i++;
      const headers = splitTableRow(lines[i]);
      i++;
      if (i < lines.length && isTableSeparatorLine(lines[i])) {
        i++;
      }
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push({
        kind: "table",
        colwidths: colwidthsFromComment,
        headers,
        rows,
      });
      continue;
    }

    // 2. Table without colwidths comment
    if (
      line.trim().startsWith("|") &&
      i + 1 < lines.length &&
      isTableSeparatorLine(lines[i + 1])
    ) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push({
        kind: "table",
        colwidths: [],
        headers,
        rows,
      });
      continue;
    }

    // 3. Heading
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const rawLevel = headingMatch[1].length;
      const level: 2 | 3 = rawLevel >= 3 ? 3 : 2;
      blocks.push({ kind: "heading", level, text: headingMatch[2].trim() });
      i++;
      continue;
    }

    // 4. Code block
    const codeMatch = line.match(/^```([a-zA-Z0-9_-]*)\s*$/);
    if (codeMatch) {
      const language = codeMatch[1] || "text";
      i++;
      const codeLines: string[] = [];
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && lines[i].startsWith("```")) {
        i++;
      }
      blocks.push({
        kind: "code_block",
        language,
        code: codeLines.join("\n"),
      });
      continue;
    }

    // 5. Collapsible section (+++ Title ... +++ or >>> Title ... >>>)
    const collapsibleMatch = line.match(/^(\+\+\+|>>>)\s+(.+)$/);
    if (collapsibleMatch) {
      const fence = collapsibleMatch[1];
      const title = collapsibleMatch[2].trim();
      i++;
      const bodyLines: string[] = [];
      while (i < lines.length && lines[i].trim() !== fence) {
        bodyLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && lines[i].trim() === fence) {
        i++;
      }
      blocks.push({
        kind: "collapsible",
        title,
        body: bodyLines.join("\n"),
      });
      continue;
    }

    // 6. Bullet list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: { text: string; indent: 0 | 1 }[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const m = lines[i].match(/^(\s*)[-*]\s+(.+)$/);
        if (m) {
          const indent: 0 | 1 = m[1].length >= 2 ? 1 : 0;
          items.push({ text: m[2], indent });
        }
        i++;
      }
      blocks.push({ kind: "bullet_list", items });
      continue;
    }

    // 7. Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !parseColwidthsComment(lines[i]) &&
      !/^#{1,3}\s+/.test(lines[i]) &&
      !lines[i].startsWith("```") &&
      !/^(\+\+\+|>>>)\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !(
        lines[i].trim().startsWith("|") &&
        i + 1 < lines.length &&
        isTableSeparatorLine(lines[i + 1])
      )
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push({ kind: "paragraph", text: paraLines.join("\n") });
  }

  return blocks;
}

// --- Yjs XmlElement Helpers ---

function readXmlText(el: Y.XmlElement): string {
  const out: string[] = [];
  for (const child of el.toArray()) {
    if (child instanceof Y.XmlText) {
      out.push(String(child.toString()));
    }
  }
  return out.join("");
}

function setXmlText(el: Y.XmlElement, nextText: string): void {
  if (el.doc !== null) {
    const existing = el.toArray();
    if (existing.length === 1 && existing[0] instanceof Y.XmlText) {
      const xmlText = existing[0];
      const prev = xmlText.toString();
      if (prev !== nextText) {
        xmlText.delete(0, prev.length);
        xmlText.insert(0, nextText);
      }
      return;
    }
    if (el.length > 0) {
      el.delete(0, el.length);
    }
  }
  const xmlText = new Y.XmlText();
  xmlText.insert(0, nextText);
  el.insert(0, [xmlText]);
}

function readAttribution(el: Y.XmlElement): AttributionMeta {
  const userId =
    typeof el.getAttribute("userId") === "string"
      ? (el.getAttribute("userId") as string)
      : DEFAULT_USER_ID;
  const rawActor = el.getAttribute("actorType");
  const actorType: ActorType =
    rawActor === "user_with_agent" ? "user_with_agent" : "user";
  return { userId, actorType };
}

function writeAttribution(el: Y.XmlElement, attr: AttributionMeta): void {
  el.setAttribute("userId", attr.userId);
  el.setAttribute("actorType", attr.actorType);
}

function readColwidthAttr(cellEl: Y.XmlElement): number | null {
  const raw = cellEl.getAttribute("colwidth");
  if (typeof raw === "string" && raw.length > 0) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

function writeColwidthAttr(cellEl: Y.XmlElement, width: number | null): void {
  if (width !== null && width > 0) {
    cellEl.setAttribute("colwidth", String(width));
  } else {
    cellEl.removeAttribute("colwidth");
  }
}

function createHeadingElement(block: HeadingBlock): Y.XmlElement {
  const el = new Y.XmlElement("heading");
  el.setAttribute("id", block.id);
  el.setAttribute("level", String(block.level));
  writeAttribution(el, block.attribution);
  setXmlText(el, block.text);
  return el;
}

function createParagraphElement(block: ParagraphBlock): Y.XmlElement {
  const el = new Y.XmlElement("paragraph");
  el.setAttribute("id", block.id);
  writeAttribution(el, block.attribution);
  setXmlText(el, block.text);
  return el;
}

function createListItemElement(item: {
  id: string;
  text: string;
  indent: 0 | 1;
  attribution: AttributionMeta;
}): Y.XmlElement {
  const el = new Y.XmlElement("list_item");
  el.setAttribute("id", item.id);
  el.setAttribute("indent", String(item.indent));
  writeAttribution(el, item.attribution);
  setXmlText(el, item.text);
  return el;
}

function createBulletListElement(block: BulletListBlock): Y.XmlElement {
  const el = new Y.XmlElement("bullet_list");
  el.setAttribute("id", block.id);
  el.insert(
    0,
    block.items.map((item) => createListItemElement(item))
  );
  return el;
}

function createTableHeaderRow(
  headers: string[],
  colwidths: number[]
): Y.XmlElement {
  const rowEl = new Y.XmlElement("table_row");
  rowEl.setAttribute("isHeader", "true");
  const cells = headers.map((header, idx) => {
    const th = new Y.XmlElement("table_header");
    writeColwidthAttr(th, colwidths[idx] ?? null);
    setXmlText(th, header);
    return th;
  });
  rowEl.insert(0, cells);
  return rowEl;
}

function createTableBodyRow(
  row: { id: string; cells: string[]; attribution: AttributionMeta },
  colwidths: number[]
): Y.XmlElement {
  const rowEl = new Y.XmlElement("table_row");
  rowEl.setAttribute("id", row.id);
  rowEl.setAttribute("isHeader", "false");
  writeAttribution(rowEl, row.attribution);
  const cells = row.cells.map((cellText, idx) => {
    const td = new Y.XmlElement("table_cell");
    writeColwidthAttr(td, colwidths[idx] ?? null);
    setXmlText(td, cellText);
    return td;
  });
  rowEl.insert(0, cells);
  return rowEl;
}

function createTableElement(block: TableBlock): Y.XmlElement {
  const el = new Y.XmlElement("table");
  el.setAttribute("id", block.id);
  const headerRow = createTableHeaderRow(block.headers, block.colwidths);
  const bodyRows = block.rows.map((r) =>
    createTableBodyRow(r, block.colwidths)
  );
  el.insert(0, [headerRow, ...bodyRows]);
  return el;
}

function createCodeBlockElement(block: CodeBlock): Y.XmlElement {
  const el = new Y.XmlElement("code_block");
  el.setAttribute("id", block.id);
  el.setAttribute("language", block.language);
  writeAttribution(el, block.attribution);
  setXmlText(el, block.code);
  return el;
}

function createCollapsibleElement(block: CollapsibleBlock): Y.XmlElement {
  const el = new Y.XmlElement("collapsible");
  el.setAttribute("id", block.id);
  el.setAttribute("title", block.title);
  el.setAttribute("open", block.open ? "true" : "false");
  writeAttribution(el, block.attribution);
  setXmlText(el, block.body);
  return el;
}

function readBlockFromElement(el: Y.XmlElement): DocBlock | null {
  const id =
    typeof el.getAttribute("id") === "string"
      ? (el.getAttribute("id") as string)
      : "unknown-block";

  switch (el.nodeName) {
    case "heading": {
      const rawLevel = el.getAttribute("level");
      const level: 2 | 3 = rawLevel === "3" ? 3 : 2;
      return {
        kind: "heading",
        id,
        level,
        text: readXmlText(el),
        attribution: readAttribution(el),
      };
    }
    case "paragraph": {
      return {
        kind: "paragraph",
        id,
        text: readXmlText(el),
        attribution: readAttribution(el),
      };
    }
    case "bullet_list": {
      const items: BulletListBlock["items"] = [];
      for (const child of el.toArray()) {
        if (child instanceof Y.XmlElement && child.nodeName === "list_item") {
          const itemId =
            typeof child.getAttribute("id") === "string"
              ? (child.getAttribute("id") as string)
              : `li-${items.length + 1}`;
          const rawIndent = child.getAttribute("indent");
          const indent: 0 | 1 = rawIndent === "1" ? 1 : 0;
          items.push({
            id: itemId,
            text: readXmlText(child),
            indent,
            attribution: readAttribution(child),
          });
        }
      }
      return { kind: "bullet_list", id, items };
    }
    case "table": {
      const headers: string[] = [];
      const colwidths: number[] = [];
      const rows: TableBlock["rows"] = [];

      for (const rowChild of el.toArray()) {
        if (
          !(rowChild instanceof Y.XmlElement) ||
          rowChild.nodeName !== "table_row"
        ) {
          continue;
        }
        const isHeader = rowChild.getAttribute("isHeader") === "true";
        if (isHeader) {
          for (const cell of rowChild.toArray()) {
            if (cell instanceof Y.XmlElement) {
              headers.push(readXmlText(cell));
              const w = readColwidthAttr(cell);
              if (w !== null) {
                colwidths.push(w);
              }
            }
          }
        } else {
          const rowId =
            typeof rowChild.getAttribute("id") === "string"
              ? (rowChild.getAttribute("id") as string)
              : `row-${rows.length + 1}`;
          const cells: string[] = [];
          for (const cell of rowChild.toArray()) {
            if (cell instanceof Y.XmlElement) {
              cells.push(readXmlText(cell));
            }
          }
          rows.push({
            id: rowId,
            cells,
            attribution: readAttribution(rowChild),
          });
        }
      }

      return {
        kind: "table",
        id,
        colwidths: colwidths.length === headers.length ? colwidths : [],
        headers,
        rows,
      };
    }
    case "code_block": {
      const language =
        typeof el.getAttribute("language") === "string"
          ? (el.getAttribute("language") as string)
          : "text";
      return {
        kind: "code_block",
        id,
        language,
        code: readXmlText(el),
        attribution: readAttribution(el),
      };
    }
    case "collapsible": {
      const title =
        typeof el.getAttribute("title") === "string"
          ? (el.getAttribute("title") as string)
          : "Section";
      const open = el.getAttribute("open") === "true";
      return {
        kind: "collapsible",
        id,
        title,
        body: readXmlText(el),
        open,
        attribution: readAttribution(el),
      };
    }
    default:
      return null;
  }
}

function collectDocumentPlainText(blocks: DocBlock[]): string {
  const parts: string[] = [];
  for (const b of blocks) {
    switch (b.kind) {
      case "heading":
        parts.push(b.text);
        break;
      case "paragraph":
        parts.push(b.text);
        break;
      case "bullet_list":
        for (const item of b.items) parts.push(item.text);
        break;
      case "table":
        parts.push(b.headers.join(" "));
        for (const row of b.rows) parts.push(row.cells.join(" "));
        break;
      case "code_block":
        parts.push(b.code);
        break;
      case "collapsible":
        parts.push(b.title, b.body);
        break;
    }
  }
  return parts.join("\n");
}

function countAgentAttributedNodes(blocks: DocBlock[]): number {
  let count = 0;
  for (const b of blocks) {
    if (b.kind === "bullet_list") {
      for (const item of b.items) {
        if (item.attribution.actorType === "user_with_agent") count++;
      }
    } else if (b.kind === "table") {
      for (const row of b.rows) {
        if (row.attribution.actorType === "user_with_agent") count++;
      }
    } else if (b.attribution.actorType === "user_with_agent") {
      count++;
    }
  }
  return count;
}

function collectPersistentBlockIds(blocks: DocBlock[]): string[] {
  const ids: string[] = [];
  for (const b of blocks) {
    if (
      b.kind === "heading" ||
      b.kind === "code_block" ||
      b.kind === "collapsible"
    ) {
      ids.push(b.id);
    }
  }
  return ids;
}

function wordOverlapScore(a: string, b: string): number {
  const aWords = new Set(
    a
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2)
  );
  const bWords = new Set(
    b
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2)
  );
  if (aWords.size === 0 || bWords.size === 0) return 0;
  let shared = 0;
  for (const w of aWords) {
    if (bWords.has(w)) shared++;
  }
  return shared / Math.max(aWords.size, bWords.size);
}

function formatColwidths(widths: number[] | null): string {
  return widths && widths.length > 0 ? widths.join(", ") : "null (wiped)";
}

// --- LinearCrdtStore ---

export class LinearCrdtStore {
  private readonly doc: Y.Doc;
  private idCounter: number;

  private constructor(doc: Y.Doc, idCounter = 1) {
    this.doc = doc;
    this.idCounter = idCounter;
  }

  static createSeeded(): LinearCrdtStore {
    const doc = new Y.Doc();
    const store = new LinearCrdtStore(doc, 100);

    const meta = doc.getMap<string>("meta");
    const fragment = doc.getXmlFragment("prosemirror");
    const comments = doc.getMap<StoredCommentRecord>("comments");
    const agentEdits = doc.getMap<StoredAgentEditRecord>("agentEdits");

    const humanAttr: AttributionMeta = {
      userId: DEFAULT_USER_ID,
      actorType: "user",
    };
    const agentAttr: AttributionMeta = {
      userId: DEFAULT_USER_ID,
      actorType: "user_with_agent",
    };

    const seededBlocks: DocBlock[] = [
      {
        kind: "heading",
        id: SEEDED_HEADING_ID,
        level: 2,
        text: "Sync Guarantees",
        attribution: humanAttr,
      },
      {
        kind: "paragraph",
        id: "p-sync-intro",
        text: "Clients cache workspace entities in IndexedDB and reconcile deltas via monotonic lastSyncId.",
        attribution: humanAttr,
      },
      {
        kind: "bullet_list",
        id: "bl-sync-guarantees",
        items: [
          {
            id: "li-1",
            text: "Optimistic mutations apply locally before network acknowledgement.",
            indent: 0,
            attribution: humanAttr,
          },
          {
            id: "li-2",
            text: "Server delta packets replay strictly in monotonic transaction order.",
            indent: 1,
            attribution: humanAttr,
          },
          {
            id: "li-3",
            text: "Validate shadow-mode results against the authoritative sync path before cutover.",
            indent: 1,
            attribution: agentAttr,
          },
        ],
      },
      {
        kind: "table",
        id: "tbl-subsystems",
        colwidths: [...SEEDED_TABLE_COLWIDTHS],
        headers: ["Subsystem", "Storage", "Latency Target"],
        rows: [
          {
            id: "row-1",
            cells: ["Delta Sync Head", "PostgreSQL", "< 50ms"],
            attribution: humanAttr,
          },
          {
            id: "row-2",
            cells: ["Delta Sync History", "turbopuffer", "flat p99"],
            attribution: humanAttr,
          },
          {
            id: "row-3",
            cells: ["Collaborative Docs", "ProseMirror", "< 16ms"],
            attribution: humanAttr,
          },
          {
            id: "row-4",
            cells: ["Offline Queue", "IndexedDB", "0ms local"],
            attribution: agentAttr,
          },
        ],
      },
      {
        kind: "code_block",
        id: SEEDED_CODE_BLOCK_ID,
        language: "typescript",
        code: [
          "export interface SyncDeltaPacket {",
          "  lastSyncId: number;",
          "  entities: Array<{ id: string; updatedAt: string }>;",
          "}",
        ].join("\n"),
        attribution: humanAttr,
      },
      {
        kind: "collapsible",
        id: SEEDED_COLLAPSIBLE_ID,
        title: "Replication Lag Edge Cases",
        body: "When read replicas lag behind primary commits, delta sync falls back to primary reads for affected workspace shards.",
        open: false,
        attribution: humanAttr,
      },
    ];

    doc.transact(() => {
      meta.set("title", SEEDED_DOC_TITLE);
      const elements = seededBlocks.map((block) =>
        store.createElementForBlock(block)
      );
      fragment.insert(0, elements);

      comments.set(SEEDED_COMMENT_ID, {
        id: SEEDED_COMMENT_ID,
        quote: "monotonic lastSyncId",
        body: "Confirm gap detection behavior when a client reconnects after >24h offline.",
        author: "Robin",
        createdAt: "2026-12-22T19:45:00Z",
        resolved: false,
      });

      agentEdits.set("seed-edit-1", {
        id: "seed-edit-1",
        timestamp: "2026-12-22T19:50:00Z",
        actorUserId: DEFAULT_USER_ID,
        mode: "seeded",
        hunksApplied: 1,
        summary: "Added shadow-mode validation bullet item",
        touchedBlockIds: ["li-3"],
      });

      agentEdits.set("seed-edit-2", {
        id: "seed-edit-2",
        timestamp: "2026-12-22T19:52:00Z",
        actorUserId: DEFAULT_USER_ID,
        mode: "seeded",
        hunksApplied: 1,
        summary: "Added Offline Queue row to Subsystems table",
        touchedBlockIds: ["row-4"],
      });
    }, "seed");

    return store;
  }

  private nextId(prefix: string): string {
    this.idCounter += 1;
    return `${prefix}-${this.idCounter}`;
  }

  private createElementForBlock(block: DocBlock): Y.XmlElement {
    switch (block.kind) {
      case "heading":
        return createHeadingElement(block);
      case "paragraph":
        return createParagraphElement(block);
      case "bullet_list":
        return createBulletListElement(block);
      case "table":
        return createTableElement(block);
      case "code_block":
        return createCodeBlockElement(block);
      case "collapsible":
        return createCollapsibleElement(block);
    }
  }

  encodeStateAsUpdate(): Uint8Array {
    return Y.encodeStateAsUpdate(this.doc);
  }

  clone(): LinearCrdtStore {
    const nextDoc = new Y.Doc();
    const update = Y.encodeStateAsUpdate(this.doc);
    Y.applyUpdate(nextDoc, update);
    return new LinearCrdtStore(nextDoc, this.idCounter);
  }

  getSnapshot(): CrdtDocSnapshot {
    const meta = this.doc.getMap<string>("meta");
    const fragment = this.doc.getXmlFragment("prosemirror");
    const commentsMap = this.doc.getMap<StoredCommentRecord>("comments");
    const agentEditsMap = this.doc.getMap<StoredAgentEditRecord>("agentEdits");

    const title = meta.get("title") ?? SEEDED_DOC_TITLE;
    const blocks: DocBlock[] = [];
    for (const child of fragment.toArray()) {
      if (child instanceof Y.XmlElement) {
        const parsed = readBlockFromElement(child);
        if (parsed) blocks.push(parsed);
      }
    }

    const fullText = collectDocumentPlainText(blocks);
    const comments: InlineCommentAnchor[] = [];
    commentsMap.forEach((record) => {
      comments.push({
        ...record,
        attached: record.quote.length > 0 && fullText.includes(record.quote),
      });
    });
    comments.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    const encoded = Y.encodeStateAsUpdate(this.doc);
    const base64 = uint8ToBase64(encoded);
    const yjsBase64Preview =
      base64.length > 96 ? `${base64.slice(0, 96)}...` : base64;

    const preservedHeadingIds = blocks
      .filter((b): b is HeadingBlock => b.kind === "heading")
      .map((b) => b.id);

    const firstTable = blocks.find((b): b is TableBlock => b.kind === "table");
    const tableColwidths =
      firstTable && firstTable.colwidths.length > 0
        ? [...firstTable.colwidths]
        : null;

    return {
      title,
      blocks,
      comments,
      yjsByteLength: encoded.byteLength,
      yjsBase64Preview,
      preservedHeadingIds,
      tableColwidths,
      agentEditCount: agentEditsMap.size,
      markdownGql: serializeBlocksToMarkdown(blocks, false),
      markdownMcp: serializeBlocksToMarkdown(blocks, true),
    };
  }

  setTableColwidths(widths: number[]): CrdtDocSnapshot {
    const cleanWidths = widths.map((w) => Math.max(60, Math.round(w)));
    const fragment = this.doc.getXmlFragment("prosemirror");

    this.doc.transact(() => {
      for (const child of fragment.toArray()) {
        if (child instanceof Y.XmlElement && child.nodeName === "table") {
          for (const row of child.toArray()) {
            if (row instanceof Y.XmlElement && row.nodeName === "table_row") {
              const cells = row.toArray();
              for (let c = 0; c < cells.length; c++) {
                const cell = cells[c];
                if (cell instanceof Y.XmlElement) {
                  writeColwidthAttr(cell, cleanWidths[c] ?? null);
                }
              }
            }
          }
          break;
        }
      }
    }, "resize-table");

    return this.getSnapshot();
  }

  toggleCollapsible(blockId: string): CrdtDocSnapshot {
    const fragment = this.doc.getXmlFragment("prosemirror");

    this.doc.transact(() => {
      for (const child of fragment.toArray()) {
        if (
          child instanceof Y.XmlElement &&
          child.nodeName === "collapsible" &&
          child.getAttribute("id") === blockId
        ) {
          const current = child.getAttribute("open") === "true";
          child.setAttribute("open", current ? "false" : "true");
          break;
        }
      }
    }, "toggle-collapsible");

    return this.getSnapshot();
  }

  addInlineComment(quote: string, body: string): CrdtDocSnapshot {
    const commentsMap = this.doc.getMap<StoredCommentRecord>("comments");
    const id = this.nextId("cmt");
    const record: StoredCommentRecord = {
      id,
      quote: quote.trim(),
      body: body.trim(),
      author: "Robin",
      createdAt: new Date().toISOString(),
      resolved: false,
    };

    this.doc.transact(() => {
      commentsMap.set(id, record);
    }, "add-comment");

    return this.getSnapshot();
  }

  toggleCommentResolved(commentId: string): CrdtDocSnapshot {
    const commentsMap = this.doc.getMap<StoredCommentRecord>("comments");

    this.doc.transact(() => {
      const existing = commentsMap.get(commentId);
      if (existing) {
        commentsMap.set(commentId, {
          ...existing,
          resolved: !existing.resolved,
        });
      }
    }, "toggle-comment-resolved");

    return this.getSnapshot();
  }

  private rebuildFromPlainMarkdown(
    markdown: string,
    actorUserId: string
  ): void {
    const parsed = parseMarkdownToBlocks(markdown);
    const fragment = this.doc.getXmlFragment("prosemirror");
    const agentEditsMap = this.doc.getMap<StoredAgentEditRecord>("agentEdits");
    const humanAttr: AttributionMeta = {
      userId: actorUserId,
      actorType: "user",
    };

    let rebuildIdx = 0;
    const rebuiltElements = parsed.map((pb) => {
      rebuildIdx += 1;
      switch (pb.kind) {
        case "heading":
          return createHeadingElement({
            kind: "heading",
            id: `rebuilt-heading-${rebuildIdx}`,
            level: pb.level,
            text: pb.text,
            attribution: humanAttr,
          });
        case "paragraph":
          return createParagraphElement({
            kind: "paragraph",
            id: `rebuilt-p-${rebuildIdx}`,
            text: pb.text,
            attribution: humanAttr,
          });
        case "bullet_list":
          return createBulletListElement({
            kind: "bullet_list",
            id: `rebuilt-list-${rebuildIdx}`,
            items: pb.items.map((it, idx) => ({
              id: `rebuilt-li-${rebuildIdx}-${idx + 1}`,
              text: it.text,
              indent: it.indent,
              attribution: humanAttr,
            })),
          });
        case "table":
          return createTableElement({
            kind: "table",
            id: `rebuilt-table-${rebuildIdx}`,
            colwidths: pb.colwidths,
            headers: pb.headers,
            rows: pb.rows.map((cells, idx) => ({
              id: `rebuilt-row-${rebuildIdx}-${idx + 1}`,
              cells,
              attribution: humanAttr,
            })),
          });
        case "code_block":
          return createCodeBlockElement({
            kind: "code_block",
            id: `rebuilt-code-${rebuildIdx}`,
            language: pb.language,
            code: pb.code,
            attribution: humanAttr,
          });
        case "collapsible":
          return createCollapsibleElement({
            kind: "collapsible",
            id: `rebuilt-collapsible-${rebuildIdx}`,
            title: pb.title,
            body: pb.body,
            open: false,
            attribution: humanAttr,
          });
      }
    });

    this.doc.transact(() => {
      if (fragment.length > 0) {
        fragment.delete(0, fragment.length);
      }
      if (rebuiltElements.length > 0) {
        fragment.insert(0, rebuiltElements);
      }
      // Plain Markdown roundtrip loses CRDT agent edit attribution metadata
      const keys = Array.from(agentEditsMap.keys());
      for (const key of keys) {
        agentEditsMap.delete(key);
      }
    }, "graphql-rmw-rebuild");
  }

  private reconcileSurgically(
    nextMarkdown: string,
    opts: {
      actorUserId: string;
      mode: EditMode;
      hunksApplied: number;
      preserveExistingColwidthsOnOmit: boolean;
      summary: string;
    }
  ): string[] {
    const parsed = parseMarkdownToBlocks(nextMarkdown);
    const fragment = this.doc.getXmlFragment("prosemirror");
    const agentEditsMap = this.doc.getMap<StoredAgentEditRecord>("agentEdits");
    const agentAttr: AttributionMeta = {
      userId: opts.actorUserId,
      actorType: "user_with_agent",
    };

    const existingElements = fragment
      .toArray()
      .filter((c): c is Y.XmlElement => c instanceof Y.XmlElement);
    const existingSnapshots = existingElements.map((el) => ({
      el,
      block: readBlockFromElement(el),
    }));

    const usedExisting = new Set<Y.XmlElement>();
    const touchedBlockIds: string[] = [];

    const matchExisting = (pb: ParsedBlock): Y.XmlElement | null => {
      const candidates = existingSnapshots.filter(
        (entry) =>
          !usedExisting.has(entry.el) &&
          entry.block !== null &&
          entry.block.kind === pb.kind
      );
      if (candidates.length === 0) return null;

      if (pb.kind === "heading") {
        const exact = candidates.find(
          (c) => c.block?.kind === "heading" && c.block.text === pb.text
        );
        return (exact ?? candidates[0]).el;
      }

      if (pb.kind === "paragraph") {
        const exact = candidates.find(
          (c) => c.block?.kind === "paragraph" && c.block.text === pb.text
        );
        if (exact) return exact.el;
        // Match closely related paragraph (edited in place)
        let best: { el: Y.XmlElement; score: number } | null = null;
        for (const c of candidates) {
          if (c.block?.kind === "paragraph") {
            const score = wordOverlapScore(c.block.text, pb.text);
            if (score >= 0.35 && (!best || score > best.score)) {
              best = { el: c.el, score };
            }
          }
        }
        return best ? best.el : null;
      }

      if (pb.kind === "table") {
        const sig = pb.headers.join("|");
        const exact = candidates.find(
          (c) => c.block?.kind === "table" && c.block.headers.join("|") === sig
        );
        return (exact ?? candidates[0]).el;
      }

      if (pb.kind === "collapsible") {
        const exact = candidates.find(
          (c) => c.block?.kind === "collapsible" && c.block.title === pb.title
        );
        return (exact ?? candidates[0]).el;
      }

      if (pb.kind === "code_block") {
        const exact = candidates.find(
          (c) =>
            c.block?.kind === "code_block" && c.block.language === pb.language
        );
        return (exact ?? candidates[0]).el;
      }

      return candidates[0].el;
    };

    const plan: Array<
      | { kind: "keep"; el: Y.XmlElement; parsed: ParsedBlock }
      | { kind: "create"; parsed: ParsedBlock }
    > = [];

    for (const pb of parsed) {
      const matched = matchExisting(pb);
      if (matched) {
        usedExisting.add(matched);
        plan.push({ kind: "keep", el: matched, parsed: pb });
      } else {
        plan.push({ kind: "create", parsed: pb });
      }
    }

    this.doc.transact(() => {
      // 1. Delete unmatched existing elements (in reverse index order)
      const currentArr = fragment.toArray();
      for (let idx = currentArr.length - 1; idx >= 0; idx--) {
        const node = currentArr[idx];
        if (node instanceof Y.XmlElement && !usedExisting.has(node)) {
          fragment.delete(idx, 1);
        }
      }

      // 2. Mutate kept elements in place & insert new elements at target positions
      for (let targetIdx = 0; targetIdx < plan.length; targetIdx++) {
        const step = plan[targetIdx];

        if (step.kind === "create") {
          const newEl = this.createElementFromParsed(step.parsed, agentAttr);
          const safeIdx = Math.min(targetIdx, fragment.length);
          fragment.insert(safeIdx, [newEl]);
          const idAttr = newEl.getAttribute("id");
          if (typeof idAttr === "string") touchedBlockIds.push(idAttr);
          continue;
        }

        const { el, parsed: pb } = step;
        const prevBlock = readBlockFromElement(el);
        const blockId =
          typeof el.getAttribute("id") === "string"
            ? (el.getAttribute("id") as string)
            : "unknown";

        switch (pb.kind) {
          case "heading": {
            if (
              prevBlock?.kind === "heading" &&
              (prevBlock.text !== pb.text || prevBlock.level !== pb.level)
            ) {
              el.setAttribute("level", String(pb.level));
              setXmlText(el, pb.text);
              writeAttribution(el, agentAttr);
              touchedBlockIds.push(blockId);
            }
            break;
          }
          case "paragraph": {
            if (prevBlock?.kind === "paragraph" && prevBlock.text !== pb.text) {
              setXmlText(el, pb.text);
              writeAttribution(el, agentAttr);
              touchedBlockIds.push(blockId);
            }
            break;
          }
          case "bullet_list": {
            const existingItems = el
              .toArray()
              .filter((c): c is Y.XmlElement => c instanceof Y.XmlElement);
            const prevItems = existingItems.map((itemEl) => ({
              el: itemEl,
              id:
                typeof itemEl.getAttribute("id") === "string"
                  ? (itemEl.getAttribute("id") as string)
                  : this.nextId("li"),
              text: readXmlText(itemEl),
              indent: (itemEl.getAttribute("indent") === "1" ? 1 : 0) as 0 | 1,
              attribution: readAttribution(itemEl),
            }));

            const usedItemEls = new Set<Y.XmlElement>();
            const desiredItems: Array<
              | { kind: "keep"; el: Y.XmlElement }
              | { kind: "create"; text: string; indent: 0 | 1 }
            > = [];

            for (const nextItem of pb.items) {
              const exact = prevItems.find(
                (p) =>
                  !usedItemEls.has(p.el) &&
                  p.text === nextItem.text &&
                  p.indent === nextItem.indent
              );
              if (exact) {
                usedItemEls.add(exact.el);
                desiredItems.push({ kind: "keep", el: exact.el });
              } else {
                desiredItems.push({
                  kind: "create",
                  text: nextItem.text,
                  indent: nextItem.indent,
                });
              }
            }

            // Delete removed items
            const liveItems = el.toArray();
            for (let idx = liveItems.length - 1; idx >= 0; idx--) {
              const node = liveItems[idx];
              if (node instanceof Y.XmlElement && !usedItemEls.has(node)) {
                el.delete(idx, 1);
              }
            }

            // Insert created items in order
            for (let idx = 0; idx < desiredItems.length; idx++) {
              const d = desiredItems[idx];
              if (d.kind === "create") {
                const newItemId = this.nextId("li");
                const newItemEl = createListItemElement({
                  id: newItemId,
                  text: d.text,
                  indent: d.indent,
                  attribution: agentAttr,
                });
                el.insert(Math.min(idx, el.length), [newItemEl]);
                touchedBlockIds.push(newItemId);
              }
            }
            break;
          }
          case "table": {
            const prevWidths =
              prevBlock?.kind === "table" ? prevBlock.colwidths : [];
            let nextWidths: number[];
            if (pb.colwidths.length === pb.headers.length) {
              nextWidths = pb.colwidths;
            } else if (
              opts.preserveExistingColwidthsOnOmit &&
              prevWidths.length === pb.headers.length
            ) {
              nextWidths = prevWidths;
            } else {
              nextWidths = [];
            }

            const existingRows = el
              .toArray()
              .filter((c): c is Y.XmlElement => c instanceof Y.XmlElement);
            const headerRowEl = existingRows.find(
              (r) => r.getAttribute("isHeader") === "true"
            );
            const existingBodyRows = existingRows.filter(
              (r) => r.getAttribute("isHeader") !== "true"
            );

            // Update header row colwidths / labels in place if needed
            if (headerRowEl) {
              const headerCells = headerRowEl
                .toArray()
                .filter((c): c is Y.XmlElement => c instanceof Y.XmlElement);
              if (headerCells.length === pb.headers.length) {
                for (let c = 0; c < pb.headers.length; c++) {
                  if (readXmlText(headerCells[c]) !== pb.headers[c]) {
                    setXmlText(headerCells[c], pb.headers[c]);
                    touchedBlockIds.push(blockId);
                  }
                  writeColwidthAttr(headerCells[c], nextWidths[c] ?? null);
                }
              }
            }

            const prevBodyInfo = existingBodyRows.map((rowEl) => ({
              el: rowEl,
              cells: rowEl
                .toArray()
                .filter((c): c is Y.XmlElement => c instanceof Y.XmlElement)
                .map((c) => readXmlText(c)),
            }));

            const usedRowEls = new Set<Y.XmlElement>();
            const desiredRows: Array<
              | { kind: "keep"; el: Y.XmlElement }
              | { kind: "create"; cells: string[] }
            > = [];

            for (const nextCells of pb.rows) {
              const sig = nextCells.join("\u0000");
              const exact = prevBodyInfo.find(
                (r) => !usedRowEls.has(r.el) && r.cells.join("\u0000") === sig
              );
              if (exact) {
                usedRowEls.add(exact.el);
                // Ensure colwidths stay synchronized on kept row cells
                const rowCells = exact.el
                  .toArray()
                  .filter((c): c is Y.XmlElement => c instanceof Y.XmlElement);
                for (let c = 0; c < rowCells.length; c++) {
                  writeColwidthAttr(rowCells[c], nextWidths[c] ?? null);
                }
                desiredRows.push({ kind: "keep", el: exact.el });
              } else {
                desiredRows.push({ kind: "create", cells: nextCells });
              }
            }

            // Delete removed body rows (never touch index 0 header row)
            const liveRows = el.toArray();
            for (let idx = liveRows.length - 1; idx >= 0; idx--) {
              const node = liveRows[idx];
              if (
                node instanceof Y.XmlElement &&
                node.getAttribute("isHeader") !== "true" &&
                !usedRowEls.has(node)
              ) {
                el.delete(idx, 1);
              }
            }

            // Insert newly added/modified body rows right after header row (offset +1)
            for (let idx = 0; idx < desiredRows.length; idx++) {
              const d = desiredRows[idx];
              if (d.kind === "create") {
                const newRowId = this.nextId("row");
                const newRowEl = createTableBodyRow(
                  {
                    id: newRowId,
                    cells: d.cells,
                    attribution: agentAttr,
                  },
                  nextWidths
                );
                el.insert(Math.min(idx + 1, el.length), [newRowEl]);
                touchedBlockIds.push(newRowId);
              }
            }
            break;
          }
          case "code_block": {
            if (
              prevBlock?.kind === "code_block" &&
              (prevBlock.code !== pb.code || prevBlock.language !== pb.language)
            ) {
              el.setAttribute("language", pb.language);
              setXmlText(el, pb.code);
              writeAttribution(el, agentAttr);
              touchedBlockIds.push(blockId);
            }
            break;
          }
          case "collapsible": {
            if (
              prevBlock?.kind === "collapsible" &&
              (prevBlock.title !== pb.title || prevBlock.body !== pb.body)
            ) {
              el.setAttribute("title", pb.title);
              setXmlText(el, pb.body);
              writeAttribution(el, agentAttr);
              touchedBlockIds.push(blockId);
            }
            break;
          }
        }
      }

      const editId = this.nextId("agent-edit");
      agentEditsMap.set(editId, {
        id: editId,
        timestamp: new Date().toISOString(),
        actorUserId: opts.actorUserId,
        mode: opts.mode,
        hunksApplied: opts.hunksApplied,
        summary: opts.summary,
        touchedBlockIds,
      });
    }, `reconcile-${opts.mode}`);

    return touchedBlockIds;
  }

  private createElementFromParsed(
    pb: ParsedBlock,
    attribution: AttributionMeta
  ): Y.XmlElement {
    switch (pb.kind) {
      case "heading":
        return createHeadingElement({
          kind: "heading",
          id: this.nextId("heading"),
          level: pb.level,
          text: pb.text,
          attribution,
        });
      case "paragraph":
        return createParagraphElement({
          kind: "paragraph",
          id: this.nextId("p"),
          text: pb.text,
          attribution,
        });
      case "bullet_list":
        return createBulletListElement({
          kind: "bullet_list",
          id: this.nextId("bl"),
          items: pb.items.map((it) => ({
            id: this.nextId("li"),
            text: it.text,
            indent: it.indent,
            attribution,
          })),
        });
      case "table":
        return createTableElement({
          kind: "table",
          id: this.nextId("tbl"),
          colwidths: pb.colwidths,
          headers: pb.headers,
          rows: pb.rows.map((cells) => ({
            id: this.nextId("row"),
            cells,
            attribution,
          })),
        });
      case "code_block":
        return createCodeBlockElement({
          kind: "code_block",
          id: this.nextId("code"),
          language: pb.language,
          code: pb.code,
          attribution,
        });
      case "collapsible":
        return createCollapsibleElement({
          kind: "collapsible",
          id: this.nextId("collapsible"),
          title: pb.title,
          body: pb.body,
          open: false,
          attribution,
        });
    }
  }

  private buildDiffChecks(
    before: CrdtDocSnapshot,
    after: CrdtDocSnapshot
  ): EditDiffCheck[] {
    const beforeColStr = formatColwidths(before.tableColwidths);
    const afterColStr = formatColwidths(after.tableColwidths);
    const colwidthsPreserved =
      before.tableColwidths === null
        ? after.tableColwidths === null
        : after.tableColwidths !== null &&
          before.tableColwidths.length === after.tableColwidths.length &&
          before.tableColwidths.every((w, i) => w === after.tableColwidths?.[i]);

    const beforePersistentIds = collectPersistentBlockIds(before.blocks);
    const afterPersistentIds = new Set(collectPersistentBlockIds(after.blocks));
    const allUuidsPreserved = beforePersistentIds.every((id) =>
      afterPersistentIds.has(id)
    );

    const beforeAttached = before.comments.filter((c) => c.attached);
    const afterAttachedIds = new Set(
      after.comments.filter((c) => c.attached).map((c) => c.id)
    );
    const allCommentsStillAttached = beforeAttached.every((c) =>
      afterAttachedIds.has(c.id)
    );

    const beforeAgentNodes = countAgentAttributedNodes(before.blocks);
    const afterAgentNodes = countAgentAttributedNodes(after.blocks);
    const attributionPreserved =
      afterAgentNodes >= beforeAgentNodes && after.agentEditCount >= before.agentEditCount;

    return [
      {
        label: `Table colwidths (${beforeColStr})`,
        preserved: colwidthsPreserved,
        before: beforeColStr,
        after: afterColStr,
      },
      {
        label: "Heading & block UUIDs",
        preserved: allUuidsPreserved,
        before: beforePersistentIds.join(", "),
        after: collectPersistentBlockIds(after.blocks).join(", "),
      },
      {
        label: "Inline comment anchors",
        preserved: allCommentsStillAttached,
        before: `${beforeAttached.length}/${before.comments.length} attached`,
        after: `${after.comments.filter((c) => c.attached).length}/${after.comments.length} attached`,
      },
      {
        label: "Agent attribution (user_with_agent)",
        preserved: attributionPreserved,
        before: `${beforeAgentNodes} nodes (${before.agentEditCount} audit entries)`,
        after: `${afterAgentNodes} nodes (${after.agentEditCount} audit entries)`,
      },
    ];
  }

  simulateEdit(req: EditSimulationRequest): EditSimulationResult {
    const actorUserId = req.actorUserId ?? DEFAULT_USER_ID;
    const before = this.getSnapshot();

    if (req.mode === "graphql_rmw") {
      let nextGqlMarkdown: string;
      let hunksApplied = 1;

      const trimmedPatch = req.patchText.trim();
      if (!trimmedPatch) {
        return {
          ok: false,
          mode: req.mode,
          error: "Empty GraphQL edit payload.",
          before,
          after: before,
          checks: this.buildDiffChecks(before, before),
          appliedHunks: 0,
          summary: "GraphQL read-modify-write aborted: empty payload.",
        };
      }

      if (trimmedPatch.includes("@@")) {
        const patched = parseAndApplyV4aPatch(
          before.markdownGql,
          req.patchText,
          { strictLinearMcp: false }
        );
        if (!patched.ok) {
          return {
            ok: false,
            mode: req.mode,
            error: patched.error,
            before,
            after: before,
            checks: this.buildDiffChecks(before, before),
            appliedHunks: 0,
            summary: `GraphQL read-modify-write failed to apply edit: ${patched.error}`,
          };
        }
        nextGqlMarkdown = patched.nextMarkdown;
        hunksApplied = patched.hunksApplied;
      } else {
        nextGqlMarkdown = `${before.markdownGql}\n\n${trimmedPatch}`;
      }

      this.rebuildFromPlainMarkdown(nextGqlMarkdown, actorUserId);
      const after = this.getSnapshot();
      const checks = this.buildDiffChecks(before, after);

      return {
        ok: true,
        mode: req.mode,
        before,
        after,
        checks,
        appliedHunks: hunksApplied,
        summary:
          "GraphQL read-modify-write (#1206) applied edit to colwidth-stripped Markdown and rebuilt ProseMirror tree: table colwidths wiped to null, block UUIDs regenerated, and user_with_agent attribution lost.",
      };
    }

    if (req.mode === "mcp_patch_unassisted") {
      const patched = parseAndApplyV4aPatch(before.markdownMcp, req.patchText, {
        strictLinearMcp: true,
      });

      if (!patched.ok) {
        const unchangedChecks: EditDiffCheck[] = [
          {
            label: "MCP v4a patch validation",
            preserved: false,
            before: "Pending patch",
            after: patched.error,
          },
          ...this.buildDiffChecks(before, before),
        ];

        return {
          ok: false,
          mode: req.mode,
          error: patched.error,
          before,
          after: before,
          checks: unchangedChecks,
          appliedHunks: 0,
          summary: `Unassisted Linear MCP rejected patch: ${patched.error}`,
        };
      }

      this.reconcileSurgically(patched.nextMarkdown, {
        actorUserId,
        mode: req.mode,
        hunksApplied: patched.hunksApplied,
        preserveExistingColwidthsOnOmit: false,
        summary: `Applied ${patched.hunksApplied} strict MCP v4a hunk(s)`,
      });

      const after = this.getSnapshot();
      const checks = this.buildDiffChecks(before, after);

      return {
        ok: true,
        mode: req.mode,
        before,
        after,
        checks,
        appliedHunks: patched.hunksApplied,
        summary: `Unassisted Linear MCP accepted ${patched.hunksApplied} strict v4a hunk(s).`,
      };
    }

    // crdt_surgical_bridge
    const patched = parseAndApplyV4aPatch(before.markdownMcp, req.patchText, {
      strictLinearMcp: false,
    });

    if (!patched.ok) {
      return {
        ok: false,
        mode: req.mode,
        error: patched.error,
        before,
        after: before,
        checks: [
          {
            label: "CRDT bridge patch parse",
            preserved: false,
            before: "Pending patch",
            after: patched.error,
          },
          ...this.buildDiffChecks(before, before),
        ],
        appliedHunks: 0,
        summary: `CRDT surgical bridge could not apply patch: ${patched.error}`,
      };
    }

    const touchedIds = this.reconcileSurgically(patched.nextMarkdown, {
      actorUserId,
      mode: req.mode,
      hunksApplied: patched.hunksApplied,
      preserveExistingColwidthsOnOmit: true,
      summary:
        patched.normalizedNotes.length > 0
          ? `Normalized (${patched.normalizedNotes.length} fix) & surgically reconciled ${patched.hunksApplied} hunk(s)`
          : `Surgically reconciled ${patched.hunksApplied} hunk(s) into live Yjs CRDT`,
    });

    const after = this.getSnapshot();
    const checks = this.buildDiffChecks(before, after);
    const normSuffix =
      patched.normalizedNotes.length > 0
        ? ` Auto-normalized: ${patched.normalizedNotes.join("; ")}.`
        : "";

    return {
      ok: true,
      mode: req.mode,
      before,
      after,
      checks,
      appliedHunks: patched.hunksApplied,
      summary: `CRDT Surgical Bridge reconciled ${patched.hunksApplied} hunk(s) (${touchedIds.length} node(s) stamped user_with_agent) while preserving dragged colwidths, persistent UUIDs, and inline comments.${normSuffix}`,
    };
  }
}

export const EDIT_PRESETS: {
  id: string;
  label: string;
  description: string;
  modeDefault: EditMode;
  patchText: string;
}[] = [
  {
    id: "surgical-table-and-bullet",
    label: "Surgical Table + Bullet Update",
    description:
      "Multi-hunk edit adding a Shadow Reconciler row to the Subsystems table and a nested validation bullet while preserving dragged colwidths & UUIDs.",
    modeDefault: "crdt_surgical_bridge",
    patchText: [
      "@@ - Optimistic mutations apply locally before network acknowledgement.",
      " - Optimistic mutations apply locally before network acknowledgement.",
      "   - Server delta packets replay strictly in monotonic transaction order.",
      "   - Validate shadow-mode results against the authoritative sync path before cutover.",
      "+  - Verify Yjs colwidth parity across GraphQL and MCP serializers before rollout.",
      "@@ | Offline Queue | IndexedDB | 0ms local |",
      " | Offline Queue | IndexedDB | 0ms local |",
      "+| Shadow Reconciler | Yjs CRDT | < 8ms |",
    ].join("\n"),
  },
  {
    id: "trailing-at-anchor-bug",
    label: "Trailing @@ Anchor Bug (Live MCP)",
    description:
      "Reproduces live mcp.linear.app rejection when an agent writes unified-diff trailing '@@' and an unprefixed blank context line.",
    modeDefault: "mcp_patch_unassisted",
    patchText: [
      "@@ ## Sync Guarantees @@",
      "",
      " - Optimistic mutations apply locally before network acknowledgement.",
      "+  - Reject stale mutations when client schema version lags server head.",
    ].join("\n"),
  },
  {
    id: "graphql-colwidth-wipe-1206",
    label: "GraphQL Append Colwidth Wipe (#1206)",
    description:
      "Reproduces linear/linear#1206: GraphQL reads strip <!-- linear:table-colwidths -->, so appending a release note silently wipes dragged column widths.",
    modeDefault: "graphql_rmw",
    patchText: [
      "@@ +++ Replication Lag Edge Cases",
      " +++ Replication Lag Edge Cases",
      " When read replicas lag behind primary commits, delta sync falls back to primary reads for affected workspace shards.",
      " +++",
      "+",
      "+Updated via GraphQL: verified replica fallback window under 250ms.",
    ].join("\n"),
  },
  {
    id: "inline-comment-anchor-edit",
    label: "Edit Commented Paragraph Safely",
    description:
      'Updates surrounding text in the intro paragraph while keeping the anchored inline comment quote "monotonic lastSyncId" attached.',
    modeDefault: "crdt_surgical_bridge",
    patchText: [
      "@@ ## Sync Guarantees",
      " ",
      "-Clients cache workspace entities in IndexedDB and reconcile deltas via monotonic lastSyncId.",
      "+Clients cache workspace entities in IndexedDB, verify snapshot checksums, and reconcile deltas via monotonic lastSyncId.",
    ].join("\n"),
  },
];
