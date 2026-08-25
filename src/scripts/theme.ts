type Theme = "light" | "dark";
type ThemePreference = Theme | "system";

const preferenceKey = "prosto-answers-theme";
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
let initialized = false;

function savedPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Storage can be disabled without making the site unreadable.
  }
  return "system";
}

function resolvedTheme(preference = savedPreference()): Theme {
  if (preference === "light" || preference === "dark") return preference;
  return systemTheme.matches ? "dark" : "light";
}

export function syncDiagramThemes(root: ParentNode, theme: Theme) {
  for (const picture of root.querySelectorAll<HTMLPictureElement>(
    ".answer-body picture",
  )) {
    const darkSource = picture.querySelector<HTMLSourceElement>("source");
    const image = picture.querySelector<HTMLImageElement>("img");
    if (!darkSource || !image) continue;
    image.dataset.lightSource ??= image.getAttribute("src") ?? image.src;
    image.dataset.darkSource ??=
      darkSource.getAttribute("srcset") ?? darkSource.srcset;
    darkSource.media = "not all";
    image.setAttribute(
      "src",
      theme === "dark" ? image.dataset.darkSource : image.dataset.lightSource,
    );
    picture.dataset.themeReady = theme;
  }
}

function applyTheme(preference = savedPreference(), target = document) {
  const theme = resolvedTheme(preference);
  target.documentElement.dataset.theme = theme;
  target.documentElement.dataset.themePreference = preference;
  target.documentElement.classList.add("js");
  const choice = target.querySelector<HTMLInputElement>(
    `[data-theme-control] input[value="${preference}"]`,
  );
  if (choice) choice.checked = true;
  syncDiagramThemes(target, theme);
}

function setupThemeControl() {
  applyTheme();
  const control = document.querySelector<HTMLFieldSetElement>(
    "[data-theme-control]",
  );
  if (!control || control.dataset.ready) return;
  control.dataset.ready = "true";
  control.addEventListener("change", (event) => {
    const input = event.target as HTMLInputElement;
    if (!input.matches('input[name="theme"]')) return;
    const preference = input.value as ThemePreference;
    try {
      if (preference === "system") localStorage.removeItem(preferenceKey);
      else localStorage.setItem(preferenceKey, preference);
    } catch {
      // Apply choice for current page even when it cannot be persisted.
    }
    applyTheme(preference);
  });
}

export function setupTheme() {
  if (initialized) return;
  initialized = true;
  systemTheme.addEventListener("change", () => {
    if (savedPreference() === "system") applyTheme("system");
  });
  document.addEventListener("astro:before-swap", (event) => {
    applyTheme(savedPreference(), event.newDocument);
  });
  document.addEventListener("astro:page-load", setupThemeControl);
  setupThemeControl();
}
