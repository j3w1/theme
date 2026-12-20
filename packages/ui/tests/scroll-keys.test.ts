import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import { heldKeys, useAreaKey, waitedKeys } from "../src/primitives/scroll-keys";

afterEach(() => {
  vi.restoreAllMocks();
  expect(heldKeys()).toEqual([]);
  expect(waitedKeys()).toEqual([]);
});

function mountArea(
  initialKey: string,
  onChange: (getKey: () => string) => void,
  onBeforeRelease?: (getKey: () => string) => void,
) {
  const key = ref(initialKey);
  let getKey!: () => string;
  const Area = defineComponent({
    setup() {
      getKey = onBeforeRelease
        ? useAreaKey(() => key.value, () => onChange(getKey), () => onBeforeRelease(getKey))
        : useAreaKey(() => key.value, () => onChange(getKey));
      return () => h("div");
    },
  });
  const wrapper = mount(Area);
  return { wrapper, key, getKey };
}

it("runs onBeforeRelease while the key is still held, right before release on unmount", () => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const events: string[] = [];
  const snapshots: Array<{ key: string; held: string[] }> = [];

  const first = mountArea(
    "alpha",
    () => events.push("first:onChange"),
    getKey => {
      events.push(`first:beforeRelease:${getKey()}`);
      snapshots.push({ key: getKey(), held: heldKeys() });
    },
  );
  const second = mountArea(
    "alpha",
    getKey => events.push(`second:onChange:${getKey()}`),
    getKey => {
      events.push(`second:beforeRelease:${getKey()}`);
      snapshots.push({ key: getKey(), held: heldKeys() });
    },
  );

  try {
    expect(first.getKey()).toBe("alpha");
    expect(second.getKey()).toBe("");
    expect(heldKeys()).toEqual(["alpha"]);
    expect(waitedKeys()).toEqual(["alpha"]);

    first.wrapper.unmount();
    expect(first.getKey()).toBe("");
    expect(second.getKey()).toBe("alpha");
    expect(events).toEqual(["first:beforeRelease:alpha", "second:onChange:alpha"]);
    expect(snapshots).toEqual([{ key: "alpha", held: ["alpha"] }]);
    expect(heldKeys()).toEqual(["alpha"]);
    expect(waitedKeys()).toEqual([]);
  } finally {
    second.wrapper.unmount();
  }

  expect(second.getKey()).toBe("");
  expect(events).toEqual([
    "first:beforeRelease:alpha",
    "second:onChange:alpha",
    "second:beforeRelease:alpha",
  ]);
  expect(snapshots).toEqual([
    { key: "alpha", held: ["alpha"] },
    { key: "alpha", held: ["alpha"] },
  ]);
  expect(heldKeys()).toEqual([]);
});

it("runs onBeforeRelease while the key is still held, right before release on key change", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const events: string[] = [];
  const snapshots: Array<{ key: string; held: string[] }> = [];

  const area = mountArea(
    "first",
    getKey => events.push(`area:onChange:${getKey()}`),
    getKey => {
      events.push(`area:beforeRelease:${getKey()}`);
      snapshots.push({ key: getKey(), held: heldKeys() });
    },
  );
  let waiter: ReturnType<typeof mountArea> | undefined;

  try {
    expect(area.getKey()).toBe("first");

    // Changing from one held key to another runs onBeforeRelease while the old key is held, before acquiring the new key.
    area.key.value = "second";
    await nextTick();
    expect(area.getKey()).toBe("second");
    expect(heldKeys()).toEqual(["second"]);
    expect(events).toEqual(["area:beforeRelease:first", "area:onChange:second"]);
    expect(snapshots).toEqual([{ key: "first", held: ["first"] }]);

    // Changing to an empty key runs onBeforeRelease while the key is still held, before handing off to a waiter.
    waiter = mountArea("second", getKey => events.push(`waiter:onChange:${getKey()}`));
    expect(waiter.getKey()).toBe("");

    area.key.value = "";
    await nextTick();
    expect(area.getKey()).toBe("");
    expect(waiter.getKey()).toBe("second");
    expect(events).toEqual([
      "area:beforeRelease:first",
      "area:onChange:second",
      "area:beforeRelease:second",
      "waiter:onChange:second",
    ]);
    expect(snapshots).toEqual([
      { key: "first", held: ["first"] },
      { key: "second", held: ["second"] },
    ]);
  } finally {
    area.wrapper.unmount();
    waiter?.wrapper.unmount();
  }
});

