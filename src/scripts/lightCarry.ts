let listenersBound = false;
let clearTimer = 0;

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function removeCarry(): void {
  document.getElementById("light-carry")?.remove();
  if (clearTimer) {
    window.clearTimeout(clearTimer);
    clearTimer = 0;
  }
}

function playCarry(): void {
  if (reducedMotion()) return;
  removeCarry();

  const canvas = document.createElement("canvas");
  canvas.id = "light-carry";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;inset:0;z-index:40;pointer-events:none;width:100%;height:100%;";
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    removeCarry();
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const dark = document.documentElement.classList.contains("dark");
  const start = performance.now();
  const duration = 480;

  const frame = (now: number): void => {
    const t = Math.min(1, (now - start) / duration);
    ctx.clearRect(0, 0, width, height);
    const fade = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
    for (let i = 0; i < 7; i += 1) {
      const x = width * (0.12 + i * 0.12) + t * width * 0.18;
      const y = height * (0.28 + (i % 3) * 0.16) - t * 24;
      const glow = ctx.createRadialGradient(x, y, 1, x, y, 28);
      glow.addColorStop(0, dark ? `rgba(255, 236, 196, ${0.55 * fade})` : `rgba(168, 132, 64, ${0.38 * fade})`);
      glow.addColorStop(1, "rgba(255, 236, 196, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 28, 0, Math.PI * 2);
      ctx.fill();
    }
    if (t < 1 && document.getElementById("light-carry") === canvas) {
      requestAnimationFrame(frame);
    }
  };

  requestAnimationFrame(frame);
  clearTimer = window.setTimeout(removeCarry, duration + 40);
}

export function initLightCarry(): void {
  if (listenersBound) return;
  listenersBound = true;
  document.addEventListener("astro:before-preparation", () => {
    playCarry();
  });
  document.addEventListener("astro:before-swap", () => {
    removeCarry();
  });
}
