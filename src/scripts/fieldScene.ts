const TAU = Math.PI * 2;

interface Particle {
  sx: number;
  sy: number;
  sz: number;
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

function particleCount(): number {
  const mobile = window.matchMedia("(max-width: 720px), (pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency || 4;
  if (mobile || cores <= 4) return 380;
  if (cores <= 8) return 620;
  return 760;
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

export function cleanupFieldScene(): void {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}

function mountFieldScene(): void {
  const root = document.getElementById("field-scene");
  const canvas = document.getElementById("field-canvas") as HTMLCanvasElement | null;
  const line = document.getElementById("field-line");
  const fallback = document.getElementById("field-fallback");
  if (!root || !canvas) {
    cleanupFieldScene();
    return;
  }
  const skyPhoto = root.querySelector(".field-sky-photo") as HTMLElement | null;

  cleanupFieldScene();

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const count = particleCount();
  const aspect0 = window.innerWidth / Math.max(window.innerHeight, 1);
  const spanX = aspect0 < 0.85 ? 1.62 : 3.05;
  const targets = fibonacciSphere(count);
  const neighborCount = window.matchMedia("(max-width: 720px)").matches ? 4 : 5;
  const sphereEdges = buildEdges(targets, neighborCount, 0.48);
  const particles: Particle[] = targets.map((target, index) => {
    const seed = Math.random() * TAU;
    const fromSky = Math.random() < 0.34;
    const sx = (Math.random() - 0.5) * spanX * 2.05;
    const sy = fromSky ? -0.05 + Math.random() * 1.55 : -1.95 + Math.random() * 0.38;
    const sz = (Math.random() - 0.5) * 2.8;
    return {
      sx,
      sy,
      sz,
      cx: sx * 0.92 + (Math.random() - 0.5) * spanX * 0.85,
      cy: fromSky ? sy * 0.35 + Math.random() * 1.15 : -0.35 + Math.random() * 2.15,
      cz: sz * 0.9 + (Math.random() - 0.5) * 1.05,
      tx: target[0],
      ty: target[1] + 0.22,
      tz: target[2],
      seed,
      size: 1.38 + Math.random() * 1.42,
      delay: Math.random() * 0.1,
    };
  });

  const cloudPoints = particles.map(
    (particle) => [particle.cx, particle.cy, particle.cz] as [number, number, number],
  );
  const cloudEdges = buildEdges(cloudPoints, neighborCount + 1, 0.74);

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
  let autoProgress = reducedMotion ? 1 : 0;
  let scrollProgress = 0;
  let lastTick = performance.now();

  const isDark = (): boolean => document.documentElement.classList.contains("dark");

  const readProgress = (): void => {
    const rect = root.getBoundingClientRect();
    const span = Math.max(root.offsetHeight - window.innerHeight, 1);
    scrollProgress = clamp(-rect.top / span, 0, 1);
  };

  const syncSky = (progress: number): void => {
    if (!skyPhoto) return;
    const sticky = root.querySelector(".field-sticky");
    const rect = (sticky ?? root).getBoundingClientRect();
    const view = Math.max(rect.height, 1);
    // Keep the end frame locked to the pinned video so the rising scene covers it without a seam.
    skyPhoto.style.height = `${view}px`;
    skyPhoto.style.transform = `translate3d(0, ${(-Math.max(rect.top, 0)).toFixed(1)}px, 0)`;
  };

  const setLineOpacity = (progress: number): void => {
    const glow = smoothstep(0.58, 0.9, progress);
    root.style.setProperty("--sphere-glow", glow.toFixed(3));
    if (!line) return;
    const show = smoothstep(0.74, 0.92, progress);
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
      const alpha = strength * pulse * near * (isDark() ? 1 : 1.15);
      lineAlpha[i * 2] = alpha;
      lineAlpha[i * 2 + 1] = alpha * 0.82;
    }
  };

  const updateParticles = (time: number, progress: number): void => {
    const alive = smoothstep(0.8, 1, progress);
    const breath = reducedMotion ? 1 : 1 + Math.sin(time * 0.7) * 0.038 * alive;

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const rise = easeInOut(smoothstep(p.delay, p.delay + 0.22, progress));
      const gather = easeInOut(smoothstep(0.36 + p.delay * 0.28, 0.74, progress));
      const drift = reducedMotion ? 0 : Math.sin(time * 0.62 + p.seed) * 0.05 * (1 - gather);
      const bob = reducedMotion ? 0 : Math.cos(time * 0.48 + p.seed) * 0.035 * (1 - gather);

      let x = lerp(p.sx + drift, p.cx + drift * 0.4, rise);
      let y = lerp(p.sy, p.cy + bob, rise);
      let z = lerp(p.sz, p.cz - drift, rise);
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
      const appear = smoothstep(0, 0.06, progress + 0.02);
      sizes[i] = p.size * (1.7 + rise * 0.18 - gather * 0.28);
      const themeScale = isDark() ? 1 : 0.92;
      alphas[i] = appear * (0.62 + depth * 0.38) * themeScale * (1 - gather * 0.08);
    }

    const link = smoothstep(0.16, 0.36, progress);
    fillEdges(cloudEdges, cloudLinePos, cloudLineAlpha, time, link * (1 - smoothstep(0.5, 0.72, progress)) * 1.12, 1.15);
    fillEdges(sphereEdges, sphereLinePos, sphereLineAlpha, time, smoothstep(0.5, 0.76, progress) * (isDark() ? 1 : 0.9), 0.62);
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
    const dark = isDark();
    const cx = width / 2;
    const cy = height * 0.46;
    const scale = Math.min(width, height) * 0.28;
    const project = (x: number, y: number, z: number): [number, number] => [
      cx + x * scale * (1.05 - z * 0.08),
      cy - y * scale * (1.05 - z * 0.08),
    ];

    ctx.globalCompositeOperation = "lighter";
    const drawSet = (edges: Edge[], alphas: Float32Array): void => {
      ctx.lineWidth = 1;
      for (let i = 0; i < edges.length; i += 1) {
        const edge = edges[i];
        const a = project(positions[edge.a * 3], positions[edge.a * 3 + 1], positions[edge.a * 3 + 2]);
        const b = project(positions[edge.b * 3], positions[edge.b * 3 + 1], positions[edge.b * 3 + 2]);
        const alpha = alphas[i * 2];
        if (alpha < 0.02) continue;
        ctx.strokeStyle = dark
          ? `rgba(242, 214, 150, ${alpha})`
          : `rgba(196, 142, 64, ${alpha})`;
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
      ctx.fillStyle = dark
        ? `rgba(255, 236, 186, ${alpha})`
        : `rgba(255, 214, 140, ${alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, 1.8 + sizes[i], 0, TAU);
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
    if (useGL && gl) gl.viewport(0, 0, canvas.width, canvas.height);
    syncSky(currentProgress());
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
    const dark = isDark();
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const aspect = width / Math.max(height, 1);
    const time = (performance.now() - startTime) / 1000;
    const yaw = reducedMotion ? 0.55 : time * 0.11 + smoothstep(0.45, 1, progress) * 0.7;
    const pitch = 0.22 + Math.sin(time * 0.16) * (reducedMotion ? 0 : 0.045);
    const near = aspect < 0.85 ? 5.45 : 3.38;
    const far = aspect < 0.85 ? 6.05 : 4.25;
    const dist = lerp(far, near, smoothstep(0.18, 0.9, progress));
    const mvp = multiply(perspective(Math.PI / 3.15, aspect, 0.1, 24), viewMatrix(yaw, pitch, dist));

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.disable(gl.DEPTH_TEST);

    gl.useProgram(lineProgram);
    if (dark) {
      gl.uniform3f(gl.getUniformLocation(lineProgram, "uColor"), 0.95, 0.82, 0.55);
    } else {
      gl.uniform3f(gl.getUniformLocation(lineProgram, "uColor"), 0.72, 0.52, 0.24);
    }
    drawLines(cloudLinePos, cloudLineAlpha, cloudEdges.length, mvp);
    drawLines(sphereLinePos, sphereLineAlpha, sphereEdges.length, mvp);

    gl.useProgram(pointProgram);
    gl.uniformMatrix4fv(gl.getUniformLocation(pointProgram, "uMVP"), false, mvp);
    gl.uniform1f(gl.getUniformLocation(pointProgram, "uDpr"), Math.min(window.devicePixelRatio || 1, 1.5));
    if (dark) {
      gl.uniform3f(gl.getUniformLocation(pointProgram, "uCore"), 1, 0.96, 0.82);
      gl.uniform3f(gl.getUniformLocation(pointProgram, "uGlow"), 0.92, 0.68, 0.36);
    } else {
      gl.uniform3f(gl.getUniformLocation(pointProgram, "uCore"), 1, 0.9, 0.62);
      gl.uniform3f(gl.getUniformLocation(pointProgram, "uGlow"), 0.86, 0.58, 0.22);
    }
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

  const currentProgress = (): number => {
    if (reducedMotion) return 1;
    const rect = root.getBoundingClientRect();
    const reveal = clamp((window.innerHeight - rect.top) / Math.max(window.innerHeight, 1), 0, 1);
    return Math.max(scrollProgress, autoProgress * 0.94, reveal * 0.1);
  };

  const render = (now: number): void => {
    const time = (now - startTime) / 1000;
    readProgress();
    const progress = currentProgress();
    syncSky(progress);
    updateParticles(time, progress);
    if (useGL) drawGL(progress);
    else drawFallback(progress);
  };

  const tick = (now: number): void => {
    frame = 0;
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastTick) / 1000));
    lastTick = now;
    readProgress();
    // Advance only after the scene has pinned, so the video opening can finish first.
    if (!reducedMotion && visible && scrollProgress > 0.01) {
      autoProgress = Math.min(1, autoProgress + dt * 0.085);
    }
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
      syncSky(currentProgress());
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
    { threshold: 0.08 },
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
  else if (root.getBoundingClientRect().top < window.innerHeight * 0.92) start();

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
