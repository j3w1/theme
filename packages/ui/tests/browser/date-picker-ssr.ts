import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3DatePicker, J3Field, J3Provider } from "../../src/index";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
};

const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-date-pickers" }, [
      h(J3Field, { label: "Release date", hint: "ISO date.", required: true }, () =>
        h(J3DatePicker, { "data-ssr": "field-dp", modelValue: "2026-12-12", time: "09:30" }),
      ),
      h(J3DatePicker, { "data-ssr": "empty-dp", label: "Ship by", placeholder: "Pick a ship date", modelValue: "" }),
      h(J3DatePicker, {
        "data-ssr": "window-dp",
        label: "Release window",
        modelValue: "2026-12-10",
        min: "2026-12-01",
        max: "2026-12-31",
        time: "08:30",
      }),
    ]),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "date-picker-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
