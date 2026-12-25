import { createApp, h, reactive } from "vue";
import UI, { J3Button, J3PlatformMark, registerMarks } from "../../src/index";

// One row per level: at rest, with an icon, icon-only, disabled, and one that the spec turns busy. Each button sits on
// its own line with room around it, so a ring or a hover never touches a neighbour.
const levels = ["primary", "secondary", "tertiary", "danger"] as const;
const state = reactive({ loading: false, clicks: {} as Record<string, number> });
(window as unknown as { buttonState: typeof state }).buttonState = state;
const count = (id: string) => () => { state.clicks[id] = (state.clicks[id] ?? 0) + 1; };

registerMarks({ north: { svg: '<svg viewBox="0 0 16 16"><path d="M8 1 15 15 8 11 1 15Z"/></svg>', color: "#ffa2a7" } });

const target = document.body.appendChild(document.createElement("section"));
target.id = "buttons";
// The buttons sit on the v5 canvas surface, painted here, so a contrast check measures against a real colour.
target.style.cssText = "display: grid; gap: 16px; justify-items: start; padding: 24px; background-color: var(--color-v5-canvas)";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => [
  h("button", { id: "before", type: "button" }, "Before"),
  ...levels.map(level => h("div", { "data-level": level, style: "display: grid; gap: 16px; justify-items: start" }, [
    h(J3Button, { id: `${level}-rest`, variant: level, onClick: count(`${level}-rest`) }, () => "Save changes"),
    h(J3Button, { id: `${level}-icon`, variant: level, icon: "save", onClick: count(`${level}-icon`) }, () => "Save changes"),
    h(J3Button, { id: `${level}-only`, variant: level, icon: "save", "aria-label": "Save", onClick: count(`${level}-only`) }),
    h(J3Button, { id: `${level}-disabled`, variant: level, icon: "save", disabled: true, onClick: count(`${level}-disabled`) }, () => "Save changes"),
    h(J3Button, { id: `${level}-loading`, variant: level, loading: state.loading, onClick: count(`${level}-loading`) }, () => "Save changes"),
  ])),
  h("button", { id: "after", type: "button" }, "After"),
  // Accessible names while busy: a text label and an element label, after the keyboard journey's last stop.
  h("div", { id: "names", style: "display: grid; gap: 16px; justify-items: start" }, [
    h(J3Button, { id: "name-text", loading: state.loading }, () => "Save draft"),
    h(J3Button, { id: "name-span", loading: state.loading }, () => h("span", "Save draft")),
  ]),
  // The app's own aria-disabled, without the disabled prop.
  h("div", { id: "aria-off", style: "display: grid; gap: 16px; justify-items: start" }, levels.map(level =>
    h(J3Button, { id: `${level}-aria`, variant: level, icon: "save", "aria-disabled": "true", onClick: count(`${level}-aria`) }, () => "Save changes"))),
  // A platform mark before the label, beside the same button without one.
  h("div", { id: "marks", style: "display: grid; gap: 16px; justify-items: start" }, [
    h(J3Button, { id: "mark-none" }, () => "Send to North"),
    h(J3Button, { id: "mark-text" }, { mark: () => h(J3PlatformMark, { platform: "north" }), default: () => "Send to North" }),
  ]),
  // Text around a button at its default and one that opts in, for a drag across all four.
  h("div", { id: "drag", style: "display: grid; gap: 16px; justify-items: start" }, [
    h("p", { id: "drag-from", style: "margin: 0; color: var(--color-v5-text)" }, "First words"),
    h(J3Button, null, () => "Plain label"),
    h(J3Button, { selectable: true }, () => "Chosen label"),
    h("p", { id: "drag-to", style: "margin: 0; color: var(--color-v5-text)" }, "Last words"),
  ]),
]).use(UI).mount(target);
