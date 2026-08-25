import { expect, test } from "@playwright/test";

test("Reader opens newest-first catalog without an account", async ({
  page,
}) => {
  await page.goto("./");

  await expect(page).toHaveTitle(/Просто\.Ответы/);
  await expect(
    page.getByRole("searchbox", { name: "Поиск по ответам" }),
  ).toBeVisible();

  const questions = page
    .getByRole("list", { name: "Все ответы" })
    .getByRole("link");
  await expect(questions).toHaveCount(3);
  await expect(questions.nth(0)).toContainText("Как сохранить активный поиск");
  await expect(questions.nth(1)).toContainText("Почему контекст меняет смысл");
  await expect(questions.nth(2)).toContainText("Как читать таблицу");
});

test("Question row exposes only its Question and creation date", async ({
  page,
}) => {
  await page.goto("./");

  const row = page.getByRole("link", {
    name: /Почему контекст меняет смысл слова\?/,
  });
  await expect(row).toHaveText(
    /Почему контекст меняет смысл слова\?\s*12 августа 2026 г\./,
  );
  await expect(row.locator(":scope > *")).toHaveCount(2);
  await expect(row.locator("time")).toHaveAttribute("datetime", "2026-08-12");
});

test("keyboard activation opens stable static Answer route", async ({
  page,
}) => {
  await page.goto("./");

  const row = page.getByRole("link", {
    name: /Почему контекст меняет смысл слова\?/,
  });
  await row.focus();
  await expect(row).toBeFocused();
  expect(
    await row.evaluate((element) => getComputedStyle(element).outlineStyle),
  ).not.toBe("none");
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(
    /\/prosto-answers\/answers\/context-changes-meaning\/$/,
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Почему контекст меняет смысл слова?",
  );
  await expect(page.getByRole("separator")).toHaveCount(1);
  await expect(page.getByRole("main")).toContainText("Одно и то же слово");
});

test("catalog and Answer remain system-aligned and readable without JavaScript", async ({
  browser,
}, testInfo) => {
  const colorScheme = testInfo.project.name === "mobile" ? "dark" : "light";
  const context = await browser.newContext({
    javaScriptEnabled: false,
    locale: "ru-RU",
    colorScheme,
  });
  const page = await context.newPage();

  await page.goto("./?q=нетрезультата");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
  await expect(page.locator("html")).toHaveCSS("color-scheme", colorScheme);
  await expect(page.locator("[data-theme-control]")).toBeHidden();
  await expect(
    page.getByRole("list", { name: "Все ответы" }).getByRole("link"),
  ).toHaveCount(3);
  await page
    .getByRole("link", { name: /Почему контекст меняет смысл/ })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Почему контекст меняет смысл слова?",
  );
  await expect(page.getByRole("main")).toContainText("Одно и то же слово");

  await context.close();
});
