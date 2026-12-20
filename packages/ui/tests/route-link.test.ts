import { mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import { routeLink, type J3RouteLocation } from "../src/primitives/route-link";

afterEach(() => {
  vi.restoreAllMocks();
});

const Probe = defineComponent({
  props: {
    to: { type: [String, Object] as unknown as () => J3RouteLocation | undefined, default: undefined },
    href: { type: String, default: undefined },
  },
  setup(props) {
    return () => {
      const link = routeLink(props.to, props.href);
      return link
        ? h("a", { href: link.href, target: link.target, rel: link.rel, onClick: link.onClick }, "Go")
        : h("button", { type: "button" }, "Go");
    };
  },
});

it("resolves to with $router, calls router.push on plain left click, and leaves modified clicks native", async () => {
  const push = vi.fn();
  const resolve = vi.fn((to: J3RouteLocation) => ({
    href: typeof to === "string" ? `/base${to}` : `/r/${String(to.name)}`,
  }));
  const wrapper = mount(Probe, {
    props: { to: "/docs" },
    global: { config: { globalProperties: { $router: { resolve, push } } } },
  });
  const anchor = wrapper.get("a");
  expect(anchor.attributes("href")).toBe("/base/docs");
  expect(anchor.attributes("target")).toBeUndefined();

  // Modified clicks stay native and do not call router.push or preventDefault.
  for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { shiftKey: true }, { button: 1 }]) {
    const event = new MouseEvent("click", { bubbles: true, cancelable: true, ...init });
    anchor.element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  }
  expect(push).not.toHaveBeenCalled();

  // Plain unmodified left click prevents default and calls router.push(to).
  const plain = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
  anchor.element.dispatchEvent(plain);
  expect(plain.defaultPrevented).toBe(true);
  expect(push).toHaveBeenCalledTimes(1);
  expect(push).toHaveBeenCalledWith("/docs");

  // Reactive update of to resolves the new route.
  await wrapper.setProps({ to: { name: "settings" } });
  expect(wrapper.get("a").attributes("href")).toBe("/r/settings");
  const next = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
  wrapper.get("a").element.dispatchEvent(next);
  expect(next.defaultPrevented).toBe(true);
  expect(push).toHaveBeenLastCalledWith({ name: "settings" });
});

it("returns null with a dev warning when to is given without a router", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const wrapper = mount(Probe, { props: { to: "/docs" } });
  expect(wrapper.element.tagName).toBe("BUTTON");
  expect(warn.mock.calls.some((args) => /router/i.test(String(args[0])))).toBe(true);
});

it("gives href precedence over to, refuses unsafe urls, and warns nothing when href is present", () => {
  const push = vi.fn();
  const resolve = vi.fn(() => ({ href: "/from-router" }));
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

  const internal = mount(Probe, {
    props: { to: "/from-router", href: "/explicit" },
    global: { config: { globalProperties: { $router: { resolve, push } } } },
  });
  expect(internal.get("a").attributes("href")).toBe("/explicit");
  expect(resolve).not.toHaveBeenCalled();
  const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
  internal.get("a").element.dispatchEvent(click);
  expect(click.defaultPrevented).toBe(false);
  expect(push).not.toHaveBeenCalled();

  const external = mount(Probe, { props: { to: "/ignored", href: "https://example.com" } });
  expect(external.get("a").attributes()).toMatchObject({ href: "https://example.com", target: "_blank", rel: "noopener noreferrer" });
  expect(warn).not.toHaveBeenCalled();

  // Refused href still wins (renders button, does not fall back to to).
  const unsafeHref = mount(Probe, {
    props: { to: "/safe", href: "javascript:alert(1)" },
    global: { config: { globalProperties: { $router: { resolve, push } } } },
  });
  expect(unsafeHref.element.tagName).toBe("BUTTON");

  // Refused href returned by router.resolve also renders a button.
  const unsafeResolved = mount(Probe, {
    props: { to: "/bad" },
    global: { config: { globalProperties: { $router: { resolve: () => ({ href: "javascript:alert(1)" }), push } } } },
  });
  expect(unsafeResolved.element.tagName).toBe("BUTTON");
});
