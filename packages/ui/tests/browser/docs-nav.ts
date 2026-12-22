import { createApp, h, ref } from "vue";
import UI, { J3Provider } from "../../src/index";
import { J3DocsSearch, J3PageActions, J3VersionSwitch, type J3VersionOptionObject } from "../../src/docs";

const searchSelected = ref("");
const versionSelected = ref("");
const pageToggleLog = ref<boolean[]>([]);

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "docs-nav-fixture";
host.style.cssText = "padding: 16px; max-width: 760px; box-sizing: border-box";

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { style: "display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; min-width: 0" }, [
      h("output", { id: "search-selected" }, () => searchSelected.value),
      h("output", { id: "version-selected" }, () => versionSelected.value),
      h("output", { id: "page-toggle-log" }, () => JSON.stringify(pageToggleLog.value)),
      h(J3DocsSearch, {
        id: "dn-search",
        title: "Search docs",
        items: [
          { label: "Tokens", group: "Foundations", details: "Approved roles" },
          { label: "J3Button", group: "Components", details: "Primary action" },
        ],
        onSelect: (item) => {
          searchSelected.value = typeof item === "object" && item !== null ? (item.label ?? "") : String(item);
        },
      }),
      h(J3VersionSwitch, {
        id: "dn-version",
        label: "2.2",
        options: [
          { id: "current", label: "2.3 · current", checked: true },
          { id: "previous", label: "2.2 · archive" },
        ],
        onSelect: (option: J3VersionOptionObject) => {
          versionSelected.value = `${option.id}:${option.label}`;
        },
      }),
      h(J3PageActions, {
        id: "dn-actions-wide",
        text: "# Welcome",
        editHref: "https://github.com/j3w1/theme/edit/v5/README.md",
        playground: "playground-j3status",
        onToggle: (next: boolean) => {
          pageToggleLog.value = [...pageToggleLog.value, next];
        },
      }),
      h(J3PageActions, {
        id: "dn-actions-markdown",
        text: "# Welcome",
        markdown: true,
      }),
      h(
        "div",
        {
          id: "dn-narrow-container",
          style: "container-type: inline-size; container-name: page-actions; width: min(420px, 100%)",
        },
        [
          h(J3PageActions, {
            id: "dn-actions-narrow",
            text: "# Welcome",
            editHref: "#edit-target",
            playground: "playground-j3status",
          }),
        ],
      ),
    ]),
  ),
)
  .use(UI)
  .mount(host);
