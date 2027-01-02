import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)",
  raised: "rgb(7, 3, 3)",
  typingPill: "rgb(13, 7, 7)",
  messageOwn: "rgb(26, 9, 8)",
  track: "rgb(36, 20, 20)",
  line: "rgb(72, 43, 43)",
  frameHover: "rgb(107, 42, 40)",
  latestCount: "rgb(158, 29, 26)",
  focus: "rgb(229, 57, 53)",
  danger: "rgb(240, 113, 120)",
  green: "rgb(130, 217, 160)",
  heading: "rgb(244, 238, 238)",
  rose: "rgb(233, 148, 153)",
  mediaScrim: "rgba(0, 0, 0, 0.55)",
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, properties) => {
    const s = getComputedStyle(el);
    return Object.fromEntries(properties.map(name => [name, s.getPropertyValue(name)]));
  }, properties);

const fixture = async (page, { reduced = false } = {}) => {
  if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/chat-messages.ts").then(() => undefined));
  const root = page.locator("#messages-fixture");
  await expect(root.locator("#mb-incoming")).toBeVisible();
  return root;
};

// In the page: the words of the time row whose letters lie inside the bubble, without the word beside a loading ring.
// A text's box also holds empty space above and below its letters; the letters fill about 0.8em around its middle.
const wordsInside = (card) => {
  const box = card.getBoundingClientRect();
  const walk = document.createTreeWalker(card.querySelector(".j3-message-bubble-meta"), NodeFilter.SHOW_TEXT);
  const seen = [];
  while (walk.nextNode()) {
    const parent = walk.currentNode.parentElement;
    const word = walk.currentNode.data.trim();
    if (!word || parent.closest(".j3-loading-indicator")) continue;
    const range = document.createRange();
    range.selectNodeContents(walk.currentNode);
    const { left, right, top, bottom, width } = range.getBoundingClientRect();
    const middle = (top + bottom) / 2;
    const half = 0.4 * parseFloat(getComputedStyle(parent).fontSize);
    if (width > 0 && left >= box.left && right <= box.right && middle - half >= box.top && middle + half <= box.bottom) seen.push(word);
  }
  return seen;
};
// In the page: the ring turns, and a turned square's box is larger than the circle in it, so take its centre and own size.
// It is 16 px, or a little less where the line has no room for 16.
const ringInside = (card) => {
  const box = card.getBoundingClientRect();
  const ring = card.querySelector(".j3-loading-indicator-ring");
  const turned = ring.getBoundingClientRect();
  const [x, y, r] = [(turned.left + turned.right) / 2, (turned.top + turned.bottom) / 2, ring.offsetWidth / 2];
  return r >= 7 && x - r >= box.left && x + r <= box.right && y - r >= box.top && y + r <= box.bottom;
};

// The size of a picture-only bubble depends on its row alone: not on the picture, the time or "Sending" (A374).
async function expectSteadyPictures(page, root) {
  await expect.poll(() => root.locator('[id^="mb-"][id$="-sent"] img').evaluateAll((all) => all.every((img) => img.complete && img.naturalWidth > 0))).toBe(true);
  for (const scale of [80, 100, 115, 130, 200]) {
    await page.evaluate((size) => { document.documentElement.style.fontSize = `${size}%`; }, scale);
    const cards = await root.locator(".j3-message-bubble-card--media").evaluateAll((all) => Object.fromEntries(all.map((card) => {
      const { width, height } = card.getBoundingClientRect();
      const column = card.closest('[id^="mb-"]').parentElement.getBoundingClientRect().width;
      return [card.closest('[id^="mb-"]').id, { width, height, row: Math.min(0.78 * column, 520) }];
    })));
    for (const column of ["wide", "narrow", "rtl", "tight", "tightrtl", "group", "forward"]) {
      for (const picture of [40, 160, 320]) {
        const sending = cards[`mb-${column}-${picture}-sending`];
        const sent = cards[`mb-${column}-${picture}-sent`];
        const name = `${column} column, ${picture} px picture, ${scale}% text`;
        expect(Math.abs(sending.width - sent.width), `width: ${name}`).toBeLessThanOrEqual(0.1);
        expect(Math.abs(sending.height - sent.height), `height: ${name}`).toBeLessThanOrEqual(0.1);
        // Beside a forward button the bubble has less than its row.
        if (column !== "forward") expect(Math.abs(sent.width - Math.min(288, sent.row)), `288 px or its row: ${name}`).toBeLessThanOrEqual(0.1);
      }
      const words = column === "group" ? ["general", "09:17"] : ["09:17"];
      const card = (state) => root.locator(`#mb-${column}-160-${state} .j3-message-bubble-card`);
      expect(await card("sending").evaluate(wordsInside), `words while sending: ${column} column, ${scale}% text`).toEqual(words);
      expect(await card("sent").evaluate(wordsInside), `words once sent: ${column} column, ${scale}% text`).toEqual([...words, "✓"]);
      expect(await card("sending").evaluate(ringInside), `ring: ${column} column, ${scale}% text`).toBe(true);
    }
  }
  // "Sending" shows whole or not at all: at 200% text the tight column has no room for it, at 100% it has.
  const sendingWord = () => root.locator("#mb-tight-160-sending .j3-loading-indicator").evaluate((el) => {
    const box = el.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents([...el.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.data.trim()));
    const word = range.getBoundingClientRect();
    if (word.top >= box.bottom - 0.5) return "hidden";
    return word.top >= box.top - 0.5 && word.bottom <= box.bottom + 0.5 && word.left >= box.left - 0.5 && word.right <= box.right + 0.5 ? "whole" : "cut";
  });
  expect(await sendingWord(), "tight column, 200% text").toBe("hidden");
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  expect(await sendingWord(), "tight column, 100% text").toBe("whole");
  for (const id of ["mb-forward-own", "mb-forward-other"]) {
    const gap = await root.locator(`#${id}`).evaluate((el) => {
      const card = el.querySelector(".j3-message-bubble-card").getBoundingClientRect();
      const button = el.querySelector(".j3-message-bubble-forward").getBoundingClientRect();
      return Math.max(card.left - button.right, button.left - card.right);
    });
    expect(gap, `${id}: the forward button stands beside the bubble`).toBeCloseTo(8, 0);
  }
}

