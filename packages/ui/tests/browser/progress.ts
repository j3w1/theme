import { createApp, h, ref } from "vue";
import UI, {
  J3LoadingIndicator,
  J3Progress,
  J3Provider,
  J3RouteProgress,
  J3Skeleton,
  type J3ProgressItem,
  type J3RouteProgressState,
} from "../../src/index";

const routeLoading = ref(false);
const routeState = ref<J3RouteProgressState | undefined>(undefined);
const routeInline = ref(false);
const routeProgress = ref<number | undefined>(undefined);
const routeMounted = ref(true);
const retried = ref<string[]>([]);

const state = window as unknown as {
  setRoute: (next: { loading?: boolean; state?: J3RouteProgressState; inline?: boolean; progress?: number }) => void;
  unmountRoute: () => void;
  retried: () => string[];
};
state.setRoute = next => {
  if ("loading" in next) routeLoading.value = Boolean(next.loading);
  if ("state" in next) routeState.value = next.state;
  if ("inline" in next) routeInline.value = Boolean(next.inline);
  if ("progress" in next) routeProgress.value = next.progress;
};
state.unmountRoute = () => { routeMounted.value = false; };
state.retried = () => retried.value;

const items: J3ProgressItem[] = [
  { id: "a", label: "index.js", state: "sent" },
  { id: "b", label: "styles.css", state: "sending" },
  { id: "c", label: "tokens.css", state: "failed" },
];

const target = document.body.appendChild(document.createElement("section"));
target.id = "progress-fixture";
document.getElementById("app")?.setAttribute("hidden", "");

createApp(() =>
  h(J3Provider, null, () =>
    h("main", { "data-page": "progress", style: "padding: 56px 24px 24px; display: grid; gap: 24px" }, [
      h("div", { id: "skeleton-box", style: "width: 359px; max-width: 100%; display: grid; gap: 16px" }, [
        h(J3Skeleton, { id: "skel-lines", lines: 3 }),
        h(J3Skeleton, { id: "skel-avatar", lines: 3, avatar: true }),
      ]),
      h("div", { id: "loading-box", style: "display: flex; flex-wrap: wrap; gap: 16px; align-items: center" }, [
        h(J3LoadingIndicator, { id: "load-sm", size: "sm", label: "Syncing" }),
        h(J3LoadingIndicator, { id: "load-md", label: "Syncing" }),
        h(J3LoadingIndicator, { id: "load-lg", size: "lg", label: "Syncing" }),
        h(J3LoadingIndicator, { id: "load-empty", label: "" }),
      ]),
      h("div", { id: "progress-box", style: "width: 234px; max-width: 100%; display: grid; gap: 16px" }, [
        h(J3Progress, { id: "prog-det", label: "Publishing", value: 68 }),
        h(J3Progress, { id: "prog-indet", label: "Publishing" }),
      ]),
      h("div", { id: "progress-caption-box", style: "width: 100%; display: grid; gap: 16px" }, [
        h(J3Progress, { id: "prog-cap-det", caption: "Packing @j3w1/ui tarball", label: "Packing release", value: 68 }),
        h(J3Progress, { id: "prog-cap-indet", caption: "Indeterminate", label: "Working" }),
        h(J3Progress, {
          id: "prog-items",
          label: "uploaded",
          items,
          onRetry: (item: J3ProgressItem) => { retried.value = [...retried.value, item.label]; },
        }),
      ]),
      h("div", { id: "route-host", style: "position: relative; width: 100%; height: 36px" }, [
        h(J3RouteProgress, { id: "route-inline", inline: true, progress: 54, label: "Opening route" }),
      ]),
      routeMounted.value
        ? h(J3RouteProgress, {
          id: "route-fixed",
          loading: routeLoading.value,
          state: routeState.value,
          inline: routeInline.value,
          progress: routeProgress.value,
          label: "Page loading",
        })
        : null,
      h(J3Provider, { id: "reduced-provider", motion: "reduce" }, () =>
        h("div", { style: "width: 359px; max-width: 100%; display: grid; gap: 12px" }, [
          h(J3Skeleton, { id: "reduced-skel", lines: 3 }),
          h(J3LoadingIndicator, { id: "reduced-load", label: "Checking" }),
          h(J3Progress, { id: "reduced-prog", label: "Working" }),
          h("div", { style: "position: relative; width: 100%; height: 12px" }, [
            h(J3RouteProgress, { id: "reduced-route", inline: true, loading: true }),
          ]),
        ]),
      ),
    ]),
  ),
).use(UI).mount(target);
