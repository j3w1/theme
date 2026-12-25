/* The 18 example gallery pages (#682), in v1.38's order, each with its icon in the "Live specimens" list.
   Titles, leads and the components on each page come from packages/ui/src/metadata/page-text.json.
   No Node built-ins: the browser reads this through legacy-hash.mjs. */

export const GALLERY_FAMILIES = Object.freeze([
  ["shell", "grid"],
  ["layout", "layers"],
  ["actions", "button"],
  ["data", "forms"],
  ["fields", "text"],
  ["pickers", "cal"],
  ["status", "pulse"],
  ["overlays", "dialog"],
  ["charts", "usage"],
  ["timeline", "clock"],
  ["messages", "chat"],
  ["graph", "map"],
  ["tools", "code"],
  ["media", "image"],
  ["finance", "wallet"],
  ["documents", "pdf"],
  ["docs", "file"],
  ["trade-operations", "reconcile"],
].map(([family, icon]) => Object.freeze({ family, id: `gallery-${family}`, path: `/gallery-${family}/`, icon })));

export const GALLERY_PATHS = Object.freeze(
  Object.fromEntries(GALLERY_FAMILIES.map(({ id, path }) => [id, path])),
);
