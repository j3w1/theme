import type { J3Selectable } from "../config";
import type { J3ChoiceItem, J3ChoiceOption, J3ChoiceValue } from "../primitives/options";
import type { ComponentMetadata } from "./component";

// J3Tree: navigate nested folders and select a file, from the frozen v1.38 kit (navigation.js J3Tree).

/** One tree node as an object: a choice option with optional nested children. */
export interface J3TreeOption extends J3ChoiceOption {
  /** Nested child nodes; a non-empty array turns the node into an expandable branch. */
  children?: readonly J3TreeItem[];
}

/** A tree node: a string or number leaf, or a J3TreeOption object. */
export type J3TreeItem = J3ChoiceItem<J3TreeOption>;

export interface J3TreeProps {
  /** Search query that filters visible branches and highlights matching characters. */
  query?: string;
  /** Root-level items in display order: strings, numbers, or { id, label, disabled, children } objects. */
  items?: readonly J3TreeItem[];
  /** Selected item key (v-model). */
  modelValue?: J3ChoiceValue;
  /** Keys of expanded branch nodes (v-model:expanded). */
  expanded?: readonly J3ChoiceValue[];
  /** Accessible name of the tree; defaults to "Folders". */
  label?: string;
  /** Collapses single-child folder chains (such as `a/b/c`) into one row to save width on narrow screens (default false). */
  compactFolders?: boolean;
  selectable?: J3Selectable;
}

export interface J3TreeEvents {
  "update:modelValue": [value: J3ChoiceValue];
  "update:expanded": [expanded: J3ChoiceValue[]];
  select: [item: J3TreeItem];
}

export interface J3TreeSlots {
  item?: (props: { item: J3TreeItem; query: string | undefined }) => unknown;
}

export const treeDefaults = {
  query: undefined,
  items: undefined,
  modelValue: undefined,
  expanded: undefined,
  label: undefined,
  compactFolders: false,
  selectable: undefined,
} as const satisfies Partial<J3TreeProps>;

export const treeMetadata = {
  props: {
    query: { required: false, type: "string" },
    items: { required: false, type: "readonly J3TreeItem[]" },
    modelValue: { required: false, type: "string | number" },
    expanded: { required: false, type: "readonly (string | number)[]" },
    label: { required: false, type: "string" },
    compactFolders: { required: false, type: "boolean", default: treeDefaults.compactFolders },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    item: { props: ["scope: { item: J3TreeItem; query: string | undefined }"] },
  },
  events: {
    "update:modelValue": { payload: ["value: string | number"] },
    "update:expanded": { payload: ["expanded: (string | number)[]"] },
    select: { payload: ["item: J3TreeItem"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3TreeProps, J3TreeSlots, J3TreeEvents>;
