let listenersBound = false;
let cleanup: (() => void) | null = null;

type Scene = "constellation" | "blog" | "post" | "about" | "friends" | "plain";

interface Mote {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

interface Node {
  x: number;
  y: number;
  phase: number;
}

function sceneKind(): Scene {
  const marked = document.querySelector("[data-world]")?.getAttribute("data-world");
  if (
    marked === "constellation" ||
    marked === "blog" ||
    marked === "post" ||
    marked === "about" ||
    marked === "friends"
  ) {
    return marked;
  }
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (path.endsWith("/about") || path === "/about") return "about";
  if (path.endsWith("/friends") || path === "/friends") return "friends";
  if (/\/blog\/.+/.test(path)) return "post";
  if (path.endsWith("/blog") || /\/blog\/\d+$/.test(path)) return "blog";
  if (
    path.includes("/tag") ||
    path.endsWith("/explore") ||
    path.endsWith("/projects")
  ) {
    return "constellation";
  }
  return "plain";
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
  const mobile = window.matchMedia("(max-width: 720px)").matches;
  const scene = sceneKind();
  const moteCount = mobile ? 18 : 28;
  const nodeCount = mobile ? 9 : 14;
  const motes: Mote[] = Array.from({ length: moteCount }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.7 + Math.random() * 1.3,
    phase: Math.random() * Math.PI * 2,
    speed: 0.08 + Math.random() * 0.16,
  }));
  const nodes: Node[] = Array.from({ length: nodeCount }, (_, index) => ({
    x: 0.08 + ((index * 0.37) % 0.84),
    y: 0.12 + ((index * 0.23) % 0.74),
    phase: index * 0.7,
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

  const palette = (): { line: string; node: string; soft: string } => {
    const dark = document.documentElement.classList.contains("dark");
    return dark
      ? {
          line: "rgba(255, 226, 170, 0.28)",
          node: "rgba(255, 236, 196, 0.72)",
          soft: "rgba(255, 226, 170, 0.16)",
        }
      : {
          line: "rgba(92, 74, 36, 0.22)",
          node: "rgba(112, 86, 32, 0.55)",
          soft: "rgba(120, 96, 52, 0.12)",
        };
  };

  const drawMotes = (time: number, limit: number, colors: { node: string }): void => {
    for (const mote of motes) {
      const drift = reduced ? 0 : Math.sin(time * 0.0003 * mote.speed + mote.phase) * 8;
      const x = mote.x * width + drift;
      const y = mote.y * limit + (reduced ? 0 : Math.cos(time * 0.00025 + mote.phase) * 6);
      ctx.fillStyle = colors.node;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(x, y, mote.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  };

  const drawWave = (time: number, colors: { line: string }): void => {
    const waveY = height * 0.78;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 8) {
      const y =
        waveY +
        Math.sin(x * 0.012 + (reduced ? 0 : time * 0.0007)) * 10 +
        Math.sin(x * 0.021 - (reduced ? 0 : time * 0.00045)) * 6;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  const drawConstellation = (time: number, colors: { line: string; node: string }): void => {
    const points = nodes.map((node) => {
      const driftX = reduced ? 0 : Math.sin(time * 0.00035 + node.phase) * 10;
      const driftY = reduced ? 0 : Math.cos(time * 0.00028 + node.phase) * 8;
      return {
        x: node.x * width + driftX,
        y: node.y * height + driftY,
      };
    });

    ctx.strokeStyle = colors.line;
    ctx.lineWidth = 1;
    for (let i = 0; i < points.length; i += 1) {
      for (let j = i + 1; j < points.length; j += 1) {
        const dist = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
        if (dist > Math.min(width, height) * 0.28) continue;
        ctx.beginPath();
        ctx.moveTo(points[i].x, points[i].y);
        ctx.lineTo(points[j].x, points[j].y);
        ctx.stroke();
      }
    }

    drawWave(time, colors);

    for (const point of points) {
      const glow = ctx.createRadialGradient(point.x, point.y, 1, point.x, point.y, 16);
      glow.addColorStop(0, colors.node);
      glow.addColorStop(1, "rgba(255, 226, 170, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawInterference = (time: number, colors: { line: string; node: string }): void => {
    const header = document.querySelector("main header");
    const headerBottom = header instanceof HTMLElement ? header.getBoundingClientRect().bottom : 180;
    const limit = Math.max(120, Math.min(headerBottom - 8, height * 0.34));
    const left = width * 0.38;
    const right = width * 0.62;
    const sourceY = Math.min(88, limit * 0.38);
    const phase = reduced ? 0 : time * 0.0011;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, limit);
    ctx.clip();
    for (let ring = 1; ring <= 6; ring += 1) {
      const radius = ring * 18 + Math.sin(phase + ring) * (reduced ? 0 : 2);
      ctx.strokeStyle = colors.line;
      ctx.beginPath();
      ctx.arc(left, sourceY, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(right, sourceY, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = colors.node;
    ctx.beginPath();
    ctx.arc(left, sourceY, 2.4, 0, Math.PI * 2);
    ctx.arc(right, sourceY, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawAbout = (time: number, colors: { line: string; node: string }): void => {
    const cx = width * 0.5;
    const cy = Math.min(168, height * 0.22);
    const spin = reduced ? 0.4 : time * 0.00018;
    ctx.save();
    ctx.strokeStyle = colors.node;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 92 + i * 34, 40 + i * 14, spin + i * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    const angle = reduced ? 0.8 : time * 0.00045;
    const px = cx + Math.cos(angle) * 126;
    const py = cy + Math.sin(angle) * 54;
    ctx.fillStyle = colors.node;
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawFriends = (time: number, colors: { line: string; node: string }): void => {
    const t = reduced ? 0 : time * 0.0006;
    const left = width * 0.28;
    const right = width * 0.72;
    const y = height * 0.24 + Math.sin(t) * 12;
    const mirrorY = height * 0.24 - Math.sin(t) * 12;
    for (const [x, py] of [
      [left, y],
      [right, mirrorY],
    ] as const) {
      const glow = ctx.createRadialGradient(x, py, 2, x, py, 42);
      glow.addColorStop(0, colors.node);
      glow.addColorStop(1, "rgba(255, 230, 180, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, py, 42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = colors.line;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, mirrorY);
    ctx.stroke();
  };

  const draw = (time: number): void => {
    ctx.clearRect(0, 0, width, height);
    const colors = palette();
    if (scene === "post") {
      drawInterference(time, colors);
      return;
    }
    if (scene === "about") {
      drawAbout(time, colors);
      drawMotes(time, height * 0.42, colors);
      return;
    }
    if (scene === "friends") {
      drawFriends(time, colors);
      drawMotes(time, height, colors);
      return;
    }
    if (scene === "blog") {
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 1;
      drawWave(time, colors);
      return;
    }
    if (scene === "constellation") {
      drawConstellation(time, colors);
      return;
    }
    drawMotes(time, height, colors);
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
