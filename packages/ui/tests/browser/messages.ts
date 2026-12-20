import { createApp, h, ref } from "vue";
import UI, {
  J3Button,
  J3MessageBubble,
  J3MessageList,
  J3Provider,
  type J3MessageId,
  type J3MessageItem,
} from "../../src/index";

const sampleImg =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAABQCAAAAAC7NiHoAAAATklEQVR42u3OMQEAAAwCIPsnM5YlduyABKTPRVBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUPDSAEmsEkp0Z+95AAAAAElFTkSuQmCC";

const target = document.body.appendChild(document.createElement("section"));
target.id = "messages-fixture";
target.style.cssText = "padding: 16px; max-width: 100%; box-sizing: border-box";
document.getElementById("app")?.setAttribute("hidden", "");

createApp({
  setup() {
    const retries = ref(0);
    const reacts = ref<string[]>([]);
    const forwards = ref(0);
    const quotes = ref(0);
    const latestClicks = ref(0);
    const selected = ref<J3MessageId[]>([]);
    const threadMessages: J3MessageItem[] = [
      { id: 1, day: "Dec 11", sender: "Ana", text: "Grouped messages sit 2 px apart.", time: "09:12" },
      { id: 2, day: "Dec 11", sender: "Ana", text: "Second bubble joins at 6 px.", time: "09:12" },
      { id: 3, day: "Dec 12", sender: "Lin", text: "Ships today.", time: "09:11" },
      { id: 4, day: "Dec 12", text: "Confirmed.", own: true, state: "read", time: "09:14" },
    ];

    return () =>
      h(J3Provider, null, () => [
        h("div", { id: "mb-counters", "data-retries": retries.value, "data-reacts": reacts.value.join(","), "data-forwards": forwards.value, "data-quotes": quotes.value, "data-latest": latestClicks.value }),
        h("div", { style: "max-width: 480px" }, [
          h(J3MessageBubble, { id: "mb-incoming", sender: "Ana", senderNote: "+51 999 000", text: "Please confirm.", time: "15:20" }),
          h(J3MessageBubble, { id: "mb-own-read", text: "Confirmed.", own: true, state: "read", time: "15:21" }),
          h(J3MessageBubble, {
            id: "mb-failed",
            text: "Uploading build",
            own: true,
            state: "failed",
            time: "09:18",
            error: "Network timeout",
            onRetry: () => { retries.value += 1; },
          }),
          h(
            J3MessageBubble,
            { id: "mb-square", text: "Please confirm.", state: "held", time: "15:20" },
            {
              actions: () => [
                h(J3Button, { variant: "primary" }, () => "Approve"),
                h(J3Button, { variant: "secondary" }, () => "Hold"),
              ],
            },
          ),
          h(J3MessageBubble, {
            id: "mb-media",
            images: [sampleImg, sampleImg, sampleImg, sampleImg, sampleImg, sampleImg],
            alt: "Parcel",
            time: "10:00",
          }),
          h(J3MessageBubble, {
            id: "mb-link-safe",
            text: "Read the guide",
            link: { url: "https://j3w1.github.io/theme/", title: "Theme guide", description: "Tokens and components" },
            time: "10:05",
          }),
          h(J3MessageBubble, {
            id: "mb-link-unsafe",
            text: "Blocked scheme",
            link: { url: "javascript:alert(1)", title: "Untrusted", description: "Must stay plain" },
            time: "10:06",
          }),
          h(J3MessageBubble, {
            id: "mb-rich",
            sender: "Lin",
            text: "今天可以发货。",
            lang: "zh",
            translation: "Can ship today.",
            quote: { sender: "Ana", text: "Status update?" },
            file: "packing-list.pdf",
            size: "148 KB",
            forward: true,
            reactions: ["✓ 2"],
            time: "10:31",
            onReact: r => { reacts.value = [...reacts.value, String(r)]; },
            onForward: () => { forwards.value += 1; },
            onQuote: () => { quotes.value += 1; },
          }),
          h(J3MessageBubble, { id: "mb-deleted", text: "Removed", own: true, state: "deleted", time: "10:32" }),
          h(J3MessageBubble, { id: "mb-system", system: true, text: "Ana created this group" }),
        ]),
        h("div", { style: "max-width: 480px; margin-top: 16px" }, [
          h(J3MessageList, {
            id: "ml-thread",
            messages: threadMessages,
            unread: 3,
            unreadCount: 2,
            typing: "Lin",
            hasMore: true,
            selection: true,
            selected: selected.value,
            "onUpdate:selected": (next: J3MessageId[]) => { selected.value = next; },
            onLatest: () => { latestClicks.value += 1; },
            height: 240,
          }),
        ]),
        h(J3Provider, { motion: "reduce" }, () =>
          h("div", { style: "max-width: 480px; margin-top: 16px" }, [
            h(J3MessageList, {
              id: "ml-reduced",
              messages: [{ id: 1, sender: "Lin", text: "Ships today.", time: "09:11" }],
              typing: "Lin",
              height: 150,
            }),
          ]),
        ),
      ]);
  },
})
  .use(UI)
  .mount(target);