// Only "Sending" may drop its word (A414): a failed or edited picture shows every word, and Retry, at every text size.
async function expectWholeWords(root, page) {
  for (const scale of [80, 100, 115, 130, 200]) {
    await page.evaluate((size) => { document.documentElement.style.fontSize = `${size}%`; }, scale);
    for (const [id, words] of [["mb-tight-failed", ["09:17", "Failed"]], ["mb-tight-edited", ["edited", "09:17"]]]) {
      const shown = await root.locator(`#${id} .j3-message-bubble-card`).evaluate(wordsInside);
      expect(shown, `${id}, ${scale}% text`).toEqual(words);
    }
    const retry = root.locator("#mb-tight-failed").getByRole("button", { name: "Retry", exact: true });
    await expect(retry, `Retry, ${scale}% text`).toBeVisible();
    const cut = await retry.evaluate((el) => {
      const column = el.closest("#mb-tight-failed").parentElement.getBoundingClientRect();
      const { left, right } = el.getBoundingClientRect();
      return left < column.left - 0.5 || right > column.right + 0.5;
    });
    expect(cut, `Retry inside its column, ${scale}% text`).toBe(false);
  }
}

test("J3MessageBubble with only a picture keeps its size while it is sent", verification({
  component: "j3messagebubble",
  category: "rendering",
  states: ["sending", "sent", "failed", "edited"],
  variants: ["own", "media-only", "picture-40", "picture-160", "picture-320", "narrow-column", "tight-column", "rtl", "group-label", "forward", "text-80", "text-100", "text-115", "text-130", "text-200"],
  note: "Chromium layout check (A374): a bubble with one 40, 160 or 320 px picture has the same width and height while sending as once sent, at all five text sizes, also in a 280 px and a 200 px column and right to left; the forward button stands beside the bubble.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expectSteadyPictures(page, root);
  await expectWholeWords(root, page);
});

test("J3MessageBubble keeps the time and loading mark of a message being sent clear of its text", verification({
  component: "j3messagebubble",
  category: "rendering",
  states: ["sending"],
  variants: ["own", "short", "wrapped", "media-only", "text-80", "text-100", "text-115", "text-130", "text-200"],
  note: "Chromium layout check (A328): at all five text sizes the trailing time and 16 px loading mark touch no line of a short or wrapped text and fit the room kept for them, the time stays on the text line, a picture-only bubble has the height of a sent one, and at 100% a one-line bubble has too.",
}), async ({ page }) => {
  const root = await fixture(page);
  const heightOf = (id) => root.locator(`#${id} .j3-message-bubble-card`).evaluate((el) => el.getBoundingClientRect().height);
  for (const id of ["mb-media-sending", "mb-media-sent"]) {
    await expect.poll(() => root.locator(`#${id} img`).evaluate((img) => img.complete && img.naturalWidth)).toBe(320);
  }
  for (const scale of [80, 100, 115, 130, 200]) {
    await page.evaluate((size) => { document.documentElement.style.fontSize = `${size}%`; }, scale);
    expect(Math.abs(await heightOf("mb-media-sending") - await heightOf("mb-media-sent")), `picture-only height at ${scale}%`).toBeLessThanOrEqual(0.1);
    for (const id of ["mb-sending", "mb-sending-long"]) {
      const box = await root.locator(`#${id}`).evaluate((el) => {
        const text = el.querySelector(".j3-message-bubble-text");
        const range = document.createRange();
        range.selectNodeContents([...text.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.data.trim()));
        const meta = el.querySelector(".j3-message-bubble-card > .j3-message-bubble-meta").getBoundingClientRect();
        const covered = [...range.getClientRects()].filter((line) =>
          Math.min(line.right, meta.right) - Math.max(line.left, meta.left) > 0.5 && Math.min(line.bottom, meta.bottom) - Math.max(line.top, meta.top) > 0.5);
        return { lines: range.getClientRects().length, covered: covered.length, meta: meta.width, timeDrop: el.querySelector(".j3-message-bubble-card > .j3-message-bubble-meta time").getBoundingClientRect().top - text.querySelector("time").getBoundingClientRect().top, room: el.querySelector(".j3-message-bubble-meta-spacer").getBoundingClientRect().width };
      });
      expect(box.lines, `${id} has text at ${scale}%`).toBeGreaterThan(id === "mb-sending" ? 0 : 1);
      expect(box.covered, `${id} lines under the time at ${scale}%`).toBe(0);
      expect(Math.abs(box.timeDrop), `${id} time off the text line at ${scale}%`).toBeLessThanOrEqual(0.6);
      expect(box.room, `${id} room at ${scale}%`).toBeGreaterThanOrEqual(box.meta - 0.5);
    }
  }
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  await expect(root.locator("#mb-sending .j3-loading-indicator-ring").last()).toHaveCSS("width", "16px");
  expect(await heightOf("mb-sending")).toBeCloseTo(await heightOf("mb-own-read"), 1);
});

test("J3MessageBubble computes approved v5 fills, 2 px failed border, media scrim, safe links and built-in zoom", verification({
  component: "j3messagebubble",
  category: "appearance",
  states: ["incoming", "own-read", "failed", "square", "media", "link", "deleted", "system"],
  variants: ["incoming", "own", "failed", "actions", "media-2x2", "safe-link", "unsafe-link", "deleted", "system"],
  note: "Chromium computed styles against v1.38 final cascade and Analyst A43 rulings (incoming #070303 var(--color-v5-raised), own #1a0908 var(--color-v5-message-own) + #6b2a28 var(--color-v5-frame-hover), own failed full 2 px #f07178, D-072 media scrim rgba(0,0,0,0.55) with #f4eeee heading text, Inter on body text, safeUrl refusal on unsafe link card, built-in zoom open and Escape close returning focus). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);

  expect(await styleOf(root.locator("#mb-incoming .j3-message-bubble-card"), [
    "background-color", "border-top-color", "border-top-width", "color",
  ])).toEqual({
    "background-color": V5.raised,
    "border-top-color": V5.line,
    "border-top-width": "1px",
    color: V5.rose,
  });

  expect(await styleOf(root.locator("#mb-own-read .j3-message-bubble-card"), [
    "background-color", "border-top-color", "border-top-width", "color",
  ])).toEqual({
    "background-color": V5.messageOwn,
    "border-top-color": V5.frameHover,
    "border-top-width": "1px",
    color: V5.rose,
  });
  await expect(root.locator("#mb-own-read .j3-message-bubble-meta .j3-message-bubble-ticks")).toHaveCSS("color", V5.green);

  // A43.5: own AND incoming failed bubbles draw full 2 px danger border (1 px border + 1 px inset shadow).
  for (const selector of ["#mb-failed .j3-message-bubble-card", "#mb-incoming-failed .j3-message-bubble-card"]) {
    const failedStyle = await styleOf(root.locator(selector), [
      "border-top-color", "border-top-width", "box-shadow",
    ]);
    expect(failedStyle["border-top-color"], selector).toBe(V5.danger);
    expect(failedStyle["border-top-width"], selector).toBe("1px");
    expect(failedStyle["box-shadow"], selector).toContain(V5.danger);
  }

  // Inter on message text; Hack Nerd Font on metadata.
  const textFont = await root.locator("#mb-incoming .j3-message-bubble-text").evaluate(el => getComputedStyle(el).fontFamily);
  const metaFont = await root.locator("#mb-incoming .j3-message-bubble-meta").evaluate(el => getComputedStyle(el).fontFamily);
  expect(textFont).toContain("Inter");
  expect(metaFont).toContain("Hack Nerd Font");

  // D-072 + A43.4: 2x2 media grid +N scrim and heading text.
  expect(await styleOf(root.locator("#mb-media .j3-message-bubble-media-more"), [
    "background-color", "color",
  ])).toEqual({
    "background-color": V5.mediaScrim,
    color: V5.heading,
  });

  // Built-in zoom opens when no parent zoom listener is attached, traps Tab/Shift+Tab, and closes on Escape returning focus.
  const firstCell = root.locator("#mb-media button.j3-message-bubble-media-cell").first();
  await firstCell.click();
  const lightbox = root.locator("#mb-media .j3-message-bubble-lightbox");
  const closeBtn = root.locator("#mb-media .j3-message-bubble-lightbox-close");
  await expect(lightbox).toBeVisible();
  await expect(closeBtn).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(closeBtn).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(closeBtn).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(lightbox).toHaveCount(0);
  await expect(firstCell).toBeFocused();

  // Safe link renders anchor; unsafe link renders plain group with zero anchors.
  await expect(root.locator("#mb-link-safe a.j3-message-bubble-link-card")).toHaveAttribute("href", "https://j3w1.github.io/theme/");
  await expect(root.locator("#mb-link-safe").getByRole("link", { name: "Theme guide Tokens and components j3w1.github.io (opens in a new tab)", exact: true })).toBeVisible();
  await expect(root.locator("#mb-link-short").getByRole("link", { name: "Catalogue example.com (opens in a new tab)", exact: true })).toBeVisible();
  await expect(root.locator("#mb-link-unsafe a")).toHaveCount(0);
  await expect(root.locator("#mb-link-unsafe .j3-message-bubble-link-card--plain")).toHaveAttribute("role", "group");

  // System pill uses track fill.
  await expect(root.locator("#mb-system > span")).toHaveCSS("background-color", V5.track);
});

test("Reactions stand 12 px below their bubble and 8 px apart, alone and in a list", verification({
  component: "j3messagebubble", category: "rendering",
  states: ["rest"], variants: ["reaction", "in-list"],
  note: "Chromium layout check (A406): the reaction row starts 12 px below the bubble (its 8 px margin and the column's 4 px gap), in a single J3MessageBubble and in a J3MessageList row, and two reactions stand 8 px apart.",
}), async ({ page }) => {
  const root = await fixture(page);
  const box = (locator) => locator.evaluate((el) => {
    const { top, bottom, left, right } = el.getBoundingClientRect();
    return { top, bottom, left, right };
  });
  for (const scope of ["#mb-rich", "#ml-reactions"]) {
    const message = root.locator(scope);
    const row = await box(message.locator(".j3-message-bubble-row").first());
    const first = await box(message.locator(".j3-message-bubble-reaction").first());
    expect(first.top - row.bottom, scope).toBeCloseTo(12, 1);
  }
  const pills = root.locator("#ml-reactions .j3-message-bubble-reaction");
  await expect(pills).toHaveCount(2);
  expect((await box(pills.nth(1))).left - (await box(pills.nth(0))).right).toBeCloseTo(8, 1);
});

test("A file in a message keeps 8 px below its box", verification({
  component: "j3messagebubble", category: "rendering",
  states: ["rest"], variants: ["file"],
  note: "Chromium layout check: the file box has 8 px below it, as in v1.38 (html:1505), and the bubble is 8 px taller for it.",
}), async ({ page }) => {
  const root = await fixture(page);
  const file = root.locator("#mb-rich .j3-message-bubble-file");
  await expect(file).toHaveCSS("margin-bottom", "8px");
  const added = await file.evaluate((el) => {
    const height = () => el.parentElement.getBoundingClientRect().height;
    const before = height();
    el.style.marginBottom = "0";
    return before - height();
  });
  expect(added).toBeCloseTo(8, 1);
});

test("J3MessageList renders day pill, typing pill (D-070), latest count (D-071), keyboard rings and reduced motion", verification({
  component: "j3messagelist",
  category: "keyboard",
  states: ["day-pill", "unread-divider", "typing", "jump-to-latest", "reduced-motion", "focus-visible"],
  variants: ["default", "provider-reduced-motion", "media-reduced-motion"],
  note: "Chromium computed styles, keyboard focus rings and reduced-motion pause for J3MessageList (day pill #000000 with #482b2b line, D-070 typing pill #0d0707, D-071 latest count #9e1d1a on #f4eeee, 1 px solid #e53935 keyboard focus rings at v1.38 offsets).",
}), async ({ page }) => {
  const root = await fixture(page);

  const dayPill = root.locator("#ml-thread .j3-message-list-day:not(.j3-message-list-day--unread) > span").first();
  await expect(dayPill).toHaveCSS("background-color", V5.canvas);
  await expect(dayPill).toHaveCSS("border-top-color", V5.line);
  const unreadPill = root.locator("#ml-thread .j3-message-list-day--unread > span").first();
  await expect(unreadPill).toHaveCSS("background-color", V5.canvas);
  await expect(unreadPill).toHaveCSS("border-top-color", V5.line);
  await expect(root.locator("#ml-thread .j3-message-list-typing-dots")).toHaveCSS("background-color", V5.typingPill);
  expect(await styleOf(root.locator("#ml-thread .j3-message-list-latest-count"), ["background-color", "color"])).toEqual({
    "background-color": V5.latestCount,
    color: V5.heading,
  });

  // Dots animate normally, stop under provider motion="reduce".
  await expect(root.locator("#ml-thread .j3-message-list-typing-dots > i").first()).toHaveCSS("animation-name", "j3-message-list-typing");
  await expect(root.locator("#ml-reduced .j3-message-list-typing-dots > i").first()).toHaveCSS("animation-name", "none");
  await expect(root.locator("#ml-reduced .j3-message-list-typing-dots > i").first()).toHaveCSS("opacity", "0.8");

  // Keyboard focus ring on jump-to-latest button.
  const latest = root.locator("#ml-thread button.j3-message-list-latest");
  await latest.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  expect(await styleOf(latest, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
    "outline-style": "solid",
    "outline-width": "1px",
    "outline-color": V5.focus,
    "outline-offset": "2px",
  });
  await page.keyboard.press("Enter");
  await expect(root.locator("#mb-counters")).toHaveAttribute("data-latest", "1");

  // Media prefers-reduced-motion also stops the typing dots.
  const reducedRoot = await fixture(page, { reduced: true });
  await expect(reducedRoot.locator("#ml-thread .j3-message-list-typing-dots > i").first()).toHaveCSS("animation-name", "none");
});

test("J3MessageList selection keeps a 24 px column and shows an unchecked box on hover, on focus and on touch (A510)", verification({
  component: "j3messagelist",
  category: "appearance",
  states: ["selection-rest", "selection-hover", "selection-focus", "selection-checked", "selection-touch"],
  variants: ["default", "coarse-pointer"],
  note: "Chromium: the row's 24 px checkbox column and 8 px gap, and the opacity of an unchecked and a checked box at rest, under the pointer, with keyboard focus and on a touch screen.",
}), async ({ page, browser }) => {
  const root = await fixture(page);
  const row = root.locator("#ml-thread .j3-message-list-slot--can-select").first();
  const box = row.locator(":scope > .j3-checkbox");
  const control = box.locator(".j3-checkbox-control");
  await row.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);

  const place = await row.evaluate((el) => {
    const [check, message] = [...el.children].map((child) => child.getBoundingClientRect());
    return { start: message.left - el.getBoundingClientRect().left, bottom: Math.abs(check.bottom - message.bottom) };
  });
  expect(place.start).toBeCloseTo(32, 1);
  expect(place.bottom).toBeLessThan(0.5);

  // Hidden at rest, but still there for the keyboard and for screen readers.
  await expect(box).toHaveCSS("opacity", "0");
  await expect(control).toHaveAttribute("aria-checked", "false");
  await row.hover();
  await expect(box).toHaveCSS("opacity", "1");
  await page.mouse.move(0, 0);
  await expect(box).toHaveCSS("opacity", "0");

  await control.focus();
  await page.keyboard.press("Shift+Tab");
  await expect(control).not.toBeFocused();
  await page.keyboard.press("Tab");
  await expect(control).toBeFocused();
  await expect(box).toHaveCSS("opacity", "1");

  // A checked box stays without pointer or focus.
  await page.keyboard.press("Space");
  await expect(control).toHaveAttribute("aria-checked", "true");
  await control.evaluate((el) => el.blur());
  await expect(box).toHaveCSS("opacity", "1");

  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
  try {
    const touchPage = await context.newPage();
    const touch = await fixture(touchPage);
    const slots = touch.locator("#ml-thread .j3-message-list-slot--can-select");
    const boxes = slots.locator(":scope > .j3-checkbox");
    expect(await boxes.count()).toBeGreaterThan(0);
    // D-100: on touch, checkboxes stay hidden at rest until a long press starts selection mode.
    expect(await boxes.evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity).filter((opacity) => opacity !== "0"))).toEqual([]);

    const firstSlot = slots.first();
    await firstSlot.evaluate((el) => {
      el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true, button: 0, clientX: 40, clientY: 40 }));
    });
    await touchPage.waitForTimeout(580);
    await firstSlot.evaluate((el) => {
      el.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true, button: 0, clientX: 40, clientY: 40 }));
    });
    expect(await boxes.evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity).filter((opacity) => opacity !== "1"))).toEqual([]);
  } finally {
    await context.close();
  }
});

