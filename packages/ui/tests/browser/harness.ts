import "../../src/styles/index.css";
import { createApp, defineComponent, h, ref } from "vue";
import J3w1UI, { J3Button, J3Provider } from "../../src/index";

const Harness = defineComponent({
  setup() {
    const clicks = ref(0);
    const dangerClicks = ref(0);
    return () =>
      h(
        J3Provider,
        { locale: "en", motion: "auto" },
        {
          default: () => [
            h("h1", "Component harness"),
            h(
              "div",
              { style: "display: flex; gap: 8px; padding: 16px;" },
              [
                h(
                  J3Button,
                  { variant: "primary", onClick: () => (clicks.value += 1) },
                  { default: () => `Primary (${clicks.value})` },
                ),
                h(J3Button, { variant: "secondary" }, { default: () => "Secondary" }),
                h(J3Button, { variant: "tertiary" }, { default: () => "Tertiary" }),
                h(
                  J3Button,
                  { variant: "danger", onClick: () => (dangerClicks.value += 1) },
                  { default: () => `Danger (${dangerClicks.value})` },
                ),
                h(J3Button, { disabled: true }, { default: () => "Disabled" }),
              ],
            ),
            h(
              J3Provider,
              { selectable: false, "data-test": "selectable-locked" },
              {
                default: () => [
                  h("p", { "data-test": "locked-text" }, "Locked selection text"),
                  h(
                    J3Provider,
                    { selectable: true, "data-test": "selectable-override" },
                    {
                      default: () => h("p", { "data-test": "override-text" }, "Selectable override text"),
                    },
                  ),
                ],
              },
            ),
          ],
        },
      );
  },
});

createApp(Harness).use(J3w1UI).mount("#app");
