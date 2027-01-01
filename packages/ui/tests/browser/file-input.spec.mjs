import { on } from "node:events";
import { fileURLToPath } from "node:url";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

async function fixture(page) {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/file-input.ts").then(() => undefined));
  return page.locator("#files");
}
const transfer = (page, name) => page.evaluateHandle(name => {
  const data = new DataTransfer();
  data.items.add(new File(["sample"], name));
  return data;
}, name);
// Past the task's own renders and the deferred reset handler.
const settle = page => page.evaluate(() => new Promise(resolve => setTimeout(() => setTimeout(resolve))));

// Chromium, v1.38 #j3fileinput at 1440 × 960. A15: the live components moved into a plain block
// outside .state-render. Real hover and dragover, then getComputedStyle after transitions settle.
test("the idle, dragging and disabled cards match the v1.38 cascade", verification({
  component: "j3fileinput", category: "appearance", states: ["idle", "drag-over", "disabled", "hover"],
  variants: ["default"], note: "Chromium computed styles and file drag events. No OS drag source.",
}), async ({ page }) => {
  const root = await fixture(page);
  const card = root.locator(".j3-file-input-drop").first();
  const icon = card.locator(".j3-file-input-icon");
  await expect(card).toHaveCSS("border", "1px solid rgb(72, 43, 43)");
  await expect(card).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(card).toHaveCSS("padding", "12px");
  await expect(card).toHaveCSS("gap", "12px");
  await expect(card).toHaveCSS("height", "94px");
  await expect(icon).toHaveCSS("width", "32px");
  await expect(icon).toHaveCSS("color", "rgb(233, 148, 153)");
  await expect(icon.locator("path")).toHaveCSS("stroke-width", "1.5px");
  await expect(card.locator("strong")).toHaveCSS("color", "rgb(233, 148, 153)");
  await expect(card.locator("strong")).toHaveCSS("font-size", "13px");
  await expect(card.locator("strong")).toHaveCSS("line-height", "16px");
  await expect(card.locator("small")).toHaveCSS("color", "rgb(166, 106, 110)");
  await expect(card.locator("small")).toHaveCSS("font-size", "11px");
  await expect(card.locator("small")).toHaveCSS("line-height", "16px");
  await expect(card.locator("small")).toHaveText("PNG SVG JSON · 10 MB max");
  await expect(card.locator("button")).toHaveCSS("height", "24px");
  await card.hover();
  await expect(card).toHaveCSS("border-color", "rgb(106, 28, 26)");
  await page.mouse.move(0, 0);
  await expect(card).toHaveCSS("border-color", "rgb(72, 43, 43)");
  const dataTransfer = await transfer(page, "art.png");
  await card.dispatchEvent("dragover", { dataTransfer });
  await expect(card.locator("strong")).toHaveText("Drop to upload");
  await expect(card).toHaveCSS("border-color", "rgb(106, 28, 26)");
  await expect(card).toHaveCSS("box-shadow", "none");
  await expect(icon).toHaveCSS("color", "rgb(229, 57, 53)");
  await expect(icon).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, -2)");
  await card.dispatchEvent("dragleave");
  await expect(card.locator("strong")).toHaveText("Drop a file or browse");
  const locked = root.locator(".j3-file-input").nth(1);
  await locked.locator("button").hover();
  await locked.dispatchEvent("dragover", { dataTransfer });
  await expect(locked).toHaveCSS("opacity", "0.38");
  await expect(locked.locator("strong")).toHaveText("Uploads disabled");
  await expect(locked.locator(".j3-file-input-drop")).toHaveCSS("border-color", "rgb(72, 43, 43)");
  await expect(locked.locator("button")).toHaveCSS("color", "rgb(255, 162, 167)");
  await expect(locked.locator("button")).toHaveCSS("border-color", "rgb(42, 26, 26)");
});

