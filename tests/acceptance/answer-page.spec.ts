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
  await expect(
    page.getByRole("link", { name: "MDN: History API" }),
  ).toHaveAttribute(
    "href",
    "https://developer.mozilla.org/docs/Web/API/History_API",
  );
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
  await expect(page.locator(".answer-body picture img")).toHaveCount(1);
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
