// Mount-boundary prop validator shared by parity.ts and every self-mounting parity fixture (#267 R1).
// Refuses any key outside the component's declared props + id hook, and any value that is not bounded plain data.
export const PARITY_REFUSAL_PREFIX = "PARITY_REFUSAL: ";
export const MAX_MOUNT_DATA_DEPTH = 32;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && [Object.prototype, null].includes(Object.getPrototypeOf(value));

const isArrayIndex = (key: string): boolean => /^(0|[1-9][0-9]*)$/.test(key) && Number(key) < 4294967295;

/** Iterative, depth-bounded plain-data check matching scripts/tooling/parity-lib.mjs's notData. */
export function notPlainMountData(root: unknown, rootPath: string, maxDepth: number = MAX_MOUNT_DATA_DEPTH): string | null {
  const seen = new Set<object>();
  type Frame =
    | { kind: "visit"; value: unknown; where: string; depth: number }
    | { kind: "exit"; object: object };
  const stack: Frame[] = [{ kind: "visit", value: root, where: rootPath, depth: 0 }];
  while (stack.length) {
    const frame = stack.pop()!;
    if (frame.kind === "exit") {
      seen.delete(frame.object);
      continue;
    }
    const { value, where, depth } = frame;
    if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") continue;
    if (typeof value !== "object") return `${where} is not plain data`;
    if (seen.has(value)) return `${where} is cyclic`;
    if (depth >= maxDepth) return `${where} exceeds the maximum data depth (${maxDepth})`;
    const array = Array.isArray(value);
    if (array ? Object.getPrototypeOf(value) !== Array.prototype : !isPlainObject(value)) return `${where} is not plain data`;
    seen.add(value);
    stack.push({ kind: "exit", object: value });
    const keys = Reflect.ownKeys(value);
    for (let i = keys.length - 1; i >= 0; i--) {
      const key = keys[i];
      if (array && key === "length") continue;
      const at = array ? `${where}[${String(key)}]` : `${where}.${String(key)}`;
      if (typeof key !== "string" || (array && !isArrayIndex(key)) || key.startsWith("__v")) return `${at} is not plain data`;
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor)) return `${at} is an accessor, not plain data`;
      stack.push({ kind: "visit", value: descriptor.value, where: at, depth: depth + 1 });
    }
  }
  return null;
}

/** Validates props passed to a component mount against the declared props contract plus the id hook. */
export function validateMountProps(
  componentName: string,
  props: unknown,
  declared: ReadonlySet<string> | readonly string[] | null | undefined,
): string | null {
  if (!declared) return `${componentName} has no declared props list at the mount boundary`;
  const allowed = declared instanceof Set ? declared : new Set(declared);
  if (!isPlainObject(props)) return `mount props for ${componentName} must be a plain object`;
  const keys = Reflect.ownKeys(props);
  for (const key of keys) {
    if (typeof key !== "string" || key.startsWith("__v")) {
      return `mount props.${String(key)} is not plain data`;
    }
    const descriptor = Object.getOwnPropertyDescriptor(props, key);
    if (!descriptor || !("value" in descriptor)) return `mount props.${key} is an accessor, not plain data`;
    if (key !== "id" && !allowed.has(key)) {
      return `mount props ${key} are not ${componentName} props: only declared props and an id hook may reach the component`;
    }
    const problem = notPlainMountData(descriptor.value, `mount props.${key}`);
    if (problem) return problem;
  }
  return null;
}

/** Asserts mount props against the frozen declared props injected by parity.mjs, throwing a PARITY_REFUSAL on failure. */
export function assertParityProps(componentName: string, props: unknown): void {
  const host = window as unknown as { __parityDeclaredProps?: readonly string[]; __parityRefusal?: string };
  const problem = validateMountProps(componentName, props, host.__parityDeclaredProps);
  if (problem) {
    host.__parityRefusal = problem;
    throw new Error(`${PARITY_REFUSAL_PREFIX}${problem}`);
  }
}
