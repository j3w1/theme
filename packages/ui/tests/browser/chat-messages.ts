import { createApp, h, ref } from "vue";
import UI, {
  J3Button,
  J3Card,
  J3MessageBubble,
  J3MessageList,
  J3Provider,
  type J3MessageId,
  type J3MessageItem,
} from "../../src/index";

const sampleImg =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAABQCAAAAAC7NiHoAAAATklEQVR42u3OMQEAAAwCIPsnM5YlduyABKTPRVBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUPDSAEmsEkp0Z+95AAAAAElFTkSuQmCC";

// 320 x 240: wider than the time row of a message being sent at 200% text, so that row never sets the bubble's width.
const widePicture = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAUAAAADwAQAAAABZVoDGAAAAIElEQVR42u3BgQAAAADDoPlTH+ECVQEAAAAAAAAAAMA3JnAAAWMcpeUAAAAASUVORK5CYII=";
const smallPicture = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAeAQAAAAB2pmFwAAAADElEQVR42mNgGHoAAAC0AAGxr1xMAAAAAElFTkSuQmCC";
// Picture-only bubbles by the width of their picture (#791).
const pictures: Record<number, string> = { 40: smallPicture, 160: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAAB4AQAAAABd2cTCAAAAGUlEQVR42u3BAQ0AAADCoPdPbQ8HFAAADwYJ2AABe5SMGwAAAABJRU5ErkJggg==", 320: widePicture };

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

    // Path 1 (a2.6): overflowing thread with unreadCount = 0 so jump-to-latest unmounts when below becomes false.
    const focusBelowMessages: J3MessageItem[] = Array.from({ length: 24 }, (_, i) => ({
      id: `fb-${i + 1}`,
      day: i < 12 ? "Dec 11" : "Dec 12",
      sender: i % 2 === 0 ? "Ana" : "Lin",
      text: `Overflow line ${i + 1} to keep the thread scrollable for focus recovery.`,
      time: `09:${String(i).padStart(2, "0")}`,
    }));

    // Path 2 (a2.6): thread where @latest resets unreadCount from > 0 to 0.
    const focusUnreadCount = ref(3);

    // Windowed 1,000 mixed-height thread (a2.4).
    const makeBigMessages = (): J3MessageItem[] =>
      Array.from({ length: 1000 }, (_, i) => {
        const idx = i + 1;
        const day = `Day ${Math.floor(i / 200) + 1}`;
        const long =
          i % 4 === 0
            ? `Message ${idx}: detailed shipment confirmation with extra wrapped lines so variable-height measurement differs materially from uniform estimates across the thread.`
            : i % 4 === 2
              ? `Message ${idx}: medium status update with quote context.`
              : `Message ${idx}`;
        return {
          id: idx,
          day,
          sender: i % 3 === 0 ? "Ana" : i % 3 === 1 ? "Lin" : "You",
          own: i % 3 === 2,
          text: long,
          translation: i % 7 === 0 ? `Translated note for message ${idx}.` : undefined,
          time: `${String(8 + Math.floor(i / 60) % 12).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}`,
        };
      });
    const bigMessages = ref<J3MessageItem[]>(makeBigMessages());
    const appendBigMessage = () => {
      const nextId = bigMessages.value.length + 1;
      bigMessages.value = [
        ...bigMessages.value,
        {
          id: nextId,
          day: "Day 6",
          sender: "Lin",
          text: `Live appended message ${nextId}`,
          time: "19:59",
        },
      ];
    };

    return () =>
      h(J3Provider, null, () => [
        h("div", { id: "mb-counters", "data-retries": retries.value, "data-reacts": reacts.value.join(","), "data-forwards": forwards.value, "data-quotes": quotes.value, "data-latest": latestClicks.value }),
        h("div", { style: "max-width: 480px" }, [
          h(J3MessageBubble, { id: "mb-incoming", sender: "Ana", senderNote: "+51 999 000", text: "Please confirm.", time: "15:20" }),
          h(J3MessageBubble, { id: "mb-own-read", text: "Confirmed.", own: true, state: "read", time: "15:21" }),
          h(J3MessageBubble, { id: "mb-sending", text: "Thank you.", own: true, state: "sending", time: "09:17" }),
          h(J3MessageBubble, { id: "mb-media-sending", images: [widePicture], alt: "Label", own: true, state: "sending", time: "09:17" }),
          h(J3MessageBubble, { id: "mb-media-sent", images: [widePicture], alt: "Label", own: true, state: "sent", time: "09:17" }),
          h(J3MessageBubble, { id: "mb-sending-long", text: "Thank you. The cartons left the warehouse this morning and the labels are already on all of them.", own: true, state: "sending", time: "09:17" }),
          h(J3MessageBubble, {
            id: "mb-failed",
            text: "Uploading build",
            own: true,
            state: "failed",
            time: "09:18",
            error: "Network timeout",
            onRetry: () => { retries.value += 1; },
          }),
          h(J3MessageBubble, {
            id: "mb-incoming-failed",
            sender: "Ana",
            text: "Incoming relay failed",
            own: false,
            state: "failed",
            time: "09:19",
            error: "Relay rejected",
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
            id: "mb-link-short",
            text: "Without a description",
            link: { url: "https://example.com/catalogue", title: "Catalogue" },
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
          h(J3MessageBubble, { id: "mb-text-link", sender: "Ana", time: "10:33" }, () => ["See ", h("a", { href: "#mb-text-link" }, "the list"), "."]),
          h(J3MessageBubble, { id: "mb-card", sender: "Ana", time: "10:34" }, () => ["See the notes.", h(J3Card, { title: "Release" }, () => h("span", "New parts."))]),
          // A chat inside a card, and a component built on J3Card, as the viewers are.
          h(J3Card, null, () => h(J3MessageBubble, { id: "mb-card-inside", sender: "Ana", time: "10:35" }, () => [
            h(J3Card, { class: "own" }, () => "Card"), h(J3Card, { class: "built-on", "data-j3-cmp": "J3TextViewer" }, () => "Viewer")])),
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
        h("div", { style: "max-width: 480px; margin-top: 16px" }, [
          h(J3MessageList, {
            id: "ml-focus-below",
            messages: focusBelowMessages,
            height: 200,
          }),
        ]),
        h("div", { style: "max-width: 480px; margin-top: 16px" }, [
          h(J3MessageList, {
            id: "ml-focus-unread",
            messages: threadMessages,
            unreadCount: focusUnreadCount.value,
            height: 200,
            onLatest: () => {
              focusUnreadCount.value = 0;
            },
          }),
        ]),
        h("div", { style: "max-width: 480px; margin-top: 16px" }, [
          h("button", { id: "ml-windowed-append", type: "button", onClick: appendBigMessage }, "Append message"),
          h(J3MessageList, {
            id: "ml-windowed",
            messages: bigMessages.value,
            unread: 700,
            unreadCount: 300,
            typing: "Lin",
            height: 320,
          }),
          h(J3MessageList, { id: "ml-empty", messages: [], height: 200 }),
          h(J3MessageList, { id: "ml-empty-slot", messages: [], height: 200 }, {
            empty: () => h("div", { id: "ml-own-empty", style: "height: 40px" }, "Start the thread below."),
          }),
        ]),
        h("div", { style: "max-width: 480px; margin-top: 16px" }, [
          h(J3MessageList, {
            id: "ml-reactions",
            messages: [
              { id: 1, sender: "Lin", text: "Ships today.", time: "09:11", reactions: ["✓ 3", "🔥 1"] },
              { id: 2, sender: "Lin", text: "Label attached.", time: "09:12" },
            ],
            height: 200,
          }),
        ]),
        // One long and one short day label: in a short list, a windowed one, and a windowed one whose first day outlasts its rows.
        h("div", { style: "max-width: 480px; margin-top: 16px" }, [["ml-days", 30, 4], ["ml-days-windowed", 260, 4], ["ml-days-carried", 260, 60]].map(([id, count, first]) =>
          h(J3MessageList, {
            id: String(id),
            messages: Array.from({ length: Number(count) }, (_, i) => ({
              id: i + 1,
              day: i < Number(first) ? "Wednesday, December 9" : "Today",
              sender: i % 2 ? "Lin" : "Ana",
              text: `Message ${i + 1}`,
              time: "09:11",
            })),
            height: 200,
          }))),
        ...([["wide", "480px", "ltr", {}], ["narrow", "280px", "ltr", {}], ["rtl", "480px", "rtl", {}],
          ["tight", "200px", "ltr", {}], ["tightrtl", "200px", "rtl", {}], ["group", "200px", "ltr", { group: "general" }], ["forward", "200px", "ltr", { forward: true }]] as const).map(([column, width, dir, extra]) =>
          h("div", { style: `width: ${width}; max-width: 100%`, dir }, [40, 160, 320].flatMap((size) => ["sending", "sent"].map((state) =>
            h(J3MessageBubble, { id: `mb-${column}-${size}-${state}`, images: [pictures[size]], alt: "Label", own: true, state: state as "sending" | "sent", time: "09:17", ...extra }))))),
        h("div", { style: "width: 200px; max-width: 100%" }, [
          h(J3MessageBubble, { id: "mb-tight-failed", images: [pictures[160]], alt: "Label", own: true, state: "failed", time: "09:17", error: "Offline" }),
          h(J3MessageBubble, { id: "mb-tight-edited", images: [pictures[160]], alt: "Label", own: true, state: "edited", time: "09:17" }),
        ]),
        h("div", { style: "width: 480px; max-width: 100%" }, [true, false].map((own) =>
          h(J3MessageBubble, { id: own ? "mb-forward-own" : "mb-forward-other", images: [smallPicture], alt: "Label", own, forward: true, state: "sent", time: "09:17" }))),
      ]);
  },
})
  .use(UI)
  .mount(target);