test("J3MessageList jump-to-latest recovers focus on both disappearance paths without dropping to document.body (a2.6)", verification({
  component: "j3messagelist",
  category: "keyboard",
  states: ["jump-to-latest-below-zero-unread", "jump-to-latest-unread-reset"],
  variants: ["below-path", "unread-reset-path"],
  note: "Chromium keyboard activation of Jump to latest verifies focus moves deterministically inside the message list (never document.body) when the button unmounts via below->false with unreadCount=0 AND when @latest resets unreadCount>0 to 0.",
}), async ({ page }) => {
  const root = await fixture(page);

  // Path 1: scrolled up with unreadCount = 0 -> Enter activates jump-to-latest -> button unmounts -> focus inside #ml-focus-below.
  const belowView = root.locator("#ml-focus-below .j3-scroll-area-viewport");
  await belowView.evaluate(el => {
    el.scrollTop = 0;
    el.dispatchEvent(new Event("scroll"));
  });
  const btnBelow = root.locator("#ml-focus-below button.j3-message-list-latest");
  await expect(btnBelow).toBeVisible();
  await btnBelow.focus();
  await page.keyboard.press("Enter");
  await expect(btnBelow).toHaveCount(0);
  const path1Focus = await page.evaluate(() => {
    const active = document.activeElement;
    const host = document.getElementById("ml-focus-below");
    return {
      isBody: active === document.body,
      inside: Boolean(host && active && host.contains(active)),
    };
  });
  expect(path1Focus).toEqual({ isBody: false, inside: true });

  // Path 2: @latest handler resets unreadCount from 3 to 0 -> button unmounts -> focus inside #ml-focus-unread.
  const btnUnread = root.locator("#ml-focus-unread button.j3-message-list-latest");
  await expect(btnUnread).toBeVisible();
  await btnUnread.focus();
  await page.keyboard.press("Enter");
  await expect(btnUnread).toHaveCount(0);
  const path2Focus = await page.evaluate(() => {
    const active = document.activeElement;
    const host = document.getElementById("ml-focus-unread");
    return {
      isBody: active === document.body,
      inside: Boolean(host && active && host.contains(active)),
    };
  });
  expect(path2Focus).toEqual({ isBody: false, inside: true });
});