test("Tab reaches one native chooser, Enter and Space open it, disabled is skipped and mouse leaves no ring", verification({
  component: "j3fileinput", category: "keyboard", states: ["idle", "focus-visible", "disabled", "invalid"],
  variants: ["standalone", "compact", "field"], note: "Chromium chooser events and accessibility tree. No manual screen reader pass.",
}), async ({ page }) => {
  // Keep Chromium's chooser interception active across both keys and the click. Re-subscribing
  // between successive activations can race the next key while the browser is busy.
  const choices = on(page, "filechooser");
  const root = await fixture(page);
  const input = root.getByLabel("Artwork"), browse = root.locator("button").filter({ hasText: "Browse" }).first();
  await root.locator("#before").focus();
  await page.keyboard.press("Tab");
  await expect(input).toBeFocused();
  await expect(input).toHaveAccessibleName("Artwork");
  await expect(input).toHaveCSS("opacity", "0");
  await expect(browse).toHaveCSS("outline", "1px solid rgb(229, 57, 53)");
  await expect(browse).toHaveCSS("outline-offset", "2px");
  for (const key of ["Enter", "Space"]) {
    await page.keyboard.press(key);
    const [chooser] = (await choices.next()).value;
    expect(await chooser.element().getAttribute("name")).toBe("art");
    await chooser.setFiles([]);
  }
  await page.keyboard.press("Tab");
  const report = root.getByLabel("Report");
  await expect(report).toBeFocused();
  await expect(report).toHaveAccessibleName("Report");
  await expect(report).toHaveAccessibleDescription("Attach a report");
  await expect(report).toHaveAttribute("required", "");
  await expect(report).toHaveAttribute("aria-invalid", "true");
  await expect(root.getByLabel("Locked")).toBeDisabled();
  for (const attr of ["aria-checked", "aria-pressed", "aria-busy"]) expect(await report.getAttribute(attr)).toBeNull();
  await page.keyboard.press("Tab");
  await expect(root.locator("#after")).toBeFocused();
  await browse.click();
  const [chooser] = (await choices.next()).value;
  await choices.return();
  await chooser.setFiles({ name: "art.png", mimeType: "image/png", buffer: Buffer.from("sample") });
  await expect(browse).toHaveCSS("outline-style", "none");
  await expect(root.getByRole("listitem")).toContainText("art.png");
});

test("a drop joins a native pick, keeps required file data and announces progress, rejection and removal", verification({
  component: "j3fileinput", category: "structure", states: ["chosen", "uploading", "complete", "rejected"],
  variants: ["multiple"], note: "Chromium FileList, DataTransfer and rendered roles. No network upload.",
}), async ({ page }) => {
  const root = await fixture(page);
  const input = root.getByLabel("Notes"), area = root.locator(".j3-file-input-drop").last();
  await input.setInputFiles({ name: "first.txt", mimeType: "text/plain", buffer: Buffer.from("sample") });
  await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "next.txt") });
  await expect(root.getByRole("listitem")).toHaveCount(2);
  expect(await input.evaluate(el => Array.from(el.files, f => f.name))).toEqual(["first.txt", "next.txt"]);
  await expect(root.getByRole("progressbar", { name: "first.txt" })).toHaveAttribute("aria-valuenow", "30");
  await expect(root.getByRole("progressbar")).toHaveCSS("height", "3px");
  await expect(root.locator('[aria-label="Uploaded"]')).toHaveText("✓");
  await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "extra.txt") });
  await expect(root.getByRole("alert").filter({ hasText: "extra.txt" })).toContainText("2 files");
  await root.getByRole("button", { name: "Remove first.txt" }).click();
  expect(await input.evaluate(el => Array.from(el.files, f => f.name))).toEqual(["next.txt"]);
  await root.getByRole("button", { name: "Remove next.txt" }).press("Enter");
  await expect(input).toBeFocused();
});

test("successive same-name drops update the persistent polite status", verification({
  component: "j3fileinput", category: "structure", states: ["chosen", "replaced"],
  variants: ["single"], note: "Chromium FileList and live region mutations. No screen reader pass.",
}), async ({ page }) => {
  const root = await fixture(page);
  const picker = root.locator(".j3-file-input").first();
  const status = picker.getByRole("status");
  await expect(status).toHaveAttribute("aria-live", "polite");
  await picker.locator(".j3-file-input-drop").dispatchEvent("drop", { dataTransfer: await transfer(page, "same.png") });
  await expect(status).toHaveText("Selected same.png");
  for (const content of ["second", "third"]) {
    const result = await status.evaluate(async (region, content) => {
      const picker = region.closest(".j3-file-input");
      let changed = false;
      const observer = new MutationObserver(() => { changed = true; });
      observer.observe(region, { childList: true, characterData: true, subtree: true });
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([content], "same.png"));
      picker.querySelector(".j3-file-input-drop").dispatchEvent(new DragEvent("drop", { dataTransfer }));
      const text = await picker.querySelector("input").files[0].text();
      observer.disconnect();
      return { text, changed, mounted: region.isConnected };
    }, content);
    expect(result).toEqual({ text: content, changed: true, mounted: true });
    await expect(status).toHaveText("Selected same.png");
  }
});

