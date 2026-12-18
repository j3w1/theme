import catalogue from "../../../exports/ui/components.json";
import { describe, expect, it } from "vitest";
import { components, DEFAULT_J3_CONFIG } from "../src/index";

describe("generated public API metadata", () => {
  it("describes every core component and agrees with its Vue props and events", () => {
    expect(catalogue.components.map(({ name }) => name).sort())
      .toEqual(Object.keys(components).sort());

    for (const entry of catalogue.components) {
      expect(entry.import).toBe("@j3w1/ui");
      const component = components[entry.name as keyof typeof components];
      const runtimeEvents = component.emits ?? [];
      expect(Object.keys(entry.props).sort()).toEqual(Object.keys(component.props ?? {}).sort());
      expect(Object.keys(entry.events).sort()).toEqual(
        (Array.isArray(runtimeEvents) ? [...runtimeEvents] : Object.keys(runtimeEvents)).sort(),
      );

      for (const [name, prop] of Object.entries(entry.props)) {
        const runtimeProp = (component.props as Record<string, { default?: unknown }>)[name];
        expect(prop?.default).toEqual(runtimeProp.default);
        if (prop && "fallback" in prop) {
          expect(prop.fallback).toEqual(DEFAULT_J3_CONFIG[name as keyof typeof DEFAULT_J3_CONFIG]);
        }
      }
    }
  });
});
