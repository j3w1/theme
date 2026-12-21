import { createApp, h } from "vue";
import UI, { J3Thumbnail } from "../../src/index";

// A 160 x 80 (2:1, not 4:3) flat grey PNG, so cover crops it and contain letterboxes it.
const wide = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAABQCAAAAAC7NiHoAAAATklEQVR42u3OMQEAAAwCIPsnM5YlduyABKTPRVBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUPDSAEmsEkp0Z+95AAAAAElFTkSuQmCC";
// Served by nothing: the test server answers 404.
export const missing = "/tests/browser/missing-thumbnail.png";

const events: string[] = [];
(window as unknown as { thumbnailEvents: string[] }).thumbnailEvents = events;
const log = (name: string) => ({
  onZoom: (src: string) => events.push(`zoom:${name}:${src === wide ? "wide" : src}`),
  onError: () => events.push(`error:${name}`),
});

const target = document.body.appendChild(document.createElement("section"));
target.id = "thumbnails";
createApp(() => [
  h("p", { id: "row" }, [
    h("button", { id: "before", type: "button" }, "Before"),
    h(J3Thumbnail, { id: "thumb-cover", src: wide, alt: "Receipt", ...log("cover") }),
    h(J3Thumbnail, { id: "thumb-disabled", src: wide, alt: "Locked receipt", disabled: true, ...log("disabled") }),
    h(J3Thumbnail, { id: "thumb-contain", src: wide, alt: "Receipt, whole", fit: "contain", ...log("contain") }),
    h("button", { id: "after", type: "button" }, "After"),
  ]),
  h("p", { id: "fallbacks" }, [
    h(J3Thumbnail, { id: "thumb-broken", src: missing, alt: "Lost scan", ...log("broken") }),
    h(J3Thumbnail, { id: "thumb-empty" }),
    h(J3Thumbnail, { id: "thumb-loading", state: "loading" }),
  ]),
  h("div", { id: "narrow", style: "width: 120px" }, [h(J3Thumbnail, { id: "thumb-narrow", src: wide, alt: "Narrow receipt" })]),
]).use(UI).mount(target);