test("a declined same-name replacement leaves the polite status unchanged", verification({
  component: "j3fileinput", category: "structure", states: ["chosen", "replaced", "declined"],
  variants: ["single", "controlled"], note: "Chromium FileList and live region mutations; the parent refuses, then accepts (#239 review a6). No screen reader pass.",
}), async ({ page }) => {
  const root = await fixture(page);
  const picker = root.locator(".j3-file-input").first();
  const status = picker.getByRole("status");
  await picker.locator(".j3-file-input-drop").dispatchEvent("drop", { dataTransfer: await transfer(page, "same.png") });
  await expect(status).toHaveText("Selected same.png");
  const before = await picker.locator("input").evaluate(el => el.files[0].text());
  for (const [content, decline] of [["declined", true], ["accepted", false]]) {
    const result = await status.evaluate(async (region, [content, decline]) => {
      const picker = region.closest(".j3-file-input");
      document.body.toggleAttribute("data-decline", decline);
      let changed = false;
      const observer = new MutationObserver(() => { changed = true; });
      observer.observe(region, { childList: true, characterData: true, subtree: true });
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([content], "same.png"));
      picker.querySelector(".j3-file-input-drop").dispatchEvent(new DragEvent("drop", { dataTransfer }));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      observer.disconnect();
      document.body.removeAttribute("data-decline");
      return { text: await picker.querySelector("input").files[0].text(), changed };
    }, [content, decline]);
    expect(result).toEqual(decline ? { text: before, changed: false } : { text: "accepted", changed: true });
    await expect(status).toHaveText("Selected same.png");
  }
});

test("a same-name replacement the parent accepts in place updates the polite status", verification({
  component: "j3fileinput", category: "structure", states: ["chosen", "replaced"],
  variants: ["single", "controlled"], note: "Chromium FileList and live region mutations; the parent splices its own model array (#239 review a7). No screen reader pass.",
}), async ({ page }) => {
  const root = await fixture(page);
  const picker = root.locator(".j3-file-input").first();
  const status = picker.getByRole("status");
  await picker.locator(".j3-file-input-drop").dispatchEvent("drop", { dataTransfer: await transfer(page, "same.png") });
  await expect(status).toHaveText("Selected same.png");
  const result = await status.evaluate(async region => {
    const picker = region.closest(".j3-file-input");
    document.body.setAttribute("data-in-place", "");
    let changed = false;
    const observer = new MutationObserver(() => { changed = true; });
    observer.observe(region, { childList: true, characterData: true, subtree: true });
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(["in place"], "same.png"));
    picker.querySelector(".j3-file-input-drop").dispatchEvent(new DragEvent("drop", { dataTransfer }));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    observer.disconnect();
    document.body.removeAttribute("data-in-place");
    return { text: await picker.querySelector("input").files[0].text(), changed };
  });
  expect(result).toEqual({ text: "in place", changed: true });
  await expect(status).toHaveText("Selected same.png");
});

async function formFixture(page, external = false) {
  await fixture(page);
  await page.evaluate(async outside => (await import("/tests/browser/file-input.ts")).mountForm(outside), external);
  const root = page.locator("#upload");
  return { root, input: root.getByLabel("Documents"), form: root.locator("form"), area: root.locator(".j3-file-input-drop") };
}

const submittedFiles = form => form.evaluate(el => new FormData(el).getAll("docs").map(file => file.name));

test("a real directory in a Chromium drop is rejected while a regular file submits", verification({
  component: "j3fileinput", category: "structure", states: ["chosen", "rejected"],
  variants: ["multiple"], note: "CDP delivers local paths to Chromium. No desktop file manager.",
}), async ({ page }) => {
  const { root, area, form } = await formFixture(page);
  await area.scrollIntoViewIfNeeded();
  const box = await area.boundingBox();
  const session = await page.context().newCDPSession(page);
  const files = [".", "./file-input.ts"].map(path => fileURLToPath(new URL(path, import.meta.url)));
  for (const type of ["dragEnter", "dragOver", "drop"]) {
    await session.send("Input.dispatchDragEvent", { type, x: box.x + 10, y: box.y + 10,
      data: { items: [], files, dragOperationsMask: 1 } });
  }
  await session.detach();
  await expect(root.getByRole("listitem").last()).toContainText("file-input.ts");
  expect(await submittedFiles(form)).toEqual(["file-input.ts"]);
  await expect(root.getByRole("alert")).toContainText(/browser.*directory/i);
});

test("required submit and FormData see drop, append and removal inside the update listener", verification({
  component: "j3fileinput", category: "structure", states: ["required", "chosen", "removed"],
  variants: ["controlled", "multiple"], note: "Chromium requestSubmit with validation and a prevented submit. No network.",
}), async ({ page }) => {
  const { root, input, form, area } = await formFixture(page);
  const check = async names => {
    expect.soft(await form.getAttribute("data-update")).toBe(names.join(","));
    expect.soft(await form.getAttribute("data-submitted")).toBe(names.join(","));
    expect(await submittedFiles(form)).toEqual(names);
  };
  await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "one.txt") });
  await check(["one.txt"]);
  await input.setInputFiles({ name: "two.txt", mimeType: "text/plain", buffer: Buffer.from("sample") });
  await check(["one.txt", "two.txt"]);
  await root.getByRole("button", { name: "Remove one.txt" }).click();
  await check(["two.txt"]);
  await root.evaluate(el => el.setAttribute("data-ignore", ""));
  await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "ignored.txt") });
  expect(await submittedFiles(form)).toEqual(["two.txt"]);
});

