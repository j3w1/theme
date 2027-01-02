import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  moneyIn: "rgb(130, 217, 160)",
  moneyOut: "rgb(240, 113, 120)",
  moneyNeutral: "rgb(244, 238, 238)",
  moneyNote: "rgb(166, 106, 110)",
  text: "rgb(233, 148, 153)",
  rose: "rgb(233, 148, 153)",
  bright: "rgb(255, 162, 167)",
  gold: "rgb(242, 198, 114)",
  violet: "rgb(217, 166, 255)",
  heading: "rgb(244, 238, 238)",
  line: "rgb(72, 43, 43)",
  hover: "rgb(13, 7, 7)",
  black: "rgb(0, 0, 0)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/money.ts").then(() => undefined));
  const root = page.locator("#money");
  await expect(root.locator("#m-inflow")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) => locator.evaluate((el, properties) => {
  const style = getComputedStyle(el);
  return Object.fromEntries(properties.map(name => [name, style.getPropertyValue(name)]));
}, properties);

const box = locator => locator.evaluate(el => {
  const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
  return { left, top, right, bottom, width, height };
});

test("J3Money renders all four inventory states at v1.38 computed colours, sizes and opacity", verification({
  component: "j3money", category: "appearance",
  states: ["inflow", "outflow", "zero", "disabled"], variants: ["list", "signed"],
  note: "Chromium computed style for all four C3 row 37 inventory states (Inflow, Outflow, Zero/neutral, Disabled 38%) against v1.38 final cascade (A15) and approved v5 money roles. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const props = ["display", "font-size", "line-height", "font-weight", "font-variant-numeric", "color", "opacity"];

  expect(await styleOf(root.locator("#m-inflow"), props)).toEqual({
    display: "flex", "font-size": "14px", "line-height": "18px", "font-weight": "700",
    "font-variant-numeric": "tabular-nums", color: V138.moneyIn, opacity: "1",
  });
  expect(await styleOf(root.locator("#m-outflow"), props)).toEqual({
    display: "flex", "font-size": "14px", "line-height": "18px", "font-weight": "700",
    "font-variant-numeric": "tabular-nums", color: V138.moneyOut, opacity: "1",
  });
  expect(await styleOf(root.locator("#m-zero"), props)).toEqual({
    display: "flex", "font-size": "14px", "line-height": "18px", "font-weight": "700",
    "font-variant-numeric": "tabular-nums", color: V138.moneyNeutral, opacity: "1",
  });
  expect(await styleOf(root.locator("#m-disabled"), props)).toEqual({
    display: "flex", "font-size": "14px", "line-height": "18px", "font-weight": "700",
    "font-variant-numeric": "tabular-nums", color: V138.moneyNote, opacity: "0.38",
  });

  await expect(root.locator("#m-inflow .j3-money-num")).toHaveText("+$1,240.00");
  await expect(root.locator("#m-outflow .j3-money-num")).toHaveText("−$318.50");
  await expect(root.locator("#m-zero .j3-money-num")).toHaveText("$0.00");
  await expect(root.locator("#m-disabled .j3-money-num")).toHaveText("+$120.00");

  // Decimals are 0.72em (10.08px at 14px list size) and 700 weight.
  await expect(root.locator("#m-inflow .j3-money-dec")).toHaveCSS("font-size", "10.08px");
  await expect(root.locator("#m-inflow .j3-money-dec")).toHaveCSS("font-weight", "700");
});

test("J3Money sizes, unit code chip, masked width preservation, hero meta, and 600 ms flash work in Chromium", verification({
  component: "j3money", category: "appearance",
  states: ["row", "list", "card", "hero", "masked", "flash"], variants: ["code", "change", "sparkline", "reduced-motion"],
  note: "Chromium computed values for row/list/card/hero sizes (D-061), unit code chip sizing/frame (VALUE-CENSUS rows 33-36), width-preserving mask, hero change pill + sparkline, and 600 ms change flash skipped under provider motion=reduce.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.locator("#m-row")).toHaveCSS("font-size", "12px");
  await expect(root.locator("#m-row")).toHaveCSS("line-height", "16px");
  await expect(root.locator("#m-card")).toHaveCSS("font-size", "20px");
  await expect(root.locator("#m-card")).toHaveCSS("line-height", "24px");
  await expect(root.locator("#m-hero .j3-money")).toHaveCSS("font-size", "32px");
  await expect(root.locator("#m-hero .j3-money")).toHaveCSS("line-height", "36px");

  // #549: before a unit code or note the scroll box has 1 px of room after the digits, taken from the gap, so nothing moves.
  const room = await root.evaluate(el => ["#m-list-code", "#m-tint", "#m-row"].map(id => {
    const own = el.querySelector(id), val = own.querySelector(".j3-money-val"), next = val.nextElementSibling;
    const box = val.getBoundingClientRect(), num = val.querySelector(".j3-money-num").getBoundingClientRect();
    const gap = next && next.getBoundingClientRect().left - num.right - parseFloat(getComputedStyle(next).marginInlineStart);
    return { id, after: Math.round((box.right - num.right) * 10) / 10, scroll: val.scrollWidth - val.clientWidth,
      moved: next ? Math.round((gap - parseFloat(getComputedStyle(own).columnGap)) * 10) / 10 : 0 };
  }));
  expect(room).toEqual([
    { id: "#m-list-code", after: 1, scroll: 0, moved: 0 }, { id: "#m-tint", after: 1, scroll: 0, moved: 0 },
    { id: "#m-row", after: 0, scroll: 0, moved: 0 },
  ]);
  // The room never reaches a parent: an amount flush with the end of an unpadded scroller adds no sideways scroll.
  const flush = await root.evaluate(el => ["ltr", "rtl"].flatMap(dir => ["#m-row", "#m-list-code", "#m-tint", "#m-masked"].map(id => {
    const wrap = document.createElement("div");
    wrap.dir = dir;
    wrap.style.cssText = "width: 300px; padding: 0; overflow: auto; display: flex; justify-content: flex-end";
    wrap.append(el.querySelector(id).cloneNode(true));
    el.append(wrap);
    const over = wrap.scrollWidth - wrap.clientWidth;
    wrap.remove();
    return over;
  })));
  expect(flush).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  // The room is elastic: in a column that shrinks to the digits, or is a fraction wider, it gives way and nothing scrolls.
  const tight = await root.evaluate(el => ["#m-list-code", "#m-tint"].flatMap(id => {
    const digits = el.querySelector(`${id} .j3-money-num`).getBoundingClientRect().width;
    return ["min-content", "table", `${digits}px`, `${digits + 0.5}px`].flatMap(width => ["ltr", "rtl"].map(dir => {
      const wrap = document.createElement("div");
      wrap.dir = dir;
      wrap.innerHTML = width === "table" ? '<table style="border-collapse: collapse"><tr><td style="width: 1px; padding: 0"></td></tr></table>'
        : `<div style="width: ${width}"></div>`;
      const cell = wrap.querySelector("td") ?? wrap.firstChild;
      const copy = cell.appendChild(el.querySelector(id).cloneNode(true));
      copy.style.paddingInline = "0";
      el.append(wrap);
      const val = copy.querySelector(".j3-money-val");
      const over = [val.scrollWidth - val.clientWidth, cell.scrollWidth - cell.clientWidth];
      wrap.remove();
      return `${id} ${width === "table" ? "table" : width === "min-content" ? width : "fixed"} ${dir} ${over}`;
    }));
  }));
  expect(tight.filter(line => !line.endsWith(" 0,0"))).toEqual([]);
  expect(tight).toHaveLength(16);
  // #580: room before the first character is off unless a container turns it on.
  expect(await root.locator("#m-list-code").evaluate(el =>
    el.querySelector(".j3-money-num").getBoundingClientRect().left - el.querySelector(".j3-money-val").getBoundingClientRect().left)).toBe(0);
  // The root clips nothing, so the focus ring of an amount that scrolls keeps all four sides.
  await expect(root.locator("#m-list-code")).toHaveCSS("overflow", "visible");

  // Baseline alignment: normal-width J3Money with note keeps exact single-line baseline alignment (matches overflow:visible with zero shift).
  const baselineDelta = await root.locator("#m-tint").evaluate(el => {
    const val = el.querySelector(".j3-money-val");
    const intEl = el.querySelector(".j3-money-int");
    const noteEl = el.querySelector(".j3-money-note");
    const withAuto = {
      rootH: el.getBoundingClientRect().height,
      intTop: intEl.getBoundingClientRect().top,
      noteTop: noteEl.getBoundingClientRect().top,
    };
    val.style.overflowX = "visible";
    val.style.overflowY = "visible";
    const withVisible = {
      rootH: el.getBoundingClientRect().height,
      intTop: intEl.getBoundingClientRect().top,
      noteTop: noteEl.getBoundingClientRect().top,
    };
    val.style.overflowX = "";
    val.style.overflowY = "";
    return { withAuto, withVisible };
  });
  expect(baselineDelta.withAuto).toEqual(baselineDelta.withVisible);

  // Unit code chip on list and hero.
  const listChip = root.locator("#m-list-code .j3-money-code");
  await expect(listChip).toHaveText("USD");
  await expect(listChip).toHaveCSS("border-top-width", "1px");
  await expect(listChip).toHaveCSS("border-top-color", V138.line);
  await expect(listChip).toHaveCSS("color", V138.text);
  await expect(listChip).toHaveCSS("background-color", V138.black);

  // Hero has change pill and sparkline.
  await expect(root.locator("#m-hero .j3-change-pill .j3-change-pill-text")).toHaveText("¥1,240.00 (2.40%)");
  await expect(root.locator("#m-hero .j3-mini-spark")).toBeVisible();

  // Masked preserves exact width of unmasked equivalent.
  const maskedBox = await box(root.locator("#m-masked"));
  const unmaskedBox = await box(root.locator("#m-unmasked"));
  expect(Math.abs(maskedBox.width - unmaskedBox.width)).toBeLessThanOrEqual(0.5);
  await expect(root.locator("#m-masked .j3-money-num")).toHaveCSS("visibility", "hidden");
  await expect(root.locator("#m-masked .j3-money-mask")).toHaveText("••••");

  // PEN uses S/ symbol.
  await expect(root.locator("#m-pen .j3-money-sym")).toHaveText("S/");

  // Flash applies on amount change and skips under provider motion="reduce".
  await page.evaluate(() => {
    window.setLiveAmount(250);
    window.setReducedAmount(250);
  });
  await expect(root.locator("#m-live")).toHaveClass(/j3-money--flash-up/);
  await expect(root.locator("#m-reduced")).not.toHaveClass(/j3-money--flash-up/);
});

test("J3CurrencyCoin renders all three inventory states and stays fixed-pixel under 2x text scaling (A16)", verification({
  component: "j3currencycoin", category: "appearance",
  states: ["single", "pair", "code-fallback"], variants: ["24px", "32px", "text-scale-2x"],
  note: "Chromium computed geometry and colours for C3 row 38 inventory states (Single USD 24px, Pair USD/CNY 24px, Code fallback XTS/XXX 32px), verifying circular 1:1 marks, -4px pair overlap with 2px canvas cut ring, and fixed-pixel sprite invariance under 200% root text scaling per C3-04 slice ruling and A16.",
}), async ({ page }) => {
  const root = await fixture(page);
  const usd = root.locator("#c-usd .j3-currency-coin-mark");
  expect(await styleOf(usd, ["width", "height", "font-size", "border-top-left-radius", "border-top-width", "color"])).toEqual({
    width: "24px", height: "24px", "font-size": "13px", "border-top-left-radius": "50%", "border-top-width": "1px", color: V138.heading,
  });

  // Pair: base coin has z-index 1 and 2px canvas box-shadow; quote overlaps by -4px.
  const pairBase = root.locator("#c-pair .j3-currency-coin-mark").nth(0);
  const pairQuote = root.locator("#c-pair .j3-currency-coin-mark").nth(1);
  await expect(pairBase).toHaveCSS("z-index", "1");
  await expect(pairBase).toHaveCSS("box-shadow", "rgb(0, 0, 0) 0px 0px 0px 2px");
  await expect(pairQuote).toHaveCSS("margin-inline-start", "-4px");
  await expect(pairQuote).toHaveCSS("color", V138.gold);
  expect((await box(root.locator("#c-pair"))).width).toBe(44);

  // Code fallback XTS / XXX at 32px.
  const fb0 = root.locator("#c-fallback .j3-currency-coin-mark").nth(0);
  const fb1 = root.locator("#c-fallback .j3-currency-coin-mark").nth(1);
  await expect(fb0).toHaveText("XTS");
  await expect(fb1).toHaveText("XXX");
  await expect(fb0).toHaveCSS("width", "32px");
  await expect(fb0).toHaveCSS("height", "32px");
  await expect(fb0).toHaveCSS("font-size", "12px");
  await expect(fb0).toHaveCSS("color", V138.rose);

  // Scale root font-size to 200%: coins stay fixed-pixel sprites (A16 / C3-04 slice ruling).
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  await expect(usd).toHaveCSS("width", "24px");
  await expect(usd).toHaveCSS("height", "24px");
  await expect(usd).toHaveCSS("font-size", "13px");
  await expect(pairQuote).toHaveCSS("margin-inline-start", "-4px");
  await expect(fb0).toHaveCSS("width", "32px");
  await expect(fb0).toHaveCSS("font-size", "12px");
});

test("J3Money and J3CurrencyCoin have zero horizontal overflow at 1440 px and 412 px", verification({
  component: "j3money", category: "reflow",
  states: ["default"], variants: ["1440px", "412px"],
  note: "Chromium document scrollWidth <= clientWidth check at 1440px desktop and 412px phone viewports covering both J3Money (including hero with change pill and sparkline) and J3CurrencyCoin.",
}), async ({ page }) => {
  await fixture(page);
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `viewport ${width}px`).toBeLessThanOrEqual(0);
  }
});

