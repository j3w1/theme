import { createApp, defineComponent, h, provide, ref } from "vue";
import UI, { J3Button, J3ConfirmDialog, J3Provider } from "../../src/index";

type State = { id: string; danger?: boolean; loading?: boolean; title: string; message: string; confirm: string };

export const STATES: State[] = [
  { id: "standard", title: "Publish v5.0.0?", message: "Creates an immutable release tarball.", confirm: "Publish" },
  { id: "danger", danger: true, title: "Delete draft?", message: "Removes the draft permanently.", confirm: "Delete" },
  { id: "busy", danger: true, loading: true, title: "Delete draft?", message: "Removes the draft permanently.", confirm: "Delete" },
];

/** Live only: a message longer than the screen, and labels too wide to share a line at twice the text size. */
const LONG: State = {
  id: "long",
  danger: true,
  title: "Delete every unpublished draft?",
  message: Array.from({ length: 60 }, (_, index) => `Draft ${index + 1} is removed permanently.`).join(" "),
  confirm: "Delete unpublished drafts",
};

const SpecimenBox = defineComponent({
  setup(_, { slots }) {
    provide("j3-specimen", true);
    return () => h("div", { id: "confirm-specimens", style: "display: grid; gap: 16px; width: 300px" }, slots.default?.());
  },
});

/** One live dialog per state. The parent owns completion: confirming a danger dialog starts work that the test ends. */
const Live = defineComponent({
  props: { state: { type: Object as () => State, required: true } },
  setup(props) {
    const open = ref(false);
    const loading = ref(Boolean(props.state.loading));
    const log = ref<string[]>([]);
    const { id, danger } = props.state;
    (window as unknown as Record<string, unknown>)[`__finish_${id}`] = (succeeded: boolean) => {
      loading.value = false;
      if (succeeded) open.value = false;
    };
    return () => [
      h(J3Button, { id: `open-${id}`, onClick: () => { open.value = true; } }, () => `Open ${id}`),
      h("output", { id: `log-${id}`, style: "margin: 0 8px" }, log.value.join(" ")),
      h(J3ConfirmDialog, {
        ...props.state,
        id: `live-${id}`,
        open: open.value,
        loading: loading.value,
        "onUpdate:open": (value: boolean) => { log.value.push(`open:${value}`); open.value = value; },
        onCancel: () => { log.value.push("cancel"); },
        onConfirm: () => {
          log.value.push("confirm");
          if (danger) loading.value = true;
          else open.value = false;
        },
      }),
    ];
  },
});

const target = document.body.appendChild(document.createElement("section"));
target.id = "confirm-dialog-fixture";
target.style.cssText = "padding: 24px; min-height: 200vh;";
document.getElementById("app")?.setAttribute("hidden", "");

createApp(() =>
  h(J3Provider, null, () => [
    h(SpecimenBox, null, () => STATES.map((state) => h(J3ConfirmDialog, { ...state, id: `specimen-${state.id}`, open: true }))),
    h("div", { style: "margin-top: 24px" }, [...STATES, LONG].map((state) => h("div", h(Live, { state })))),
  ]),
).use(UI).mount(target);
