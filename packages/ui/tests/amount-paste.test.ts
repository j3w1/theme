import { mount } from "@vue/test-utils";
import { h, nextTick, type Component } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { J3AmountField, J3FxConverter, J3Provider } from "../src/index";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

// D-088: both fields read pasted and dropped text with the same rules.
describe.each<{ name: string; component: Component; model: string; currency: string; message: string; extra?: Record<string, unknown> }>([
  { name: "J3AmountField", component: J3AmountField, model: "modelValue", currency: "currency", message: '[role="alert"]' },
  { name: "J3FxConverter", component: J3FxConverter, model: "amount", currency: "from", message: ".j3-fxc-unavailable", extra: { to: "EUR" } },
])("$name pasted amounts (D-088)", ({ component, model, currency, message, extra }) => {
  const field = (pasteLocale?: string) => mount(component, {
    attachTo: document.body,
    props: { ...extra, [model]: 45, [currency]: "EUR", ...(pasteLocale === undefined ? {} : { pasteLocale }) },
  });
  const paste = (host: ReturnType<typeof field>, text: string) =>
    host.get("input").trigger("paste", { clipboardData: { getData: () => text } });
  const drop = (host: ReturnType<typeof field>, text: string) =>
    host.get("input").trigger("drop", { dataTransfer: { getData: () => text } });

  it.each<[string | undefined, string, number, string]>([
    [undefined, "1,234.56", 1234.56, "1,234.56"],
    ["de-DE", "1.234,56", 1234.56, "1,234.56"],
    ["de-DE", "1234,56", 1234.56, "1,234.56"],
    ["de-DE", "1.234", 1234, "1,234.00"],
    ["de-DE", "1,23", 1.23, "1.23"],
    // The kit's own format, where it cannot be a number in the stated one.
    ["de-DE", "1,234.56", 1234.56, "1,234.56"],
    ["de-DE", "12.50", 12.5, "12.50"],
    ["de-DE", "1.234,56 €", 1234.56, "1,234.56"],
    ["de-DE", "€ 1.234,56", 1234.56, "1,234.56"],
    // A plain, a no-break, a narrow no-break and a thin space.
    ["fr-FR", "1 234,56", 1234.56, "1,234.56"],
    ["fr-FR", "1\u00a0234,56", 1234.56, "1,234.56"],
    ["fr-FR", "1\u202f234,56", 1234.56, "1,234.56"],
    ["fr-FR", "1\u2009234,56", 1234.56, "1,234.56"],
    ["de-CH", "1'234.56", 1234.56, "1,234.56"],
    ["de-CH", "1\u2019234.56", 1234.56, "1,234.56"],
  ])("from %s, %j is %d", async (pasteLocale, text, amount, shown) => {
    for (const insert of [paste, drop]) {
      const host = field(pasteLocale);
      await insert(host, text);
      expect(host.emitted(`update:${model}`)).toEqual([[amount]]);
      expect(host.get("input").element.value).toBe(shown);
      expect(host.find(message).exists()).toBe(false);
      host.unmount();
    }
  });

  it.each<[string | undefined, string, string]>([
    [undefined, "1.234,56", "1,234.56"],
    [undefined, "1.234", "1,234.56"],
    [undefined, "1 234,56", "1,234.56"],
    // A fraction with three decimals, never 125.
    [undefined, "0,125", "1,234.56"],
    ["de-DE", "0.125", "1.234,56"],
    ["de-DE", "0,125", "1.234,56"],
    // Two readings: 1.234 with a comma decimal, or one thousand in the kit's format.
    ["de-DE", "1,234", "1.234,56"],
    ["de-DE", "1.23.456", "1.234,56"],
    ["de-DE", "1.234,567", "1.234,56"],
    ["de-DE", "1.234,", "1.234,56"],
    ["de-DE", "1.234,56 $", "1.234,56"],
    ["de-DE", "€1.234,56 €", "1.234,56"],
    ["de-DE", "1.234,56 EUR", "1.234,56"],
    ["fr-FR", "1.234,56", "1\u202f234,56"],
    ["en-IN", "12,34,567.89", "1,234.56"],
  ])("from %s, %j is refused and changes nothing", async (pasteLocale, text, example) => {
    for (const insert of [paste, drop]) {
      const host = field(pasteLocale);
      await insert(host, text);
      const input = host.get("input");
      expect(host.emitted(`update:${model}`)).toBeUndefined();
      expect(input.element.value).toBe("45.00");
      const error = host.get(message);
      expect(error.text()).toContain(`Use digits like ${example}`);
      expect(input.attributes("aria-invalid")).toBe("true");
      expect(input.attributes("aria-describedby")).toBe(error.attributes("id"));

      await insert(host, "7");
      expect(host.emitted(`update:${model}`)).toEqual([[7]]);
      expect(host.find(message).exists()).toBe(false);
      expect(input.attributes("aria-invalid")).toBeUndefined();
      host.unmount();
    }
  });

  it("never takes the source format from the provider", async () => {
    const onUpdate = vi.fn();
    const host = mount(J3Provider, {
      props: { locale: "de-DE" },
      slots: { default: () => h(component, { [model]: 45, [currency]: "EUR", [`onUpdate:${model}`]: onUpdate }) },
    });
    await host.get("input").trigger("paste", { clipboardData: { getData: () => "1.234" } });
    expect(onUpdate).not.toHaveBeenCalled();
    await host.get("input").trigger("paste", { clipboardData: { getData: () => "1,234.56" } });
    expect(onUpdate.mock.calls).toEqual([[1234.56]]);
    host.unmount();
  });

  it.each(["not a locale", "xx"])("treats the unknown locale %j as unset and warns once", async (pasteLocale) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const host = field(pasteLocale);
    await paste(host, "1.234,56");
    expect(host.get(message).text()).toContain("Use digits like 1,234.56");
    await paste(host, "1,234.56");
    expect(host.emitted(`update:${model}`)).toEqual([[1234.56]]);
    await nextTick();
    expect(warn.mock.calls.filter(([text]) => String(text).includes("pasteLocale"))).toHaveLength(1);
    host.unmount();
  });
});
