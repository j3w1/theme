import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, provide, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3_PRIVACY_KEY, J3Provider, J3Reconcile, type J3ReconcileRecord } from "../src/index";
import { reconcileDiff } from "../src/metadata/ledger";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

const WIRE_W12: J3ReconcileRecord = {
  kind: "Wire W12",
  ref: "MT103-8821",
  title: "Bramblequay deposit wire",
  party: "Alderstone Sample Bank · •••• 4812",
  date: "Dec 14",
  amount: 18400,
  currency: "USD",
};

const RECEIPT_R12: J3ReconcileRecord = {
  kind: "Receipt R12",
  ref: "RCPT-4409",
  title: "Bramblequay incoming credit",
  party: "Coralbay Sample Bank · •••• 9034",
  date: "Dec 14",
  amount: 18400,
  currency: "USD",
};

const WIRE_W14: J3ReconcileRecord = {
  kind: "Wire W14",
  ref: "MT103-8910",
  title: "Tallowbox packaging transfer",
  party: "Alderstone Sample Bank · •••• 4812",
  date: "Dec 13",
  amount: 4320.5,
  currency: "USD",
};

const RECEIPT_R14: J3ReconcileRecord = {
  kind: "Receipt R14",
  ref: "RCPT-4421",
  title: "Tallowbox bank receipt",
  party: "East Bay Bank · •••• 7710",
  date: "Dec 13",
  amount: 4295.5,
  currency: "USD",
};

it("J3Reconcile renders matched state with ✓ glyph, side cards, no diff, and Unlink action when note is set", async () => {
  const wrapper = mount(J3Reconcile, {
    props: {
      left: WIRE_W12,
      right: RECEIPT_R12,
      state: "matched",
      note: "Exact amount and reference verified across both statements.",
    },
  });

  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Reconcile");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  expect(wrapper.attributes("data-state")).toBe("matched");
  expect(wrapper.classes()).toContain("j3-reconcile");
  expect(wrapper.classes()).toContain("j3-reconcile--matched");

  const status = wrapper.find('.j3-reconcile-bridge [data-j3-cmp="J3Status"]');
  expect(status.exists()).toBe(true);
  expect(status.attributes("role")).toBe("status");
  expect(status.text()).toContain("✓");
  expect(status.text()).toContain("Matched");
  expect(wrapper.find(".j3-reconcile-diff").exists()).toBe(false);

  // Side cards render kind, ref chip, title, meta, and coded J3Money
  const leftSide = wrapper.find(".j3-reconcile-side--left");
  expect(leftSide.find(".j3-reconcile-side-tag").text()).toBe("Wire W12");
  expect(leftSide.find('[data-j3-cmp="J3Chip"]').text()).toBe("MT103-8821");
  expect(leftSide.find(".j3-reconcile-title").text()).toBe("Bramblequay deposit wire");
  expect(leftSide.find(".j3-reconcile-meta").text()).toBe("Alderstone Sample Bank · •••• 4812 · Dec 14");
  expect(leftSide.find('[data-j3-cmp="J3Money"]').attributes("data-money")).toBe("out");
  expect(leftSide.find(".j3-money-code").text()).toBe("USD");

  const rightSide = wrapper.find(".j3-reconcile-side--right");
  expect(rightSide.find(".j3-reconcile-side-tag").text()).toBe("Receipt R12");
  expect(rightSide.find('[data-j3-cmp="J3Chip"]').text()).toBe("RCPT-4409");
  expect(rightSide.find('[data-j3-cmp="J3Money"]').attributes("data-money")).toBe("in");

  // Footer with Unlink (tertiary J3Button)
  expect(wrapper.find(".j3-reconcile-note").text()).toBe("Exact amount and reference verified across both statements.");
  const buttons = wrapper.findAll(".j3-reconcile-actions button");
  expect(buttons).toHaveLength(1);
  expect(buttons[0]!.text()).toBe("Unlink");
  expect(buttons[0]!.classes()).toContain("j3-button--tertiary");
  await buttons[0]!.trigger("click");
  expect(wrapper.emitted("unlink")).toHaveLength(1);

  // Matched without note hides footer
  const noNote = mount(J3Reconcile, {
    props: { left: WIRE_W12, right: RECEIPT_R12, state: "matched" },
  });
  expect(noNote.find(".j3-reconcile-foot").exists()).toBe(false);
});

