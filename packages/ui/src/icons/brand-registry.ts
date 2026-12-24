import { shallowRef, warn, type ShallowRef, type VNode } from "vue";

// App-scoped lightweight brand-mark registry for J3Icon (Analyst A40, amending A38.4).
// Keyed per Vue AppContext (WeakMap of per-app ShallowRef) so SSR requests and independent
// app roots never leak brand activation across apps, while sibling mount order within one app
// updates reactively without UI.install. Non-mark single-component imports remain completely
// free of brand-paths.json.

export type BrandRenderer = (
  name: string,
  size: number,
  brand: boolean,
  idPrefix: string,
) => VNode | null;

const KNOWN_BRANDS =
  "|1688|1688-app|alipay|aliwangwang|amazon-pay|american-express|android|app-store|apple|apple-pay|barcode|bitcoin|cb|cirrus|container|discover|facebook|github|google-pay|google-play|instagram|ios|jd|maestro|mastercard|microsoft-store|payoneer|paypal|pinduoduo|plin|skrill|sol|stripe|taobao|telegram|tiktok|tmall|visa|visa-electron|wechat|whatsapp|windows|x|xiaohongshu|xoom|yape|";

const appRenderers = /*#__PURE__*/ new WeakMap<object, ShallowRef<BrandRenderer | null>>();
/** The drawing of a name in v1.38's second icon table, or null. */
export type GlyphResolver = (name: string) => (() => VNode) | null;

// The 59 names of glyphs.ts, registered by app.use(UI) as the brand marks are, so J3Icon alone never carries them (A278).
const appGlyphs = /*#__PURE__*/ new WeakMap<object, GlyphResolver>();

export function registerAppGlyphs(appContext: object | null | undefined, resolver: GlyphResolver): void {
  if (appContext) appGlyphs.set(appContext, resolver);
}

export function getAppGlyphs(appContext: object | null | undefined): GlyphResolver | null {
  return (appContext && appGlyphs.get(appContext)) || null;
}

const appWarnings = /*#__PURE__*/ new WeakMap<object, Set<string>>();
const fallbackWarnings = /*#__PURE__*/ new Set<string>();

function rendererSlot(appContext: object): ShallowRef<BrandRenderer | null> {
  let slot = appRenderers.get(appContext);
  if (!slot) appRenderers.set(appContext, (slot = shallowRef<BrandRenderer | null>(null)));
  return slot;
}

export function registerAppBrandRenderer(
  appContext: object | null | undefined,
  renderer: BrandRenderer | null,
): void {
  if (appContext) rendererSlot(appContext).value = renderer;
}

export function getAppBrandRenderer(appContext: object | null | undefined): BrandRenderer | null {
  return appContext ? rendererSlot(appContext).value : null;
}

export function isKnownBrandName(name: string): boolean {
  return Boolean(name) && !name.includes("|") && KNOWN_BRANDS.includes(`|${name.toLowerCase()}|`);
}

function warnOnce(key: string, message: string, appContext?: object | null): void {
  let seen = appContext ? appWarnings.get(appContext) : fallbackWarnings;
  if (!seen) appWarnings.set(appContext!, (seen = new Set()));
  if (seen.has(key)) return;
  seen.add(key);
  warn(message);
}

export function warnUnregisteredBrand(name: string, appContext?: object | null): void {
  warnOnce(name.toLowerCase(), `J3Icon: brand "${name}" needs app.use(UI) or J3PlatformMark; using grid fallback.`, appContext);
}

export function warnNothingToDraw(name: string, appContext?: object | null): void {
  warnOnce(`nothing:${name}`, `J3Icon: nothing to draw for "${name}". The full icon set needs app.use(UI); your own icons go in its icons option.`, appContext);
}

export function resetBrandWarningsForTest(appContext?: object | null): void {
  if (appContext) appWarnings.delete(appContext);
  fallbackWarnings.clear();
}