for (const external of [false, true]) {
  test(`only a non-cancelled reset clears the selection (external form: ${external})`, verification({
    component: "j3fileinput", category: "structure", states: ["chosen", "reset", "required"],
    variants: [external ? "form attribute" : "nested"], note: "Chromium native reset button, validation and model.",
  }), async ({ page }) => {
    const { root, form, area, input } = await formFixture(page, external);
    const reset = root.getByRole("button", { name: "Reset" });
    await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "old.txt") });
    await form.evaluate(el => el.addEventListener("reset", event => event.preventDefault(), { once: true }));
    await reset.click();
    expect(await submittedFiles(form)).toEqual(["old.txt"]);
    await expect(root.getByRole("listitem")).toHaveCount(1);
    await reset.click();
    await expect(root.getByRole("listitem")).toHaveCount(0);
    expect(await input.evaluate(el => [el.files.length, el.validity.valueMissing])).toEqual([0, true]);
    await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "new.txt") });
    expect(await submittedFiles(form)).toEqual(["new.txt"]);
  });
}

for (const external of [false, true]) {
  test(`a reset in the submit handler wins over the pending sync (external form: ${external})`, verification({
    component: "j3fileinput", category: "structure", states: ["chosen", "reset", "required"],
    variants: [external ? "form attribute" : "nested"],
    note: "Chromium: a drop's update listener submits, and the submit handler resets the form in the same task. A cancelled reset keeps the file.",
  }), async ({ page }) => {
    const { root, form, area, input } = await formFixture(page, external);
    await root.evaluate(el => el.setAttribute("data-reset", ""));
    // Read in the drop's own task: the clear that follows is an update too.
    expect(await area.evaluate((el, data) => {
      el.dispatchEvent(new DragEvent("drop", { dataTransfer: data, bubbles: true, cancelable: true }));
      return document.getElementById("owner").dataset.update;
    }, await transfer(page, "sent.txt"))).toBe("sent.txt");
    await settle(page);
    await expect(root.getByRole("listitem")).toHaveCount(0);
    expect(await input.evaluate(el => [el.files.length, el.validity.valueMissing])).toEqual([0, true]);

    await form.evaluate(el => el.addEventListener("reset", event => event.preventDefault()));
    await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "kept.txt") });
    await settle(page);
    await expect(root.getByRole("listitem")).toHaveCount(1);
    expect(await input.evaluate(el => [...el.files].map(file => file.name))).toEqual(["kept.txt"]);
  });

  test(`a drop in the same task after a reset starts from an empty selection (external form: ${external})`, verification({
    component: "j3fileinput", category: "structure", states: ["chosen", "reset", "rejected"],
    variants: [external ? "form attribute" : "nested"],
    note: "Chromium: form.reset(), then a drop, a rejected drop or a parent replacement in the same task. A cancelled reset appends as before.",
  }), async ({ page }) => {
    const { root, form, area, input } = await formFixture(page, external);
    const names = () => input.evaluate(el => [...el.files].map(file => file.name));
    const resetThenDrop = async name => {
      const submitted = await area.evaluate((el, data) => {
        const form = document.getElementById("owner");
        form.reset();
        el.dispatchEvent(new DragEvent("drop", { dataTransfer: data, bubbles: true, cancelable: true }));
        return form.dataset.submitted;
      }, await transfer(page, name));
      await settle(page);
      return submitted;
    };
    await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "old.txt") });
    expect(await resetThenDrop("new.txt")).toBe("new.txt");
    await expect(root.getByRole("listitem")).toHaveCount(1);
    expect(await names()).toEqual(["new.txt"]);

    // A cancelled reset leaves the selection to append to, also when an earlier reset in the task completed.
    await form.evaluate(el => el.addEventListener("reset", event => event.preventDefault(), { once: true }));
    expect(await resetThenDrop("more.txt")).toBe("new.txt,more.txt");
    expect(await names()).toEqual(["new.txt", "more.txt"]);
    await area.evaluate((el, data) => {
      const form = document.getElementById("owner");
      form.reset();
      form.addEventListener("reset", event => event.preventDefault(), { once: true });
      form.reset();
      el.dispatchEvent(new DragEvent("drop", { dataTransfer: data, bubbles: true, cancelable: true }));
    }, await transfer(page, "last.txt"));
    await settle(page);
    expect(await names()).toEqual(["last.txt"]);

    // A rejected drop after the reset keeps its alert, and the old file stays cleared.
    await root.getByRole("button", { name: "Limit" }).click();
    await resetThenDrop("late.md");
    await expect(root.getByRole("alert")).toContainText("late.md");
    await expect(root.getByRole("listitem")).toHaveCount(0);
    expect(await names()).toEqual([]);

    // Files the parent sets after the reset are new, so they stay.
    await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "again.txt") });
    await root.evaluate(el => {
      document.getElementById("owner").reset();
      [...el.querySelectorAll("button")].find(button => button.textContent === "Replace").click();
    });
    await settle(page);
    expect(await names()).toEqual(["parent.txt"]);
    await expect(root.getByRole("listitem")).toHaveCount(1);

    // Later work in the same task: an accepted drop after a rejected one, then a cancelled reset after the drop.
    await area.evaluate((el, [bad, good]) => {
      const form = document.getElementById("owner");
      const drop = data => el.dispatchEvent(new DragEvent("drop", { dataTransfer: data, bubbles: true, cancelable: true }));
      form.reset();
      drop(bad);
      drop(good);
      form.addEventListener("reset", event => event.preventDefault(), { once: true });
      form.reset();
    }, await page.evaluateHandle(([bad, good]) => [bad, good].map(name => {
      const data = new DataTransfer();
      data.items.add(new File(["sample"], name));
      return data;
    }), ["bad.md", "good.txt"]));
    await settle(page);
    expect(await names()).toEqual(["good.txt"]);
    await expect(root.getByRole("listitem")).toHaveCount(1);

    // A scripted event resets nothing.
    await form.evaluate(el => el.dispatchEvent(new Event("reset", { bubbles: true })));
    await settle(page);
    expect(await names()).toEqual(["good.txt"]);

    // The page answers the reset with its own files, on a real click and from a script.
    const click = () => root.getByRole("button", { name: "Reset" }).click();
    await root.evaluate(el => el.setAttribute("data-restore", ""));
    for (const reset of [click, click, () => form.evaluate(el => el.reset())]) {
      await area.evaluate((el, data) => el.dispatchEvent(new DragEvent("drop", { dataTransfer: data, bubbles: true, cancelable: true })),
        await page.evaluateHandle(() => {
          const data = new DataTransfer();
          data.items.add(new File(["sample"], "bad.md"));
          return data;
        }));
      await expect(root.getByRole("alert")).toContainText("bad.md");
      await reset();
      await settle(page);
      await expect(root.getByRole("alert")).toHaveCount(0);
      await expect(root.getByRole("listitem")).toHaveCount(1);
      expect(await names()).toEqual(["default.txt"]);
      expect(await submittedFiles(form)).toEqual(["default.txt"]);
    }
    await root.evaluate(el => el.removeAttribute("data-restore"));

    // A parent that declines the drop after the reset does not get the cleared file back.
    await root.evaluate(el => el.setAttribute("data-ignore", ""));
    expect(await resetThenDrop("declined.txt")).toBe("declined.txt");
    await expect(root.getByRole("listitem")).toHaveCount(0);
    expect(await names()).toEqual([]);
  });
}

