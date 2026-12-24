/* Where the files of the ports are in the repository. */

import { defineLoader } from "vitepress";
import { DOCS_SOURCE_BRANCH } from "../../../lib/docs-data.mjs";

/** The address that a file path of the page text is added to. */
declare const data: string;
export { data };

export default defineLoader({
  load: () => `https://github.com/j3w1/theme/tree/${DOCS_SOURCE_BRANCH}/`,
});
