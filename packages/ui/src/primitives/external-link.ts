import { h, type VNodeChild } from "vue";

export const EXTERNAL_LINK_SUFFIX = " (opens in a new tab)";

export interface ExternalLinkClasses {
  arrow: string;
  srOnly: string;
}

/**
 * External-link arrow matching v1.38's 12x12 glyph at 70 % in a 1em box (SPEC link.icons),
 * paired with the screen-reader-only "(opens in a new tab)" suffix when external is true.
 */
export function externalLinkArrow(className: string): VNodeChild {
  return h("svg", {
    class: className,
    "aria-hidden": "true",
    focusable: "false",
    viewBox: "0 -2.5714 17.1429 17.1429",
    width: "1em",
    height: "1em",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.6",
    "stroke-linejoin": "round",
  }, [h("path", { d: "M1 11L11 1M2 1h9v9" })]);
}

export function externalLinkChildren(
  content: VNodeChild,
  external: boolean,
  classes: ExternalLinkClasses,
): VNodeChild[] {
  return external
    ? [content, externalLinkArrow(classes.arrow), h("span", { class: classes.srOnly }, EXTERNAL_LINK_SUFFIX)]
    : [content];
}