test("J3MessageList windows 1,000 mixed-height messages with bounded DOM, unread scroll, sticky day pill, and zero layout jump on append (a2.4)", verification({
  component: "j3messagelist",
  category: "rendering",
  states: ["windowed-1000", "scroll-to-unread", "append-while-scrolled-up"],
  variants: ["mixed-height-1000"],
  note: "Chromium measured variable-height windowing (Analyst A57): 1,000 mixed-height messages render < 100 DOM listitems with accurate aria-setsize/aria-posinset, scrolling to unread id 700 renders the unread divider and sticky day pill, and appending a live message while scrolled up preserves the anchored visible row's viewport position with zero jump.",
}), async ({ page }) => {
  const root = await fixture(page);
  const windowed = root.locator("#ml-windowed");
  const viewport = windowed.locator(".j3-scroll-area-viewport");

  await expect(windowed).toBeVisible();
  const initialCount = await windowed.locator('[role="listitem"]').count();
  expect(initialCount).toBeGreaterThan(0);
  expect(initialCount).toBeLessThan(100);
  await expect(windowed.locator('[role="listitem"]').first()).toHaveAttribute("aria-setsize", "1000");

  // Scroll up to the unread message (id 700, ~70% down the thread) in a couple of steps so rows settle and unread renders.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const found = await windowed.locator(".j3-message-list-day--unread").count();
    if (found > 0) break;
    await viewport.evaluate((el, step) => {
      const target = Math.round(el.scrollHeight * (0.68 + step * 0.015));
      el.scrollTop = target;
      el.dispatchEvent(new Event("scroll"));
    }, attempt);
    await page.waitForTimeout(50);
  }
  const unreadDivider = windowed.locator(".j3-message-list-day--unread");
  await expect(unreadDivider).toHaveCount(1);
  await expect(unreadDivider).toContainText("300 unread messages");

  // Bring the unread divider cleanly inside the viewport and let measurements settle.
  await unreadDivider.evaluate(el => el.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(80);
  const countAtUnread = await windowed.locator('[role="listitem"]').count();
  expect(countAtUnread).toBeGreaterThan(0);
  expect(countAtUnread).toBeLessThan(100);

  // Sticky day pill exists in DOM with position: sticky.
  const stickyDay = windowed.locator(".j3-message-list-day:not(.j3-message-list-day--unread)").first();
  await expect(stickyDay).toBeVisible();
  await expect(stickyDay).toHaveCSS("position", "sticky");

  // Record the viewport-relative top of the unread divider before appending a new live message while scrolled up.
  const before = await page.evaluate(() => {
    const vp = document.querySelector("#ml-windowed .j3-scroll-area-viewport");
    const marker = document.querySelector("#ml-windowed .j3-message-list-day--unread");
    if (!vp || !marker) return null;
    return {
      scrollTop: vp.scrollTop,
      relativeTop: marker.getBoundingClientRect().top - vp.getBoundingClientRect().top,
    };
  });
  expect(before).not.toBeNull();

  // Append a new message while scrolled up -> visible anchor must not jump and DOM stays bounded (< 100).
  await root.locator("#ml-windowed-append").click();
  await page.waitForTimeout(80);
  const after = await page.evaluate(() => {
    const vp = document.querySelector("#ml-windowed .j3-scroll-area-viewport");
    const marker = document.querySelector("#ml-windowed .j3-message-list-day--unread");
    if (!vp || !marker) return null;
    return {
      scrollTop: vp.scrollTop,
      relativeTop: marker.getBoundingClientRect().top - vp.getBoundingClientRect().top,
      items: document.querySelectorAll('#ml-windowed [role="listitem"]').length,
      setsize: document.querySelector('#ml-windowed [role="listitem"]')?.getAttribute("aria-setsize"),
    };
  });
  expect(after).not.toBeNull();
  expect(Math.abs(after.relativeTop - before.relativeTop)).toBeLessThanOrEqual(1);
  expect(after.items).toBeGreaterThan(0);
  expect(after.items).toBeLessThan(100);
  expect(after.setsize).toBe("1001");
});

