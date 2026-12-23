let listenersBound = false;
let cleanup: (() => void) | null = null;

interface Mote {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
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
  const friends = Boolean(document.querySelector("[data-world='friends']"));
  const post = Boolean(document.querySelector("[data-world='post']"));
  const count = window.matchMedia("(max-width: 720px)").matches ? 28 : 46;
  const motes: Mote[] = Array.from({ length: count }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.6 + Math.random() * 1.4,
    phase: Math.random() * Math.PI * 2,
    speed: 0.08 + Math.random() * 0.16,
  }));

  let frame = 0;
  let width = 0;
  let height = 0;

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
    const dark = document.documentElement.classList.contains("dark");
    const limit = post ? height * 0.28 : height;
    for (const mote of motes) {
      const drift = reduced ? 0 : Math.sin(time * 0.0003 * mote.speed + mote.phase) * 10;
      const x = mote.x * width + drift;
      const y = mote.y * limit + (reduced ? 0 : Math.cos(time * 0.00025 + mote.phase) * 8);
      ctx.fillStyle = dark ? "rgba(255, 226, 170, 0.28)" : "rgba(120, 96, 52, 0.16)";
      ctx.beginPath();
      ctx.arc(x, y, mote.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (friends) {
      const t = reduced ? 0 : time * 0.0006;
      const left = width * 0.28;
      const right = width * 0.72;
      const y = height * 0.22 + Math.sin(t) * 10;
      const mirrorY = height * 0.22 - Math.sin(t) * 10;
      for (const [x, py] of [
        [left, y],
        [right, mirrorY],
      ] as const) {
        const glow = ctx.createRadialGradient(x, py, 2, x, py, 36);
        glow.addColorStop(0, dark ? "rgba(255, 230, 180, 0.55)" : "rgba(168, 132, 64, 0.28)");
        glow.addColorStop(1, "rgba(255, 230, 180, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, py, 36, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = dark ? "rgba(255, 226, 170, 0.22)" : "rgba(120, 96, 52, 0.16)";
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, mirrorY);
      ctx.stroke();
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
  draw(0);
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
