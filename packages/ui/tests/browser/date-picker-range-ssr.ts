import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3DatePicker, J3Field, J3Provider } from "../../src/index";

const makeApp = () =>
  createSSRApp(() =>
    h(J3Provider, null, () =>
      h(J3Field, { label: "Reporting period" }, () =>
        h(J3DatePicker<true>, {
          range: true,
          modelValue: { start: "2026-12-28", end: "2027-01-03" },
        }),
      ),
    ),
  ).use(UI);

const container = document.body.appendChild(document.createElement("section"));
container.id = "date-range-ssr-root";
document.getElementById("app")?.setAttribute("hidden", "");

const win = window as unknown as {
  ssrHtml?: string;
  ssrHydrated?: boolean;
  hydrate?: () => void;
};

void renderToString(makeApp()).then((html) => {
  win.ssrHtml = html;
  container.innerHTML = html;
  win.hydrate = () => {
    makeApp().mount(container, true);
    win.ssrHydrated = true;
  };
});
