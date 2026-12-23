import { test, expect, type Page } from "@playwright/test";
import { languages, dictionaries, type Lang } from "../content";

async function openPanel(page: Page, lang: Lang = "fr") {
  await page.goto("/" + lang + "/");
  await page.locator(".launch").click();
  await expect(page.getByRole("dialog")).toBeVisible();
}
async function installSpeech(
  page: Page,
  locale: string,
  denied = false,
  transcript = "Diago",
) {
  await page.context().addInitScript(
    ({ locale, denied, transcript }) => {
      class Recognition {
        lang = "";
        onstart?: () => void;
        onerror?: (error: { error: string }) => void;
        onresult?: (data: unknown) => void;
        start() {
          document.documentElement.dataset.listening = this.lang;
          if (denied) return this.onerror?.({ error: "not-allowed" });
          this.onstart?.();
        }
        stop() {
          this.onresult?.({ results: [[{ transcript }]] });
        }
        abort() {
          delete document.documentElement.dataset.listening;
        }
      }
      Object.defineProperty(window, "SpeechRecognition", {
        value: Recognition,
      });
      Object.defineProperty(window, "SpeechSynthesisUtterance", {
        value: class {
          constructor(public text: string) {}
        },
      });
      Object.defineProperty(window, "speechSynthesis", {
        value: {
          getVoices: () =>
            locale
              ? [
                  { lang: "de-DE", name: "DE" },
                  { lang: locale, name: "Natural", localService: true },
                ]
              : [],
          speak: (s: SpeechSynthesisUtterance) => {
            document.documentElement.dataset.voice = s.voice?.lang;
            document.documentElement.dataset.spoken = s.text;
          },
          cancel: () => {
            delete document.documentElement.dataset.voice;
          },
        },
      });
    },
    { locale, denied, transcript },
  );
}
async function popup(page: Page) {
  const windowOpen = page.waitForEvent("popup", { timeout: 5000 });
  await page.locator(".mic").click();
  return await windowOpen;
}
for (const [i, lang] of languages.entries()) {
  test(
    lang + " dictation, explicit send, speech and reset",
    async ({ page }) => {
      const locale = ["fr-FR", "en-US", "mg-MG", "ar-AE"][i];
      const d = dictionaries[lang];
      await installSpeech(page, locale);
      await page.setViewportSize({
        width: i % 2 ? 360 : 1280,
        height: i % 2 ? 740 : 850,
      });
      await page.emulateMedia({ colorScheme: i % 2 ? "dark" : "light" });
      const requests: unknown[] = [];
      await page.route("**/api/chat", async (route) => {
        requests.push(route.request().postDataJSON());
        await route.fulfill({
          json: {
            answer: "Diago — " + d.projects[1],
            context: [3],
            fallback: true,
          },
        });
      });
      await openPanel(page, lang);
      await page
        .locator(".panel")
        .screenshot({ path: "test-results/assistant-" + lang + ".png" });
      await expect(page.locator("html")).not.toHaveAttribute(
        "data-voice",
        locale,
      );
      await page.locator(".sound").click();
      await expect(page.locator("html")).toHaveAttribute("data-voice", locale);
      await expect(page.locator(".mic")).toBeDisabled();
      await page.locator(".end-speech").click();
      const child = await popup(page);
      await expect(child.locator("#notice")).toHaveText(d.voice[11]);
      await expect(child.locator("html")).not.toHaveAttribute(
        "data-listening",
        locale,
      );
      await child.locator("#start").click();
      await expect(child.locator("html")).toHaveAttribute(
        "data-listening",
        locale,
      );
      await expect(page.locator(".panel")).toHaveAttribute("data-phase", "1");
      await expect(page.locator(".sound")).toBeDisabled();
      await child.locator("#start").click();
      await expect(page.locator(".composer input")).toHaveValue("Diago");
      expect(requests).toHaveLength(0);
      await page.locator(".composer input").press("Enter");
      await expect(page.locator("html")).toHaveAttribute(
        "data-spoken",
        "Diago — " + d.projects[1],
      );
      expect(requests).toEqual([{ lang, q: "Diago", context: [] }]);
      await page.locator(".sound").click();
      await expect(page.locator(".panel")).toHaveAttribute("data-phase", "3");
      await page.locator(".reset").click();
      await expect(page.getByRole("log")).not.toContainText("Diago");
      expect(
        await page
          .locator(".panel")
          .evaluate((e) => e.scrollWidth <= e.clientWidth),
      ).toBe(true);
    },
  );
}
test("permission denied, missing voice and text fallback", async ({ page }) => {
  await installSpeech(page, "", true);
  await openPanel(page);
  await page.locator(".sound").click();
  await expect(page.locator(".chat-info")).toHaveText(
    dictionaries.fr.voice[16],
  );
  const child = await popup(page);
  await child.locator("#start").click();
  await expect(page.locator(".chat-info")).toHaveText(
    dictionaries.fr.voice[14],
  );
  await page.route("**/api/chat", (route) => route.fulfill({ status: 429 }));
  await page.locator(".composer input").fill("Bonjour");
  await page.locator(".composer input").press("Enter");
  await expect(page.getByRole("log")).toContainText(dictionaries.fr.chat[5]);
});
test("unsupported recognition and untrusted reply", async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, "webkitSpeechRecognition");
    Reflect.deleteProperty(window, "SpeechRecognition");
  });
  await openPanel(page);
  await page.locator(".mic").click();
  await expect(page.locator(".chat-info")).toHaveText(
    dictionaries.fr.voice[15],
  );
  await page.route("**/api/chat", (route) =>
    route.fulfill({
      json: { answer: "<img src=x onerror=alert(1)>", context: [] },
    }),
  );
  await page.locator(".composer input").fill("Bonjour");
  await page.locator(".composer input").press("Enter");
  await expect(page.getByRole("log")).toContainText(dictionaries.fr.voice[20]);
  await expect(page.locator(".panel img")).toHaveCount(0);
});
test("context stays in one tab, reset cancels pending replies", async ({
  page,
}) => {
  const requests: number[][] = [];
  let release!: () => void;
  const waiting = new Promise<void>((r) => {
    release = r;
  });
  await page.context().route("**/api/chat", async (route) => {
    requests.push(route.request().postDataJSON().context);
    if (requests.length === 2) await waiting;
    await route.fulfill({
      json: { answer: "Diago — " + dictionaries.fr.projects[1], context: [3] },
    });
  });
  await openPanel(page);
  async function ask(p: Page, q: string) {
    await p.locator(".composer input").fill(q);
    await p.locator(".composer input").press("Enter");
  }
  await ask(page, "Diago");
  await expect(page.locator(".panel")).toHaveAttribute("data-phase", "3");
  await ask(page, "Plus de détails");
  await expect.poll(() => requests.length).toBe(2);
  await expect(page.locator(".panel")).toHaveAttribute("data-phase", "2");
  await page.locator(".reset").click();
  release();
  const other = await page.context().newPage();
  await openPanel(other);
  await ask(other, "Bonjour");
  await expect(other.locator(".panel")).toHaveAttribute("data-phase", "3");
  await expect(page.getByRole("log")).not.toContainText("Diago");
  await ask(page, "Bonjour");
  await expect(page.locator(".panel")).toHaveAttribute("data-phase", "3");
  expect(requests).toEqual([[], [3], [], []]);
});
test("voice transcript and forged window event do not bypass chat security", async ({
  page,
}) => {
  const attack = "Diago <script>alert(1)</script>";
  await installSpeech(page, "fr-FR", false, attack);
  await openPanel(page);
  const child = await popup(page);
  await page.evaluate(() =>
    window.postMessage(
      { type: "dictation-result", text: "forged" },
      location.origin,
    ),
  );
  await expect(page.locator(".composer input")).toHaveValue("");
  await child.locator("#start").click();
  await child.locator("#start").click();
  await expect(page.locator(".composer input")).toHaveValue(attack);
  await page.locator(".composer input").press("Enter");
  await expect(page.getByRole("log")).toContainText(dictionaries.fr.unknown);
  await expect(page.locator(".question script")).toHaveCount(0);
});
test("blocked popup preserves text input", async ({ page }) => {
  await installSpeech(page, "en-US");
  await page.addInitScript(() => {
    window.open = () => null;
  });
  await openPanel(page, "en");
  await page.locator(".composer input").fill("My project");
  await page.locator(".mic").click();
  await expect(page.locator(".chat-info")).toHaveText(
    dictionaries.en.voice[19],
  );
  await expect(page.locator(".composer input")).toHaveValue("My project");
});
