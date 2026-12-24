/* The rows of a component's API table, for its page at build time and for the Components overview in the browser. */

function formatDefaultValue(spec) {
  if (!Object.hasOwn(spec, "default") || spec.default === undefined) return "—";
  if (spec.default === "") return "empty";
  if (typeof spec.default === "string") return JSON.stringify(spec.default);
  if (typeof spec.default === "number" || typeof spec.default === "boolean") {
    return String(spec.default);
  }
  if (spec.default === null) return "null";
  return JSON.stringify(spec.default);
}

/**
 * Convert a D1 component contract (exports/ui/contracts/<id>.json) into
 * deterministic [name, typeAndDefault, description] rows for J3ApiTable.
 */
export function buildApiTableRows(contract) {
  const comp = contract?.component ?? contract;
  if (!comp || typeof comp !== "object") {
    throw new Error("buildApiTableRows requires a component contract object");
  }

  const props = comp.props ?? {};
  const events = comp.events ?? {};
  const slots = comp.slots ?? {};
  const methods = comp.methods ?? {};
  const modelProps = new Set(
    Object.keys(events)
      .filter((eventName) => eventName.startsWith("update:"))
      .map((eventName) => eventName.slice("update:".length)),
  );

  const rows = [];

  for (const [propName, spec] of Object.entries(props)) {
    const displayName = modelProps.has(propName)
      ? propName === "modelValue"
        ? "v-model"
        : `v-model:${propName}`
      : propName;
    const typeText = String(spec.type ?? "unknown");
    const defaultPart = spec.required ? "required" : formatDefaultValue(spec);
    const typeAndDefault =
      defaultPart === "—" ? typeText : `${typeText} · ${defaultPart}`;
    rows.push([displayName, typeAndDefault, String(spec.description ?? "")]);
  }

  for (const [eventName, spec] of Object.entries(events)) {
    const payload = Array.isArray(spec.payload) && spec.payload.length
      ? `event (${spec.payload.join(", ")})`
      : "event";
    rows.push([`@${eventName}`, payload, String(spec.description ?? "")]);
  }

  for (const [slotName, spec] of Object.entries(slots)) {
    const slotProps = Array.isArray(spec.props) && spec.props.length
      ? `slot (${spec.props.join(", ")})`
      : "slot";
    rows.push([`#${slotName}`, slotProps, String(spec.description ?? "")]);
  }

  for (const [methodName, spec] of Object.entries(methods)) {
    if (spec.parameters?.[0]?.startsWith("readonly property")) {
      rows.push([methodName, `readonly ${spec.returns}`, String(spec.description ?? "")]);
      continue;
    }
    const params = Array.isArray(spec.parameters) ? spec.parameters.join(", ") : "";
    const ret = spec.returns ? ` => ${spec.returns}` : "";
    const sig = `method (${params})${ret}`;
    rows.push([`${methodName}()`, sig, String(spec.description ?? "")]);
  }

  return rows;
}

/** The second table of a component that also prints or exports, from its page text. */
export const buildInterface = ({ title, rows }) => ({ title, rows: rows.map(([name, detail]) => [name, "contract", detail]) });