for (const external of [false, true]) {
  test(`a finished reset clears the shown files, and the page can bring them back after it (external form: ${external})`, verification({
    component: "j3fileinput", category: "structure", states: ["chosen", "reset"],
    variants: [external ? "form attribute" : "nested"],
    note: "Chromium: the page answers a real Reset click and form.reset() by rendering again with an inline array, with the same files in a new array, with other files, or with the same files after the empty list was reported. Also a cancelled reset.",
  }), async ({ page }) => {
    const { root, form, area, input } = await formFixture(page, external);
    const shows = async (files, message) => {
      await settle(page);
      await expect(root.getByRole("listitem"), message).toHaveCount(files.length);
      expect(await input.evaluate(el => [...el.files].map(file => file.name)), message).toEqual(files);
      expect(await form.evaluate(el => new FormData(el).getAll("docs").map(file => file.name).filter(Boolean)), message).toEqual(files);
    };
    const resets = { click: () => root.getByRole("button", { name: "Reset" }).click(), script: () => form.evaluate(el => el.reset()) };
    // How often the empty list was reported since the last look.
    const reports = () => root.evaluate(el => {
      const count = Number(el.dataset.cleared ?? 0);
      delete el.dataset.cleared;
      return count;
    });
    const outcomes = { render: [], same: [], other: ["default.txt"], after: ["old.txt"], later: ["old.txt"] };
    for (const [answer, files] of Object.entries(outcomes)) for (const [name, reset] of Object.entries({
      ...resets, twice: () => form.evaluate(el => { el.reset(); el.reset(); }),
    })) {
      // Start each case from one file.
      await root.evaluate(el => { delete el.dataset.answer; el.removeAttribute("data-restore"); });
      await resets.click();
      await shows([], `${answer}, ${name}: start`);
      await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "old.txt") });
      await shows(["old.txt"], `${answer}, ${name}: drop`);
      await root.evaluate((el, answer) => {
        if (answer === "other") el.setAttribute("data-restore", "");
        else el.dataset.answer = answer;
      }, answer);
      await reports();
      // A cancelled reset changes nothing, whatever the page does with it.
      if (answer !== "other" && name !== "twice") {
        await form.evaluate(el => el.addEventListener("reset", event => event.preventDefault(), { once: true }));
        await reset();
        await shows(["old.txt"], `${answer}, ${name}: cancelled`);
        expect(await reports(), `${answer}, ${name}: cancelled`).toBe(0);
      }
      await reset();
      await shows(files, `${answer}, ${name}`);
      expect(await reports(), `${answer}, ${name}`).toBe(answer === "other" ? 0 : 1);
    }
  });
}