it("J3Reconcile renders partial state with ◐ glyph, variance diff, and Resolve + Confirm match actions", async () => {
  const wrapper = mount(J3Reconcile, {
    props: {
      left: WIRE_W14,
      right: RECEIPT_R14,
      state: "partial",
    },
  });

  expect(wrapper.classes()).toContain("j3-reconcile--partial");
  expect(wrapper.attributes("data-state")).toBe("partial");
  const status = wrapper.find('.j3-reconcile-bridge [data-j3-cmp="J3Status"]');
  expect(status.text()).toContain("◐");
  expect(status.text()).toContain("Partial match");

  const diff = wrapper.find(".j3-reconcile-diff");
  expect(diff.exists()).toBe(true);
  expect(diff.find('[data-j3-cmp="J3Money"]').attributes("data-money")).toBe("out");
  expect(diff.find(".j3-money-num").text()).toBe("−$25.00");

  // Default partial note
  expect(wrapper.find(".j3-reconcile-note").text()).toBe("Amount differs; check bank fees or split settlement.");

  const buttons = wrapper.findAll(".j3-reconcile-actions button");
  expect(buttons.map((b) => b.text())).toEqual(["Resolve", "Confirm match"]);
  expect(buttons[0]!.classes()).toContain("j3-button--secondary");
  expect(buttons[1]!.classes()).toContain("j3-button--primary");

  await buttons[0]!.trigger("click");
  await buttons[1]!.trigger("click");
  expect(wrapper.emitted("resolve")).toHaveLength(1);
  expect(wrapper.emitted("confirm")).toHaveLength(1);
});

it("J3Reconcile renders awaiting state with ○ glyph and missing counterpart side card", () => {
  const wrapper = mount(J3Reconcile, {
    props: {
      left: WIRE_W12,
      right: null,
      state: "awaiting",
    },
  });

  expect(wrapper.classes()).toContain("j3-reconcile--awaiting");
  const status = wrapper.find('.j3-reconcile-bridge [data-j3-cmp="J3Status"]');
  expect(status.text()).toContain("○");
  expect(status.text()).toContain("Awaiting receipt");
  expect(wrapper.find(".j3-reconcile-diff").exists()).toBe(false);

  const missingRight = wrapper.find(".j3-reconcile-side--right");
  expect(missingRight.classes()).toContain("j3-reconcile-side--missing");
  expect(missingRight.find(".j3-reconcile-side-tag").text()).toBe("Counterpart receipt");
  expect(missingRight.text()).toContain("No linked record");
  expect(missingRight.text()).toContain("Waiting for counterpart evidence");

  expect(wrapper.find(".j3-reconcile-note").text()).toBe("Awaiting counterpart confirmation.");
  expect(wrapper.findAll(".j3-reconcile-actions button")).toHaveLength(0);

  // Missing left side shows Outgoing wire placeholder
  const missingLeft = mount(J3Reconcile, {
    props: { left: null, right: RECEIPT_R12, state: "awaiting" },
  });
  expect(missingLeft.find(".j3-reconcile-side--left").classes()).toContain("j3-reconcile-side--missing");
  expect(missingLeft.find(".j3-reconcile-side--left .j3-reconcile-side-tag").text()).toBe("Outgoing wire");
});

it("J3Reconcile renders unmatched state with ✕ glyph, positive diff, and Resolve + Find match actions", async () => {
  const wrapper = mount(J3Reconcile, {
    props: {
      left: { ...WIRE_W12, amount: 2150 },
      right: { ...RECEIPT_R12, amount: 2310 },
      state: "unmatched",
    },
  });

  expect(wrapper.classes()).toContain("j3-reconcile--unmatched");
  const status = wrapper.find('.j3-reconcile-bridge [data-j3-cmp="J3Status"]');
  expect(status.text()).toContain("✕");
  expect(status.text()).toContain("Unmatched");

  const diff = wrapper.find(".j3-reconcile-diff");
  expect(diff.exists()).toBe(true);
  expect(diff.find('[data-j3-cmp="J3Money"]').attributes("data-money")).toBe("in");
  expect(diff.find(".j3-money-num").text()).toBe("+$160.00");

  expect(wrapper.find(".j3-reconcile-note").text()).toBe("Reference does not match any open receipt.");

  const buttons = wrapper.findAll(".j3-reconcile-actions button");
  expect(buttons.map((b) => b.text())).toEqual(["Resolve", "Find match"]);
  await buttons[0]!.trigger("click");
  await buttons[1]!.trigger("click");
  expect(wrapper.emitted("resolve")).toHaveLength(2);
});

