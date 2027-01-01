import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Field, J3MonthPicker, J3Provider } from "../../src/index";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
};

const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-month-pickers" }, [
      h(J3Field, { label: "Billing months", hint: "Pick one or more months.", required: true }, () =>
        h(J3MonthPicker, {
          "data-ssr": "field-mp",
          modelValue: ["2026-10", "2026-11", "2026-12"],
        }),
      ),
      h(J3MonthPicker<"span">, {
        "data-ssr": "span-mp",
        mode: "span",
        label: "Reporting span",
        modelValue: { start: "2026-11", end: "2027-01" },
      }),
      h(J3MonthPicker<"single">, {
        "data-ssr": "single-mp",
        mode: "single",
        label: "Statement month",
        modelValue: "2026-12",
        presets: false,
      }),
    ]),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "month-picker-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
