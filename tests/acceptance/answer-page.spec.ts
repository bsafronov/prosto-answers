import { expect, test } from "@playwright/test";

test("direct Answer link keeps Pages base path, canonical URL, and assets", async ({
  page,
}) => {
  const response = await page.goto("./answers/context-changes-meaning/");

  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Почему контекст меняет смысл слова?",
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://bsafronov.github.io/prosto-answers/answers/context-changes-meaning/",
  );
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    "href",
    "/prosto-answers/favicon.svg",
  );
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBe(0);
});

test("Answer Page distinguishes creation, revision, and freshness metadata", async ({
  page,
}) => {
  await page.goto("./answers/save-search-in-url/");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Как сохранить активный поиск в адресе страницы?",
  );
  await expect(page.getByText("Опубликовано:")).toBeVisible();
  await expect(page.getByText("18 августа 2026 г.")).toBeVisible();
  await expect(page.getByText("Обновлено:")).toHaveCount(0);
  await expect(page.getByText("Проверено:")).toBeVisible();
  const sources = page.locator(".source-links a");
  await expect(sources).toHaveCount(2);
  await expect(sources.nth(0)).toHaveText("MDN: History API");
  await expect(sources.nth(0)).toHaveAttribute(
    "href",
    "https://developer.mozilla.org/docs/Web/API/History_API",
  );
  await expect(sources.nth(1)).toHaveText(
    "OWASP: раскрытие информации через строку запроса",
  );
  await expect(sources.nth(1)).toHaveAttribute(
    "href",
    "https://owasp.org/www-community/vulnerabilities/Information_exposure_through_query_strings_in_url",
  );
  expect((await sources.allTextContents()).join(" ")).not.toMatch(/[→➜➝]/);
  expect(
    await sources.evaluateAll((links) =>
      links.flatMap((link) => [
        getComputedStyle(link, "::before").content,
        getComputedStyle(link, "::after").content,
      ]),
    ),
  ).toEqual(["none", "none", "none", "none"]);

  await page.goto("./answers/context-changes-meaning/");
  await expect(page.getByText("Опубликовано:")).toBeVisible();
  await expect(page.getByText("Обновлено:")).toBeVisible();
  await expect(page.getByText("15 августа 2026 г.")).toBeVisible();
  await expect(page.getByText("Проверено:")).toHaveCount(0);
});

test("rich MDX stays in the Answer flow without repeated framing", async ({
  page,
}) => {
  await page.goto("./answers/context-changes-meaning/");

  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { name: "Как проверять значение" }),
  ).toBeVisible();
  await expect(page.locator(".answer-body ol > li")).toHaveCount(3);
  await expect(page.getByText(/Краткое содержание|Резюме|Зацепка/)).toHaveCount(
    0,
  );

  await page.goto("./answers/save-search-in-url/");
  await expect(page.locator(".answer-body code").first()).toHaveText(
    "?q=контекст",
  );

  await page.goto("./answers/read-wide-table/");
  await expect(page.getByRole("table")).toBeVisible();
});

test("Related Answers navigate in both directions", async ({ page }) => {
  await page.goto("./answers/context-changes-meaning/");
  await page
    .getByRole("link", {
      name: "Как сохранить активный поиск в адресе страницы?",
    })
    .click();
  await expect(page).toHaveURL(/\/answers\/save-search-in-url\/$/);

  await page
    .getByRole("link", { name: "Почему контекст меняет смысл слова?" })
    .click();
  await expect(page).toHaveURL(/\/answers\/context-changes-meaning\/$/);
});

test("Related Answers and Source Links keep visible focus in reading order", async ({
  page,
}) => {
  await page.goto("./answers/save-search-in-url/");

  const related = page.locator(".related-answers a");
  const firstSource = page.locator(".source-links a").first();
  await related.focus();
  await expect(related).toBeFocused();
  expect(
    await related.evaluate((element) => getComputedStyle(element).outlineStyle),
  ).not.toBe("none");

  await page.keyboard.press("Tab");
  await expect(firstSource).toBeFocused();
  expect(
    await firstSource.evaluate(
      (element) => getComputedStyle(element).outlineStyle,
    ),
  ).not.toBe("none");
});

test("Answer hero and reading measure follow desktop and mobile layout", async ({
  page,
}, testInfo) => {
  await page.goto("./answers/context-changes-meaning/");

  const geometry = await page.locator(".answer-page").evaluate((element) => {
    const hero = element.querySelector<HTMLElement>(".answer-hero")!;
    const body = element.querySelector<HTMLElement>(".answer-body")!;
    const pageBox = element.getBoundingClientRect();
    const bodyBox = body.getBoundingClientRect();
    return {
      heroAlignment: getComputedStyle(hero).textAlign,
      bodyWidth: bodyBox.width,
      leftInset: bodyBox.left - pageBox.left,
      rightInset: pageBox.right - bodyBox.right,
    };
  });

  expect(geometry.bodyWidth).toBeLessThanOrEqual(672);
  if (testInfo.project.name === "mobile") {
    expect(geometry.heroAlignment).toBe("left");
  } else {
    expect(geometry.heroAlignment).toBe("center");
    expect(Math.abs(geometry.leftInset - geometry.rightInset)).toBeLessThan(1);
  }
});

test("Answer Page renders prose, locally scrollable content, Mermaid, and Related Answers", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "mobile geometry assertion");
  await page.goto("./answers/read-wide-table/");

  const pageOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(pageOverflow).toBe(0);

  const table = page.getByRole("table");
  await expect(table).toBeVisible();
  expect(
    await table.evaluate(
      (element) => element.scrollWidth > element.clientWidth,
    ),
  ).toBe(true);
  const staticDiagram = page.locator(".answer-body picture img");
  await expect(staticDiagram).toHaveCount(1);
  await expect(staticDiagram).toHaveAttribute(
    "alt",
    "Схема. Текстовое описание приведено после ответа.",
  );
  await expect(staticDiagram).toHaveAttribute("src", /^data:image\/svg\+xml/);
  await expect(
    page.getByRole("img", {
      name: "Схема. Текстовое описание приведено после ответа.",
    }),
  ).toBeVisible();
  await expect(page.locator('script[src*="mermaid"]')).toHaveCount(0);
  expect(
    await page.locator("script:not([src])").allTextContents(),
  ).not.toContainEqual(expect.stringMatching(/mermaid\.(?:initialize|run)/));
  await expect(
    page.getByRole("heading", { name: "Описание схем" }),
  ).toBeVisible();
  await expect(
    page.getByText(/Сначала выбери строку по объекту/).last(),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Почему контекст меняет смысл слова?" }),
  ).toBeVisible();
});

test("client navigation announces meaningful Answer route and updates focus", async ({
  page,
}) => {
  await page.goto("./");
  await page
    .getByRole("link", { name: /Почему контекст меняет смысл/ })
    .click();

  await expect(page.locator('[aria-live="assertive"]')).toContainText(
    "Почему контекст меняет смысл слова?",
  );
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});