test("the shared first-paint privacy guard hides opt-in text and ARIA without moving layout", verification({
  component: "j3money", category: "rendering",
  states: ["clear", "session privacy", "privacy resolved"], variants: ["shared stylesheet"],
  note: "Chromium checks the opt-in marker using unhydrated example markup and a simulated hydration-state transition. It checks the accessibility tree, computed visibility and exact rects.",
}), async ({ page }) => {
  await fixture(page);
  await page.evaluate(() => {
    document.documentElement.dataset.j3Privacy = "1";
    const region = document.createElement("section");
    region.id = "privacy-guard";
    region.innerHTML = `
      <button type="button" class="j3-private-until-hydrated" aria-label="April cash flow 640">640</button>
      <button type="button">May cash flow</button>
    `;
    document.body.appendChild(region);
  });
  const region = page.locator("#privacy-guard");
  const period = region.locator(".j3-private-until-hydrated");
  await expect(period).toHaveCSS("visibility", "hidden");
  await expect(region.getByRole("button", { name: "April cash flow 640", exact: true })).toHaveCount(0);
  await expect(region.getByRole("button", { name: "May cash flow", exact: true })).toBeVisible();
  const maskedBox = await box(period);

  await page.evaluate(() => { delete document.documentElement.dataset.j3Privacy; });
  await expect(region.getByRole("button", { name: "April cash flow 640", exact: true })).toBeVisible();
  expect(await box(period)).toEqual(maskedBox);

  await period.evaluate((element) => {
    document.documentElement.dataset.j3Privacy = "1";
    element.textContent = "••••";
    element.setAttribute("aria-label", "April cash flow, amounts hidden");
    element.dataset.j3Hydrated = "1";
  });
  await expect(region.getByRole("button", { name: "April cash flow, amounts hidden", exact: true })).toBeVisible();
  expect(await region.ariaSnapshot()).not.toContain("640");
});

