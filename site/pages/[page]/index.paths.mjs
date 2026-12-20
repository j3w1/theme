import { buildDetailedRoutes, renderPlaceholderMarkdown } from "../../lib/routes.mjs";

export default {
  async paths() {
    const { docEntries } = await buildDetailedRoutes();
    return docEntries
      .filter((entry) => entry.kind === "doc")
      .map((entry) => ({
        params: {
          page: entry.id,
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
