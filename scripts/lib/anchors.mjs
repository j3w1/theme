/* The only place anchors are named. The site routes, the VitePress pages and
   the port catalogue import this, so they cannot disagree about where a
   section lives. */

const slugify = (text) =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const SITE_COMPONENT_SECTIONS = Object.freeze([
  "example",
  "usage",
  "examples",
  "states",
  "accessibility",
  "api",
  "related",
]);

const COMPONENT_SECTION_SET = new Set(SITE_COMPONENT_SECTIONS);

export const anchorFor = {
  heading: (kind, id, text) => `${kind === "component" ? "c" : "d"}-${id}--${slugify(text)}`,
  doc: (id) => `d-${id}`,
  decision: (id) => `d-decisions--${id.toLowerCase()}`,
  token: (path) => `t-${path.replaceAll(".", "-")}`,
  tokenProfile: (path, profile) => `tp-${profile}-${path.replaceAll(".", "-")}`,
  usageControl: (name) => `usage-control-${name}`,
  kitControl: (name) => `kit-control-${name}`,
  workbench: (component, name) => `workbench-${component}-${name}`,
  release: (name) => `release-${name}`,
  pattern: (name) => `pattern-${name}`,
  formField: (prefix, id, part) => `${prefix}-field-${id.length}-${id}-${part}`,
  builder: (name) => `builder-${name}`,
  uiExample: (prefix, name) => `${prefix}-${name}`,
  figma: (name) => `figma-${name}`,
  fixture: (id) => `fx-${id.toLowerCase()}`,
  siteCategory: (name) => `cat-${slugify(name)}`,
  siteSection: (name) => {
    const id = slugify(name);
    if (!id) throw new Error(`Invalid site section anchor name: ${JSON.stringify(name)}`);
    return id;
  },
  gallerySample: (componentId) => `sample-${componentId}`,
  componentSection: (id) => {
    const normalized = slugify(id);
    if (!COMPONENT_SECTION_SET.has(normalized)) {
      throw new Error(`Unknown component section anchor: ${JSON.stringify(id)}`);
    }
    return normalized;
  },
};
