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

test("catalog and Answer remain readable without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    locale: "ru-RU",
  });
  const page = await context.newPage();

  await page.goto("./");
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
