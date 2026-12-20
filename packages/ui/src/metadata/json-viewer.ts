import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import { numberText } from "./number-field.ts";

// J3JsonViewer (C6 row 17, Developer tools > Runtime): collapsible JSON tree inspector
// with keyboard tree navigation and copyable paths/root from the frozen v1.38 kit (data.js:184-206).

export interface J3JsonSelectPayload {
  /** Bracket-notation JSON path of the selected node (e.g. `$["shipment"]["origin"]`). */
  path: string;
  /** Raw value stored at the selected path. */
  value: unknown;
}

export interface J3JsonViewerProps {
  /** JSON-compatible object, array or primitive value to inspect (omitted renders `{}`). */
  value?: unknown;
  /** Accessible name for the tree widget (default "JSON"). */
  label?: string;
  /** Number of nesting levels expanded by default (default 2). */
  expandDepth?: number;
  /** Show Copy $ on the root and Copy path on the selected property (default true). */
  copyable?: boolean;
  /** Controls text selection (defaults to content selectable). */
  selectable?: J3Selectable;
}

export interface J3JsonViewerEvents {
  select: [payload: J3JsonSelectPayload];
}

export const jsonViewerDefaults = {
  value: undefined,
  label: undefined,
  expandDepth: 2,
  copyable: true,
  selectable: undefined,
} as const satisfies Partial<J3JsonViewerProps>;

