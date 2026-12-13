const VIDEO_ID = "home-barley-video";
const EASE_SECONDS = 1.8;

let listenersBound = false;
let activeVideo: HTMLVideoElement | null = null;
let removeSessionListeners: (() => void) | null = null;

function getHomeVideo(): HTMLVideoElement | null {
  return document.getElementById(VIDEO_ID) as HTMLVideoElement | null;
}

export function cleanupHomeVideo(): void {
  if (removeSessionListeners) {
    removeSessionListeners();
    removeSessionListeners = null;
  }
  if (activeVideo) {
    activeVideo.pause();
    activeVideo = null;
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
  const finalFrame = document.getElementById("home-barley-end");
  if (finalFrame) finalFrame.style.opacity = "0";
  video.playbackRate = 1;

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
    video.pause();
    video.dataset.playbackState = reducedMotion ? "reduced-motion" : "save-data";
    return;
  }

  // Play once and hold the final frame, where focus shifts to the sky.
  video.currentTime = 0;

  // Fade into the matching still as motion slows, so the last few frames
  // don't look choppy. Use media time so buffering and tab switches are safe.
  let frame = 0;
  const easeToStop = (): void => {
    frame = 0;
    if (video.paused || video.ended) return;
    const progress = 1 - (video.duration - video.currentTime) / EASE_SECONDS;
    if (!(progress > 0)) return;

    const eased = progress * progress * (3 - 2 * progress);
    const rate = 1 - 0.45 * eased;
    if (Math.abs(video.playbackRate - rate) > 0.01) video.playbackRate = rate;
    if (finalFrame) finalFrame.style.opacity = String(eased);
    frame = requestAnimationFrame(easeToStop);
  };

  const onTimeUpdate = (): void => {
    if (!frame) easeToStop();
  };

  const onEnded = (): void => {
    if (finalFrame) finalFrame.style.opacity = "1";
    video.dataset.playbackState = "ended";
  };

  const syncPlayback = (): void => {
    if (video.ended) return;
    if (document.hidden) {
      video.pause();
      video.dataset.playbackState = "paused";
      return;
    }

    video.play().then(
      () => {
        if (activeVideo === video && !video.paused) {
          video.dataset.playbackState = "playing";
        }
      },
      () => {
        if (activeVideo === video && video.paused && !video.ended) {
          video.dataset.playbackState = "paused";
        }
      },
    );
  };

  video.addEventListener("timeupdate", onTimeUpdate);
  video.addEventListener("ended", onEnded);
  document.addEventListener("visibilitychange", syncPlayback);
  removeSessionListeners = () => {
    cancelAnimationFrame(frame);
    video.removeEventListener("timeupdate", onTimeUpdate);
    video.removeEventListener("ended", onEnded);
    document.removeEventListener("visibilitychange", syncPlayback);
  };

  syncPlayback();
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
