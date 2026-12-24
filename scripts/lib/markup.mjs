/* Helpers over a parsed parse5 tree, shared by the site builders and tests. */
export const walkMarkup = (node, visit) => {
  visit(node);
  for (const child of node.childNodes ?? []) walkMarkup(child, visit);
  if (node.tagName === "template" && node.content) walkMarkup(node.content, visit);
};
export const attribute = (node, name) => node.attrs?.find((a) => a.name === name)?.value;

/* Text and attribute escaping shared by HTML and XML renderers. */
export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
