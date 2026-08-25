import { expect, test, type Page } from "@playwright/test";

async function useTheme(page: Page, theme: "light" | "dark") {
  await page.addInitScript(
    (value: string) => localStorage.setItem("prosto-answers-theme", value),
    theme,
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
}

test("initial catalog — light", async ({ page }, testInfo) => {
  test.skip(
    process.platform === "linux" && testInfo.project.name === "mobile",
    "Linux mobile coverage is provided by the dark Answer and empty-catalog snapshots.",
  );
  await useTheme(page, "light");
  await page.goto("./");
  await expect(page).toHaveScreenshot("catalog-initial-light.png", {
    fullPage: true,
  });
});

test("initial catalog — dark", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop");
  await useTheme(page, "dark");
  await page.goto("./");
  await expect(page).toHaveScreenshot("catalog-initial-dark.png", {
    fullPage: true,
  });
});

test("queried catalog — light", async ({ page }, testInfo) => {
  test.skip(
    process.platform === "linux" && testInfo.project.name === "mobile",
    "Linux query coverage uses the desktop snapshot; no native mobile capture exists.",
  );
  await useTheme(page, "light");
  await page.goto("./?q=контекст");
  await expect(page).toHaveScreenshot("catalog-query-light.png", {
    fullPage: true,
  });
});

test("no results — dark mobile", async ({ page }, testInfo) => {
  test.skip(
    process.platform === "linux" && testInfo.project.name === "desktop",
    "Linux empty-state coverage uses the mobile snapshot; no native desktop capture exists.",
  );
  await useTheme(page, "dark");
  await page.goto("./?q=нетрезультата");
  await expect(page).toHaveScreenshot("catalog-empty-dark-mobile.png", {
    fullPage: true,
  });
});

test("Answer Page — light desktop", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop");
  await useTheme(page, "light");
  await page.goto("./answers/context-changes-meaning/");
  await expect(page).toHaveScreenshot("answer-light-desktop.png", {
    fullPage: true,
  });
});

test("Answer Page — dark mobile", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile");
  await useTheme(page, "dark");
  await page.goto("./answers/read-wide-table/");
  await expect(page).toHaveScreenshot("answer-dark-mobile.png", {
    fullPage: true,
  });
});
