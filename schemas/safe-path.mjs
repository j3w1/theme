/* Port-owned relative path validator: rejects traversal, leading dots,
   trailing dots, non-portable characters, and Windows reserved device names. */
export const safeKitPath = (name) =>
  typeof name === "string" &&
  name.split("/").every(
    (part) =>
      /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(part) &&
      !part.endsWith(".") &&
      !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part),
  );
