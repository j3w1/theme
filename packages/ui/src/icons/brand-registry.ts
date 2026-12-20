import { warn, type VNode } from "vue";

// App-scoped lightweight brand-mark registry for J3Icon (Analyst A40, amending A38.4).
// Keyed per Vue AppContext (WeakMap) so SSR requests and independent app roots never leak
// brand activation across apps, while keeping J3Icon and non-mark components free of
// brand-paths.json unless J3PlatformMark or UI.install(app) activates brand artwork.

export type BrandRenderer = (
  name: string,
  size: number,
  brand: boolean,
  idPrefix: string,
) => VNode | null;

const KNOWN_BRAND_NAMES: ReadonlySet<string> = /*#__PURE__*/ new Set([
  "1688",
  "1688-app",
  "alipay",
  "aliwangwang",
  "amazon-pay",
  "american-express",
  "android",
  "app-store",
  "apple",
  "apple-pay",
  "barcode",
  "bitcoin",
  "cb",
  "cirrus",
  "container",
  "discover",
  "facebook",
  "github",
  "google-pay",
  "google-play",
  "instagram",
  "ios",
  "jd",
  "maestro",
  "mastercard",
  "microsoft-store",
  "payoneer",
  "paypal",
  "pinduoduo",
  "plin",
  "skrill",
  "sol",
  "stripe",
  "taobao",
  "telegram",
  "tiktok",
  "tmall",
  "visa",
  "visa-electron",
  "wechat",
  "whatsapp",
  "windows",
  "x",
  "xiaohongshu",
  "xoom",
  "yape",
]);

const appRenderers = /*#__PURE__*/ new WeakMap<object, BrandRenderer>();
const appWarnings = /*#__PURE__*/ new WeakMap<object, Set<string>>();
const fallbackWarnings = /*#__PURE__*/ new Set<string>();

export function registerAppBrandRenderer(
  appContext: object | null | undefined,
  renderer: BrandRenderer | null,
): void {
  if (!appContext) return;
  if (renderer) appRenderers.set(appContext, renderer);
  else appRenderers.delete(appContext);
}

export function getAppBrandRenderer(appContext: object | null | undefined): BrandRenderer | null {
  if (!appContext) return null;
  return appRenderers.get(appContext) ?? null;
}

export function isKnownBrandName(name: string): boolean {
  return Boolean(name) && KNOWN_BRAND_NAMES.has(name.toLowerCase());
}

export function warnUnregisteredBrand(name: string, appContext?: object | null): void {
  const key = name.toLowerCase();
  let seen: Set<string>;
  if (appContext) {
    let bucket = appWarnings.get(appContext);
    if (!bucket) {
      bucket = new Set<string>();
      appWarnings.set(appContext, bucket);
    }
    seen = bucket;
  } else {
    seen = fallbackWarnings;
  }
  if (seen.has(key)) return;
  seen.add(key);
  warn(
    `J3Icon: brand mark "${name}" is not registered in this app; install UI with app.use(UI) or render J3PlatformMark to enable brand artwork. Falling back to grid glyph.`,
  );
}

export function resetBrandWarningsForTest(appContext?: object | null): void {
  if (appContext) appWarnings.delete(appContext);
  fallbackWarnings.clear();
}
