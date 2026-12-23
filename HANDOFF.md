# Handoff

## Review status

PR #7 is ready for owner review. Keep work on the existing branch and leave the PR open. The branch is connected to Cloudflare Pages previews. No manual deployment or hosting change is needed.

## Goal

Turn the personal site into one continuous, mystical world, while leaving every original page, post, URL, and the homepage video in place.

The owner reviews the work on this branch and pull request before anything is merged into `main`.

- Pull request: https://github.com/thatboringcoder/suryansh-life/pull/7
- Branch: `cursor/qubit-home-redesign-f4dd`
- Base branch: `main`

## Owner rules

- Keep all original content and wording. Add around it. Do not remove posts, pages, or existing UI.
- Keep the homepage wind and barley video opening exactly as it is on `origin/main`: video, poster, end frame, scrims, title, and `src/scripts/homeVideo.ts`.
- Keep every change on `cursor/qubit-home-redesign-f4dd`. Do not merge, push to `main`, deploy, or change hosting unless the owner asks.
- Homepage text stays minimal. The only added homepage sentence is the factual line already on the page: "Student at KIIT University, Bhubaneswar. Learning machine learning and competitive programming."
- Invent no facts about the owner. Use only existing site content and public GitHub repository names, descriptions, and links.
- Nothing on the homepage should need a click or an explanation. Scrolling must never be trapped.
- The site must stay smooth on a mid-range Android phone, lazy-load heavy scenes, and show a good still version when `prefers-reduced-motion: reduce` is set.
- Light mode and dark mode must both look right, with readable contrast.
- Existing URLs, RSS, search, comments setting, dark mode, and view transitions must keep working.
- Update this file in every later commit.
- On a narrow phone the bottom navigation stays on one row so it does not cover the page.
- Do not use, trace, or embed footage, stills, or music from Oppenheimer or any other film.

## Local commands

These commands were run successfully in this workspace with Node `v22.24.0` and pnpm `10.28.2`. The repo asks for Node `>=22.12.0` and pins pnpm `10.28.2` in `package.json`. `.nvmrc` says `22`.

```bash
pnpm install
pnpm dev
pnpm build
pnpm preview
```

Verified results:

- `pnpm install` completed with the lockfile already up to date.
- `pnpm dev` starts the Astro dev server. Astro allows only one dev server. In this workspace it was already running at `http://127.0.0.1:4322/`. A second `pnpm dev` exits and prints the running URL. Check with `pnpm exec astro dev status`. Stop it with `pnpm exec astro dev stop`.
- `pnpm build` wrote the static site to `dist/` in about 2 seconds. It prints a warning that `src/icons` is missing. The build still completes. Icons used by the site come from the Iconify set already configured in `astro.config.mjs`.
- `pnpm preview` serves that build. Check with `pnpm exec astro preview status`. Stop it with `pnpm exec astro preview stop` before starting another.

Optional local overrides already supported by `astro.config.mjs`:

```bash
SITE_URL=https://suryansh.life BASE_PATH=/ pnpm build
```

## What is done

The branch contains the homepage journey, the blog graph, a quiet veil on the other pages, and a projects page.

### Homepage opening

`src/pages/index.astro` still contains the original full-screen opening from `main`:

- `#home-barley-video` with `/videos/wind-barley.webm` and `/videos/wind-barley.mp4`
- poster `/videos/wind-barley-poster.webp`
- end frame `#home-barley-end` using `/videos/wind-barley-end.webp`
- the same scrims and title

`src/scripts/homeVideo.ts` is unchanged from `origin/main`. The video plays once, eases into the end frame, and stays paused for reduced motion or save-data.

The opening `<main class="home-stage">` is sticky, so the next scene can rise over the held end frame.

### Homepage scene below the video

This pass replaces the drawn particle core with real photographs and real filmed clips, graded toward the barley opening. No AI-generated media is used. No film footage, stills, or music is used.

The scroll position within the sticky section controls the journey. At the top, the original video plays and holds on its end frame. Scrolling early crossfades to that same end frame without waiting for playback. Returning to the top reveals the original opening again.

1. The field darkens and Mike Lewinski’s real firefly trails drift into view.
2. A Milky Way time-lapse fades into the upper sky alongside the NASA moon.
3. A photograph of sparks gathers around a masked loop of real campfire footage, then settles into a smaller ember above the KIIT sentence. Latest notes follow.
4. Credits are available while the corresponding scenes are visible. The optional additional field and grass photographs documented in CREDITS.md are unused.

