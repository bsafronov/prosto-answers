import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("theme follows system and explicit keyboard choices persist across routes and pages", async ({
  browser,
  context,
  page,
}, testInfo) => {
  await page.goto("./");
  const systemTheme = testInfo.project.name === "mobile" ? "dark" : "light";
  await expect(page.locator("html")).toHaveAttribute("data-theme", systemTheme);
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme-preference",
    "system",
  );
  await expect(page.getByRole("radio", { name: "Системная" })).toBeChecked();

  const explicitTheme = systemTheme === "dark" ? "light" : "dark";
  const explicitChoice = page.getByRole("radio", {
    name: explicitTheme === "dark" ? "Тёмная" : "Светлая",
  });
  await explicitChoice.focus();
  await page.keyboard.press("Space");
  await expect(explicitChoice).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    explicitTheme,
  );
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem("prosto-answers-theme")),
    )
    .toBe(explicitTheme);

  await page
    .getByRole("link", { name: /Почему контекст меняет смысл/ })
    .click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    explicitTheme,
  );
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    explicitTheme,
  );

  const resumedContext = await browser.newContext({
    storageState: await context.storageState(),
    colorScheme: systemTheme,
  });
  const secondPage = await resumedContext.newPage();
  await secondPage.goto("./");
  await expect(secondPage.locator("html")).toHaveAttribute(
    "data-theme",
    explicitTheme,
  );
  await resumedContext.close();

  await page.goto("./answers/read-wide-table/");
  const diagramSource = await page
    .locator(".answer-body picture img")
    .getAttribute("src");
  expect(diagramSource).toContain(
    explicitTheme === "dark" ? "mermaid-dark" : "mermaid-0",
  );
});

test("reset returns theme control to live system preference", async ({
  page,
}, testInfo) => {
  const initialSystemTheme =
    testInfo.project.name === "mobile" ? "dark" : "light";
  const explicitTheme = initialSystemTheme === "dark" ? "light" : "dark";
  await page.addInitScript((theme: string) => {
    localStorage.setItem("prosto-answers-theme", theme);
  }, explicitTheme);
  await page.goto("./answers/context-changes-meaning/");
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    explicitTheme,
  );

  const systemChoice = page.getByRole("radio", { name: "Системная" });
  await systemChoice.focus();
  await page.keyboard.press("Space");
  await expect(systemChoice).toBeChecked();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem("prosto-answers-theme")),
    )
    .toBeNull();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    initialSystemTheme,
  );

  const changedSystemTheme = initialSystemTheme === "dark" ? "light" : "dark";
  await page.emulateMedia({ colorScheme: changedSystemTheme });
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    changedSystemTheme,
  );
});

test("resolved theme is stable from first mutation on catalog and direct Answer routes", async ({
  page,
}, testInfo) => {
  const theme = testInfo.project.name === "mobile" ? "light" : "dark";
  await page.addInitScript((explicitTheme: string) => {
    localStorage.setItem("prosto-answers-theme", explicitTheme);
    const observed: string[] = [];
    (window as typeof window & { observedThemes: string[] }).observedThemes =
      observed;
    new MutationObserver(() => {
      const value = document.documentElement.dataset.theme;
      if (value) observed.push(value);
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  }, theme);

  for (const route of ["./", "./answers/context-changes-meaning/"]) {
    await page.goto(route);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    expect(
      await page.evaluate(
        () =>
          (window as typeof window & { observedThemes: string[] })
            .observedThemes,
      ),
    ).not.toContain(theme === "dark" ? "light" : "dark");
  }
});

test("explicit Mermaid theme is correct before first paint and before route swap", async ({
  page,
}, testInfo) => {
  const theme = testInfo.project.name === "mobile" ? "light" : "dark";
  let incomingDiagramSource = "";
  await page.exposeFunction(
    "captureIncomingDiagramSource",
    (source: string) => {
      incomingDiagramSource = source;
    },
  );
  await page.addInitScript((explicitTheme: string) => {
    localStorage.setItem("prosto-answers-theme", explicitTheme);
    const observer = new MutationObserver(() => {
      const image = document.querySelector<HTMLImageElement>(
        ".answer-body picture img",
      );
      if (!image) return;
      observer.disconnect();
      requestAnimationFrame(() => {
        (
          window as typeof window & { firstDiagramFrame?: string }
        ).firstDiagramFrame = image.getAttribute("src") ?? "";
      });
    });
    observer.observe(document, { childList: true, subtree: true });
  }, theme);

  await page.goto("./answers/read-wide-table/");
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as typeof window & { firstDiagramFrame?: string })
            .firstDiagramFrame,
      ),
    )
    .toContain(theme === "dark" ? "mermaid-dark" : "mermaid-0");

  await page.goto("./answers/context-changes-meaning/");
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme-preference",
    theme,
  );
  await page.evaluate(() => {
    document.addEventListener(
      "astro:before-swap",
      (event) => {
        const image = event.newDocument.querySelector<HTMLImageElement>(
          ".answer-body picture img",
        );
        void (
          window as typeof window & {
            captureIncomingDiagramSource: (source: string) => Promise<void>;
          }
        ).captureIncomingDiagramSource(image?.getAttribute("src") ?? "");
      },
      { once: true },
    );
  });
  await page.getByRole("link", { name: /Как читать таблицу/ }).click();
  await expect
    .poll(() => incomingDiagramSource)
    .toContain(theme === "dark" ? "mermaid-dark" : "mermaid-0");
});

