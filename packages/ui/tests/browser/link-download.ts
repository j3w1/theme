import { createApp, h, reactive } from "vue";
import UI, { J3Link } from "../../src/index";

// J3Link download links (#543). The file is this server's own harness page, so it is on the same origin. The router is a
// stub that records pushes: a download must never reach it.
const FILE = "/tests/browser/harness.html";
const state = reactive({ pushes: 0, clicks: 0 });
(window as unknown as { downloadState: typeof state }).downloadState = state;

const target = document.body.appendChild(document.createElement("section"));
target.id = "downloads";
target.style.cssText = "display: grid; gap: 24px; justify-items: start; padding: 24px";
document.getElementById("app")?.setAttribute("hidden", "");
const onClick = () => { state.clicks += 1; };
const app = createApp(() => [
  h(J3Link, { id: "named", href: FILE, label: "Named", download: "report.html", onClick }),
  h(J3Link, { id: "empty", href: FILE, label: "Empty", download: "", onClick }),
  h(J3Link, { id: "blank", href: FILE, label: "Blank", download: "report.html", target: "_blank", title: "HTML, 1 KB", onClick }),
  h(J3Link, { id: "routed", to: "/report", label: "Routed", download: "report.html", onClick }),
  h(J3Link, { id: "routed-blank", to: "/report", label: "Routed blank", download: "", external: true, onClick }),
  h(J3Link, { id: "off", href: FILE, label: "Off", download: "report.html", disabled: true, onClick }),
]);
app.config.globalProperties.$router = { resolve: () => ({ href: FILE }), push: () => { state.pushes += 1; } };
app.use(UI).mount(target);