test("a cancelled reset preserves a rejection with an empty FileList", verification({
  component: "j3fileinput", category: "structure", states: ["rejected", "reset"],
  variants: ["single"], note: "Chromium native form reset and rejection alert. No file chooser.",
}), async ({ page }) => {
  const root = await fixture(page);
  const picker = root.locator(".j3-file-input").first();
  const input = picker.getByLabel("Artwork");
  await input.evaluate(el => {
    const form = document.body.appendChild(document.createElement("form"));
    form.id = "art-form";
    el.setAttribute("form", form.id);
  });
  await picker.locator(".j3-file-input-drop").dispatchEvent("drop", { dataTransfer: await transfer(page, "bad.txt") });
  const alert = picker.getByRole("alert");
  await expect(alert).toContainText("bad.txt");
  expect(await input.evaluate(el => el.files.length)).toBe(0);
  await input.evaluate(async el => {
    el.form.addEventListener("reset", event => event.preventDefault(), { once: true });
    el.form.reset();
    // Let the deferred reset handler run before checking that the alert survived.
    await new Promise(resolve => setTimeout(resolve));
  });
  await expect(alert).toContainText("bad.txt");
  await input.evaluate(el => el.form.reset());
  await expect(alert).toHaveCount(0);
});

test("readonly keeps parent files in the form and blocks label, keyboard, drop and removal", verification({
  component: "j3fileinput", category: "keyboard", states: ["readonly", "chosen"],
  variants: ["controlled"], note: "Chromium chooser events and native FormData. No upload.",
}), async ({ page }) => {
  const { root, input, form, area } = await formFixture(page);
  await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "frozen.txt") });
  await root.getByText("Lock", { exact: true }).click();
  expect(await submittedFiles(form)).toEqual(["frozen.txt"]);
  await expect(root.getByRole("button", { name: "Browse" })).toBeDisabled();
  await expect(root.getByRole("button", { name: "Remove frozen.txt" })).toBeDisabled();
  let choices = 0;
  page.on("filechooser", () => { choices++; });
  // Playwright skips labels for aria-disabled inputs. Exercise native label activation anyway.
  await root.locator("label").evaluate(label => label.click());
  await input.press("Enter");
  await input.press("Space");
  await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "ignored.txt") });
  expect(await submittedFiles(form)).toEqual(["frozen.txt"]);
  expect(choices).toBe(0);
  await root.getByText("Replace").click();
  expect(await submittedFiles(form)).toEqual(["parent.txt"]);
});

test("a row error starts under the file name in both writing directions", verification({
  component: "j3fileinput", category: "appearance", states: ["error"],
  variants: ["ltr", "rtl"], note: "Chromium layout boxes. No screen reader.",
}), async ({ page }) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/file-input.ts").then(module => module.mountRowErrors()));
  for (const dir of ["ltr", "rtl"]) {
    const row = page.locator(`[data-dir="${dir}"] .j3-file-input-row`);
    const edges = await row.evaluate((element, dir) => {
      const name = element.querySelector(".j3-file-input-name").getBoundingClientRect();
      const error = element.querySelector(".j3-file-input-error");
      const box = error.getBoundingClientRect(), style = getComputedStyle(error);
      return dir === "rtl"
        ? { name: name.right, error: box.right - parseFloat(style.paddingRight) }
        : { name: name.left, error: box.left + parseFloat(style.paddingLeft) };
    }, dir);
    expect(Math.abs(edges.error - edges.name), `${dir}: ${JSON.stringify(edges)}`).toBeLessThan(0.5);
  }
});

