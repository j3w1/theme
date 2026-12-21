import { createApp, h, nextTick, ref } from "vue";
import UI, { J3Prose, J3Provider } from "../../src/index";

// Long hostile Markdown inputs (>= 200,000 UTF-16 units and 200,000-char unbroken single lines) mounted on demand
// in Chromium so prose.spec.mjs measures parse + Vue mount + browser layout time and prose-box overflow per case.
export const LONG_HOSTILE_CASES: Record<string, string> = {
  singleLine: "a".repeat(200_000),
  unbalancedBrackets: "[".repeat(200_000) + "](" + "a".repeat(1000),
  unclosedParens: "[x](" + "(".repeat(200_000),
  deepQuotesLong: ">".repeat(300) + " " + "q".repeat(200_000) + " <script>window.__pwned = 1</script>",
  manyParagraphs: "Check **item** with `code` and [bad](javascript:window.__pwned=1) <img src=x onerror=\"window.__pwned=1\">.\n\n".repeat(1_900),
};

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "prose-long-root";

const currentMarkdown = ref<string>("");

createApp(() => h(J3Provider, null, () => [
  h("div", { id: "prose-long-box", style: "width: 720px; max-width: 100%;" }, [
    h(J3Prose, { id: "prose-long", markdown: currentMarkdown.value }),
  ]),
])).use(UI).mount(target);

type LongRenderReport = {
  name: string;
  length: number;
  longestLine: number;
  ms: number;
  scrollWidth: number;
  clientWidth: number;
  proseWidth: number;
  proseRight: number;
  maxChildRight: number;
  maxWidthPx: number;
  dangerous: number;
  foreignSvg: number;
  handlers: string[];
  unsafeLinks: string[];
};

const api = window as unknown as {
  __longProseCases?: string[];
  __renderLongProse?: (name: string) => Promise<LongRenderReport>;
};

api.__longProseCases = Object.keys(LONG_HOSTILE_CASES);
api.__renderLongProse = async (name: string): Promise<LongRenderReport> => {
  const input = LONG_HOSTILE_CASES[name];
  if (typeof input !== "string") throw new Error(`Unknown long prose case: ${name}`);
  currentMarkdown.value = "";
  await nextTick();
  await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

  const start = performance.now();
  currentMarkdown.value = input;
  await nextTick();
  await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
  const el = document.getElementById("prose-long")!;
  // Force layout read inside the timed window so Chromium's line-breaking and layout cost is included.
  const proseRect = el.getBoundingClientRect();
  const scrollWidth = el.scrollWidth;
  const clientWidth = el.clientWidth;
  const ms = performance.now() - start;

  let maxChildRight = proseRect.right;
  for (const child of el.children) {
    const rect = child.getBoundingClientRect();
    if (rect.right > maxChildRight) maxChildRight = rect.right;
  }
  const all = [el, ...el.querySelectorAll("*")];
  let longestLine = 0;
  for (const line of input.split("\n")) {
    if (line.length > longestLine) longestLine = line.length;
  }
  return {
    name,
    length: input.length,
    longestLine,
    ms,
    scrollWidth,
    clientWidth,
    proseWidth: proseRect.width,
    proseRight: proseRect.right,
    maxChildRight,
    maxWidthPx: parseFloat(getComputedStyle(el).maxWidth),
    dangerous: el.querySelectorAll("script, iframe, img, object, embed, style, link, form, math, use, frame, frameset, base, meta").length,
    foreignSvg: [...el.querySelectorAll("svg")].filter((svg) => !svg.classList.contains("j3-prose-out") && !svg.closest(".j3-code-actions") && !svg.closest(".j3-checkbox-box")).length,
    handlers: all.flatMap((node) => [...node.attributes].filter(({ name: attr }) => /^on/i.test(attr) || ["src", "srcdoc", "formaction", "xlink:href", "autofocus"].includes(attr)).map(({ name: attr }) => `${node.tagName} ${attr}`)),
    unsafeLinks: [...el.querySelectorAll("a[href]")].map((a) => (a as HTMLAnchorElement).protocol).filter((p) => p !== "http:" && p !== "https:"),
  };
};
