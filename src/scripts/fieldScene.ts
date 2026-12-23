const TAU = Math.PI * 2;

interface Particle {
  sx: number;
  sy: number;
  sz: number;
  fx: number;
  fy: number;
  fz: number;
  cx: number;
  cy: number;
  cz: number;
  tx: number;
  ty: number;
  tz: number;
  seed: number;
  size: number;
  delay: number;
}

interface Edge {
  a: number;
  b: number;
}

interface Stalk {
  x: number;
  base: number;
  height: number;
  lean: number;
  phase: number;
  width: number;
  layer: number;
  head: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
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

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function rgb(color: [number, number, number], alpha = 1): string {
  return `rgba(${Math.round(color[0])}, ${Math.round(color[1])}, ${Math.round(color[2])}, ${alpha})`;
}

function particleCount(): number {
  const mobile = window.matchMedia("(max-width: 720px), (pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency || 4;
  if (mobile) return 340;
  if (cores <= 4) return 460;
  if (cores <= 8) return 560;
  return 680;
}

function stalkBudget(): { far: number; mid: number; near: number } {
  const mobile = window.matchMedia("(max-width: 720px), (pointer: coarse)").matches;
  if (mobile) return { far: 240, mid: 110, near: 16 };
  return { far: 460, mid: 190, near: 26 };
}

function fibonacciSphere(count: number): Array<[number, number, number]> {
  const points: Array<[number, number, number]> = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / Math.max(count - 1, 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const shell = 1.16;
    points.push([
      Math.cos(theta) * radius * shell,
      y * shell,
      Math.sin(theta) * radius * shell,
    ]);
  }
  return points;
}

function buildEdges(
  points: Array<[number, number, number]>,
  neighbors: number,
  maxDist: number,
): Edge[] {
  const edges: Edge[] = [];
  const seen = new Set<string>();
  const maxSq = maxDist * maxDist;
  for (let i = 0; i < points.length; i += 1) {
    const dists: Array<{ j: number; d: number }> = [];
    for (let j = 0; j < points.length; j += 1) {
      if (i === j) continue;
      const dx = points[i][0] - points[j][0];
      const dy = points[i][1] - points[j][1];
      const dz = points[i][2] - points[j][2];
      dists.push({ j, d: dx * dx + dy * dy + dz * dz });
    }
    dists.sort((a, b) => a.d - b.d);
    for (let k = 0; k < neighbors; k += 1) {
      if (dists[k].d > maxSq) continue;
      const j = dists[k].j;
      const key = i < j ? `${i}:${j}` : `${j}:${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ a: i, b: j });
    }
  }
  return edges;
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(
  gl: WebGLRenderingContext,
  vert: string,
  frag: string,
): WebGLProgram | null {
  const vs = compile(gl, gl.VERTEX_SHADER, vert);
  const fs = compile(gl, gl.FRAGMENT_SHADER, frag);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  return program;
}

const POINT_VERT = `
attribute vec3 aPos;
attribute float aSize;
attribute float aAlpha;
uniform mat4 uMVP;
uniform float uDpr;
varying float vAlpha;
varying float vGlow;
void main() {
  vec4 clip = uMVP * vec4(aPos, 1.0);
  gl_Position = clip;
  float depth = max(clip.w, 0.35);
  gl_PointSize = min(aSize * uDpr * (68.0 / depth), 46.0 * uDpr);
  vAlpha = aAlpha;
  vGlow = clamp(1.25 - depth * 0.16, 0.28, 1.0);
}
`;

const POINT_FRAG = `
precision mediump float;
uniform vec3 uCore;
uniform vec3 uGlow;
varying float vAlpha;
varying float vGlow;
void main() {
  vec2 c = gl_PointCoord - vec2(0.5);
  float d = length(c);
  float core = smoothstep(0.16, 0.0, d);
  float halo = smoothstep(0.5, 0.02, d);
  float bloom = smoothstep(0.5, 0.18, d);
  vec3 color = mix(uGlow, uCore, core);
  float alpha = vAlpha * (halo * 0.55 + bloom * 0.35 + core) * vGlow;
  if (alpha < 0.012) discard;
  gl_FragColor = vec4(color, alpha);
}
`;

const LINE_VERT = `
attribute vec3 aPos;
attribute float aAlpha;
uniform mat4 uMVP;
varying float vAlpha;
void main() {
  gl_Position = uMVP * vec4(aPos, 1.0);
  vAlpha = aAlpha;
}
`;

const LINE_FRAG = `
precision mediump float;
uniform vec3 uColor;
varying float vAlpha;
void main() {
  gl_FragColor = vec4(uColor, vAlpha);
}
`;

function perspective(fov: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fov / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function multiply(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);
  for (let i = 0; i < 4; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      out[i * 4 + j] =
        a[j] * b[i * 4] +
        a[4 + j] * b[i * 4 + 1] +
        a[8 + j] * b[i * 4 + 2] +
        a[12 + j] * b[i * 4 + 3];
    }
  }
  return out;
}

function viewMatrix(yaw: number, pitch: number, dist: number): Float32Array {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const rotY = new Float32Array([
    cy, 0, sy, 0,
    0, 1, 0, 0,
    -sy, 0, cy, 0,
    0, 0, 0, 1,
  ]);
  const rotX = new Float32Array([
    1, 0, 0, 0,
    0, cp, -sp, 0,
    0, sp, cp, 0,
    0, 0, 0, 1,
  ]);
  const trans = new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, -dist, 1,
  ]);
  return multiply(trans, multiply(rotX, rotY));
}

function makeStalks(): Stalk[] {
  const budget = stalkBudget();
  const stalks: Stalk[] = [];
  const pushLayer = (count: number, layer: number): void => {
    for (let i = 0; i < count; i += 1) {
      const spread = layer === 2 ? 1.12 : 1.04;
      stalks.push({
        x: Math.random() * spread - (spread - 1) * 0.5,
        base: layer === 0 ? 0.7 + Math.random() * 0.08 : layer === 1 ? 0.8 + Math.random() * 0.1 : 0.98 + Math.random() * 0.08,
        height:
          layer === 0
            ? 0.12 + Math.random() * 0.16
            : layer === 1
              ? 0.24 + Math.random() * 0.22
              : 0.38 + Math.random() * 0.34,
        lean: (Math.random() - 0.28) * (layer === 2 ? 0.55 : 0.32),
        phase: Math.random() * TAU,
        width: layer === 0 ? 0.55 + Math.random() * 0.4 : layer === 1 ? 0.9 + Math.random() * 0.7 : 1.8 + Math.random() * 1.8,
        layer,
        head: 0.7 + Math.random() * 0.6,
      });
    }
  };
  pushLayer(budget.far, 0);
  pushLayer(budget.mid, 1);
  pushLayer(budget.near, 2);
  return stalks;
}

function makeStars(count: number): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: Math.random(),
      y: Math.random() * 0.72,
      r: 0.4 + Math.random() * 1.3,
      phase: Math.random() * TAU,
    });
  }
  return stars;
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
  const skyPhoto = root.querySelector(".field-sky-photo") as HTMLElement | null;

  cleanupFieldScene();

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const count = particleCount();
  const aspect0 = window.innerWidth / Math.max(window.innerHeight, 1);
  const spanX = aspect0 < 0.85 ? 1.7 : 3.15;
  const targets = fibonacciSphere(count);
  const neighborCount = window.matchMedia("(max-width: 720px)").matches ? 3 : 4;
  const sphereEdges = buildEdges(targets, neighborCount, 0.48);
  const stalks = makeStalks();
  const stars = makeStars(window.matchMedia("(max-width: 720px)").matches ? 70 : 120);
  const fieldLayer = document.createElement("canvas");
  const fieldPhoto = new Image();
  fieldPhoto.decoding = "async";
  const endStyle = skyPhoto
    ? getComputedStyle(skyPhoto.parentElement ?? skyPhoto).getPropertyValue("--field-end")
    : "";
  const endUrl = endStyle
    .trim()
    .replace(/^url\(\s*['"]?/, "")
    .replace(/['"]?\s*\)$/, "");
  if (endUrl) fieldPhoto.src = endUrl;

  const particles: Particle[] = targets.map((target, index) => {
    const seed = Math.random() * TAU;
    const sx = (Math.random() - 0.5) * spanX * 1.9;
    const sy = -1.85 + Math.random() * 0.42;
    const sz = (Math.random() - 0.5) * 2.4;
    return {
      sx,
      sy,
      sz,
      fx: sx * 0.7 + (Math.random() - 0.5) * spanX * 0.7,
      fy: -0.85 + Math.random() * 1.15,
      fz: sz * 0.8 + (Math.random() - 0.5) * 0.8,
      cx: (Math.random() - 0.5) * spanX * 1.85,
      cy: -0.15 + Math.random() * 1.7,
      cz: (Math.random() - 0.5) * 2.6,
      tx: target[0],
      ty: target[1] + 0.18,
      tz: target[2],
      seed,
      size: 1.2 + Math.random() * 1.35,
      delay: (index % 17) * 0.006,
    };
  });

  const cloudPoints = particles.map(
    (particle) => [particle.cx, particle.cy, particle.cz] as [number, number, number],
  );
  const cloudEdges = buildEdges(cloudPoints, neighborCount + 1, 0.78);

  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);
  const cloudLinePos = new Float32Array(cloudEdges.length * 6);
  const cloudLineAlpha = new Float32Array(cloudEdges.length * 2);
  const sphereLinePos = new Float32Array(sphereEdges.length * 6);
  const sphereLineAlpha = new Float32Array(sphereEdges.length * 2);

  let pointerX = 0;
  let pointerY = 0;
  let pointerActive = false;
  let frame = 0;
  let running = false;
  let visible = false;
  let startTime = performance.now();
  let scrollProgress = 0;
  let lastTick = performance.now();

  const isDark = (): boolean => document.documentElement.classList.contains("dark");

  const readProgress = (): void => {
    const rect = root.getBoundingClientRect();
    const span = Math.max(root.offsetHeight - window.innerHeight, 1);
    scrollProgress = clamp(-rect.top / span, 0, 1);
  };

  const currentProgress = (): number => (reducedMotion ? 1 : scrollProgress);

  const syncSky = (): void => {
    if (!skyPhoto) return;
    const sticky = root.querySelector(".field-sticky");
    const rect = (sticky ?? root).getBoundingClientRect();
    const view = Math.max(rect.height, 1);
    skyPhoto.style.height = `${view}px`;
    skyPhoto.style.transform = `translate3d(0, ${(-Math.max(rect.top, 0)).toFixed(1)}px, 0)`;
    const fade = reducedMotion ? 1 : smoothstep(0.01, 0.08, scrollProgress);
    skyPhoto.style.opacity = String(1 - fade);
  };

  const setLineOpacity = (progress: number): void => {
    const glow = smoothstep(0.72, 0.94, progress);
    root.style.setProperty("--sphere-glow", glow.toFixed(3));
    if (!line) return;
    const show = reducedMotion ? 1 : smoothstep(0.84, 0.96, progress);
    line.style.opacity = String(show);
    line.style.transform = `translateY(${(1 - show) * 12}px)`;
  };

  const fillEdges = (
    edges: Edge[],
    linePos: Float32Array,
    lineAlpha: Float32Array,
    time: number,
    strength: number,
    maxLen: number,
  ): void => {
    const maxSq = maxLen * maxLen;
    for (let i = 0; i < edges.length; i += 1) {
      const edge = edges[i];
      const ax = positions[edge.a * 3];
      const ay = positions[edge.a * 3 + 1];
      const az = positions[edge.a * 3 + 2];
      const bx = positions[edge.b * 3];
      const by = positions[edge.b * 3 + 1];
      const bz = positions[edge.b * 3 + 2];
      linePos[i * 6] = ax;
      linePos[i * 6 + 1] = ay;
      linePos[i * 6 + 2] = az;
      linePos[i * 6 + 3] = bx;
      linePos[i * 6 + 4] = by;
      linePos[i * 6 + 5] = bz;
      const dx = ax - bx;
      const dy = ay - by;
      const dz = az - bz;
      const distSq = dx * dx + dy * dy + dz * dz;
      const near = distSq > maxSq ? 0 : 1 - distSq / maxSq;
      const pulse = reducedMotion
        ? 0.7
        : 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(time * 2.1 - i * 0.13));
      const alpha = strength * pulse * near;
      lineAlpha[i * 2] = alpha;
      lineAlpha[i * 2 + 1] = alpha * 0.82;
    }
  };

  const updateParticles = (time: number, progress: number): void => {
    const rise = easeInOut(smoothstep(0.16, 0.4, progress));
    const spread = easeInOut(smoothstep(0.36, 0.58, progress));
    const gather = easeInOut(smoothstep(0.6, 0.86, progress));
    const alive = smoothstep(0.84, 1, progress);
    const breath = reducedMotion ? 1 : 1 + Math.sin(time * 0.7) * 0.038 * alive;

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const localRise = easeInOut(smoothstep(0.16 + p.delay, 0.4 + p.delay, progress));
      const drift = reducedMotion ? 0 : Math.sin(time * 0.7 + p.seed) * 0.045 * (1 - gather);
      const bob = reducedMotion ? 0 : Math.cos(time * 0.55 + p.seed) * 0.03 * (1 - gather);
      const blink = reducedMotion ? 1 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2.4 + p.seed * 3));

      let x = lerp(p.sx, p.fx + drift, localRise);
      let y = lerp(p.sy, p.fy + bob, localRise);
      let z = lerp(p.sz, p.fz, localRise);
      x = lerp(x, p.cx + drift * 0.35, spread);
      y = lerp(y, p.cy + bob * 0.4, spread);
      z = lerp(z, p.cz, spread);
      x = lerp(x, p.tx * breath, gather);
      y = lerp(y, p.ty * breath, gather);
      z = lerp(z, p.tz * breath, gather);

      if (!reducedMotion && pointerActive) {
        const dx = x - pointerX;
        const dy = y - pointerY;
        const dist = Math.hypot(dx, dy) + 0.0001;
        if (dist < 0.62) {
          const force = (1 - dist / 0.62) * 0.2;
          x += (dx / dist) * force;
          y += (dy / dist) * force;
        }
      }

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      const depth = clamp((z + 1.8) / 3.4, 0, 1);
      const appear = reducedMotion ? 1 : smoothstep(0.14, 0.24, progress);
      const firefly = 1 - spread * 0.15;
      sizes[i] = p.size * (1.15 + localRise * 0.55 - gather * 0.2);
      alphas[i] = appear * (0.55 + depth * 0.4) * (spread < 0.85 ? blink * firefly + (1 - firefly) : 1);
    }

    const link = smoothstep(0.42, 0.58, progress) * (1 - smoothstep(0.66, 0.82, progress));
    fillEdges(cloudEdges, cloudLinePos, cloudLineAlpha, time, link * 1.05, 1.2);
    fillEdges(sphereEdges, sphereLinePos, sphereLineAlpha, time, smoothstep(0.68, 0.88, progress), 0.62);
    void rise;
  };

  const drawLand = (time: number, progress: number): void => {
    const ctx = land.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = land.clientWidth;
    const height = land.clientHeight;
    if (land.width !== Math.round(width * dpr) || land.height !== Math.round(height * dpr)) {
      land.width = Math.round(width * dpr);
      land.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const dark = isDark();
    const dusk = smoothstep(0.12, 0.38, progress);
    const night = smoothstep(0.34, 0.62, progress);
    const sphere = smoothstep(0.62, 0.88, progress);
    const fieldFade = 1 - smoothstep(0.58, 0.86, progress);
    const photoReady = fieldPhoto.complete && fieldPhoto.naturalWidth > 0;
    const photoAlpha = photoReady ? 1 - smoothstep(0.5, 0.72, progress) : 0;

    const dayTop: [number, number, number] = dark ? [78, 76, 92] : [138, 132, 148];
    const dayBot: [number, number, number] = dark ? [92, 78, 86] : [168, 150, 148];
    const duskTop: [number, number, number] = dark ? [28, 24, 48] : [62, 52, 86];
    const duskBot: [number, number, number] = dark ? [92, 48, 42] : [168, 96, 72];
    const nightTop: [number, number, number] = dark ? [8, 10, 24] : [16, 20, 42];
    const nightBot: [number, number, number] = dark ? [18, 16, 32] : [28, 26, 48];

    const top = mixRgb(mixRgb(dayTop, duskTop, dusk), nightTop, night);
    const bot = mixRgb(mixRgb(dayBot, duskBot, dusk), nightBot, night);
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, rgb(top));
    sky.addColorStop(0.62, rgb(mixRgb(top, bot, 0.45)));
    sky.addColorStop(1, rgb(bot));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    if (photoReady && photoAlpha > 0.01) {
      const imgW = fieldPhoto.naturalWidth;
      const imgH = fieldPhoto.naturalHeight;
      const imageRatio = imgW / imgH;
      const canvasRatio = width / Math.max(height, 1);
      let dw = width;
      let dh = height;
      let dx = 0;
      let dy = 0;
      if (imageRatio > canvasRatio) {
        dw = height * imageRatio;
        dx = (width - dw) / 2;
      } else {
        dh = width / imageRatio;
        dy = (height - dh) / 2;
      }
      const slices = width < 720 ? 28 : 42;
      ctx.save();
      ctx.globalAlpha = photoAlpha;
      if (dark) ctx.filter = "brightness(0.86) contrast(1.04) saturate(0.96)";
      for (let i = 0; i < slices; i += 1) {
        const v = i / slices;
        const sy = v * imgH;
        const sh = imgH / slices + 1.2;
        const inField = smoothstep(0.52, 0.9, v);
        const sway = reducedMotion
          ? 0
          : Math.sin(time * 0.85 + v * 5.4) * (1.2 + inField * 8) +
            Math.sin(time * 0.31 + v * 2.1) * inField * 3;
        ctx.drawImage(
          fieldPhoto,
          0,
          sy,
          imgW,
          sh,
          dx + sway,
          dy + v * dh,
          dw,
          dh / slices + 1.2,
        );
      }
      ctx.restore();

      const duskWash = ctx.createLinearGradient(0, 0, 0, height);
      duskWash.addColorStop(0, `rgba(48, 32, 72, ${0.08 + dusk * 0.42})`);
      duskWash.addColorStop(0.55, `rgba(120, 58, 48, ${dusk * 0.28})`);
      duskWash.addColorStop(1, `rgba(28, 18, 24, ${dusk * 0.46})`);
      ctx.fillStyle = duskWash;
      ctx.fillRect(0, 0, width, height);
    }

    const horizon = ctx.createLinearGradient(0, height * 0.48, 0, height * 0.82);
    const haze: [number, number, number] = mixRgb([196, 140, 96], [70, 48, 78], night);
    horizon.addColorStop(0, rgb(haze, 0));
    horizon.addColorStop(0.55, rgb(haze, 0.18 + dusk * 0.16));
    horizon.addColorStop(1, rgb(haze, 0));
    ctx.fillStyle = horizon;
    ctx.fillRect(0, height * 0.42, width, height * 0.46);

    const starAlpha = night * (1 - sphere * 0.25);
    if (starAlpha > 0.02) {
      for (const star of stars) {
        const twinkle = reducedMotion ? 0.8 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 1.6 + star.phase));
        ctx.fillStyle = `rgba(255, 244, 220, ${starAlpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(star.x * width, star.y * height, star.r, 0, TAU);
        ctx.fill();
      }
    }

    const shoot = smoothstep(0.46, 0.5, progress) * (1 - smoothstep(0.54, 0.58, progress));
    if (shoot > 0.02 && !reducedMotion) {
      const t = clamp((progress - 0.46) / 0.1, 0, 1);
      const sx = lerp(width * 0.14, width * 0.46, t);
      const sy = lerp(height * 0.16, height * 0.33, t);
      const trail = ctx.createLinearGradient(sx - 70, sy - 28, sx, sy);
      trail.addColorStop(0, "rgba(255, 236, 196, 0)");
      trail.addColorStop(1, `rgba(255, 244, 220, ${0.85 * shoot})`);
      ctx.strokeStyle = trail;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx - 70, sy - 28);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }

    const moonIn = smoothstep(0.28, 0.5, progress) * (1 - sphere * 0.35);
    if (moonIn > 0.02) {
      const mx = width * 0.78;
      const my = height * (0.28 - night * 0.06);
      const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 54);
      glow.addColorStop(0, `rgba(255, 236, 196, ${0.55 * moonIn})`);
      glow.addColorStop(1, "rgba(255, 236, 196, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mx, my, 54, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 244, 220, ${0.92 * moonIn})`;
      ctx.beginPath();
      ctx.arc(mx, my, 13, 0, TAU);
      ctx.fill();
    }

    if (sphere > 0.02) {
      const glow = ctx.createRadialGradient(width * 0.5, height * 0.44, 10, width * 0.5, height * 0.44, Math.min(width, height) * 0.42);
      glow.addColorStop(0, `rgba(255, 214, 140, ${0.22 * sphere})`);
      glow.addColorStop(1, "rgba(255, 214, 140, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }

    const groundTop = height * (0.62 + sphere * 0.16);
    const ground = ctx.createLinearGradient(0, groundTop, 0, height);
    const groundShow = 1 - photoAlpha * 0.82;
    const soil: [number, number, number] = mixRgb(
      dark ? [42, 40, 36] : [78, 70, 58],
      dark ? [12, 12, 18] : [22, 20, 28],
      night,
    );
    ground.addColorStop(0, rgb(soil, 0));
    ground.addColorStop(0.35, rgb(soil, (0.55 * fieldFade + 0.2) * groundShow));
    ground.addColorStop(1, rgb(soil, 0.92 * groundShow));
    ctx.fillStyle = ground;
    ctx.fillRect(0, groundTop - 20, width, height - groundTop + 20);

    const wind = reducedMotion ? 0 : 1;
    const drawnField = photoReady ? 0 : fieldFade;
    const fieldCtx = fieldLayer.getContext("2d");
    if (fieldCtx) {
      if (fieldLayer.width !== land.width || fieldLayer.height !== land.height) {
        fieldLayer.width = land.width;
        fieldLayer.height = land.height;
      }
      fieldCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fieldCtx.clearRect(0, 0, width, height);
    }
    const paint = fieldCtx ?? ctx;
    for (const stalk of stalks) {
      const layerFade = (stalk.layer === 2 ? drawnField : drawnField * (0.75 + night * 0.1));
      if (layerFade < 0.03) continue;
      const sway =
        wind *
        Math.sin(time * (0.7 + stalk.layer * 0.15) + stalk.phase) *
        (6 + stalk.layer * 7) *
        (1 + Math.sin(time * 0.23) * 0.25);
      const x0 = stalk.x * width;
      const y0 = Math.min(height + 8, stalk.base * height + sphere * height * 0.08);
      const x1 = x0 + stalk.lean * width * 0.08 + sway;
      const y1 = y0 - stalk.height * height;
      const stalkColor = mixRgb(
        stalk.layer === 2 ? [92, 84, 62] : [120, 112, 88],
        stalk.layer === 2 ? [28, 26, 30] : [48, 46, 52],
        Math.max(dusk * 0.55, night),
      );
      paint.strokeStyle = rgb(stalkColor, (stalk.layer === 0 ? 0.42 : stalk.layer === 1 ? 0.62 : 0.84) * layerFade);
      paint.lineWidth = stalk.width;
      paint.lineCap = "round";
      paint.beginPath();
      paint.moveTo(x0, y0);
      paint.quadraticCurveTo(x0 + stalk.lean * width * 0.04 + sway * 0.4, (y0 + y1) * 0.52, x1, y1);
      paint.stroke();

      if (stalk.layer > 0) {
        const headColor = mixRgb([176, 156, 98], [92, 78, 64], night);
        paint.fillStyle = rgb(headColor, (stalk.layer === 2 ? 0.72 : 0.4) * layerFade);
        paint.beginPath();
        paint.ellipse(x1 + stalk.lean * 10, y1 + 3, stalk.layer === 2 ? 3.4 : 1.7, stalk.layer === 2 ? 9 : 5.5, stalk.lean * 1.4, 0, TAU);
        paint.fill();
      }
    }
    if (fieldCtx) {
      ctx.save();
      ctx.filter = window.matchMedia("(max-width: 720px)").matches ? "blur(0.6px)" : "blur(1.15px)";
      ctx.drawImage(fieldLayer, 0, 0, width, height);
      ctx.restore();
    }

    const veil = ctx.createLinearGradient(0, height * 0.55, 0, height);
    veil.addColorStop(0, rgb(mixRgb([150, 132, 120], [24, 20, 36], night), 0));
    veil.addColorStop(0.45, rgb(mixRgb([120, 104, 92], [18, 16, 28], night), 0.16 * fieldFade));
    veil.addColorStop(1, rgb(mixRgb([70, 62, 54], [10, 10, 16], night), 0.28 * fieldFade));
    ctx.fillStyle = veil;
    ctx.fillRect(0, height * 0.55, width, height * 0.45);
  };

  const drawFallback = (progress: number): void => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const cx = width / 2;
    const cy = height * 0.46;
    const scale = Math.min(width, height) * 0.28;
    const project = (x: number, y: number, z: number): [number, number] => [
      cx + x * scale * (1.05 - z * 0.08),
      cy - y * scale * (1.05 - z * 0.08),
    ];

    ctx.globalCompositeOperation = "lighter";
    const drawSet = (edges: Edge[], edgeAlphas: Float32Array): void => {
      ctx.lineWidth = 1;
      for (let i = 0; i < edges.length; i += 1) {
        const edge = edges[i];
        const a = project(positions[edge.a * 3], positions[edge.a * 3 + 1], positions[edge.a * 3 + 2]);
        const b = project(positions[edge.b * 3], positions[edge.b * 3 + 1], positions[edge.b * 3 + 2]);
        const alpha = edgeAlphas[i * 2];
        if (alpha < 0.02) continue;
        ctx.strokeStyle = `rgba(242, 214, 150, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
    };
    drawSet(cloudEdges, cloudLineAlpha);
    drawSet(sphereEdges, sphereLineAlpha);

    for (let i = 0; i < particles.length; i += 1) {
      const [px, py] = project(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
      const alpha = alphas[i];
      if (alpha < 0.02) continue;
      ctx.fillStyle = `rgba(255, 236, 186, ${alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, 1.6 + sizes[i], 0, TAU);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    setLineOpacity(progress);
  };

  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: false,
    powerPreference: "low-power",
  });

  const pointProgram = gl ? createProgram(gl, POINT_VERT, POINT_FRAG) : null;
  const lineProgram = gl ? createProgram(gl, LINE_VERT, LINE_FRAG) : null;
  const useGL = Boolean(gl && pointProgram && lineProgram);

  if (!useGL && fallback) fallback.hidden = false;

  const buffers = useGL && gl
    ? {
        pointPos: gl.createBuffer(),
        pointSize: gl.createBuffer(),
        pointAlpha: gl.createBuffer(),
        linePos: gl.createBuffer(),
        lineAlpha: gl.createBuffer(),
      }
    : null;

  const resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    land.width = Math.round(Math.max(1, land.clientWidth) * dpr);
    land.height = Math.round(Math.max(1, land.clientHeight) * dpr);
    if (useGL && gl) gl.viewport(0, 0, canvas.width, canvas.height);
    syncSky();
  };

  const drawLines = (
    linePos: Float32Array,
    lineAlpha: Float32Array,
    edgeCount: number,
    mvp: Float32Array,
  ): void => {
    if (!gl || !lineProgram || !buffers) return;
    gl.uniformMatrix4fv(gl.getUniformLocation(lineProgram, "uMVP"), false, mvp);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.linePos);
    gl.bufferData(gl.ARRAY_BUFFER, linePos, gl.DYNAMIC_DRAW);
    const linePosLoc = gl.getAttribLocation(lineProgram, "aPos");
    gl.enableVertexAttribArray(linePosLoc);
    gl.vertexAttribPointer(linePosLoc, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.lineAlpha);
    gl.bufferData(gl.ARRAY_BUFFER, lineAlpha, gl.DYNAMIC_DRAW);
    const lineAlphaLoc = gl.getAttribLocation(lineProgram, "aAlpha");
    gl.enableVertexAttribArray(lineAlphaLoc);
    gl.vertexAttribPointer(lineAlphaLoc, 1, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.LINES, 0, edgeCount * 2);
  };

  const drawGL = (progress: number): void => {
    if (!gl || !pointProgram || !lineProgram || !buffers) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const aspect = width / Math.max(height, 1);
    const time = (performance.now() - startTime) / 1000;
    const formed = smoothstep(0.62, 1, progress);
    const yaw = reducedMotion ? 0.55 : time * 0.11 * formed + formed * 0.55;
    const pitch = 0.18 + Math.sin(time * 0.16) * (reducedMotion ? 0 : 0.04 * formed);
    const near = aspect < 0.85 ? 5.45 : 3.38;
    const far = aspect < 0.85 ? 6.2 : 4.4;
    const dist = lerp(far, near, formed);
    const mvp = multiply(perspective(Math.PI / 3.15, aspect, 0.1, 24), viewMatrix(yaw, pitch, dist));

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.disable(gl.DEPTH_TEST);

    gl.useProgram(lineProgram);
    gl.uniform3f(gl.getUniformLocation(lineProgram, "uColor"), 0.95, 0.82, 0.55);
    drawLines(cloudLinePos, cloudLineAlpha, cloudEdges.length, mvp);
    drawLines(sphereLinePos, sphereLineAlpha, sphereEdges.length, mvp);

    gl.useProgram(pointProgram);
    gl.uniformMatrix4fv(gl.getUniformLocation(pointProgram, "uMVP"), false, mvp);
    gl.uniform1f(gl.getUniformLocation(pointProgram, "uDpr"), Math.min(window.devicePixelRatio || 1, 1.5));
    gl.uniform3f(gl.getUniformLocation(pointProgram, "uCore"), 1, 0.96, 0.82);
    gl.uniform3f(gl.getUniformLocation(pointProgram, "uGlow"), 0.94, 0.7, 0.34);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.pointPos);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);
    const posLoc = gl.getAttribLocation(pointProgram, "aPos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.pointSize);
    gl.bufferData(gl.ARRAY_BUFFER, sizes, gl.DYNAMIC_DRAW);
    const sizeLoc = gl.getAttribLocation(pointProgram, "aSize");
    gl.enableVertexAttribArray(sizeLoc);
    gl.vertexAttribPointer(sizeLoc, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.pointAlpha);
    gl.bufferData(gl.ARRAY_BUFFER, alphas, gl.DYNAMIC_DRAW);
    const alphaLoc = gl.getAttribLocation(pointProgram, "aAlpha");
    gl.enableVertexAttribArray(alphaLoc);
    gl.vertexAttribPointer(alphaLoc, 1, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, count);

    setLineOpacity(progress);
  };

  const render = (now: number): void => {
    const time = (now - startTime) / 1000;
    readProgress();
    const progress = currentProgress();
    syncSky();
    drawLand(time, progress);
    updateParticles(time, progress);
    if (useGL) drawGL(progress);
    else drawFallback(progress);
  };

  const tick = (now: number): void => {
    frame = 0;
    if (!running) return;
    lastTick = now;
    render(now);
    if (!reducedMotion && visible && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  };

  const start = (): void => {
    if (running) return;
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
      syncSky();
      if (visible) start();
    }
  };

  const onPointer = (event: PointerEvent): void => {
    const rect = canvas.getBoundingClientRect();
    pointerX = ((event.clientX - rect.left) / rect.width) * 2.6 - 1.3;
    pointerY = -(((event.clientY - rect.top) / rect.height) * 2.6 - 1.3);
    pointerActive = true;
  };

  const onPointerLeave = (): void => {
    pointerActive = false;
  };

  const onVisibility = (): void => {
    if (document.hidden) stop();
    else if (visible) start();
  };

  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible && !document.hidden) start();
      else stop();
    },
    { threshold: 0.02 },
  );

  resize();
  readProgress();
  observer.observe(root);
  window.addEventListener("resize", resize);
  window.addEventListener("scroll", onScroll, { passive: true });
  canvas.addEventListener("pointermove", onPointer);
  canvas.addEventListener("pointerleave", onPointerLeave);
  document.addEventListener("visibilitychange", onVisibility);
  const onTheme = (): void => {
    render(performance.now());
  };
  window.addEventListener("theme-change", onTheme);

  if (reducedMotion) render(performance.now());
  else if (root.getBoundingClientRect().top < window.innerHeight * 0.98) start();

  activeCleanup = () => {
    stop();
    observer.disconnect();
    window.removeEventListener("resize", resize);
    window.removeEventListener("scroll", onScroll);
    canvas.removeEventListener("pointermove", onPointer);
    canvas.removeEventListener("pointerleave", onPointerLeave);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("theme-change", onTheme);
  };

  void lastTick;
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