test("catalog and Answer Page have no automatically detectable accessibility violations", async ({
  page,
}) => {
  await page.goto("./");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.goto("./answers/read-wide-table/");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("rapid search changes converge and reduced motion creates no spatial animation", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const search = page.getByRole("searchbox");

  await search.fill("контекст");
  await search.fill("нетрезультата");
  await search.fill("");

  await expect(
    page.getByRole("list", { name: "Все ответы" }).getByRole("link"),
  ).toHaveCount(3);
  await expect(page.locator("[data-search-root]")).not.toHaveClass(
    /is-querying/,
  );
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((animation) => animation.playState === "running").length,
      ),
    )
    .toBe(0);
  expect(
    await page.evaluate(
      () =>
        document.getAnimations().filter((animation) => {
          if (!(animation.effect instanceof KeyframeEffect)) return false;
          const target = animation.effect.target;
          return (
            target instanceof Element &&
            target.matches("main, .catalog-search, [data-answer-item]") &&
            animation.effect
              .getKeyframes()
              .some((frame) => frame.transform && frame.transform !== "none")
          );
        }).length,
    ),
  ).toBe(0);
});

test("interrupted result motion settles on the latest searchable state", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");
  const search = page.getByRole("searchbox", { name: "Поиск по ответам" });
  const results = page
    .getByRole("list", { name: "Все ответы" })
    .getByRole("link");

  await search.pressSequentially("контекст", { delay: 8 });
  await search.fill("нетрезультата");
  await search.fill("Январь");

  await expect(results).toHaveCount(1);
  await expect(results).toHaveText(/Как читать таблицу/);
  await expect(page.getByRole("status")).toHaveText("Найдено ответов: 1");
  await expect(page).toHaveURL(/\?q=%D0%AF%D0%BD%D0%B2%D0%B0%D1%80%D1%8C$/);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((animation) => animation.playState === "running").length,
      ),
    )
    .toBe(0);
  expect(
    await page.evaluate(() =>
      Array.from(document.querySelectorAll("main *")).some((element) => {
        const style = getComputedStyle(element);
        return style.visibility === "hidden" || style.pointerEvents === "none";
      }),
    ),
  ).toBe(false);
});

test("search state travels smoothly between centered and compact positions", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const nativeAnimate = Element.prototype.animate;
    (
      window as typeof window & { catalogTransforms: string[] }
    ).catalogTransforms = [];
    Element.prototype.animate = function (keyframes, options) {
      if (this.matches(".catalog-search")) {
        const firstFrame = Array.isArray(keyframes) ? keyframes[0] : keyframes;
        const transform =
          firstFrame && "transform" in firstFrame
            ? String(firstFrame.transform)
            : "";
        (
          window as typeof window & { catalogTransforms: string[] }
        ).catalogTransforms.push(transform);
      }
      return nativeAnimate.call(this, keyframes, options);
    };
  });
  await page.goto("./");

  await page.getByRole("searchbox").fill("контекст");

  const travel = await page.evaluate(() =>
    (
      window as typeof window & { catalogTransforms: string[] }
    ).catalogTransforms
      .map((value) =>
        Number(value.match(/translate\([^,]+, (-?[\d.]+)px\)/)?.[1] ?? 0),
      )
      .reduce((largest, value) => Math.max(largest, Math.abs(value)), 0),
  );
  expect(travel).toBeGreaterThan(20);
});

test("search remains usable when animation capability is unavailable", async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, "animate", {
      configurable: true,
      value: undefined,
    });
  });
  await page.goto("./");

  await page.getByRole("searchbox").fill("контекст");

  await expect(
    page.getByRole("list", { name: "Все ответы" }).getByRole("link"),
  ).toHaveCount(2);
  expect(errors).toEqual([]);
});