test("#580: containers that give an amount room before its first character move nothing and gain no scroll or tab stop", verification({
  component: "j3money", category: "appearance",
  states: ["inflow", "outflow"], variants: ["document-card", "asset-row", "rtl", "narrow", "text-200"],
  note: "Chromium boxes, scroll ranges and Tab order of J3DocumentCard and J3AssetRow in unpadded scrollers, compared with the room switched off.",
}), async ({ page }) => {
  // A fresh page per version: switching the styles in place can leave stale scrollbars behind.
  const load = async (text, off) => {
    await page.goto("/tests/browser/harness.html");
    await page.addStyleTag({ content: `:root { font-size: ${text} !important; }${off ? " .j3-doc-card-amount.j3-doc-card-amount, .j3-asset-row > .j3-asset-val.j3-asset-val { --j3-money-start-room: 0px !important; }" : ""}` });
    await page.evaluate(() => import("/tests/browser/money-room.ts").then(() => undefined));
    await expect(page.locator("#money-room .j3-money")).toHaveCount(72);
    await expect(page.locator("#money-room .j3-doc-card--list")).toHaveCount(12);
  };
  const read = () => page.locator("#money-room .room").evaluateAll(rooms => rooms.map(room => {
    const at = room.getBoundingClientRect(), all = [room, ...room.querySelectorAll("*")];
    const num = room.querySelector(".j3-money-num").getBoundingClientRect(), val = room.querySelector(".j3-money-val").getBoundingClientRect();
    const start = room.dir === "ltr" ? num.left - val.left : val.right - num.right;
    return { name: room.dataset.name, room: Math.round(start * 10) / 10,
      // An amount's own box: only whether it scrolls, since one that is 0 px wide already scrolls through all its digits.
      scroll: all.filter(el => /auto|scroll/.test(getComputedStyle(el).overflow)).map(el => el.matches(".j3-money-val")
        ? el.scrollWidth > el.clientWidth : [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]),
      boxes: [room, ...room.querySelectorAll(".j3-money, .j3-money-num, .j3-money-code, .j3-change-pill")].map(el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return [x - at.x, y - at.y, width, height].map(n => Math.round(n * 10) / 10);
      }) };
  }));
  const stops = async () => {
    await page.evaluate(() => { document.activeElement?.blur(); getSelection()?.removeAllRanges(); });
    const seen = [];
    for (let i = 0; i < 300; i += 1) {
      await page.keyboard.press("Tab");
      const name = await page.evaluate(() => document.activeElement?.closest("#money-room") && `${document.activeElement.closest(".room")?.dataset.name} ${document.activeElement.className}`);
      if (!name || seen.includes(name)) break;
      seen.push(name);
    }
    return seen;
  };
  for (const text of ["100%", "200%"]) {
    await load(text, false);
    const on = await read(), onStops = await stops();
    await load(text, true);
    const off = await read(), offStops = await stops();
    expect(on.map(item => item.room)).toEqual(Array(72).fill(1));
    expect(off.map(item => item.room)).toEqual(Array(72).fill(0));
    expect(on.map(({ room, ...rest }) => rest)).toEqual(off.map(({ room, ...rest }) => rest));
    expect(onStops.length).toBeGreaterThan(12);
    expect(onStops).toEqual(offStops);
  }
});

test("#598: room after the last digit, where a container turns it on, moves nothing and gains no scroll or tab stop", verification({
  component: "j3money", category: "appearance",
  states: ["inflow", "outflow", "masked"], variants: ["wrapped-totals", "rtl", "narrow", "text-200"],
  note: "Chromium boxes, scroll ranges and Tab order of amounts with nothing after them in a container with 1 px of space, compared with the room switched off.",
}), async ({ page }) => {
  const load = async (text, room) => {
    await page.goto("/tests/browser/harness.html");
    await page.addStyleTag({ content: `:root { font-size: ${text} !important; } .pad { --j3-money-start-room: ${room}; --j3-money-end-room: ${room}; }` });
    await page.evaluate(() => import("/tests/browser/money-end-room.ts").then(() => undefined));
    await expect(page.locator("#money-end-room .room")).toHaveCount(128);
  };
  const read = () => page.locator("#money-end-room .room").evaluateAll(rooms => rooms.map(room => {
    const at = room.getBoundingClientRect(), round = n => Math.round(n * 10) / 10;
    const num = room.querySelector(".j3-money-num").getBoundingClientRect(), val = room.querySelector(".j3-money-val").getBoundingClientRect();
    return { name: room.dataset.name, room: [round(num.left - val.left), round(val.right - num.right)],
      // An amount's own box: only whether it scrolls, since one that is 0 px wide already scrolls through all its digits.
      scroll: [room, ...room.querySelectorAll("*")].filter(el => /auto|scroll/.test(getComputedStyle(el).overflow)).map(el => el.matches(".j3-money-val")
        ? el.scrollWidth > el.clientWidth : [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]),
      boxes: [room, ...room.querySelectorAll(".j3-money, .j3-money-num, .j3-money-mask")].map(el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return [x - at.x, y - at.y, width, height].map(round);
      }) };
  }));
  const stops = async () => {
    const seen = [];
    for (let i = 0; i < 300; i += 1) {
      await page.keyboard.press("Tab");
      const name = await page.evaluate(() => document.activeElement?.closest("#money-end-room")
        && `${[...document.querySelectorAll("#money-end-room *")].indexOf(document.activeElement)} ${document.activeElement.className}`);
      if (!name || seen.includes(name)) break;
      seen.push(name);
    }
    return seen;
  };
  for (const text of ["100%", "200%"]) {
    await load(text, "1px");
    const on = await read(), onStops = await stops();
    await load(text, "0px");
    const off = await read(), offStops = await stops();
    const fits = item => item.name.endsWith("max-content") && !item.name.startsWith("masked");
    expect(on.filter(fits).map(item => item.room)).toEqual(Array(24).fill([1, 1]));
    expect(off.filter(fits).map(item => item.room)).toEqual(Array(24).fill([0, 0]));
    expect(on.map(({ room, ...rest }) => rest)).toEqual(off.map(({ room, ...rest }) => rest));
    expect(offStops.length, "tab stops reached").toBeGreaterThan(12);
    expect(onStops).toEqual(offStops);
  }
});

