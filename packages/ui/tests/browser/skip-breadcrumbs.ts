import { createApp, h } from "vue";
import UI, { J3Breadcrumbs, J3Provider, J3SkipLink, type J3BreadcrumbItem } from "../../src/index";

// The J3SkipLink and J3Breadcrumbs states from the C2 inventory (rows 12 and 14). The skip link is the page's first
// Tab stop, in a relative shell like an app bar, before a header control and a target that is not focusable; the
// breadcrumbs are v1.38's States trail (Home linked, Projects plain, Theme current) in its 359 px cell and the
// Examples overflow trail (two hidden levels) in its 734 px cell.
const trail: J3BreadcrumbItem[] = [{ label: "Home", href: "#home" }, { label: "Projects" }, { label: "Theme" }];
const overflow: J3BreadcrumbItem[] = [
  { label: "Theme", href: "#components" },
  { hidden: [{ label: "Components", href: "#components" }, { label: "Navigation", href: "#gallery-shell" }] },
  { label: "Forms", href: "#forms" },
  { label: "J3TimePicker" },
];

const target = document.body.insertBefore(document.createElement("section"), document.body.firstChild);
target.id = "skip-crumbs";
document.getElementById("app")?.setAttribute("hidden", "");
const picked = document.body.appendChild(document.createElement("output"));
picked.id = "picked";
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
    h(J3Breadcrumbs, { id: "crumbs-overflow", items: overflow, "aria-label": "Example breadcrumb" }),
  ]),
])).use(UI).mount(target);
