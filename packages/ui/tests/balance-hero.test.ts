import { flushPromises, mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import UI, {
  components,
  J3AmountField,
  J3BalanceHero,
  J3Field,
  J3Fieldset,
  J3Money,
  J3Provider,
  J3QuickActions,
} from "../src/index";
import { formatMoneyParts, J3_PRIVACY_KEY, resetPrivacyMode } from "../src/primitives/money";
import { readUiStyles } from "./helpers/styles";

beforeEach(() => {
  try { sessionStorage.removeItem("j3-privacy"); } catch {}
  resetPrivacyMode();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(20, 20, 112, 24));
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
});

afterEach(() => {
  vi.restoreAllMocks();
  try { sessionStorage.removeItem("j3-privacy"); } catch {}
  resetPrivacyMode();
  document.body.innerHTML = "";
});

describe("C3-14 exports and global registration", () => {
  it("exports J3BalanceHero, J3AmountField and J3QuickActions and registers them globally", () => {
    expect(J3BalanceHero).toBeDefined();
    expect(J3AmountField).toBeDefined();
    expect(J3QuickActions).toBeDefined();
    expect(components.J3BalanceHero).toBe(J3BalanceHero);
    expect(components.J3AmountField).toBe(J3AmountField);
    expect(components.J3QuickActions).toBe(J3QuickActions);

    const host = mount(
      defineComponent({
        template: `<div><J3BalanceHero :amount="100" /><J3AmountField :model-value="50" /><J3QuickActions /></div>`,
      }),
      { global: { plugins: [UI] } },
    );
    expect(host.find('[data-j3-cmp="J3BalanceHero"]').exists()).toBe(true);
    expect(host.find('[data-j3-cmp="J3AmountField"]').exists()).toBe(true);
    expect(host.find('[data-j3-cmp="J3QuickActions"]').exists()).toBe(true);
    host.unmount();
  });
});

describe("J3BalanceHero", () => {
  it("renders live state with title, hero J3Money, approx conversion, asOf freshness and privacy eye", () => {
    const wrapper = mount(J3BalanceHero, {
      props: {
        label: "Treasury balance",
        amount: 126480.5,
        currency: "USD",
        approxAmount: 916793.9,
        approxCurrency: "CNY",
        change: { pct: 2.4, amount: 2960 },
        sparkline: [118200, 119450, 121300, 126480.5],
        asOf: "14:02",
      },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3BalanceHero");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(wrapper.find("h2").text()).toBe("Treasury balance");
    expect(wrapper.find(".j3-balance-hero-fresh").text()).toBe("As of 14:02");
    expect(wrapper.find(".j3-balance-hero-fresh").classes()).not.toContain("j3-balance-hero-fresh--stale");

    const heroMoney = wrapper.find(".j3-balance-hero-main [data-j3-cmp='J3Money']");
    expect(heroMoney.exists()).toBe(true);
    expect(heroMoney.find(".j3-money-num").text()).toBe("$126,480.50");
    expect(heroMoney.find(".j3-money-code").text()).toBe("USD");
    expect(heroMoney.find(".j3-change-pill-text").text()).toBe("$2,960.00 (2.40%)");
    expect(heroMoney.find(".j3-mini-spark").exists()).toBe(true);

    const approx = wrapper.find(".j3-balance-hero-approx");
    expect(approx.exists()).toBe(true);
    expect(approx.text()).toContain("≈");
    expect(approx.find(".j3-money-num").text()).toBe("¥916,793.90");
    expect(approx.find(".j3-money-code").text()).toBe("CNY");

    const eye = wrapper.find("button.j3-balance-hero-eye");
    expect(eye.exists()).toBe(true);
    expect(eye.attributes("aria-label")).toBe("Hide amounts");
    expect(eye.attributes("aria-pressed")).toBe("false");
    wrapper.unmount();
  });

  it("toggles session privacy mode via usePrivacyMode, masks hero, approx and sibling J3Money, and emits privacy", async () => {
    const events: boolean[] = [];
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () => [
              h(J3BalanceHero, {
                label: "Treasury balance",
                amount: 126480.5,
                currency: "USD",
                approxAmount: 916793.9,
                approxCurrency: "CNY",
                change: { pct: 2.4, amount: 2960 },
                asOf: "14:02",
                onPrivacy: (masked: boolean) => events.push(masked),
              }),
              h(J3Money, { id: "sibling-money", amount: 500, currency: "USD", signed: true }),
            ]);
        },
      }),
    );

    const hero = wrapper.find('[data-j3-cmp="J3BalanceHero"]');
    const eye = wrapper.find("button.j3-balance-hero-eye");
    expect(wrapper.find("#sibling-money").classes()).not.toContain("j3-money--masked");

    await eye.trigger("click");
    await nextTick();

    expect(events).toEqual([true]);
    expect(hero.classes()).toContain("j3-balance-hero--masked");
    expect(eye.attributes("aria-pressed")).toBe("true");
    expect(eye.attributes("aria-label")).toBe("Show amounts");
    expect(sessionStorage.getItem("j3-privacy")).toBe("1");
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
    expect(wrapper.find(".j3-balance-hero-main .j3-money").classes()).toContain("j3-money--masked");
    expect(wrapper.find(".j3-balance-hero-approx .j3-money").classes()).toContain("j3-money--masked");
    expect(wrapper.find("#sibling-money").classes()).toContain("j3-money--masked");
    expect(wrapper.find(".j3-balance-hero-main .j3-change-pill").exists()).toBe(false);

    await eye.trigger("click");
    await nextTick();

    expect(events).toEqual([true, false]);
    expect(hero.classes()).not.toContain("j3-balance-hero--masked");
    expect(eye.attributes("aria-pressed")).toBe("false");
    expect(eye.attributes("aria-label")).toBe("Hide amounts");
    expect(sessionStorage.getItem("j3-privacy")).toBe("0");
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
    expect(wrapper.find("#sibling-money").classes()).not.toContain("j3-money--masked");
    wrapper.unmount();
  });

  it("renders stale, loading, empty, error states and actions footer slot", async () => {
    const stale = mount(J3BalanceHero, {
      props: { label: "Treasury balance", amount: 126480.5, currency: "USD", asOf: "13:10", stale: true },
    });
    expect(stale.classes()).toContain("j3-balance-hero--stale");
    expect(stale.find(".j3-balance-hero-fresh").classes()).toContain("j3-balance-hero-fresh--stale");
    expect(stale.find(".j3-balance-hero-fresh").text()).toBe("⚠ Stale · as of 13:10");
    expect(stale.find(".j3-balance-hero-approx").exists()).toBe(false);
    stale.unmount();

    const loading = mount(J3BalanceHero, { props: { loading: true } });
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.classes()).toContain("j3-balance-hero--loading");
    expect(loading.find("h2").text()).toBe("Total balance");
    expect(loading.find('[data-j3-cmp="J3Skeleton"]').exists()).toBe(true);
    expect(loading.findAll(".j3-skeleton-line")).toHaveLength(2);
    expect(loading.find("button.j3-balance-hero-eye").exists()).toBe(false);
    loading.unmount();

    const empty = mount(J3BalanceHero, { props: { empty: true } });
    expect(empty.classes()).toContain("j3-balance-hero--empty");
    expect(empty.find("h2").text()).toBe("Total balance");
    expect(empty.find(".j3-fin-empty-zero").text()).toBe("0");
    expect(empty.find(".j3-fin-empty-title").text()).toBe("No balance yet");
    expect(empty.find(".j3-fin-empty-cap").text()).toBe("Add funds or link a settlement account.");
    empty.unmount();

    const error = mount(J3BalanceHero, { props: { error: "Could not refresh balances." } });
    expect(error.classes()).toContain("j3-balance-hero--error");
    expect(error.find("h2").text()).toBe("Total balance");
    expect(error.find('[data-j3-cmp="J3ErrorState"]').exists()).toBe(true);
    expect(error.text()).toContain("Balance unavailable");
    expect(error.text()).toContain("Could not refresh balances.");
    await error.find(".j3-error-state-retry").trigger("click");
    expect(error.emitted("retry")).toHaveLength(1);
    error.unmount();

    const withActions = mount(J3BalanceHero, {
      props: { amount: 5000, currency: "USD" },
      slots: { actions: () => h("button", { type: "button", class: "test-act" }, "Transfer") },
    });
    expect(withActions.find("footer.j3-balance-hero-footer .test-act").text()).toBe("Transfer");
    withActions.unmount();
  });

  it("omits approx row when approxAmount is non-finite or approxCurrency is missing", () => {
    const nanApprox = mount(J3BalanceHero, {
      props: { amount: 100, currency: "USD", approxAmount: Number.NaN, approxCurrency: "CNY" },
    });
    expect(nanApprox.find(".j3-balance-hero-approx").exists()).toBe(false);
    nanApprox.unmount();

    const noCur = mount(J3BalanceHero, {
      props: { amount: 100, currency: "USD", approxAmount: 700 },
    });
    expect(noCur.find(".j3-balance-hero-approx").exists()).toBe(false);
    noCur.unmount();
  });

  it("renders cleanly during SSR without browser globals", async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3BalanceHero, {
            label: "Treasury balance",
            amount: 126480.5,
            currency: "USD",
            approxAmount: 916793.9,
            approxCurrency: "CNY",
            change: { pct: 2.4, amount: 2960 },
            sparkline: [118200, 126480.5],
            asOf: "14:02",
          }),
        ),
      ),
    );
    expect(html).toContain('data-j3-cmp="J3BalanceHero"');
    expect(html).toContain("Treasury balance");
    expect(html).toContain("126,480");
    expect(html).toContain("As of 14:02");
  });
});