test("J3MessageList shows one day label at the top, without a band behind it (A418)", verification({
  component: "j3messagelist",
  category: "rendering",
  states: ["opened", "first-day", "before-touch", "half-over", "second-day", "back-to-first-day"],
  variants: ["plain", "windowed"],
  note: "Chromium geometry and computed styles at the default desktop size: of the day labels at the top of the list only the last has any opacity, from the moment its pill touches the earlier one, in a short and a windowed list, as opened and after scrolling back; the label row has no background and a message stands beside the label. Real scroll events only, no touch scrolling and no screen reader.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const id of ["ml-days", "ml-days-windowed"]) {
    const list = root.locator(`#${id}`);
    const view = list.locator(".j3-scroll-area-viewport");
    const scrollTo = (top) => view.evaluate((el, value) => { el.scrollTop = value; }, top);
    // The labels that show within the first 30 px, whether a message shares that row, and the row's background.
    const atTop = () => view.evaluate((el) => {
      const top = el.getBoundingClientRect().top;
      const near = (node) => { const box = node.getBoundingClientRect(); return box.top < top + 20 && box.bottom > top + 10; };
      const labels = [...el.querySelectorAll(".j3-message-list-day")].filter(near);
      return {
        labels: labels.filter((label) => getComputedStyle(label).opacity !== "0").map((label) => label.textContent.trim()),
        backgrounds: [...new Set(labels.map((label) => getComputedStyle(label).backgroundColor))],
        message: [...el.querySelectorAll('[role="listitem"]')].some(near),
      };
    });
    const NONE = ["rgba(0, 0, 0, 0)"];
    // The days that show in the first 60 px, wherever their pills stand.
    const shown = () => view.evaluate((el) => {
      const top = el.getBoundingClientRect().top;
      return [...el.querySelectorAll(".j3-message-list-day")]
        .filter((label) => { const box = label.firstElementChild.getBoundingClientRect(); return box.top < top + 60 && box.bottom > top; })
        .filter((label) => getComputedStyle(label).opacity !== "0")
        .map((label) => label.textContent.trim());
    });

    // It opens at the newest message.
    await expect.poll(atTop, id).toMatchObject({ labels: ["Today"], backgrounds: NONE });

    await scrollTo(0);
    await expect.poll(atTop, id).toMatchObject({ labels: ["Wednesday, December 9"], backgrounds: NONE });
    const today = list.locator(".j3-message-list-day", { hasText: "Today" });
    await expect(today).toHaveCount(1);
    await expect(today).toHaveCSS("opacity", "1");
    const boundary = await view.evaluate((el) => {
      const label = [...el.querySelectorAll(".j3-message-list-day")].find((node) => node.textContent.trim() === "Today");
      return label.getBoundingClientRect().top - el.getBoundingClientRect().top;
    });
    expect(boundary, id).toBeGreaterThan(40);

    await scrollTo(boundary + 40);
    await expect.poll(atTop, id).toEqual({ labels: ["Today"], backgrounds: NONE, message: true });
    await scrollTo(boundary + 900);
    await expect.poll(atTop, id).toEqual({ labels: ["Today"], backgrounds: NONE, message: true });

    await scrollTo(30);
    await expect.poll(atTop, id).toEqual({ labels: ["Wednesday, December 9"], backgrounds: NONE, message: true });

    // A432: the long label hides when the next pill touches it, and returns at the same place.
    const touch = await view.evaluate((el) => {
      const pill = (day) => [...el.querySelectorAll(".j3-message-list-day")].find((label) => label.textContent.trim() === day).firstElementChild.getBoundingClientRect();
      return el.scrollTop + pill("Today").top - pill("Wednesday, December 9").bottom;
    });
    const before = Math.floor(touch) - 1;
    const halfOver = Math.ceil(touch) + 10;
    for (const top of [before, halfOver, before]) {
      await scrollTo(top);
      await expect.poll(shown, `${id} at ${top}`).toEqual(top === before ? ["Wednesday, December 9", "Today"] : ["Today"]);
    }
  }
});

