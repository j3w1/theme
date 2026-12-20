import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3EditorSearch: compact find-and-replace bar from the frozen v1.38 kit (data.js:210-231).

export type J3EditorSearchMode = "Aa" | "ab" | ".*";

export interface J3EditorSearchModeOption {
  readonly id: J3EditorSearchMode;
  readonly label: string;
}

export const EDITOR_SEARCH_MODES: readonly J3EditorSearchModeOption[] = [
  { id: "Aa", label: "Match case" },
  { id: "ab", label: "Whole words" },
  { id: ".*", label: "Regular expression" },
];

export interface J3EditorSearchProps {
  /** Current search query bound with v-model. */
  modelValue?: string;
  /** Total number of matches supplied by the parent document. */
  count?: number;
  /** Zero-based index of the active match supplied by the parent document. */
  index?: number;
  /** Replacement text bound with v-model:replaceText. */
  replaceText?: string;
  /** Controls visibility of the replace row, bound with v-model:replaceOpen. */
  replaceOpen?: boolean;
  /** Active search modes ("Aa", "ab", ".*"). */
  modes?: readonly J3EditorSearchMode[];
  /** Disables replace mutations and makes the Replace input read-only while keeping find navigation active. */
  readonly?: boolean;
  /** Marks the parent search as stopped at its work budget so count does not report "No results". */
  incomplete?: boolean;
  /** Controls text selection (defaults to chrome non-selectable; inputs stay editable). */
  selectable?: J3Selectable;
}

export interface J3EditorSearchEvents {
  "update:modelValue": [value: string];
  "update:replaceText": [value: string];
  "update:replaceOpen": [open: boolean];
  next: [];
  previous: [];
  close: [];
  options: [modes: J3EditorSearchMode[]];
  replace: [text: string];
  "replace-all": [text: string];
}

export interface J3EditorSearchSlots {}

export interface J3EditorSearchMethods {
  focus(): void;
}

export const editorSearchDefaults = {
  modelValue: undefined,
  count: 0,
  index: 0,
  replaceText: undefined,
  replaceOpen: false,
  modes: undefined,
  readonly: false,
  incomplete: false,
  selectable: undefined,
} as const satisfies Partial<J3EditorSearchProps>;

export const editorSearchMetadata = {
  props: {
    modelValue: { required: false, type: "string" },
    count: { required: false, type: "number", default: editorSearchDefaults.count },
    index: { required: false, type: "number", default: editorSearchDefaults.index },
    replaceText: { required: false, type: "string" },
    replaceOpen: { required: false, type: "boolean", default: editorSearchDefaults.replaceOpen },
    modes: { required: false, type: "readonly J3EditorSearchMode[]" },
    readonly: { required: false, type: "boolean", default: editorSearchDefaults.readonly },
    incomplete: { required: false, type: "boolean", default: editorSearchDefaults.incomplete },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: string"] },
    "update:replaceText": { payload: ["value: string"] },
    "update:replaceOpen": { payload: ["open: boolean"] },
    next: { payload: [] },
    previous: { payload: [] },
    close: { payload: [] },
    options: { payload: ["modes: J3EditorSearchMode[]"] },
    replace: { payload: ["text: string"] },
    "replace-all": { payload: ["text: string"] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3EditorSearchProps, J3EditorSearchSlots, J3EditorSearchEvents, J3EditorSearchMethods>;

function isSearchMode(value: string): value is J3EditorSearchMode {
  return value === "Aa" || value === "ab" || value === ".*";
}

/** Normalises a list of search modes to unique valid identifiers in canonical order. */
export function normalizeSearchModes(modes: readonly string[] | undefined): J3EditorSearchMode[] {
  if (!modes?.length) return [];
  const seen = new Set<J3EditorSearchMode>();
  const out: J3EditorSearchMode[] = [];
  for (const mode of modes) {
    if (isSearchMode(mode) && !seen.has(mode)) {
      seen.add(mode);
      out.push(mode);
    }
  }
  return out;
}

/** Formats the live match summary ("No results" when query is non-empty and count is 0, else "X of Y", or a bounded status when incomplete). */
export function formatSearchCount(
  query: string | undefined,
  count: number | undefined,
  index: number | undefined,
  incomplete = false,
): {
  none: boolean;
  total: number;
  text: string;
} {
  const total = typeof count === "number" && Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  const safeIndex = typeof index === "number" && Number.isFinite(index) && index >= 0 ? Math.floor(index) : 0;
  const current = total > 0 ? Math.min(total, safeIndex + 1) : 0;
  if (incomplete) {
    return {
      none: false,
      total,
      text: total > 0 ? `${current} of ${total}+` : "Search limit reached",
    };
  }
  const none = Boolean(query) && total === 0;
  if (none) return { none: true, total: 0, text: "No results" };
  return { none: false, total, text: `${current} of ${total}` };
}
