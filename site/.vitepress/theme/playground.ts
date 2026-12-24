import { reactive } from "vue";

/* The props the Playground changes. The build binds them to the component in each example (site/lib/playground.mjs). */
export const playground = reactive<Record<string, unknown>>({});
