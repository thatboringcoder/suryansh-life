import { withBase } from "@/utils/url";

function fade(start: number, end: number, position: number): number {
  const t = Math.max(0, Math.min(1, (position - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function mountFieldScene(root: HTMLElement): () => void {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const connection = (navigator as Navigator & {
    connection?: EventTarget & { saveData?: boolean };
  }).connection;
  const mobile = matchMedia("(max-width: 720px), (pointer: coarse)");
  const credit = root.querySelector<HTMLElement>(".field-credit")!;
  const sky = root.querySelector<HTMLVideoElement>('[data-clip="sky"]')!;
  const embers = root.querySelector<HTMLVideoElement>('[data-clip="embers"]')!;
  const session = new AbortController();
  const { signal } = session;
  let frame = 0;
  let visible = true;

  // Keep the still underneath until a frame is actually playing. A rejected
  // autoplay request or failed download should leave the photograph visible.
  for (const video of [sky, embers]) {
    video.addEventListener("playing", () => video.classList.add("playing"), { signal });
    video.addEventListener("error", () => video.classList.remove("playing"), { signal });
  }

  function syncClip(video: HTMLVideoElement, near: boolean, play: boolean) {
    if (near && !video.hasAttribute("src")) {
      const size = video === sky ? (mobile.matches ? 720 : 1280) : (mobile.matches ? 480 : 720);
      const ext = video.canPlayType('video/webm; codecs="vp9"') ? "webm" : "mp4";
      video.src = withBase(`/footage/${video.dataset.clip}-${size}.${ext}`);
      video.preload = "auto";
    }
    if (!play) {
      video.pause();
    } else if (video.paused && !video.error) {
      void video.play().catch(() => video.classList.remove("playing"));
    }
  }

  function render() {
    frame = 0;
    // Relative to the sticky section, even on history restoration or an
    // early swipe while the original opening is still playing underneath.
    const rect = root.getBoundingClientRect();
    const span = Math.max(1, rect.height - innerHeight);
    const p = Math.max(0, Math.min(1, -rect.top / span));
    const still = motion.matches || !!connection?.saveData;
    const live = !still && visible && !document.hidden && rect.bottom > 0 && rect.top < innerHeight;
    const night = fade(0.26, 0.52, p);
    const settle = fade(0.78, 0.96, p);
    const core = fade(0.55, 0.78, p);
    const set = (name: string, value: number) => root.style.setProperty(name, value.toFixed(4));

    root.classList.toggle("is-live", live && p > 0.08);
    set("--join", fade(0.01, 0.09, p));
    set("--dusk", fade(0.06, 0.34, p));
    set("--night", night);
    set("--moon", fade(0.35, 0.54, p) * (1 - settle * 0.42));
    set("--flies", fade(0.09, 0.27, p) * (1 - fade(0.48, 0.88, p) * 0.88));
    set("--sparks", core * (1 - settle * 0.55));
    set("--spread", still ? 1 : 1.55 - core * 0.55 - settle * 0.45);
    set("--core", core);
    set("--ember", 1 - settle * 0.46);
    set("--bio", fade(0.83, 0.93, p));
    credit.hidden = p < 0.1;

    syncClip(sky, live && p > 0.16, live && night > 0);
    syncClip(embers, live && p > 0.45, live && core > 0);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    renderNow();
  });
  function renderNow() {
    cancelAnimationFrame(frame);
    render();
  }
  observer.observe(root);
  window.addEventListener("scroll", schedule, { passive: true, signal });
  window.addEventListener("resize", schedule, { signal });
  window.addEventListener("pageshow", renderNow, { signal });
  document.addEventListener("visibilitychange", renderNow, { signal });
  motion.addEventListener("change", renderNow, { signal });
  connection?.addEventListener("change", renderNow, { signal });
  render();

  return () => {
    session.abort();
    cancelAnimationFrame(frame);
    observer.disconnect();
    sky.pause();
    embers.pause();
  };
}

let current: HTMLElement | null = null;
let cleanup: (() => void) | undefined;
function mount() {
  const root = document.getElementById("field-scene");
  if (!root || root === current) return;
  current = root;
  cleanup = mountFieldScene(root);
}
document.addEventListener("astro:before-swap", () => {
  cleanup?.();
  cleanup = undefined;
  current = null;
});
document.addEventListener("astro:page-load", mount);
mount();
