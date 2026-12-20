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
  /** Object property name, or null for root and array elements. */
  propKey: string | null;
  /** Raw value at this path. */
  value: unknown;
  /** Whether this node is an array (when kind === "branch" or "close"). */
  isArray: boolean;
  /** Whether this branch is currently expanded (only meaningful when kind === "branch"). */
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

const plural = new Intl.PluralRules("en");

/** Formats a singular/plural item or key count matching v1.38 countText. */
export function jsonCountText(value: unknown): string {
  if (Array.isArray(value)) {
    const n = value.length;
    return `${numberText(n)} ${plural.select(n) === "one" ? "item" : "items"}`;
  }
  const n = value && typeof value === "object" ? Object.keys(value as Record<string, unknown>).length : 0;
  return `${numberText(n)} ${plural.select(n) === "one" ? "key" : "keys"}`;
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
  return JSON.stringify(String(value));
}

/** Serializes any value to pretty JSON without throwing on circular references or BigInt. */
export function safeJsonStringify(value: unknown): string {
  const ancestors: object[] = [];
  try {
    const out = JSON.stringify(
      value,
      function (this: unknown, _key: string, val: unknown) {
        if (typeof val === "bigint") return `${val}n`;
        if (val !== null && typeof val === "object") {
          while (ancestors.length > 0 && ancestors[ancestors.length - 1] !== this) {
            ancestors.pop();
          }
          if (ancestors.includes(val)) return "[Circular]";
          ancestors.push(val);
        }
        return val;
      },
      2,
    );
    return out ?? String(value);
  } catch {
    return String(value);
  }
}

/** Flattens a JSON value into renderable tree rows with ancestor-based circular reference protection. */
export function flattenJsonTree(
  rootValue: unknown,
  isOpen: (path: string, depth: number) => boolean,
): J3JsonTreeRow[] {
  const rows: J3JsonTreeRow[] = [];
  const ancestors = new Set<object>();

  function visit(
    propKey: string | null,
    value: unknown,
    path: string,
    parentPath: string | null,
    depth: number,
    last: boolean,
  ): void {
    const isObj = value !== null && typeof value === "object";
    if (!isObj) {
      rows.push({
        rowKey: path,
        kind: "leaf",
        path,
        parentPath,
        depth,
        propKey,
        value,
        isArray: false,
        open: false,
        last,
        countLabel: "",
        literalKind: jsonLiteralKind(value),
        literalText: jsonLiteralText(value),
      });
      return;
    }

    if (ancestors.has(value)) {
      rows.push({
        rowKey: path,
        kind: "leaf",
        path,
        parentPath,
        depth,
        propKey,
        value,
        isArray: false,
        open: false,
        last,
        countLabel: "",
        literalKind: "keyword",
        literalText: '"[Circular]"',
      });
      return;
    }

    const isArray = Array.isArray(value);
    const open = isOpen(path, depth);
    const countLabel = jsonCountText(value);

    rows.push({
      rowKey: path,
      kind: "branch",
      path,
      parentPath,
      depth,
      propKey,
      value,
      isArray,
      open,
      last,
      countLabel,
      literalKind: "keyword",
      literalText: "",
    });

    if (!open) return;

    ancestors.add(value);
    const entries = Object.entries(value as Record<string, unknown>);
    entries.forEach(([key, childValue], index) => {
      const childPath = isArray ? `${path}[${key}]` : `${path}[${JSON.stringify(key)}]`;
      visit(isArray ? null : key, childValue, childPath, path, depth + 1, index === entries.length - 1);
    });
    ancestors.delete(value);

    rows.push({
      rowKey: `${path}::__close__`,
      kind: "close",
      path,
      parentPath,
      depth,
      propKey: null,
      value,
      isArray,
      open: false,
      last,
      countLabel: "",
      literalKind: "keyword",
      literalText: "",
    });
  }

  visit(null, rootValue === undefined ? {} : rootValue, "$", null, 0, true);
  return rows;
}
