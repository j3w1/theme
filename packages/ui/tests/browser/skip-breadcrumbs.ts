import { createApp, h } from "vue";
import UI, { J3Breadcrumbs, J3Provider, J3SkipLink, type J3BreadcrumbItem } from "../../src/index";

// The J3SkipLink and J3Breadcrumbs states from the C2 inventory (rows 12 and 14). The skip link is the page's first
// Tab stop, in a relative shell like an app bar, before a header control and a target that is not focusable; the
// breadcrumbs are v1.38's States trail (Home linked, Projects plain, Theme current) in its 359 px cell and a second
// trail with a linked parent (Forms) to cover a custom landmark name and a linked coarse-pointer parent. A trail
// with collapsed levels (v1.38's Examples trail) and a long one that collapses none complete them.
const trail: J3BreadcrumbItem[] = [{ label: "Home", href: "#home" }, { label: "Projects" }, { label: "Theme" }];
const linked: J3BreadcrumbItem[] = [
  { label: "Theme", href: "#components" },
  { label: "Forms", href: "#forms" },
  { label: "J3TimePicker" },
];
const deep: J3BreadcrumbItem[] = [
  { label: "Theme", href: "#components" },
  { hidden: [{ label: "Components", href: "#components" }, { label: "Navigation", href: "#gallery-shell" }] },
  { label: "Forms", href: "#forms" },
  { label: "J3TimePicker" },
];
const externalTrail: J3BreadcrumbItem[] = [
  { label: "Home", href: "#home" },
  { label: "Docs", href: "https://example.com/docs" },
  { label: "Here" },
];

const target = document.body.insertBefore(document.createElement("section"), document.body.firstChild);
target.id = "skip-crumbs";
document.getElementById("app")?.setAttribute("hidden", "");
const picked = document.body.appendChild(document.createElement("output"));
picked.id = "picked";
const cancelledCount = document.body.appendChild(document.createElement("output"));
cancelledCount.id = "cancelled-count";
cancelledCount.value = "0";
const delegatedCount = document.body.appendChild(document.createElement("output"));
delegatedCount.id = "delegated-cancelled-count";
delegatedCount.value = "0";
createApp(() => h(J3Provider, null, () => [
  h("div", { id: "shell", style: "position: relative; width: 400px; padding: 32px 8px 8px" }, [
    h(J3SkipLink, { id: "skip", href: "#skip-target", label: "Skip to content" }),
    h("button", { id: "menu", type: "button" }, "Menu"),
    h("div", { id: "skip-target" }, [h("p", "Content"), h("button", { id: "inside", type: "button" }, "Inside")]),
  ]),
  h("div", { style: "width: 359px; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; padding: 8px" }, [
    h(J3Breadcrumbs, { id: "crumbs", items: trail, onSelect: (item: J3BreadcrumbItem) => { picked.value = JSON.stringify(item); } }),
  ]),
  h("div", { style: "width: 734px; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; padding: 8px" }, [
    // A second trail on one page needs its own landmark name; the attribute falls through to the nav.
    h(J3Breadcrumbs, { id: "crumbs-linked", items: linked, "aria-label": "Example breadcrumb" }),
  ]),
  h("div", { style: "width: 734px; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; padding: 8px" }, [
    h(J3Breadcrumbs, { id: "crumbs-external", items: externalTrail, "aria-label": "External breadcrumb" }),
  ]),
  h("div", { style: "width: 359px; padding: 8px" }, [
    h(J3Breadcrumbs, { id: "crumbs-deep", items: deep, "aria-label": "Deep breadcrumb", onSelect: (item: J3BreadcrumbItem) => { picked.value = JSON.stringify(item); } }),
  ]),
  h("div", { style: "width: 200px; padding: 8px" }, [
    h(J3Breadcrumbs, { id: "crumbs-long", items: ["Warehouse", "Shipments", "Outgoing", "Batch 14"], "aria-label": "Long breadcrumb" }),
  ]),
  h("div", {
    id: "cancelled-shell",
    style: "position: relative; width: 400px; padding: 32px 8px 8px",
    onClick: (event: MouseEvent) => {
      event.preventDefault();
      cancelledCount.value = String(Number(cancelledCount.value || "0") + 1);
    },
  }, [
    h(J3SkipLink, { id: "skip-cancelled", href: "#skip-target", label: "Skip cancelled link" }),
  ]),
  h("div", {
    id: "delegated-cancelled-shell",
    style: "position: relative; width: 400px; padding: 32px 8px 8px",
    onClick: (seen: MouseEvent) => {
      window.addEventListener("click", (event: MouseEvent) => {
        if (event !== seen) return;
        event.preventDefault();
        delegatedCount.value = String(Number(delegatedCount.value || "0") + 1);
      }, { once: true });
    },
  }, [
    h(J3SkipLink, { id: "skip-delegated-cancelled", href: "#skip-target", label: "Skip delegated cancelled link" }),
  ]),
])).use(UI).mount(target);