test("completed rows keep the full name and shorten without Intl.Segmenter", verification({
  component: "j3fileinput", category: "structure", states: ["complete", "truncated"],
  variants: ["multiple"], note: "Chromium rendered roles and ResizeObserver. No screen reader.",
}), async ({ page }) => {
  const root = await fixture(page);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.evaluate(() => { Intl.Segmenter = undefined; });
  const name = "notes".repeat(20) + ".txt";
  await root.getByLabel("Notes").setInputFiles(["short.txt", name].map(name => ({
    name, mimeType: "text/plain", buffer: Buffer.from("notes"),
  })));
  const row = root.getByRole("listitem").last();
  await expect(row.locator(".j3-file-input-name")).toContainText(/….*\.txt/);
  expect(errors).toEqual([]);
  await expect(row).toHaveAccessibleName(name);
  await expect(row.getByRole("img", { name: "Uploaded" })).toBeVisible();
});

test("forced colours keep the visible Browse ring", verification({
  component: "j3fileinput", category: "appearance", states: ["focus-visible"],
  variants: ["forced-colors"], note: "Chromium forced colours emulation and computed styles.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const root = await fixture(page);
  const area = root.locator(".j3-file-input-drop").first();
  await root.locator("#before").press("Tab");
  await expect(root.getByLabel("Artwork")).toBeFocused();
  const browse = area.getByRole("button", { name: "Browse" });
  await expect(browse).toHaveCSS("outline-style", "solid");
  await expect(browse).toHaveCSS("outline-width", "1px");
  await expect(browse).toHaveCSS("outline-offset", "2px");
  const highlight = await root.evaluate(el => {
    const sample = el.appendChild(document.createElement("span"));
    sample.style.color = "Highlight";
    const color = getComputedStyle(sample).color;
    sample.remove();
    return color;
  });
  await expect(browse).toHaveCSS("outline-color", highlight);
  const input = root.getByLabel("Artwork");
  await expect(input).toHaveCSS("outline-color", highlight);
  await expect(input).toHaveCSS("outline-style", "solid");
  await expect(input).toHaveCSS("outline-width", "1px");
  await expect(input).toHaveCSS("outline-offset", "2px");
});

test("reduced motion stops the drag lift", verification({
  component: "j3fileinput", category: "appearance", states: ["drag-over"],
  variants: ["reduced-motion"], note: "Chromium motion emulation and computed styles.",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const root = await fixture(page);
  const area = root.locator(".j3-file-input-drop").first();
  await area.dispatchEvent("dragover", { dataTransfer: await transfer(page, "art.png") });
  await expect(area.locator("strong")).toHaveText("Drop to upload");
  await expect(area.locator(".j3-file-input-icon")).toHaveCSS("transform", "none");
});

test("compact Remove stays outside the action row scan alone and inside J3Field (A18 B1)", verification({
  component: "j3fileinput", category: "appearance", states: ["hover", "focus-visible"],
  variants: ["compact", "field"], note: "Chromium real pointer and Tab. v1.38 excludes .j3-field from action rows.",
}), async ({ page }) => {
  const root = await fixture(page);
  const [text, glyph] = await root.evaluate(el => {
    const probe = el.appendChild(document.createElement("span"));
    const values = ["--color-v5-text", "--color-v5-icon"].map(token => {
      probe.style.color = `var(${token})`;
      return getComputedStyle(probe).color;
    });
    probe.remove();
    return values;
  });
  for (const label of ["Single", "Report"]) {
    const input = root.getByRole("button", { name: label, exact: true });
    await input.setInputFiles({ name: label, mimeType: "text/plain", buffer: Buffer.from("x") });
    const remove = root.getByRole("button", { name: "Remove " + label });
    await remove.hover();
    const icon = remove.locator('[data-j3-cmp="J3Icon"]');
    await expect(icon).toHaveCSS("color", "rgb(233, 148, 153)");
    await expect(remove).toHaveCSS("color", "rgb(233, 148, 153)");
    await page.mouse.move(0, 0);
    await input.press("Tab");
    await expect(remove).toBeFocused();
    await expect(remove).toHaveCSS("outline-style", "solid");
    await expect(remove).toHaveCSS("color", "rgb(233, 148, 153)");
    await expect(icon).toHaveCSS("color", "rgb(233, 148, 153)");
    await expect(remove).not.toHaveAttribute("data-j3-in-row");
  }
});

for (const hasTouch of [false, true]) {
  test.describe(hasTouch ? "own width, touch" : "own width, mouse", () => {
    test.use({ hasTouch, viewport: { width: 1000, height: 900 } });

    test("Browse ends the row from 480 px of the field's own width (A298, A300)", verification({
      component: "j3fileinput", category: "structure", states: ["idle", "disabled"],
      variants: ["default", "compact", hasTouch ? "touch" : "mouse"],
      note: "Chromium layout boxes at 448, 479, 479.5, 480 and 520 px, and in a flex row and an inline grid.",
    }), async ({ page }) => {
      await page.goto("/tests/browser/harness.html");
      // A width change inside the observer's own delivery reports "ResizeObserver loop" on window.
      await page.evaluate(() => {
        window.widthErrors = [];
        addEventListener("error", event => window.widthErrors.push(event.message));
      });
      await page.evaluate(() => import("/tests/browser/file-input.ts").then(module => module.mountWidths()));
      const area = name => page.locator(`[data-case="${name}"]`);
      const resize = (name, width) => area(name).evaluate((el, width) => { el.style.width = `${width}px`; }, width);
      const layout = name => area(name).evaluate(el => {
        const box = selector => el.querySelector(selector).getBoundingClientRect();
        const card = box(".j3-file-input-drop"), text = box(".j3-file-input-text"), browse = box(".j3-file-input-picker");
        return {
          columns: getComputedStyle(el.querySelector(".j3-file-input-drop")).gridTemplateColumns.split(" ").length,
          beside: browse.left >= text.right && browse.top < text.bottom,
          below: browse.top >= text.bottom,
          end: Math.round(card.right - browse.right),
          inside: browse.right <= card.right && text.right <= card.right,
        };
      });
      const narrow = { columns: 2, beside: false, below: true, inside: true };
      const wide = { columns: 3, beside: true, below: false, end: 13, inside: true };

      for (const name of ["sized", "disabled"]) {
        for (const [width, expected] of [[448, narrow], [479, narrow], [479.5, narrow], [480, wide], [520, wide]]) {
          await resize(name, width);
          await expect.poll(() => layout(name), `${name} at ${width} px`).toMatchObject(expected);
        }
      }

      // Back and forth gives the same layout, and the focused chooser keeps its focus.
      const chooser = page.getByLabel("Sized");
      await chooser.focus();
      const before = await layout("sized");
      await resize("sized", 460);
      await expect.poll(() => layout("sized")).toMatchObject(narrow);
      await expect(chooser).toBeFocused();
      await resize("sized", 520);
      await expect.poll(() => layout("sized")).toEqual(before);
      await expect(chooser).toBeFocused();

      // A long file name stays inside the field and leaves the card as it was.
      await chooser.setInputFiles({ name: "notes".repeat(30) + ".png", mimeType: "image/png", buffer: Buffer.from("x") });
      await expect(area("sized").getByRole("listitem")).toHaveCount(1);
      expect(await layout("sized")).toEqual(before);
      expect(await area("sized").evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);

      // The compact field keeps its one row.
      const compact = () => area("compact").locator(".j3-file-input-drop").evaluate(el => [getComputedStyle(el).display, el.offsetHeight]);
      await resize("compact", 448);
      const row = await compact();
      // The field is a grid, so its inline-flex row computes to flex.
      expect(row[0]).toBe("flex");
      // v1.38 gives a finger 12 px between the parts, a mouse 8.
      await expect(area("compact").locator(".j3-file-input-drop")).toHaveCSS("gap", hasTouch ? "12px" : "8px");
      await resize("compact", 520);
      await expect(area("compact").locator(".j3-file-input--wide")).toHaveCount(1);
      expect(await compact()).toEqual(row);

      // The default cap never reaches the wide form.
      expect(await area("capped").locator(".j3-file-input").evaluate(el => el.getBoundingClientRect().width)).toBe(448);
      expect(await layout("capped")).toMatchObject(narrow);

      expect(await page.evaluate(() => window.widthErrors)).toEqual([]);

      // A parent that shrinks to its content still gets the content's width: icon, gap, text, padding and border.
      for (const name of ["flex", "inline-grid"]) {
        const [field, text] = await area(name).evaluate(el => [".j3-file-input", ".j3-file-input-text"]
          .map(selector => el.querySelector(selector).getBoundingClientRect().width));
        expect(text, name).toBeGreaterThan(100);
        expect(Math.abs(field - (32 + 12 + text + 24 + 2)), `${name}: ${field} px`).toBeLessThan(1);
      }
    });
  });
}

test("without ResizeObserver the field stays narrow", verification({
  component: "j3fileinput", category: "structure", states: ["idle"],
  variants: ["no-resize-observer"], note: "Chromium with ResizeObserver removed before the page loads.",
}), async ({ page }) => {
  await page.addInitScript(() => { delete window.ResizeObserver; });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/file-input.ts").then(module => module.mountWidths()));
  await expect(page.locator('[data-case="sized"] .j3-file-input')).toBeVisible();
  await expect(page.locator(".j3-file-input--wide")).toHaveCount(0);
});