test("animation failure cannot strand search content off-screen", async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.goto("./");
  await page.evaluate(() => {
    Element.prototype.animate = function () {
      (this as HTMLElement).style.opacity = "0";
      (this as HTMLElement).style.transform = "translateY(100px)";
      throw new Error("animation unavailable");
    };
  });

  await page.getByRole("searchbox").fill("контекст");

  const results = page
    .getByRole("list", { name: "Все ответы" })
    .getByRole("link");
  await expect(results).toHaveCount(2);
  await expect(results.first()).toContainText("Почему контекст меняет смысл");
  await expect(page.getByRole("main")).not.toHaveCSS("opacity", "0");
  expect(
    await page.evaluate(() =>
      Array.from(document.querySelectorAll("[data-answer-item]"))
        .filter((item) => !item.hasAttribute("hidden"))
        .some((item) => getComputedStyle(item).opacity === "0"),
    ),
  ).toBe(false);
  expect(errors).toEqual([]);
});

test("static routes remain complete when client scripts fail to load", async ({
  page,
}) => {
  await page.route("**/_astro/*.js", (route) => route.abort("failed"));
  await page.goto("./");

  const answer = page.getByRole("link", {
    name: /Почему контекст меняет смысл/,
  });
  await expect(answer).toBeVisible();
  await answer.click();

  await expect(page).toHaveURL(/\/answers\/context-changes-meaning\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Почему контекст меняет смысл слова?",
  );
  await expect(page.getByRole("main")).toContainText("Одно и то же слово");
});

test("production UI keeps accepted quiet vocabulary and responsive wrapping", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page.getByText("Просто.Ответы", { exact: true })).toHaveCount(1);
  await expect(page.getByText("Все ответы", { exact: true })).toHaveCount(1);
  await expect(page.getByText("?", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/variant/i)).toHaveCount(0);
  await expect(
    page.locator('[class*="card"], [class*="topic"], [class*="tag"]'),
  ).toHaveCount(0);

  const longQuestion = page
    .getByRole("link", { name: /Как читать таблицу/ })
    .locator(".question-title");
  const geometry = await longQuestion.evaluate((element) => ({
    width: element.getBoundingClientRect().width,
    parentWidth: element.parentElement?.getBoundingClientRect().width ?? 0,
    height: element.getBoundingClientRect().height,
    lineHeight: Number.parseFloat(getComputedStyle(element).lineHeight),
  }));
  expect(geometry.width).toBeLessThanOrEqual(geometry.parentWidth);
  if (test.info().project.name === "mobile")
    expect(geometry.height).toBeGreaterThan(geometry.lineHeight);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
});

test("keyboard focus is visible and client navigation works without View Transitions", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: undefined,
    });
  });
  await page.goto("./");

  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  await expect(focused).toBeVisible();
  expect(
    await focused.evaluate((element) => getComputedStyle(element).outlineStyle),
  ).not.toBe("none");

  await page
    .getByRole("link", { name: /Почему контекст меняет смысл/ })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("repeated Answer history interruptions settle on one accessible final route", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./answers/context-changes-meaning/");

  await page.getByRole("link", { name: /Как читать таблицу/ }).click();
  await page
    .getByRole("link", { name: /Почему контекст меняет смысл/ })
    .click();
  await page
    .getByRole("link", { name: /Как сохранить активный поиск/ })
    .click();
  await page
    .getByRole("link", { name: /Почему контекст меняет смысл/ })
    .click();

  await page.evaluate(() => {
    (
      window as typeof window & { interruptedPopstates: number }
    ).interruptedPopstates = 0;
    const reverseOnBack = () => {
      const state = window as typeof window & { interruptedPopstates: number };
      state.interruptedPopstates++;
      if (state.interruptedPopstates === 1) history.forward();
    };
    addEventListener("popstate", reverseOnBack);
    history.back();
  });

  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as typeof window & { interruptedPopstates: number })
            .interruptedPopstates,
      ),
    )
    .toBe(2);
  await expect(page).toHaveURL(/\/answers\/save-search-in-url\/$/);
  const heading = page.getByRole("heading", {
    level: 1,
    name: "Как сохранить активный поиск в адресе страницы?",
  });
  await expect(heading).toBeVisible();
  await expect(heading).toBeFocused();
  await expect(page.locator('[aria-live="assertive"]')).toContainText(
    "Как сохранить активный поиск в адресе страницы?",
  );
  await expect(page.getByRole("main")).toContainText(
    "Адрес страницы может хранить поисковую фразу",
  );
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.locator("main h1")).toHaveCount(1);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((animation) => animation.playState === "running").length,
      ),
    )
    .toBe(0);
  expect(
    await page.evaluate(() => {
      const main = document.querySelector<HTMLElement>("main");
      if (!main) return true;
      const style = getComputedStyle(main);
      return (
        style.opacity === "0" ||
        style.visibility === "hidden" ||
        style.pointerEvents === "none" ||
        !["none", "matrix(1, 0, 0, 1, 0, 0)"].includes(style.transform)
      );
    }),
  ).toBe(false);
});
