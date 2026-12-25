import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Pagination: move through numbered pages or append the next set of rows, from the frozen v1.38 kit (navigation.js J3Pagination).

export interface J3PaginationProps {
  /** Current 1-based page number (v-model). */
  modelValue?: number;
  /** Total number of pages. */
  pages?: number;
  /** Render a single append button ("Show more", or "Load more" on coarse pointers) instead of numbered pages. */
  more?: boolean;
  selectable?: J3Selectable;
}

export interface J3PaginationEvents {
  "update:modelValue": [page: number];
  more: [];
}

export interface J3PaginationSlots {}

export const paginationDefaults = {
  modelValue: 1,
  pages: 1,
  more: false,
  selectable: undefined,
} as const satisfies Partial<J3PaginationProps>;

export const paginationMetadata = {
  props: {
    modelValue: { required: false, type: "number", default: paginationDefaults.modelValue },
    pages: { required: false, type: "number", default: paginationDefaults.pages },
    more: { required: false, type: "boolean", default: paginationDefaults.more },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["page: number"] },
    more: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3PaginationProps, J3PaginationSlots, J3PaginationEvents>;
