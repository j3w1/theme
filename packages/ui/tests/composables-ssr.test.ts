// @vitest-environment node
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h } from "vue";
import { expect, it } from "vitest";
import { useBreakpoint, useClipboard, useConfirm, useHotkeys, useLoadingLatch, useOrderHold, useScrollArea, useToast, useTokens } from "../src/index";

it("renders the helpers on the server without browser access", async () => {
  const html = await renderToString(createSSRApp(defineComponent(() => {
    const { items: toasts, ok } = useToast();
    ok("Saved.");
    const { dialog } = useConfirm();
    const { state } = useClipboard();
    const { items } = useHotkeys([{ keys: "Ctrl+S", label: "Save", run() {} }]);
    const { atStart } = useScrollArea(() => null);
    const narrow = useBreakpoint("(max-width: 600px)");
    const { token } = useTokens();
    return () => h("p", [toasts.value.length, dialog.value.open, state.value, items.value.length, atStart.value, narrow.value, token("color.v5.active")].join(" "));
  })));
  expect(html).toBe("<p>1 false  0 true false </p>");
});

it("renders useOrderHold and useLoadingLatch on the server without browser access", async () => {
  const html = await renderToString(createSSRApp(defineComponent(() => {
    const { items } = useOrderHold([{ id: "a" }, { id: "b" }], { held: true });
    const { showSkeleton, showSpinner } = useLoadingLatch(true);
    return () => h("p", [items.value.length, showSkeleton.value, showSpinner.value].join(" "));
  })));
  expect(html).toBe("<p>2 true false</p>");
});
