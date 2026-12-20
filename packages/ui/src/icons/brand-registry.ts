import { shallowRef, warn, type VNode } from "vue";

// Lightweight brand-mark registry for J3Icon (Analyst A40, amending A38.4).
// Keeps J3Icon and every component importing it (J3Button, J3Popover, J3Badge)
// free of the ~20 KiB brand-paths.json payload until brands.ts or J3PlatformMark
// is imported by the consumer or kit component that renders brand marks.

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

const brandRenderer = /*#__PURE__*/ shallowRef<BrandRenderer | null>(null);
const warnedBrands = /*#__PURE__*/ new Set<string>();

export function registerBrandRenderer(renderer: BrandRenderer | null): void {
  brandRenderer.value = renderer;
}

export function getBrandRenderer(): BrandRenderer | null {
  return brandRenderer.value;
}

export function isKnownBrandName(name: string): boolean {
  return Boolean(name) && KNOWN_BRAND_NAMES.has(name.toLowerCase());
}

export function warnUnregisteredBrand(name: string): void {
  const key = name.toLowerCase();
  if (warnedBrands.has(key)) return;
  warnedBrands.add(key);
  warn(
    `J3Icon: brand mark "${name}" is not registered; import J3PlatformMark to render brand artwork. Falling back to grid glyph.`,
  );
}

export function resetBrandWarningsForTest(): void {
  warnedBrands.clear();
}
