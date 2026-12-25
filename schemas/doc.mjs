/* Frontmatter for spec/*.md documents. */

export const docSchema = (z) =>
  z
    .object({
      id: z.string().regex(/^[a-z][a-z0-9-]*$/),
      title: z.string().min(1),
      order: z.number().int().min(0),
      summary: z.string().min(1).max(300),
    })
    .strict();