it("J3Reconcile suppresses diff when currencies disagree and hides Confirm match when right is missing", () => {
  const mixed = mount(J3Reconcile, {
    props: {
      left: { ...WIRE_W14, currency: "USD" },
      right: { ...RECEIPT_R14, currency: "CNY" },
      state: "partial",
    },
  });
  expect(mixed.find(".j3-reconcile-diff").exists()).toBe(false);

  const partialNoRight = mount(J3Reconcile, {
    props: { left: WIRE_W14, right: null, state: "partial" },
  });
  expect(partialNoRight.findAll(".j3-reconcile-actions button").map((b) => b.text())).toEqual(["Resolve"]);
});

it("J3Reconcile normalizes currencies and computes variance using currency minor-unit precision", () => {
  // Omitted currency defaults to USD and matches trimmed/lowercase explicit " usd "
  const omittedVsExplicit = mount(J3Reconcile, {
    props: {
      left: { title: "Outgoing", amount: 100 },
      right: { title: "Receipt", amount: 105, currency: " usd " },
      state: "partial",
    },
  });
  expect(omittedVsExplicit.find(".j3-reconcile-diff .j3-money-num").text()).toBe("+$5.00");

  // 3-decimal currency (KWD): 10.001 vs 10.004 preserves 0.003 variance
  expect(reconcileDiff({ amount: 10.001, currency: "KWD" }, { amount: 10.004, currency: " kwd " })).toBe(0.003);
  const kwd = mount(J3Reconcile, {
    props: {
      left: { title: "Kuwait wire", amount: 10.001, currency: "KWD" },
      right: { title: "Kuwait receipt", amount: 10.004, currency: "kwd" },
      state: "partial",
    },
  });
  expect(kwd.find(".j3-reconcile-diff").exists()).toBe(true);
  expect(kwd.find(".j3-reconcile-diff .j3-money-num").text()).toContain("0.003");

  // 0-decimal currency (JPY)
  expect(reconcileDiff({ amount: 1000, currency: "JPY" }, { amount: 1050, currency: "JPY" })).toBe(50);
});

it("J3Reconcile masks custom note amounts under scoped J3_PRIVACY_KEY (DOM and SSR)", async () => {
  const secretNote = "5.00 intermediary lifting fee deducted from $4,320.50 wire.";
  const masked = ref(true);

  const Wrapper = defineComponent({
    setup() {
      provide(J3_PRIVACY_KEY, masked);
      return () =>
        h(J3Reconcile, {
          left: WIRE_W14,
          right: RECEIPT_R14,
          state: "partial",
          note: secretNote,
        });
    },
  });

  const mounted = mount(Wrapper);
  expect(mounted.find(".j3-reconcile-note").text()).toBe("Details hidden in privacy mode.");
  expect(mounted.text()).not.toContain("5.00");
  expect(mounted.text()).not.toContain("4,320.50");

  // Unmasking restores the original note reactively
  masked.value = false;
  await mounted.vm.$nextTick();
  expect(mounted.find(".j3-reconcile-note").text()).toBe(secretNote);

  // SSR with scoped J3_PRIVACY_KEY must never leak clear note amounts into HTML
  const SsrApp = defineComponent({
    setup() {
      provide(J3_PRIVACY_KEY, ref(true));
      return () =>
        h(J3Provider, null, () =>
          h(J3Reconcile, {
            left: WIRE_W14,
            right: RECEIPT_R14,
            state: "partial",
            note: secretNote,
          }),
        );
    },
  });
  const html = await renderToString(createSSRApp(SsrApp).use(UI));
  expect(html).toContain("Details hidden in privacy mode.");
  expect(html).not.toContain("5.00");
  expect(html).not.toContain("4,320.50");
});

