type Theme = "light" | "dark";
type ThemePreference = Theme | "system";

interface ThemeCore {
  preferenceKey: string;
  systemTheme: MediaQueryList;
  savedPreference: () => ThemePreference;
  applyDocumentTheme: (
    target: Document,
    preference?: ThemePreference,
  ) => { preference: ThemePreference; theme: Theme };
}

const core = (window as typeof window & { __prostoTheme: ThemeCore })
  .__prostoTheme;
let initialized = false;

function applyTheme(preference = core.savedPreference(), target = document) {
  core.applyDocumentTheme(target, preference);
  const choice = target.querySelector<HTMLInputElement>(
    `[data-theme-control] input[value="${preference}"]`,
  );
  if (choice) choice.checked = true;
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
      if (preference === "system") localStorage.removeItem(core.preferenceKey);
      else localStorage.setItem(core.preferenceKey, preference);
    } catch {
      // Apply choice for current page even when it cannot be persisted.
    }
    applyTheme(preference);
  });
}

export function setupTheme() {
  if (initialized) return;
  initialized = true;
  core.systemTheme.addEventListener("change", () => {
    if (core.savedPreference() === "system") applyTheme("system");
  });
  document.addEventListener("astro:before-swap", (event) => {
    applyTheme(core.savedPreference(), event.newDocument);
  });
  document.addEventListener("astro:page-load", setupThemeControl);
  setupThemeControl();
}
