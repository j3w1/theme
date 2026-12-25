import catalogue from "../../../exports/ui/components.json";
import { describe, expect, it } from "vitest";
import { components, DEFAULT_J3_CONFIG } from "../src/index";
import {
  J3ApiTable,
  J3Callout,
  J3DocsLayout,
  J3DocsOutline,
  J3DocsSearch,
  J3DosAndDonts,
  J3ExampleFrame,
  J3PageActions,
  J3Pager,
  J3VersionSwitch,
} from "../src/docs";

const subpathComponents = {
  "@j3w1/ui/docs": {
    J3ApiTable,
    J3Callout,
    J3DocsLayout,
    J3DocsOutline,
    J3DocsSearch,
    J3DosAndDonts,
    J3ExampleFrame,
    J3PageActions,
    J3Pager,
    J3VersionSwitch,
  },
} as const;

describe("generated public API metadata", () => {
  it("describes every core and subpath component and agrees with its Vue props and events", () => {
    const coreEntries = catalogue.components.filter((entry) => entry.import === "@j3w1/ui");
    expect(coreEntries.map(({ name }) => name).sort())
      .toEqual(Object.keys(components).sort());

    const docsEntries = catalogue.components.filter((entry) => entry.import === "@j3w1/ui/docs");
    expect(docsEntries.map(({ name }) => name).sort())
      .toEqual(Object.keys(subpathComponents["@j3w1/ui/docs"]).sort());
    for (const { name } of docsEntries) {
      expect(name in components).toBe(false);
    }

    for (const entry of catalogue.components) {
      const registry = entry.import === "@j3w1/ui"
        ? components
        : subpathComponents[entry.import as keyof typeof subpathComponents];
      expect(registry, `unknown import entry ${entry.import}`).toBeDefined();
      const component = registry[entry.name as keyof typeof registry] as {
        props?: Record<string, { default?: unknown }>;
        emits?: string[] | Record<string, unknown>;
      };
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
