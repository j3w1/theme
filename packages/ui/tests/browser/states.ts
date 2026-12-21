import { createApp, h, ref } from "vue";
import UI, { J3Button, J3EmptyState, J3ErrorState, J3Provider, J3WaitState } from "../../src/index";

const retries = ref<string[]>([]);
const closes = ref<string[]>([]);
const actions = ref<string[]>([]);
const state = window as unknown as { stateEvents: { retries: string[]; closes: string[]; actions: string[] } };
state.stateEvents = { retries: retries.value, closes: closes.value, actions: actions.value };

const LONG_TITLE = "Awaiting supplier customs verification and container manifest signoff before dispatch";

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "states";
createApp(() => h(J3Provider, null, () => h("div", { id: "states-canvas", style: "padding: 24px; display: grid; gap: 16px; max-width: 760px" }, [
  h(J3EmptyState, { id: "empty-standard", title: "No documents", message: "Add a document to get started." }),
  h(J3Provider, { motion: "reduce" }, () => h(J3EmptyState, { id: "empty-reduced-motion", title: "No documents", message: "Reduced motion provider." })),
  h(J3EmptyState, { id: "empty-with-action", title: "No documents yet", message: "Documents you add appear here." }, {
    actions: () => h(J3Button, {
      variant: "primary",
      id: "empty-action-btn",
      onClick: () => actions.value.push("empty-with-action"),
    }, () => "Add documents"),
  }),
  h(J3EmptyState, {
    id: "empty-inline",
    title: "No documents",
    inline: true,
    retry: true,
    closable: true,
    onRetry: () => retries.value.push("empty-inline"),
    onClose: () => closes.value.push("empty-inline"),
  }),
  h(J3EmptyState, {
    id: "empty-inline-long",
    title: LONG_TITLE,
    inline: true,
  }),
  h(J3ErrorState, {
    id: "error-block",
    title: "Request failed",
    message: "Check the connection.",
    details: "504 Gateway Timeout",
    retry: true,
    closable: true,
    onRetry: () => retries.value.push("error-block"),
    onClose: () => closes.value.push("error-block"),
  }),
  h(J3ErrorState, {
    id: "error-inline",
    title: "Could not load metrics",
    inline: true,
    retry: true,
    onRetry: () => retries.value.push("error-inline"),
  }),
  h(J3WaitState, {
    id: "wait-default",
    title: "Awaiting confirmation",
    message: "Lin is reviewing the shipment.",
    state: "waiting",
  }),
  h(J3WaitState, {
    id: "wait-full",
    title: "Awaiting confirmation",
    message: "Lin is reviewing the shipment.",
    state: "waiting",
    details: "job_id=4471 · runner=eu-west",
    retry: true,
    closable: true,
    onRetry: () => retries.value.push("wait-full"),
    onClose: () => closes.value.push("wait-full"),
  }),
  h(J3WaitState, {
    id: "wait-long",
    title: LONG_TITLE,
    message: "Lin is reviewing the shipment.",
    state: "waiting",
  }),
  h(J3WaitState, {
    id: "wait-inline-long",
    title: LONG_TITLE,
    inline: true,
    state: "waiting",
  }),
]))).use(UI).mount(target);
