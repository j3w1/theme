export const uiContractSchema = (z) => {
  const text = z.string().min(1);
  const value = z.union([text, z.number(), z.boolean()]);
  const prop = { type: text, required: z.boolean() };
  const fields = (shape) => z.record(text, z.object(shape).strict());
  return z.object({
    schemaVersion: z.literal(1),
    package: z.object({ name: text, version: text }).strict(),
    version: text,
    component: z.object({
      id: z.string().regex(/^j3[a-z0-9]+$/),
      name: text,
      import: text,
      group: text,
      props: z.record(text, z.union([
        z.object({ ...prop, default: value.optional() }).strict(),
        z.object({ ...prop, inherits: z.literal(true), fallback: value }).strict(),
      ])),
      slots: fields({ props: z.array(text) }),
      events: fields({ payload: z.array(text) }),
      methods: fields({ parameters: z.array(text), returns: text }),
      tokens: z.array(z.string().regex(/^--[a-z0-9-]+$/)),
      purpose: text,
      usage: text,
      onPhones: text,
      doAndDont: z.object({
        do: z.array(text),
        dont: z.array(text),
      }).strict(),
      states: z.array(text).min(1),
      related: z.array(z.string().regex(/^[a-z0-9-]+$/)),
      change: text.nullable(),
      a11y: z.object({
        keys: z.array(z.tuple([text, text])),
        notes: z.array(text),
      }).strict(),
      keyboard: text,
      accessibility: text,
      docsUrl: z.url(),
      markdownUrl: z.url(),
    }).strict(),
  }).strict();
};
