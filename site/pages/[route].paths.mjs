import { buildDetailedRoutes, renderPlaceholderMarkdown } from "../lib/routes.mjs";

export default {
  async paths() {
    const { orderedRoutes, portEntries } = await buildDetailedRoutes();
    return orderedRoutes.map((entry) => ({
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
        renderPlaceholderMarkdown(entry, { portEntries }),
      ].join("\n"),
    }));
  },
};
