import { describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, {
  J3DocumentCard,
  J3DocumentGallery,
  J3Provider,
  type J3DocumentGalleryItem,
} from "../src/index";

const THUMB_SVG =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="#0d0707"/></svg>');

const SAMPLE_ITEMS: J3DocumentGalleryItem[] = [
  {
    id: "doc-w12",
    type: "PDF",
    title: "W12 · SWIFT transfer acknowledgment",
    parties: "Alderstone Sample Bank · Bramblequay Freight Ltd",
    date: "Dec 14",
    account: "•••• 4812",
    amount: 18400,
    currency: "USD",
    status: "ok",
    statusLabel: "Matched · R12",
    thumb: THUMB_SVG,
    redacted: true,
  },
  {
    id: "doc-w15",
    type: "PDF",
    title: "W15 · Customs prepayment debit advice",
    parties: "Alderstone Sample Bank · Larkspur Port Clearing",
    date: "Dec 14",
    account: "•••• 4812",
    amount: 9200,
    currency: "USD",
    status: "waiting",
    statusLabel: "Awaiting receipt",
    thumb: THUMB_SVG,
    redacted: true,
  },
  {
    id: "doc-st1",
    type: "PNG",
    title: "Bramblequay settlement statement (rev 1)",
    parties: "M. Soto · Bramblequay · Case HL-2026-14",
    date: "Dec 11",
    account: "•••• 4812",
    amount: 63800,
    currency: "USD",
    status: "idle",
    statusLabel: "Superseded by rev 2",
    supersededBy: "rev 2 (doc-st2)",
    thumb: THUMB_SVG,
    redacted: true,
  },
  {
    id: "doc-xl1",
    type: "XLSX",
    title: "December container goods workbook",
    parties: "Tallowbox Packaging Co · Case HL-2026-14",
    date: "Dec 13",
    account: "•••• 7710",
    amount: 226350,
    currency: "CNY",
    status: "ok",
    statusLabel: "Goods base confirmed",
    thumb: THUMB_SVG,
    redacted: true,
  },
  {
    id: "doc-im1",
    type: "JPG",
    title: "Carton lot HL-14 warehouse intake photo",
    parties: "North Pier Logistics · Bay 4",
    date: "Dec 14",
    account: "•••• 4812",
    amount: 0,
    currency: "USD",
    status: "ok",
    statusLabel: "42 cartons verified",
    thumb: THUMB_SVG,
    redacted: false,
  },
];

describe("J3DocumentCard", () => {
  it("renders redacted default state with press-and-hold reveal only", async () => {
    const wrapper = mount(J3DocumentCard, {
      props: { ...SAMPLE_ITEMS[0] },
      global: { plugins: [UI] },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3DocumentCard");
    expect(wrapper.classes()).toContain("j3-doc-card--grid");
    expect(wrapper.find(".j3-doc-card-img").classes()).toContain("j3-doc-card-img--blurred");
    expect(wrapper.find(".j3-doc-card-type").text()).toBe("PDF");
    expect(wrapper.find(".j3-doc-card-title").text()).toContain("W12");
    expect(wrapper.find('[data-j3-cmp="J3Money"]').text()).toContain("18,400");
    expect(wrapper.find('[data-j3-cmp="J3Status"]').text()).toContain("Matched · R12");

    const revealBtn = wrapper.find("button.j3-doc-card-redact");
    expect(revealBtn.attributes("aria-label")).toBe("Hold to reveal redacted thumbnail");

    // Holding pointer reveals, releasing restores redaction (never sticky).
    await revealBtn.trigger("pointerdown");
    expect(wrapper.find(".j3-doc-card-img").classes()).not.toContain("j3-doc-card-img--blurred");
    expect(revealBtn.attributes("aria-label")).toBe("Showing thumbnail while held");
    await revealBtn.trigger("pointerup");
    expect(wrapper.find(".j3-doc-card-img").classes()).toContain("j3-doc-card-img--blurred");

    // Keyboard press-and-hold reveals on keydown and restores on keyup and blur.
    await revealBtn.trigger("keydown", { key: " " });
    expect(wrapper.find(".j3-doc-card-img").classes()).not.toContain("j3-doc-card-img--blurred");
    await revealBtn.trigger("keyup", { key: " " });
    expect(wrapper.find(".j3-doc-card-img").classes()).toContain("j3-doc-card-img--blurred");

    await revealBtn.trigger("keydown", { key: "Enter" });
    expect(wrapper.find(".j3-doc-card-img").classes()).not.toContain("j3-doc-card-img--blurred");
    await revealBtn.trigger("blur");
    expect(wrapper.find(".j3-doc-card-img").classes()).toContain("j3-doc-card-img--blurred");

    // Clicking reveal button does not bubble open to the card.
    await revealBtn.trigger("click");
    expect(wrapper.emitted("open")).toBeUndefined();
  });

  it("renders selected, superseded, list, loading, query highlight, and rejects unsafe thumb URLs", async () => {
    const selectedWrap = mount(J3DocumentCard, {
      props: { ...SAMPLE_ITEMS[1], selected: true, query: "Customs" },
      global: { plugins: [UI] },
    });
    expect(selectedWrap.classes()).toContain("j3-doc-card--selected");
    expect(selectedWrap.get(".j3-doc-card-thumb > .j3-doc-card-sr").text()).toBe("Selected");
    expect(selectedWrap.attributes("aria-selected")).toBeUndefined();
    await selectedWrap.setProps({ selected: false });
    expect(selectedWrap.text()).not.toContain("Selected");
    await selectedWrap.setProps({ selected: true });
    expect(selectedWrap.find("mark.j3-match").text()).toBe("Customs");

    await selectedWrap.trigger("keydown", { key: "Enter" });
    await selectedWrap.trigger("keydown", { key: " " });
    expect(selectedWrap.emitted("open")).toEqual([["doc-w15"]]);
    expect(selectedWrap.emitted("select")).toEqual([["doc-w15"]]);

    const supersededWrap = mount(J3DocumentCard, {
      props: { ...SAMPLE_ITEMS[2], view: "list" },
      global: { plugins: [UI] },
    });
    expect(supersededWrap.classes()).toContain("j3-doc-card--superseded");
    expect(supersededWrap.classes()).toContain("j3-doc-card--list");
    expect(supersededWrap.find(".j3-doc-card-revision").text()).toContain("Superseded");
    expect(supersededWrap.find(".j3-doc-card-revision small").text()).toBe("rev 2 (doc-st2)");

    const loadingWrap = mount(J3DocumentCard, {
      props: { loading: true },
      global: { plugins: [UI] },
    });
    expect(loadingWrap.classes()).toContain("j3-doc-card--loading");
    expect(loadingWrap.find('[data-j3-cmp="J3Skeleton"]').exists()).toBe(true);

    // Unsafe thumbnail URL falls back to placeholder icon (never sets javascript: src).
    const unsafeWrap = mount(J3DocumentCard, {
      props: { id: "bad", type: "PDF", title: "Unsafe", thumb: "javascript:alert(1)" },
      global: { plugins: [UI] },
    });
    expect(unsafeWrap.find("img").exists()).toBe(false);
    expect(unsafeWrap.find(".j3-doc-card-placeholder").exists()).toBe(true);
  });
});

describe("J3DocumentGallery", () => {
  it("supports filtering, multi-select bulk actions, grid/list toggle, empty/loading/error states, and 500+ virtualized items", async () => {
    const wrapper = mount(J3DocumentGallery, {
      props: { items: SAMPLE_ITEMS, selected: ["doc-w12"], height: 300 },
      global: { plugins: [UI] },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3DocumentGallery");
    expect(wrapper.find(".j3-doc-gallery-bulk").text()).toContain("1 selected");
    expect((wrapper.find("button.j3-doc-gallery-compare").element as HTMLButtonElement).disabled).toBe(true);

    // Selecting a second card enables Compare selected and emits update:selected + bulk.
    const checkboxes = wrapper.findAll('.j3-doc-card-check button[role="checkbox"]');
    await checkboxes[1]!.trigger("click");
    expect(wrapper.emitted("update:selected")?.at(-1)).toEqual([["doc-w12", "doc-w15"]]);
    expect((wrapper.find("button.j3-doc-gallery-compare").element as HTMLButtonElement).disabled).toBe(false);
    await wrapper.find("button.j3-doc-gallery-compare").trigger("click");
    expect(wrapper.emitted("bulk")).toEqual([[{ action: "compare", ids: ["doc-w12", "doc-w15"] }]]);

    // Clear removes selection and hides bulk bar.
    await wrapper.find("button.j3-doc-gallery-clear").trigger("click");
    expect(wrapper.emitted("update:selected")?.at(-1)).toEqual([[]]);
    expect(wrapper.find(".j3-doc-gallery-bulk").exists()).toBe(false);

    // Search filters down to matching cards and empty state when nothing matches.
    const input = wrapper.find(".j3-search-field input");
    await input.setValue("Tallowbox");
    expect(wrapper.findAll(".j3-doc-card")).toHaveLength(1);
    expect(wrapper.find(".j3-doc-gallery-foot").text()).toContain("1 document");

    await input.setValue("no-such-document-xyz");
    expect(wrapper.find(".j3-doc-gallery-empty").text()).toContain("No matching documents");

    // Clear search and test view toggle to list.
    await input.setValue("");
    const listBtn = wrapper.findAll("button.j3-segmented-option").find((b) => b.text().trim() === "list");
    await listBtn!.trigger("click");
    expect(wrapper.emitted("update:view")).toEqual([["list"]]);
    expect(wrapper.find(".j3-doc-gallery-window").classes()).toContain("j3-doc-gallery-window--list");

    // 500-card virtual scrolling renders only the visible slice, not all 500 DOM nodes.
    const many: J3DocumentGalleryItem[] = Array.from({ length: 500 }, (_, i) => ({
      id: `doc-${i + 1}`,
      type: "PDF",
      title: `Document ${i + 1}`,
      amount: 100 + i,
      currency: "USD",
      status: "ok",
    }));
    const virtWrap = mount(J3DocumentGallery, {
      props: { items: many, height: 320 },
      global: { plugins: [UI] },
    });
    expect(virtWrap.findAll(".j3-doc-card").length).toBeLessThan(30);
    expect(virtWrap.find(".j3-doc-gallery-foot").text()).toContain("500 documents");

    // Loading and error states.
    const loadWrap = mount(J3DocumentGallery, { props: { loading: true }, global: { plugins: [UI] } });
    expect(loadWrap.find('[data-j3-cmp="J3Skeleton"]').exists()).toBe(true);

    const errWrap = mount(J3DocumentGallery, {
      props: { error: "Could not reach document archive." },
      global: { plugins: [UI] },
    });
    expect(errWrap.find('[data-j3-cmp="J3ErrorState"]').text()).toContain("Could not reach document archive.");
    await errWrap.find('[data-j3-cmp="J3ErrorState"] button').trigger("click");
    expect(errWrap.emitted("retry")).toHaveLength(1);
  });

  it("renders cleanly under SSR", async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () => [
          h(J3DocumentCard, { ...SAMPLE_ITEMS[0] }),
          h(J3DocumentGallery, { items: SAMPLE_ITEMS.slice(0, 2), selected: ["doc-w12"], height: 300 }),
        ]),
      ).use(UI),
    );
    expect(html).toContain("j3-doc-card");
    expect(html).toContain("j3-doc-gallery");
    expect(html).toContain("W12 · SWIFT transfer acknowledgment");
  });

  it("clears hold reveal on redacted/loading toggle, resets virtual scrollTop across loading/error, propagates selectable to all children, filters by displayed defaults/superseded override, tracks in-place selected mutations, and rejects backslash/C1 thumb URLs", async () => {
    // a1.1: holding Space then toggling redacted or loading never leaves reveal stuck open.
    const holdCard = mount(J3DocumentCard, {
      props: { ...SAMPLE_ITEMS[0], redacted: true, thumb: "https://example.com/doc.png" },
      global: { plugins: [UI] },
    });
    await holdCard.get("button.j3-doc-card-redact").trigger("keydown", { key: " " });
    expect(holdCard.find(".j3-doc-card-img--blurred").exists()).toBe(false);
    await holdCard.setProps({ redacted: false });
    await holdCard.setProps({ redacted: true });
    expect(holdCard.find(".j3-doc-card-img--blurred").exists()).toBe(true);

    await holdCard.get("button.j3-doc-card-redact").trigger("keydown", { key: " " });
    expect(holdCard.find(".j3-doc-card-img--blurred").exists()).toBe(false);
    await holdCard.setProps({ loading: true });
    await holdCard.setProps({ loading: false });
    expect(holdCard.find(".j3-doc-card-img--blurred").exists()).toBe(true);

    // Changing document id or thumb while holding resets reveal and ignores repeat keydowns until a fresh press.
    await holdCard.get("button.j3-doc-card-redact").trigger("keydown", { key: " " });
    expect(holdCard.find(".j3-doc-card-img--blurred").exists()).toBe(false);
    await holdCard.setProps({ id: "doc-w99" });
    expect(holdCard.find(".j3-doc-card-img--blurred").exists()).toBe(true);
    await holdCard.get("button.j3-doc-card-redact").trigger("keydown", { key: " ", repeat: true });
    expect(holdCard.find(".j3-doc-card-img--blurred").exists()).toBe(true);
    await holdCard.get("button.j3-doc-card-redact").trigger("keydown", { key: " ", repeat: false });
    expect(holdCard.find(".j3-doc-card-img--blurred").exists()).toBe(false);

    await holdCard.setProps({ thumb: "https://example.com/doc2.png" });
    expect(holdCard.find(".j3-doc-card-img--blurred").exists()).toBe(true);
    await holdCard.get("button.j3-doc-card-redact").trigger("keydown", { key: " " });
    expect(holdCard.find(".j3-doc-card-img--blurred").exists()).toBe(false);
    holdCard.unmount();

    // a1.7 / a2.5: backslash network-path, C1 control, and leading/trailing raw control URLs (tab/CR) are refused before trim.
    const badThumb = mount(J3DocumentCard, {
      props: { ...SAMPLE_ITEMS[0], redacted: false, thumb: "/\\evil.example/doc.png" },
      global: { plugins: [UI] },
    });
    expect(badThumb.find("img.j3-doc-card-img").exists()).toBe(false);
    await badThumb.setProps({ thumb: "https://example.com/\u0085doc.png" });
    expect(badThumb.find("img.j3-doc-card-img").exists()).toBe(false);
    await badThumb.setProps({ thumb: "\thttps://example.com/tab.png" });
    expect(badThumb.find("img.j3-doc-card-img").exists()).toBe(false);
    await badThumb.setProps({ thumb: "https://example.com/cr.png\r" });
    expect(badThumb.find("img.j3-doc-card-img").exists()).toBe(false);
    badThumb.unmount();

    // a1.3 / a2.2: selectable="false" and selectable="all" propagate through selection scope to every nested component (including search lens, error, and empty icons).
    const nonSelCard = mount(J3DocumentCard, {
      props: { ...SAMPLE_ITEMS[0], query: "SWIFT", selectable: false },
      global: { plugins: [UI] },
    });
    for (const cmp of nonSelCard.findAll("[data-j3-selectable]")) {
      expect(cmp.attributes("data-j3-selectable"), cmp.attributes("data-j3-cmp")).toBe("false");
    }
    await nonSelCard.setProps({ selectable: "all" });
    for (const cmp of nonSelCard.findAll("[data-j3-selectable]")) {
      expect(cmp.attributes("data-j3-selectable"), cmp.attributes("data-j3-cmp")).toBe("all");
    }
    nonSelCard.unmount();

    const nonSelGal = mount(J3DocumentGallery, {
      props: { items: SAMPLE_ITEMS.slice(0, 2), selected: ["doc-w12"], selectable: false },
      global: { plugins: [UI] },
    });
    for (const cmp of nonSelGal.findAll("[data-j3-selectable]")) {
      expect(cmp.attributes("data-j3-selectable"), cmp.attributes("data-j3-cmp")).toBe("false");
    }
    await nonSelGal.setProps({ selectable: "all" });
    expect(nonSelGal.get(".j3-search-field [data-j3-cmp='J3Icon']").attributes("data-j3-selectable")).toBe("all");
    for (const cmp of nonSelGal.findAll("[data-j3-selectable]")) {
      expect(cmp.attributes("data-j3-selectable"), cmp.attributes("data-j3-cmp")).toBe("all");
    }
    await nonSelGal.setProps({ items: [] });
    expect(nonSelGal.find(".j3-doc-gallery-empty [data-j3-selectable]").exists()).toBe(true);
    for (const cmp of nonSelGal.findAll("[data-j3-selectable]")) {
      expect(cmp.attributes("data-j3-selectable"), cmp.attributes("data-j3-cmp")).toBe("all");
    }
    await nonSelGal.setProps({ error: "Backend offline" });
    expect(nonSelGal.find(".j3-doc-gallery--error [data-j3-selectable]").exists()).toBe(true);
    for (const cmp of nonSelGal.findAll("[data-j3-selectable]")) {
      expect(cmp.attributes("data-j3-selectable"), cmp.attributes("data-j3-cmp")).toBe("all");
    }
    nonSelGal.unmount();

    // a1.2 / a2.4: scrolling 500 items in list view then cycling loading AND error resets native scrollTop and virtual offset to 0; shrinking clamps native scrollTop too.
    const many: J3DocumentGalleryItem[] = Array.from({ length: 500 }, (_, i) => ({
      id: `doc-${i + 1}`,
      type: "PDF",
      title: `Document ${i + 1}`,
      amount: 100 + i,
      currency: "USD",
      status: "ok",
    }));
    const virtWrap = mount(J3DocumentGallery, {
      props: { items: many, view: "list", height: 320 },
      global: { plugins: [UI] },
    });
    const viewport = virtWrap.get(".j3-doc-gallery-scroll .j3-scroll-area-viewport").element as HTMLElement;
    viewport.scrollTop = 12000;
    viewport.dispatchEvent(new Event("scroll"));
    await virtWrap.vm.$nextTick();
    expect(virtWrap.get(".j3-doc-gallery-window").attributes("style")).not.toContain("translateY(0px)");

    await virtWrap.setProps({ loading: true });
    await virtWrap.setProps({ loading: false });
    await virtWrap.vm.$nextTick();
    expect((virtWrap.get(".j3-doc-gallery-scroll .j3-scroll-area-viewport").element as HTMLElement).scrollTop).toBe(0);
    expect(virtWrap.get(".j3-doc-gallery-window").attributes("style")).toContain("translateY(0px)");
    expect(virtWrap.find(".j3-doc-card-title").text()).toBe("Document 1");

    const viewportErr = virtWrap.get(".j3-doc-gallery-scroll .j3-scroll-area-viewport").element as HTMLElement;
    viewportErr.scrollTop = 12000;
    viewportErr.dispatchEvent(new Event("scroll"));
    await virtWrap.vm.$nextTick();
    await virtWrap.setProps({ error: "Temporary outage" });
    await virtWrap.setProps({ error: "" });
    await virtWrap.vm.$nextTick();
    expect((virtWrap.get(".j3-doc-gallery-scroll .j3-scroll-area-viewport").element as HTMLElement).scrollTop).toBe(0);
    expect(virtWrap.get(".j3-doc-gallery-window").attributes("style")).toContain("translateY(0px)");
    expect(virtWrap.find(".j3-doc-card-title").text()).toBe("Document 1");

    // Shrinking the dataset from 500 to 2 while scrolled to 12000 px clamps both native scrollTop and virtual offset.
    const viewport2 = virtWrap.get(".j3-doc-gallery-scroll .j3-scroll-area-viewport").element as HTMLElement;
    viewport2.scrollTop = 12000;
    viewport2.dispatchEvent(new Event("scroll"));
    await virtWrap.vm.$nextTick();
    await virtWrap.setProps({ items: many.slice(0, 2) });
    await virtWrap.vm.$nextTick();
    expect(viewport2.scrollTop).toBe(0);
    expect(virtWrap.findAll(".j3-doc-card")).toHaveLength(2);
    expect(virtWrap.get(".j3-doc-gallery-window").attributes("style")).toContain("translateY(0px)");
    virtWrap.unmount();

    // a1.4 / a2.3: filtering shares displayed fallbacks (omitted type -> PDF, omitted title -> Document, omitted statusLabel -> Verified), honors explicit empty strings, and gives supersededBy precedence over status.
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(20, 20, 112, 24));
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
    const defaultAndSuperseded: J3DocumentGalleryItem[] = [
      { id: "implicit-default" },
      { id: "blank-fields", type: "", title: "", status: "ok", statusLabel: "Custom" },
      { id: "superseded-ok", type: "PDF", title: "Old rev", status: "ok", supersededBy: "rev 2" },
      { id: "superseded-warn", type: "PDF", title: "Old awaiting rev", status: "warning", supersededBy: "rev 3" },
    ];
    const filterWrap = mount(J3DocumentGallery, {
      attachTo: document.body,
      props: { items: defaultAndSuperseded },
      global: { plugins: [UI] },
    });
    const pickOption = async (selectRoot: ReturnType<typeof filterWrap.get>, label: string) => {
      await selectRoot.get("button").trigger("click");
      const opt = selectRoot.findAll('[role="option"]').find((el) => el.text().includes(label));
      expect(opt, `option ${label}`).toBeTruthy();
      await opt!.trigger("click");
    };
    // Searching "Verified" matches implicit-default (renders literal Verified fallback), not blank-fields ("Custom") or superseded items.
    await filterWrap.get(".j3-search-field input").setValue("Verified");
    expect(filterWrap.findAll(".j3-doc-card")).toHaveLength(1);
    expect(filterWrap.get(".j3-doc-card-title").text()).toBe("Document");

    // Searching "Document" matches implicit-default (omitted title -> Document), not blank-fields (explicit title: "").
    await filterWrap.get(".j3-search-field input").setValue("Document");
    expect(filterWrap.findAll(".j3-doc-card")).toHaveLength(1);
    expect(filterWrap.get(".j3-doc-card-title").text()).toBe("Document");

    // Searching "PDF" matches implicit-default + both superseded PDFs, NOT blank-fields (explicit type: "").
    await filterWrap.get(".j3-search-field input").setValue("PDF");
    expect(filterWrap.findAll(".j3-doc-card")).toHaveLength(3);
    await filterWrap.get(".j3-search-field input").setValue("");

    // Type = PDF excludes explicit type: "".
    await pickOption(filterWrap.get(".j3-doc-gallery-type"), "PDF");
    expect(filterWrap.findAll(".j3-doc-card")).toHaveLength(3);

    // Status = Matched matches implicit-default (default ok) only under Type=PDF; excludes superseded-ok.
    await pickOption(filterWrap.get(".j3-doc-gallery-status"), "Matched");
    expect(filterWrap.findAll(".j3-doc-card")).toHaveLength(1);
    expect(filterWrap.get(".j3-doc-card-title").text()).toBe("Document");

    // Status = Awaiting excludes superseded-warn (supersededBy takes precedence over status: "warning").
    await pickOption(filterWrap.get(".j3-doc-gallery-status"), "Awaiting");
    expect(filterWrap.findAll(".j3-doc-card")).toHaveLength(0);

    // Status = Superseded matches both superseded items.
    await pickOption(filterWrap.get(".j3-doc-gallery-status"), "Superseded");
    expect(filterWrap.findAll(".j3-doc-card")).toHaveLength(2);
    filterWrap.unmount();
    vi.restoreAllMocks();

    // a1.5: in-place mutation of parent reactive selected array updates bulk selection immediately.
    const { reactive } = await import("vue");
    const state = reactive({ selected: ["doc-w12"] });
    const mutWrap = mount(
      {
        render: () => h(J3DocumentGallery, { items: SAMPLE_ITEMS, selected: state.selected }),
      },
      { global: { plugins: [UI] } },
    );
    expect(mutWrap.get(".j3-doc-gallery-bulk").text()).toContain("1 selected");
    expect((mutWrap.get("button.j3-doc-gallery-compare").element as HTMLButtonElement).disabled).toBe(true);
    state.selected.push("doc-w15");
    await mutWrap.vm.$nextTick();
    expect(mutWrap.get(".j3-doc-gallery-bulk").text()).toContain("2 selected");
    expect((mutWrap.get("button.j3-doc-gallery-compare").element as HTMLButtonElement).disabled).toBe(false);
    mutWrap.unmount();
  });
});
