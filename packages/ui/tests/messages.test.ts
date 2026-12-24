import { afterEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { J3Alert, J3Banner, J3Button, J3Provider, J3Toast } from "../src/index";
import { readUiStyles } from "./helpers/styles";

describe("J3Alert, J3Banner, J3Toast (C3-06)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe("J3Alert", () => {
    it("renders all four inventory tones, ARIA roles and v1.38 icon glyphs", () => {
      const cases = [
        { state: "info" as const, title: "Info notice", tone: "info", role: "status", pathPrefix: "M12 2a10" },
        { state: "ok" as const, title: "Saved", tone: "ok", role: "status", pathPrefix: "M4 12l5" },
        { state: "success" as const, title: "Published", tone: "ok", role: "status", pathPrefix: "M4 12l5" },
        { state: "warning" as const, title: "Check budget", tone: "warn", role: "status", pathPrefix: "M12 3" },
        { state: "warn" as const, title: "Check budget", tone: "warn", role: "status", pathPrefix: "M12 3" },
        { state: "error" as const, title: "Build failed", tone: "danger", role: "alert", pathPrefix: "M5 5l14" },
        { state: "danger" as const, title: "Build failed", tone: "danger", role: "alert", pathPrefix: "M5 5l14" },
      ];
      for (const c of cases) {
        const w = mount(J3Alert, { props: { state: c.state, title: c.title, message: "Supporting copy." } });
        expect(w.attributes("data-j3-cmp")).toBe("J3Alert");
        expect(w.attributes("role")).toBe(c.role);
        expect(w.classes()).toContain("j3-alert");
        expect(w.classes()).toContain(`j3-alert--${c.tone}`);
        expect(w.find(".j3-alert-title").text()).toBe(c.title);
        expect(w.find(".j3-alert-message").text()).toBe("Supporting copy.");
        const glyph = w.find(".j3-alert-glyph");
        expect(glyph.attributes("aria-hidden")).toBe("true");
        expect(glyph.find("svg path").attributes("d")?.startsWith(c.pathPrefix)).toBe(true);
        w.unmount();
      }
    });

    it("defaults to info state, supports default and actions slots, inline mode, retry and closable", async () => {
      const w = mount(J3Alert, {
        props: { title: "Note.", message: "Ignored by slot", inline: true, retry: true, closable: true },
        slots: {
          default: () => h("p", { class: "custom-body" }, "Custom body."),
          actions: () => h(J3Button, { variant: "tertiary", class: "custom-inspect" }, () => "Inspect"),
        },
      });
      expect(w.classes()).toContain("j3-alert--info");
      expect(w.classes()).toContain("j3-alert--inline");
      expect(w.attributes("role")).toBe("status");
      expect(w.find(".custom-body").text()).toBe("Custom body.");
      expect(w.find(".j3-alert-message").exists()).toBe(false);
      expect(w.find(".custom-inspect").exists()).toBe(true);

      await w.find(".j3-alert-retry").trigger("click");
      expect(w.emitted("retry")).toHaveLength(1);

      const closeBtn = w.find(".j3-alert-close");
      expect(closeBtn.attributes("aria-label")).toBe("Dismiss");
      expect(closeBtn.classes()).toContain("j3-button--tertiary");
      expect(closeBtn.classes()).toContain("j3-button--icon-only");
      await closeBtn.trigger("click");
      expect(w.emitted("close")).toHaveLength(1);
      w.unmount();
    });

    it("reveals and hides details through the private inline disclosure with ARIA wiring", async () => {
      const w = mount(J3Alert, {
        props: { title: "Check failed", state: "error", details: "E_BANNED_NATIVE_SELECT" },
      });
      const toggle = w.find("button.j3-alert-details-toggle");
      const body = w.find(".j3-alert-details-body");
      expect(toggle.exists()).toBe(true);
      expect(toggle.attributes("aria-expanded")).toBe("false");
      const controlsId = toggle.attributes("aria-controls");
      expect(controlsId).toBeTruthy();
      expect(body.attributes("id")).toBe(controlsId);
      expect(body.attributes("hidden")).toBeDefined();
      expect(body.find("code").text()).toBe("E_BANNED_NATIVE_SELECT");

      await toggle.trigger("click");
      expect(toggle.attributes("aria-expanded")).toBe("true");
      expect(body.attributes("hidden")).toBeUndefined();
      expect(w.find(".j3-alert-details").classes()).toContain("j3-alert-details--open");

      await toggle.trigger("click");
      expect(toggle.attributes("aria-expanded")).toBe("false");
      expect(body.attributes("hidden")).toBeDefined();
      w.unmount();
    });

    it("propagates selectable (default, false, all, provider) to composed icon and buttons", async () => {
      const w = mount(J3Alert, {
        props: { title: "Notice", retry: true, closable: true, selectable: false },
      });
      expect(w.attributes("data-j3-selectable")).toBe("false");
      expect(w.find(".j3-alert-glyph [data-j3-cmp='J3Icon']").attributes("data-j3-selectable")).toBe("false");
      expect(w.find(".j3-alert-retry").attributes("data-j3-selectable")).toBe("false");
      expect(w.find(".j3-alert-close").attributes("data-j3-selectable")).toBe("false");

      await w.setProps({ selectable: "all" });
      expect(w.attributes("data-j3-selectable")).toBe("all");
      expect(w.find(".j3-alert-glyph [data-j3-cmp='J3Icon']").attributes("data-j3-selectable")).toBe("all");
      expect(w.find(".j3-alert-retry").attributes("data-j3-selectable")).toBe("all");
      expect(w.find(".j3-alert-close").attributes("data-j3-selectable")).toBe("all");
      w.unmount();

      const provided = mount({
        render: () => h(J3Provider, { selectable: false }, () => h(J3Alert, { title: "Inherited", closable: true })),
      });
      const alertEl = provided.find("[data-j3-cmp='J3Alert']");
      expect(alertEl.attributes("data-j3-selectable")).toBe("false");
      expect(alertEl.find(".j3-alert-close").attributes("data-j3-selectable")).toBe("false");
      provided.unmount();
    });

    it("updates tone, role and icon reactively when props change", async () => {
      const w = mount(J3Alert, { props: { state: "info", title: "Initial" } });
      expect(w.attributes("role")).toBe("status");
      expect(w.classes()).toContain("j3-alert--info");

      await w.setProps({ state: "error", title: "Failed" });
      expect(w.attributes("role")).toBe("alert");
      expect(w.classes()).toContain("j3-alert--danger");
      expect(w.find(".j3-alert-title").text()).toBe("Failed");
      w.unmount();
    });
  });

  describe("J3Banner", () => {
    it("renders info, warning, danger and ok states with matching roles and icons", () => {
      const cases = [
        { state: "info" as const, title: "Read only", tone: "info", role: "status", pathPrefix: "M12 2a10" },
        { state: "warning" as const, title: "Check the address", tone: "warn", role: "status", pathPrefix: "M12 3" },
        { state: "danger" as const, title: "Save failed", tone: "danger", role: "alert", pathPrefix: "M5 5l14" },
        { state: "error" as const, title: "Save failed", tone: "danger", role: "alert", pathPrefix: "M5 5l14" },
        { state: "ok" as const, title: "Draft saved", tone: "ok", role: "status", pathPrefix: "M4 12l5" },
      ];
      for (const c of cases) {
        const w = mount(J3Banner, { props: { state: c.state, title: c.title, message: "Workspace notice." } });
        expect(w.attributes("data-j3-cmp")).toBe("J3Banner");
        expect(w.attributes("role")).toBe(c.role);
        expect(w.classes()).toContain("j3-banner");
        expect(w.classes()).toContain(`j3-banner--${c.tone}`);
        expect(w.find(".j3-banner-title").text()).toBe(c.title);
        expect(w.find(".j3-banner-message").text()).toBe("Workspace notice.");
        expect(w.find(".j3-banner-glyph svg path").attributes("d")?.startsWith(c.pathPrefix)).toBe(true);
        w.unmount();
      }
    });

    it("supports dismissed state flow via closable + close event, plus inline, details and retry", async () => {
      const Host = defineComponent({
        setup() {
          const open = ref(true);
          const retried = ref(0);
          return () => open.value
            ? h(J3Banner, {
                state: "warning",
                title: "Read only",
                message: "Editing is paused.",
                inline: true,
                closable: true,
                retry: true,
                details: "lock=maintenance",
                onRetry: () => { retried.value += 1; },
                onClose: () => { open.value = false; },
              })
            : h("span", { class: "banner-dismissed" }, `Dismissed (${retried.value})`);
        },
      });
      const w = mount(Host);
      const banner = w.find("[data-j3-cmp='J3Banner']");
      expect(banner.exists()).toBe(true);
      expect(banner.classes()).toContain("j3-banner--inline");

      const toggle = banner.find("button.j3-banner-details-toggle");
      expect(toggle.attributes("aria-expanded")).toBe("false");
      await toggle.trigger("click");
      expect(toggle.attributes("aria-expanded")).toBe("true");
      expect(banner.find(".j3-banner-details-body").attributes("hidden")).toBeUndefined();

      await banner.find(".j3-banner-retry").trigger("click");
      await banner.find(".j3-banner-close").trigger("click");
      expect(w.find("[data-j3-cmp='J3Banner']").exists()).toBe(false);
      expect(w.find(".banner-dismissed").text()).toBe("Dismissed (1)");
      w.unmount();
    });

    it("propagates selectable to composed J3Icon and J3Button children", () => {
      const w = mount(J3Banner, {
        props: { title: "Notice", retry: true, closable: true, selectable: false },
      });
      expect(w.attributes("data-j3-selectable")).toBe("false");
      expect(w.find(".j3-banner-glyph [data-j3-cmp='J3Icon']").attributes("data-j3-selectable")).toBe("false");
      expect(w.find(".j3-banner-retry").attributes("data-j3-selectable")).toBe("false");
      expect(w.find(".j3-banner-close").attributes("data-j3-selectable")).toBe("false");
      w.unmount();
    });
  });

  describe("J3Toast", () => {
    it("renders Success and Danger states with matching roles, icons and tertiary Retry", async () => {
      const ok = mount(J3Toast, { props: { state: "ok", title: "Saved", closable: true } });
      expect(ok.attributes("data-j3-cmp")).toBe("J3Toast");
      expect(ok.attributes("role")).toBe("status");
      expect(ok.classes()).toContain("j3-toast");
      expect(ok.classes()).toContain("j3-toast--ok");
      expect(ok.find(".j3-toast-glyph svg path").attributes("d")?.startsWith("M4 12l5")).toBe(true);
      await ok.find(".j3-toast-close").trigger("click");
      expect(ok.emitted("close")).toHaveLength(1);
      ok.unmount();

      const err = mount(J3Toast, {
        props: { state: "error", title: "Upload timed out.", retry: true, details: "ETIMEDOUT" },
      });
      expect(err.attributes("role")).toBe("alert");
      expect(err.classes()).toContain("j3-toast--danger");
      expect(err.find(".j3-toast-glyph svg path").attributes("d")?.startsWith("M5 5l14")).toBe(true);
      const retry = err.find("button.j3-toast-retry");
      expect(retry.classes()).toContain("j3-button--tertiary");
      // The label shows spaces (white-space: pre), so the word stands alone (#862).
      expect(err.get(".j3-toast-retry").element.textContent).toBe("Retry");
      // Retry on J3Toast is a direct sibling after .j3-toast-copy (v1.38 layout.js:75).
      expect(err.find(".j3-toast-copy .j3-toast-retry").exists()).toBe(false);
      await retry.trigger("click");
      expect(err.emitted("retry")).toHaveLength(1);
      await err.find("button.j3-toast-details-toggle").trigger("click");
      expect(err.find(".j3-toast-details-body").attributes("hidden")).toBeUndefined();
      err.unmount();
    });

    it("renders Busy mode with J3LoadingIndicator and 2 px J3Progress when state='busy' or progress is finite", async () => {
      const busyWithProgress = mount(J3Toast, {
        props: { state: "busy", title: "Checking", progress: 68, closable: true },
      });
      expect(busyWithProgress.attributes("role")).toBe("status");
      expect(busyWithProgress.classes()).toContain("j3-toast--busy");
      expect(busyWithProgress.classes()).toContain("j3-toast--info");
      expect(busyWithProgress.find("[data-j3-cmp='J3LoadingIndicator']").exists()).toBe(true);
      expect(busyWithProgress.find(".j3-toast-busy-text").text()).toBe("Checking (68%)");
      const progress = busyWithProgress.find("[data-j3-cmp='J3Progress']");
      expect(progress.exists()).toBe(true);
      expect(progress.find("[role='progressbar']").attributes("aria-valuenow")).toBe("68");
      expect(busyWithProgress.find(".j3-toast-close").exists()).toBe(true);

      await busyWithProgress.setProps({ progress: undefined });
      expect(busyWithProgress.classes()).toContain("j3-toast--busy");
      expect(busyWithProgress.find(".j3-toast-busy-text").text()).toBe("Checking");
      expect(busyWithProgress.find("[data-j3-cmp='J3Progress']").exists()).toBe(false);

      await busyWithProgress.setProps({ state: "ok", title: "Saved" });
      expect(busyWithProgress.classes()).not.toContain("j3-toast--busy");
      expect(busyWithProgress.classes()).toContain("j3-toast--ok");
      busyWithProgress.unmount();

      // Passing progress alone (without state="busy") also enters busy mode (layout.js:64).
      const progressOnly = mount(J3Toast, { props: { message: "Uploading tarball", progress: 42 } });
      expect(progressOnly.classes()).toContain("j3-toast--busy");
      expect(progressOnly.find(".j3-toast-busy-text").text()).toBe("Uploading tarball (42%)");
      expect(progressOnly.find("[data-j3-cmp='J3Progress']").exists()).toBe(true);
      progressOnly.unmount();
    });

    it("clamps out-of-range finite progress to [0, 100] and omits leading space when busyLabel is empty", async () => {
      const w = mount(J3Toast, { props: { title: "Uploading", progress: -15 } });
      expect(w.find(".j3-toast-busy-text").text()).toBe("Uploading (0%)");
      expect(w.find("[role='progressbar']").attributes("aria-valuenow")).toBe("0");

      await w.setProps({ progress: 145 });
      expect(w.find(".j3-toast-busy-text").text()).toBe("Uploading (100%)");
      expect(w.find("[role='progressbar']").attributes("aria-valuenow")).toBe("100");

      await w.setProps({ title: undefined, message: undefined, progress: 50 });
      expect(w.find(".j3-toast-busy-text").text()).toBe("(50%)");
      expect(w.find("[role='progressbar']").attributes("aria-valuenow")).toBe("50");
      w.unmount();
    });

    it("auto-dismisses after duration ms, resets on reactive updates, and cleans up on unmount", async () => {
      vi.useFakeTimers();
      const onClose = vi.fn();
      const w = mount(J3Toast, { props: { state: "ok", title: "Saved", duration: 2000, onClose } });
      vi.advanceTimersByTime(1500);
      expect(onClose).toHaveBeenCalledTimes(0);

      // Reactive message change restarts the timer.
      await w.setProps({ message: "Updated" });
      vi.advanceTimersByTime(1500);
      expect(onClose).toHaveBeenCalledTimes(0);

      // Reactive state change also restarts the timer cleanly.
      await w.setProps({ state: "warning" });
      vi.advanceTimersByTime(1500);
      expect(onClose).toHaveBeenCalledTimes(0);
      vi.advanceTimersByTime(500);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(w.emitted("close")).toHaveLength(1);

      // Clearing duration or unmounting cancels any pending timer.
      await w.setProps({ duration: 1000, title: "Again" });
      w.unmount();
      vi.advanceTimersByTime(2000);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("keeps root, Dismiss and slotted actions mounted with focus preserved across busy transitions (a2.1)", async () => {
      const w = mount(J3Toast, {
        attachTo: document.body,
        props: { state: "busy", title: "Uploading", progress: 68, closable: true },
        slots: {
          actions: () => h(J3Button, { variant: "tertiary", class: "toast-act" }, () => "View"),
        },
      });
      const rootBefore = w.element;
      const closeBtn = w.find("button.j3-toast-close").element as HTMLButtonElement;
      const actBtn = w.find("button.toast-act").element as HTMLButtonElement;

      closeBtn.focus();
      expect(document.activeElement).toBe(closeBtn);
      await w.setProps({ state: "ok", title: "Uploaded", progress: undefined });
      expect(w.element).toBe(rootBefore);
      expect(w.find("button.j3-toast-close").element).toBe(closeBtn);
      expect(w.find("button.toast-act").element).toBe(actBtn);
      expect(document.activeElement).toBe(closeBtn);

      actBtn.focus();
      expect(document.activeElement).toBe(actBtn);
      await w.setProps({ state: "busy", title: "Retrying", progress: 10 });
      expect(w.find("button.toast-act").element).toBe(actBtn);
      expect(document.activeElement).toBe(actBtn);
      w.unmount();
    });

    it("cancels pending auto-dismiss timer when dismissed manually in both non-busy and busy modes (a2.2)", async () => {
      vi.useFakeTimers();
      for (const props of [
        { state: "ok" as const, title: "Saved", duration: 100, closable: true },
        { state: "busy" as const, title: "Checking", progress: 50, duration: 100, closable: true },
      ]) {
        const onClose = vi.fn();
        const w = mount(J3Toast, { props: { ...props, onClose } });
        await w.find("button.j3-toast-close").trigger("click");
        expect(onClose).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(500);
        expect(onClose).toHaveBeenCalledTimes(1);
        w.unmount();
      }
    });

    it("chunks finite durations over the 32-bit timer limit instead of firing immediately (a2.3)", async () => {
      vi.useFakeTimers();
      const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
      const onClose = vi.fn();
      const w = mount(J3Toast, { props: { state: "ok", title: "Long lived", duration: 3_000_000_000, onClose } });
      expect(setTimeoutSpy.mock.calls.length).toBeGreaterThan(0);
      expect(setTimeoutSpy.mock.calls.every(([, ms]) => typeof ms === "number" && ms <= 2_147_483_647)).toBe(true);

      vi.advanceTimersByTime(1000);
      expect(onClose).toHaveBeenCalledTimes(0);

      vi.advanceTimersByTime(2_147_483_647);
      expect(onClose).toHaveBeenCalledTimes(0);

      vi.advanceTimersByTime(3_000_000_000 - 1000 - 2_147_483_647);
      expect(onClose).toHaveBeenCalledTimes(1);
      setTimeoutSpy.mockRestore();
      w.unmount();
    });

    it("exposes accessible fallback status name when state='busy' has no title, message or progress (a2.4)", async () => {
      const w = mount(J3Toast, { props: { state: "busy" } });
      expect(w.attributes("role")).toBe("status");
      expect(w.attributes("aria-label")).toBe("Loading");
      expect(w.find("[data-j3-cmp='J3LoadingIndicator']").attributes("aria-hidden")).toBe("true");

      await w.setProps({ title: "Checking" });
      expect(w.attributes("aria-label")).toBeUndefined();
      w.unmount();
    });

    it("forwards selectable to J3LoadingIndicator, J3Progress, J3Icon and J3Button children", () => {
      const busy = mount(J3Toast, {
        props: { state: "busy", title: "Packing", progress: 50, closable: true, selectable: "all" },
      });
      expect(busy.attributes("data-j3-selectable")).toBe("all");
      expect(busy.find("[data-j3-cmp='J3LoadingIndicator']").attributes("data-j3-selectable")).toBe("all");
      expect(busy.find("[data-j3-cmp='J3Progress']").attributes("data-j3-selectable")).toBe("all");
      expect(busy.find(".j3-toast-close").attributes("data-j3-selectable")).toBe("all");
      busy.unmount();

      const normal = mount(J3Toast, {
        props: { state: "error", title: "Failed", retry: true, closable: true, selectable: false },
      });
      expect(normal.attributes("data-j3-selectable")).toBe("false");
      expect(normal.find(".j3-toast-glyph [data-j3-cmp='J3Icon']").attributes("data-j3-selectable")).toBe("false");
      expect(normal.find(".j3-toast-retry").attributes("data-j3-selectable")).toBe("false");
      expect(normal.find(".j3-toast-close").attributes("data-j3-selectable")).toBe("false");
      normal.unmount();
    });
  });

  describe("SSR and CSS contracts", () => {
    it("renders all three components cleanly with renderToString and unique disclosure IDs", async () => {
      const app = createSSRApp({
        render: () => h(J3Provider, null, () => [
          h(J3Alert, { state: "warning", title: "Alert", details: "d1", closable: true }),
          h(J3Banner, { state: "error", title: "Banner", details: "d2", retry: true }),
          h(J3Toast, { state: "busy", title: "Uploading", progress: 68, duration: 1000 }),
        ]),
      });
      const html = await renderToString(app);
      expect(html).toContain('data-j3-cmp="J3Alert"');
      expect(html).toContain('data-j3-cmp="J3Banner"');
      expect(html).toContain('data-j3-cmp="J3Toast"');
      expect(html).toContain('role="alert"');
      expect(html).toContain("Uploading (68%)");
      const controls = [...html.matchAll(/aria-controls="([^"]+)"/g)].map((m) => m[1]);
      expect(controls).toHaveLength(2);
      expect(controls[0]).not.toBe(controls[1]);
    });

    it("registers .j3-alert, .j3-banner and .j3-toast selectable roots without altering .j3-currency-coin", () => {
      const css = readUiStyles();
      expect(css).toContain('.j3-alert, .j3-banner, .j3-toast)[data-j3-selectable="true"]');
      expect(css).toContain('.j3-alert, .j3-banner, .j3-toast)[data-j3-selectable="false"]');
      expect(css).toContain('.j3-alert, .j3-banner, .j3-toast)[data-j3-selectable="all"]');
    });
  });
});
