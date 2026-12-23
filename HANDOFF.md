# Handoff

Paste this into another coding assistant to continue:

```
Continue the unfinished website redesign in the public repo thatboringcoder/suryansh-life, on branch cursor/qubit-home-redesign-f4dd, pull request #7. Read HANDOFF.md at the repo root and follow it exactly. Do not merge, do not push to main, do not deploy, and do not change hosting. Keep all original content and the wind and barley video opening. Update HANDOFF.md in every commit. Work in this order: finish the scroll-changing homepage scenes, then the blog graph, then scenes for the other pages, page transitions, and the projects page if there is enough real public material.
```

## Goal

Turn the personal site into one mystical, continuous world, while leaving every original page, post, URL, and the homepage video in place.

The owner reviews the work on this branch and pull request before anything is merged into `main`.

Pull request: https://github.com/thatboringcoder/suryansh-life/pull/7

Branch: `cursor/qubit-home-redesign-f4dd`

Base branch: `main`

## Owner rules

- Keep all original content and wording. Add around it. Do not remove posts, pages, or existing UI.
- Keep the homepage wind and barley video opening exactly as it is on `origin/main`: video, poster, end frame, scrims, title, and `src/scripts/homeVideo.ts`.
- Keep every change on `cursor/qubit-home-redesign-f4dd`. Do not merge, push to `main`, deploy, or change hosting unless the owner asks.
- Homepage text stays minimal. The only added homepage sentence is the existing factual line: "Student at KIIT University, Bhubaneswar. Learning machine learning and competitive programming."
- Invent no facts about the owner.
- Nothing on the homepage should need a click or an explanation. Scrolling must never be trapped.
- The site must stay smooth on a mid-range Android phone, lazy-load heavy scenes, and show a good still version when `prefers-reduced-motion: reduce` is set.
- Light mode and dark mode must both look right, with readable contrast.
- Existing URLs, RSS, search, comments setting, dark mode, and view transitions must keep working.
- Update this file in every later commit.

## Local commands

These commands were run successfully in this workspace with Node `v22.24.0` and pnpm `10.28.2`. The repo asks for Node `>=22.12.0` and pins pnpm `10.28.2` in `package.json`. `.nvmrc` says `22`.

```bash
pnpm install
pnpm dev
pnpm build
pnpm preview
```

- `pnpm install` completed with the lockfile already up to date.
- `pnpm dev` serves the site. In this workspace a dev server was already running at `http://127.0.0.1:4322/`. The usual default is `http://127.0.0.1:4321/`.
- `pnpm build` wrote the static site to `dist/`.
- `pnpm preview` serves that build. In this workspace a preview server was already running at `http://127.0.0.1:4321/`, and `/`, `/blog`, and `/rss.xml` returned 200. A second `pnpm preview` exits because Astro allows only one preview server. Use the running one, or stop it with `pnpm exec astro preview stop` before starting another.

Optional local overrides already supported by `astro.config.mjs`:

```bash
SITE_URL=https://suryansh.life BASE_PATH=/ pnpm build
```

## What is done

Restore point before the four-scene homepage work: commit `a5b0c19`.

Latest homepage checkpoint: commit `d1ad6c5`, "Carry the home scene from the barley field into the sphere".

The follow-up field pass keeps `/videos/wind-barley-end.webp` on the land canvas, warps its lower band with the wind, and lays dusk color over that same picture. Drawn barcode stalks stay hidden while the photo is available, and appear only if the photo fails to load. The photo then fades as the night sky and constellations take over.

### Homepage opening

`src/pages/index.astro` still contains the original full-screen opening from `main`:

- `#home-barley-video` with `/videos/wind-barley.webm` and `/videos/wind-barley.mp4`
- poster `/videos/wind-barley-poster.webp`
- end frame `#home-barley-end` using `/videos/wind-barley-end.webp`
- the same scrims and title

`src/scripts/homeVideo.ts` is unchanged from `origin/main`. The video plays once, eases into the end frame, and stays paused for reduced motion or save-data.

The opening `<main class="home-stage">` is sticky, so the next scene can rise over the held end frame.

### Homepage scene below the video

Added only below the opening:

- `#field-scene`, a tall scroll section
- `.field-sticky`, a pinned full-screen stage
- `.field-sky-photo`, the same end-frame image, used as the first continuation of the video
- `#field-land`, a 2D canvas for sky, dusk, night, moon, stars, and drawn barley
- `#field-canvas`, a WebGL canvas for lights, constellation lines, and the sphere
- `#field-fallback`, shown only if WebGL cannot start
- `#field-line`, the factual KIIT sentence, faded in as the sphere forms
- `#latest-notes`, the three latest non-project posts, then the rest of the original page flow

`src/scripts/fieldScene.ts` is loaded after the opening, either when `#field-scene` nears the viewport or after a short delay. It:

- maps scroll through the tall section to a progress value from 0 to 1
- draws a procedural barley field, then dusk, then a night sky
- lifts glowing points from the field, links nearby points, then gathers them into a slowly rotating Fibonacci sphere
- pauses when the section is off screen or the tab is hidden
- caps pixel ratio and lowers counts on small or coarse-pointer screens
- jumps to the finished sphere when reduced motion is requested
- cleans up on Astro page swaps

Scroll phases in the checkpoint:

- about `0.00` to `0.14`: field
- about `0.14` to `0.38`: dusk and rising lights
- about `0.38` to `0.62`: night sky and constellation lines
- about `0.62` to `1.00`: lights gather into the sphere

### Other homepage and site wiring already on the branch

- `src/site.config.ts` describes Home as "The barley opening and the latest notes."
- `src/scripts/siteNav.ts` treats the homepage nav as a video surface until the opening scrolls away.
- Explore, About, Friends, Blog, tags, RSS, search, and view transitions are still the original routes, with small additions such as the shared spin mark.

### What this checkpoint does not yet do well

The field now continues from the video end frame, and dusk fireflies, constellations, and the sphere read as separate scenes. The constellation frame can still look dusky rather than fully night. The blog graph, a light veil on the other pages, and a projects page are now on the branch. Final mobile, dark-mode, and recording checks may still be outstanding; see Known problems.

## What is left, in order

Do the simplest strong version of each item first. If an item will not fit, leave it out cleanly and say so here. Do not leave a half-built page on the branch.

### 1. Scroll-changing homepage scenes

Keep the video opening untouched. Below it, make one continuous scroll journey with no hard cuts:

1. The barley field continues out of the end of the video. The real end frame, `/videos/wind-barley-end.webp`, is the soft blurred field and sky the video holds on. The scene should begin as that same picture, then come alive with the barley moving in the wind. This continuation is now in the working scene; keep it if you change the later scenes.
2. Dusk falls. Grains or points of light lift off the field like fireflies and blink gently.
3. The lights rise into a night sky. Nearby points connect into constellations. A moon, stars, and one small surprise such as a shooting star are enough.
4. The lights gather into the glowing sphere already built. The sphere keeps a slow rotation and breath on its own.

Each scene should look clearly different from the last. Atmosphere, depth, and light matter more than extra text. The KIIT sentence may appear only as the sphere forms. After the sphere, the latest posts stay.

Implementation notes:

- `#field-scene` scroll progress already drives the journey. Keep scrolling free.
- Prefer the real end-frame image for the handoff, with a wind warp or equivalent motion, rather than replacing it immediately with sparse drawn stalks.
- Drawn stalks can return later as dusk silhouettes if they help, but they should not be the first thing the visitor sees after the video.
- Keep the lazy load, phone budgets, reduced-motion still of the finished sphere, light and dark palettes, and WebGL fallback.
- Do not add homepage controls, captions, or invented biography.

### 2. Obsidian-style blog graph

Started in `src/utils/blogGraph.ts`, `src/components/BlogGraph.astro`, and `src/scripts/blogGraph.ts`. `/blog` shows the graph above the existing list. Each post ends with a smaller graph of that post and its neighbours. Finish any remaining interaction gaps before moving on: touch preview, drag, wormhole travel, reduced motion, and dark mode.

The blog page should open with a living graph of posts. The existing blog list and pagination stay below the graph, and the list must still work without JavaScript.

Build the graph at build time from the `blog` content collection so a new post appears automatically.

Current public posts in `src/content/blog/`:

- `sunday.md`, title Sunday, 2026-12-14, no tags, no hero image
- `day-2.md`, title Day #2, 2026-12-10, no tags, no hero image
- `hello-again.md`, title Hello, again!, 2026-12-09, tag `intro`, hero image `src/assets/blog/PXL_20251005_094223214.jpg`

There is no `description` field in the content schema. Preview text should use existing frontmatter when present. If there is no description, use the opening words of the post. If there is no image, show none.

