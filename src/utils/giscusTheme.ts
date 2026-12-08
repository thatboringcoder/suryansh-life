import type { ThemeConfig } from "@/types/config";

function wrapHue(degrees: number): number {
  const normalized: number = degrees % 360;
  return normalized < 0 ? normalized + 360 : normalized;
}

function resolveHues(theme: ThemeConfig): {
  readonly primary: number;
  readonly tertiary: number;
  readonly sky: number;
} {
  const primary: number = wrapHue(theme.hue);
  const tertiary: number = wrapHue(
    typeof theme.tertiaryHue === "number" ? theme.tertiaryHue : primary - 88,
  );
  const sky: number = wrapHue(primary + 176);
  return { primary, tertiary, sky };
}

/**
 * Generates the light Giscus theme CSS synchronized with the configured OKLCH hues.
 */
export function buildGiscusLightCss(theme: ThemeConfig): string {
  const { primary, tertiary, sky } = resolveHues(theme);
  const p = (offset: number): number => wrapHue(primary + offset);
  const t = (offset: number): number => wrapHue(tertiary + offset);
  const s = (offset: number): number => wrapHue(sky + offset);

  return `/*!
 * Giscus Light Theme — OKLCH Hue-Driven Palette + M3 Expressive
 */

main {
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);

  /* Syntax highlighting */
  --color-prettylights-syntax-comment: oklch(0.54 0.016 ${s(0)});
  --color-prettylights-syntax-constant: oklch(0.46 0.092 ${s(-22)});
  --color-prettylights-syntax-entity: oklch(0.47 0.098 ${p(18)});
  --color-prettylights-syntax-storage-modifier-import: oklch(0.24 0.016 ${s(0)});
  --color-prettylights-syntax-entity-tag: oklch(0.47 0.095 ${p(6)});
  --color-prettylights-syntax-keyword: oklch(0.48 0.105 ${t(0)});
  --color-prettylights-syntax-string: oklch(0.46 0.095 ${p(42)});
  --color-prettylights-syntax-variable: oklch(0.47 0.088 ${t(18)});
  --color-prettylights-syntax-brackethighlighter-unmatched: oklch(0.52 0.14 20);
  --color-prettylights-syntax-invalid-illegal-text: oklch(0.985 0.008 ${p(-12)});
  --color-prettylights-syntax-invalid-illegal-bg: oklch(0.50 0.135 20);
  --color-prettylights-syntax-carriage-return-text: oklch(0.985 0.008 ${p(-12)});
  --color-prettylights-syntax-carriage-return-bg: oklch(0.52 0.14 20);
  --color-prettylights-syntax-string-regexp: oklch(0.47 0.095 ${p(6)});
  --color-prettylights-syntax-markup-list: oklch(0.54 0.082 ${t(0)});
  --color-prettylights-syntax-markup-heading: oklch(0.495 0.095 ${p(0)});
  --color-prettylights-syntax-markup-italic: oklch(0.24 0.016 ${s(0)});
  --color-prettylights-syntax-markup-bold: oklch(0.225 0.016 ${s(0)});
  --color-prettylights-syntax-markup-deleted-text: oklch(0.44 0.13 20);
  --color-prettylights-syntax-markup-deleted-bg: oklch(0.95 0.032 20);
  --color-prettylights-syntax-markup-inserted-text: oklch(0.38 0.095 142);
  --color-prettylights-syntax-markup-inserted-bg: oklch(0.93 0.04 142);
  --color-prettylights-syntax-markup-changed-text: oklch(0.45 0.082 ${t(-2)});
  --color-prettylights-syntax-markup-changed-bg: oklch(0.924 0.032 ${t(4)});
  --color-prettylights-syntax-markup-ignored-text: oklch(0.46 0.018 ${s(-4)});
  --color-prettylights-syntax-markup-ignored-bg: oklch(0.938 0.012 ${p(-16)});
  --color-prettylights-syntax-meta-diff-range: oklch(0.47 0.092 ${s(-18)});
  --color-prettylights-syntax-brackethighlighter-angle: oklch(0.50 0.018 ${s(-4)});
  --color-prettylights-syntax-sublimelinter-gutter-mark: oklch(0.65 0.016 ${s(-4)});
  --color-prettylights-syntax-constant-other-reference-link: oklch(0.495 0.095 ${p(0)});

  /* Buttons */
  --color-btn-text: oklch(0.225 0.016 ${s(0)});
  --color-btn-bg: oklch(0.99 0.006 ${p(-14)});
  --color-btn-border: oklch(0.87 0.014 ${p(-14)});
  --color-btn-shadow: 0 1px 2px oklch(0.225 0.016 ${s(0)} / 0.04);
  --color-btn-inset-shadow: 0 0 #0000;
  --color-btn-hover-bg: oklch(0.912 0.044 ${p(-4)});
  --color-btn-hover-border: oklch(0.495 0.095 ${p(0)} / 0.45);
  --color-btn-active-bg: oklch(0.88 0.048 ${p(-4)});
  --color-btn-active-border: oklch(0.495 0.095 ${p(0)} / 0.6);
  --color-btn-selected-bg: oklch(0.912 0.044 ${p(-4)});

  /* Primary Button */
  --color-btn-primary-text: oklch(0.985 0.008 ${p(-12)});
  --color-btn-primary-bg: oklch(0.495 0.095 ${p(0)});
  --color-btn-primary-border: oklch(0.44 0.09 ${p(0)} / 0.4);
  --color-btn-primary-shadow: 0 2px 8px -2px oklch(0.495 0.095 ${p(0)} / 0.3);
  --color-btn-primary-inset-shadow: 0 0 #0000;
  --color-btn-primary-hover-bg: oklch(0.45 0.095 ${p(0)});
  --color-btn-primary-hover-border: oklch(0.41 0.09 ${p(0)} / 0.5);
  --color-btn-primary-selected-bg: oklch(0.42 0.09 ${p(0)});
  --color-btn-primary-selected-shadow: 0 0 #0000;
  --color-btn-primary-disabled-text: oklch(0.985 0.008 ${p(-12)} / 0.72);
  --color-btn-primary-disabled-bg: oklch(0.495 0.095 ${p(0)} / 0.48);
  --color-btn-primary-disabled-border: oklch(0.495 0.095 ${p(0)} / 0.2);

  /* Controls & Lists */
  --color-action-list-item-default-hover-bg: oklch(0.912 0.044 ${p(-4)} / 0.55);
  --color-segmented-control-bg: oklch(0.938 0.012 ${p(-16)});
  --color-segmented-control-button-bg: oklch(0.99 0.006 ${p(-14)});
  --color-segmented-control-button-selected-border: oklch(0.495 0.095 ${p(0)} / 0.45);

  /* Foregrounds & Surfaces */
  --color-fg-default: oklch(0.225 0.016 ${s(0)});
  --color-fg-muted: oklch(0.46 0.018 ${s(-4)});
  --color-fg-subtle: oklch(0.56 0.016 ${s(-4)});
  --color-canvas-default: transparent;
  --color-canvas-overlay: oklch(0.99 0.006 ${p(-14)});
  --color-canvas-inset: oklch(0.95 0.01 ${p(-16)});
  --color-canvas-subtle: oklch(0.99 0.006 ${p(-14)});

  /* Borders & Neutrals */
  --color-border-default: oklch(0.87 0.014 ${p(-14)});
  --color-border-muted: oklch(0.905 0.012 ${p(-14)});
  --color-neutral-muted: oklch(0.905 0.024 ${p(-8)} / 0.55);

  /* Semantic Accents */
  --color-accent-fg: oklch(0.48 0.095 ${p(0)});
  --color-accent-emphasis: oklch(0.495 0.095 ${p(0)});
  --color-accent-muted: oklch(0.495 0.095 ${p(0)} / 0.35);
  --color-accent-subtle: oklch(0.912 0.044 ${p(-4)} / 0.65);

  --color-success-fg: oklch(0.48 0.115 142);
  --color-attention-fg: oklch(0.555 0.082 ${t(0)});
  --color-attention-muted: oklch(0.555 0.082 ${t(0)} / 0.4);
  --color-attention-subtle: oklch(0.924 0.032 ${t(4)} / 0.75);
  --color-danger-fg: oklch(0.52 0.14 20);
  --color-danger-muted: oklch(0.52 0.14 20 / 0.35);
  --color-danger-subtle: oklch(0.95 0.032 20);

  --color-primer-shadow-inset: 0 0 #0000;
  --color-social-reaction-bg-hover: oklch(0.912 0.044 ${p(-4)} / 0.7);
  --color-social-reaction-bg-reacted-hover: oklch(0.924 0.032 ${t(4)} / 0.85);
}

main .pagination-loader-container {
  background-image: url(https://github.com/images/modules/pulls/progressive-disclosure-line.svg);
}

main .gsc-loading-image {
  background-image: url(https://github.githubassets.com/images/mona-loading-default.gif);
}

/* =========================
   M3 Expressive Overrides
   ========================= */

main,
.gsc-header,
.gsc-comment-content,
.gsc-comment-box-tabs,
.gsc-reply-box {
  transition:
    background-color 240ms ease,
    color 200ms ease,
    border-color 200ms ease;
}

.gsc-main {
  gap: 1.25rem;
}

.gsc-comment-box,
.gsc-comment > div {
  border-radius: 1.25rem !important;
  border-color: var(--color-border-default) !important;
  background-color: var(--color-canvas-overlay) !important;
  box-shadow: 0 1px 2px oklch(0.225 0.016 ${s(0)} / 0.04);
  overflow: hidden;
  transition:
    background-color 240ms ease,
    color 200ms ease,
    border-color 200ms ease,
    box-shadow 220ms ease;
}

.gsc-comment-box:focus-within {
  border-color: var(--color-accent-emphasis) !important;
  box-shadow: 0 0 0 3px oklch(0.495 0.095 ${p(0)} / 0.14);
}

.gsc-comment-box-tabs {
  background-color: var(--color-canvas-inset) !important;
  border-bottom-color: var(--color-border-muted) !important;
}

.gsc-comment-box-textarea {
  border-radius: 0.875rem !important;
  background-color: var(--color-canvas-inset) !important;
  transition: border-color 180ms ease, background-color 180ms ease;
}

.gsc-comment-box-textarea:focus {
  background-color: var(--color-canvas-overlay) !important;
  border-color: var(--color-accent-emphasis) !important;
  box-shadow: none !important;
}

.btn,
.gsc-direct-reaction-button,
.gsc-social-reaction-summary-item {
  border-radius: 20px !important;
  transition:
    border-radius 320ms var(--ease-spring),
    transform 260ms var(--ease-spring),
    background-color 180ms ease,
    border-color 180ms ease,
    color 180ms ease !important;
}

.btn:hover,
.gsc-direct-reaction-button:hover,
.gsc-social-reaction-summary-item:hover {
  border-radius: 11px !important;
}

.btn:active,
.gsc-direct-reaction-button:active,
.gsc-social-reaction-summary-item:active {
  border-radius: 9px !important;
  transform: scale(0.96);
}

.gsc-comment-author-avatar img {
  border-radius: 38% !important;
  border: 1.5px solid oklch(0.495 0.095 ${p(0)} / 0.35);
  transition: border-radius 340ms var(--ease-spring) !important;
}

.gsc-comment-author-avatar:hover img {
  border-radius: 50% !important;
}

.gsc-reply-box {
  background-color: var(--color-canvas-inset) !important;
  border-top-color: var(--color-border-muted) !important;
}

.gsc-timeline-count {
  font-weight: 600;
}
`;
}

