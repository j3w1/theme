import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3DatePicker, J3DateRangePicker, J3Field, J3Provider } from "../../src/index";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
};

const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-date-range-pickers" }, [
      h(J3Field, { label: "Reporting period", hint: "ISO dates.", required: true }, () =>
        h(J3DateRangePicker, {
          "data-ssr": "field-drp",
          modelValue: { start: "2026-12-28", end: "2027-01-03" },
        }),
      ),
      h(J3DateRangePicker, {
        "data-ssr": "empty-drp",
        label: "Custom window",
        modelValue: { start: "", end: "" },
        presets: false,
      }),
      h(J3DatePicker<true>, {
        "data-ssr": "range-dp",
        range: true,
        label: "Via date picker",
        modelValue: { start: "2026-12-10", end: "2026-12-14" },
      }),
    ]),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "date-range-picker-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