test("J3MessageList hides the label of a day whose first rows are gone when the next day touches it (A432)", verification({
  component: "j3messagelist",
  category: "rendering",
  states: ["before-touch", "half-over", "back-to-first-day"],
  variants: ["windowed"],
  note: "Chromium geometry and computed styles at the default desktop size: the label a windowed list draws for a day whose first message it no longer renders follows the same rule as the others. Set scroll positions only, no touch scrolling and no screen reader.",
}), async ({ page }) => {
  const root = await fixture(page);
  const list = root.locator("#ml-days-carried");
  const view = list.locator(".j3-scroll-area-viewport");
  const carried = list.locator(".j3-message-list-day--carried");
  const today = list.locator(".j3-message-list-day:not(.j3-message-list-day--carried)", { hasText: "Today" });
  await view.evaluate((el) => { el.scrollTop = 0; });
  await expect(carried).toHaveCount(0);
  // Down in steps until the second day comes near and the list draws its label.
  await expect.poll(async () => {
    if (await today.count()) return true;
    await view.evaluate((el) => { el.scrollTop += 100; });
    return false;
  }, { intervals: [50], timeout: 15000 }).toBe(true);
  const gap = () => view.evaluate((el) => {
    const [first, next] = [".j3-message-list-day--carried", ".j3-message-list-day:not(.j3-message-list-day--carried)"].map((name) => el.querySelector(name));
    return next.firstElementChild.getBoundingClientRect().top - first.firstElementChild.getBoundingClientRect().bottom;
  });
  // Rows are measured as they appear, so step to the place instead of computing it once.
  const place = async (distance) => {
    await expect.poll(async () => {
      const off = await gap() - distance;
      if (Math.abs(off) >= 1) await view.evaluate((el, by) => { el.scrollTop += by; }, off);
      return Math.abs(off) < 1;
    }, { intervals: [50], timeout: 10000 }).toBe(true);
  };
  for (const [distance, opacity] of [[4, "1"], [-10, "0"], [4, "1"]]) {
    await place(distance);
    await expect(carried).toHaveText("Wednesday, December 9");
    await expect(carried).toHaveCSS("opacity", opacity);
    await expect(today).toHaveCSS("opacity", "1");
  }
});

