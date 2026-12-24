// Native format and semantic contracts; these are not real-import evidence.
import { luminanceRgb as luminance } from "../scripts/lib/contrast.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { crc32, inflateSync } from "node:zlib";
import { unzipSync, strFromU8 } from "fflate";
import { readJson, readText, sha256 } from "../scripts/lib/fs.mjs";
import { loadResolvedProfile, toResolvedExport, hexToColor } from "../scripts/lib/tokens.mjs";
import { telegramAlpha, telegramArtifacts, telegramColor, telegramReadmeBlock, telegramPublishingBlock } from "../scripts/lib/telegram-port.mjs";
import { PORT_EMITTERS, assertPortArtifacts } from "../scripts/lib/port-artifacts.mjs";
import { assertPortMapping } from "../schemas/usage.mjs";
import { assertCapabilities } from "../schemas/port-capabilities.mjs";
import { evaluatePair } from "../scripts/lib/contrast.mjs";
import { ARTIFACTS, DESKTOP_ENTRIES, assertCloudConfig, editorUrl, installLink, readCloudConfig, validSlug } from "../ports/telegram/src/contract.mjs";

const manifest = await readJson("theme.json"), port = await readJson("ports/telegram/port.json");
const mapping = await readJson("ports/telegram/mapping.json"), capabilities = await readJson("ports/telegram/capabilities.json");
const registry = await readJson("ports/telegram/src/keys.json"), coverage = await readJson("ports/telegram/src/coverage.json");
const editorKeys = await readJson("ports/telegram/src/editor-keys.json");
const profile = manifest.profiles.find(p => p.id === port.profile);
const resolved = await loadResolvedProfile(profile.tokens), exported = toResolvedExport(resolved, profile);
const args = { manifest, port, mapping, resolved, exported }, artifacts = telegramArtifacts(args);
const archive = unzipSync(artifacts[1].bytes), palette = strFromU8(archive[DESKTOP_ENTRIES.palette]);
const owner = Object.fromEntries(Object.entries(mapping.mappings).flatMap(([role, keys]) => keys.map(key => [key, role])));
const android = new Map(artifacts[0].text.split("\n").filter(line => line && !line.startsWith("#")).map(line => {
  const match = /^([A-Za-z_][A-Za-z0-9_]*)=(-?\d+)$/.exec(line);
  assert.ok(match, line);
  const value = Number(match[2]);
  assert.ok(Number.isInteger(value) && value >= -2147483648 && value <= 2147483647, line);
  return [match[1], [(value >>> 16) & 255, (value >>> 8) & 255, value & 255, value >>> 24]];
}));
const desktop = new Map(palette.split("\n").filter(line => line && !line.startsWith("//")).map(line => {
  const match = /^([A-Za-z_][A-Za-z0-9_]*): (#[0-9a-f]{6}(?:[0-9a-f]{2})?);$/.exec(line);
  assert.ok(match, line);
  return [match[1], [...[1, 3, 5].map(i => parseInt(match[2].slice(i, i + 2), 16)), match[2].length === 9 ? parseInt(match[2].slice(7), 16) : 255]];
}));
const values = { android, desktop };
const parent = (target, key) => registry[target].aliases?.[key] ?? registry[target].fallbacks[key];
const mappedKey = (target, key) => Object.hasOwn(owner, `${target}:${key}`);
// Runtime value of any registry key, from the mapping: its own role, else the
// role it inherits (Android: one fallback level; Desktop: aliases and
// fallbacks resolve on). The files also write inherited values explicitly; a
// test below proves those equal what this resolution gives.
const effective = (target, key) => {
  for (let next = key, depth = 0; next && depth < 12; depth++) {
    if (mappedKey(target, next)) return { key: next, color: values[target].get(next), role: owner[`${target}:${next}`] };
    if (target === "android" && depth > 0) return null;
    next = parent(target, next);
  }
  return null;
};
// Contrast of a glyph on a background, one result per underlay: a translucent
// background is composited over white media and over black, never measured raw.
const contrastResults = (fg, bg, min = 4.5) => (bg[3] < 255 ? ["#ffffff", "#000000"] : [null]).map(surface =>
  ({ surface, ...evaluatePair({ fg: hexToColor(rgbHex(fg), fg[3] / 255), bg: hexToColor(rgbHex(bg), bg[3] / 255), surface: surface && hexToColor(surface), min }) }));
// Badge pairs are opaque today; a translucent badge would need its row as the
// underlay, so refuse rather than measure it uncomposited.
const pairRatio = (fgKey, bgKey, target = "desktop") => {
  const fg = effective(target, fgKey).color, bg = effective(target, bgKey).color;
  assert.equal(bg[3], 255, `${target}:${bgKey} must be opaque to be measured against its glyph`);
  return evaluatePair({ fg: hexToColor(rgbHex(fg), fg[3] / 255), bg: hexToColor(rgbHex(bg)), min: 4.5 });
};
const rgba = (target, key) => effective(target, key)?.color;
const roleOf = (target, key) => owner[`${target}:${key}`] ?? owner[`${target}:${parent(target, key)}`];
const rgbHex = bytes => "#" + bytes.slice(0, 3).map(n => n.toString(16).padStart(2, "0")).join("");
// CIE76 colour difference of two opaque colours, through sRGB → XYZ (D65) → Lab.
const deltaE = (a, b) => {
  const lab = ([r, g, b]) => {
    const [R, G, B] = [r, g, b].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    const xyz = [(0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, 0.2126 * R + 0.7152 * G + 0.0722 * B, (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883];
    const [fx, fy, fz] = xyz.map(t => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  };
  const [p, q] = [lab(a), lab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};

test("Telegram registers a two-artifact default-profile port, verified only while its import record matches", async () => {
  assert.equal(PORT_EMITTERS[port.format], telegramArtifacts);
  assert.equal(port.format, "telegram-theme"); assert.equal(port.profile, "default");
  assert.equal(port.themeVersion, manifest.version);
  assert.deepEqual(port.os, ["android", "windows", "linux", "macos"]);
  assert.deepEqual(port.files.map(file => file.path), Object.values(ARTIFACTS).map(file => file.path));
  assert.equal(capabilities.integrationKind, "other");
  if (port.status === "verified") {
    // The owner's 2026-10-06 acceptance: the catalogue must compute "verified"
    // for the exact current subject, and each evidence entry must name the
    // current bytes of its artifact. A change without re-acceptance fails here.
    const entry = (await readJson("exports/port-capabilities.json")).ports.find(p => p.id === "telegram");
    assert.equal(entry.verification.status, "verified", entry.verification.reason);
    assert.deepEqual(port.testedVersions, port.targetVersions);
    const digests = Object.fromEntries(entry.files.map(file => [file.path, file.digest]));
    assert.deepEqual(port.evidence.map(e => [e.app, e.artifactDigest]), [["Telegram Android 12.10.6", digests["dist/j3w1.attheme"]], ["Telegram Desktop 7.2.9", digests["dist/j3w1.tdesktop-theme"]]]);
    assert.ok(port.evidence.some(e => /android/i.test(e.os)) && port.evidence.some(e => /windows/i.test(e.os)));
  } else {
    assert.equal(port.status, "experimental");
  }
  assert.equal(sha256(await readFile("exports/tokens.resolved.json")), port.tokenDigest);
  assertPortArtifacts(port, artifacts);
  for (const file of artifacts) assert.deepEqual(await readFile(`ports/telegram/${file.path}`), Buffer.from(file.bytes ?? file.text));
});

test("emission is byte-identical across repeats and time zones", () => {
  assert.deepEqual(telegramArtifacts(args), artifacts);
  const source = `
    import { readJson } from './scripts/lib/fs.mjs';
    import { loadResolvedProfile, toResolvedExport } from './scripts/lib/tokens.mjs';
    import { telegramArtifacts } from './scripts/lib/telegram-port.mjs';
    const manifest=await readJson('theme.json'), port=await readJson('ports/telegram/port.json'), mapping=await readJson('ports/telegram/mapping.json');
    const profile=manifest.profiles.find(p=>p.id===port.profile), resolved=await loadResolvedProfile(profile.tokens), exported=toResolvedExport(resolved,profile);
    process.stdout.write(JSON.stringify(telegramArtifacts({manifest,port,mapping,resolved,exported}).map(f=>Buffer.from(f.bytes??f.text).toString('base64'))));
  `;
  const emit = tz => JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", source], { env: { ...process.env, TZ: tz }, encoding: "utf8" }));
  const expected = artifacts.map(file => Buffer.from(file.bytes ?? file.text).toString("base64"));
  assert.deepEqual(emit("UTC"), expected); assert.deepEqual(emit("Pacific/Kiritimati"), expected);
});

test("every token and upstream key has one classification with direct, non-redundant inheritance", () => {
  assert.equal(resolved.size, 681); // 387 (D-041/D-043/D-044) + 262 approved Theme 5.0 tokens (D-048/D-049) + icon.stroke-action and color.v5.icon (D-051) + color.v5.key-legend-pressed (D-053; D-090 removed its second role) + color.v5.backdrop (D-055) + color.v5.skeleton (D-057) + color.v5.title-line (D-058) + color.v5.time-rule (D-059) + color.v5.strip (D-060) + color.v5.on-hover and color.v5.on-press (D-062) + color.v5.print-surface (D-064) + color.v5.aliwangwang (D-065) + color.v5.diff-remove-text (D-066) + color.v5.diff-word-add (D-067) + color.v5.diff-word-remove (D-068) + color.v5.terminal-text (D-069) + color.v5.typing-pill (D-070) + color.v5.latest-count (D-071) + color.v5.media-scrim (D-072) + color.v5.data-rule (D-073) + color.v5.toggle-rest (D-074) + color.v5.tool-frame (D-075) + color.v5.device-bezel (D-077) + color.v5.remote-scrim (D-078) + color.v5.explorer-selected (D-079) + color.v5.explorer-selected-border (D-080) + color.v5.optical-white (D-081) + color.v5.danger-fill, danger-fill-border and danger-fill-hover (D-083) + color.v5.document-page (D-084) + color.v5.busy-ring (D-085) + color.v5.diff-word-add-shared and color.v5.diff-word-remove-shared (D-091) + color.v5.message-own-app (D-093) + color.v5.quote-bar-app and color.v5.peer-name-app (D-094) - 5 density.comfortable tokens removed (D-087, #654).
  assertPortMapping({ ...port, mapping }, resolved.keys());
  assertCapabilities({ ...port, mapping }, capabilities);
  const keys = Object.values(mapping.mappings).flat(); assert.equal(new Set(keys).size, keys.length);
  for (const [role, native] of Object.entries(mapping.mappings)) {
    assert.ok(!role.startsWith("color.primitive."), role);
    assert.ok(["use", "use-and-report"].includes(exported[role].eligibility.action), role);
    for (const name of native) {
      const [target, key] = name.split(":"); assert.ok(registry[target].keys.includes(key) || editorKeys[target].includes(key), name);
      const inheritedRole = owner[`${target}:${parent(target, key)}`];
      if (inheritedRole) assert.notEqual(role, inheritedRole, `redundant direct mapping ${name}`);
    }
  }
  for (const target of ["android", "desktop"]) {
    assert.equal(registry[target].keys.length, target === "android" ? 819 : 586);
    const counts = { mapped: 0, inherited: 0, unset: 0 };
    for (const key of registry[target].keys) {
      const mapped = Object.hasOwn(owner, `${target}:${key}`), inherited = !mapped && Object.hasOwn(owner, `${target}:${parent(target, key)}`), unset = Object.hasOwn(coverage[target].unset, key);
      assert.equal(Number(mapped) + Number(inherited) + Number(unset), 1, `${target}:${key}`);
      counts[mapped ? "mapped" : inherited ? "inherited" : "unset"]++;
      if (unset) { assert.ok(coverage[target].unset[key].includes(key), key); assert.ok(coverage[target].unset[key].length > 40, key); }
    }
    for (const key of Object.keys(coverage[target].unset)) assert.ok(registry[target].keys.includes(key), key);
    assert.ok(counts.mapped > 0 && counts.inherited > 0 && counts.unset > 0);
  }
  for (const role of resolved.keys()) if (role.startsWith("color.primitive.")) assert.equal(capabilities.roles[role].state, "out-of-scope", role);
  for (const [state, names] of Object.entries(port.surfaces)) assert.deepEqual(names.toSorted(), Object.entries(capabilities.surfaces).filter(([, s]) => s.state === state).map(([key]) => key).toSorted());
});

test("inherited keys carry the value they inherit, so Telegram's Theme Editor cannot fill them with stock defaults", () => {
  for (const target of ["android", "desktop"]) {
    const expected = [];
    for (const key of [...registry[target].keys, ...editorKeys[target]]) {
      if (mappedKey(target, key)) { expected.push(key); continue; }
      assert.ok(registry[target].keys.includes(key), `${target}:${key}: every legacy editor key is mapped`);
      const inherited = effective(target, key);
      if (inherited) {
        expected.push(key);
        assert.deepEqual(values[target].get(key), inherited.color, `${target}:${key} is written with the value of ${inherited.key}`);
      } else assert.ok(!values[target].has(key), `${target}:${key} is unset and stays out of the file`);
    }
    assert.deepEqual([...values[target].keys()], expected, `${target}: mapped and inherited keys in upstream order, then legacy editor keys`);
  }
  assert.equal(values.android.size, 667 + 85 + 77);
  assert.equal(values.desktop.size, 452 + 89);
  // On 2026-10-05 the editor filled 119 keys the file left out: 42 inherited
  // registry keys (now written) and these 77 keys the pinned client no longer
  // reads (now mapped). None may come from Telegram's defaults again.
  assert.equal(editorKeys.android.length, 77);
  for (const key of editorKeys.android) { assert.ok(!registry.android.keys.includes(key), key); assert.ok(mappedKey("android", key), key); }
  assert.deepEqual(editorKeys.desktop, []);
  for (const [key, inherits] of [["windowBackgroundWhiteBlueIcon", "windowBackgroundWhiteValueText"], ["dialogSearchText", "windowBackgroundWhiteBlackText"], ["switchTrackBlueChecked", "switchTrackChecked"], ["chat_attachPollBackground", "chat_attachAudioBackground"]]) assert.deepEqual(android.get(key), android.get(inherits), key);
  // A read tick is green and a sent tick rose (A327), so these keys no longer share a value.
  for (const [read, sent] of [["chat_outSentCheckRead", "chat_outSentCheck"], ["chats_sentReadCheck", "chats_sentCheck"]]) assert.notDeepEqual(android.get(read), android.get(sent), read);
});

test("file and voice buttons draw their icon on a dark-red circle on both clients", () => {
  // Android: ChatMessageCell setColorKeys(loader, loaderSelected, mediaIcon,
  // mediaIconSelected); Desktop: historyFile*IconFg on msgFile*Bg.
  const pairs = [["android", "chat_inMediaIcon", "chat_inLoader"], ["android", "chat_outMediaIcon", "chat_outLoader"], ["android", "chat_inMediaIconSelected", "chat_inLoaderSelected"], ["android", "chat_outMediaIconSelected", "chat_outLoaderSelected"], ["desktop", "historyFileInIconFg", "msgFileInBg"], ["desktop", "historyFileOutIconFg", "msgFileOutBg"], ["desktop", "historyFileInIconFgSelected", "msgFileInBgSelected"], ["desktop", "historyFileOutIconFgSelected", "msgFileOutBgSelected"]];
  for (const [target, icon, circle] of pairs) {
    assert.ok(pairRatio(icon, circle, target).ratio >= 4.5, `${target}:${icon} on ${circle}`);
    assert.match(effective(target, circle).role, /^color\.v5\.(primary|select)$/, `${target}:${circle}`);
  }
  for (const side of ["in", "out"]) assert.deepEqual(android.get(`chat_${side}Loader`), desktop.get("msgFileOutBg"), `${side} circles match Desktop's file circles`);
});

test("Android list section headers are readable accent text, not a background colour", () => {
  // HeaderCell draws every settings and list section title in
  // windowBackgroundWhiteBlueHeader (pinned Cells/HeaderCell.java); despite its
  // name it is a text colour. The owner saw "Help" vanish when it held a surface.
  // Desktop's settings section titles use windowActiveTextFg; both match.
  assert.equal(roleOf("android", "windowBackgroundWhiteBlueHeader"), "color.v5.accent");
  assert.equal(roleOf("desktop", "windowActiveTextFg"), "color.v5.accent");
  for (const bg of ["windowBackgroundWhite", "windowBackgroundGray"]) assert.ok(pairRatio("windowBackgroundWhiteBlueHeader", bg, "android").ratio >= 4.5, bg);
});

test("Desktop text buttons stay readable on the backgrounds their pinned styles give them", () => {
  // Pairs from tdesktop d8594c01 styles: historyComposeButton and historyUnblock
  // (chat_helpers.style; join, mute, unmute, unblock) and groupCallAddMember
  // (calls.style). The owner's Windows check showed UNMUTE in accent red on a
  // dark-red fill; upstream gives that button the compose-area background.
  const pairs = [
    ["windowActiveTextFg", "historyComposeButtonBg"], ["windowActiveTextFg", "historyComposeButtonBgOver"],
    ["attentionButtonFg", "historyComposeButtonBg"], ["attentionButtonFgOver", "historyComposeButtonBgOver"],
    ["groupCallMemberNotJoinedStatus", "groupCallMembersBg"], ["groupCallMemberNotJoinedStatus", "groupCallMembersBgOver"],
  ];
  for (const [fg, bg] of pairs) assert.ok(pairRatio(fg, bg).ratio >= 4.5, `${fg} on ${bg}`);
  assert.deepEqual(desktop.get("historyComposeButtonBg"), desktop.get("historyComposeAreaBg"));
  assert.deepEqual(desktop.get("historyComposeButtonBgOver"), desktop.get("windowBgOver"));
  // lib_ui backgrounds keep surface roles: the emoji category strip and the
  // media viewer's transparency checkerboard showed rose to the owner.
  for (const key of ["emojiPanCategories", "mediaviewTransparentBg", "mediaviewTransparentFg"]) assert.match(roleOf("desktop", key), /^color\.v5\.(canvas|raised|strip)$/, key);
  // The main menu's rows draw on windowBg; lib_ui aliases mainMenuBg to it. A
  // separate panel colour left the owner a black row band on a red-brown menu.
  assert.deepEqual(desktop.get("mainMenuBg"), desktop.get("windowBg"));
});

test("unknown, duplicate, nonColor, animated and ineligible keys fail before emission", () => {
  const add = (role, key) => { const clone = structuredClone(mapping); (clone.mappings[role] ??= []).push(key); return clone; };
  for (const key of ["android:not_a_key", "desktop:notAKey", "ios:windowBg", "android:chat_wallpaper:extra"]) assert.throws(() => telegramArtifacts({ ...args, mapping: add("color.v5.text", key) }), /Unknown Telegram/);
  assert.throws(() => telegramArtifacts({ ...args, mapping: add("color.v5.text", "android:chat_wallpaper") }), /Duplicate Telegram/);
  for (const key of [...registry.android.nonColor, ...registry.android.animated]) assert.throws(() => telegramArtifacts({ ...args, mapping: add("color.v5.text", `android:${key}`) }), /nonColor\/animated/);
  const blocked = add("color.primitive.ink.0", "desktop:windowBg");
  assert.throws(() => telegramArtifacts({ ...args, mapping: blocked }), /eligible semantic role/);
  const noRole = structuredClone(mapping); delete noRole.mappings["color.v5.text"];
  assert.throws(() => telegramArtifacts({ ...args, mapping: noRole }), /each role exactly once/);
  const badExport = structuredClone(exported); badExport["color.v5.text"].eligibility.action = "blocked";
  assert.throws(() => telegramArtifacts({ ...args, exported: badExport }), /eligible semantic role/);
  const wrongType = new Map(resolved); wrongType.set("color.v5.text", resolved.get("space.4"));
  assert.throws(() => telegramArtifacts({ ...args, resolved: wrongType }), /requires color/);
});

test("unsupported colour syntax, spaces, components and alpha values are rejected", () => {
  for (const bad of ["#fff", "#123456ff", "red", "rgba(1, 2, 3, .5)", "rgb(256 0 0 / 12%)", "rgb(0 0 0 / 101%)", "rgb(0 0 0 / -1%)", "hsl(0 0% 0%)", null]) assert.throws(() => telegramColor(bad), /malformed or unsupported colour/);
  for (const bad of [{ ...resolved.get("color.v5.text").resolved, hex: "invalid" }, { ...resolved.get("color.v5.text").resolved, alpha: -1 }, { ...resolved.get("color.v5.text").resolved, alpha: 2 }, { ...resolved.get("color.v5.text").resolved, components: [1, 0, 2] }, { ...resolved.get("color.v5.text").resolved, colorSpace: "display-p3" }]) {
    const changed = new Map(resolved); changed.set("color.v5.text", { ...resolved.get("color.v5.text"), resolved: bad });
    assert.throws(() => telegramArtifacts({ ...args, resolved: changed }), /malformed or unsupported colour/);
  }
});

test("ARGB and Desktop RGBA preserve canonical values and alpha without derivation", () => {
  for (const [role, names] of Object.entries(mapping.mappings)) for (const native of names) {
    const [target, key] = native.split(":"), token = resolved.get(role).resolved;
    const expected = [...token.components.map(c => Math.round(c * 255)), Math.round((token.alpha ?? 1) * (telegramAlpha(target, role, key) ?? 100) / 100 * 255)];
    assert.deepEqual(values[target].get(key), expected, native);
  }
  assert.equal(android.get("chat_wallpaper")[3], 255);
  assert.match(artifacts[0].text, /chat_wallpaper=-16777216\n/);
  assert.deepEqual(desktop.get("msgSelectOverlay"), [145, 20, 16, 31]);
  // A310: overlays keep 12% and the Android text-selection tint 50% of primary-hover.
  assert.deepEqual(android.get("chat_textSelectBackground"), [145, 20, 16, 128]);
  for (const target of ["android", "desktop"]) {
    assert.deepEqual(Object.keys(coverage[target].alpha), ["color.v5.primary-hover"]);
    assert.deepEqual(Object.entries(coverage[target].alpha["color.v5.primary-hover"]).filter(([percent]) => percent !== "12"), target === "android" ? [["50", ["chat_textSelectBackground"]]] : []);
  }
  assert.ok(palette.includes("msgSelectOverlay: #9114101f;"));
  assert.ok(palette.includes("layerBg: #000000a6;"));
  for (const target of ["android", "desktop"]) {
    for (const key of [...registry[target].translucentDefault, ...coverage[target].translucent]) {
      if (coverage[target].unset[key] || coverage[target].opaqueAllowed?.[key]) continue;
      // Mapped overlays stay translucent. A key that inherits through an
      // upstream fallback takes that key's value at runtime, which is only
      // acceptable for text and icon glyphs (upstream's own fallback design).
      if (mappedKey(target, key) || !/Text|Icon/.test(key)) assert.ok(rgba(target, key)[3] < 255, `${target}:${key}`);
    }
    // The only opaque exceptions are reviewed text keys, set from text roles,
    // Desktop's four scrollbar thumbs, set from the 5.0 thumb roles (A310), and
    // its spelling underline, danger at full strength (A327).
    const marks = { spellUnderline: "color.v5.danger", scrollBarBg: "color.v5.thumb-indicator", historyScrollBarBg: "color.v5.thumb-indicator", scrollBarBgOver: "color.v5.thumb-expanded", historyScrollBarBgOver: "color.v5.thumb-expanded" };
    for (const [key, reason] of Object.entries(coverage[target].opaqueAllowed ?? {})) {
      if (target === "desktop" && Object.hasOwn(marks, key)) assert.equal(roleOf(target, key), marks[key], `${target}:${key}`);
      else {
        assert.match(key, /Text|comment/, `${target}:${key} is a text key`);
        assert.match(roleOf(target, key), /^color\.v5\.(text|muted)$/, `${target}:${key}`);
      }
      assert.ok(reason.length > 20);
    }
  }
  const opaque = structuredClone(mapping), key = "desktop:msgSelectOverlay";
  opaque.mappings["color.v5.primary-hover"] = opaque.mappings["color.v5.primary-hover"].filter(native => native !== key);
  opaque.mappings["color.v5.text"].push(key);
  assert.throws(() => telegramArtifacts({ ...args, mapping: opaque }), /translucent overlay cannot be opaque/);
  // Some pinned paths paint the text-selection fill over their content
  // (rich editor, rich translation preview), so it may never be opaque (r10-1).
  const wrongFill = structuredClone(mapping), selectKey = "android:chat_textSelectBackground";
  wrongFill.mappings["color.v5.primary-hover"] = wrongFill.mappings["color.v5.primary-hover"].filter(native => native !== selectKey);
  wrongFill.mappings["color.v5.select"].push(selectKey);
  assert.throws(() => telegramArtifacts({ ...args, mapping: wrongFill }), /translucent overlay cannot be opaque: android:chat_textSelectBackground/);
  assert.ok(artifacts[0].text.endsWith("\n") && palette.endsWith("\n"));
  assert.doesNotMatch(artifacts[0].text + palette, /\r|\b[0-9a-f]{40}\b|\d{4}-\d{2}-\d{2}/);
  for (const line of artifacts[0].text.split("\n").filter(line => line.startsWith("#"))) assert.doesNotMatch(line, /=|^WPS|^WLS/);
});

test("Desktop zip has ordered STORED entries, fixed metadata and a minimal valid RGB PNG", () => {
  assert.deepEqual(Object.keys(archive), Object.values(DESKTOP_ENTRIES));
  const zip = Buffer.from(artifacts[1].bytes), local = [], central = [];
  let at = 0;
  while (zip.readUInt32LE(at) === 0x04034b50) {
    assert.equal(zip.readUInt16LE(at + 8), 0, "STORED method");
    assert.equal(zip.readUInt16LE(at + 10), 0); assert.equal(zip.readUInt16LE(at + 12), 33);
    const size = zip.readUInt32LE(at + 18), nameSize = zip.readUInt16LE(at + 26), extra = zip.readUInt16LE(at + 28);
    local.push(zip.toString("utf8", at + 30, at + 30 + nameSize)); at += 30 + nameSize + extra + size;
  }
  while (zip.readUInt32LE(at) === 0x02014b50) {
    assert.equal(zip[at + 5], 3, "Unix OS"); assert.equal(zip.readUInt16LE(at + 10), 0);
    assert.equal(zip.readUInt32LE(at + 38), 0o644 << 16);
    const nameSize = zip.readUInt16LE(at + 28), extra = zip.readUInt16LE(at + 30), comment = zip.readUInt16LE(at + 32);
    central.push(zip.toString("utf8", at + 46, at + 46 + nameSize)); at += 46 + nameSize + extra + comment;
  }
  assert.deepEqual(local, Object.values(DESKTOP_ENTRIES)); assert.deepEqual(central, local);
  const png = Buffer.from(archive[DESKTOP_ENTRIES.background]);
  assert.deepEqual(png.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const chunks = []; at = 8;
  while (at < png.length) {
    const size = png.readUInt32BE(at), type = png.toString("ascii", at + 4, at + 8), data = png.subarray(at + 8, at + 8 + size);
    assert.equal(png.readUInt32BE(at + 8 + size), crc32(png.subarray(at + 4, at + 8 + size)), type);
    chunks.push({ type, data }); at += 12 + size;
  }
  assert.equal(at, png.length); assert.deepEqual(chunks.map(c => c.type), ["IHDR", "IDAT", "IEND"]);
  const ihdr = chunks[0].data;
  assert.equal(ihdr.length, 13); assert.equal(ihdr.readUInt32BE(0), 1); assert.equal(ihdr.readUInt32BE(4), 2);
  assert.deepEqual([...ihdr.subarray(8)], [8, 2, 0, 0, 0]);
  assert.equal(chunks[1].data[2] & 6, 0, "stored zlib block"); assert.equal(chunks[2].data.length, 0);
  assert.deepEqual([...inflateSync(chunks[1].data)], [0, ...android.get("chat_wallpaper").slice(0, 3), 0, ...android.get("chat_wallpaper_gradient_to").slice(0, 3)]);
});

test("wallpaper, solid bubbles, rose messages, chrome emphasis and avatars keep the requested hierarchy", async () => {
  assert.equal(roleOf("android", "chat_wallpaper"), "color.v5.canvas");
  assert.equal(roleOf("android", "chat_wallpaper_gradient_to"), "color.v5.canvas");
  const wallpaper = [android.get("chat_wallpaper"), android.get("chat_wallpaper_gradient_to")];
  for (const [target, incoming, outgoing, inSelected, outSelected] of [["android", "chat_inBubble", "chat_outBubble", "chat_inBubbleSelected", "chat_outBubbleSelected"], ["desktop", "msgInBg", "msgOutBg", "msgInBgSelected", "msgOutBgSelected"]]) {
    assert.equal(roleOf(target, incoming), "color.v5.raised"); assert.equal(roleOf(target, outgoing), "color.v5.message-own-app");
    // D-035: the owner found own and other people's messages too alike at
    // ΔE 7.4, and still too alike at 12.6; own bubbles stay ΔE ≥ 20 apart (CIE76).
    assert.ok(deltaE(values[target].get(incoming), values[target].get(outgoing)) >= 20, `${target} bubbles are visibly apart`);
    // Bubbles must stand out from each other, from their selected state and
    // from both wallpaper colours, or they vanish into the chat background.
    const fills = [incoming, outgoing, inSelected, outSelected].map(key => JSON.stringify(rgba(target, key)));
    assert.equal(new Set(fills.slice(0, 3)).size, 3, `${target}: incoming, outgoing and selected fills differ`);
    assert.notEqual(fills[1], fills[3], `${target}: outgoing differs from its selected state`);
    for (const key of [incoming, outgoing]) for (const end of wallpaper) assert.notDeepEqual(rgba(target, key), end, `${target}:${key} differs from the wallpaper`);
    // Lightness ladder: wallpaper < incoming < outgoing, so both bubbles read
    // as raised shapes over the whole wallpaper gradient.
    assert.ok(Math.max(...wallpaper.map(luminance)) < luminance(rgba(target, incoming)), `${target}: incoming is lighter than the wallpaper`);
    assert.ok(luminance(rgba(target, incoming)) < luminance(rgba(target, outgoing)), `${target}: outgoing is lighter than incoming`);
  }
  for (const [target, keys] of [["android", ["chat_messageTextIn", "chat_messageTextOut", "chat_messagePanelText", "chat_inReplyMessageText", "chat_outReplyMessageText"]], ["desktop", ["historyTextInFg", "historyTextOutFg", "historyComposeAreaFg", "msgInMonoFg", "msgOutMonoFg"]]]) for (const key of keys) assert.equal(roleOf(target, key), "color.v5.text", key);
  for (const key of registry.android.keys.filter(key => key.startsWith("chat_outBubbleGradient"))) { assert.ok(coverage.android.unset[key]); assert.ok(!android.has(key)); }
  for (const key of [...registry.android.nonColor, ...registry.android.animated]) assert.ok(!android.has(key), key);
  for (const key of registry.android.keys.filter(key => /^avatar_background/.test(key))) assert.match(roleOf("android", key), /^color\.v5\.primary(-hover)?$/);
  for (const key of ["windowBoldFg", "windowBoldFgOver", "dialogsNameFg", "boxTitleFg"]) assert.equal(roleOf("desktop", key), "color.v5.bright", key);
  assert.equal(roleOf("android", "actionBarDefaultTitle"), "color.v5.bright");
  for (const key of registry.android.keys.filter(key => /^windowBackgroundWhiteGray(?:Text\d*|Icon)$/.test(key))) assert.equal(roleOf("android", key), "color.v5.muted", key);
  for (const key of registry.android.keys.filter(key => /^windowBackgroundWhiteBlue(?:Text\d*|Icon|Button)$/.test(key))) assert.equal(roleOf("android", key), "color.v5.accent", key);
  assert.equal(roleOf("android", "voipgroup_lastSeenTextUnscrolled"), "color.v5.subtle");
  assert.equal(roleOf("android", "voipgroup_mutedIconUnscrolled"), "color.v5.muted");
  // D-043: incoming and outgoing quote/reply bars use color.v5.quote-bar-app (#6e4448, D-094, A327),
  // so Telegram's 12% derived quote fill stays dark; sticker and media reply bars keep their roles.
  for (const [target, key] of [["android", "chat_inReplyLine"], ["android", "chat_outReplyLine"], ["desktop", "msgInReplyBarColor"], ["desktop", "msgOutReplyBarColor"]]) {
    assert.equal(roleOf(target, key), "color.v5.quote-bar-app", `${target}:${key}`);
    assert.equal(rgbHex(rgba(target, key)), "#6e4448", `${target}:${key}`);
  }
  assert.match(artifacts[0].text, /^chat_inReplyLine=-9550776$/m);
  assert.match(artifacts[0].text, /^chat_outReplyLine=-9550776$/m);
  assert.match(palette, /^msgInReplyBarColor: #6e4448;$/m);
  assert.match(palette, /^msgOutReplyBarColor: #6e4448;$/m);
  // The recorded limit of the decorative bars (spec/accessibility.md), pinned so it cannot drift.
  assert.equal(pairRatio("msgInReplyBarColor", "msgInBg").display, "2.52");
  assert.equal(pairRatio("msgOutReplyBarColor", "msgOutBg").display, "2.06");
  assert.equal(roleOf("android", "chat_stickerReplyLine"), "color.v5.active");
  assert.equal(roleOf("desktop", "msgImgReplyBarColor"), "color.v5.accent");
  // D-044: Telegram Desktop sender names drive the received-message quote bar and 12% quote fill;
  // map historyPeer1NameFg..historyPeer8NameFg to color.v5.peer-name-app (#a3676b, D-094, A327)
  // while leaving Selected, UserpicBg and Android avatar_nameInMessage* unchanged.
  for (let n = 1; n <= 8; n++) {
    const nameKey = `historyPeer${n}NameFg`, selectedKey = `historyPeer${n}NameFgSelected`, userpicKey = `historyPeer${n}UserpicBg`;
    assert.equal(roleOf("desktop", nameKey), "color.v5.peer-name-app", nameKey);
    assert.equal(rgbHex(rgba("desktop", nameKey)), "#a3676b", nameKey);
    assert.match(palette, new RegExp(`^${nameKey}: #a3676b;$`, "m"));
    assert.equal(roleOf("desktop", selectedKey), "color.v5.heading", selectedKey);
    assert.notEqual(roleOf("desktop", userpicKey), "color.v5.peer-name-app", userpicKey);
  }
  for (const key of registry.android.keys.filter(key => key.startsWith("avatar_nameInMessage"))) {
    assert.equal(roleOf("android", key), "color.v5.bright", `android:${key}`);
  }
  // Sender names pass the 4.5:1 ordinary-text floor on the incoming bubble. The limit j3w1
  // accepted in D-044 stays for the own bubble (3.75) and for ink.30, the 4.x bubble (4.33).
  const peerOnIn = pairRatio("historyPeer1NameFg", "msgInBg");
  const peerOnOut = pairRatio("historyPeer1NameFg", "msgOutBg");
  assert.equal(peerOnIn.pass, true, "sender names on msgInBg reach 4.5:1");
  assert.equal(peerOnIn.display, "4.60");
  assert.equal(peerOnOut.pass, false, "sender names on msgOutBg stay below 4.5:1");
  assert.equal(peerOnOut.display, "3.75");
  const peerOnInk30 = evaluatePair({ fg: hexToColor("#a3676b"), bg: hexToColor("#160b0b"), min: 4.5 });
  assert.equal(peerOnInk30.pass, false, "sender names on ink.30 stay below 4.5:1");
  assert.equal(peerOnInk30.display, "4.33");
  const contrastReport = await readJson("exports/contrast.json");
  assert.equal(contrastReport.pairs.filter(p => (p.fg === "color.text.peer-name" || p.bg === "color.text.peer-name") && p.pass).length, 0, "contrast report must never show text.peer-name as a pass");
});

test("on-fill foregrounds retain contrast, rose reading is explicit and semantic hues stay scoped", () => {
  const whiteRoles = ["color.v5.heading", "color.v5.bright"];
  // 5.0 has one near-white role, so its keys outside a selected or active state are listed exactly.
  assert.deepEqual(mapping.mappings["color.v5.heading"].filter(native => !/Selected|Active/.test(native)).sort(), ["android:chat_inVoiceSeekbarFill", "android:chat_outVoiceSeekbarFill", "android:chat_sentErrorIcon", "android:chats_sentErrorIcon", "android:chats_unreadCounterText", "android:checkboxCheck", "android:featuredStickers_buttonText", "desktop:activeButtonFgOver", "desktop:activeButtonSecondaryFg", "desktop:attentionButtonFgOver", "desktop:callIconFg", "desktop:historyFileThumbIconFg", "desktop:searchedTextCurrentMatchFg", "desktop:searchedTextMatchFg"], "near-white outside selection is limited to reviewed controls");
  assert.equal(effective("desktop", "historyFileThumbRadialFg").role, "color.v5.heading", "the thumbnail radial control inherits the same contrast-critical highlight");
  // D-041 keeps ordinary interface reading rose; near-white is reserved
  // for the reviewed on-fill ledger.
  // Two 5.0 code colours are lighter than the 0.6 near-white limit. Only these three code keys may use them.
  const codeRoles = { "color.v5.syntax-string": ["android:code_string"], "color.v5.syntax-number": ["android:code_constant", "android:code_number"] };
  for (const [role, keys] of Object.entries(codeRoles)) assert.deepEqual([...mapping.mappings[role]].sort(), keys, `${role} colours only code`);
  const readingRoles = ["color.v5.text", "color.v5.bright", "color.v5.syntax-operator", ...Object.keys(codeRoles)];
  const neutralRoles = new Set([
    "color.v5.raised", "color.v5.strip", "color.v5.line", "color.v5.control", "color.v5.hover",
    "color.v5.thumb-indicator", "color.v5.thumb-expanded",
  ]);
  const roseText = { "color.v5.text": "#e99499", "color.v5.bright": "#ffa2a7", "color.v5.muted": "#d4868b", "color.v5.subtle": "#bd787d", "color.v5.hint": "#b06f73" };
  for (const [role, expected] of Object.entries(roseText)) assert.equal(resolved.get(role).resolved.hex, expected, `${role} remains rose`);
  // Fills a near-white glyph may sit on, plus the dark media scrim behind
  // loader icons over photos.
  const fills = new Set(["color.v5.primary", "color.v5.primary-hover", "color.v5.select", "color.v5.selection", "color.v5.selection-inactive", "color.v5.search-hit", "color.v5.hover", "color.v5.red-solid", "color.v5.control", "color.v5.backdrop"]);
  for (const target of ["android", "desktop"]) {
    // Every non-reading near-white key is in the reviewed on-fill table.
    // Reading colours cannot remove or skip any on-fill pair checks.
    const near = registry[target].keys.filter(key => { const e = effective(target, key); return e && !readingRoles.includes(e.role) && luminance(e.color) > 0.6; }).sort();
    assert.deepEqual(near, Object.keys(coverage[target].onFill).filter(key => luminance(effective(target, key).color) > 0.6).sort(), `${target} near-white keys`);
    for (const [key, backgrounds] of Object.entries(coverage[target].onFill)) {
      assert.ok(backgrounds.length, `${target}:${key} names its backgrounds`);
      assert.ok(whiteRoles.includes(effective(target, key).role), `${target}:${key}: ${effective(target, key).role}`);
      for (const bg of backgrounds) {
        assert.ok(registry[target].keys.includes(bg), `${target}:${bg} is a registry key`);
        const fill = effective(target, bg), fg = effective(target, key).color;
        assert.ok(fill && fills.has(fill.role), `${target}:${key} sits on ${bg} (${fill?.role ?? "host default"}), not a fill`);
        if (fill.role === "color.v5.control") assert.ok([["android:chats_unreadCounterText", "chats_unreadCounter"], ["android:chats_unreadCounterText", "chats_unreadCounterMuted"], ["android:checkboxCheck", "radioBackground"]].some(([name, on]) => name === `${target}:${key}` && on === bg), `${target}:${key} on ${bg}: only the unread count and the radio check sit on control (A327, A332)`);
        if (fill.role === "color.v5.backdrop") assert.ok((target === "desktop" && ["historyFileThumbIconFg", "historyFileThumbRadialFg", "historyFileThumbIconFgSelected", "historyFileThumbRadialFgSelected"].includes(key)) || (target === "android" && key === "chat_mediaLoaderPhotoIconSelected"), `${target}:${key} is an admitted contrast-critical control on a media scrim`);
        for (const result of contrastResults(fg, fill.color)) assert.ok(result.pass, `${target}:${key} on ${bg}${result.surface ? ` over ${result.surface}` : ""}: ${result.ratio}`);
      }
    }
  }
  // A327: green means only "read" or "online", so exactly these keys take it.
  assert.deepEqual([...mapping.mappings["color.v5.green"]].sort(), ["android:chat_outSentCheckRead", "android:chat_outSentCheckReadSelected", "android:chats_onlineCircle", "android:chats_sentReadCheck", "desktop:dialogsOnlineBadgeFg"], "color.v5.green marks only read ticks and online dots");
  for (const [native, role] of Object.entries(owner)) {
    const [target, key] = native.split(":"), color = rgba(target, key), hex = rgbHex(color);
    if (luminance(color) > 0.6) {
      assert.ok([...whiteRoles, ...readingRoles].includes(role), `${native}: ${role}`);
      continue; // Explicitly allowed near-white roles have no interface hue assignment.
    }
    if (neutralRoles.has(role)) {
      assert.equal(hex, resolved.get(role).resolved.hex, `${native}: neutral value follows its canonical role`);
      continue;
    }
    if (/^color\.v5\.(status-ok|green|green-tint|syntax-[a-z]+|search-hit)$/.test(role)) continue;
    const [r, g, b] = color.slice(0, 3).map(n => n / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
    if (delta === 0) continue;
    const hue = ((max === r ? (g - b) / delta : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4) * 60 + 360) % 360;
    assert.ok(hue <= 15 || hue >= 330, `${native}: ${hex}, hue ${hue}`);
  }
});

test("compositing matters: a translucent scrim is never measured as its raw colour", () => {
  // Counterexample from review delta 2: near-white over a 55% black scrim on
  // white media passes uncomposited but fails once composited.
  const fg = hexToColor("#f4eeee"), scrim = hexToColor("#000000", 0.55);
  assert.equal(evaluatePair({ fg, bg: scrim, min: 4.5 }).pass, true);
  assert.equal(evaluatePair({ fg, bg: scrim, surface: hexToColor("#ffffff"), min: 4.5 }).pass, false);
  // The helper the near-white check uses must reject it (review delta 3, D3).
  const results = contrastResults([244, 238, 238, 255], [0, 0, 0, Math.round(0.55 * 255)]);
  assert.deepEqual(results.map(r => r.surface), ["#ffffff", "#000000"]);
  assert.equal(results.every(r => r.pass), false);
});

test("Desktop chat-list badges keep 4.5:1 in every family and row state", () => {
  // tdesktop d8594c01 ui/unread_badge_paint.cpp: the count or icon uses one
  // foreground per row state, while each badge family picks one of six
  // backgrounds by (muted, row state). Draft text and poll icons reuse two of
  // those backgrounds on the plain rows (dialogs_layout.cpp/.style).
  const foreground = ["dialogsUnreadFg", "dialogsUnreadFgOver", "dialogsUnreadFgActive"];
  const families = {
    unread: ["dialogsUnreadBg", "dialogsUnreadBgOver", "dialogsUnreadBgActive", "dialogsUnreadBgMuted", "dialogsUnreadBgMutedOver", "dialogsUnreadBgMutedActive"],
    reaction: ["dialogsDraftFg", "dialogsDraftFgOver", "dialogsDraftFgActive", "dialogsUnreadBgMuted", "dialogsUnreadBgMutedOver", "dialogsUnreadBgMutedActive"],
    poll: ["dialogsPollIconFg", "dialogsPollIconFg", "dialogsPollIconFg", "dialogsUnreadBgMuted", "dialogsUnreadBgMutedOver", "dialogsUnreadBgMutedActive"],
  };
  for (const [family, backgrounds] of Object.entries(families)) backgrounds.forEach((bg, index) => {
    const fg = foreground[index % 3], result = pairRatio(fg, bg);
    assert.ok(result.pass, `${family} badge: ${fg} on ${bg}: ${result.ratio}`);
  });
  // The mention badge in the narrow list draws on the unread pill (above).
  const rows = ["dialogsBg", "dialogsBgOver", "dialogsBgActive"];
  ["dialogsDraftFg", "dialogsDraftFgOver", "dialogsDraftFgActive"].forEach((fg, index) => assert.ok(pairRatio(fg, rows[index]).pass, `${fg} on ${rows[index]}`));
  // Every pill, and the count-less unread dot, stands out from its row at 3:1.
  for (const backgrounds of Object.values(families)) backgrounds.forEach((pill, index) => {
    const result = pairRatio(pill, rows[index % 3]);
    assert.ok(result.ratio >= 3, `${pill} pill on ${rows[index % 3]}: ${result.ratio}`);
  });
  // Wide icons drawn straight on the rows (dialogs.style, dialogs_layout.style):
  // unmuted mention/reaction/poll icons on normal and hover rows, the active
  // glyph (dialogsNameFgActive) on the active row, and the muted glyph set
  // (the muted pill colours, also used by the mute/pin/lock icons) on all rows.
  for (const icon of ["dialogsMentionIconFg", "dialogsReactionIconFg", "dialogsPollIconFg"]) for (const row of rows.slice(0, 2)) assert.ok(pairRatio(icon, row).ratio >= 3, `${icon} on ${row}`);
  assert.ok(pairRatio("dialogsNameFgActive", "dialogsBgActive").ratio >= 3, "active wide glyph");
  ["dialogsUnreadBgMuted", "dialogsUnreadBgMutedOver", "dialogsUnreadBgMutedActive"].forEach((icon, index) => assert.ok(pairRatio(icon, rows[index]).ratio >= 3, `${icon} glyph on ${rows[index]}`));
});

test("Android text selection is visible and keeps the text readable", () => {
  // Owner report, 2026-10-06: selected text in the composer barely showed
  // (the 12% marquee, ΔE 5.2 from the composer). D-036 gives Android text
  // selection a translucent tint: some pinned paths paint the fill over their
  // content, so it must stay translucent, and Android keeps the text colour
  // inside a selection, so the text must read on the composited fill. The fill
  // must stand apart from every surface it is drawn on, at the same ΔE 20 floor
  // as outgoing vs incoming bubbles. The rows are the three main surfaces:
  // the composer, incoming bubbles and outgoing bubbles.
  const over = (src, dst) => [0, 1, 2].map(i => Math.round((src[i] * src[3] + dst[i] * (255 - src[3])) / 255));
  for (const [fill, surface, text] of [
    ["chat_inTextSelectionHighlight", "chat_messagePanelBackground", "chat_messagePanelText"],
    ["chat_inTextSelectionHighlight", "chat_inBubble", "chat_messageTextIn"],
    ["chat_outTextSelectionHighlight", "chat_outBubble", "chat_messageTextOut"],
  ]) {
    const [f, b, t] = [fill, surface, text].map(key => rgba("android", key));
    assert.equal(effective("android", fill).role, "color.v5.primary-hover", fill);
    assert.ok(f[3] < 255, `${fill} stays translucent`);
    assert.equal(b[3], 255, `${surface} is opaque`);
    const shown = over(f, b);
    const readable = evaluatePair({ fg: hexToColor(rgbHex(t)), bg: hexToColor(rgbHex(shown)), min: 4.5 });
    assert.ok(readable.pass, `${text} on ${fill} over ${surface}: ${readable.ratio}`);
    assert.ok(deltaE(shown, b) >= 20, `${fill} over ${surface}: ΔE ${deltaE(shown, b).toFixed(1)}`);
  }
});

test("main native text/background pairs pass 4.5:1 without rounding", () => {
  const pairs = {
    android: [["chat_messageTextIn", "chat_inBubble"], ["chat_messageTextOut", "chat_outBubble"], ["chat_inTimeText", "chat_inBubble"], ["chat_outTimeText", "chat_outBubble"], ["chat_inReplyMessageText", "chat_inBubble"], ["chat_outReplyMessageText", "chat_outBubble"], ["chat_messageLinkIn", "chat_inBubble"], ["chat_messageLinkOut", "chat_outBubble"], ["chats_name", "windowBackgroundWhite"], ["chats_message", "windowBackgroundWhite"], ["chat_messagePanelText", "chat_messagePanelBackground"], ["dialogTextBlack", "dialogBackground"], ["windowBackgroundWhiteBlackText", "windowBackgroundWhite"]],
    desktop: [["historyTextInFg", "msgInBg"], ["historyTextOutFg", "msgOutBg"], ["msgInDateFg", "msgInBg"], ["msgOutDateFg", "msgOutBg"], ["historyLinkInFg", "msgInBg"], ["historyLinkOutFg", "msgOutBg"], ["dialogsNameFg", "dialogsBg"], ["dialogsTextFg", "dialogsBg"], ["historyComposeAreaFg", "historyComposeAreaBg"], ["boxTextFg", "boxBg"], ["windowFg", "windowBg"], ["historyTextInFgSelected", "msgInBgSelected"], ["historyTextOutFgSelected", "msgOutBgSelected"]],
  };
  // D-035 moved bubble durations to the muted role: audio time (ChatMessageCell
  // chat_audioTimePaint) and link-preview video duration (chat_durationPaint)
  // are drawn on both bubbles. They keep color.v5.muted (r7-1).
  pairs.android.push(["chat_inAudioDurationText", "chat_inBubble"], ["chat_outAudioDurationText", "chat_outBubble"], ["chat_previewDurationText", "chat_inBubble"], ["chat_previewDurationText", "chat_outBubble"]);
  // Desktop document links beside the file thumbnail are drawn on the bubble
  // (history_view_document.cpp, the msgFileThumbLink*Fg style fields; r8-1).
  pairs.desktop.push(["msgFileThumbLinkInFg", "msgInBg"], ["msgFileThumbLinkOutFg", "msgOutBg"], ["msgFileThumbLinkInFgSelected", "msgInBgSelected"], ["msgFileThumbLinkOutFgSelected", "msgOutBgSelected"]);
  for (const [target, entries] of Object.entries(pairs)) for (const [fgKey, bgKey] of entries) {
    const fg = rgba(target, fgKey), bg = rgba(target, bgKey);
    const result = evaluatePair({ fg: hexToColor(rgbHex(fg), fg[3] / 255), bg: hexToColor(rgbHex(bg), bg[3] / 255), min: 4.5 });
    assert.ok(result.pass, `${target}:${fgKey} on ${bgKey}: ${result.ratio}`);
  }
  // A319: code comments on the outgoing code block, a translucent fill over the bubble.
  const [comment, block, bubble] = ["code_comment", "chat_outCodeBackground", "chat_outBubble"].map(key => rgba("android", key));
  const commentPair = evaluatePair({ fg: hexToColor(rgbHex(comment), comment[3] / 255), bg: hexToColor(rgbHex(block), block[3] / 255), surface: hexToColor(rgbHex(bubble)), min: 4.5 });
  assert.ok(commentPair.pass, `android:code_comment on the outgoing code block: ${commentPair.ratio}`);
  // D-035's rule as a role check: no outgoing-bubble key, and none of the keys
  // D-035 moved, may resolve to color.v5.subtle. Outgoing keys are the chat_out*
  // prefix or "Out" as a camel-case word (msgFileThumbLinkOutFg,
  // chat_messageLinkOut), but not Outer or Desktop's slide-fade animation.
  const isOutgoing = key => /^chat_out/.test(key) || (/Out(?=[A-Z]|$)/.test(key) && !/^slideFadeOut/.test(key));
  const moved = ["chat_inSentClock", "chat_outSentClock", "chat_inTimeText", "chat_outTimeText", "chat_inAudioDurationText", "chat_outAudioDurationText", "chat_previewDurationText", "chat_secretTimeText"];
  for (const target of ["android", "desktop"]) for (const key of registry[target].keys) {
    if (isOutgoing(key) || (target === "android" && moved.includes(key))) assert.notEqual(effective(target, key)?.role, "color.v5.subtle", `${target}:${key} must not use color.v5.subtle (D-035)`);
  }
  for (const key of registry.android.keys.filter(key => /^windowBackgroundWhite(?:GrayText\d*|BlueText\d*|GreenText\d*|ValueText)$/.test(key))) {
    const fg = rgba("android", key), bg = rgba("android", "windowBackgroundGray");
    const result = evaluatePair({ fg: hexToColor(rgbHex(fg)), bg: hexToColor(rgbHex(bg)), min: 4.5 });
    assert.ok(result.pass, `${key} on settings panel: ${result.ratio}`);
  }
});

test("A327 marks take their ruled roles and stay visible where the clients draw them", () => {
  // Role, minimum contrast, then [key, background]. 4.5:1 for text, 3:1 for marks.
  const ruled = {
    android: [
      ["color.v5.rose", 3, [["chats_sentCheck", "windowBackgroundWhite"], ["chat_outSentCheck", "chat_outBubble"], ["chat_outSentCheckSelected", "chat_outBubbleSelected"]]],
      ["color.v5.green", 3, [["chats_sentReadCheck", "windowBackgroundWhite"], ["chat_outSentCheckRead", "chat_outBubble"], ["chat_outSentCheckReadSelected", "chat_outBubbleSelected"], ["chats_onlineCircle", "windowBackgroundWhite"]]],
      ["color.v5.heading", 4.5, [["chats_unreadCounterText", "chats_unreadCounter"], ["chats_unreadCounterText", "chats_unreadCounterMuted"]]],
      ["color.v5.control", 3, [["chats_unreadCounter", "windowBackgroundWhite"], ["chats_unreadCounterMuted", "windowBackgroundWhite"]]],
      ["color.v5.muted", 4.5, [["actionBarTabUnactiveText", "actionBarDefault"], ["chat_attachUnactiveTab", "dialogBackground"]]],
      // Progress and audio seek: the filled part on its track.
      ["color.v5.accent", 3, [["dialogLineProgress", "dialogLineProgressBackground"], ["contextProgressOuter1", "contextProgressInner1"], ["contextProgressOuter2", "contextProgressInner2"], ["contextProgressOuter3", "contextProgressInner3"], ["contextProgressOuter4", "contextProgressInner4"], ["login_progressOuter", "login_progressInner"], ["player_progress", "player_progressBackground"], ["chat_inAudioSeekbarFill", "chat_inAudioSeekbar"], ["chat_outAudioSeekbarFill", "chat_outAudioSeekbar"], ["chat_inAudioSeekbarFill", "chat_inAudioSeekbarSelected"], ["chat_outAudioSeekbarFill", "chat_outAudioSeekbarSelected"]]],
      // Voice waveform (SeekBarWaveform.drawFill): unplayed bars on the bubble,
      // then played bars on the bubble and beside the unplayed ones.
      ["color.v5.hint", 3, [["chat_inVoiceSeekbar", "chat_inBubble"], ["chat_outVoiceSeekbar", "chat_outBubble"], ["chat_inVoiceSeekbarSelected", "chat_inBubbleSelected"], ["chat_outVoiceSeekbarSelected", "chat_outBubbleSelected"]]],
      ["color.v5.heading", 3, [["chat_inVoiceSeekbarFill", "chat_inBubble"], ["chat_outVoiceSeekbarFill", "chat_outBubble"], ["chat_inVoiceSeekbarFill", "chat_inVoiceSeekbar"], ["chat_outVoiceSeekbarFill", "chat_outVoiceSeekbar"], ["chat_inVoiceSeekbarFill", "chat_inVoiceSeekbarSelected"], ["chat_outVoiceSeekbarFill", "chat_outVoiceSeekbarSelected"]]],
      // A332: every fill with a theme key that checkboxCheck is set on (CheckBoxBase, CheckBox, poll_add_plus).
      ["color.v5.heading", 3, ["checkbox", "checkboxDisabled", "dialogRoundCheckBox", "radioBackground", "radioBackgroundChecked", "switch2TrackChecked", "switchTrackChecked", "featuredStickers_addButton", "telegram_color", "chat_inAudioSeekbarFill", "chat_outAudioSeekbarFill"].map(bg => ["checkboxCheck", bg])],
      // Polls cut the tick out of its circle, so the bubble shows through: the circle on the bubble.
      ["color.v5.accent", 3, [["chat_inAudioSeekbarFill", "chat_inBubble"], ["chat_inAudioSeekbarFill", "chat_inBubbleSelected"], ["chat_outAudioSeekbarFill", "chat_outBubble"], ["chat_outAudioSeekbarFill", "chat_outBubbleSelected"]]],
    ],
    desktop: [
      // One Desktop key paints both the sent and the read tick, so it is rose.
      ["color.v5.rose", 3, [["dialogsSentIconFg", "dialogsBg"], ["dialogsSentIconFgOver", "dialogsBgOver"], ["historyOutIconFg", "msgOutBg"]]],
      ["color.v5.green", 3, [["dialogsOnlineBadgeFg", "dialogsBg"], ["dialogsOnlineBadgeFg", "dialogsBgOver"]]],
      ["color.v5.heading", 3, [["dialogsOnlineBadgeFgActive", "dialogsBgActive"]]],
      ["color.v5.heading", 4.5, [["attentionButtonFgOver", "attentionButtonBgOver"], ["attentionButtonFgOver", "windowBgOver"]]],
      ["color.v5.accent", 3, [["mediaviewPlaybackActive", "mediaviewPlaybackInactive"], ["mediaviewPlaybackActiveOver", "mediaviewPlaybackInactiveOver"]]],
      ["color.v5.danger", 3, [["spellUnderline", "historyComposeAreaBg"], ["spellUnderline", "boxBg"]]],
      ["color.v5.peer-name-app", 4.5, [["historyPeer1NameFg", "msgInBg"]]],
      // A332: played voice bars, and the loading ring of the transcribe button on its fill.
      ["color.v5.heading", 3, [["msgWaveformInActive", "msgInBg"], ["msgWaveformOutActive", "msgOutBg"], ["msgWaveformInActiveSelected", "msgInBgSelected"], ["msgWaveformOutActiveSelected", "msgOutBgSelected"], ["msgWaveformInActive", "msgFileInBg"], ["msgWaveformOutActive", "msgFileOutBg"], ["msgWaveformInActive", "msgWaveformInInactive"], ["msgWaveformOutActive", "msgWaveformOutInactive"], ["msgWaveformInActiveSelected", "msgWaveformInInactiveSelected"], ["msgWaveformOutActiveSelected", "msgWaveformOutInactiveSelected"]]],
      // A333: unplayed voice bars.
      ["color.v5.hint", 3, [["msgWaveformInInactive", "msgInBg"], ["msgWaveformOutInactive", "msgOutBg"], ["msgWaveformInInactiveSelected", "msgInBgSelected"], ["msgWaveformOutInactiveSelected", "msgOutBgSelected"]]],
    ],
  };
  for (const [target, rows] of Object.entries(ruled)) for (const [role, min, pairs] of rows) for (const [key, bg] of pairs) {
    assert.equal(effective(target, key)?.role, role, `${target}:${key}`);
    const { ratio } = pairRatio(key, bg, target);
    assert.ok(ratio >= min, `${target}:${key} on ${bg}: ${ratio}`);
  }
  const tracks = { android: ["dialogLineProgressBackground", "contextProgressInner1", "contextProgressInner2", "contextProgressInner3", "contextProgressInner4", "login_progressInner", "player_progressBackground", "chat_inAudioSeekbar", "chat_outAudioSeekbar", "chat_inAudioSeekbarSelected", "chat_outAudioSeekbarSelected"], desktop: ["mediaviewPlaybackInactive", "mediaviewPlaybackInactiveOver"] };
  for (const [target, keys] of Object.entries(tracks)) for (const key of keys) assert.equal(effective(target, key).role, "color.v5.track", `${target}:${key}`);
  // A332: a never-opened topic paints its count and the pill under it from one key,
  // the pill at 40/255 or, when muted, 30/255 (DialogCell), on plain and pinned rows.
  const over = (src, alpha, dst) => [0, 1, 2].map(i => Math.round((src[i] * alpha + dst[i] * (255 - alpha)) / 255));
  const plain = rgba("android", "windowBackgroundWhite"), overlay = rgba("android", "chats_pinnedOverlay");
  for (const [key, role] of [["topics_unreadCounter", "color.v5.accent"], ["topics_unreadCounterMuted", "color.v5.muted"]]) {
    assert.equal(owner[`android:${key}`], role, `${key} is mapped directly`);
    const count = rgba("android", key);
    for (const row of [plain, over(overlay, overlay[3], plain)]) for (const alpha of [30, 40]) {
      const { pass, ratio } = evaluatePair({ fg: hexToColor(rgbHex(count)), bg: hexToColor(rgbHex(over(count, alpha, row))), min: 4.5 });
      assert.ok(pass, `${key} on its ${alpha}/255 pill over ${rgbHex(row)}: ${ratio}`);
    }
  }
  // Ticks over photos: the keys that paint both states there are rose too.
  assert.equal(effective("android", "chat_mediaSentCheck").role, "color.v5.rose");
  assert.equal(effective("desktop", "historyIconFgInverted").role, "color.v5.rose");
  assert.equal(effective("desktop", "contactsStatusFgOnline").role, "color.v5.muted", 'the word "online" stays muted');
  assert.equal(desktop.get("spellUnderline")[3], 255, "the spelling underline is at full strength");
});

test("roles mapped on both targets project the same resolved role bytes", () => {
  let shared = 0;
  for (const [role, native] of Object.entries(mapping.mappings)) {
    // primary-hover also serves overlays at a stated alpha; compare like with like.
    const alphaOf = name => { const [target, key] = name.split(":"); return telegramAlpha(target, role, key); };
    for (const alpha of new Set(native.map(alphaOf))) {
      const same = native.filter(name => alphaOf(name) === alpha);
      const a = same.filter(key => key.startsWith("android:")), d = same.filter(key => key.startsWith("desktop:"));
      if (!a.length || !d.length) continue;
      shared++;
      for (const left of a) for (const right of d) assert.deepEqual(android.get(left.slice(8)), desktop.get(right.slice(8)), role);
    }
  }
  assert.ok(shared > 10);
});

const block = (text, name) => text.split(`<!-- ${name}:start -->\n`)[1].split(`\n<!-- ${name}:end -->`)[0];
const downloads = Object.values(ARTIFACTS).map(file => manifest.site.url + "ports/telegram/" + file.path.split("/").at(-1));
const links = (text, pattern) => [...text.matchAll(pattern)].map(m => m[0]);
const T_ME = /https:\/\/t\.me\/addtheme\/[A-Za-z0-9_]+/g, EDITOR = /https:\/\/themes\.contest\.com\/theme\/[A-Za-z0-9_]+\?format=[a-z]+/g;

test("cloud.json records the owner's Theme Editor theme, verified with the acceptance, with no slug the clients reject", async () => {
  const cloud = await readCloudConfig();
  assert.equal(cloud.slug, "TRhfHcbvZHlOucyc", "the theme the owner created in Telegram's Theme Editor");
  assert.equal(cloud.verified, port.status === "verified", "the install link is verified exactly when the owner acceptance is recorded");
  assert.deepEqual(cloud.slugCandidates, ["j3w1_theme"], "the 4-character j3w1 is not a candidate");
  // Pinned client rules: 5–64 of [A-Za-z0-9_], a leading letter, no trailing _.
  for (const slug of ["j3w1", "abcd", "1abcde", "_abcde", "abcde_", "j3w1-theme", "a".repeat(65)]) assert.equal(validSlug(slug), false, slug);
  for (const slug of ["j3w1_theme", "TRhfHcbvZHlOucyc", "abcde", "a".repeat(64)]) assert.equal(validSlug(slug), true, slug);
  assert.throws(() => assertCloudConfig({ ...cloud, slugCandidates: ["j3w1", "j3w1_theme"] }), /slugCandidates/);
  assert.throws(() => assertCloudConfig({ ...cloud, slug: null, verified: true }), /verified needs a slug/);
  assert.throws(() => assertCloudConfig({ ...cloud, published: true }), /expected exactly/);
  assert.throws(() => assertCloudConfig({ ...cloud, schemaVersion: 1 }), /schemaVersion must be 2/);
  assert.equal(editorUrl(cloud.slug, "android"), "https://themes.contest.com/theme/TRhfHcbvZHlOucyc?format=android");
  assert.equal(editorUrl(cloud.slug, "desktop"), "https://themes.contest.com/theme/TRhfHcbvZHlOucyc?format=tdesktop");
  assert.equal(installLink(cloud.slug), "https://t.me/addtheme/TRhfHcbvZHlOucyc");
  // A verified link is owner-observed on both clients and recorded as evidence.
  if (cloud.verified) for (const os of [/android/i, /windows/i]) assert.ok(port.evidence.some(entry => os.test(entry.os)), `verified needs ${os} evidence`);
});

test("the guide and the publishing card are generated from cloud.json for every cloud state", async () => {
  const cloud = await readCloudConfig();
  assert.equal(block(await readText("ports/telegram/README.md"), "install"), telegramReadmeBlock(manifest, cloud));
  assert.equal(block(await readText("ports/telegram/PUBLISHING.md"), "cloud"), telegramPublishingBlock(manifest, cloud));
  const slug = "TRhfHcbvZHlOucyc";
  const none = telegramReadmeBlock(manifest, { ...cloud, slug: null, verified: false });
  const awaiting = telegramReadmeBlock(manifest, { ...cloud, slug, verified: false });
  const verified = telegramReadmeBlock(manifest, { ...cloud, slug, verified: true });
  for (const guide of [none, awaiting, verified]) {
    for (const url of downloads) assert.ok(guide.includes(url), url);
    for (const instruction of ["## Install from files", "Saved Messages", "Tap **Apply**.", "**Apply this theme**", "**Keep changes**"]) assert.ok(guide.includes(instruction), instruction);
  }
  // Files lead until the owner has verified the link; no unverified t.me link.
  assert.match(none, /^\*\*Cloud installation: not published yet\.\*\*/);
  assert.match(awaiting, /^\*\*Cloud installation: awaiting owner verification\.\*\*/);
  for (const guide of [none, awaiting]) assert.deepEqual(links(guide, T_ME), []);
  assert.deepEqual(links(none, EDITOR), []);
  assert.deepEqual(links(awaiting, EDITOR), [editorUrl(slug, "android")]);
  for (const step of ["**Android** tab: **IMPORT FILE**, choose `j3w1.attheme`, then **SAVE AND APPLY THEME**", "**TDesktop** tab: **IMPORT FILE**, choose `j3w1.tdesktop-theme`, then **SAVE AND APPLY THEME**", "No Telegram API application is needed."]) assert.ok(awaiting.includes(step), step);
  // Verified: the cloud link leads, once per client, and the same link.
  assert.match(verified, /^## Recommended: cloud theme\n/);
  assert.ok(verified.indexOf("## Recommended: cloud theme") < verified.indexOf("## Install from files"));
  assert.deepEqual(links(verified, T_ME), [installLink(slug), installLink(slug)]);
  assert.match(verified, /### Android\n\n1\. Open \[Install j3w1\]\(https:\/\/t\.me\/addtheme\/TRhfHcbvZHlOucyc\) on your phone\.\n2\. Tap \*\*Apply\*\*\.\n\n### Desktop\n\n1\. Open \[Install j3w1\]\(https:\/\/t\.me\/addtheme\/TRhfHcbvZHlOucyc\) on a computer with Telegram Desktop\.\n2\. Click \*\*Apply this theme\*\*, then \*\*Keep changes\*\* if Telegram asks\./);
  assert.ok(verified.includes("**Apply Theme**") && verified.includes("no Telegram Premium subscription is required."));
  assert.doesNotMatch(verified, /awaiting owner verification|not published yet/);
  // The publishing card names the same identity, editor tabs and files.
  const card = telegramPublishingBlock(manifest, { ...cloud, slug, verified: false });
  assert.deepEqual(links(card, EDITOR), [editorUrl(slug, "android"), editorUrl(slug, "desktop")]);
  assert.deepEqual(links(card, T_ME), [installLink(slug)]);
  assert.ok(card.includes("awaiting owner verification") && downloads.every(url => card.includes(url)));
  assert.ok(telegramPublishingBlock(manifest, { ...cloud, slug, verified: true }).includes("verified by the owner"));
  assert.deepEqual(links(telegramPublishingBlock(manifest, { ...cloud, slug: null, verified: false }), T_ME), []);
  // Only the generated blocks follow the cloud state; the install text copied
  // into the downloads table, the Ports page and the exports stays true in all.
  for (const file of port.files) assert.doesNotMatch(file.install, /not published|pending|published yet|no cloud theme|verified/i, file.path);
});

test("generation, validation and the Theme Editor route never need Telegram credentials", async () => {
  // Only the publisher and the opt-in CI job read credentials or load the client.
  const credential = /TELEGRAM_(?:API_ID|API_HASH|SESSION)|teleproto|my\.telegram\.org/;
  const allowed = new Set(["ports/telegram/publish.mjs", ".github/workflows/ci.yml", "ports/telegram/PUBLISHING.md", "ports/telegram/IMPLEMENTATION.md", "package.json", "pnpm-lock.yaml", ".github/dependabot.yml", "scripts/lib/private-material.mjs", "CHANGELOG.md"]);
  const tracked = execFileSync("git", ["ls-files", "scripts", "ports/telegram", "schemas", "package.json", "pnpm-lock.yaml", ".github", "CHANGELOG.md"], { encoding: "utf8" }).split("\n").filter(Boolean);
  const readers = [];
  for (const file of tracked) if (!/\.(?:attheme|tdesktop-theme|png)$/.test(file) && credential.test(await readText(file))) readers.push(file);
  assert.deepEqual(readers.filter(file => !allowed.has(file)), []);
  assert.ok(readers.includes("ports/telegram/publish.mjs"));
  // The generated guide needs no environment at all.
  const saved = { ...process.env };
  try {
    for (const key of Object.keys(process.env)) if (key.startsWith("TELEGRAM_")) delete process.env[key];
    assert.equal(telegramReadmeBlock(manifest, await readCloudConfig()), block(await readText("ports/telegram/README.md"), "install"));
  } finally { Object.assign(process.env, saved); }
});
