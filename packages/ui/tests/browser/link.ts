import { createApp, h, reactive } from "vue";
import UI, { J3Cluster, J3Icon, J3Link } from "../../src/index";

// J3Link in v1.38's own contexts (the j3link page): the States card's standalone links (Default, External, Disabled;
// .state-render is a start-aligned grid, layout only) and the Examples' link inside a paragraph. Destinations stay
// on this page, so following one only changes the hash.
const state = reactive({ clicks: {} as Record<string, number> });
(window as unknown as { linkState: typeof state }).linkState = state;
const count = (id: string) => () => { state.clicks[id] = (state.clicks[id] ?? 0) + 1; };

const target = document.body.appendChild(document.createElement("section"));
target.id = "links";
target.style.cssText = "display: grid; gap: 24px; justify-items: start; padding: 24px; font-size: 0.8125rem";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => [
  h("button", { id: "before", type: "button" }, "Before"),
  h(J3Link, { id: "default", href: "#tokens", label: "Tokens reference", onClick: count("default") }),
  h(J3Link, { id: "external", href: "#tokens", label: "Release notes", external: true, onClick: count("external") }),
  h(J3Link, { id: "absolute", href: "https://github.com/j3w1/theme/releases", label: "GitHub releases" }),
  h(J3Link, { id: "disabled", tabindex: 0, href: "#tokens", label: "Archived link", disabled: true, onClick: count("disabled") }),
  h("p", { id: "prose", style: "margin: 0; max-width: 160px" }, [
    "Check the ", h(J3Link, { id: "inline", href: "#contrast", onClick: count("inline") }, () => "colour contrast table"), " before changing the palette.",
  ]),
  h("button", { id: "after", type: "button" }, "After"),
  h(J3Link, { id: "described-title", href: "#report", target: "_blank", label: "Report", "aria-label": "May", title: "PDF" }),
  h(J3Link, { id: "described-aria", href: "#report", target: "_blank", label: "Report", "aria-label": "June", "aria-description": "CSV" }),
  h("span", { id: "report-name" }, "Report for May"),
  h("span", { id: "report-info" }, "PDF"),
  h(J3Link, { id: "labelled", label: "Report", href: "#report", target: "_blank", "aria-label": "Monthly report" }),
  h(J3Link, { id: "referenced", label: "Report", href: "#report", external: true, target: undefined,
    "aria-labelledby": "report-name", "aria-describedby": "report-info" }),
  h("nav", { id: "nav-links", "aria-label": "Primary", style: "max-width: 100%" }, [
    h(J3Cluster, { gap: 16 }, () => [
      h(J3Link, { id: "nav-rest", variant: "navigation", href: "#overview", label: "Overview", onClick: count("nav-rest") }),
      h(J3Link, { id: "nav-current", variant: "navigation", href: "#tokens", label: "Tokens", "aria-current": "page", onClick: count("nav-current") }),
      h(J3Link, { id: "nav-icon-count", variant: "navigation", href: "#inbox", onClick: count("nav-icon-count") }, () => [
        h(J3Icon, { name: "file", size: 12 }), " Inbox ", h("span", { id: "nav-count" }, "3"),
      ]),
      h(J3Link, { id: "nav-disabled", variant: "navigation", href: "#archive", label: "Archive", disabled: true, onClick: count("nav-disabled") }),
    ]),
  ]),
  h("button", { id: "nav-after", type: "button" }, "Nav After"),
]).use(UI).mount(target);
