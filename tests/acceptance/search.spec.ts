import { expect, test } from "@playwright/test";

test("Reader searches complete Answer text with Question matches ranked first", async ({
  page,
}) => {
  await page.goto("./");
  const search = page.getByRole("searchbox", { name: "Поиск по ответам" });
  const results = page
    .getByRole("list", { name: "Все ответы" })
    .getByRole("link");

  await search.fill("контекст");

  await expect(page).toHaveURL(
    /\?q=%D0%BA%D0%BE%D0%BD%D1%82%D0%B5%D0%BA%D1%81%D1%82$/,
  );
  await expect(results).toHaveCount(2);
  await expect(results.nth(0)).toContainText("Почему контекст меняет смысл");
  await expect(results.nth(1)).toContainText("Как сохранить активный поиск");
  await expect(page.getByRole("status")).toHaveText("Найдено ответов: 2");

  await results.nth(0).click();
  await expect(page).toHaveURL(/\/answers\/context-changes-meaning\/$/);
  await page.goBack();
  await expect(search).toHaveValue("контекст");
});

test("Reader sees complete no-results guidance and can clear search", async ({
  page,
}) => {
  await page.goto("./?q=нетрезультата");

  await expect(
    page.getByText("Ничего не найдено", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Попробуй другую формулировку.", { exact: true }),
  ).toBeVisible();
  const clear = page.getByRole("button", { name: "Очистить поиск" });
  await expect(clear).toBeVisible();

  await clear.click();

  await expect(page).toHaveURL(/\/prosto-answers\/$/);
  await expect(page.getByRole("searchbox")).toBeFocused();
  await expect(
    page.getByRole("list", { name: "Все ответы" }).getByRole("link"),
  ).toHaveCount(3);

  await page.goBack();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("q"))
    .toBe("нетрезультата");
  await expect(page.getByRole("searchbox")).toHaveValue("нетрезультата");
  await expect(
    page.getByText("Ничего не найдено", { exact: true }),
  ).toBeVisible();
});

test("search preserves newest-first order within groups and indexes tables and code", async ({
  page,
}) => {
  await page.goto("./");
  const search = page.getByRole("searchbox");
  const results = page
    .getByRole("list", { name: "Все ответы" })
    .getByRole("link");

  await search.fill("как");
  await expect(results).toHaveCount(3);
  await expect(results.nth(0)).toContainText("Как сохранить активный поиск");
  await expect(results.nth(1)).toContainText("Как читать таблицу");
  await expect(results.nth(2)).toContainText("Почему контекст меняет смысл");

  await search.fill("query-параметре");
  await expect(results).toHaveCount(1);
  await expect(results).toContainText("Как сохранить активный поиск");

  await search.fill("Январь");
  await expect(results).toHaveCount(1);
  await expect(results).toContainText("Как читать таблицу");
});
