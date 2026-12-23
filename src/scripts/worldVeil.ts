import { withBase } from "@/utils/url";

let listenersBound = false;
let cleanup: (() => void) | null = null;

type Scene = "blog" | "post" | "about" | "friends" | "projects" | "explore" | "tags" | "plain";

function sceneKind(): Scene {
  const marked = document.querySelector("[data-world]")?.getAttribute("data-world");
  if (
    marked === "blog" ||
    marked === "post" ||
    marked === "about" ||
    marked === "friends" ||
    marked === "projects" ||
    marked === "explore" ||
    marked === "tags"
  ) {
    return marked;
  }
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (path.endsWith("/about") || path === "/about") return "about";
  if (path.endsWith("/friends") || path === "/friends") return "friends";
  if (path.endsWith("/projects") || path === "/projects") return "projects";
  if (path.endsWith("/explore") || path === "/explore") return "explore";
  if (path.includes("/tag")) return "tags";
  if (/\/blog\/.+/.test(path)) return "post";
  if (path.endsWith("/blog") || /\/blog\/\d+$/.test(path)) return "blog";
  return "plain";
}

function plateFor(scene: Scene): string | null {
  if (scene === "post") return withBase("/photos/world/ripples.webp");
  if (scene === "projects") return withBase("/photos/world/sunflower.webp");
  if (scene === "about") return withBase("/photos/world/startrails.webp");
  if (scene === "friends") return withBase("/photos/world/jupiter.webp");
  if (scene === "explore" || scene === "tags") return withBase("/photos/world/frost.webp");
  if (scene === "blog") return withBase("/photos/world/night-sky.webp");
  return null;
}

function mountWorldVeil(): void {
  cleanup?.();
  cleanup = null;
  const canvas = document.getElementById("world-veil");
  if (!(canvas instanceof HTMLCanvasElement)) return;
  if (document.getElementById("home-barley-video")) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = sceneKind();
  const src = plateFor(scene);
  const image = new Image();
  image.decoding = "async";
  if (src) image.src = src;

  let frame = 0;
  let width = 0;
  let height = 0;
  let started = performance.now();

  const resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const draw = (time: number): void => {
    ctx.clearRect(0, 0, width, height);
    if (!src || !image.complete || image.naturalWidth < 1) return;
    const dark = document.documentElement.classList.contains("dark");
    const drift = reduced ? 0 : Math.sin((time - started) * 0.00012) * 10;
    const headerOnly = scene === "post";
    const limit = headerOnly ? Math.min(height * 0.34, 240) : height;
    const scale = Math.max(width / image.naturalWidth, limit / image.naturalHeight) * 1.06;
    const dw = image.naturalWidth * scale;
    const dh = image.naturalHeight * scale;
    const dx = (width - dw) / 2 + drift;
    const dy = (limit - dh) / 2 - drift * 0.3;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, limit);
    ctx.clip();
    ctx.globalAlpha = dark ? (scene === "blog" ? 0.42 : 0.28) : scene === "blog" ? 0.16 : 0.18;
    ctx.drawImage(image, dx, dy, dw, dh);
    if (headerOnly) {
      const fade = ctx.createLinearGradient(0, limit * 0.45, 0, limit);
      fade.addColorStop(0, "rgba(0,0,0,0)");
      fade.addColorStop(1, "rgba(0,0,0,1)");
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, width, limit);
      ctx.restore();
    }
    ctx.restore();

    const wash = ctx.createLinearGradient(0, 0, 0, limit);
    if (dark) {
      wash.addColorStop(0, "rgba(12, 12, 16, 0.28)");
      wash.addColorStop(1, "rgba(12, 12, 16, 0.62)");
    } else {
      wash.addColorStop(0, "rgba(246, 242, 234, 0.55)");
      wash.addColorStop(1, "rgba(246, 242, 234, 0.78)");
    }
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, limit);
    if (headerOnly) {
      const fade = ctx.createLinearGradient(0, limit * 0.4, 0, limit);
      fade.addColorStop(0, "rgba(0,0,0,0)");
      fade.addColorStop(1, "rgba(0,0,0,1)");
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, width, limit);
      ctx.restore();
    }
  };

  const tick = (time: number): void => {
    frame = 0;
    draw(time);
    if (!reduced && !document.hidden) frame = requestAnimationFrame(tick);
  };

  const onVisibility = (): void => {
    if (document.hidden) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    } else if (!reduced && !frame) {
      frame = requestAnimationFrame(tick);
    }
  };

  resize();
  draw(performance.now());
  image.addEventListener("load", () => draw(performance.now()));
  if (!reduced) frame = requestAnimationFrame(tick);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVisibility);
  const onTheme = (): void => draw(performance.now());
  window.addEventListener("theme-change", onTheme);

  cleanup = () => {
    if (frame) cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("theme-change", onTheme);
  };
}

export function initWorldVeil(): void {
  if (!listenersBound) {
    listenersBound = true;
    document.addEventListener("astro:page-load", mountWorldVeil);
    document.addEventListener("astro:before-swap", () => cleanup?.());
  }
  mountWorldVeil();
}