The scene uses CSS layers and updates on scroll or resize. There is no full-screen canvas loop. The smaller phone clips load near their scenes and pause when out of view. Reduced motion and save-data skip the two clips. The stills are also visible while video loads or if playback fails. Without JavaScript, the original poster and latest notes remain.

`src/scripts/siteNav.ts` treats the homepage nav as a video surface until `#latest-notes` comes into view.

### Blog graph

- `src/utils/blogGraph.ts` builds nodes and edges at build time from the `blog` collection. Project posts are skipped. Edges are date neighbours, shared tags, and `/blog/...` links found in post bodies.
- Preview text uses an optional frontmatter `description` when one exists. Otherwise it uses the opening words of the post. A post with no hero image shows no image on the card.
- `src/components/BlogGraph.astro` renders the canvas, preview card, and JSON payload.
- `src/scripts/blogGraph.ts` runs a small spring layout with gentle drift, drag, hover or tap preview, keyboard focus, arrows and Enter, and opens a post through the shared page dissolve. On a wide screen the preview card is placed so it does not cover the other dots. On a narrow screen the card sits below the graph, and the page scrolls it above the bottom navigation. Preview images use a small WebP built from the post hero image. The graph mounts once per page, and leaving or finishing a drag clears the highlight. A vertical swipe on the graph still scrolls the page.
- `/blog` shows the graph above the existing list and pagination. The list markup is unchanged and still works without JavaScript. The graph pauses off screen. On resize it redraws even with reduced motion. Preview links use the shared router and support standard browser link actions.
- Each post in `src/pages/blog/[slug].astro` ends with a compact graph of that post and its neighbours.

Current public posts in `src/content/blog/`:

- `sunday.md`, title Sunday, 2026-12-14, no tags, no hero image
- `day-2.md`, title Day #2, 2026-12-10, no tags, no hero image
- `hello-again.md`, title Hello, again!, 2026-12-09, tag `intro`, hero image `src/assets/blog/PXL_20251005_094223214.jpg`

The optional description falls back to the opening words of the post. If there is no image, the card shows none.

With the current three posts, date order is the main real relationship. Only Hello, again! has a tag, and the posts do not currently link to each other.

### Other pages and projects

- Internal links dissolve through a dusk overlay. The floating light dots and the strip curtain are removed.
- `src/layouts/BaseLayout.astro` adds `#world-veil`. CSS in that layout places a quiet real photograph behind each page except the homepage: ripple-tank interference on posts, a sunflower on Projects, star trails on About, Jupiter and its moons on Friends, window frost on Explore and tags, and a night sky on the blog. The photographs drift slowly and stay faint so the text stays readable. About is still. The post backdrop scrolls away with the header. Reduced motion disables background drift. In dark mode the blog graph sits on the real night-sky photograph.
- Small `SpinMark` decorations were added to page titles. Original headings and body text stay.
- `/projects` is `src/pages/projects.astro`. It lists public non-fork repositories from https://github.com/thatboringcoder, using each repository's GitHub name, description, and link. The list is written into the page, not fetched in the browser. Nav and Explore include Projects.
- `src/site.config.ts` updates the home description and adds the Projects links. The site description now uses facts already present in About and the posts.
- `src/components/BaseHead.astro` only emits social image tags when an image exists, and resolves them against the site URL. `public/og.png` and `scripts/generate-og.mjs` were added for that image.

Explore, About, Friends, Blog, tags, RSS, search, and view transitions are still the original routes.

## Review checklist and checks performed

- Built 11 pages with Node 24 and pnpm 11 using the frozen lockfile. The existing missing local icons directory warning remains. Iconify icons render.
- Compared the opening markup, video files, playback script, and original posts with the PR base. Verified all ten public non-fork repository names and descriptions against GitHub. Projects is a static snapshot.
- Checked the production build in headless Chromium at desktop and simulated phone sizes. Tested natural playback through the hold, early scrolling, returning to the opening, blocked playback, reduced motion, save-data, and the no-JavaScript fallback. Checked the bottom navigation down to 320 CSS pixels.
- Checked graph hover, drag, keyboard selection and Enter, touch preview and card navigation, reduced-motion resize, the neighbour graph, search, theme switching, and the shared transition. Tested a canceled navigation releasing the scroll lock.
- Checked Blog, a post, Projects, About, Friends, Explore, tags, and the RSS output. The existing posts and URLs remain.
- Still worth checking on actual hardware before merge: scrolling and video decoding on a mid-range Android phone, mobile Safari and the appearance of the dusk, moon, and resting ember on the owner's display. Desktop emulation cannot establish device performance.
