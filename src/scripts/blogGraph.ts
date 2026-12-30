import { navigate } from "astro:transitions/client";

interface GraphNode {
  id: string;
  title: string;
  href: string;
  date: string;
  excerpt: string;
  image: string | null;
  tags: string[];
}

interface GraphEdge {
  a: string;
  b: string;
  kind: "date" | "tag" | "link";
}

interface GraphPayload {
  nodes: GraphNode[];
  edges: GraphEdge[];
  focusId: string | null;
  compact: boolean;
}

interface LiveNode extends GraphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hx: number;
  hy: number;
}

let listenersBound = false;
const cleanups: Array<() => void> = [];

function isDark(): boolean {
  return document.documentElement.classList.contains("dark");
}

function mountGraph(root: HTMLElement): void {
  const canvas = root.querySelector("canvas");
  const card = root.querySelector(".blog-graph-card") as HTMLElement | null;
  const dataEl = root.querySelector("[data-blog-graph-data]");
  if (!(canvas instanceof HTMLCanvasElement) || !card || !dataEl?.textContent) return;

  const payload = JSON.parse(dataEl.textContent) as GraphPayload;
  if (payload.nodes.length === 0) {
    root.hidden = true;
    return;
  }

  root.hidden = false;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const nodes: LiveNode[] = payload.nodes.map((node) => ({
    ...node,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    hx: 0,
    hy: 0,
  }));
  const byId = new Map(nodes.map((node) => [node.id, node]));

  const cardLink = card.querySelector(".blog-graph-card-link") as HTMLAnchorElement;
  const cardImage = card.querySelector(".blog-graph-card-image") as HTMLImageElement;
  const cardDate = card.querySelector(".blog-graph-card-date") as HTMLElement;
  const cardTitle = card.querySelector(".blog-graph-card-title") as HTMLElement;
  const cardExcerpt = card.querySelector(".blog-graph-card-excerpt") as HTMLElement;

  let width = 0;
  let height = 0;
  let hoverId: string | null = payload.focusId;
  let selectedId: string | null = null;
  let dragId: string | null = null;
  let pointerX = 0;
  let pointerY = 0;
  let startX = 0;
  let startY = 0;
  let moved = false;
  let scrolling = false;
  let frame = 0;
  let running = false;
  let diving = false;
  let inView = false;
  let leaveTimer = 0;
  let shownCardId: string | null = null;

  const layout = (): void => {
    const count = nodes.length;
    const cx = width / 2;
    const cy = height / 2;
    const spread = Math.min(0.42, (payload.compact ? 0.28 : 0.32) + Math.max(0, count - 6) * 0.008);
    const radius = Math.min(width, height) * spread;
    nodes.forEach((node, index) => {
      const angle = -Math.PI / 2 + (index / Math.max(count, 1)) * Math.PI * 2;
      node.hx = cx + Math.cos(angle) * radius * (count === 1 ? 0 : 1);
      node.hy = cy + Math.sin(angle) * radius * (count === 1 ? 0 : 0.72);
      if (reduced || (node.x === 0 && node.y === 0)) {
        node.x = node.hx;
        node.y = node.hy;
      }
    });
  };

  const resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext("2d");
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout();
    draw();
    if (shownCardId) showCard(byId.get(shownCardId) ?? null);
  };

  const hit = (x: number, y: number): LiveNode | null => {
    let best: LiveNode | null = null;
    let bestDist = coarse ? 30 : 22;
    for (const node of nodes) {
      const dist = Math.hypot(node.x - x, node.y - y);
      if (dist < bestDist) {
        best = node;
        bestDist = dist;
      }
    }
    return best;
  };

  const related = (id: string): Set<string> => {
    const set = new Set<string>([id]);
    for (const edge of payload.edges) {
      if (edge.a === id) set.add(edge.b);
      if (edge.b === id) set.add(edge.a);
    }
    return set;
  };

  const showCard = (node: LiveNode | null): void => {
    clearTimeout(leaveTimer);
    leaveTimer = 0;
    if (!node) {
      card.hidden = true;
      shownCardId = null;
      return;
    }
    const changed = node.id !== shownCardId;
    if (changed) {
      shownCardId = node.id;
      card.hidden = false;
      cardLink.href = node.href;
      cardDate.textContent = node.date;
      cardTitle.textContent = node.title;
      cardExcerpt.textContent = node.excerpt;
      if (node.image) {
        cardImage.hidden = false;
        cardImage.src = node.image;
      } else {
        cardImage.hidden = true;
        cardImage.removeAttribute("src");
      }
    }
    if (getComputedStyle(card).position !== "absolute") {
      card.style.left = "";
      card.style.top = "";
      if (changed) {
        card.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
      return;
    }
    const cardW = card.offsetWidth;
    const cardH = card.offsetHeight;
    const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
    const candidates = [
      { left: node.x + 46, top: node.y - 24 },
      { left: node.x - cardW - 46, top: node.y - 24 },
      { left: node.x - cardW / 2, top: node.y + 34 },
      { left: node.x - cardW / 2, top: node.y - cardH - 28 },
      { left: 12, top: 12 },
      { left: width - cardW - 12, top: 12 },
      { left: 12, top: height - cardH - 12 },
      { left: width - cardW - 12, top: height - cardH - 12 },
    ];
    let bestLeft = 12;
    let bestTop = 12;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const candidate of candidates) {
      const left = clamp(candidate.left, 12, Math.max(12, width - cardW - 12));
      const top = clamp(candidate.top, 12, Math.max(12, height - cardH - 12));
      let score = 0;
      for (const other of nodes) {
        const covered =
          other.x >= left - 44 &&
          other.x <= left + cardW + 44 &&
          other.y >= top - 30 &&
          other.y <= top + cardH + 18;
        if (covered) score += other.id === node.id ? 200 : 100;
      }
      if (score < bestScore) {
        bestScore = score;
        bestLeft = left;
        bestTop = top;
      }
    }
    card.style.left = `${bestLeft}px`;
    card.style.top = `${bestTop}px`;
  };

  const step = (time: number): void => {
    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      if (a.id === dragId) continue;
      a.vx += (a.hx - a.x) * 0.012;
      a.vy += (a.hy - a.y) * 0.012;
      for (let j = i + 1; j < nodes.length; j += 1) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        if (dist < 90) {
          const force = (90 - dist) * 0.004;
          a.vx += (dx / dist) * force;
          a.vy += (dy / dist) * force;
          b.vx -= (dx / dist) * force;
          b.vy -= (dy / dist) * force;
        }
      }
    }
    for (const edge of payload.edges) {
      const a = byId.get(edge.a);
      const b = byId.get(edge.b);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.01;
      const rest = payload.compact ? 78 : 120;
      const force = (dist - rest) * 0.004;
      if (a.id !== dragId) {
        a.vx += (dx / dist) * force;
        a.vy += (dy / dist) * force;
      }
      if (b.id !== dragId) {
        b.vx -= (dx / dist) * force;
        b.vy -= (dy / dist) * force;
      }
    }
    for (const node of nodes) {
      if (node.id === dragId) {
        node.x = Math.min(width - 18, Math.max(18, pointerX));
        node.y = Math.min(height - 28, Math.max(18, pointerY));
        node.vx = 0;
        node.vy = 0;
        continue;
      }
      if (!reduced) {
        node.vx += Math.sin(time * 0.0007 + node.hx) * 0.015;
        node.vy += Math.cos(time * 0.0006 + node.hy) * 0.015;
      }
      node.vx *= 0.86;
      node.vy *= 0.86;
      node.x += node.vx;
      node.y += node.vy;
      node.x = Math.min(width - 18, Math.max(18, node.x));
      node.y = Math.min(height - 18, Math.max(18, node.y));
    }
  };

  const draw = (): void => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    const active = hoverId ?? selectedId;
    const lit = active ? related(active) : null;
    const dark = isDark();

    for (const edge of payload.edges) {
      const a = byId.get(edge.a);
      const b = byId.get(edge.b);
      if (!a || !b) continue;
      const on = !lit || (lit.has(a.id) && lit.has(b.id) && (a.id === active || b.id === active));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      if (edge.kind === "link") ctx.strokeStyle = on ? "rgba(232, 196, 120, 0.9)" : "rgba(232, 196, 120, 0.18)";
      else if (edge.kind === "tag") ctx.strokeStyle = on ? "rgba(168, 196, 214, 0.85)" : "rgba(168, 196, 214, 0.16)";
      else ctx.strokeStyle = on ? (dark ? "rgba(236, 220, 180, 0.7)" : "rgba(92, 78, 52, 0.55)") : "rgba(140, 128, 108, 0.18)";
      ctx.lineWidth = edge.kind === "date" ? 1 : 1.4;
      ctx.stroke();
    }

    for (const node of nodes) {
      const on = !lit || lit.has(node.id);
      const focus = node.id === active || node.id === payload.focusId;
      const glow = ctx.createRadialGradient(node.x, node.y, 1, node.x, node.y, focus ? 22 : 16);
      glow.addColorStop(0, on ? "rgba(255, 236, 186, 0.95)" : "rgba(255, 236, 186, 0.28)");
      glow.addColorStop(1, "rgba(255, 214, 140, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(node.x, node.y, focus ? 22 : 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = on
        ? dark
          ? "rgba(255, 248, 230, 0.96)"
          : "rgba(122, 92, 32, 0.94)"
        : dark
          ? "rgba(255, 248, 230, 0.35)"
          : "rgba(122, 92, 32, 0.32)";
      ctx.beginPath();
      ctx.arc(node.x, node.y, focus ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fill();
      const showLabel = nodes.length <= 8 || focus || (lit?.has(node.id) ?? false);
      if (showLabel) {
        ctx.fillStyle = on
          ? dark
            ? "rgba(244, 236, 220, 0.88)"
            : "rgba(48, 42, 36, 0.82)"
          : dark
            ? "rgba(244, 236, 220, 0.34)"
            : "rgba(48, 42, 36, 0.32)";
        ctx.font = "12px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(node.title, node.x, node.y + 22);
      }
    }
  };

  const tick = (time: number): void => {
    frame = 0;
    if (!running) return;
    if (!reduced || dragId) step(time);
    draw();
    if (shownCardId && !leaveTimer) showCard(byId.get(shownCardId) ?? null);
    if (running && (!reduced || dragId)) frame = requestAnimationFrame(tick);
  };

  const start = (): void => {
    if (!inView || document.hidden) return;
    running = true;
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const stop = (): void => {
    running = false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  const localPoint = (event: PointerEvent): void => {
    const rect = canvas.getBoundingClientRect();
    pointerX = event.clientX - rect.left;
    pointerY = event.clientY - rect.top;
  };

  const dive = (node: LiveNode): void => {
    if (diving) return;
    diving = true;
    void navigate(node.href).finally(() => {
      diving = false;
    });
  };

  const onPointerDown = (event: PointerEvent): void => {
    localPoint(event);
    const node = hit(pointerX, pointerY);
    moved = false;
    if (!node) {
      selectedId = null;
      hoverId = payload.focusId;
      showCard(null);
      draw();
      return;
    }
    dragId = node.id;
    startX = pointerX;
    startY = pointerY;
    scrolling = false;
    if (!coarse) canvas.setPointerCapture(event.pointerId);
    start();
  };

  const onPointerMove = (event: PointerEvent): void => {
    localPoint(event);
    if (dragId) {
      const dx = pointerX - startX;
      const dy = pointerY - startY;
      if (coarse && Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        scrolling = true;
        dragId = null;
        return;
      }
      if (Math.hypot(dx, dy) > 6) {
        moved = true;
        if (coarse && Math.abs(dx) >= Math.abs(dy)) canvas.setPointerCapture(event.pointerId);
      }
      return;
    }
    if (coarse) return;
    const node = hit(pointerX, pointerY);
    canvas.style.cursor = node ? "pointer" : "default";
    if (!node && shownCardId) {
      // Allow the pointer to cross the gap between a dot and its link.
      if (!leaveTimer) leaveTimer = window.setTimeout(clearPreview, 280);
      return;
    }
    hoverId = node?.id ?? payload.focusId;
    showCard(node);
    if (reduced) draw();
  };

  const onPointerUp = (event: PointerEvent): void => {
    localPoint(event);
    const node = dragId ? byId.get(dragId) ?? null : hit(pointerX, pointerY);
    dragId = null;
    if (scrolling) {
      scrolling = false;
      return;
    }
    if (moved) {
      const rect = canvas.getBoundingClientRect();
      const outside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;
      const over = outside ? null : hit(pointerX, pointerY);
      if (coarse) {
        hoverId = selectedId;
        showCard(selectedId ? byId.get(selectedId) ?? null : null);
      } else if (outside || !over) {
        hoverId = payload.focusId;
        showCard(payload.focusId ? byId.get(payload.focusId) ?? null : null);
      } else {
        hoverId = over.id;
        showCard(over);
      }
      draw();
      return;
    }
    if (!node) return;
    if (coarse) {
      selectedId = node.id;
      hoverId = node.id;
      showCard(node);
      draw();
      return;
    }
    dive(node);
  };

  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      clearPreview();
      return;
    }
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Enter") return;
    const index = Math.max(
      0,
      nodes.findIndex((node) => node.id === (hoverId ?? selectedId ?? nodes[0].id)),
    );
    if (event.key === "Enter") {
      const node = nodes[index];
      if (node) dive(node);
      return;
    }
    const next = event.key === "ArrowRight" ? (index + 1) % nodes.length : (index - 1 + nodes.length) % nodes.length;
    hoverId = nodes[next].id;
    selectedId = nodes[next].id;
    showCard(nodes[next]);
    draw();
    event.preventDefault();
  };

  canvas.tabIndex = 0;
  canvas.removeAttribute("aria-hidden");
  const syncAnimation = () => {
    if (inView && !document.hidden) start();
    else stop();
  };
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncAnimation();
  });
  resize();
  observer.observe(canvas);
  document.addEventListener("visibilitychange", syncAnimation);

  const clearPreview = (): void => {
    hoverId = payload.focusId;
    selectedId = payload.focusId;
    showCard(null);
    draw();
  };
  const onPointerLeave = (event: PointerEvent): void => {
    if (coarse) return;
    if (event.relatedTarget instanceof Node && card.contains(event.relatedTarget)) return;
    clearPreview();
  };
  const onCardEnter = (): void => {
    clearTimeout(leaveTimer);
    leaveTimer = 0;
  };
  const onCardLeave = (event: PointerEvent): void => {
    if (coarse) return;
    if (
      event.relatedTarget instanceof Node &&
      (event.relatedTarget === canvas || canvas.contains(event.relatedTarget) || card.contains(event.relatedTarget))
    ) {
      return;
    }
    clearPreview();
  };
  const onLostCapture = (): void => {
    if (coarse || dragId) return;
    if (!canvas.matches(":hover")) clearPreview();
  };
  const onFocus = (): void => {
    if (!canvas.matches(":focus-visible")) return;
    const node = byId.get(hoverId ?? selectedId ?? payload.focusId ?? nodes[0].id) ?? nodes[0];
    hoverId = node.id;
    selectedId = node.id;
    showCard(node);
    draw();
  };
  const onBlur = (event: FocusEvent): void => {
    if (coarse) return;
    if (event.relatedTarget instanceof Node && card.contains(event.relatedTarget)) return;
    clearPreview();
  };
  const onTheme = (): void => draw();
  const cancelDrag = (): void => {
    dragId = null;
    moved = false;
    scrolling = false;
    clearPreview();
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("lostpointercapture", onLostCapture);
  canvas.addEventListener("pointerleave", onPointerLeave);
  card.addEventListener("pointerenter", onCardEnter);
  card.addEventListener("pointerleave", onCardLeave);
  canvas.addEventListener("keydown", onKey);
  canvas.addEventListener("focus", onFocus);
  canvas.addEventListener("blur", onBlur);
  canvas.addEventListener("pointercancel", cancelDrag);
  window.addEventListener("resize", resize);
  window.addEventListener("theme-change", onTheme);

  cleanups.push(() => {
    stop();
    observer.disconnect();
    document.removeEventListener("visibilitychange", syncAnimation);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("lostpointercapture", onLostCapture);
    canvas.removeEventListener("pointerleave", onPointerLeave);
    clearTimeout(leaveTimer);
    card.removeEventListener("pointerenter", onCardEnter);
    card.removeEventListener("pointerleave", onCardLeave);
    canvas.removeEventListener("keydown", onKey);
    canvas.removeEventListener("focus", onFocus);
    canvas.removeEventListener("blur", onBlur);
    canvas.removeEventListener("pointercancel", cancelDrag);
    window.removeEventListener("resize", resize);
    window.removeEventListener("theme-change", onTheme);
  });
}

export function initBlogGraphs(): void {
  const mount = (): void => {
    while (cleanups.length) cleanups.pop()?.();
    document.querySelectorAll<HTMLElement>("[data-blog-graph]").forEach(mountGraph);
  };
  if (!listenersBound) {
    listenersBound = true;
    document.addEventListener("astro:page-load", mount);
    document.addEventListener("astro:before-swap", () => {
      while (cleanups.length) cleanups.pop()?.();
    });
  }
  mount();
}