describe("J3AmountField", () => {
  it("renders editable state with label, Max shortcut, symbol, grouped input, currency selector and quick chips", () => {
    const wrapper = mount(J3AmountField, {
      props: {
        modelValue: 12500,
        currency: "USD",
        label: "Transfer amount",
        max: 50000,
        quickAmounts: [2500, 10000, 25000],
        hint: "Same-day wire cut-off is 16:00.",
      },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3AmountField");
    const label = wrapper.find("label.j3-amount-field-label");
    const input = wrapper.find("input.j3-amount-field-input");
    expect(label.text()).toBe("Transfer amount");
    expect(label.attributes("for")).toBe(input.attributes("id"));
    expect((input.element as HTMLInputElement).value).toBe("12,500.00");
    expect(wrapper.find(".j3-amount-field-sym").text()).toBe("$");
    expect(wrapper.find("button.j3-amount-field-max").text()).toBe("Max 50,000.00");
    expect(wrapper.find(".j3-amount-field-cur").exists()).toBe(true);
    expect(wrapper.find(".j3-amount-field-hint").text()).toBe("Same-day wire cut-off is 16:00.");
    expect(input.attributes("aria-describedby")).toBe(wrapper.find(".j3-amount-field-hint").attributes("id"));

    const chips = wrapper.findAll("button.j3-amount-field-chip");
    expect(chips.map(c => c.text())).toEqual(["$2,500", "$10,000", "$25,000"]);
    expect(chips.every(c => c.attributes("aria-pressed") === "false")).toBe(true);
    wrapper.unmount();
  });

  it("groups digits live via groupDraft, caps decimals to 2 places, cleans paste and normalizes on blur", async () => {
    const wrapper = mount(J3AmountField, {
      attachTo: document.body,
      props: { modelValue: 0, currency: "USD", label: "Amount" },
    });
    const input = wrapper.find("input.j3-amount-field-input");
    const el = input.element as HTMLInputElement;

    await input.trigger("focus");
    expect(wrapper.find(".j3-amount-field-box").classes()).toContain("j3-amount-field-box--focused");
    expect(el.value).toBe("");

    el.value = "1234567.899abc";
    el.setSelectionRange(el.value.length, el.value.length);
    await input.trigger("input");
    expect(el.value).toBe("1,234,567.89");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([1234567.89]);

    // Paste formatted currency text strips symbols and commas cleanly.
    const pasteEvent = new Event("paste", { bubbles: true, cancelable: true }) as ClipboardEvent;
    Object.defineProperty(pasteEvent, "clipboardData", {
      value: { getData: () => "$12,500.00" },
    });
    el.dispatchEvent(pasteEvent);
    await nextTick();
    expect(pasteEvent.defaultPrevented).toBe(true);
    expect(el.value).toBe("12,500.00");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([12500]);

    // Typing a whole number and blurring formats to 2 decimals.
    el.value = "4200";
    el.setSelectionRange(4, 4);
    await input.trigger("input");
    expect(el.value).toBe("4,200");
    await input.trigger("blur");
    expect(wrapper.find(".j3-amount-field-box").classes()).not.toContain("j3-amount-field-box--focused");
    expect(el.value).toBe("4,200.00");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([4200]);

    // Exposed focus() targets the native input.
    wrapper.vm.focus();
    expect(document.activeElement).toBe(el);
    wrapper.unmount();
  });

  it("preserves caret when backspacing right after a grouping comma", async () => {
    const wrapper = mount(J3AmountField, {
      props: { modelValue: 12500, currency: "USD", label: "Amount" },
    });
    const input = wrapper.find("input.j3-amount-field-input");
    const el = input.element as HTMLInputElement;
    await input.trigger("focus");

    // Simulate backspace just after the comma in "12,500.00" (index 3 -> comma deleted leaving "12500.00" at pos 2).
    const beforeEv = new InputEvent("beforeinput", { inputType: "deleteContentBackward", bubbles: true });
    el.setSelectionRange(3, 3);
    el.dispatchEvent(beforeEv);
    el.value = "12500.00";
    el.setSelectionRange(2, 2);
    await input.trigger("input");

    // Deleting just after comma removes the digit before the comma ("2"), leaving "1,500.00".
    expect(el.value).toBe("1,500.00");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([1500]);
    wrapper.unmount();
  });

  it("handles quick amount chips, Max shortcut, over-max invalid state and currency updates", async () => {
    const amount = ref(12500);
    const currency = ref("USD");
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3AmountField, {
              modelValue: amount.value,
              "onUpdate:modelValue": (v: number) => { amount.value = v; },
              currency: currency.value,
              "onUpdate:currency": (c: string) => { currency.value = c; },
              label: "Transfer amount",
              max: 50000,
              quickAmounts: [2500, 10000, 25000],
            });
        },
      }),
    );

    const chips = wrapper.findAll("button.j3-amount-field-chip");
    await chips[1]!.trigger("click");
    expect(amount.value).toBe(10000);
    expect(chips[1]!.attributes("aria-pressed")).toBe("true");
    expect((wrapper.find("input.j3-amount-field-input").element as HTMLInputElement).value).toBe("10,000.00");

    await wrapper.find("button.j3-amount-field-max").trigger("click");
    expect(amount.value).toBe(50000);
    expect((wrapper.find("input.j3-amount-field-input").element as HTMLInputElement).value).toBe("50,000.00");

    // Over-max triggers invalid state with alert message.
    amount.value = 64000;
    await nextTick();
    expect(wrapper.find('[data-j3-cmp="J3AmountField"]').classes()).toContain("j3-amount-field--invalid");
    expect(wrapper.find("input.j3-amount-field-input").attributes("aria-invalid")).toBe("true");
    expect(wrapper.find(".j3-amount-field-err").attributes("role")).toBe("alert");
    expect(wrapper.find(".j3-amount-field-err").text()).toContain("Exceeds limit of 50,000.00 USD");

    // Switch currency via J3Select.
    await wrapper.find(".j3-amount-field-cur .j3-select-trigger").trigger("click");
    await nextTick();
    const penOpt = wrapper.findAll(".j3-select-option").find(o => o.text().includes("PEN"));
    expect(penOpt).toBeDefined();
    await penOpt!.trigger("click");
    await nextTick();
    expect(currency.value).toBe("PEN");
    expect(wrapper.find(".j3-amount-field-sym").text()).toBe("S/");
    expect(wrapper.find(".j3-amount-field-err").text()).toContain("Exceeds limit of 50,000.00 PEN");
    wrapper.unmount();
  });

  it("renders fixed currency coin when only one currency is configured, plus disabled, readonly and loading states", async () => {
    const fixed = mount(J3AmountField, {
      props: { modelValue: 500, currency: "CNY", currencies: ["CNY"], label: "Settlement" },
    });
    expect(fixed.find(".j3-amount-field-cur").exists()).toBe(false);
    expect(fixed.find(".j3-amount-field-cur-fixed").exists()).toBe(true);
    expect(fixed.find('[data-j3-cmp="J3CurrencyCoin"]').exists()).toBe(true);
    expect(fixed.find(".j3-amount-field-sym").text()).toBe("¥");
    fixed.unmount();

    const disabled = mount(J3AmountField, {
      props: { modelValue: 5000, currency: "USD", label: "Transfer amount", max: 50000, quickAmounts: [2500], disabled: true },
    });
    expect(disabled.classes()).toContain("j3-amount-field--disabled");
    expect((disabled.find("input.j3-amount-field-input").element as HTMLInputElement).disabled).toBe(true);
    expect((disabled.find("button.j3-amount-field-max").element as HTMLButtonElement).disabled).toBe(true);
    expect((disabled.find("button.j3-amount-field-chip").element as HTMLButtonElement).disabled).toBe(true);
    expect((disabled.find(".j3-amount-field-cur .j3-select-trigger").element as HTMLButtonElement).disabled).toBe(true);
    disabled.unmount();

    const readonly = mount(J3AmountField, {
      props: { modelValue: 5000, currency: "USD", label: "Locked", max: 50000, quickAmounts: [2500], readonly: true },
    });
    const roInput = readonly.find("input.j3-amount-field-input");
    expect((roInput.element as HTMLInputElement).readOnly).toBe(true);
    expect((readonly.find("button.j3-amount-field-max").element as HTMLButtonElement).disabled).toBe(true);
    expect((readonly.find("button.j3-amount-field-chip").element as HTMLButtonElement).disabled).toBe(true);
    (roInput.element as HTMLInputElement).value = "9999";
    await roInput.trigger("input");
    expect(readonly.emitted("update:modelValue")).toBeUndefined();
    readonly.unmount();

    const loading = mount(J3AmountField, { props: { loading: true } });
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.classes()).toContain("j3-amount-field--loading");
    expect(loading.find('[data-j3-cmp="J3Skeleton"]').exists()).toBe(true);
    expect(loading.findAll(".j3-skeleton-line")).toHaveLength(2);
    loading.unmount();
  });

  it("integrates with J3Field and J3Fieldset without colliding IDs with its internal J3Select", () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Fieldset, { legend: "Wire", disabled: true }, () =>
              h(J3Field, { label: "Amount", hint: "USD or CNY", error: "Required" }, () =>
                h(J3AmountField, { modelValue: 100, currency: "USD", currencies: ["USD", "CNY"] }),
              ),
            );
        },
      }),
    );

    // Drops own label inside J3Field.
    expect(wrapper.find("label.j3-amount-field-label").exists()).toBe(false);
    const fieldLabel = wrapper.find(".j3-field-label");
    const amountInput = wrapper.find("input.j3-amount-field-input");
    const selectTrigger = wrapper.find(".j3-amount-field-cur .j3-select-trigger");

    expect(amountInput.attributes("id")).toBe(fieldLabel.attributes("for"));
    expect(selectTrigger.attributes("id")).not.toBe(amountInput.attributes("id"));
    expect((amountInput.element as HTMLInputElement).disabled).toBe(true);
    expect((selectTrigger.element as HTMLButtonElement).disabled).toBe(true);
    expect(amountInput.attributes("aria-invalid")).toBe("true");
    wrapper.unmount();
  });

  it("renders cleanly during SSR", async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3AmountField, {
            modelValue: 12500,
            currency: "USD",
            label: "Transfer amount",
            max: 50000,
            quickAmounts: [2500, 10000],
          }),
        ),
      ),
    );
    expect(html).toContain('data-j3-cmp="J3AmountField"');
    expect(html).toContain("12,500.00");
    expect(html).toContain("Max 50,000.00");
  });
});

