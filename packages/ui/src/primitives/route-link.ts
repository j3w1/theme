import { getCurrentInstance, warn } from "vue";
import { linkAttrs, safeUrl } from "./url";

/** A vue-router location object, typed structurally without importing vue-router so the kit stays dependency-free. */
export interface J3RouteLocationObject {
  path?: string | undefined;
  name?: string | symbol | null | undefined;
  params?: object | undefined;
  query?: object | undefined;
  hash?: string | undefined;
  replace?: boolean | undefined;
  force?: boolean | undefined;
  state?: object | undefined;
}

/** A vue-router location, typed without importing vue-router so the kit stays dependency-free. */
export type J3RouteLocation = string | J3RouteLocationObject;

interface RouterLike {
  resolve(to: J3RouteLocation): { href?: unknown } | null | undefined;
  push(to: J3RouteLocation): unknown;
}

/** Attributes for an anchor rendered from an explicit href or a vue-router to destination. */
export interface J3RouteLink {
  href: string;
  target?: "_blank";
  rel?: "noopener noreferrer";
  onClick?: (event: MouseEvent) => unknown;
}

const warned = new WeakSet<object>();

function isRouter(value: unknown): value is RouterLike {
  return value !== null && typeof value === "object"
    && typeof (value as RouterLike).resolve === "function"
    && typeof (value as RouterLike).push === "function";
}

/** A left click with no modifier key that nothing handled yet; any other click on a link stays the browser's. */
export function isPlainClick(event: MouseEvent): boolean {
  return !(event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0 || event.defaultPrevented);
}

function anchorAttrs(raw: string): J3RouteLink | null {
  const link = linkAttrs(raw);
  if (!link) return null;
  return link.external
    ? { href: link.href, target: "_blank", rel: "noopener noreferrer" }
    : { href: link.href };
}

/**
 * Resolves an item's anchor attributes and optional router click handler, or null when it should render as a button.
 * An explicit href wins over to; external http(s) hrefs open in a new tab and unsafe URLs are refused via url.ts.
 * Otherwise, when to is given, reads $router from the current instance's globalProperties: with a router, resolves
 * href via router.resolve(to) and routes plain unmodified left clicks through router.push(to); without a router, a
 * safe string destination renders a native anchor, while an unsafe string or object location returns null (object
 * locations warn in development). Safe on the server (no window access).
 */
export function routeLink(to?: J3RouteLocation, href?: string): J3RouteLink | null {
  if (href != null && href !== "") return anchorAttrs(href);
  if (to == null || to === "") return null;
  const instance = getCurrentInstance();
  const router = instance?.appContext.config.globalProperties.$router;
  if (!isRouter(router)) {
    if (typeof to === "string") return anchorAttrs(to);
    if (!instance || !warned.has(instance)) {
      if (instance) warned.add(instance);
      warn("route-link: object `to` requires a router on app.config.globalProperties.$router; rendering as a button.");
    }
    return null;
  }
  let resolved: { href?: unknown } | null | undefined;
  try {
    resolved = router.resolve(to);
  } catch {
    return null;
  }
  const resolvedHref = safeUrl(resolved?.href);
  if (!resolvedHref) return null;
  return {
    href: resolvedHref,
    onClick: (event: MouseEvent) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      return router.push(to);
    },
  };
}