test("#598: the room J3FxConverter, J3CashFlow and J3BalanceHero give their amounts moves nothing and gains no scroll or tab stop", verification({
  component: "j3money", category: "appearance",
  states: ["inflow", "outflow"], variants: ["converter", "cash-flow", "balance-hero", "wrapped", "rtl", "narrow", "text-200"],
  note: "Chromium boxes, scroll ranges and Tab order of the converter, the cash flow card and the balance hero, compared with the room switched off.",
}), async ({ page }) => {
  const load = async (text, off) => {
    await page.goto("/tests/browser/harness.html");
    await page.addStyleTag({ content: `:root { font-size: ${text} !important; }${off ? " .j3-fxc-result-val, .j3-fxc-fee, .j3-cash-flow-totals, .j3-cash-flow-inspect, .j3-balance-hero-approx { --j3-money-start-room: 0px !important; --j3-money-end-room: 0px !important; }" : ""}` });
    await page.evaluate(() => import("/tests/browser/money-container-room.ts").then(() => undefined));
    await expect(page.locator("#money-container-room .j3-money")).toHaveCount(72);
    // Point at a period in every cash flow card, so its readout with two more amounts shows.
    await page.locator("#money-container-room .j3-cash-flow").evaluateAll(cards => cards.forEach(card => card.querySelector(".j3-cash-flow-col").dispatchEvent(new PointerEvent("pointerenter"))));
    await expect(page.locator("#money-container-room .j3-cash-flow-inspect .j3-money")).toHaveCount(16);
  };
  const read = () => page.locator("#money-container-room .room").evaluateAll(rooms => rooms.map(room => {
    const at = room.getBoundingClientRect(), round = n => Math.round(n * 10) / 10;
    // [start, end] of each amount. A unit code follows the converted result, the net total and both hero amounts, so those have 1 px at the end either way (#549).
    const edges = [...room.querySelectorAll(".j3-money-val")].map(el => {
      const val = el.getBoundingClientRect(), num = el.querySelector(".j3-money-num").getBoundingClientRect();
      const sides = [round(num.left - val.left), round(val.right - num.right)];
      return room.dir === "ltr" ? sides : sides.reverse();
    });
    return { name: room.dataset.name, edges,
      scroll: [room, ...room.querySelectorAll("*")].filter(el => /auto|scroll/.test(getComputedStyle(el).overflow)).map(el => el.matches(".j3-money-val")
        ? el.scrollWidth > el.clientWidth : [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]),
      boxes: [room, ...room.querySelectorAll(".j3-fx-converter, .j3-cash-flow, button, .j3-fxc-fee, .j3-cash-flow-tot, .j3-cash-flow-inspect, .j3-balance-hero, .j3-balance-hero-approx, .j3-money, .j3-money-num, .j3-money-code")].map(el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return [x - at.x, y - at.y, width, height].map(round);
      }) };
  }));
  const stops = async () => {
    const seen = [];
    for (let i = 0; i < 300; i += 1) {
      await page.keyboard.press("Tab");
      const name = await page.evaluate(() => document.activeElement?.closest("#money-container-room")
        && `${[...document.querySelectorAll("#money-container-room *")].indexOf(document.activeElement)} ${document.activeElement.className}`);
      if (!name || seen.includes(name)) break;
      seen.push(name);
    }
    return seen;
  };
  for (const text of ["100%", "200%"]) {
    await load(text, false);
    const on = await read(), onStops = await stops();
    await load(text, true);
    const off = await read(), offStops = await stops();
    const wide = item => item.name.startsWith("converter ") && item.name.endsWith("480px"), flow = item => item.name.startsWith("cash-flow ") && item.name.endsWith("480px");
    // Only the approximate row, the second amount, has the room.
    const approx = item => item.name.startsWith("hero ") && item.name.endsWith("480px");
    expect(on.filter(approx).map(item => item.edges[1])).toEqual(Array(2).fill([1, 1]));
    expect(off.filter(approx).map(item => item.edges[1])).toEqual(Array(2).fill([0, 1]));
    expect(on.filter(approx).map(item => item.edges[0])).toEqual(off.filter(approx).map(item => item.edges[0]));
    expect(on.filter(wide).map(item => item.edges)).toEqual(Array(2).fill([[1, 1], [1, 1]]));
    expect(off.filter(wide).map(item => item.edges)).toEqual(Array(2).fill([[0, 1], [0, 0]]));
    expect(on.filter(flow).map(item => item.edges)).toEqual(Array(2).fill([[1, 1], [1, 1], [1, 1], [1, 1], [1, 1]]));
    expect(off.filter(flow).map(item => item.edges)).toEqual(Array(2).fill([[0, 0], [0, 0], [0, 1], [0, 0], [0, 0]]));
    expect(on.map(({ edges, ...rest }) => rest)).toEqual(off.map(({ edges, ...rest }) => rest));
    expect(offStops.length, "tab stops reached").toBeGreaterThan(16);
    expect(onStops).toEqual(offStops);
  }
});

test("#598: J3CashFlow's totals stay inside a card narrower than they are, with the label whole", verification({
  component: "j3cashflow", category: "appearance",
  states: ["populated"], variants: ["narrow", "rtl", "text-200"],
  note: "Chromium boxes and scroll ranges of the totals with the card content at 64, 80 and 91 px, with the edge room on and off, and Tab order at a normal width (Analyst A268).",
}), async ({ page }) => {
  const load = async (text, off) => {
    await page.goto("/tests/browser/harness.html");
    await page.addStyleTag({ content: `:root { font-size: ${text} !important; }${off ? " .j3-cash-flow-totals { --j3-money-start-room: 0px !important; --j3-money-end-room: 0px !important; }" : ""}` });
    await page.evaluate(() => import("/tests/browser/money-totals.ts").then(() => undefined));
    await expect(page.locator("#money-totals .j3-money")).toHaveCount(24);
  };
  const read = () => page.locator("#money-totals .room").evaluateAll(rooms => rooms.map(room => {
    const round = n => Math.round(n * 10) / 10, card = room.querySelector(".j3-cash-flow"), head = room.querySelector(".j3-cash-flow-head").getBoundingClientRect();
    return { name: room.dataset.name, content: round(head.width),
      totals: [...room.querySelectorAll(".j3-cash-flow-tot")].map(tot => {
        const range = document.createRange();
        range.selectNodeContents(tot.querySelector("small"));
        return { lines: new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size,
          // The total, its label and its amount stay inside the card; only a unit code may stick out.
          inside: [tot, tot.querySelector("small"), tot.querySelector(".j3-money")].map(el => el.getBoundingClientRect()).every(rect => rect.left >= head.left - 0.1 && rect.right <= head.right + 0.1),
          codeTooWide: [...tot.querySelectorAll(".j3-money-code")].some(code => tot.querySelector("small").getBoundingClientRect().width + parseFloat(getComputedStyle(tot).columnGap) + code.scrollWidth > head.width) };
      }),
      scroll: [room.scrollWidth - room.clientWidth, card.scrollWidth - card.clientWidth],
      boxes: [...room.querySelectorAll(".j3-cash-flow-tot, .j3-cash-flow-tot > small, .j3-money, .j3-money-num, .j3-money-code")].map(el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return [x - head.x, y - head.y, width, height].map(round);
      }) };
  }));
  for (const text of ["100%", "200%"]) {
    await load(text, true);
    const off = await read();
    await load(text, false);
    const on = await read();
    expect(on.map(item => item.content)).toEqual([64, 80, 91, 480, 64, 80, 91, 480]);
    expect(on.filter(item => item.totals.length !== 3 || item.totals.some(tot => tot.lines !== 1 || !tot.inside)).map(({ name, totals }) => ({ name, totals }))).toEqual([]);
    // One accepted exception (Analyst A269): at 64 px and 200 % text the net total's label, gap and unit code are wider than the card.
    const scrolling = on.filter(item => item.scroll.some(Boolean));
    expect(scrolling.map(item => item.name)).toEqual(text === "200%" ? ["ltr 64", "rtl 64"] : []);
    expect(scrolling.filter(item => !item.totals[2].codeTooWide)).toEqual([]);
    expect(on).toEqual(off);
    // At a normal width nothing scrolls, so the period is the only stop: no amount takes one.
    for (const dir of ["ltr", "rtl"]) {
      const room = page.locator(`#money-totals .room[data-name="${dir} 480"]`), stops = [];
      await room.evaluate(el => { el.tabIndex = -1; el.focus(); });
      for (let i = 0; i < 10; i += 1) {
        await page.keyboard.press("Tab");
        const stop = await room.evaluate(el => el.contains(document.activeElement) ? document.activeElement.classList[0] : null);
        if (!stop) break;
        stops.push(stop);
      }
      expect(stops).toEqual(["j3-cash-flow-col"]);
    }
  }
});

