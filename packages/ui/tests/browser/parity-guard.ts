// Mount-boundary prop validator shared by parity.ts and every self-mounting parity fixture (#267 R1).
// Refuses any key outside the component's declared props + id hook, and any value that is not bounded plain data.
// Returns a freshly cloned plain-data snapshot so the component mounts from the exact checked data with a single read.
export const PARITY_REFUSAL_PREFIX = "PARITY_REFUSAL: ";
export const MAX_MOUNT_DATA_DEPTH = 32;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && [Object.prototype, null].includes(Object.getPrototypeOf(value));

const isArrayIndex = (key: string): boolean => /^(0|[1-9][0-9]*)$/.test(key) && Number(key) < 4294967295;

type CloneResult = { ok: true; value: unknown } | { ok: false; problem: string };

/**
 * Iterative, depth-bounded plain-data check + fresh plain-data clone matching scripts/tooling/parity-lib.mjs's notData.
 * Reads every own property descriptor once so getters cannot slip through and later mutations cannot alter mount data.
 */
function checkAndClonePlainData(root: unknown, rootPath: string, maxDepth: number = MAX_MOUNT_DATA_DEPTH, initialDepth: number = 0): CloneResult {
  const seen = new Set<object>();
  type Container = Record<string, unknown> | unknown[];
  type Frame =
    | { kind: "visit"; value: unknown; where: string; depth: number; assign: (cloned: unknown) => void }
    | { kind: "exit"; object: object; clone: Container };
  let clonedRoot: unknown;
  const stack: Frame[] = [{ kind: "visit", value: root, where: rootPath, depth: initialDepth, assign: v => { clonedRoot = v; } }];
  while (stack.length) {
    const frame = stack.pop()!;
    if (frame.kind === "exit") {
      seen.delete(frame.object);
      Object.freeze(frame.clone);
      continue;
    }
    const { value, where, depth, assign } = frame;
    if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      assign(value);
      continue;
    }
    if (typeof value !== "object") return { ok: false, problem: `${where} is not plain data` };
    if (seen.has(value)) return { ok: false, problem: `${where} is cyclic` };
    if (depth >= maxDepth) return { ok: false, problem: `${where} exceeds the maximum data depth (${maxDepth})` };
    const array = Array.isArray(value);
    if (array ? Object.getPrototypeOf(value) !== Array.prototype : !isPlainObject(value)) {
      return { ok: false, problem: `${where} is not plain data` };
    }
    const clone: Container = array ? new Array((value as unknown[]).length) : {};
    assign(clone);
    seen.add(value);
    stack.push({ kind: "exit", object: value, clone });
    const keys = Reflect.ownKeys(value);
    for (let i = keys.length - 1; i >= 0; i--) {
      const key = keys[i];
      if (array && key === "length") continue;
      const at = array ? `${where}[${String(key)}]` : `${where}.${String(key)}`;
      if (typeof key !== "string" || (array && !isArrayIndex(key)) || key.startsWith("__v")) {
        return { ok: false, problem: `${at} is not plain data` };
      }
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor)) return { ok: false, problem: `${at} is an accessor, not plain data` };
      const propKey = key;
      stack.push({
        kind: "visit",
        value: descriptor.value,
        where: at,
        depth: depth + 1,
        assign: cloned => {
          if (array) (clone as unknown[])[Number(propKey)] = cloned;
          else Object.defineProperty(clone, propKey, { value: cloned, enumerable: true, writable: true, configurable: true });
        },
      });
    }
  }
  return { ok: true, value: clonedRoot };
}

/** Iterative, depth-bounded plain-data check matching scripts/tooling/parity-lib.mjs's notData. */
export function notPlainMountData(root: unknown, rootPath: string, maxDepth: number = MAX_MOUNT_DATA_DEPTH): string | null {
  const result = checkAndClonePlainData(root, rootPath, maxDepth);
  return result.ok ? null : result.problem;
}

type ValidatedProps = { ok: true; props: Record<string, unknown> } | { ok: false; problem: string };

/** Validates mount props once and returns a frozen plain-data clone, or the refusal diagnostic. */
export function cloneValidatedMountProps(
  componentName: string,
  props: unknown,
  declared: ReadonlySet<string> | readonly string[] | null | undefined,
): ValidatedProps {
  if (!declared) return { ok: false, problem: `${componentName} has no declared props list at the mount boundary` };
  const allowed = declared instanceof Set ? declared : new Set(declared);
  if (!isPlainObject(props)) return { ok: false, problem: `mount props for ${componentName} must be a plain object` };
  const safe: Record<string, unknown> = {};
  const keys = Reflect.ownKeys(props);
  for (const key of keys) {
    if (typeof key !== "string" || key.startsWith("__v")) {
      return { ok: false, problem: `mount props.${String(key)} is not plain data` };
    }
    const descriptor = Object.getOwnPropertyDescriptor(props, key);
    if (!descriptor || !("value" in descriptor)) return { ok: false, problem: `mount props.${key} is an accessor, not plain data` };
    if (key !== "id" && !allowed.has(key)) {
      return { ok: false, problem: `mount props ${key} are not ${componentName} props: only declared props and an id hook may reach the component` };
    }
    const cloned = checkAndClonePlainData(descriptor.value, `mount props.${key}`, MAX_MOUNT_DATA_DEPTH, 1);
    if (!cloned.ok) return { ok: false, problem: cloned.problem };
    Object.defineProperty(safe, key, { value: cloned.value, enumerable: true, writable: true, configurable: true });
  }
  return { ok: true, props: Object.freeze(safe) };
}

/** Validates props passed to a component mount against the declared props contract plus the id hook. */
export function validateMountProps(
  componentName: string,
  props: unknown,
  declared: ReadonlySet<string> | readonly string[] | null | undefined,
): string | null {
  const result = cloneValidatedMountProps(componentName, props, declared);
  return result.ok ? null : result.problem;
}

/**
 * Asserts mount props against the frozen declared props injected by parity.mjs, throwing PARITY_REFUSAL on failure.
 * Returns the frozen plain-data clone so callers mount from the exact validated data without re-reading input.props.
 */
export function assertParityProps(componentName: string, props: unknown): Record<string, unknown> {
  const host = window as unknown as { __parityDeclaredProps?: readonly string[]; __parityRefusal?: string };
  const result = cloneValidatedMountProps(componentName, props, host.__parityDeclaredProps);
  if (!result.ok) {
    host.__parityRefusal = result.problem;
    throw new Error(`${PARITY_REFUSAL_PREFIX}${result.problem}`);
  }
  return result.props;
}
