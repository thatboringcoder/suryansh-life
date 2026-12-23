const TAU = Math.PI * 2;

interface Spark {
  x: number;
  y: number;
  px: number;
  py: number;
  z: number;
  seed: number;
  size: number;
  heat: number;
  homeX: number;
  homeY: number;
  lag: number;
  orbit: number;
  tilt: number;
  spin: number;
}

interface Cover {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

let listenersBound = false;
let activeCleanup: (() => void) | null = null;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function sparkCount(): number {
  const mobile = window.matchMedia("(max-width: 720px), (pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency || 4;
  if (mobile) return 1600;
  if (cores <= 4) return 2400;
  return 3600;
}

function loadImage(url: string): HTMLImageElement {
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  return image;
}

function ready(image: HTMLImageElement | null): image is HTMLImageElement {
  return Boolean(image && image.complete && image.naturalWidth > 0);
}

function coverRect(
  image: HTMLImageElement,
  width: number,
  height: number,
  zoom = 1,
  panX = 0,
  panY = 0,
): Cover {
  const imageRatio = image.naturalWidth / image.naturalHeight;
  const canvasRatio = width / Math.max(height, 1);
  let dw = width;
  let dh = height;
  if (imageRatio > canvasRatio) dw = height * imageRatio;
  else dh = width / imageRatio;
  dw *= zoom;
  dh *= zoom;
  return {
    dx: (width - dw) / 2 + panX,
    dy: (height - dh) / 2 + panY,
    dw,
    dh,
  };
}

export function cleanupFieldScene(): void {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}

function mountFieldScene(): void {
  const root = document.getElementById("field-scene");
  const canvas = document.getElementById("field-canvas") as HTMLCanvasElement | null;
  const land = document.getElementById("field-land") as HTMLCanvasElement | null;
  const line = document.getElementById("field-line");
  const fallback = document.getElementById("field-fallback");
  if (!root || !canvas || !land) {
    cleanupFieldScene();
    return;
  }

  cleanupFieldScene();

  const skyPhoto = root.querySelector(".field-sky-photo") as HTMLElement | null;
  const mist = root.querySelector(".field-mist") as HTMLElement | null;
  const grain = root.querySelector(".field-grain") as HTMLElement | null;
  const sticky = root.querySelector(".field-sticky") as HTMLElement | null;
  const title = document.querySelector(".home-reveal") as HTMLElement | null;
  const barleyVideo = document.getElementById("home-barley-video") as HTMLVideoElement | null;
  const barleyEnd = document.getElementById("home-barley-end");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = window.matchMedia("(max-width: 720px), (pointer: coarse)").matches;
  const count = sparkCount();
  const wide = window.innerWidth > 800;

  const endPhoto = loadImage(root.dataset.end || "");
  const skyImage = loadImage((wide ? root.dataset.sky : root.dataset.skySmall) || "");
  const moonImage = loadImage(root.dataset.moon || "");
  const fieldImage = loadImage((wide ? root.dataset.field : root.dataset.fieldSmall) || "");
  const farImage = loadImage((wide ? root.dataset.far : root.dataset.farSmall) || "");
  const grassImage = loadImage((wide ? root.dataset.grass : root.dataset.grassSmall) || "");
  if (grain && root.dataset.grain) {
    grain.style.backgroundImage = `url("${root.dataset.grain}")`;
  }

  const sparks: Spark[] = [];
  for (let i = 0; i < count; i += 1) {
    const seed = Math.random() * TAU;
    const homeX = Math.random();
    const homeY = 0.62 + Math.random() * 0.34;
    sparks.push({
      x: 0,
      y: 0,
      px: 0,
      py: 0,
      z: Math.random() * 2 - 1,
      seed,
      size: 0.45 + Math.random() * Math.random() * 2.8,
      heat: Math.random(),
      homeX,
      homeY,
      lag: Math.random(),
      orbit: Math.pow(Math.random(), 0.62),
      tilt: (Math.random() - 0.5) * 1.4,
      spin: 0.35 + Math.random() * 0.9,
    });
  }

  const sprite = document.createElement("canvas");
  sprite.width = 64;
  sprite.height = 64;
  const spriteCtx = sprite.getContext("2d");
  if (spriteCtx) {
    const glow = spriteCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, "rgba(255, 250, 236, 1)");
    glow.addColorStop(0.16, "rgba(255, 206, 128, 0.9)");
    glow.addColorStop(0.42, "rgba(255, 132, 48, 0.28)");
    glow.addColorStop(1, "rgba(255, 90, 24, 0)");
    spriteCtx.fillStyle = glow;
    spriteCtx.fillRect(0, 0, 64, 64);
  }

  const softSprite = document.createElement("canvas");
  softSprite.width = 96;
  softSprite.height = 96;
  const softCtx = softSprite.getContext("2d");
  if (softCtx) {
    const glow = softCtx.createRadialGradient(48, 48, 0, 48, 48, 48);
    glow.addColorStop(0, "rgba(255, 236, 196, 0.55)");
    glow.addColorStop(0.4, "rgba(255, 150, 64, 0.16)");
    glow.addColorStop(1, "rgba(255, 110, 40, 0)");
    softCtx.fillStyle = glow;
    softCtx.fillRect(0, 0, 96, 96);
  }

  let frame = 0;
  let running = false;
  let visible = false;
  let startTime = performance.now();
  let lastTime = startTime;
  let scrollProgress = 0;
  let shownProgress = 0;
  let painted = false;
  let sparksReady = false;
  const onScreen = (): boolean => {
    const rect = root.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight;
  };
  visible = onScreen();

  const isDark = (): boolean => document.documentElement.classList.contains("dark");

  const barleyHeld = (): boolean => {
    if (reducedMotion) return true;
    const state = barleyVideo?.dataset.playbackState;
    if (state === "ended" || state === "reduced-motion" || state === "save-data") return true;
    if (barleyVideo?.ended) return true;
    if (barleyEnd && Number(barleyEnd.style.opacity) > 0.98) return true;
    return false;
  };

  let holdScroll: number | null = null;

  const readProgress = (): void => {
    if (!barleyHeld()) {
      holdScroll = null;
      scrollProgress = 0;
      return;
    }
    if (holdScroll === null) holdScroll = window.scrollY;
    const span = Math.max(root.offsetHeight - window.innerHeight, 1);
    scrollProgress = clamp((window.scrollY - holdScroll) / span, 0, 1);
  };

  const syncSky = (progress: number): void => {
    if (!skyPhoto) return;
    const sticky = root.querySelector(".field-sticky");
    const rect = (sticky ?? root).getBoundingClientRect();
    const view = Math.max(rect.height, 1);
    skyPhoto.style.height = `${view}px`;
    skyPhoto.style.transform = `translate3d(0, ${(-Math.max(rect.top, 0)).toFixed(1)}px, 0)`;
    const hide = painted && progress > 0.02 ? smoothstep(0.02, 0.06, progress) : 0;
    skyPhoto.style.opacity = String(1 - hide);
    if (mist) {
      const mistShow = reducedMotion
        ? 0.16
        : smoothstep(0.14, 0.36, progress) * 0.42 * (1 - smoothstep(0.82, 0.98, progress) * 0.35);
      mist.style.opacity = String(mistShow);
      const moonLit = reducedMotion ? 0.7 : smoothstep(0.4, 0.58, progress);
      mist.style.filter = moonLit > 0.02 ? `brightness(${1 + moonLit * 0.18}) sepia(${moonLit * 0.22})` : "";
    }
    if (grain) {
      const grainShow = reducedMotion ? 0.05 : lerp(0.012, 0.055, smoothstep(0.04, 0.28, progress));
      grain.style.opacity = String(grainShow);
    }
  };

  const setLineOpacity = (progress: number): void => {
    if (!line) return;
    const show = reducedMotion ? 1 : smoothstep(0.9, 0.98, progress);
    line.style.opacity = String(show);
    line.style.transform = `translateY(${(1 - show) * 12}px)`;
  };

  const drawCover = (
    ctx: CanvasRenderingContext2D,
    image: HTMLImageElement,
    width: number,
    height: number,
    alpha: number,
    zoom: number,
    panX: number,
    panY: number,
    filter: string,
  ): void => {
    const box = coverRect(image, width, height, zoom, panX, panY);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (filter) ctx.filter = filter;
    ctx.drawImage(image, box.dx, box.dy, box.dw, box.dh);
    ctx.restore();
  };

  const drawWindPhoto = (
    ctx: CanvasRenderingContext2D,
    image: HTMLImageElement,
    width: number,
    height: number,
    alpha: number,
    time: number,
    wind: number,
    filter: string,
    panX: number,
    panY: number,
    zoom = 1.02,
  ): void => {
    if (alpha < 0.01) return;
    const box = coverRect(image, width, height, zoom, panX, panY);
    if (reducedMotion || wind < 0.02) {
      ctx.save();
      ctx.globalAlpha = alpha;
      if (filter) ctx.filter = filter;
      ctx.drawImage(image, box.dx, box.dy, box.dw, box.dh);
      ctx.restore();
      return;
    }
    const slices = mobile ? 28 : 48;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (filter) ctx.filter = filter;
    for (let i = 0; i < slices; i += 1) {
      const v = i / slices;
      const sy = v * image.naturalHeight;
      const sh = image.naturalHeight / slices + 2.4;
      const inField = smoothstep(0.5, 0.94, v);
      const sway =
        reducedMotion || wind < 0.01
          ? 0
          : Math.sin(time * 0.72 + v * 4.6) * wind * (0.55 + inField * 7.2) +
            Math.sin(time * 0.27 + v * 1.8) * wind * inField * 2.2;
      ctx.drawImage(
        image,
        0,
        sy,
        image.naturalWidth,
        sh,
        box.dx + sway,
        box.dy + v * box.dh,
        box.dw,
        box.dh / slices + 2.4,
      );
    }
    ctx.restore();
  };

  const bandCanvas = document.createElement("canvas");

  const drawMaskedBand = (
    ctx: CanvasRenderingContext2D,
    image: HTMLImageElement,
    width: number,
    height: number,
    alpha: number,
    top: number,
    time: number,
    wind: number,
    filter: string,
    panX: number,
  ): void => {
    if (alpha < 0.01) return;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
    const pixelW = Math.max(1, Math.round(width * dpr));
    const pixelH = Math.max(1, Math.round(height * dpr));
    if (bandCanvas.width !== pixelW || bandCanvas.height !== pixelH) {
      bandCanvas.width = pixelW;
      bandCanvas.height = pixelH;
    }
    const band = bandCanvas.getContext("2d");
    if (!band) return;
    band.setTransform(dpr, 0, 0, dpr, 0, 0);
    band.clearRect(0, 0, width, height);
    drawWindPhoto(band, image, width, height, 1, time, wind, filter, panX, height * 0.04, 1.04);
    const fade = band.createLinearGradient(0, height * top, 0, height * Math.min(1, top + 0.28));
    fade.addColorStop(0, "rgba(0,0,0,0)");
    fade.addColorStop(1, "rgba(0,0,0,1)");
    band.globalCompositeOperation = "destination-in";
    band.fillStyle = fade;
    band.fillRect(0, 0, width, height);
    band.globalCompositeOperation = "source-over";
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(bandCanvas, 0, 0, width, height);
    ctx.restore();
  };

  const heroPath = (
    progress: number,
    time: number,
    width: number,
    height: number,
  ): [number, number, number] => {
    const lift = smoothstep(0.05, 0.18, progress);
    const wander = smoothstep(0.16, 0.36, progress);
    const star = smoothstep(0.34, 0.52, progress);
    const dive = smoothstep(0.5, 0.66, progress);
    const sway = reducedMotion ? 0 : Math.sin(time * 0.7) * 7;
    let x = width * 0.47 + sway * (1 - dive);
    let y = height * 0.8;
    y = lerp(y, height * 0.64, lift);
    x = lerp(x, width * 0.57 + Math.sin(time * 0.85) * (reducedMotion ? 0 : 14), wander);
    y = lerp(y, height * 0.38 + Math.cos(time * 0.55) * (reducedMotion ? 0 : 9), wander);
    x = lerp(x, width * 0.5, star);
    y = lerp(y, height * 0.2, star);
    x = lerp(x, width * 0.5, dive);
    y = lerp(y, height * 0.44, dive);
    const glow = smoothstep(0.045, 0.09, progress) * (1 - smoothstep(0.64, 0.7, progress));
    return [x, y, glow];
  };

  const drawScrims = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    fade: number,
    dark: boolean,
  ): void => {
    if (fade < 0.01) return;
    const top = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(width, height) * 0.72);
    const topA = (dark ? 0.28 : 0.4) * fade;
    top.addColorStop(0, `rgba(28, 26, 34, ${topA})`);
    top.addColorStop(0.52, `rgba(28, 26, 34, ${topA * 0.4})`);
    top.addColorStop(1, "rgba(28, 26, 34, 0)");
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, width, height);
    const bottom = ctx.createLinearGradient(0, height, 0, height * 0.68);
    const botA = 0.42 * fade;
    bottom.addColorStop(0, `rgba(22, 20, 28, ${botA})`);
    bottom.addColorStop(0.5, `rgba(22, 20, 28, ${botA * 0.33})`);
    bottom.addColorStop(1, "rgba(22, 20, 28, 0)");
    ctx.fillStyle = bottom;
    ctx.fillRect(0, 0, width, height);
  };

  const drawLand = (time: number, progress: number): void => {
    const ctx = land.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
    const width = land.clientWidth;
    const height = land.clientHeight;
    if (land.width !== Math.round(width * dpr) || land.height !== Math.round(height * dpr)) {
      land.width = Math.round(width * dpr);
      land.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (progress < 0.02 && !reducedMotion) {
      painted = false;
      ctx.clearRect(0, 0, width, height);
      return;
    }

    const dark = isDark();
    const darkFilter = dark ? "brightness(0.86) contrast(1.04) saturate(0.96)" : "";
    const wind = reducedMotion ? 0 : smoothstep(0.015, 0.12, progress);
    const drift = reducedMotion ? 0 : progress * 16 + Math.sin(time * 0.11) * 3.5 * Math.max(wind, 0.2);
    const dusk = smoothstep(0.12, 0.34, progress);
    const night = smoothstep(0.3, 0.52, progress);
    const endFilter =
      progress < 0.04
        ? darkFilter
        : `${darkFilter} brightness(${lerp(1, 0.9, dusk) * lerp(1, 0.62, night)}) saturate(${lerp(1, 0.78, night)}) contrast(${lerp(1, 1.06, night)})`.trim();

    if (ready(endPhoto)) {
      drawWindPhoto(ctx, endPhoto, width, height, 1, time, wind, endFilter, drift * 0.1, 0, 1);
    }

    if (dusk > 0.01) {
      const wash = ctx.createLinearGradient(0, 0, 0, height);
      wash.addColorStop(0, `rgba(36, 32, 58, ${dusk * 0.16})`);
      wash.addColorStop(0.55, `rgba(62, 40, 36, ${dusk * 0.05})`);
      wash.addColorStop(1, `rgba(18, 14, 16, ${dusk * 0.1})`);
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);
    }

    if (ready(skyImage) && night > 0.01) {
      const pixelW = Math.max(1, Math.round(width * dpr));
      const pixelH = Math.max(1, Math.round(height * dpr));
      if (bandCanvas.width !== pixelW || bandCanvas.height !== pixelH) {
        bandCanvas.width = pixelW;
        bandCanvas.height = pixelH;
      }
      const skyCtx = bandCanvas.getContext("2d");
      if (skyCtx) {
        skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        skyCtx.clearRect(0, 0, width, height);
        const skyFilter = dark
          ? "brightness(0.92) contrast(1.08) saturate(0.8)"
          : "brightness(1.02) saturate(0.78) contrast(1.06)";
        drawCover(skyCtx, skyImage, width, height * 0.72, 1, 1.06, -drift * 0.18, -night * 8, skyFilter);
        const skyFade = skyCtx.createLinearGradient(0, height * 0.08, 0, height * 0.68);
        skyFade.addColorStop(0, "rgba(0,0,0,1)");
        skyFade.addColorStop(0.55, "rgba(0,0,0,0.88)");
        skyFade.addColorStop(0.82, "rgba(0,0,0,0.28)");
        skyFade.addColorStop(1, "rgba(0,0,0,0)");
        skyCtx.globalCompositeOperation = "destination-in";
        skyCtx.fillStyle = skyFade;
        skyCtx.fillRect(0, 0, width, height);
        skyCtx.globalCompositeOperation = "source-over";
        ctx.save();
        ctx.globalAlpha = night * 0.94;
        ctx.drawImage(bandCanvas, 0, 0, width, height);
        ctx.restore();
      }
    }

    const moonIn = smoothstep(0.38, 0.56, progress) * (1 - smoothstep(0.9, 1, progress) * 0.18);
    if (ready(moonImage) && moonIn > 0.02) {
      const radius = Math.min(width, height) * (mobile ? 0.068 : 0.052);
      const mx = width * 0.78 - drift * 0.18;
      const my = height * (0.18 - night * 0.015);

      // Uneven, very faint scatter. Several offset washes, not one circular halo.
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const washes: Array<[number, number, number, number]> = [
        [mx - radius * 0.55, my + radius * 0.35, radius * 3.4, 0.055],
        [mx + radius * 0.8, my - radius * 0.45, radius * 2.5, 0.034],
        [mx + radius * 0.15, my + radius * 1.15, radius * 2.9, 0.04],
        [mx - radius * 1.1, my - radius * 0.2, radius * 2.2, 0.026],
      ];
      for (const [gx, gy, gr, ga] of washes) {
        const glow = ctx.createRadialGradient(gx, gy, radius * 0.2, gx, gy, gr);
        glow.addColorStop(0, `rgba(255, 214, 170, ${ga * moonIn})`);
        glow.addColorStop(0.45, `rgba(232, 196, 150, ${ga * moonIn * 0.35})`);
        glow.addColorStop(1, "rgba(220, 186, 146, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
      }
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = moonIn * (dark ? 0.9 : 0.94);
      ctx.filter = dark
        ? "brightness(0.96) sepia(0.18) saturate(1.15)"
        : "brightness(1.02) sepia(0.16) saturate(1.12)";
      ctx.drawImage(moonImage, mx - radius, my - radius, radius * 2, radius * 2);
      ctx.restore();

      // Thin haze drifting across the lower limb.
      const hazeShift = reducedMotion ? 0 : Math.sin(time * 0.07) * radius * 0.35;
      ctx.save();
      ctx.beginPath();
      ctx.arc(mx, my, radius * 0.98, 0, TAU);
      ctx.clip();
      ctx.globalCompositeOperation = "screen";
      const haze = ctx.createLinearGradient(
        mx - radius,
        my + radius * 0.05,
        mx + radius,
        my + radius * 0.72,
      );
      haze.addColorStop(0, "rgba(210, 206, 198, 0)");
      haze.addColorStop(0.42, `rgba(214, 208, 196, ${0.16 * moonIn})`);
      haze.addColorStop(0.62, `rgba(198, 196, 190, ${0.1 * moonIn})`);
      haze.addColorStop(1, "rgba(190, 188, 184, 0)");
      ctx.fillStyle = haze;
      ctx.fillRect(mx - radius + hazeShift, my - radius, radius * 2, radius * 2);
      ctx.restore();

      // Moonlight falling onto the mist and the field.
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const fall = ctx.createRadialGradient(mx, my + radius, radius * 0.4, width * 0.62, height * 0.78, height * 0.72);
      fall.addColorStop(0, `rgba(255, 220, 176, ${0.07 * moonIn})`);
      fall.addColorStop(0.38, `rgba(214, 196, 164, ${0.035 * moonIn})`);
      fall.addColorStop(1, "rgba(180, 170, 150, 0)");
      ctx.fillStyle = fall;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    drawScrims(ctx, width, height, 1 - night * 0.85, dark);

    const gatherGlow = smoothstep(0.54, 0.74, progress);
    const ember = smoothstep(0.88, 0.98, progress);
    if (gatherGlow > 0.02 || reducedMotion) {
      const pulse = reducedMotion ? 1 : 0.94 + Math.sin(time * 0.55) * 0.05 + Math.sin(time * 1.2) * 0.02;
      const radius = Math.min(width, height) * lerp(0.05, 0.12, gatherGlow) * pulse;
      const glow = ctx.createRadialGradient(width * 0.5, height * 0.44, 2, width * 0.5, height * 0.44, radius * 2.1);
      const strength = Math.max(gatherGlow, reducedMotion ? 1 : 0) * (0.045 + ember * 0.02);
      glow.addColorStop(0, `rgba(255, 228, 176, ${0.22 * strength})`);
      glow.addColorStop(0.4, `rgba(255, 156, 64, ${0.06 * strength})`);
      glow.addColorStop(1, "rgba(255, 130, 40, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }

    const [hx, hy, hGlow] = heroPath(progress, time, width, height);
    if (hGlow > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const halo = ctx.createRadialGradient(hx, hy, 0, hx, hy, 18);
      halo.addColorStop(0, `rgba(255, 246, 220, ${0.95 * hGlow})`);
      halo.addColorStop(0.28, `rgba(255, 196, 110, ${0.38 * hGlow})`);
      halo.addColorStop(1, "rgba(255, 170, 70, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(hx, hy, 18, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    painted = true;
  };

  const placeSparks = (width: number, height: number): void => {
    for (const spark of sparks) {
      spark.x = spark.homeX * width;
      spark.y = spark.homeY * height;
      spark.px = spark.x;
      spark.py = spark.y;
    }
    sparksReady = true;
  };

  const stepSparks = (time: number, progress: number, width: number, height: number): void => {
    if (!sparksReady) placeSparks(width, height);
    const gather = smoothstep(0.42, 0.64, progress);
    const split = smoothstep(0.72, 0.86, progress);
    const ember = smoothstep(0.86, 0.97, progress);
    const cx = width * 0.5;
    const cy = height * 0.44;
    const live = reducedMotion ? 0 : time;
    const follow = reducedMotion ? 1 : 0.16;
    const span = Math.min(width, height);

    for (let i = 0; i < sparks.length; i += 1) {
      const spark = sparks[i];
      spark.px = spark.x;
      spark.py = spark.y;

      const fieldX = spark.homeX * width;
      const fieldY = spark.homeY * height;
      const windX = reducedMotion ? 0 : Math.sin(live * 0.72 + spark.seed) * 8;
      const windY = reducedMotion ? 0 : Math.cos(live * 0.48 + spark.seed * 1.3) * 4;
      const fireflyLift = spark.lag > 0.94 ? smoothstep(0.12, 0.32, progress) : 0;
      const liftX = fieldX + windX + Math.sin(spark.seed + live * 0.6) * 10 * fireflyLift;
      const liftY = fieldY + windY - fireflyLift * (28 + spark.lag * 36);

      const dx = liftX - cx;
      const dy = liftY - cy;
      const startR = Math.hypot(dx, dy) || 1;
      const startA = Math.atan2(dy, dx);
      const inward = gather * gather;
      const shell = span * (0.028 + spark.orbit * 0.12);
      const spiralR = lerp(startR, shell, Math.min(1, inward * 1.15));
      const spiralA = startA + gather * (3.4 + spark.lag * 2.6) + live * spark.spin * (0.22 + gather * 0.9);
      const curl = reducedMotion
        ? 0
        : Math.sin(live * 0.9 + spark.seed * 1.7) * (2 + gather * 7) +
          Math.cos(live * 0.37 + spark.tilt * 4) * gather * 4;
      const tremble = reducedMotion ? 0 : Math.sin(live * 1.7 + spark.seed) * (0.6 + gather * 1.8);
      const coreX = cx + Math.cos(spiralA) * spiralR * (1.04 + spark.tilt * 0.1) + curl + tremble;
      const coreY = cy + Math.sin(spiralA) * spiralR * (0.86 + spark.tilt * 0.08) + spark.z * span * 0.018;

      const wave = split * (1 - ember);
      const waveR = spiralR + wave * span * (0.11 + spark.orbit * 0.2);
      const waveA = spiralA + wave * 0.55;
      const splitX = cx + Math.cos(waveA) * waveR + curl * 0.4;
      const splitY = cy + Math.sin(waveA) * waveR * 0.9;

      const breath = reducedMotion ? 1 : 1 + Math.sin(live * 0.48) * 0.06;
      const emberR = span * (0.022 + spark.orbit * 0.062) * breath;
      const emberA = spark.seed + live * spark.spin * 0.55;
      const emberX = cx + Math.cos(emberA) * emberR * (1.05 + spark.tilt * 0.06) + curl * 0.35;
      const emberY = cy + Math.sin(emberA) * emberR * 0.9;

      let tx = lerp(liftX, coreX, gather);
      let ty = lerp(liftY, coreY, gather);
      tx = lerp(tx, splitX, wave);
      ty = lerp(ty, splitY, wave);
      tx = lerp(tx, emberX, ember);
      ty = lerp(ty, emberY, ember);

      spark.x = lerp(spark.x, tx, follow);
      spark.y = lerp(spark.y, ty, follow);
      spark.z = Math.sin(spark.seed + live * 0.28) * 0.85;
    }
  };

  const sparkAlpha = (spark: Spark, progress: number): number => {
    const gather = smoothstep(0.42, 0.64, progress);
    const firefly = spark.lag > 0.94 ? 1 : 0;
    const appearField = firefly * smoothstep(0.1, 0.22, progress) * (1 - gather * 0.2);
    const appearCore = smoothstep(0.34 + spark.lag * 0.1, 0.54, progress);
    const appear = Math.max(appearField, appearCore);
    const depth = clamp(1 - Math.abs(spark.z) * 0.38, 0.28, 1);
    const blink =
      firefly && gather < 0.25 ? 0.55 + 0.45 * Math.sin(spark.seed * 3 + performance.now() * 0.0024) : 1;
    const lift = 0.14 + spark.heat * 0.28 + gather * 0.08;
    return appear * depth * lift * blink;
  };

  const compositeSparks = (progress: number, time: number): void => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      sparksReady = false;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const gathered = smoothstep(0.46, 0.68, progress);
    const trail = reducedMotion ? 1 : lerp(0.42, 0.16, gathered);
    if (reducedMotion || progress < 0.045) ctx.clearRect(0, 0, width, height);
    else {
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = `rgba(0, 0, 0, ${trail})`;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "source-over";
    }

    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (let i = 0; i < sparks.length; i += 1) {
      const spark = sparks[i];
      const alpha = sparkAlpha(spark, progress);
      if (alpha < 0.015) continue;
      const depthSoft = 1 + Math.abs(spark.z) * 2.1;
      const size = (0.24 + spark.size * 0.32) * depthSoft * (spark.lag > 0.985 ? 1.25 : 1) * (1 - gathered * 0.18);
      const dx = spark.x - spark.px;
      const dy = spark.y - spark.py;
      const travel = dx * dx + dy * dy;
      if (!reducedMotion && gathered > 0.2 && travel > 0.12) {
        const streak = Math.min(22, Math.sqrt(travel) * 2.1);
        ctx.globalAlpha = Math.min(0.28, alpha * 0.55);
        ctx.strokeStyle = spark.heat > 0.72 ? "rgba(255, 236, 196, 0.9)" : "rgba(255, 168, 78, 0.8)";
        ctx.lineWidth = Math.max(0.35, size * 0.32);
        ctx.beginPath();
        ctx.moveTo(spark.x - dx * (streak / Math.max(Math.sqrt(travel), 0.001)), spark.y - dy * (streak / Math.max(Math.sqrt(travel), 0.001)));
        ctx.lineTo(spark.x, spark.y);
        ctx.stroke();
      }
      ctx.globalAlpha = Math.min(0.72, alpha);
      if (Math.abs(spark.z) > 0.5) {
        ctx.drawImage(softSprite, spark.x - size * 2.1, spark.y - size * 2.1, size * 4.2, size * 4.2);
      } else {
        ctx.drawImage(sprite, spark.x - size, spark.y - size, size * 2, size * 2);
      }
    }

    const split = smoothstep(0.74, 0.88, progress) * (1 - smoothstep(0.93, 1, progress));
    if (split > 0.02) {
      const radius = Math.min(width, height) * lerp(0.08, 0.3, smoothstep(0.74, 0.96, progress));
      const ring = ctx.createRadialGradient(width * 0.5, height * 0.44, radius * 0.78, width * 0.5, height * 0.44, radius * 1.08);
      ring.addColorStop(0, "rgba(255, 214, 150, 0)");
      ring.addColorStop(0.55, `rgba(255, 206, 140, ${0.08 * split})`);
      ring.addColorStop(1, "rgba(255, 214, 150, 0)");
      ctx.fillStyle = ring;
      ctx.fillRect(0, 0, width, height);
    }

    const [hx, hy, hGlow] = heroPath(progress, time, width, height);
    if (hGlow > 0.02) {
      ctx.globalAlpha = hGlow;
      ctx.drawImage(sprite, hx - 7, hy - 7, 14, 14);
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  };

  const resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
    canvas.width = Math.round(Math.max(1, canvas.clientWidth) * dpr);
    canvas.height = Math.round(Math.max(1, canvas.clientHeight) * dpr);
    land.width = Math.round(Math.max(1, land.clientWidth) * dpr);
    land.height = Math.round(Math.max(1, land.clientHeight) * dpr);
    sparksReady = false;
    syncSky(shownProgress);
  };

  const render = (now: number): void => {
    const dt = Math.min(0.12, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const time = (now - startTime) / 1000;
    readProgress();
    const target = reducedMotion ? 1 : scrollProgress;
    const ease = 1 - Math.exp(-dt * 9.5);
    shownProgress = reducedMotion ? 1 : lerp(shownProgress, target, ease);
    if (Math.abs(target - shownProgress) < 0.0004) shownProgress = target;
    const progress = shownProgress;
    const held = barleyHeld();
    if (sticky) sticky.style.opacity = held ? "1" : "0";
    if (title) {
      const titleShow = held ? 1 - smoothstep(0.01, 0.08, progress) : 1;
      title.style.opacity = String(titleShow);
    }
    if (!held) {
      const landCtx = land.getContext("2d");
      const sparkCtx = canvas.getContext("2d");
      landCtx?.clearRect(0, 0, land.width, land.height);
      sparkCtx?.clearRect(0, 0, canvas.width, canvas.height);
      painted = false;
      return;
    }
    drawLand(time, progress);
    syncSky(progress);
    stepSparks(time, progress, canvas.clientWidth, canvas.clientHeight);
    compositeSparks(progress, time);
    setLineOpacity(progress);
  };

  const tick = (now: number): void => {
    frame = 0;
    if (!running) return;
    render(now);
    visible = onScreen();
    if (!reducedMotion && visible && !document.hidden) frame = requestAnimationFrame(tick);
    else running = false;
  };

  const start = (): void => {
    if (!running) lastTime = performance.now();
    running = true;
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const stop = (): void => {
    running = false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  const onScroll = (): void => {
    readProgress();
    if (reducedMotion) render(performance.now());
    else {
      render(performance.now());
      visible = onScreen();
      if (visible) start();
    }
  };

  const onVisibility = (): void => {
    if (document.hidden) stop();
    else if (onScreen()) start();
  };

  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting) || onScreen();
      if (visible && !document.hidden) start();
      else stop();
    },
    { threshold: 0 },
  );

  resize();
  readProgress();
  shownProgress = reducedMotion ? 1 : scrollProgress;
  observer.observe(root);
  window.addEventListener("resize", resize);
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  const onTheme = (): void => {
    render(performance.now());
  };
  window.addEventListener("theme-change", onTheme);
  const onPhoto = (): void => {
    if (visible || reducedMotion) render(performance.now());
  };
  for (const image of [endPhoto, skyImage, moonImage, fieldImage, farImage, grassImage]) {
    image.addEventListener("load", onPhoto);
  }

  if (fallback) fallback.hidden = true;

  if (reducedMotion) render(performance.now());
  else if (root.getBoundingClientRect().top < window.innerHeight * 0.98) start();

  activeCleanup = () => {
    stop();
    observer.disconnect();
    window.removeEventListener("resize", resize);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("theme-change", onTheme);
  };
}

export function initFieldScene(): void {
  if (!listenersBound) {
    listenersBound = true;
    document.addEventListener("astro:before-swap", cleanupFieldScene);
    document.addEventListener("astro:page-load", () => {
      mountFieldScene();
    });
  }
  mountFieldScene();
}
