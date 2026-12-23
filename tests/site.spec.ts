import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { languages, routes, dictionaries } from "../content";
for (const lang of languages) {
  const d = dictionaries[lang];
  test(lang + " routes", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 200));
    });
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    for (const width of [1440, 360]) {
      await page.setViewportSize({ width, height: 920 });
      for (const route of routes) {
        await page.goto("/" + lang + "/" + (route ? route + "/" : ""));
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator("html")).toHaveAttribute(
          "dir",
          lang === "ar-AE" ? "rtl" : "ltr",
        );
        await expect(page.locator("html")).toHaveAttribute("lang", lang);
        await expect(page.locator("h1")).toHaveCount(1);
        await expect(page.locator("link[hreflang]")).toHaveCount(5);
        if (!route)
          await page.screenshot({
            path: "test-results/" + lang + width + ".png",
            fullPage: true,
          });
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          route,
        ).toBeLessThanOrEqual(width);
      }
    }
    expect(errors.slice(0, 4)).toEqual([]);
  });
  test(lang + " controls", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 840 });
    await page.goto("/" + lang + "/");
    await page.locator(".hamburger").click();
    await page.locator(".drawer a").nth(1).click();
    await expect(page).toHaveURL("/" + lang + "/services/");
    for (const mode of ["dark", "light", "system"]) {
      await page.locator("header select").first().selectOption(mode);
      await expect(page.locator("html")).toHaveAttribute("data-theme", mode);
      if (mode === "dark") {
        await page.reload();
        await expect(page.locator("html")).toHaveAttribute(
          "data-theme",
          "dark",
        );
      }
    }
    await page.locator(".launch").click();
    await page.locator(".panel input").fill("Vigilyro");
    await page.locator(".panel input").press("Enter");
    await expect(page.locator("[role=log]")).toContainText(d.projects[0]);
    await page.keyboard.press("Escape");
    await page
      .locator("header select")
      .last()
      .selectOption(lang === "en" ? "fr" : "en");
    await page.waitForURL(lang === "en" ? "/fr/services/" : "/en/services/");
    await page.goto("/");
    await expect(page).toHaveURL(lang === "en" ? "/fr/" : "/en/");
  });
}
for (const colorScheme of ["light", "dark"] as const)
  test("axe " + colorScheme, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto(colorScheme === "dark" ? "/ar-AE/" : "/fr/");
    if (colorScheme === "dark") await page.locator(".launch").click();
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target)]),
    ).toEqual([]);
  });
test("contact", async ({ page }) => {
  const d = dictionaries.fr;
  await page.goto("/fr/contact/");
  const submit = page.locator(".contact button");
  await submit.click();
  await expect(page.getByRole("status")).toHaveText(d.form[4]);
  for (const [name, value] of Object.entries({
    name: "Fail Test",
    email: "test@example.org",
    message: "Projet de boutique",
  }))
    await page
      .locator("[name=" + name + "]")
      .last()
      .fill(value);
  await expect(page.locator("#length-hint")).toContainText("18 / 3000");
  await page.locator("[name=project]").selectOption({ index: 1 });
  await page.locator("[name=consent]").check();
  await submit.click();
  await expect(page.getByRole("status")).toHaveText(d.form[3]);
  await page.locator("[name=name]").fill("Test Local");
  await submit.click();
  await expect(page.getByRole("status")).toHaveText(d.form[2]);
  await expect(page.locator("#length-hint")).toContainText("0 / 3000");
});

test("desktop controls respond to clicks without browser errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto("/fr/");
  await page.locator("header select").first().click();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator("header select").last().click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/en/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator(".launch").click();
  await page.locator(".panel input").fill("Diago");
  await page.locator(".panel form button").click();
  await expect(page.getByRole("log")).toContainText(
    dictionaries.en.projects[1],
  );
  await page
    .getByRole("button", { name: dictionaries.en.chat[3], exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("continuous technology strip, pause and reduced motion", async ({
  page,
}) => {
  await page.goto("/fr/services/");
  const track = page.locator(".tech-track");
  const lists = track.locator("ul");
  await expect(lists.first().locator("li svg")).toHaveCount(10);
  expect(await lists.first().innerText()).toEqual(
    await lists.last().innerText(),
  );
  await expect(lists.last()).toHaveAttribute("aria-hidden", "true");
  await page.evaluate(() => document.fonts.ready);
  const motion = await track.evaluate((el) => {
    const animation = el.getAnimations()[0];
    const effect = animation.effect!;
    const duration = Number(effect.getTiming().duration);
    animation.currentTime = duration / 2;
    const offset = new DOMMatrix(getComputedStyle(el).transform).m41;
    return {
      offset,
      width: el.children[0].getBoundingClientRect().width,
      loop: effect.getTiming().iterations === Infinity,
    };
  });
  expect(motion.loop).toBe(true);
  expect(motion.offset).toBeCloseTo(-motion.width / 2, 0);
  await page.locator(".tech button").click();
  await expect(track).toHaveCSS("animation-play-state", "paused");
  await page.locator(".tech button").click();
  await expect(track).toHaveCSS("animation-play-state", "running");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(track).toHaveCSS("animation-name", "none");
  await expect(lists.last()).toBeHidden();
  await expect(page.locator(".tech button")).toBeHidden();
});

test("attachment selection, validation, removal and submission", async ({
  page,
}) => {
  await page.goto("/fr/contact/");
  const d = dictionaries.fr;
  const upload = page.locator(".contact input[type=file]");
  const send = page.locator(".contact button[type=submit]");
  await upload.setInputFiles({
    name: "bad.exe",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("invalid"),
  });
  await expect(page.locator(".upload").getByRole("alert")).toHaveText(
    d.upload[3],
  );
  await expect(send).toBeDisabled();
  await page.getByRole("button", { name: d.upload[2] }).click();
  await expect(send).toBeEnabled();
  await upload.setInputFiles("public/icon.png");
  await expect(page.locator(".chosen-file")).toContainText("icon.png");
  for (const [name, value] of Object.entries({
    name: "Projet Local",
    email: "file@example.org",
    message: "Une application sur mesure",
  }))
    await page.locator(".contact [name=" + name + "]").fill(value);
  await page.locator("[name=project]").selectOption({ index: 1 });
  await page.locator("[name=consent]").check();
  const request = page.waitForRequest("**/api/contact");
  await send.click();
  expect((await request).headers()["content-type"]).toContain(
    "multipart/form-data",
  );
  await expect(page.getByRole("status")).toHaveText(d.form[2]);
  await expect(page.locator(".chosen-file")).toHaveCount(0);
});
