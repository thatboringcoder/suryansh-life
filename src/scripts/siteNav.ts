import { stripBase } from "@/utils/url";

const SCROLL_TOP_THRESHOLD = 320;

let initialized = false;

function getNavRoot(): HTMLElement | null {
  return document.getElementById("site-nav");
}

function getTopButton(): HTMLElement | null {
  return document.getElementById("site-nav-top");
}

function syncNavState(): void {
  const path: string = stripBase(window.location.pathname);
  const root = getNavRoot();
  if (root) {
    root.setAttribute("data-surface", path === "/" ? "video" : "page");
  }

  document.querySelectorAll<HTMLElement>("[data-nav-item]").forEach((el) => {
    const rawHref: string | null = el.getAttribute("data-nav-href");
    if (!rawHref) return;
    const href: string = stripBase(rawHref);
    const isActive: boolean =
      href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
    el.setAttribute("data-active", String(isActive));
    if (isActive) {
      el.setAttribute("aria-current", "page");
    } else {
      el.removeAttribute("aria-current");
    }
  });
}

function updateScrollTopVisibility(): void {
  const topBtn = getTopButton();
  if (!topBtn) return;
  const showTop: boolean = window.scrollY > SCROLL_TOP_THRESHOLD;
  topBtn.classList.toggle("hidden", !showTop);
  topBtn.classList.toggle("inline-flex", showTop);
}

function handleNavClick(event: MouseEvent): void {
  const target: EventTarget | null = event.target;
  if (!(target instanceof Element)) return;

  if (target.closest("#site-nav-theme")) {
    window.__toggleTheme?.(event.clientX, event.clientY);
    return;
  }

  if (target.closest("#site-nav-top")) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

export function initSiteNav(): void {
  if (!initialized) {
    initialized = true;

    document.addEventListener("click", handleNavClick);
    window.addEventListener("scroll", updateScrollTopVisibility, {
      passive: true,
    });
    window.addEventListener("resize", updateScrollTopVisibility, {
      passive: true,
    });

    document.addEventListener("astro:after-swap", () => {
      syncNavState();
      updateScrollTopVisibility();
    });

    document.addEventListener("astro:page-load", () => {
      syncNavState();
      updateScrollTopVisibility();
    });
  }

  syncNavState();
  updateScrollTopVisibility();
}