describe("J3QuickActions", () => {
  it("renders default 4 circular actions, emits select on click, and respects chrome selection default", async () => {
    const wrapper = mount(J3QuickActions);

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3QuickActions");
    expect(wrapper.attributes("role")).toBe("group");
    expect(wrapper.attributes("aria-label")).toBe("Quick actions");
    expect(wrapper.attributes("data-j3-selectable")).toBe("false");

    const buttons = wrapper.findAll("button.j3-quick-actions-btn");
    expect(buttons).toHaveLength(4);
    expect(buttons.map(b => b.find(".j3-quick-actions-label").text())).toEqual(["Add", "Send", "Convert", "Request"]);
    expect(wrapper.findAll(".j3-fin-icon")).toHaveLength(4);

    await buttons[1]!.trigger("click");
    expect(wrapper.emitted("select")).toEqual([[{ id: "send", label: "Send", icon: "send", tone: "out" }]]);
    wrapper.unmount();
  });

  it("supports group disabled, per-item disabled, primary tone, custom items and stickyMobile", async () => {
    const disabledGroup = mount(J3QuickActions, { props: { disabled: true } });
    const disabledBtns = disabledGroup.findAll("button.j3-quick-actions-btn");
    expect(disabledBtns.every(b => (b.element as HTMLButtonElement).disabled)).toBe(true);
    await disabledBtns[0]!.trigger("click");
    expect(disabledGroup.emitted("select")).toBeUndefined();
    disabledGroup.unmount();

    const custom = mount(J3QuickActions, {
      props: {
        stickyMobile: true,
        items: [
          { id: "deposit", label: "Deposit", icon: "add", primary: true },
          { id: "wire", label: "Wire", icon: "send", tone: "out", disabled: true },
        ],
      },
    });
    expect(custom.classes()).toContain("j3-quick-actions--sticky-mobile");
    const btns = custom.findAll("button.j3-quick-actions-btn");
    expect(btns[0]!.find(".j3-fin-icon").classes()).toContain("j3-fin-icon--in");
    expect((btns[1]!.element as HTMLButtonElement).disabled).toBe(true);
    await btns[1]!.trigger("click");
    expect(custom.emitted("select")).toBeUndefined();
    await btns[0]!.trigger("click");
    expect(custom.emitted("select")).toEqual([[{ id: "deposit", label: "Deposit", icon: "add", primary: true }]]);
    custom.unmount();
  });

  it("renders cleanly during SSR", async () => {
    const html = await renderToString(
      createSSRApp(() => h(J3Provider, null, () => h(J3QuickActions, { stickyMobile: true }))),
    );
    expect(html).toContain('data-j3-cmp="J3QuickActions"');
    expect(html).toContain("j3-quick-actions--sticky-mobile");
    expect(html).toContain("Add");
    expect(html).toContain("Request");
  });
});

