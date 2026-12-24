// The kit's one number format (rule finance.money): 1,234,567.89 in every locale. It imports nothing, so a component
// that only writes a count carries no other finance code.

const grouped = /* @__PURE__ */ new Intl.NumberFormat("en-US", { maximumFractionDigits: 15 });
const fixed: Record<number, Intl.NumberFormat> = {};

/** The base of numberText, for a number whose decimals are not fixed. J3SidebarNav's size limit has no room for more. */
export const plainNumber = (value: number): string =>
  Number.isFinite(value) ? grouped.format(value || 0).replace(/^-/, "−") : String(value);

/** Rulebook §20 number display: comma thousands (no spaces), dot decimal, true minus, never "−0". */
export function numberText(value: unknown, digits?: number): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return String(value ?? "—");
  const text = digits == null
    ? plainNumber(value)
    : (fixed[digits] ??= new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }))
        .format(value).replace(/^-/, "−");
  return text.replace(/^−(?=0(?:\.0+)?$)/, "");
}
