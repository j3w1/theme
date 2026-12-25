import { createApp, h, ref } from "vue";
import UI, {
  J3DocumentCard,
  J3DocumentGallery,
  J3Provider,
  type J3DocumentCardView,
  type J3DocumentGalleryItem,
} from "../../src/index";

const THUMB_SVG =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200"><rect width="320" height="200" fill="#0d0707"/><rect x="34" y="16" width="252" height="168" fill="#160b0b" stroke="#482b2b"/></svg>',
  );

const ITEMS: J3DocumentGalleryItem[] = [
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
];

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("main"));
target.id = "document-gallery-fixture";
target.style.cssText = "padding: 16px; max-width: 100%; box-sizing: border-box";

const selected = ref<string[]>(["doc-w12"]);
const view = ref<J3DocumentCardView>("grid");
const opened = ref<string[]>([]);

createApp({
  setup() {
    return () =>
      h(J3Provider, null, () =>
        h("div", { style: "display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; max-width: 100%" }, [
          h(J3DocumentCard, {
            ...ITEMS[0],
            "data-test": "card-default",
            onOpen: (id) => {
              if (id) opened.value = [...opened.value, id];
            },
          }),
          h(J3DocumentCard, {
            ...ITEMS[1],
            "data-test": "card-selected",
            selected: true,
          }),
          h(J3DocumentCard, {
            ...ITEMS[2],
            "data-test": "card-superseded",
            view: "list",
          }),
          h(J3DocumentGallery, {
            id: "gallery-main",
            items: ITEMS,
            selected: selected.value,
            view: view.value,
            height: 300,
            "onUpdate:selected": (ids) => {
              selected.value = ids;
            },
            "onUpdate:view": (next) => {
              view.value = next;
            },
            onOpen: (item) => {
              opened.value = [...opened.value, item.id];
            },
          }),
          h("output", { id: "doc-open-log" }, JSON.stringify(opened.value)),
        ]),
      );
  },
})
  .use(UI)
  .mount(target);