test("#587: the room J3Ledger, J3Reconcile and J3StatList give their amounts moves nothing and gains no scroll or tab stop", verification({
  component: "j3money", category: "appearance",
  states: ["inflow", "outflow"], variants: ["ledger", "reconcile", "stat-list", "wrapped", "rtl", "narrow", "text-200"],
  note: "Chromium boxes, scroll ranges and Tab order of the three components at four widths, compared with the room switched off.",
}), async ({ page }) => {
  const load = async (text, off) => {
    await page.goto("/tests/browser/harness.html");
    await page.addStyleTag({ content: `:root { font-size: ${text} !important; }${off ? " .j3-ledger-day-head, .j3-ledger-end, .j3-reconcile-amt, .j3-reconcile-diff, .j3-sl-v { --j3-money-start-room: 0px !important; --j3-money-end-room: 0px !important; }" : ""}` });
    await page.evaluate(() => import("/tests/browser/money-list-room.ts").then(() => undefined));
    await expect(page.locator("#money-list-room .room")).toHaveCount(24);
    await expect(page.locator("#money-list-room .j3-money").first()).toBeVisible();
  };
  const read = () => page.locator("#money-list-room .room").evaluateAll(rooms => rooms.map(room => {
    const at = room.getBoundingClientRect(), round = n => Math.round(n * 10) / 10;
    // [start, end] of each amount that has the room and no unit code after it; a code always gives 1 px at the end (#549).
    const edges = [...room.querySelectorAll(".j3-ledger-day-head .j3-money, .j3-ledger-end .j3-money, .j3-reconcile-diff .j3-money, .j3-sl-v .j3-money")]
      .filter(el => !el.querySelector(".j3-money-code")).map(el => {
        const val = el.querySelector(".j3-money-val").getBoundingClientRect(), num = el.querySelector(".j3-money-num").getBoundingClientRect();
        const sides = [round(num.left - val.left), round(val.right - num.right)];
        return room.dir === "ltr" ? sides : sides.reverse();
      });
    // The start of J3Reconcile's two main amounts, which always show their code.
    const starts = [...room.querySelectorAll(".j3-reconcile-amt .j3-money")].map(el => {
      const val = el.querySelector(".j3-money-val").getBoundingClientRect(), num = el.querySelector(".j3-money-num").getBoundingClientRect();
      return round(room.dir === "ltr" ? num.left - val.left : val.right - num.right);
    });
    return { name: room.dataset.name, edges, starts,
      scroll: [room, ...room.querySelectorAll("*")].filter(el => /auto|scroll/.test(getComputedStyle(el).overflow)).map(el => el.matches(".j3-money-val")
        ? el.scrollWidth > el.clientWidth : [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]),
      boxes: [...room.querySelectorAll("*")].filter(el => !el.closest("svg") && !el.matches(".j3-money-val, .j3-money-sr")).map(el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return [x - at.x, y - at.y, width, height].map(round);
      }) };
  }));
  const stops = async () => {
    const seen = [];
    for (let i = 0; i < 400; i += 1) {
      await page.keyboard.press("Tab");
      const name = await page.evaluate(() => document.activeElement?.closest("#money-list-room")
        && `${[...document.querySelectorAll("#money-list-room *")].indexOf(document.activeElement)} ${document.activeElement.className}`);
      if (!name || seen.includes(name)) break;
      seen.push(name);
    }
    return seen;
  };
  for (const text of ["100%", "200%"]) {
    await load(text, false);
    const on = await read(), onStops = await stops();
    await load(text, true);
    const off = await read(), offStops = await stops();
    // Stacked cards (viewport 720 px and narrower) keep the end of Diff cut: nothing guarantees a free pixel there.
    const diff = [1, page.viewportSize().width > 720 ? 1 : 0];
    for (const [name, room] of [["ledger", [1, 1]], ["reconcile", diff], ["statlist", [1, 1]]]) {
      const wide = item => item.name.startsWith(`${name} `) && item.name.endsWith("700px");
      const seen = on.filter(wide).flatMap(item => item.edges), without = off.filter(wide).flatMap(item => item.edges);
      expect(seen.length, `${name} amounts measured`).toBeGreaterThan(1);
      expect(seen, name).toEqual(seen.map(() => room));
      expect(without, name).toEqual(without.map(() => [0, 0]));
    }
    const starts = items => items.filter(item => item.name.startsWith("reconcile ")).map(item => item.starts);
    expect(starts(on)).toEqual(Array(8).fill([1, 1]));
    expect(starts(off)).toEqual(Array(8).fill([0, 0]));
    const still = items => items.map(({ name, scroll, boxes }) => ({ name, scroll, boxes }));
    expect(still(on)).toEqual(still(off));
    expect(offStops.length, "tab stops reached").toBeGreaterThan(8);
    expect(onStops).toEqual(offStops);
  }
});

test("#664: J3CashFlow keeps the focus and its period readout while Tab moves through a narrow card, and the edge room does not move the readout", verification({
  component: "j3cashflow", category: "keyboard",
  states: ["populated"], variants: ["narrow", "rtl", "text-200"],
  note: "Chromium Tab and Shift+Tab from a period through the readout's scrolling amounts with the card content at 64 px, the events of a pointer leave and of another window taking the focus, and the open readout's boxes and scroll ranges with the edge room on and off.",
}), async ({ page }) => {
  const load = async (text, off) => {
    await page.goto("/tests/browser/harness.html");
    await page.addStyleTag({ content: `:root { font-size: ${text} !important; }${off ? " .j3-cash-flow-inspect { --j3-money-start-room: 0px !important; --j3-money-end-room: 0px !important; }" : ""}` });
    await page.evaluate(() => import("/tests/browser/money-totals.ts").then(() => undefined));
    await expect(page.locator("#money-totals .j3-money")).toHaveCount(24);
  };
  // Only an amount wider than the card scrolls and takes the focus: the first one at 100 % text, both at 200 %.
  for (const [text, dir, amounts] of [["100%", "ltr", 1], ["100%", "rtl", 1], ["200%", "ltr", 2], ["200%", "rtl", 2]]) {
    await load(text, false);
    const room = page.locator(`#money-totals .room[data-name="${dir} 64"]`), readout = room.locator(".j3-cash-flow-inspect");
    // Where the focus is: the period, one of the readout's amounts, elsewhere in the card, outside it, or lost.
    const at = () => room.evaluate(el => {
      const active = document.activeElement;
      if (!active || active === document.body) return "lost";
      if (active.matches(".j3-cash-flow-col") && el.contains(active)) return "period";
      const amount = [...el.querySelectorAll(".j3-cash-flow-inspect .j3-money-val")].indexOf(active);
      return amount >= 0 ? `amount ${amount + 1}` : el.contains(active) ? "card" : "outside";
    });
    const press = async key => { await page.keyboard.press(key); return [await at(), await readout.count()]; };
    await room.locator(".j3-cash-flow-col").focus();
    await expect(readout.locator(".j3-money")).toHaveCount(2);
    for (let n = 1; n <= amounts; n += 1) expect(await press("Tab")).toEqual([`amount ${n}`, 1]);
    // The pointer leaving the period does not take the readout away from the focus.
    await room.locator(".j3-cash-flow-col").dispatchEvent("pointerleave");
    expect([await at(), await readout.count()]).toEqual([`amount ${amounts}`, 1]);
    // Another window or tab taking the focus sends focusout without a target, and the amount stays the active element.
    await room.evaluate(() => document.activeElement.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    expect([await at(), await readout.count()]).toEqual([`amount ${amounts}`, 1]);
    for (let n = amounts - 1; n >= 1; n -= 1) expect(await press("Shift+Tab")).toEqual([`amount ${n}`, 1]);
    expect(await press("Shift+Tab")).toEqual(["period", 1]);
    expect(await press("Shift+Tab")).toEqual(["card", 0]);
    expect(await press("Tab")).toEqual(["period", 1]);
    // Leaving from the last amount closes the readout. The last card has nothing after it, so put a button there.
    await room.evaluate(el => el.after(Object.assign(document.createElement("button"), { textContent: "after" })));
    for (let n = 1; n <= amounts; n += 1) expect(await press("Tab")).toEqual([`amount ${n}`, 1]);
    expect(await press("Tab")).toEqual(["outside", 0]);
    // Dropping the focus without a new target closes it too.
    expect(await press("Shift+Tab")).toEqual(["period", 1]);
    expect(await press("Tab")).toEqual(["amount 1", 1]);
    await room.evaluate(() => document.activeElement.blur());
    expect([await at(), await readout.count()]).toEqual(["lost", 0]);
  }
  const read = () => page.locator("#money-totals .room").evaluateAll(rooms => rooms.map(room => {
    const from = room.getBoundingClientRect(), card = room.querySelector(".j3-cash-flow");
    return { name: room.dataset.name, scroll: [room.scrollWidth - room.clientWidth, card.scrollWidth - card.clientWidth],
      boxes: [...room.querySelectorAll(".j3-cash-flow-inspect, .j3-cash-flow-inspect :is(.j3-money, .j3-money-val, .j3-money-num)")].map(el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return [x - from.x, y - from.y, width, height].map(n => Math.round(n * 10) / 10);
      }) };
  }));
  for (const text of ["100%", "200%"]) {
    const seen = [];
    for (const off of [false, true]) {
      await load(text, off);
      await page.locator("#money-totals .j3-cash-flow-col").evaluateAll(cols => cols.forEach(col => col.dispatchEvent(new PointerEvent("pointerenter"))));
      await expect(page.locator("#money-totals .j3-cash-flow-inspect .j3-money")).toHaveCount(16);
      seen.push(await read());
    }
    // The amount's own scroll box and digits may take the room; the readout and the amount as a whole may not move.
    const outer = items => items.map(({ boxes, ...rest }) => ({ ...rest, boxes: boxes.filter((_, i) => i === 0 || i % 3 === 1) }));
    expect(seen[0].map(item => item.boxes.length)).toEqual(Array(8).fill(7));
    expect(outer(seen[0])).toEqual(outer(seen[1]));
  }
});