it("J3Reconcile renders loading, error with retry, and empty states", async () => {
  const loading = mount(J3Reconcile, { props: { loading: true } });
  expect(loading.classes()).toContain("j3-reconcile--loading");
  expect(loading.attributes("aria-busy")).toBe("true");
  expect(loading.find('[data-j3-cmp="J3Skeleton"]').exists()).toBe(true);
  expect(loading.findAll(".j3-skeleton-line")).toHaveLength(3);

  const errored = mount(J3Reconcile, { props: { error: "Reconciliation check failed." } });
  expect(errored.classes()).toContain("j3-reconcile--error");
  const errorState = errored.find('[data-j3-cmp="J3ErrorState"]');
  expect(errorState.exists()).toBe(true);
  expect(errorState.text()).toContain("Reconciliation error");
  expect(errorState.text()).toContain("Reconciliation check failed.");
  await errorState.find("button.j3-error-state-retry").trigger("click");
  expect(errored.emitted("retry")).toHaveLength(1);

  const empty = mount(J3Reconcile, { props: {} });
  expect(empty.classes()).toContain("j3-reconcile--empty");
  expect(empty.find(".j3-empty-hairline").exists()).toBe(true);
  expect(empty.find(".j3-fin-empty-zero").text()).toBe("0");
  expect(empty.find(".j3-fin-empty-title").text()).toBe("Nothing to reconcile");
  expect(empty.find(".j3-fin-empty-cap").text()).toBe("Select a wire and receipt to compare.");
});

it("J3Reconcile claims no match that the app did not state (#903)", async () => {
  const wrapper = mount(J3Reconcile);
  const html = await renderToString(createSSRApp(J3Reconcile));
  for (const text of [wrapper.text(), html.replace(/<[^>]*>/g, " ")]) {
    expect(text).toContain("Nothing to reconcile");
    expect(text).not.toMatch(/Matched|As of|undefined/);
  }
  await wrapper.setProps({ left: WIRE_W12, right: RECEIPT_R12 });
  expect(wrapper.classes()).toContain("j3-reconcile--unmatched");
  expect(wrapper.attributes("data-state")).toBe("unmatched");
  expect(wrapper.text()).toContain("Unmatched");
  expect(wrapper.text()).not.toMatch(/Matched|undefined|receipt\./);
  expect(wrapper.find(".j3-reconcile-note").exists()).toBe(false);
  expect(wrapper.findAll(".j3-reconcile-actions button").map((b) => b.text())).toEqual(["Resolve", "Find match"]);
  // A state the kit does not know counts as missing (#919).
  await wrapper.setProps({ state: "settled" as never });
  expect(wrapper.attributes("data-state")).toBe("unmatched");
  expect(wrapper.classes()).toContain("j3-reconcile--unmatched");
  expect(wrapper.text()).toContain("Unmatched");
  expect(wrapper.find(".j3-reconcile-note").exists()).toBe(false);
  expect(wrapper.findAll(".j3-reconcile-actions button").map((b) => b.text())).toEqual(["Resolve", "Find match"]);
  await wrapper.setProps({ state: "unmatched" });
  expect(wrapper.get(".j3-reconcile-note").text()).toBe("Reference does not match any open receipt.");
  wrapper.unmount();
});

it("J3Reconcile renders via SSR and hydrates cleanly without warnings", async () => {
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const App = defineComponent({
    render: () =>
      h(J3Provider, null, () =>
        h(J3Reconcile, {
          left: WIRE_W14,
          right: RECEIPT_R14,
          state: "partial",
          note: "$25.00 intermediary lifting fee deducted before credit.",
        }),
      ),
  });

  const html = await renderToString(createSSRApp(App).use(UI));
  expect(html).toContain('data-j3-cmp="J3Reconcile"');
  expect(html).toContain("Tallowbox packaging transfer");
  expect(html).toContain("Partial match");

  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.appendChild(host);

  const app = createSSRApp(App).use(UI);
  app.mount(host);
  expect(host.querySelectorAll(".j3-reconcile-side")).toHaveLength(2);
  expect(warnSpy).not.toHaveBeenCalled();
  app.unmount();
});
