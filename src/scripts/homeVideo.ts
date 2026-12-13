const VIDEO_ID = "home-barley-video";
// Plays the full 11s clip once and settles ~6.5s into the second pass on the
// sharpest barley-against-horizon frame before pausing to keep the page idle.
const AUTO_PAUSE_MS = 17_500;

let listenersBound = false;
let activeVideo: HTMLVideoElement | null = null;
let pauseTimer = 0;
let playStartedAt = 0;
let remainingMs = AUTO_PAUSE_MS;
let autoPaused = false;
let removeSessionListeners: (() => void) | null = null;

function clearPauseTimer(): void {
  if (pauseTimer !== 0) {
    window.clearTimeout(pauseTimer);
    pauseTimer = 0;
  }
}

function getHomeVideo(): HTMLVideoElement | null {
  return document.getElementById(VIDEO_ID) as HTMLVideoElement | null;
}

export function cleanupHomeVideo(): void {
  clearPauseTimer();
  if (removeSessionListeners) {
    removeSessionListeners();
    removeSessionListeners = null;
  }
  if (activeVideo) {
    activeVideo.pause();
    activeVideo = null;
  }
  playStartedAt = 0;
  remainingMs = AUTO_PAUSE_MS;
  autoPaused = false;
}

function finishAutoPause(video: HTMLVideoElement): void {
  clearPauseTimer();
  remainingMs = 0;
  playStartedAt = 0;
  autoPaused = true;
  if (activeVideo === video) {
    video.pause();
    video.dataset.playbackState = "paused";
  }
}

function scheduleAutoPause(video: HTMLVideoElement): void {
  if (autoPaused || document.hidden || video.paused || activeVideo !== video) {
    return;
  }
  // Keep the active countdown intact across loop wraps that re-fire `playing`.
  if (playStartedAt !== 0 && pauseTimer !== 0) {
    return;
  }

  if (remainingMs <= 0) {
    finishAutoPause(video);
    return;
  }

  clearPauseTimer();
  playStartedAt = performance.now();
  pauseTimer = window.setTimeout(() => {
    finishAutoPause(video);
  }, remainingMs);
}

function consumeElapsedPlayback(): void {
  if (playStartedAt > 0) {
    const elapsed = performance.now() - playStartedAt;
    remainingMs = Math.max(0, remainingMs - elapsed);
    playStartedAt = 0;
  }
  clearPauseTimer();
}

function attemptPlay(video: HTMLVideoElement): void {
  if (autoPaused || document.hidden || activeVideo !== video) return;
  const playResult = video.play();
  if (playResult && typeof playResult.then === "function") {
    playResult.then(
      () => {
        if (activeVideo === video && !autoPaused && !video.paused) {
          video.dataset.playbackState = "playing";
          scheduleAutoPause(video);
        }
      },
      () => {
        if (activeVideo === video && video.paused) {
          video.dataset.playbackState = "paused";
        }
      },
    );
  } else if (!video.paused) {
    video.dataset.playbackState = "playing";
    scheduleAutoPause(video);
  }
}

function mountHomeVideo(forceRestart = false): void {
  const video = getHomeVideo();
  if (!video) {
    cleanupHomeVideo();
    return;
  }

  if (video === activeVideo && !forceRestart) {
    return;
  }

  cleanupHomeVideo();
  activeVideo = video;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;

  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean };
  };
  if (reducedMotion || connection?.saveData) {
    autoPaused = true;
    remainingMs = 0;
    video.pause();
    video.dataset.playbackState = reducedMotion ? "reduced-motion" : "save-data";
    return;
  }

  remainingMs = AUTO_PAUSE_MS;
  autoPaused = false;
  playStartedAt = 0;

  // Reset cleanly to frame 0 so revisiting the homepage always replays from the start.
  try {
    video.currentTime = 0;
  } catch {
    // Ignore if metadata isn't loaded yet; browser starts at 0 automatically.
  }

  const onPlaying = (): void => {
    if (activeVideo !== video || autoPaused) return;
    video.dataset.playbackState = "playing";
    scheduleAutoPause(video);
  };

  const onTimeUpdate = (): void => {
    if (activeVideo !== video || autoPaused || playStartedAt === 0) return;
    if (performance.now() - playStartedAt >= remainingMs) {
      finishAutoPause(video);
    }
  };

  const onVisibilityChange = (): void => {
    if (activeVideo !== video || autoPaused) return;
    if (document.hidden) {
      consumeElapsedPlayback();
      video.pause();
    } else if (remainingMs > 0) {
      attemptPlay(video);
    }
  };

  video.addEventListener("playing", onPlaying);
  video.addEventListener("timeupdate", onTimeUpdate);
  document.addEventListener("visibilitychange", onVisibilityChange);

  removeSessionListeners = () => {
    video.removeEventListener("playing", onPlaying);
    video.removeEventListener("timeupdate", onTimeUpdate);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };

  attemptPlay(video);
}

export function initHomeVideo(): void {
  if (!listenersBound) {
    listenersBound = true;

    document.addEventListener("astro:before-swap", cleanupHomeVideo);
    document.addEventListener("astro:page-load", () => {
      mountHomeVideo(false);
    });
    window.addEventListener("pagehide", cleanupHomeVideo);
    window.addEventListener("pageshow", (event: PageTransitionEvent) => {
      if (event.persisted) {
        mountHomeVideo(true);
      }
    });
  }

  mountHomeVideo(false);
}
