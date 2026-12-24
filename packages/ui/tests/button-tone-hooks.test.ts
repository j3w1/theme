import { readFileSync } from "node:fs";
import path from "node:path";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { h, provide } from "vue";
import { J3Button, J3Dialog, J3Drawer } from "../src/index";
import { buttonLook, type ButtonLook, type ButtonState } from "./helpers/button-cascade";
import { readUiStyles } from "./helpers/styles";

// #450: v1.38 gives the dialog's close and footer buttons their own look (docs-site-v1.38.html:1310, 1314 and 1315).
// J3Button takes it through documented --j3-button-* hooks that J3Dialog (and so J3Drawer) sets.
enableAutoUnmount(afterEach);

const css = readUiStyles();
const v5 = (role: string) => `var(--color-v5-${role})`;
const frame = (borderColor: string) => ({ borderWidth: "var(--v5-size-hair)", borderStyle: "solid", borderColor });
const noFrame = { borderWidth: "0", borderStyle: "none", borderColor: "currentColor" };
const STATES: Array<[string, ButtonState[]]> = [
  ["rest", []], ["hover", ["hover"]], ["pressed", ["active"]], ["mouse press", ["hover", "active"]], ["focus", ["focus-visible"]],
];

function open(component: typeof J3Dialog | typeof J3Drawer) {
  return mount({
    setup() {
      provide("j3-specimen", true);
      return () => h(component as typeof J3Dialog, { open: true, title: "Delete draft?" }, {
        default: () => h(J3Button, { id: "body-danger", variant: "danger" }, () => "Body"),
        footer: () => [
          h(J3Button, { id: "cancel" }, () => "Cancel"),
          h(J3Button, { id: "quiet", variant: "tertiary" }, () => "Skip"),
          h(J3Button, { id: "delete", variant: "danger" }, () => "Delete"),
          h(J3Button, { id: "off", variant: "danger", disabled: true }, () => "Delete"),
          h(J3Button, { id: "cancel-off", disabled: true }, () => "Cancel"),
        ],
      });
    },
  }, { attachTo: document.body }).element.parentElement!;
}

/** happy-dom has no layout, so the measured row flag is set by hand. */
function look(root: Element, selector: string, states: ButtonState[], { row = false, forced = false } = {}): ButtonLook {
  const el = root.querySelector(selector)!;
  el.toggleAttribute("data-j3-in-row", row);
  return buttonLook(css, el, states, forced);
}

describe.each([["J3Dialog", J3Dialog], ["J3Drawer", J3Drawer]] as const)("%s button tones (#450)", (_, component) => {
  it("gives the header close v1.38's bright label with no frame, text on hover, and no pressed fill", () => {
    const root = open(component as typeof J3Dialog);
    const expected: Record<string, Partial<ButtonLook>> = {
      rest: { color: v5("bright"), background: "transparent" },
      hover: { color: v5("text"), background: v5("hover") },
      pressed: { color: v5("bright"), background: "transparent" },
      "mouse press": { color: v5("text"), background: v5("hover") },
      focus: { color: v5("bright"), background: "transparent" },
    };
    for (const [name, states] of STATES) {
      expect(look(root, ".j3-dialog-close", states), name).toEqual({ ...expected[name], ...noFrame });
    }
    // Beside header actions the row look still applies, as v1.38's in-action-row rule outranks the header's.
    expect(look(root, ".j3-dialog-close", [], { row: true }).color).toBe(v5("text"));
    expect(look(root, ".j3-dialog-close", ["hover"], { row: true }).color).toBe(v5("heading"));
  });

  it("keeps a footer secondary bright in its row, on canvas in a line frame", () => {
    const root = open(component as typeof J3Dialog);
    for (const [name, states] of STATES) {
      const lit = states.includes("hover") || states.includes("focus-visible");
      expect(look(root, "#cancel", states, { row: true }), name).toEqual({
        color: lit ? v5("heading") : v5("bright"),
        background: states.includes("hover") ? v5("hover") : v5("canvas"),
        ...frame(v5("line")),
      });
    }
  });

  it("fills a footer danger button with canvas, also when pressed, and keeps its danger label on hover", () => {
    const root = open(component as typeof J3Dialog);
    for (const [name, states] of STATES) {
      expect(look(root, "#delete", states, { row: true }), name).toEqual({
        color: v5("danger"),
        background: states.includes("hover") ? v5("hover") : v5("canvas"),
        ...frame(v5("active")),
      });
    }
  });

  it("leaves disabled and tertiary footer buttons and the body's buttons on J3Button's own look", () => {
    const root = open(component as typeof J3Dialog);
    expect(look(root, "#off", [], { row: true })).toEqual({ color: v5("danger"), background: "transparent", ...frame(v5("disabled-border")) });
    expect(look(root, "#cancel-off", [], { row: true })).toEqual({ color: v5("bright"), background: "transparent", ...frame(v5("disabled-border")) });
    expect(look(root, "#quiet", [], { row: true }).color).toBe(v5("text"));
    expect(look(root, "#quiet", ["active"], { row: true }).background).toBe(v5("select"));
    expect(look(root, "#body-danger", []).background).toBe("transparent");
    expect(look(root, "#body-danger", ["hover"]).color).toBe(v5("heading"));
  });

  it("keeps the close button's shipped frame under forced colours", () => {
    const root = open(component as typeof J3Dialog);
    expect(look(root, ".j3-dialog-close", [], { forced: true })).toMatchObject(frame("transparent"));
  });
});

describe("J3Button tone hook defaults (#450)", () => {
  it("falls back to the shipped look outside a dialog", () => {
    const root = mount(() => h("div", [
      h(J3Button, { id: "secondary" }, () => "Save"),
      h(J3Button, { id: "danger", variant: "danger" }, () => "Delete"),
      h(J3Button, { id: "icon", variant: "tertiary", icon: "close", "aria-label": "Close" }),
    ]), { attachTo: document.body }).element.parentElement!;
    expect(look(root, "#secondary", [], { row: true }).color).toBe(v5("text"));
    expect(look(root, "#danger", [])).toEqual({ color: v5("danger"), background: "transparent", ...frame(v5("active")) });
    expect(look(root, "#danger", ["active"]).background).toBe(v5("select"));
    expect(look(root, "#danger", ["hover"]).color).toBe(v5("heading"));
    expect(look(root, "#icon", [])).toEqual({ color: v5("text"), background: "transparent", ...frame("transparent") });
    expect(look(root, "#icon", ["active"]).background).toBe(v5("select"));
  });

  it("documents every hook, and only J3Button's own stylesheet reads one", () => {
    const button = readFileSync(path.resolve(__dirname, "../src/styles/components/j3button.css"), "utf8");
    const hooks = [...new Set(css.match(/--j3-button-[a-z-]+/g))].sort();
    expect(hooks).toHaveLength(11);
    const contract = readFileSync(path.resolve(__dirname, "../../../exports/ui/contracts/j3button.json"), "utf8");
    for (const hook of hooks) {
      expect(button, hook).toContain(`var(${hook}, `);
      expect(contract, hook).toContain(hook);
    }
    expect(css.match(/var\(--j3-button-/g)).toHaveLength(button.match(/var\(--j3-button-/g)!.length);
  });
});
