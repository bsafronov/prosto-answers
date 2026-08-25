export function installThemeBootstrap() {
  const preferenceKey = "prosto-answers-theme";
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");

  function savedPreference() {
    try {
      const saved = localStorage.getItem(preferenceKey);
      if (saved === "light" || saved === "dark") return saved;
    } catch {
      // System preference remains available when storage is unavailable.
    }
    return "system";
  }

  function resolvedTheme(preference = savedPreference()) {
    if (preference === "light" || preference === "dark") return preference;
    return systemTheme.matches ? "dark" : "light";
  }

  function syncDiagramThemes(root, theme) {
    for (const picture of root.querySelectorAll(".answer-body picture")) {
      const darkSource = picture.querySelector("source");
      const image = picture.querySelector("img");
      if (!darkSource || !image) continue;
      image.dataset.lightSource ||= image.getAttribute("src") || image.src;
      image.dataset.darkSource ||=
        darkSource.getAttribute("srcset") || darkSource.srcset;
      darkSource.media = "not all";
      image.setAttribute(
        "src",
        theme === "dark" ? image.dataset.darkSource : image.dataset.lightSource,
      );
      picture.dataset.themeReady = theme;
    }
  }

  function applyDocumentTheme(target, preference = savedPreference()) {
    const theme = resolvedTheme(preference);
    target.documentElement.dataset.theme = theme;
    target.documentElement.dataset.themePreference = preference;
    target.documentElement.classList.add("js");
    syncDiagramThemes(target, theme);
    return { preference, theme };
  }

  const core = {
    preferenceKey,
    systemTheme,
    savedPreference,
    resolvedTheme,
    syncDiagramThemes,
    applyDocumentTheme,
  };
  window.__prostoTheme = core;
  const { theme } = applyDocumentTheme(document);

  // Observe parser insertions before first paint. Bundled client code reuses
  // this same core for later controls and incoming route documents.
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches(".answer-body picture"))
          syncDiagramThemes(node.parentNode, theme);
        if (node.querySelector(".answer-body picture"))
          syncDiagramThemes(node, theme);
      }
    }
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
  addEventListener("DOMContentLoaded", () => observer.disconnect(), {
    once: true,
  });
}

export const themeBootstrapSource = `(${installThemeBootstrap.toString()})();`;