it("does not run onBeforeRelease when the area never held a key", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);

  // Empty key on mount, then unmount.
  const emptyUnmount = vi.fn();
  const empty = mountArea("", () => undefined, emptyUnmount);
  expect(empty.getKey()).toBe("");
  empty.wrapper.unmount();
  expect(emptyUnmount).not.toHaveBeenCalled();

  // Empty key changed to a held key does not fire onBeforeRelease for the empty key.
  const fromEmptyBeforeRelease = vi.fn();
  const fromEmptyChange = vi.fn();
  const fromEmpty = mountArea("", fromEmptyChange, fromEmptyBeforeRelease);
  try {
    fromEmpty.key.value = "fresh";
    await nextTick();
    expect(fromEmpty.getKey()).toBe("fresh");
    expect(fromEmptyBeforeRelease).not.toHaveBeenCalled();
    expect(fromEmptyChange).toHaveBeenCalledTimes(1);
  } finally {
    fromEmpty.wrapper.unmount();
  }
  expect(fromEmptyBeforeRelease).toHaveBeenCalledTimes(1);

  // Duplicate key waiting on another mounted area: changing key or unmounting while waiting never runs onBeforeRelease.
  const owner = mountArea("shared", () => undefined);
  const waiterChangeBeforeRelease = vi.fn();
  const waiterChange = mountArea("shared", () => undefined, waiterChangeBeforeRelease);
  const waiterUnmountBeforeRelease = vi.fn();
  const waiterUnmount = mountArea("shared", () => undefined, waiterUnmountBeforeRelease);
  try {
    expect(owner.getKey()).toBe("shared");
    expect(waiterChange.getKey()).toBe("");
    expect(waiterUnmount.getKey()).toBe("");
    expect(waitedKeys()).toEqual(["shared"]);

    waiterChange.key.value = "other";
    await nextTick();
    expect(waiterChange.getKey()).toBe("other");
    expect(waiterChangeBeforeRelease).not.toHaveBeenCalled();

    waiterUnmount.wrapper.unmount();
    expect(waiterUnmountBeforeRelease).not.toHaveBeenCalled();
    expect(waitedKeys()).toEqual([]);
  } finally {
    waiterChange.wrapper.unmount();
    owner.wrapper.unmount();
  }
});

it("preserves existing two-argument useAreaKey behaviour", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const firstChanges: string[] = [];
  const secondChanges: string[] = [];

  const first = mountArea("pane-a", getKey => firstChanges.push(getKey()));
  const second = mountArea("pane-a", getKey => secondChanges.push(getKey()));
  try {
    expect(first.getKey()).toBe("pane-a");
    expect(second.getKey()).toBe("");
    expect(firstChanges).toEqual([]);
    expect(secondChanges).toEqual([]);

    await Promise.resolve();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('scrollKey "pane-a"');

    first.key.value = "pane-b";
    await nextTick();
    expect(first.getKey()).toBe("pane-b");
    expect(second.getKey()).toBe("pane-a");
    expect(firstChanges).toEqual(["pane-b"]);
    expect(secondChanges).toEqual(["pane-a"]);
    expect(heldKeys().sort()).toEqual(["pane-a", "pane-b"]);
    expect(waitedKeys()).toEqual([]);
  } finally {
    first.wrapper.unmount();
    second.wrapper.unmount();
  }
});
