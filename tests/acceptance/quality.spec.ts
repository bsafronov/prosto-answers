import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("theme follows system, persists explicit choice, and survives client navigation", async ({
  page,
}, testInfo) => {
  await page.goto("./");
  const systemTheme = testInfo.project.name === "mobile" ? "dark" : "light";
  await expect(page.locator("html")).toHaveAttribute("data-theme", systemTheme);

  const toggle = page.getByRole("button", {
    name: "Переключить цветовую тему",
  });
  await toggle.click();
  const explicitTheme = systemTheme === "dark" ? "light" : "dark";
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

  await page.goto("./answers/read-wide-table/");
  const diagramSource = await page
    .locator(".answer-body picture img")
    .getAttribute("src");
  expect(diagramSource).toContain(
    explicitTheme === "dark" ? "mermaid-dark" : "mermaid-0",
  );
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
