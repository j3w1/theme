import { createApp, h, ref } from "vue";
import UI, { J3Prose, J3Provider } from "../../src/index";
import {
  J3ApiTable,
  J3Callout,
  J3DocsLayout,
  J3DocsOutline,
  J3DosAndDonts,
  J3Pager,
} from "../../src/docs";

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("div"));

createApp(() => {
  const active = ref("usage");
  const lastNav = ref("");

  return h(J3Provider, null, () =>
    h("main", { id: "docs-kit-fixture", style: "display: grid; gap: 16px; padding: 16px; max-width: 100%; box-sizing: border-box" }, [
      h("section", { id: "dk-layout" }, [
        h(J3DocsLayout, null, {
          navigation: () => "Portlight",
          default: () =>
            h(J3Prose, { as: "section" }, () => [
              h("h4", "First shipment"),
              h("p", "Choose a departure port."),
            ]),
          outline: () =>
            h(J3DocsOutline, {
              id: "dk-outline",
              items: [
                { id: "usage", text: "Usage" },
                { id: "examples", text: "Examples" },
                { id: "api", text: "API" },
              ],
              active: active.value,
              prefix: "dk-",
              onNavigate: (id: string) => {
                active.value = id;
                lastNav.value = id;
              },
            }),
        }),
      ]),
      h("section", { id: "dk-api" }, [
        h(J3ApiTable, {
          name: "Shipment",
          rows: [
            ["reference", "string", "Public shipment reference."],
            ["includeStops", "boolean · true", "Include scheduled stops."],
            ["@refresh", "event", "Request the latest estimate."],
          ],
        }),
      ]),
      h("section", { id: "dk-dd" }, [
        h(J3DosAndDonts, {
          good: "Give a precise ETA and the time of the last update.",
          bad: "Avoid reporting an estimate as a confirmed arrival.",
        }),
      ]),
      h("section", { id: "dk-callouts", style: "display: grid; gap: 8px" }, [
        h(J3Callout, { id: "dk-callout-tip", kind: "tip", title: "Track a shipment", text: "Pin the container to receive ETA changes." }),
        h(J3Callout, { id: "dk-callout-error", kind: "error", text: "Check the destination." }),
        h(J3Prose, { id: "dk-callout-prose" }, () => "Pin the container to receive ETA changes."),
      ]),
      h("section", { id: "dk-pager" }, [
        h(J3Pager, {
          previous: { label: "Getting started", id: "build-docs-getting-started" },
          next: { label: "Reference", id: "build-docs-reference" },
        }),
      ]),
      h("output", { id: "dk-last-nav" }, lastNav.value),
    ]),
  );
})
  .use(UI)
  .mount(target);