Graph rules:

- Each post is a glowing dot.
- Lines show real relationships only: links between posts, shared tags, and neighbouring posts in date order. Style those kinds differently if it helps.
- With the current three posts, date order is the main real relationship. Only Hello, again! has a tag, and the posts do not currently link to each other. Do not invent extra relationships.
- Hover or keyboard focus shows a small preview card with the title, date, description or opening words, and the post image if it has one.
- On touch, the first tap shows the preview, and a tap on the card opens the post.
- Hovering a dot lights its connections and dims the rest.
- Dots can be dragged and drift gently, with physics that settles.
- The graph must not trap page scrolling on phones.
- Opening a post should feel like falling through a short wormhole into that dot, under about a second, never blocking navigation, and skipped for reduced motion.
- At the end of each post, show a small version of the graph with that post and its neighbours.
- The graph should look good with only a few posts and still work with many.
- Interaction is wanted on the blog. The homepage rule of nothing to click does not apply here.

Likely files: `src/pages/blog/[...page].astro`, `src/pages/blog/[slug].astro`, a new graph component, and a small client script. Keep the list markup.

### 3. Scenes for the other pages

Started as `#world-veil` in `src/layouts/BaseLayout.astro` and `src/scripts/worldVeil.ts`. Keep the veil light, still for reduced motion, and away from article body text.

After the blog graph, give the other pages a quiet piece of the same world. Reading and scanning come first.

- Blog list, tag pages, and Explore: a light constellation or wave field behind the content, without making the list harder to tap.
- Blog posts: a calm, barely moving atmosphere in the header only. Nothing moves behind body text.
- About: its own still, quiet scene around the existing About text.
- Friends: the friends list in `src/site.config.ts` is currently empty. A pair of lights that mirror each other can be the scene, but do not invent friend names or links.
- Keep text contrast strong in light and dark mode.
- Lazy-load motion, keep it light on text pages, and provide a still version for reduced motion.

Pages to cover: `/blog`, `/blog/[slug]`, `/tag`, `/tag/[tag]`, `/explore`, `/about`, `/friends`, `/projects`.

### 4. Page transitions

The existing Astro view transitions and route curtain in `src/components/RouteTransitionOverlay.astro` still run. A separate short carry of light from one page to the next was left out. If you add it, do not block navigation, and skip the extra motion for reduced motion.

### 5. Projects page

`/projects` is on the branch, with a nav link, an Explore card, and a route-curtain entry. It lists public non-fork repositories from https://github.com/thatboringcoder, using each repository's GitHub name, description, and link. If a repository description is empty, leave it blank rather than guess. Do not add private repositories.

## Known problems and half-finished work

- The homepage field now continues from the video end frame, with wind motion on that picture. Drawn stalks remain only as a fallback if the photo fails to load.
- At the constellation scroll point the sky can still read as late dusk. Night deepens as the sphere forms.
- Mobile, dark-mode, reduced-motion, and full-scroll captures still need a final pass.
- The blog graph is in place on `/blog` and at the end of each post. It still needs mobile, dark-mode, drag, and wormhole checks.
- Other pages have a faint fixed veil of lights. Friends shows two lights that mirror each other. Post pages keep that veil in the upper part of the screen only. The veil is hidden on the homepage.
- `/projects` lists public non-fork repositories from https://github.com/thatboringcoder, using each repository's GitHub name, description, and link. The private repository was left out.
- The existing route curtain is unchanged. A separate light-carry transition was left out rather than half built.
- The diff review against `origin/main` still needs to be confirmed in the pull request report.
- `pnpm build` prints a warning that `src/icons` is missing. The build still completes. Icons used by the site come from the Iconify set already configured in `astro.config.mjs`.

## How to check the work

1. Run `pnpm dev` and open `/`.
2. Confirm the barley video plays, then hold its end frame.
3. Scroll down. The page should move through field, dusk lights, constellations, and the sphere, then show the latest posts. Scrolling should never stick.
4. Turn on reduced motion and confirm the homepage shows a still scene.
5. Check light mode and dark mode.
6. Open `/blog`, a post, `/about`, `/explore`, `/friends`, `/projects`, `/tag`, and `/rss.xml`.
7. Confirm search with the command palette, and confirm a route change still uses the existing view transition.
8. Run `pnpm build`.
9. Compare the branch with `origin/main` and confirm no original page, post, or video file was removed.