test("server-rendered J3Money and J3CurrencyCoin hydrate in Chromium with zero mismatch warnings", verification({
  component: "j3money", category: "rendering",
  states: ["inflow", "hero", "pair"], variants: ["ssr", "hydration"],
  note: "Chromium SSR renderToString followed by createSSRApp client hydration for J3Money (inflow + hero) and J3CurrencyCoin (pair), asserting zero Vue hydration mismatch warnings.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", message => { if (["warning", "error"].includes(message.type())) warnings.push(message.text()); });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/money-ssr.ts").then(() => undefined));
  await expect(page.locator("#ssr-inflow .j3-money-num")).toHaveText("+$1,240.00");
  await expect(page.locator("#ssr-coin")).toHaveAttribute("aria-label", "USD to CNY currency pair");
  await page.evaluate(() => window.hydrate());
  await page.waitForFunction(() => window.ssrHydrated === true);
  await expect(page.locator("#ssr-hero .j3-change-pill .j3-change-pill-text")).toHaveText("¥1,240.00 (2.40%)");
  expect(warnings.filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
});

test("a2.1/a4.1/a6.2/a6.3 (#312): SSR + independent client hydration with J3_PRIVACY_KEY, sessionStorage j3-privacy=1, and pre-hydration guard", verification({
  component: "j3money", category: "rendering",
  states: ["masked", "hero"], variants: ["ssr", "hydration", "session-privacy", "injected-privacy", "scoped-unmasked"],
  note: "Chromium SSR renderToString + delayed client hydration proving (a) independent server-without-storage HTML + client-only sessionStorage j3-privacy=1 with data-j3-privacy=1 pre-hydration guard hides clear digits, spoken text and hero change pill before hydration and hydrates with zero Vue mismatch warnings into masked state; (b) exported J3_PRIVACY_KEY=ref(true) masks server HTML, keeps its 'masked amount' spoken text accessible even when html[data-j3-privacy=1] is set pre-hydration, and hydrates cleanly with zero mismatches and zero hero change pill; and (c) scoped J3_PRIVACY_KEY=ref(false) stamps data-j3-hydrated=1 on mount and stays visible and spoken even while session privacy + data-j3-privacy=1 are active.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", message => { if (["warning", "error"].includes(message.type())) warnings.push(message.text()); });

  // (a) Independent server render (empty storage) -> fresh client page installs sessionStorage j3-privacy=1 + data-j3-privacy=1 BEFORE inserting the server-rendered clear HTML.
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => {
    sessionStorage.removeItem("j3-privacy");
    delete document.documentElement.dataset.j3Privacy;
  });
  await page.evaluate(() => import("/tests/browser/money-ssr.ts").then(() => undefined));
  const clearSsrHtml = await page.evaluate(() => window.ssrHtml);
  expect(clearSsrHtml).toContain("1,240");
  expect(clearSsrHtml).toContain("1,234,567");
  expect(clearSsrHtml).toContain("j3-change-pill");
  expect(clearSsrHtml).not.toContain("j3-money--masked");
  expect(clearSsrHtml).not.toContain("data-j3-hydrated");

  warnings.length = 0;
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(html => {
    sessionStorage.setItem("j3-privacy", "1");
    document.documentElement.dataset.j3Privacy = "1";
    window.initialSsrHtml = html;
  }, clearSsrHtml);
  await page.evaluate(() => import("/tests/browser/money-ssr.ts").then(() => undefined));
  await expect(page.locator("#ssr-inflow .j3-money-num")).toHaveCSS("visibility", "hidden");
  await expect(page.locator("#ssr-inflow .j3-money-sr")).toHaveCSS("display", "none");
  await expect(page.locator("#ssr-hero .j3-change-pill")).toHaveCSS("display", "none");
  expect(await page.locator("#ssr-inflow").ariaSnapshot()).not.toContain("1,240");
  expect(await page.locator("#ssr-hero").ariaSnapshot()).not.toContain("2.40%");

  await page.evaluate(() => window.hydrate());
  await page.waitForFunction(() => window.ssrHydrated === true);
  await expect(page.locator("#ssr-inflow")).toHaveClass(/j3-money--masked/);
  await expect(page.locator("#ssr-inflow")).toHaveAttribute("data-money", "neutral");
  await expect(page.locator("#ssr-inflow")).toHaveAttribute("data-j3-hydrated", "1");
  await expect(page.locator("#ssr-inflow .j3-money-mask")).toHaveText("••••");
  await expect(page.locator("#ssr-inflow")).toMatchAriaSnapshot("- text: masked amount");
  await expect(page.locator("#ssr-hero")).toHaveAttribute("data-j3-hydrated", "1");
  await expect(page.locator("#ssr-hero .j3-money-mask")).toHaveText("••••");
  expect(await page.locator("#money-ssr").innerHTML()).not.toContain("1,240");
  expect(await page.locator("#money-ssr").innerHTML()).not.toContain("1,234,567");
  expect(await page.locator("#ssr-hero .j3-change-pill").count()).toBe(0);
  expect(warnings.filter(text => /hydration|mismatch/i.test(text))).toEqual([]);

  // (b) Exported J3_PRIVACY_KEY=ref(true) masks server HTML, keeps "masked amount" accessible under html[data-j3-privacy=1], and hydrates cleanly.
  warnings.length = 0;
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => {
    sessionStorage.removeItem("j3-privacy");
    document.documentElement.dataset.j3Privacy = "1";
    window.providePrivacy = true;
  });
  await page.evaluate(() => import("/tests/browser/money-ssr.ts").then(() => undefined));
  const injectedHtml = await page.evaluate(() => window.ssrHtml);
  expect(injectedHtml).toContain("••••");
  expect(injectedHtml).not.toContain("1,240");
  expect(injectedHtml).not.toContain("1,234,567");
  await expect(page.locator("#ssr-inflow .j3-money-sr")).not.toHaveCSS("display", "none");
  await expect(page.locator("#ssr-inflow")).toMatchAriaSnapshot("- text: masked amount");
  expect(await page.locator("#ssr-hero .j3-change-pill").count()).toBe(0);
  await page.evaluate(() => window.hydrate());
  await page.waitForFunction(() => window.ssrHydrated === true);
  await expect(page.locator("#ssr-inflow")).toHaveClass(/j3-money--masked/);
  await expect(page.locator("#ssr-inflow")).toHaveAttribute("data-money", "neutral");
  await expect(page.locator("#ssr-inflow")).toHaveAttribute("data-j3-hydrated", "1");
  await expect(page.locator("#ssr-inflow .j3-money-mask")).toHaveText("••••");
  await expect(page.locator("#ssr-hero .j3-money-mask")).toHaveText("••••");
  await expect(page.locator("#ssr-inflow")).toMatchAriaSnapshot("- text: masked amount");
  expect(await page.locator("#ssr-hero .j3-change-pill").count()).toBe(0);
  expect(warnings.filter(text => /hydration|mismatch/i.test(text))).toEqual([]);

  // (c) Scoped J3_PRIVACY_KEY=ref(false) stamps data-j3-hydrated="1" on mount and stays visible and spoken under session privacy + data-j3-privacy="1", while an unscoped sibling stays masked.
  warnings.length = 0;
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => {
    sessionStorage.setItem("j3-privacy", "1");
    document.documentElement.dataset.j3Privacy = "1";
    window.providePrivacy = false;
    window.includeUnscopedSibling = true;
  });
  await page.evaluate(() => import("/tests/browser/money-ssr.ts").then(() => undefined));
  await page.evaluate(() => window.hydrate());
  await page.waitForFunction(() => window.ssrHydrated === true);
  await expect(page.locator("html")).toHaveAttribute("data-j3-privacy", "1");
  await expect(page.locator("#ssr-inflow")).toHaveAttribute("data-j3-hydrated", "1");
  await expect(page.locator("#ssr-inflow")).not.toHaveClass(/j3-money--masked/);
  await expect(page.locator("#ssr-inflow .j3-money-num")).toHaveCSS("visibility", "visible");
  await expect(page.locator("#ssr-inflow .j3-money-sr")).not.toHaveCSS("display", "none");
  await expect(page.locator("#ssr-inflow")).toMatchAriaSnapshot("- text: plus 1,240.00 US dollars");
  await expect(page.locator("#ssr-hero")).toHaveAttribute("data-j3-hydrated", "1");
  await expect(page.locator("#ssr-hero .j3-money")).toHaveAttribute("data-j3-hydrated", "1");
  await expect(page.locator("#ssr-hero .j3-money-num")).toHaveCSS("visibility", "visible");
  await expect(page.locator("#ssr-hero .j3-money-val > .j3-money-sr")).not.toHaveCSS("display", "none");
  await expect(page.locator("#ssr-hero .j3-change-pill")).not.toHaveCSS("display", "none");
  await expect(page.locator("#ssr-hero .j3-change-pill .j3-change-pill-text")).toHaveText("¥1,240.00 (2.40%)");
  await expect(page.locator("#ssr-unscoped")).toHaveAttribute("data-j3-hydrated", "1");
  await expect(page.locator("#ssr-unscoped")).toHaveClass(/j3-money--masked/);
  await expect(page.locator("#ssr-unscoped")).toHaveAttribute("data-money", "neutral");
  await expect(page.locator("#ssr-unscoped .j3-money-num")).toHaveCSS("visibility", "hidden");
  await expect(page.locator("#ssr-unscoped .j3-money-mask")).toHaveText("••••");
  await expect(page.locator("#ssr-unscoped")).toMatchAriaSnapshot("- text: masked amount");
  expect(await page.locator("#ssr-unscoped").innerHTML()).not.toContain("980");
  expect(warnings.filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
  await page.evaluate(() => {
    sessionStorage.removeItem("j3-privacy");
    delete document.documentElement.dataset.j3Privacy;
  });
});

