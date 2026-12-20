import { buildDetailedRoutes, renderPlaceholderMarkdown } from "../../../lib/routes.mjs";

export default {
  async paths() {
    const { portEntries } = await buildDetailedRoutes();
    return portEntries.map((entry) => ({
      params: {
        port: entry.port,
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