/**
 * Generates the dark Giscus theme CSS synchronized with the configured OKLCH hues.
 */
export function buildGiscusDarkCss(theme: ThemeConfig): string {
  const { primary, tertiary, sky } = resolveHues(theme);
  const p = (offset: number): number => wrapHue(primary + offset);
  const t = (offset: number): number => wrapHue(tertiary + offset);
  const s = (offset: number): number => wrapHue(sky + offset);

  return `/*!
 * Giscus Dark Theme — OKLCH Hue-Driven Palette + M3 Expressive
 */

main {
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);

  /* Syntax highlighting */
  --color-prettylights-syntax-comment: oklch(0.64 0.016 ${s(0)});
  --color-prettylights-syntax-constant: oklch(0.80 0.085 ${s(-38)});
  --color-prettylights-syntax-entity: oklch(0.81 0.09 ${p(18)});
  --color-prettylights-syntax-storage-modifier-import: oklch(0.90 0.012 ${p(-12)});
  --color-prettylights-syntax-entity-tag: oklch(0.81 0.09 ${p(6)});
  --color-prettylights-syntax-keyword: oklch(0.80 0.082 ${t(6)});
  --color-prettylights-syntax-string: oklch(0.82 0.09 ${p(42)});
  --color-prettylights-syntax-variable: oklch(0.82 0.068 ${t(32)});
  --color-prettylights-syntax-brackethighlighter-unmatched: oklch(0.76 0.13 20);
  --color-prettylights-syntax-invalid-illegal-text: oklch(0.96 0.01 ${p(-12)});
  --color-prettylights-syntax-invalid-illegal-bg: oklch(0.42 0.12 20);
  --color-prettylights-syntax-carriage-return-text: oklch(0.96 0.01 ${p(-12)});
  --color-prettylights-syntax-carriage-return-bg: oklch(0.48 0.13 20);
  --color-prettylights-syntax-string-regexp: oklch(0.81 0.09 ${p(6)});
  --color-prettylights-syntax-markup-list: oklch(0.79 0.066 ${t(4)});
  --color-prettylights-syntax-markup-heading: oklch(0.795 0.096 ${p(-4)});
  --color-prettylights-syntax-markup-italic: oklch(0.92 0.012 ${p(-12)});
  --color-prettylights-syntax-markup-bold: oklch(0.95 0.012 ${p(-12)});
  --color-prettylights-syntax-markup-deleted-text: oklch(0.88 0.07 20);
  --color-prettylights-syntax-markup-deleted-bg: oklch(0.30 0.07 20);
  --color-prettylights-syntax-markup-inserted-text: oklch(0.88 0.09 142);
  --color-prettylights-syntax-markup-inserted-bg: oklch(0.28 0.05 142);
  --color-prettylights-syntax-markup-changed-text: oklch(0.928 0.034 ${t(6)});
  --color-prettylights-syntax-markup-changed-bg: oklch(0.315 0.036 ${t(0)});
  --color-prettylights-syntax-markup-ignored-text: oklch(0.745 0.016 ${p(-12)});
  --color-prettylights-syntax-markup-ignored-bg: oklch(0.255 0.015 ${s(2)});
  --color-prettylights-syntax-meta-diff-range: oklch(0.80 0.085 ${s(-38)});
  --color-prettylights-syntax-brackethighlighter-angle: oklch(0.68 0.016 ${s(0)});
  --color-prettylights-syntax-sublimelinter-gutter-mark: oklch(0.52 0.016 ${s(0)});
  --color-prettylights-syntax-constant-other-reference-link: oklch(0.795 0.096 ${p(-4)});

  /* Buttons */
  --color-btn-text: oklch(0.935 0.012 ${p(-12)});
  --color-btn-bg: oklch(0.255 0.015 ${s(2)});
  --color-btn-border: oklch(0.34 0.016 ${s(2)});
  --color-btn-shadow: 0 0 #0000;
  --color-btn-inset-shadow: 0 0 #0000;
  --color-btn-hover-bg: oklch(0.305 0.046 ${p(0)});
  --color-btn-hover-border: oklch(0.795 0.096 ${p(-4)} / 0.5);
  --color-btn-active-bg: oklch(0.34 0.05 ${p(0)});
  --color-btn-active-border: oklch(0.795 0.096 ${p(-4)} / 0.65);
  --color-btn-selected-bg: oklch(0.305 0.046 ${p(0)});

  /* Primary Button */
  --color-btn-primary-text: oklch(0.175 0.02 ${p(4)});
  --color-btn-primary-bg: oklch(0.795 0.096 ${p(-4)});
  --color-btn-primary-border: oklch(0.84 0.09 ${p(-4)} / 0.4);
  --color-btn-primary-shadow: 0 4px 12px -4px oklch(0.795 0.096 ${p(-4)} / 0.3);
  --color-btn-primary-inset-shadow: 0 0 #0000;
  --color-btn-primary-hover-bg: oklch(0.835 0.094 ${p(-4)});
  --color-btn-primary-hover-border: oklch(0.875 0.085 ${p(-4)} / 0.5);
  --color-btn-primary-selected-bg: oklch(0.755 0.094 ${p(-4)});
  --color-btn-primary-selected-shadow: 0 0 #0000;
  --color-btn-primary-disabled-text: oklch(0.175 0.02 ${p(4)} / 0.6);
  --color-btn-primary-disabled-bg: oklch(0.795 0.096 ${p(-4)} / 0.42);
  --color-btn-primary-disabled-border: oklch(0.795 0.096 ${p(-4)} / 0.2);

  /* Controls & Lists */
  --color-action-list-item-default-hover-bg: oklch(0.305 0.046 ${p(0)} / 0.65);
  --color-segmented-control-bg: oklch(0.195 0.013 ${s(0)});
  --color-segmented-control-button-bg: oklch(0.255 0.015 ${s(2)});
  --color-segmented-control-button-selected-border: oklch(0.795 0.096 ${p(-4)} / 0.45);

  /* Foregrounds & Surfaces */
  --color-fg-default: oklch(0.935 0.012 ${p(-12)});
  --color-fg-muted: oklch(0.745 0.016 ${p(-12)});
  --color-fg-subtle: oklch(0.58 0.016 ${s(0)});
  --color-canvas-default: transparent;
  --color-canvas-overlay: oklch(0.232 0.014 ${s(0)});
  --color-canvas-inset: oklch(0.175 0.012 ${s(0)});
  --color-canvas-subtle: oklch(0.232 0.014 ${s(0)});

  /* Borders & Neutrals */
  --color-border-default: oklch(0.325 0.016 ${s(2)});
  --color-border-muted: oklch(0.275 0.015 ${s(2)});
  --color-neutral-muted: oklch(0.31 0.024 ${s(2)} / 0.55);

  /* Semantic Accents */
  --color-accent-fg: oklch(0.795 0.096 ${p(-4)});
  --color-accent-emphasis: oklch(0.795 0.096 ${p(-4)});
  --color-accent-muted: oklch(0.795 0.096 ${p(-4)} / 0.35);
  --color-accent-subtle: oklch(0.305 0.046 ${p(0)} / 0.65);

  --color-success-fg: oklch(0.79 0.115 142);
  --color-attention-fg: oklch(0.79 0.066 ${t(4)});
  --color-attention-muted: oklch(0.79 0.066 ${t(4)} / 0.4);
  --color-attention-subtle: oklch(0.315 0.036 ${t(0)} / 0.65);
  --color-danger-fg: oklch(0.77 0.12 20);
  --color-danger-muted: oklch(0.77 0.12 20 / 0.35);
  --color-danger-subtle: oklch(0.30 0.06 20 / 0.55);

  --color-primer-shadow-inset: 0 0 #0000;
  --color-social-reaction-bg-hover: oklch(0.305 0.046 ${p(0)} / 0.7);
  --color-social-reaction-bg-reacted-hover: oklch(0.315 0.036 ${t(0)} / 0.85);
}

main .pagination-loader-container {
  background-image: url(https://github.com/images/modules/pulls/progressive-disclosure-line-dark.svg);
}

main .gsc-loading-image {
  background-image: url(https://github.githubassets.com/images/mona-loading-dimmed.gif);
}

/* =========================
   M3 Expressive Overrides
   ========================= */

main,
.gsc-header,
.gsc-comment-content,
.gsc-comment-box-tabs,
.gsc-reply-box {
  transition:
    background-color 240ms ease,
    color 200ms ease,
    border-color 200ms ease;
}

.gsc-main {
  gap: 1.25rem;
}

.gsc-comment-box,
.gsc-comment > div {
  border-radius: 1.25rem !important;
  border-color: var(--color-border-default) !important;
  background-color: var(--color-canvas-overlay) !important;
  overflow: hidden;
  transition:
    background-color 240ms ease,
    color 200ms ease,
    border-color 200ms ease,
    box-shadow 220ms ease;
}

.gsc-comment-box:focus-within {
  border-color: var(--color-accent-emphasis) !important;
  box-shadow: 0 0 0 3px oklch(0.795 0.096 ${p(-4)} / 0.18);
}

.gsc-comment-box-tabs {
  background-color: var(--color-canvas-inset) !important;
  border-bottom-color: var(--color-border-muted) !important;
}

.gsc-comment-box-textarea {
  border-radius: 0.875rem !important;
  background-color: var(--color-canvas-inset) !important;
  transition: border-color 180ms ease, background-color 180ms ease;
}

.gsc-comment-box-textarea:focus {
  background-color: var(--color-canvas-overlay) !important;
  border-color: var(--color-accent-emphasis) !important;
  box-shadow: none !important;
}

.btn,
.gsc-direct-reaction-button,
.gsc-social-reaction-summary-item {
  border-radius: 20px !important;
  transition:
    border-radius 320ms var(--ease-spring),
    transform 260ms var(--ease-spring),
    background-color 180ms ease,
    border-color 180ms ease,
    color 180ms ease !important;
}

.btn:hover,
.gsc-direct-reaction-button:hover,
.gsc-social-reaction-summary-item:hover {
  border-radius: 11px !important;
}

.btn:active,
.gsc-direct-reaction-button:active,
.gsc-social-reaction-summary-item:active {
  border-radius: 9px !important;
  transform: scale(0.96);
}

.gsc-comment-author-avatar img {
  border-radius: 38% !important;
  border: 1.5px solid oklch(0.795 0.096 ${p(-4)} / 0.35);
  transition: border-radius 340ms var(--ease-spring) !important;
}

.gsc-comment-author-avatar:hover img {
  border-radius: 50% !important;
}

.gsc-reply-box {
  background-color: var(--color-canvas-inset) !important;
  border-top-color: var(--color-border-muted) !important;
}

.gsc-timeline-count {
  font-weight: 600;
}
`;
}