test("a2.2/a7.3: J3Money (including outflow per A42) and J3CurrencyCoin pass axe-core with zero violations and exact screen-reader text", verification({
  component: "j3money", category: "axe",
  states: ["inflow", "outflow", "zero", "disabled", "masked", "hero"], variants: ["axe", "change-pill"],
  note: "Automated Chromium axe-core scan covering unmasked (#m-inflow, #m-outflow, #m-zero), masked (#m-masked), disabled (#m-disabled), hero up/down change pills (#m-hero, #m-hero-down), and J3CurrencyCoin (#coin-states) with all rules enabled (including color-contrast on #m-outflow with Analyst A42 77% outflow decimals = 4.58:1 >= 4.5:1), plus all non-contrast ARIA/HTML rules across the entire #money fixture. Asserts exact .j3-money-sr accessible text and no prohibited aria-label on span.",
}), async ({ page }) => {
  const root = await fixture(page);
  const fullAxe = await new AxeBuilder({ page })
    .include("#m-inflow")
    .include("#m-outflow")
    .include("#m-zero")
    .include("#m-disabled")
    .include("#m-masked")
    .include("#m-hero")
    .include("#m-hero-down")
    .include("#coin-states")
    .analyze();
  expect(fullAxe.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.html) }))).toEqual([]);

  const ariaAxe = await new AxeBuilder({ page }).include("#money").disableRules(["color-contrast"]).analyze();
  expect(ariaAxe.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.html) }))).toEqual([]);

  await expect(root.locator("#m-inflow")).not.toHaveAttribute("aria-label", /.*/);
  await expect(root.locator("#m-inflow .j3-money-sr")).toHaveText("plus 1,240.00 US dollars");
  await expect(root.locator("#m-inflow .j3-money-num")).toHaveAttribute("aria-hidden", "true");

  await expect(root.locator("#m-masked")).not.toHaveAttribute("aria-label", /.*/);
  await expect(root.locator("#m-masked .j3-money-sr")).toHaveText("masked amount");
  await expect(root.locator("#m-masked .j3-money-mask")).toHaveAttribute("aria-hidden", "true");

  await expect(root.locator("#m-disabled")).not.toHaveAttribute("aria-label", /.*/);
  await expect(root.locator("#m-disabled .j3-money-sr")).toHaveText("plus 120.00 US dollars");

  const downPill = root.locator("#m-hero-down .j3-change-pill");
  await expect(downPill).not.toHaveAttribute("aria-label", /.*/);
  await expect(downPill.locator(".j3-change-arrow")).toHaveAttribute("aria-hidden", "true");
  expect(await downPill.locator(".j3-money-sr").evaluate(el => el.textContent)).toBe("Down ");
  await expect(downPill.locator(".j3-change-pill-text")).toHaveText("$120.00 (4.20%)");
  await expect(downPill).toHaveText("Down $120.00 (4.20%)");

  // Accessibility-tree assertions for spoken amount and hero change pill (a4.5).
  await expect(root.locator("#m-inflow")).toMatchAriaSnapshot("- text: plus 1,240.00 US dollars");
  await expect(root.locator("#m-masked")).toMatchAriaSnapshot("- text: masked amount");
  await expect(downPill).toMatchAriaSnapshot("- text: Down $120.00 (4.20%)");
});

test("a2.5: J3Money keeps sign < symbol < integer < fraction left-to-right inside dir=rtl while preserving host RTL for code", verification({
  component: "j3money", category: "appearance",
  states: ["outflow"], variants: ["rtl", "code"],
  note: "Chromium geometry check inside <div dir=rtl> verifying LTR isolation for −$318.50 digits and preserved RTL flow for the surrounding .j3-money-code chip.",
}), async ({ page }) => {
  const root = await fixture(page);
  const sign = await box(root.locator("#m-rtl .j3-money-sign"));
  const sym = await box(root.locator("#m-rtl .j3-money-sym"));
  const int = await box(root.locator("#m-rtl .j3-money-int"));
  const dec = await box(root.locator("#m-rtl .j3-money-dec"));
  expect(sign.left).toBeLessThan(sym.left);
  expect(sym.left).toBeLessThan(int.left);
  expect(int.left).toBeLessThan(dec.left);

  // Host RTL direction preserved for the unit code chip (appears inline-end, i.e., to the left of the value).
  const val = await box(root.locator("#m-rtl .j3-money-val"));
  const code = await box(root.locator("#m-rtl .j3-money-code"));
  expect(code.right).toBeLessThanOrEqual(val.left + 0.5);
});

test("a2.6: masked short JPY ¥0 contains •••• completely inside .j3-money-val without left overflow", verification({
  component: "j3money", category: "appearance",
  states: ["masked"], variants: ["jpy-zero"],
  note: "Chromium bounding-box check on masked JPY 0 verifying .j3-money-mask painted text and box never overflow .j3-money-val.",
}), async ({ page }) => {
  const root = await fixture(page);
  const valRect = await box(root.locator("#m-masked-jpy .j3-money-val"));
  const maskRect = await root.locator("#m-masked-jpy .j3-money-mask").evaluate(el => {
    const r = document.createRange();
    r.selectNodeContents(el);
    const { left, right, width } = r.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return {
      left: Math.min(left, box.left),
      right: Math.max(right, box.right),
      width: Math.max(width, box.width),
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    };
  });
  expect(maskRect.left).toBeGreaterThanOrEqual(valRect.left - 0.5);
  expect(maskRect.right).toBeLessThanOrEqual(valRect.right + 0.5);
  expect(maskRect.scrollWidth).toBeLessThanOrEqual(maskRect.clientWidth + 0.5);
});

