import { afterEach, expect, it, vi } from "vitest";
import { returnFocus } from "../src/primitives/interaction";

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

it("returns focus to the opener without scrolling", () => {
  const opener = document.body.appendChild(document.createElement("button"));
  const field = document.body.appendChild(document.createElement("input"));
  field.focus();
  const focus = vi.spyOn(opener, "focus");
  returnFocus(opener);
  expect(document.activeElement).toBe(opener);
  expect(focus).toHaveBeenCalledWith({ preventScroll: true });
});

it.each(["open", "closed"] as const)("returns focus in a shadow root with mode %s", mode => {
  const host = document.body.appendChild(document.createElement("div"));
  const root = host.attachShadow({ mode });
  const opener = root.appendChild(document.createElement("button"));
  const field = root.appendChild(document.createElement("input"));
  field.focus();
  expect(root.activeElement).toBe(field);
  field.remove();
  returnFocus(opener);
  expect(root.activeElement).toBe(opener);
});

it("leaves focus alone when the opener is missing, detached, disabled or inert", () => {
  const field = document.body.appendChild(document.createElement("input"));
  field.focus();
  const opener = document.createElement("button");
  const focus = vi.spyOn(opener, "focus");
  returnFocus(null);
  returnFocus(undefined);
  returnFocus(opener);
  const parent = document.body.appendChild(document.createElement("div"));
  parent.appendChild(opener);
  opener.disabled = true;
  returnFocus(opener);
  opener.disabled = false;
  parent.setAttribute("inert", "");
  returnFocus(opener);
  parent.removeAttribute("inert");
  opener.setAttribute("inert", "");
  returnFocus(opener);
  expect(focus).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(field);
});

it("returns focus to a slotted opener in the light DOM", () => {
  const host = document.body.appendChild(document.createElement("div"));
  const root = host.attachShadow({ mode: "open" });
  const slot = root.appendChild(document.createElement("slot"));
  const opener = host.appendChild(document.createElement("button"));
  const field = root.appendChild(document.createElement("input"));
  expect(slot.assignedElements()).toContain(opener);
  field.focus();
  returnFocus(opener);
  expect(document.activeElement).toBe(opener);
});
