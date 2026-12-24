import { CURRENCY_COIN_META } from "../metadata/money";
import { formatMoneyParts } from "./money";

declare const process: { env: { NODE_ENV?: string } };

export interface PasteFormat {
  readonly group: string;
  readonly decimal: string;
}

/** The kit shows and takes 1,234.56; pasteLocale can name one more format (D-088). */
const KIT_FORMAT: PasteFormat = { group: ",", decimal: "." };

function warnLocale(locale: string): void {
  let development = false;
  try {
    development = process.env.NODE_ENV !== "production";
  } catch { /* no bundler or Node: stay quiet */ }
  if (development) console.warn(`[@j3w1/ui] pasteLocale "${locale}" is not a known locale; pasted amounts use 1,234.56.`);
}

/** The separators of a locale in Latin digits. No locale, or an unknown one, gives the kit's own format. */
export function pasteFormat(locale: string | undefined): PasteFormat {
  if (locale === undefined) return KIT_FORMAT;
  try {
    // An unknown but well-formed tag would silently become the browser's own locale.
    if (Intl.NumberFormat.supportedLocalesOf(locale).length) {
      const parts = new Intl.NumberFormat(locale, { numberingSystem: "latn", useGrouping: true }).formatToParts(1234567.8);
      const read = (type: string) => parts.find(part => part.type === type)?.value;
      return { group: read("group") ?? "", decimal: read("decimal") ?? "." };
    }
  } catch { /* malformed tag */ }
  warnLocale(locale);
  return KIT_FORMAT;
}

export const pasteHint = ({ group, decimal }: PasteFormat): string => `Use digits like 1${group}234${decimal}56`;

/** The kit mark of a currency, then its narrow Intl symbol when that differs. */
export function currencyMarks(code: string): string[] {
  const kit = CURRENCY_COIN_META[code]?.sym;
  const mark = formatMoneyParts(0, code).symbol.trim();
  return kit && kit !== mark ? [kit, mark] : [mark];
}

// Any space stands for a grouping space, and either apostrophe for the other.
function separator(char: string): string {
  if (/\s/.test(char)) return "[ \\u00a0\\u202f\\u2009]";
  if (/['\u2019]/.test(char)) return "['\u2019]";
  return `[${char}]`;
}

/** Plain digits with a point; null when the text fits the format but has too many decimals; undefined when it does not fit. */
function readIn(text: string, { group, decimal }: PasteFormat): string | null | undefined {
  // A group never follows a leading zero: 0.125 is a fraction, not 125.
  const grouped = group ? `|[1-9]\\d{0,2}(?:${separator(group)}\\d{3})+` : "";
  const match = new RegExp(`^(\\d+${grouped})(?:${separator(decimal)}(\\d+))?$`).exec(text);
  if (!match) return undefined;
  const [, whole, fraction] = match;
  if (fraction && fraction.length > 2) return null;
  return whole!.replace(/\D/g, "") + (fraction ? `.${fraction}` : "");
}

/**
 * Pasted or dropped text as plain digits ("-1234.56"), or null when it is refused. Text that can be a number in the
 * stated format is never read in the kit's: "1,234" from a German source has two readings.
 */
export function readPastedAmount(text: string, marks: readonly string[], format: PasteFormat): string | null {
  let body = text.trim();
  const sign = /^[-−]/.test(body) ? "-" : "";
  if (sign) body = body.slice(1).trimStart();
  const front = marks.find(mark => mark && body.startsWith(mark));
  const back = front || format === KIT_FORMAT ? undefined : marks.find(mark => mark && body.endsWith(mark));
  if (front) body = body.slice(front.length).trimStart();
  else if (back) body = body.slice(0, -back.length).trimEnd();
  let digits = readIn(body, format);
  if (digits === undefined) digits = readIn(body, KIT_FORMAT);
  return digits == null ? null : sign + digits;
}
