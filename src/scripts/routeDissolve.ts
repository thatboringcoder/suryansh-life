import type {
  TransitionBeforePreparationEvent,
  TransitionBeforeSwapEvent,
} from "astro:transitions/client";
import { stripBase } from "@/utils/url";

const COVER_MS = 280;
const EMERGE_MS = 320;
const COVER_EASE = "cubic-bezier(0.33, 0, 0.2, 1)";
const EMERGE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

let initialized = false;
let active = false;
let runToken = 0;
let pendingViewTransition: ViewTransition | null = null;

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function queryOverlay(): HTMLElement | null {
  return document.getElementById("route-transition-overlay");
}

function lockScroll(): void {
  document.documentElement.classList.add("curtain-locked");
}

function unlockScroll(): void {
  document.documentElement.classList.remove("curtain-locked");
}

function placeOf(url: URL | undefined, fallback: string): string {
  const path = stripBase(url?.pathname || fallback);
  const search = url?.search || "";
  return `${path}${search}`;
}

function samePlace(event: TransitionBeforePreparationEvent): boolean {
  const from = placeOf(event.from, window.location.pathname);
  const to = placeOf(event.to, "");
  return Boolean(to) && from === to;
}

function markPlate(image: HTMLImageElement): void {
  const overlay = image.closest("#route-transition-overlay");
  if (overlay && !overlay.classList.contains("is-idle")) return;
  image.classList.toggle("is-ready", image.complete && image.naturalWidth > 0);
}

function watchPlates(overlay: HTMLElement): void {
  overlay.querySelectorAll<HTMLImageElement>("img").forEach((image) => {
    if (image.dataset.watched === "1") return;
    image.dataset.watched = "1";
    image.addEventListener("load", () => markPlate(image));
    image.addEventListener("error", () => markPlate(image));
    markPlate(image);
  });
}

function cancelOverlayAnimations(overlay: HTMLElement): void {
  overlay.getAnimations().forEach((animation) => animation.cancel());
  overlay.querySelectorAll<HTMLElement>("[data-dissolve-plate]").forEach((plate) => {
    plate.getAnimations().forEach((animation) => animation.cancel());
  });
}

function animateCover(overlay: HTMLElement): Promise<void> {
  cancelOverlayAnimations(overlay);
  const fromOpacity = overlay.classList.contains("is-idle")
    ? 0
    : Number(overlay.style.opacity || "0");
  overlay.classList.remove("is-idle", "is-leaving");
  overlay.style.opacity = String(fromOpacity);

  const fade = overlay.animate([{ opacity: fromOpacity }, { opacity: 1 }], {
    duration: COVER_MS,
    easing: COVER_EASE,
    fill: "forwards",
  });
  overlay.querySelectorAll<HTMLElement>("[data-dissolve-plate]").forEach((plate) => {
    plate.animate(
      [{ transform: "scale(1.045)" }, { transform: "scale(1)" }],
      { duration: COVER_MS, easing: COVER_EASE, fill: "forwards" },
    );
  });

  return fade.finished.then(
    () => {
      overlay.style.opacity = "1";
    },
    () => undefined,
  );
}

function animateEmerge(overlay: HTMLElement): Promise<void> {
  cancelOverlayAnimations(overlay);
  overlay.classList.add("is-leaving");
  const fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: EMERGE_MS,
    easing: EMERGE_EASE,
    fill: "forwards",
  });
  overlay.querySelectorAll<HTMLElement>("[data-dissolve-plate]").forEach((plate) => {
    plate.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.03)" }],
      { duration: EMERGE_MS, easing: EMERGE_EASE, fill: "forwards" },
    );
  });
  return fade.finished.then(
    () => undefined,
    () => undefined,
  );
}

function resetIdle(overlay: HTMLElement | null): void {
  if (overlay) {
    cancelOverlayAnimations(overlay);
    overlay.style.opacity = "0";
    overlay.classList.add("is-idle");
    overlay.classList.remove("is-leaving");
    overlay.querySelectorAll<HTMLImageElement>("img").forEach((image) => markPlate(image));
  }
  document.documentElement.classList.remove("curtain-active");
  unlockScroll();
  active = false;
  pendingViewTransition = null;
}

export function initRouteDissolve(): void {
  if (initialized) return;
  initialized = true;

  const overlay = queryOverlay();
  if (overlay) watchPlates(overlay);

  document.addEventListener("astro:before-preparation", (rawEvent: Event) => {
    if (reducedMotion()) return;

    const event = rawEvent as TransitionBeforePreparationEvent;
    if (samePlace(event)) return;

    const nextOverlay = queryOverlay();
    if (!nextOverlay) return;

    const token = ++runToken;
    active = true;
    lockScroll();
    document.documentElement.classList.add("curtain-active");
    watchPlates(nextOverlay);
    nextOverlay.querySelectorAll<HTMLImageElement>("img").forEach((image) => {
      image.classList.toggle("is-ready", image.complete && image.naturalWidth > 0);
    });
    const coverDone = animateCover(nextOverlay);

    // Canceled loads may never dispatch astro:page-load. Release the scroll
    // lock without disturbing a newer navigation that owns the overlay.
    const cancel = () => {
      if (token !== runToken || !active) return;
      runToken++;
      resetIdle(nextOverlay);
    };
    event.signal.addEventListener("abort", cancel, { once: true });

    const originalLoader = event.loader;
    event.loader = async () => {
      try {
        await Promise.all([originalLoader(), coverDone]);
        if (event.defaultPrevented) cancel();
      } catch (error) {
        cancel();
        throw error;
      }
    };
  });

  document.addEventListener("astro:before-swap", (rawEvent: Event) => {
    if (!active) return;
    const event = rawEvent as TransitionBeforeSwapEvent;
    event.newDocument.documentElement.classList.add("curtain-active", "curtain-locked");
    pendingViewTransition = event.viewTransition ?? null;
  });

  document.addEventListener("astro:after-swap", () => {
    if (!active || !pendingViewTransition) return;
    pendingViewTransition.ready.catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "AbortError") return;
      console.error(error);
    });
    pendingViewTransition.skipTransition();
  });

  document.addEventListener("astro:page-load", async () => {
    if (!active) return;
    const token = runToken;
    const nextOverlay = queryOverlay();
    const viewTransition = pendingViewTransition;
    pendingViewTransition = null;

    if (viewTransition) {
      await viewTransition.finished.catch(() => undefined);
    }
    if (token !== runToken) return;

    if (!nextOverlay) {
      resetIdle(null);
      return;
    }

    nextOverlay.style.opacity = "1";
    document.documentElement.classList.remove("curtain-active");
    await animateEmerge(nextOverlay);
    if (token === runToken) resetIdle(nextOverlay);
  });

  window.addEventListener("pageshow", () => {
    if (!active) unlockScroll();
  });
}
