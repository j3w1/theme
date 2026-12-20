import { buildDetailedRoutes, renderPlaceholderMarkdown } from "../../../lib/routes.mjs";

export default {
  async paths() {
    const { componentEntries } = await buildDetailedRoutes();
    return componentEntries.map((entry) => ({
      params: {
        id: entry.id,
        title: entry.title,
        description: entry.description,
      },
      content: [
        "---",
        `title: ${JSON.stringify(entry.title)}`,
        `description: ${JSON.stringify(entry.description)}`,
        "---",
        "",
        renderPlaceholderMarkdown(entry),
      ].join("\n"),
    }));
  },
};