for (const hasTouch of [false, true]) {
  test.describe(hasTouch ? "picture gap, touch" : "picture gap, mouse", () => {
    test.use({ hasTouch });

    test("Pictures in a message stand 4 px apart, 3 px on touch (A417)", verification({
      component: "j3messagebubble",
      category: "appearance",
      states: ["default"],
      variants: ["media", hasTouch ? "touch" : "mouse"],
      note: "Chromium computed gap of the picture grid, with and without touch emulation. No device check.",
    }), async ({ page }) => {
      const root = await fixture(page);
      expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(hasTouch);
      const gap = hasTouch ? "3px" : "4px";
      const grid = root.locator("#mb-media .j3-message-bubble-media-grid");
      await expect(grid).toHaveCSS("row-gap", gap);
      await expect(grid).toHaveCSS("column-gap", gap);
    });
  });
}

test("J3MessageList without messages shows J3EmptyState, or the empty slot with nothing around it", verification({
  component: "j3messagelist",
  category: "structure",
  states: ["empty"],
  variants: ["default", "empty-slot"],
  note: "Chromium geometry at the default desktop size (Analyst A376): the slot's box starts at the log's top edge and reaches both sides, with no padding there; without the slot the list draws J3EmptyState titled 'No messages'. No screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);

  const fallback = root.locator("#ml-empty .j3-message-list-log [data-j3-cmp='J3EmptyState']");
  await expect(fallback).toBeVisible();
  await expect(fallback.locator(".j3-empty-state-title")).toHaveText("No messages");

  const own = root.locator("#ml-empty-slot");
  await expect(own.locator("[data-j3-cmp='J3EmptyState']")).toHaveCount(0);
  const edges = await own.locator("#ml-own-empty").evaluate((el) => {
    const slot = el.getBoundingClientRect();
    const log = el.closest(".j3-message-list-log").getBoundingClientRect();
    return { top: slot.top - log.top, left: slot.left - log.left, right: log.right - slot.right, height: slot.height };
  });
  expect(edges.height).toBe(40);
  for (const side of ["top", "left", "right"]) expect(Math.abs(edges[side]), side).toBeLessThan(0.02);
});

test("J3MessageBubble and J3MessageList hydrate from SSR with zero warnings and zero overflow at 1440 px and 412 px", verification({
  component: "j3messagelist",
  category: "rendering",
  states: ["ssr", "hydrated", "responsive-1440", "responsive-412"],
  variants: ["1440px", "412px"],
  note: "Chromium SSR renderToString + client hydration with zero console warnings/errors, plus zero horizontal document overflow at 1440 px and 412 px.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", msg => {
    if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
  });
  page.on("pageerror", err => warnings.push(err.message));

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/chat-messages-ssr.ts").then(() => undefined));
  await expect(page.locator("#ssr-mb")).toBeVisible();
  await expect(page.locator("#ssr-ml")).toBeVisible();
  await page.evaluate(() => window.hydrate());
  expect(await page.evaluate(() => window.ssrHydrated)).toBe(true);
  expect(warnings).toEqual([]);

  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    await fixture(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `zero horizontal overflow at ${width} px`).toBeLessThanOrEqual(0);
  }

  // a2.11: 200% text scale checks box-level overflow on the square actions card & actions footer, not just document width.
  await page.setViewportSize({ width: 412, height: 900 });
  await fixture(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const scaled = await page.evaluate(() => {
    const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    const card = document.querySelector("#mb-square .j3-message-bubble-card");
    const actions = document.querySelector("#mb-square .j3-message-bubble-actions");
    return {
      docOverflow,
      cardOverflow: card ? card.scrollWidth - card.clientWidth : -1,
      actionsOverflow: actions ? actions.scrollWidth - actions.clientWidth : -1,
    };
  });
  expect(scaled.docOverflow, "200% text scale document overflow").toBeLessThanOrEqual(0);
  expect(scaled.cardOverflow, "200% text scale #mb-square card box overflow").toBeLessThanOrEqual(0);
  expect(scaled.actionsOverflow, "200% text scale #mb-square actions footer box overflow").toBeLessThanOrEqual(0);
});

/** A colour token as the browser computes it, optionally mixed with transparent. */
const colour = (root, name, alpha = 100) => root.evaluate((el, [name, alpha]) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = alpha === 100 ? `var(${name})` : `color-mix(in srgb, var(${name}) ${alpha}%, transparent)`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, [name, alpha]);
test("A card in a message keeps the mono font, 8 px of padding and 8 px above it (A531, A533)", verification({
  component: "j3messagebubble", category: "appearance",
  states: ["rest"], variants: ["card"],
  note: "Chromium computed style: a J3Card's title and body in the message text are mono, the message's own words are not; the card has 8 px of padding and an 8 px margin above.",
}), async ({ page }) => {
  const root = await fixture(page);
  const bubble = root.locator("#mb-card");
  const font = locator => locator.evaluate(el => getComputedStyle(el).fontFamily);
  const mono = await font(bubble.locator(".j3-message-bubble-meta"));
  expect(await font(bubble.getByText("Release", { exact: true }))).toBe(mono);
  expect(await font(bubble.getByText("New parts.", { exact: true }))).toBe(mono);
  expect(await font(bubble.locator(".j3-message-bubble-text"))).not.toBe(mono);
  await expect(bubble.locator(".j3-card")).toHaveCSS("padding", "8px");
  await expect(bubble.locator(".j3-card")).toHaveCSS("margin-top", "8px");
  // The same in a chat that stands in a card; a component built on J3Card, such as a viewer, keeps its own margin.
  const inside = root.locator("#mb-card-inside");
  await expect(inside.locator(".own")).toHaveCSS("padding", "8px");
  await expect(inside.locator(".own")).toHaveCSS("margin-top", "8px");
  await expect(inside.locator(".built-on")).toHaveCSS("margin-top", "0px");
});

const strip = ink => `linear-gradient(${ink} 0px, ${ink} 1px, rgba(0, 0, 0, 0) 1px)`;

test("A plain link in J3MessageBubble text draws the shared underline at rest, hovered and pressed", verification({
  component: "j3messagebubble", category: "appearance",
  states: ["rest", "hover", "pressed", "focus-visible", "forced-colors"], variants: ["text-link"],
  note: "Chromium computed style (rule link.text, #723): no text decoration, a one-pixel painted line at 60 % at rest and full on hover and focus, 0.8 opacity while pressed, a 1 px focus ring; a LinkText underline in forced colours.",
}), async ({ page }) => {
  const root = await fixture(page);
  const link = root.locator("#mb-text-link .j3-message-bubble-text a");
  const full = await colour(root, "--color-v5-link"), faint = await colour(root, "--color-v5-link", 60);
  await expect(link).toHaveCSS("color", full);
  await expect(link).toHaveCSS("text-decoration-line", "none");
  await expect(link).toHaveCSS("background-image", strip(faint));
  await link.hover();
  await expect(link).toHaveCSS("background-image", strip(full));
  await expect(link).toHaveCSS("opacity", "1");
  await page.mouse.down();
  await expect(link).toHaveCSS("opacity", "0.8");
  await expect(link).toHaveCSS("text-decoration-line", "none");
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS("background-image", strip(full));
  await expect(link).toHaveCSS("outline-style", "solid");
  await expect(link).toHaveCSS("outline-width", "1px");
  await expect(link).toHaveCSS("outline-color", V5.focus);
  await page.emulateMedia({ forcedColors: "active" });
  await expect(link).toHaveCSS("text-decoration-line", "underline");
  await expect(link).toHaveCSS("background-image", "none");
});

test.describe("J3MessageBubble on a touch device", () => {
  test.use({ viewport: { width: 412, height: 900 }, hasTouch: true, isMobile: true });

  test("J3MessageBubble with only a picture keeps its size while it is sent", verification({
    component: "j3messagebubble", category: "rendering",
    states: ["sending", "sent", "failed", "edited"], variants: ["own", "media-only", "picture-40", "picture-160", "picture-320", "narrow-column", "tight-column", "rtl", "group-label", "forward", "coarse-pointer", "text-80", "text-100", "text-115", "text-130", "text-200"],
    note: "Chromium mobile emulation (A374): at 412 px a bubble with one 40, 160 or 320 px picture has the same width and height while sending as once sent, at all five text sizes, also in a 280 px and a 200 px column and right to left; the forward button stands beside the bubble.",
  }), async ({ page }) => {
    const root = await fixture(page);
    await expectSteadyPictures(page, root);
    await expectWholeWords(root, page);
  });

  test("tapped J3MessageBubble controls keep no hover look", verification({
    component: "j3messagebubble", category: "enhancements",
    states: ["rest", "tapped"], variants: ["forward", "reaction", "lightbox-close", "text-link", "coarse-pointer"],
    note: "Chromium mobile emulation (hasTouch, isMobile; hover: none): each control matches :hover after a tap or under the pointer and still computes its resting colours (rule mobile.layout, #717).",
  }), async ({ page }) => {
    const root = await fixture(page);
    expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(false);
    const looks = ["color", "background-color"];
    for (const selector of ["#mb-rich .j3-message-bubble-forward", "#mb-rich .j3-message-bubble-reaction"]) {
      const control = root.locator(selector).first();
      const rest = await styleOf(control, looks);
      await control.tap();
      expect(await control.evaluate(el => el.matches(":hover")), selector).toBe(true);
      expect(await styleOf(control, looks), selector).toEqual(rest);
    }
    const link = root.locator("#mb-text-link .j3-message-bubble-text a");
    const faint = await colour(root, "--color-v5-link", 60);
    // After touch input the pointer move can finish before Chromium updates
    // :hover. Move once and observe the state before checking the colours.
    await link.hover();
    await expect.poll(() => link.evaluate(el => el.matches(":hover"))).toBe(true);
    await expect(link).toHaveCSS("background-image", strip(faint));
    await root.locator("#mb-media button.j3-message-bubble-media-cell").first().tap();
    const close = root.locator("#mb-media .j3-message-bubble-lightbox-close");
    await expect(close).toBeVisible();
    await close.hover();
    await expect.poll(() => close.evaluate(el => el.matches(":hover"))).toBe(true);
    expect(await styleOf(close, looks)).toEqual({ color: V5.rose, "background-color": V5.canvas });
  });
});
