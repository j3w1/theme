import { buildDetailedRoutes, renderRouteMarkdown } from "../lib/routes.mjs";
import { loadDocsData } from "../lib/docs-data.mjs";

const pages = new Map();

export default {
  async paths() {
    const detailed = await buildDetailedRoutes();
    const { orderedRoutes, portEntries, galleryEntries, pageText, shippedIds } = detailed;
    const { pages: models, chrome } = await loadDocsData({ detailed });
    pages.clear();
    return orderedRoutes.map((entry) => {
      const markdown = renderRouteMarkdown(entry, { pageText, portEntries, galleryEntries, shippedIds });
      pages.set(entry.routeParam, { model: models[entry.id], chrome: chrome[entry.id], markdown });
      return {
        params: {
          route: entry.routeParam,
          title: entry.title,
          description: entry.description,
        },
        content: [
          "---",
          `title: ${JSON.stringify(entry.title)}`,
          `description: ${JSON.stringify(entry.description)}`,
          "---",
          "",
          markdown,
        ].join("\n"),
      };
    });
  },
  transformPageData({ params }) {
    return { docs: pages.get(params.route) };
  },
};
