// One screen pixel at any pixel ratio, as v1.38 keeps its --hair (library.js:39): the root carries --_j3-pixel, the
// CSS pixel's share of one device pixel (1 / devicePixelRatio), and follows a browser zoom or a move to another
// screen by re-arming the resolution query at the new ratio. Before it runs (server markup, no script), the CSS keeps
// the 1, 2 and 3 dppx steps. Started once, by the first component that needs it.
let started = false;

export function trackScreenPixel(): void {
  if (started || typeof window === "undefined" || typeof document === "undefined") return;
  started = true;
  let query: MediaQueryList | undefined;
  const sync = () => {
    const ratio = window.devicePixelRatio || 1;
    document.documentElement.style.setProperty("--_j3-pixel", String(1 / ratio));
    query?.removeEventListener("change", sync);
    query = window.matchMedia?.(`(resolution: ${ratio}dppx)`);
    query?.addEventListener("change", sync);
  };
  sync();
}