describe("C3-14 stylesheet rules", () => {
  it("keeps component rules in dedicated component stylesheets with zero colour literals", () => {
    const css = readUiStyles();
    expect(css).toContain(".j3-balance-hero");
    expect(css).toContain(".j3-amount-field");
    expect(css).toContain(".j3-quick-actions");
    const literals = css.match(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/gi) ?? [];
    expect(literals).toEqual([]);
  });
});

describe("C3-14 review regressions", () => {
  it("toggles the scoped privacy ref for both amounts without changing session privacy", async () => {
    const privacy = ref(false);
    const hero = mount(J3BalanceHero, {
      props: { amount: 31, approxAmount: 15, approxCurrency: "PEN" },
      global: { provide: { [J3_PRIVACY_KEY as symbol]: privacy } },
    });
    await hero.get(".j3-balance-hero-eye").trigger("click");
    expect(privacy.value).toBe(true);
    expect(hero.findAll(".j3-money--masked")).toHaveLength(2);
    expect(hero.emitted("privacy")).toEqual([[true]]);
    expect(sessionStorage.getItem("j3-privacy")).toBeNull();
    hero.unmount();
  });

  it("uses the only allowed currency initially and after narrowing", async () => {
    const field = mount(J3AmountField, { props: { currencies: ["PEN"], max: 1, modelValue: 2 } });
    expect(field.get(".j3-amount-field-cur-fixed").text()).toContain("PEN");
    expect(field.get('[role="alert"]').text()).toContain("PEN");
    await field.setProps({ currencies: ["CNY"] });
    expect(field.emitted("update:currency")?.at(-1)).toEqual(["CNY"]);
    field.unmount();
  });

  it("honours parent resets during focus and never writes a stale amount on blur", async () => {
    const field = mount(J3AmountField, { props: { modelValue: 100 } });
    const input = field.get("input");
    await input.trigger("focus");
    await field.setProps({ modelValue: 0 });
    expect(input.element.value).toBe("");
    await input.trigger("blur");
    await field.setProps({ readonly: true, modelValue: 2.005 });
    await input.trigger("focus");
    await input.trigger("blur");
    expect(field.emitted("update:modelValue")).toBeUndefined();
    field.unmount();
  });

  it("rejects a duplicate decimal while preserving the original caret", async () => {
    const field = mount(J3AmountField, { props: { modelValue: 12.34 } });
    const input = field.get("input");
    input.element.setSelectionRange(1, 1);
    await input.trigger("beforeinput", { inputType: "insertText", data: "." });
    input.element.value = "1.2.34";
    await input.trigger("input");
    expect(input.element.value).toBe("12.34");
    expect(input.element.selectionStart).toBe(1);
    expect(field.emitted("update:modelValue")).toBeUndefined();
    field.unmount();
  });

  it.each(["$1.005", "1.234,56", "1 234,56", "abc", "12.3.4", "12,34", "12$34", "€1,000",
    "$$1", "1 234", "1,23,456", "1,234.567", "1,23", "1.000", "1-", "--1", "", "9".repeat(400)])(
    "A153 rejects %s without changing the draft or emitting a replacement", async clip => {
      const field = mount(J3AmountField, { props: { modelValue: 45, currency: "USD" } });
      const input = field.get("input");
      await input.trigger("focus");
      const paste = new Event("paste", { bubbles: true, cancelable: true });
      Object.defineProperty(paste, "clipboardData", { value: { getData: () => clip } });
      input.element.dispatchEvent(paste);
      await nextTick();
      expect(paste.defaultPrevented).toBe(true);
      expect(input.element.value).toBe("45.00");
      expect(field.emitted("update:modelValue")).toBeUndefined();
      expect(field.emitted("update:currency")).toBeUndefined();
      expect(input.attributes("aria-invalid")).toBe("true");
      expect(field.get('[role="alert"]').text()).toContain("Use digits like 1,234.56");
      await input.trigger("paste", { clipboardData: { getData: () => "1.01" } });
      expect(field.find('[role="alert"]').exists()).toBe(false);
      expect(input.element.value).toBe("1.01");
      expect(field.emitted("update:modelValue")?.at(-1)).toEqual([1.01]);
      field.unmount();
    },
  );

  it.each([
    ["USD", "$12,500.00", 12500], ["USD", "1,234.56", 1234.56], ["EUR", "€1,000", 1000],
    ["PEN", " S/ 1,000 ", 1000], ["USD", "−50", 0], ["USD", "-$50", 0],
    ["GBP", "£20", 20], ["CNY", "¥2.5", 2.5], ["USD", "1234", 1234],
  ] as const)("A153 accepts %s paste %s without switching currency", async (currency, clip, expected) => {
    const field = mount(J3AmountField, { props: { modelValue: 30, currency } });
    await field.get("input").trigger("paste", { clipboardData: { getData: () => clip } });
    expect(field.emitted("update:modelValue")?.at(-1)).toEqual([expected]);
    expect(field.emitted("update:currency")).toBeUndefined();
    expect(field.find('[role="alert"]').exists()).toBe(false);
    field.unmount();
  });

  it("offers whole cents without letting Max exceed its bound", async () => {
    const field = mount(J3AmountField, { props: { max: 10.006, quickAmounts: [1.005] } });
    await field.get(".j3-amount-field-max").trigger("click");
    expect(field.emitted("update:modelValue")?.at(-1)).toEqual([10]);
    expect(field.get("input").element.value).toBe("10.00");
    await field.get(".j3-amount-field-chip").trigger("click");
    expect(field.emitted("update:modelValue")?.at(-1)).toEqual([1.01]);
    field.unmount();
  });

  it("shows a Highlight border on amount focus in forced colors", () => {
    const css = readUiStyles().split("@media (forced-colors: active)").slice(1);
    expect(css.some(block => /\.j3-amount-field-box[^{}]*\{[^}]*border-color: Highlight/.test(block.split("\n  }")[0]))).toBe(true);
  });

  it("avoids double-fading the disabled amount controls", () => {
    const css = readUiStyles();
    for (const selector of [".j3-select-trigger", ".j3-button"]) {
      expect(css.split(".j3-amount-field--disabled").slice(1).some(rule =>
        rule.split("{")[0].includes(selector) && /opacity: 1;/.test(rule.split("}")[0]))).toBe(true);
    }
  });

  it("reserves bottom inset for sticky actions on wide coarse pointers", () => {
    const css = readUiStyles().split("@media (pointer: coarse)").slice(1);
    expect(css.some(block => /\.j3-quick-actions--sticky-mobile\s*\{[^}]*padding-bottom: [^;]*env\(safe-area-inset-bottom/.test(block.split("\n  }")[0]))).toBe(true);
  });
});

describe("Amount field correction review", () => {
  it("validates the bound amount against the exact limit independently of shortcut precision", async () => {
    const field = mount(J3AmountField, { props: { modelValue: 10.004, max: 10 } });
    expect(field.get("input").attributes("aria-invalid")).toBe("true");
    expect(field.get('[role="alert"]').text()).toContain("Exceeds limit");
    await field.setProps({ modelValue: 1.005, max: 1.005 });
    expect(field.find('[role="alert"]').exists()).toBe(false);
    expect(field.get(".j3-amount-field-max").text()).toContain("1.00");
    field.unmount();
  });

  it("preserves focused preset identity when earlier presets disappear or round alike", async () => {
    const field = mount(J3AmountField, {
      attachTo: document.body,
      props: { quickAmounts: [10, 25, 100] },
    });
    const buttons = () => field.findAll<HTMLButtonElement>("button.j3-amount-field-chip");
    const preset = buttons()[1]!;
    preset.element.focus();
    await field.setProps({ quickAmounts: [25, 100] });
    expect(document.activeElement === buttons()[0]!.element).toBe(true);
    await field.setProps({ quickAmounts: [10, 25, 25.004, 100] });
    expect(document.activeElement === buttons()[1]!.element).toBe(true);
    await preset.trigger("click");
    expect(field.emitted("update:modelValue")?.at(-1)).toEqual([25]);
    field.unmount();
  });
});

describe("Amount field edit and precision boundaries", () => {
  it("keeps the surviving raw preset focused even when it shares a rounded label", async () => {
    const field = mount(J3AmountField, { attachTo: document.body, props: { quickAmounts: [10, 25, 25.004, 100] } });
    const buttons = () => field.findAll<HTMLButtonElement>("button.j3-amount-field-chip");
    buttons()[2]!.element.focus();
    await field.setProps({ quickAmounts: [10, 25.004, 100] });
    expect(document.activeElement === buttons()[1]!.element).toBe(true);
    await field.setProps({ quickAmounts: [25.004, 25.004, 100] });
    expect(document.activeElement === buttons()[0]!.element).toBe(true);
    await field.setProps({ currency: "CNY" });
    expect(buttons()[0]!.element === document.activeElement).toBe(false);
    field.unmount();
  });

  it("keeps an invalid paste visible through rejected keys, blur and currency changes", async () => {
    const field = mount(J3AmountField, { props: { modelValue: 45, quickAmounts: [20] } });
    const input = field.get("input");
    const reject = () => input.trigger("paste", { clipboardData: { getData: () => "abc" } });
    const invalid = () => field.find('[role="alert"]').exists();
    await reject();
    input.element.value = "45.00x";
    await input.trigger("input");
    expect(invalid()).toBe(true);
    expect(field.emitted("update:modelValue")).toBeUndefined();
    await input.trigger("blur");
    await field.setProps({ currency: "EUR" });
    expect(invalid()).toBe(true);
    await field.get(".j3-amount-field-chip").trigger("click");
    expect(input.element.value).toBe("20.00");
    expect(invalid()).toBe(false);
    await reject();
    await field.setProps({ modelValue: 12 });
    expect(invalid()).toBe(false);
    await reject();
    await input.setValue("");
    expect(invalid()).toBe(false);
    field.unmount();
  });

  it.each(["USD", "CNY", "PEN", "EUR", "GBP", "JPY", "HKD", "SGD", "CHF", "INR", "KRW"])(
    "round trips the displayed %s currency symbol without a currency change", async code => {
      const field = mount(J3AmountField, { props: { currencies: [code], currency: code } });
      const money = formatMoneyParts(1234, code);
      const clip = money.symbol + money.integer + money.fraction;
      await field.get("input").trigger("paste", { clipboardData: { getData: () => clip } });
      expect(field.emitted("update:modelValue")?.at(-1)).toEqual([1234]);
      expect(field.emitted("update:currency")).toBeUndefined();
      field.unmount();
    },
  );

  it.each(["99,999,999,999,999.99", "90071992547409.91", "90071992547409.92", "0.005", "-0.005"])(
    "rejects amounts that cannot be displayed exactly in cents: %s", async clip => {
      const field = mount(J3AmountField, { props: { modelValue: 8 } });
      await field.get("input").trigger("paste", { clipboardData: { getData: () => clip } });
      expect(field.get("input").element.value).toBe("8.00");
      expect(field.emitted("update:modelValue")).toBeUndefined();
      expect(field.get('[role="alert"]').text()).toContain("Use digits like 1,234.56");
      field.unmount();
    },
  );

  it.each(["0", "0.01", "-50", "1000000000.01", "1000000000000.01", "90071992547409.90"])(
    "accepts representable amounts in cents: %s", async clip => {
      const field = mount(J3AmountField, { props: { modelValue: 8 } });
      await field.get("input").trigger("paste", { clipboardData: { getData: () => clip } });
      expect(field.emitted("update:modelValue")?.at(-1)).toEqual([Math.max(0, Number(clip))]);
      expect(field.find('[role="alert"]').exists()).toBe(false);
      field.unmount();
    },
  );
});

describe("Amount field focus and incomplete input", () => {
  it.each([{ currency: "CNY" }, { quickAmounts: [10] }])("moves focus to the amount when %o removes the focused preset", async change => {
    const field = mount(J3AmountField, { attachTo: document.body, props: { modelValue: 45, quickAmounts: [10, 25, 25.004, 100] } });
    field.findAll<HTMLButtonElement>("button.j3-amount-field-chip")[2]!.element.focus();
    await field.setProps(change);
    await nextTick();
    expect(document.activeElement === field.get("input").element).toBe(true);
    expect(field.emitted("update:modelValue")).toBeUndefined();
    field.unmount();
  });

  it("leaves focus alone when a currency change does not remove the focused control", async () => {
    const field = mount(J3AmountField, { attachTo: document.body, props: { max: 50, quickAmounts: [10] } });
    const max = field.get<HTMLButtonElement>(".j3-amount-field-max").element;
    max.focus();
    await field.setProps({ currency: "CNY" });
    await nextTick();
    expect(document.activeElement === max).toBe(true);
    field.unmount();
  });

  it.each([[",", "45.00"], [".", "."], [",.", "."]])("does not commit %s typed over a rejected paste", async (typed, shown) => {
    const field = mount(J3AmountField, { props: { modelValue: 45 } });
    const input = field.get("input");
    await input.trigger("focus");
    await input.trigger("paste", { clipboardData: { getData: () => "abc" } });
    input.element.setSelectionRange(0, 5);
    await input.trigger("beforeinput", { inputType: "insertText", data: typed });
    await input.setValue(typed);
    expect(input.element.value).toBe(shown);
    expect(field.emitted("update:modelValue")).toBeUndefined();
    expect(field.find('[role="alert"]').exists()).toBe(true);
    if (shown === ".") {
      await input.setValue(".5");
      expect(field.emitted("update:modelValue")).toEqual([[0.5]]);
      expect(field.find('[role="alert"]').exists()).toBe(false);
    }
    field.unmount();
  });

  it("restores the amount when an incomplete decimal is left, and still commits a deliberate deletion", async () => {
    const field = mount(J3AmountField, { props: { modelValue: 45 } });
    const input = field.get("input");
    await input.trigger("focus");
    await input.setValue(".");
    await input.trigger("blur");
    expect(input.element.value).toBe("45.00");
    expect(field.emitted("update:modelValue")).toBeUndefined();
    await input.trigger("focus");
    await input.setValue("");
    expect(field.emitted("update:modelValue")).toEqual([[0]]);
    field.unmount();
  });

  it.each([
    { typed: ["1250."], cut: ["."], alert: false },
    { typed: [".75"], cut: [".7", "."], alert: false },
    { typed: ["1250."], cut: ["."], alert: true },
  ])("commits 0 when deleting from $typed leaves only a point (rejected paste: $alert)", async ({ typed, cut, alert }) => {
    const field = mount(J3AmountField, {
      props: { modelValue: 45, "onUpdate:modelValue": (modelValue: number) => field.setProps({ modelValue }) },
    });
    const input = field.get("input");
    await input.trigger("focus");
    for (const value of typed) {
      await input.trigger("beforeinput", { inputType: "insertText" });
      await input.setValue(value);
    }
    if (alert) await input.trigger("paste", { clipboardData: { getData: () => "abc" } });
    for (const value of cut) {
      // One cut selects every digit; two are plain backspaces from the end.
      const end = input.element.value.length;
      input.element.setSelectionRange(cut.length === 1 ? 0 : end, cut.length === 1 ? end - 1 : end);
      await input.trigger("beforeinput", { inputType: "deleteContentBackward" });
      await input.setValue(value);
    }
    expect(input.element.value).toBe(".");
    expect(field.props("modelValue")).toBe(0);
    expect(field.find('[role="alert"]').exists()).toBe(false);
    await input.trigger("blur");
    expect(input.element.value).toBe("");
    field.unmount();
  });
});

describe("Amount field input family (#617)", () => {
  type Edit = { type: string; value: string; data?: string } | { paste: string } | { drop: string } | { reset: number };
  // shown, amount and alert are read right after the edits, blurred after leaving the field.
  it.each<{ name: string; start: number; edits: Edit[]; shown: string; amount: number; alert?: boolean; blurred: string }>([
    { name: "a typed point waits", start: 45, edits: [{ type: "insertText", data: ".", value: "." }], shown: ".", amount: 45, blurred: "45.00" },
    { name: "a typed comma is refused", start: 45, edits: [{ type: "insertText", data: ",", value: "," }], shown: "45.00", amount: 45, blurred: "45.00" },
    { name: "0. is zero", start: 45, edits: [{ type: "insertText", data: "0", value: "0" }, { type: "insertText", data: ".", value: "0." }], shown: "0.", amount: 0, blurred: "" },
    { name: "deleting everything is zero", start: 45, edits: [{ type: "deleteByCut", value: "" }], shown: "", amount: 0, blurred: "" },
    { name: "a letter over the whole amount is refused", start: 45, edits: [{ type: "insertText", data: "x", value: "x" }], shown: "45.00", amount: 45, blurred: "45.00" },
    { name: "a letter over the digits is refused", start: 1250, edits: [{ type: "insertText", data: "x", value: "x.00" }, { type: "deleteByCut", value: "1,250." }, { type: "insertText", data: "x", value: "x." }], shown: "1,250.", amount: 1250, blurred: "1,250.00" },
    { name: "a comma over the digits is refused", start: 1250, edits: [{ type: "deleteByCut", value: "1,250." }, { type: "insertText", data: ",", value: ",." }], shown: "1,250.", amount: 1250, blurred: "1,250.00" },
    { name: "a digit still replaces the amount", start: 45, edits: [{ type: "insertText", data: "7", value: "7" }], shown: "7", amount: 7, blurred: "7.00" },
    { name: "undo to a lone point is zero", start: 45, edits: [{ type: "insertText", data: ".", value: "." }, { type: "insertText", data: "5", value: ".5" }, { type: "historyUndo", value: "." }], shown: ".", amount: 0, blurred: "" },
    { name: "a valid paste replaces the amount", start: 45, edits: [{ paste: "$1,234.56" }], shown: "1,234.56", amount: 1234.56, blurred: "1,234.56" },
    { name: "an invalid paste changes nothing", start: 45, edits: [{ paste: "1.234,56" }], shown: "45.00", amount: 45, alert: true, blurred: "45.00" },
    { name: "a valid drop replaces the amount", start: 45, edits: [{ drop: "$1,234.56" }], shown: "1,234.56", amount: 1234.56, blurred: "1,234.56" },
    { name: "an invalid drop changes nothing", start: 45, edits: [{ drop: "1.234,56" }], shown: "45.00", amount: 45, alert: true, blurred: "45.00" },
    { name: "a parent reset clears the alert beside a lone point", start: 45, edits: [{ paste: "abc" }, { type: "insertText", data: ".", value: "." }, { reset: 0 }], shown: ".", amount: 0, blurred: "" },
  ])("$name", async ({ start, edits, shown, amount, alert = false, blurred }) => {
    const field = mount(J3AmountField, {
      attachTo: document.body,
      props: { modelValue: start, "onUpdate:modelValue": (modelValue: number) => field.setProps({ modelValue }) },
    });
    const input = field.get("input");
    input.element.focus();
    for (const edit of edits) {
      if ("paste" in edit) await input.trigger("paste", { clipboardData: { getData: () => edit.paste } });
      else if ("drop" in edit) await input.trigger("drop", { dataTransfer: { getData: () => edit.drop } });
      else if ("reset" in edit) await field.setProps({ modelValue: edit.reset });
      else {
        // Every edit here acts on a selection, so nothing is a single backspace after a comma.
        input.element.setSelectionRange(0, input.element.value.length);
        await input.trigger("beforeinput", { inputType: edit.type, data: edit.data ?? null });
        await input.setValue(edit.value);
      }
    }
    expect(input.element.value).toBe(shown);
    expect(field.props("modelValue")).toBe(amount);
    expect(field.find('[role="alert"]').exists()).toBe(alert);
    input.element.blur();
    await nextTick();
    expect(input.element.value).toBe(blurred);
    expect(field.props("modelValue")).toBe(amount);
    field.unmount();
  });

  it("leaves a drop to the browser when the field is locked or no text is dropped", async () => {
    const field = mount(J3AmountField, { props: { modelValue: 45, readonly: true } });
    const drop = (text: string) => {
      const event = new Event("drop", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "dataTransfer", { value: { getData: () => text } });
      field.get("input").element.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(drop("12")).toBe(false);
    await field.setProps({ readonly: false });
    expect(drop("")).toBe(false);
    expect(field.emitted("update:modelValue")).toBeUndefined();
    expect(drop("12")).toBe(true);
    expect(field.emitted("update:modelValue")).toEqual([[12]]);
    field.unmount();
  });

  it("ignores part of the amount dragged within the field, then accepts text from outside", async () => {
    const field = mount(J3AmountField, { props: { modelValue: 1250 } });
    const input = field.get("input");
    const drop = (text: string) => input.trigger("drop", { dataTransfer: { getData: () => text } });
    await input.trigger("dragstart");
    await drop("250");
    await input.trigger("dragend");
    expect(input.element.value).toBe("1,250.00");
    expect(field.emitted("update:modelValue")).toBeUndefined();
    await drop("300");
    expect(field.emitted("update:modelValue")).toEqual([[300]]);
    field.unmount();
  });

  it("accepts a scripted beforeinput event that has no inputType", async () => {
    const field = mount(J3AmountField, { props: { modelValue: 45 } });
    const input = field.get("input").element;
    const event = new Event("beforeinput", { bubbles: true });
    expect("inputType" in event).toBe(false);
    input.dispatchEvent(event);
    input.value = "12";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(field.emitted("update:modelValue")).toEqual([[12]]);
    field.unmount();
  });

  it.each([
    [".j3-amount-field-max", { max: undefined }],
    [".j3-amount-field-cur .j3-select-trigger", { currencies: ["USD"] }],
  ])("moves focus to the amount when the focused %s is removed", async (selector, change) => {
    const field = mount(J3AmountField, {
      attachTo: document.body, props: { modelValue: 45, max: 50, currencies: ["USD", "CNY"] },
    });
    const control = field.get<HTMLElement>(selector).element;
    control.focus();
    expect(document.activeElement === control).toBe(true);
    await field.setProps(change);
    await flushPromises();
    expect(document.activeElement === field.get("input").element).toBe(true);
    field.unmount();
  });

  it.each([".j3-amount-field-chip", ".j3-amount-field-cur .j3-select-trigger"])(
    "moves focus from %s to the amount when narrowing the currencies also changes the currency", async selector => {
      const field = mount(J3AmountField, {
        attachTo: document.body,
        props: {
          modelValue: 45, quickAmounts: [10], currencies: ["USD", "CNY"], currency: "CNY",
          "onUpdate:currency": (currency: string) => field.setProps({ currency }),
        },
      });
      const control = field.get<HTMLElement>(selector).element;
      control.focus();
      expect(document.activeElement === control).toBe(true);
      await field.setProps({ currencies: ["USD"] });
      await flushPromises();
      expect(field.props("currency")).toBe("USD");
      expect(control.isConnected).toBe(false);
      expect(document.activeElement === field.get("input").element).toBe(true);
      field.unmount();
    },
  );

  it("leaves focus in the open currency list when its focused option is removed", async () => {
    const field = mount(J3AmountField, {
      attachTo: document.body, props: { modelValue: 45, currencies: ["USD", "CNY", "EUR"] },
    });
    await field.get(".j3-amount-field-cur .j3-select-trigger").trigger("click");
    const option = field.findAll<HTMLElement>('[role="option"]').find(row => row.text().includes("EUR"))!.element;
    option.focus();
    expect(document.activeElement === option).toBe(true);
    await field.setProps({ currencies: ["USD", "CNY"] });
    await flushPromises();
    expect(option.isConnected).toBe(false);
    expect(document.activeElement?.getAttribute("role")).toBe("option");
    field.unmount();
  });

  it("keeps the paste alert when the parent echoes the amount late", async () => {
    // With a listener that does not answer, the bound amount stays 0 until the parent sets it.
    const field = mount(J3AmountField, { props: { modelValue: 0, "onUpdate:modelValue": () => undefined } });
    const input = field.get("input");
    await input.trigger("focus");
    await input.setValue("45");
    await input.trigger("paste", { clipboardData: { getData: () => "abc" } });
    await field.setProps({ modelValue: 45 });
    expect(input.element.value).toBe("45");
    expect(field.find('[role="alert"]').exists()).toBe(true);
    field.unmount();
  });
});

describe("Finance action buttons that size to their text", () => {
  it.each([".j3-quick-actions-btn", ".j3-amount-field-max"])("%s keeps v1.38's 18 px text line (A193)", selector => {
    const rule = readUiStyles().split("}").find(block => block.split("{")[0].trim().endsWith(selector) && /height: auto/.test(block));
    expect(rule).toMatch(/line-height: calc\(1\.384615rem \* 0\.8125\);/);
  });
});

it("lets quick action buttons shrink to their label, as v1.38 draws them", () => {
  const rule = readUiStyles().split("}").find(block => block.split("{")[0].trim().endsWith("> .j3-quick-actions-btn"));
  expect(rule).toMatch(/min-width: 0;/);
});
