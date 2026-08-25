import { animate } from "motion/mini";

const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
let focusRouteHeading = false;
let routeAnimation: { cancel: () => void } | undefined;
let initialized = false;

function cancelRouteAnimation() {
  routeAnimation?.cancel();
  routeAnimation = undefined;
}

function settleMain(main: HTMLElement) {
  main.style.removeProperty("opacity");
  main.style.removeProperty("transform");
}

function finishRouteLoad() {
  cancelRouteAnimation();
  const main = document.querySelector<HTMLElement>("main");
  if (
    main &&
    !reducedMotion() &&
    typeof Element.prototype.animate === "function"
  ) {
    try {
      routeAnimation = animate(
        main,
        { opacity: [0.98, 1], transform: ["translateY(6px)", "translateY(0)"] },
        { duration: 0.2, ease: "easeOut" },
      );
    } catch {
      cancelRouteAnimation();
      settleMain(main);
      // Motion is progressive enhancement; page is already visible and usable.
    }
  }
  if (focusRouteHeading) {
    const heading = document.querySelector<HTMLElement>("main h1");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    focusRouteHeading = false;
  }
}

export function setupRouteLifecycle() {
  if (initialized) return;
  initialized = true;
  document.addEventListener("astro:before-swap", cancelRouteAnimation);
  document.addEventListener("astro:after-swap", () => {
    focusRouteHeading = true;
  });
  document.addEventListener("astro:page-load", finishRouteLoad);
}
