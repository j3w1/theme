import { createApp, h, nextTick } from "vue";
import UI, { J3Button, J3ButtonGroup, J3Provider, J3ToggleButton } from "../../src/index";

// The real v1.38 examples, laid out like parity-button.ts. The tool selects a specimen by id.
// Button children are Vue slots here, so the description itself needs only plain data.
type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type Input = { component: string; props: { id: string }; at: { x: number; y: number }; scroller: Box | null };
const { component, props, at, scroller } = (window as unknown as { parityInput: Input }).parityInput;
const specimens = () => {
  if (component === "J3ToggleButton") return [
    h("div", [h(J3ToggleButton, { id: props.id, label: "Check" })]),
    h("div", [h(J3ToggleButton, { id: props.id + "-disabled", label: "Check", variant: "danger", disabled: true })]),
  ];
  if (component !== "J3ButtonGroup") throw new Error("Unknown action specimen");
  const history = (state: string) => h(J3ButtonGroup, { id: props.id + "-" + state, label: "History" }, () => [
    h(J3Button, null, () => "Back"),
    h(J3Button, { disabled: state === "disabled", loading: state === "busy" }, () => "Next"),
  ]);
  return [
    history("default"), history("disabled"), history("busy"),
    h(J3ButtonGroup, { id: props.id + "-toggles", label: "Visible labels" }, () => [
      h(J3ToggleButton, { label: "Names", modelValue: true }),
      h(J3ToggleButton, { label: "Dates" }),
    ]),
  ];
};

document.getElementById("app")!.hidden = true;
const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position:fixed; inset:0";
const box = scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
const x = at.x - box.x + box.left;
const y = at.y - box.y + box.top;
createApp(() => h(J3Provider, { style: "position:absolute; inset:0" }, () => [
  h("div", { id: "parity-scroller", style: {
    position: "absolute", overflow: "auto", scrollbarWidth: "none",
    left: box.x + "px", top: box.y + "px", width: box.width + "px", height: box.height + "px",
  } }, [
    h("div", { style: { position: "relative", width: box.left + box.width + "px", height: box.top + box.height + "px" } }, [
      h("div", { id: "parity-at", "data-x": x, "data-y": y, style: {
        position: "absolute", display: "grid", gap: "32px", justifyItems: "start", width: "max-content",
        transitionProperty: "none", left: x + "px", top: y + "px",
      } }, specimens()),
    ]),
  ]),
])).use(UI).mount(target);
void nextTick(() => {
  const viewport = document.getElementById("parity-scroller")!;
  viewport.scrollTo(box.left, box.top);
  // Allow J3Button's shared row observer to measure peers (A18 B1).
  requestAnimationFrame(() => requestAnimationFrame(() => { target.dataset.parityReady = "true"; }));
});