test("a2.7: wide hero change pill reflows inside 320 px at 200% text scale with zero horizontal overflow", verification({
  component: "j3money", category: "reflow",
  states: ["hero"], variants: ["320px", "text-scale-2x", "change-pill"],
  note: "Chromium reflow check for a wide hero change pill ($10,000,000.00 (12.40%)) inside a 320 px container at 200% root text scale (32px).",
}), async ({ page }) => {
  const root = await fixture(page);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  const wrap = root.locator("#m-hero-reflow-wrap");
  const pill = root.locator("#m-hero-reflow .j3-change-pill");
  const overflow = await wrap.evaluate(el => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const wrapRect = await box(wrap);
  const pillRect = await box(pill);
  expect(pillRect.right).toBeLessThanOrEqual(wrapRect.right + 0.5);
});

test("a2.9/a4.2/a4.4: ancestor [aria-disabled=true] dims inflow, code chip hover applies v5-hover (including disabled), and masking/disabling interrupts live flash immediately", verification({
  component: "j3money", category: "appearance",
  states: ["disabled", "hover", "masked", "flash"], variants: ["ancestor-disabled", "code", "disabled-code", "flash-interrupt"],
  note: "Chromium computed-style parity check against v1.38 final cascade for [aria-disabled=true] .j3-money[data-money], .j3-money-code:hover (enabled and disabled), and immediate flash suppression (background transparent, transition none) when masked or disabled mid-flash.",
}), async ({ page }) => {
  const root = await fixture(page);
  const ancestorDisabled = root.locator("#m-disabled-ancestor-inflow");
  await expect(ancestorDisabled).toHaveAttribute("data-money", "in");
  await expect(ancestorDisabled).toHaveCSS("color", V138.moneyNote);

  const chip = root.locator("#m-list-code .j3-money-code");
  await chip.hover();
  await expect(chip).toHaveCSS("background-color", V138.hover);

  // a4.4: disabled J3Money code chip keeps v1.38 .j3-chip.unit hover fill on hover-capable pointers.
  const disabledChip = root.locator("#m-disabled-code .j3-money-code");
  await disabledChip.hover();
  await expect(disabledChip).toHaveCSS("background-color", V138.hover);

  // a4.2: masking or disabling during a live flash clears computed background-color immediately (no 600 ms fade).
  const live = root.locator("#m-live");
  await page.evaluate(() => window.setLiveAmount(200));
  await expect(live).toHaveClass(/j3-money--flash-up/);
  const flashBg = await live.evaluate(el => getComputedStyle(el).backgroundColor);
  expect(flashBg).not.toBe("rgba(0, 0, 0, 0)");
  await page.evaluate(() => window.setLiveMasked(true));
  await expect(live).toHaveCSS("transition-property", "none");
  await expect(live).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  await page.evaluate(() => { window.setLiveMasked(false); });
  await page.evaluate(() => window.setLiveAmount(50));
  await expect(live).toHaveClass(/j3-money--flash-down/);
  await page.evaluate(() => window.setLiveDisabled(true));
  await expect(live).toHaveCSS("transition-property", "none");
  await expect(live).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  // a7.2: switching a live-flashing amount to NaN suppresses fade transition and tint immediately.
  await page.evaluate(() => { window.setLiveDisabled(false); });
  await page.evaluate(() => window.setLiveAmount(300));
  await expect(live).toHaveClass(/j3-money--flash-up/);
  await page.evaluate(() => window.setLiveAmount(Number.NaN));
  await expect(live).toHaveClass(/j3-money--no-flash/);
  await expect(live).toHaveCSS("transition-property", "none");
  await expect(live).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  // a7.1: .j3-currency-coin selection rules work even on a bare root outside J3Provider.
  const bareCoinUserSelect = await page.evaluate(() => {
    const el = document.createElement("span");
    el.className = "j3-currency-coin";
    el.dataset.j3Selectable = "all";
    document.body.appendChild(el);
    const allVal = getComputedStyle(el).userSelect;
    el.dataset.j3Selectable = "false";
    const noneVal = getComputedStyle(el).userSelect;
    el.remove();
    return { allVal, noneVal };
  });
  expect(bareCoinUserSelect).toEqual({ allVal: "all", noneVal: "none" });
});

test("A125 (#501): J3Money integer never splits mid-number in narrow columns at 200% text scale and prevents document overflow", verification({
  component: "j3money", category: "reflow",
  states: ["inflow", "outflow", "masked", "hero"], variants: ["narrow-104px", "412px", "1440px", "text-scale-2x", "code", "note"],
  note: "Chromium geometry and text-range check under a 104 px column and 320/412/1440 px viewports at 200% root text scale (32px), proving .j3-money-int stays on a single line (Range.getClientRects().length === 1), sign/symbol/integer/decimal stay unbroken in .j3-money-num, unit code/note wrap outside digits, long figures scroll inside .j3-money-val, and document horizontal overflow stays <= 0.",
}), async ({ page }) => {
  const root = await fixture(page);
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });

  const measureFigure = async (selector) => {
    return root.locator(selector).evaluate(el => {
      const intEl = el.querySelector(".j3-money-int");
      const numEl = el.querySelector(".j3-money-num");
      const valEl = el.querySelector(".j3-money-val");
      const textNode = [...intEl.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
      const range = document.createRange();
      range.selectNodeContents(textNode);
      const intRects = [...range.getClientRects()].map(r => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }));
      const intBox = intEl.getBoundingClientRect();
      const numBox = numEl.getBoundingClientRect();
      const valBox = valEl.getBoundingClientRect();
      const parts = [".j3-money-sign", ".j3-money-sym", ".j3-money-int", ".j3-money-dec"]
        .map(s => el.querySelector(s))
        .filter(Boolean)
        .map(part => {
          const r = part.getBoundingClientRect();
          return { cls: part.className, left: r.left, top: r.top, right: r.right, bottom: r.bottom, height: r.height };
        });
      const intStyle = getComputedStyle(intEl);
      const lineHeight = Number.parseFloat(intStyle.lineHeight);
      return {
        intRectCount: intRects.length,
        intHeight: intBox.height,
        lineHeight,
        numHeight: numBox.height,
        valWidth: valBox.width,
        valScrollWidth: valEl.scrollWidth,
        valClientWidth: valEl.clientWidth,
        parts,
      };
    });
  };

  for (const id of ["#m-narrow-long-code", "#m-narrow-short-code", "#m-narrow-long-note", "#m-hero-reflow"]) {
    const m = await measureFigure(id);
    expect(m.intRectCount, `${id} integer must never split across lines`).toBe(1);
    expect(m.intHeight, `${id} integer box stays single-line`).toBeLessThanOrEqual(m.lineHeight * 1.25);
    expect(m.numHeight, `${id} numeric run stays single-line`).toBeLessThanOrEqual(m.lineHeight * 1.35);
    for (let i = 1; i < m.parts.length; i++) {
      expect(m.parts[i - 1].right, `${id} part order ${m.parts[i - 1].cls} < ${m.parts[i].cls}`).toBeLessThanOrEqual(m.parts[i].left + 0.5);
      // Every part overlaps vertically with the integer (all on one horizontal line).
      expect(m.parts[i].top, `${id} ${m.parts[i].cls} same line`).toBeLessThan(m.parts[i - 1].bottom);
      expect(m.parts[i].bottom, `${id} ${m.parts[i].cls} same line`).toBeGreaterThan(m.parts[i - 1].top);
    }
  }

  // Long amount in 104 px column contains overflow via .j3-money-val horizontal scroll rather than widening the column.
  const narrowCol = root.locator("#m-narrow-col");
  expect(await narrowCol.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  const longCode = await measureFigure("#m-narrow-long-code");
  expect(longCode.valScrollWidth).toBeGreaterThan(longCode.valClientWidth);

  // Unit code wraps onto a separate line below the figure when space is tight.
  const shortValBox = await box(root.locator("#m-narrow-short-code .j3-money-val"));
  const shortCodeBox = await box(root.locator("#m-narrow-short-code .j3-money-code"));
  expect(shortCodeBox.top).toBeGreaterThanOrEqual(shortValBox.bottom - 0.5);

  // Masked long figure in 104 px column stays contained (no column overflow) and keeps •••• anchored from the visible start (not pushed off-screen by hidden placeholder digits).
  const maskedValBox = await box(root.locator("#m-narrow-masked .j3-money-val"));
  const maskedDotsBox = await box(root.locator("#m-narrow-masked .j3-money-mask"));
  expect(maskedValBox.width).toBeLessThanOrEqual(104.5);
  expect(maskedDotsBox.left).toBeGreaterThanOrEqual(maskedValBox.left - 0.5);
  expect(maskedDotsBox.left).toBeLessThan(maskedValBox.right);

  // Document-level horizontal overflow stays <= 0 at 1440 px and 412 px at 200% text scale.
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `viewport ${width}px at 200% text`).toBeLessThanOrEqual(0);
  }
});
