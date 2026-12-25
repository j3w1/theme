import { createApp, h, ref } from "vue";
import UI, { J3Provider, J3Status } from "../../src/index";
import { J3ExampleFrame } from "../../src/docs";

const SAMPLE_CODE = '<J3Status state="ok" label="Delivered" />';
const toggleLog = ref<boolean[]>([]);
const externalExpanded = ref(false);

(window as unknown as { setExternalExpanded?: (value: boolean) => void }).setExternalExpanded = (value: boolean) => {
  externalExpanded.value = value;
};

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "example-frame-fixture";
host.style.cssText = "padding: 16px; max-width: 760px; box-sizing: border-box";

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { style: "display: grid; gap: 16px; min-width: 0" }, [
      h("output", { id: "toggle-log" }, () => JSON.stringify(toggleLog.value)),
      h(
        J3ExampleFrame,
        {
          id: "ef-collapsed",
          code: SAMPLE_CODE,
          playground: "playground-j3status",
          expanded: externalExpanded.value,
          onToggle: (shown: boolean) => {
            toggleLog.value = [...toggleLog.value, shown];
          },
        },
        {
          default: () => h("div", { class: "ef-stage-div" }, [h(J3Status, { state: "ok", label: "Delivered" })]),
        },
      ),
      h(J3ExampleFrame, {
        id: "ef-expanded",
        code: SAMPLE_CODE,
        playground: "#playground-j3status",
        expanded: true,
      }),
      h(
        J3ExampleFrame,
        {
          id: "ef-custom-source",
          expanded: true,
        },
        {
          default: () => h(J3Status, { state: "warn", label: "Pending" }),
          source: () => h("pre", { id: "ef-source-override" }, "<J3Status state=\"warn\" />"),
        },
      ),
      h(J3Provider, { motion: "reduce" }, () =>
        h(J3ExampleFrame, {
          id: "ef-reduced",
          code: SAMPLE_CODE,
          playground: "playground-j3status",
        }),
      ),
    ]),
  ),
)
  .use(UI)
  .mount(host);
