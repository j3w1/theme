import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const UI_SRC = path.resolve(HERE, "../../src");
const DEFAULT_BUTTON_META_PATH = path.join(UI_SRC, "metadata/button.ts");
const DEFAULT_BUTTON_CSS_PATH = path.join(UI_SRC, "styles/components/j3button.css");

const TONE_HOOK_PROP_RE =
  /^\s*(?:tone|buttonTone|dialogTone|context|surface|appearance|chrome|dialogHeader|dialogFooter|inDialog|headerClose|footerAction)\s*:/m;
const TONE_HOOK_CSS_VAR_RE = /--j3-button-[a-z0-9-]+\b/i;

function extractButtonMetadataPropsBlock(source) {
  const match = source.match(/export\s+const\s+buttonMetadata\s*=\s*\{[\s\S]*?props\s*:\s*\{([\s\S]*?)\}\s*,\s*slots\s*:/);
  if (!match) {
    throw new Error("A87.1 guard (#450): could not locate buttonMetadata.props in packages/ui/src/metadata/button.ts");
  }
  return match[1];
}

/**
 * Self-check for temporary A87.1 dialog-context J3Button entries (#450).
 * Fails loudly as stale once J3Button exposes a documented tone/context hook in its metadata or stylesheet,
 * so the temporary #450 entries cannot outlive #450.
 */
export function assertNoJ3ButtonDialogToneHook(sources = {}) {
  const buttonMetadataSource =
    sources.buttonMetadataSource ?? readFileSync(DEFAULT_BUTTON_META_PATH, "utf8");
  const buttonCssSource =
    sources.buttonCssSource ?? readFileSync(DEFAULT_BUTTON_CSS_PATH, "utf8");

  const propsBlock = extractButtonMetadataPropsBlock(buttonMetadataSource);
  const propHit = propsBlock.match(TONE_HOOK_PROP_RE);
  if (propHit) {
    throw new Error(
      `Stale A87.1 entry (#450): J3Button metadata now declares a dialog/tone hook prop (${propHit[0].trim()}). Wire J3Dialog/J3Drawer to the hook and delete the temporary #450 entries.`,
    );
  }

  const cssHit = buttonCssSource.match(TONE_HOOK_CSS_VAR_RE);
  if (cssHit) {
    throw new Error(
      `Stale A87.1 entry (#450): J3Button stylesheet now declares a tone hook custom property (${cssHit[0]}). Wire J3Dialog/J3Drawer to the hook and delete the temporary #450 entries.`,
    );
  }
}

/**
 * Builds the temporary A87.1 (#450) parity entries only while J3Button has no dialog header/footer tone hook.
 */
export function buildA87DialogButtonEntries(entries, sources) {
  assertNoJ3ButtonDialogToneHook(sources);
  return entries;
}