export const jsonViewerMetadata = {
  props: {
    value: { required: false, type: "unknown" },
    label: { required: false, type: "string" },
    expandDepth: { required: false, type: "number", default: jsonViewerDefaults.expandDepth },
    copyable: { required: false, type: "boolean", default: jsonViewerDefaults.copyable },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["payload: J3JsonSelectPayload"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3JsonViewerProps, Record<never, never>, J3JsonViewerEvents>;

export type J3JsonLiteralKind = "string" | "number" | "keyword";

export interface J3JsonTreeRow {
  /** Unique row key for Vue list reconciliation. */
  rowKey: string;
  /** Distinguishes interactive treeitem rows from purely visual closing-brace rows. */
  kind: "branch" | "leaf" | "close";
  /** JSON path for this row (`$`, `$["key"]`, `$[0]`, ...). */
  path: string;
  /** Parent branch path, or null for the root row. */
  parentPath: string | null;
  /** Nesting depth (0 at root). */
  depth: number;
  /** 1-based sibling index within the parent branch (1 for root). */
  posInSet: number;
  /** Total sibling count within the parent branch (1 for root). */
  setSize: number;
  /** Direct child row paths when this row is an expanded branch. */
  childPaths: readonly string[];
  /** Object property name, or null for root and array elements. */
  propKey: string | null;
  /** Raw value at this path. */
  value: unknown;
  /** Whether this node is an array (when kind === "branch" or "close"). */
  isArray: boolean;
  /** Whether this branch has children and can be expanded or collapsed (false for empty `{}` / `[]`). */
  expandable: boolean;
  /** Whether this branch is currently expanded (only meaningful when expandable is true). */
  open: boolean;
  /** Whether this node is the last entry in its parent container (omits trailing comma). */
  last: boolean;
  /** Formatted child count label (`2 keys`, `1 item`) for collapsed branches and root. */
  countLabel: string;
  /** Syntax role class for leaf values (`string`, `number`, `keyword`). */
  literalKind: J3JsonLiteralKind;
  /** Display literal text for leaf values. */
  literalText: string;
}

let pluralRules: Intl.PluralRules | undefined;
function selectPlural(n: number): Intl.LDMLPluralRule {
  return (pluralRules ??= new Intl.PluralRules("en")).select(n);
}

/** Formats a singular/plural item or key count matching v1.38 countText. */
export function jsonCountText(value: unknown): string {
  if (Array.isArray(value)) {
    const n = value.length;
    return `${numberText(n)} ${selectPlural(n) === "one" ? "item" : "items"}`;
  }
  const n = value && typeof value === "object" ? Object.keys(value as Record<string, unknown>).length : 0;
  return `${numberText(n)} ${selectPlural(n) === "one" ? "key" : "keys"}`;
}

/** Resolves a safe non-negative integer expand depth (default 2). */
export function resolveExpandDepth(depth: number | undefined): number {
  return typeof depth === "number" && Number.isFinite(depth) ? Math.max(0, Math.floor(depth)) : jsonViewerDefaults.expandDepth;
}

/** Classifies a primitive JSON value into its syntax role (`string`, `number` or `keyword`). */
export function jsonLiteralKind(value: unknown): J3JsonLiteralKind {
  if (typeof value === "string") return "string";
  if (typeof value === "number") return "number";
  return "keyword";
}

/** Formats a primitive JSON value safely for display without throwing on BigInt/Symbol/NaN. */
export function jsonLiteralText(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number") return Number.isFinite(value) ? JSON.stringify(value) : String(value);
  if (typeof value === "boolean" || value === null) return JSON.stringify(value);
  if (value === undefined) return "undefined";
  if (typeof value === "bigint") return `${value}n`;
  if (typeof value === "symbol") return JSON.stringify(Symbol.prototype.toString.call(value));
  if (typeof value === "function") return JSON.stringify("[Function]");
  return JSON.stringify(Object.prototype.toString.call(value));
}

function readContainerEntries(value: object, isArray: boolean): Array<{ propKey: string | null; keySegment: string; value: unknown }> {
  if (isArray) {
    const list = value as unknown[];
    const entries: Array<{ propKey: string | null; keySegment: string; value: unknown }> = [];
    for (let i = 0; i < list.length; i += 1) {
      let itemValue: unknown = null;
      if (Object.hasOwn(list, i)) {
        try {
          itemValue = list[i];
        } catch {
          itemValue = "[Unreadable]";
        }
      }
      entries.push({ propKey: null, keySegment: String(i), value: itemValue });
    }
    return entries;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  const entries: Array<{ propKey: string | null; keySegment: string; value: unknown }> = [];
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i];
    let itemValue: unknown;
    try {
      itemValue = record[key];
    } catch {
      itemValue = "[Unreadable]";
    }
    entries.push({ propKey: key, keySegment: JSON.stringify(key), value: itemValue });
  }
  return entries;
}

function unwrapToJson(value: unknown, key: string): unknown {
  if (value === null || typeof value !== "object") return value;
  try {
    const toJson = (value as { toJSON?: unknown }).toJSON;
    if (typeof toJson === "function") {
      return toJson.call(value, key);
    }
  } catch {
    return "[Unreadable]";
  }
  return value;
}

function serializePrimitiveJson(value: unknown): string | undefined {
  if (value === null) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return Number.isFinite(value) ? JSON.stringify(value) : "null";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "bigint") return JSON.stringify(`${value}n`);
  return undefined;
}

/** Iteratively serializes any value to 2-space pretty JSON without recursion limits, circular throws, or user toString traps. */
export function safeJsonStringify(value: unknown): string {
  const rootUnwrapped = unwrapToJson(value, "");
  if (rootUnwrapped === null || typeof rootUnwrapped !== "object") {
    const prim = serializePrimitiveJson(rootUnwrapped);
    if (prim !== undefined) return prim;
    if (rootUnwrapped === undefined) return "undefined";
    if (typeof rootUnwrapped === "symbol") return Symbol.prototype.toString.call(rootUnwrapped);
    if (typeof rootUnwrapped === "function") return "[Function]";
    return Object.prototype.toString.call(rootUnwrapped);
  }

  type SerializeFrame =
    | {
        kind: "value";
        value: unknown;
        key: string;
        depth: number;
        inArray: boolean;
        isLast: boolean;
        prefix: string;
        unwrapped: boolean;
      }
    | { kind: "close"; obj: object; closeChar: "]" | "}"; depth: number; isLast: boolean };

  const chunks: string[] = [];
  const ancestors = new Set<object>();
  const stack: SerializeFrame[] = [
    { kind: "value", value: rootUnwrapped, key: "", depth: 0, inArray: false, isLast: true, prefix: "", unwrapped: true },
  ];

  while (stack.length > 0) {
    const frame = stack.pop()!;
    if (frame.kind === "close") {
      ancestors.delete(frame.obj);
      chunks.push(`\n${"  ".repeat(frame.depth)}${frame.closeChar}${frame.isLast ? "" : ","}`);
      continue;
    }

    const current = frame.unwrapped ? frame.value : unwrapToJson(frame.value, frame.key);
    if (current === null || typeof current !== "object") {
      const prim = serializePrimitiveJson(current);
      const token = prim !== undefined ? prim : "null";
      chunks.push(`${frame.prefix}${token}${frame.isLast ? "" : ","}`);
      continue;
    }

    if (ancestors.has(current)) {
      chunks.push(`${frame.prefix}"[Circular]"${frame.isLast ? "" : ","}`);
      continue;
    }

    const isArray = Array.isArray(current);
    const childIndent = "  ".repeat(frame.depth + 1);
    if (isArray) {
      const list = current as unknown[];
      if (list.length === 0) {
        chunks.push(`${frame.prefix}[]${frame.isLast ? "" : ","}`);
        continue;
      }
      ancestors.add(current);
      chunks.push(`${frame.prefix}[`);
      stack.push({ kind: "close", obj: current, closeChar: "]", depth: frame.depth, isLast: frame.isLast });
      for (let i = list.length - 1; i >= 0; i -= 1) {
        let itemValue: unknown = null;
        if (Object.hasOwn(list, i)) {
          try {
            itemValue = list[i];
          } catch {
            itemValue = "[Unreadable]";
          }
        }
        stack.push({
          kind: "value",
          value: itemValue,
          key: String(i),
          depth: frame.depth + 1,
          inArray: true,
          isLast: i === list.length - 1,
          prefix: `\n${childIndent}`,
          unwrapped: false,
        });
      }
    } else {
      const record = current as Record<string, unknown>;
      const keys = Object.keys(record);
      const kept: Array<{ key: string; val: unknown }> = [];
      for (let i = 0; i < keys.length; i += 1) {
        const key = keys[i];
        let rawVal: unknown;
        try {
          rawVal = record[key];
        } catch {
          rawVal = "[Unreadable]";
        }
        const unwrapped = unwrapToJson(rawVal, key);
        if (
          unwrapped === undefined ||
          typeof unwrapped === "function" ||
          typeof unwrapped === "symbol"
        ) {
          continue;
        }
        kept.push({ key, val: unwrapped });
      }
      if (kept.length === 0) {
        chunks.push(`${frame.prefix}{}${frame.isLast ? "" : ","}`);
        continue;
      }
      ancestors.add(current);
      chunks.push(`${frame.prefix}{`);
      stack.push({ kind: "close", obj: current, closeChar: "}", depth: frame.depth, isLast: frame.isLast });
      for (let i = kept.length - 1; i >= 0; i -= 1) {
        const entry = kept[i];
        stack.push({
          kind: "value",
          value: entry.val,
          key: entry.key,
          depth: frame.depth + 1,
          inArray: false,
          isLast: i === kept.length - 1,
          prefix: `\n${childIndent}${JSON.stringify(entry.key)}: `,
          unwrapped: true,
        });
      }
    }
  }

  return chunks.join("");
}

/** Iteratively flattens a JSON value into renderable tree rows with ancestor-based circular reference protection. */
export function flattenJsonTree(
  rootValue: unknown,
  isOpen: (path: string, depth: number) => boolean,
): J3JsonTreeRow[] {
  const rows: J3JsonTreeRow[] = [];
  const ancestors = new Set<object>();

  type TreeFrame =
    | {
        kind: "visit";
        propKey: string | null;
        value: unknown;
        path: string;
        parentPath: string | null;
        depth: number;
        last: boolean;
        posInSet: number;
        setSize: number;
      }
    | {
        kind: "close";
        obj: object;
        path: string;
        parentPath: string | null;
        depth: number;
        isArray: boolean;
        last: boolean;
      };

  const stack: TreeFrame[] = [
    {
      kind: "visit",
      propKey: null,
      value: rootValue === undefined ? {} : rootValue,
      path: "$",
      parentPath: null,
      depth: 0,
      last: true,
      posInSet: 1,
      setSize: 1,
    },
  ];

  while (stack.length > 0) {
    const frame = stack.pop()!;
    if (frame.kind === "close") {
      ancestors.delete(frame.obj);
      rows.push({
        rowKey: `${frame.path}::__close__`,
        kind: "close",
        path: frame.path,
        parentPath: frame.parentPath,
        depth: frame.depth,
        posInSet: 0,
        setSize: 0,
        childPaths: [],
        propKey: null,
        value: frame.obj,
        isArray: frame.isArray,
        expandable: false,
        open: false,
        last: frame.last,
        countLabel: "",
        literalKind: "keyword",
        literalText: "",
      });
      continue;
    }

    const { propKey, value, path, parentPath, depth, last, posInSet, setSize } = frame;
    const isObj = value !== null && typeof value === "object";
    if (!isObj) {
      rows.push({
        rowKey: path,
        kind: "leaf",
        path,
        parentPath,
        depth,
        posInSet,
        setSize,
        childPaths: [],
        propKey,
        value,
        isArray: false,
        expandable: false,
        open: false,
        last,
        countLabel: "",
        literalKind: jsonLiteralKind(value),
        literalText: jsonLiteralText(value),
      });
      continue;
    }

    if (ancestors.has(value)) {
      rows.push({
        rowKey: path,
        kind: "leaf",
        path,
        parentPath,
        depth,
        posInSet,
        setSize,
        childPaths: [],
        propKey,
        value,
        isArray: false,
        expandable: false,
        open: false,
        last,
        countLabel: "",
        literalKind: "keyword",
        literalText: '"[Circular]"',
      });
      continue;
    }

    const isArray = Array.isArray(value);
    const childCount = isArray ? (value as unknown[]).length : Object.keys(value as Record<string, unknown>).length;
    const expandable = childCount > 0;
    const open = expandable && isOpen(path, depth);
    const countLabel = jsonCountText(value);
    const entries = open ? readContainerEntries(value, isArray) : [];
    const childPaths = entries.map((entry) => `${path}[${entry.keySegment}]`);

    rows.push({
      rowKey: path,
      kind: "branch",
      path,
      parentPath,
      depth,
      posInSet,
      setSize,
      childPaths,
      propKey,
      value,
      isArray,
      expandable,
      open,
      last,
      countLabel,
      literalKind: "keyword",
      literalText: "",
    });

    if (!open) continue;

    ancestors.add(value);
    stack.push({
      kind: "close",
      obj: value,
      path,
      parentPath,
      depth,
      isArray,
      last,
    });
    for (let index = entries.length - 1; index >= 0; index -= 1) {
      const entry = entries[index];
      stack.push({
        kind: "visit",
        propKey: entry.propKey,
        value: entry.value,
        path: childPaths[index],
        parentPath: path,
        depth: depth + 1,
        last: index === entries.length - 1,
        posInSet: index + 1,
        setSize: entries.length,
      });
    }
  }

  return rows;
}
