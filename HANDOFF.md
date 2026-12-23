# Handoff

Paste this into another coding assistant to continue:

```
Continue the unfinished website redesign in the public repo thatboringcoder/suryansh-life, on branch cursor/qubit-home-redesign-f4dd, pull request #7. Read HANDOFF.md at the repo root and follow it. Do not merge, do not push to main, do not deploy, and do not change hosting. Keep all original content and the wind and barley video opening exactly as they are on origin/main. The owner reviews this branch before anything is merged into main. Update HANDOFF.md in every commit. Finish the remaining work in the order listed under "What is left".
```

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

This pass answers two owner notes: the old wireframe sphere did not feel magical, and scrolling out of the barley felt like a different site. The reference for the core was the practical spark, long-exposure trail, and quiet light-wave feeling of the quantum shots in Oppenheimer. No film footage, stills, or music is used.

The wireframe sphere and constellation lines are gone. The journey is one continuous scroll:

1. The opening still plays the barley video and fades to the held end frame, `/videos/wind-barley-end.webp`. The first frame after that hold is the same picture, with the same cover crop and scrims. `#field-scene` now sits under the sticky opening (`margin-top: -100dvh`) and stays invisible until the video hold. After the hold, the field picture is already pinned, and scrolling changes that same picture in place. A desktop check after the video finished showed the held frame, then the next scrolled frames, as one full picture with no sliding horizontal edge.
2. The same barley picture stays underneath as dusk falls. Wind sway, slow camera drift, grain, and the dusk grade continue from that frame. A speck of light lifts off a stalk, becomes the first firefly, then a star, then the spark that the later core gathers around.
3. A real night-sky photograph and a real moon photograph fade in over the same field. The field stays visible, darkened, rather than cutting to a new landscape. The moon is now the LRO WAC nearside mosaic, cut with a clean limb and no black ring or notch. It is drawn with screen blending, a slight warm grade, thin haze across the disk, a faint uneven glow, and a little moonlight on the mist and field.
4. Sparks from the field spiral inward and form a restless glowing core of fine particles with motion trails, additive glow, varied size, and soft depth. There are no mesh lines. The core keeps moving if scrolling stops. The animation loop now stays running while the scene is on screen, including after a jump scroll.
5. The core opens into a slow wave of light and settles into a quieter living ember. The KIIT sentence fades in only then. The release is a widening glow, not a full-screen flash.
6. Latest posts follow.

`#field-scene` is `520vh` so the changes overlap instead of cutting. Scroll progress starts only after the barley hold, is eased toward the scroll position, and the canvas keeps animating while the section is on screen.

`src/scripts/fieldScene.ts` draws the land on `#field-land` and the sparks on `#field-canvas`. Particle counts are about 1600 on a coarse or narrow screen, 2400 on a low-core machine, and 3600 otherwise. Pixel ratio is capped. Reduced motion draws a still ember and shows the KIIT line. The scene lazy-loads after the opening.

Photograph sources and licences are in `CREDITS.md`. Files live in `public/photos/`. The grain tile is generated noise, not a photograph. No film frames are used.

`src/scripts/siteNav.ts` treats the homepage nav as a video surface until `#latest-notes` comes into view.

### Blog graph

- `src/utils/blogGraph.ts` builds nodes and edges at build time from the `blog` collection. Project posts are skipped. Edges are date neighbours, shared tags, and `/blog/...` links found in post bodies.
- Preview text uses an optional frontmatter `description` when one exists. Otherwise it uses the opening words of the post. A post with no hero image shows no image on the card.
- `src/components/BlogGraph.astro` renders the canvas, preview card, and JSON payload.
- `src/scripts/blogGraph.ts` runs a small spring layout with gentle drift, drag, hover or tap preview, keyboard focus, arrows and Enter, and a short dive overlay before navigation. On a wide screen the preview card is placed so it does not cover the other dots. On a narrow screen the card sits below the graph, and the page scrolls it above the bottom navigation. Preview images use a small WebP built from the post hero image. The graph mounts once per page, and leaving or finishing a drag clears the highlight. A vertical swipe on the graph still scrolls the page.
- `/blog` shows the graph above the existing list and pagination. The list markup is unchanged and still works without JavaScript. The page veil on `/blog` is only a quiet wave, so the graph dots stay the only post dots.
- Each post in `src/pages/blog/[slug].astro` ends with a compact graph of that post and its neighbours.

Current public posts in `src/content/blog/`:

- `sunday.md`, title Sunday, 2026-12-14, no tags, no hero image
- `day-2.md`, title Day #2, 2026-12-10, no tags, no hero image
- `hello-again.md`, title Hello, again!, 2026-12-09, tag `intro`, hero image `src/assets/blog/PXL_20251005_094223214.jpg`

There is no `description` field in the content schema. Preview text uses the opening words of the post. If there is no image, the card shows none.

With the current three posts, date order is the main real relationship. Only Hello, again! has a tag, and the posts do not currently link to each other.

### Other pages and projects

- `src/layouts/BaseLayout.astro` adds `#world-veil`. `src/scripts/worldVeil.ts` draws a quiet scene on every page except the homepage. Listing pages use a light constellation and a slow wave. Post pages keep an interference pattern in the header only. About has slow orbital rings around the header. Friends shows two lights that mirror each other. Reduced motion draws a still frame.
- Small `SpinMark` decorations were added to page titles. Original headings and body text stay.
- `/projects` is `src/pages/projects.astro`. It lists public non-fork repositories from https://github.com/thatboringcoder, using each repository's GitHub name, description, and link. The list is written into the page, not fetched in the browser. Nav, Explore, and the route curtain include Projects.
- `src/site.config.ts` updates the home description and adds the Projects links. The site description now uses facts already present in About and the posts.
- `src/components/BaseHead.astro` only emits social image tags when an image exists, and resolves them against the site URL. `public/og.png` and `scripts/generate-og.mjs` were added for that image.

Explore, About, Friends, Blog, tags, RSS, search, and view transitions are still the original routes.

## What is left, in order

Do the simplest strong version of each item first. If an item will not fit, leave it out cleanly and say so here. Do not leave a half-built page on the branch.

### 1. Homepage journey polish

The barley join, the particle core, and the real sky and moon are on the branch. Check these if you continue:

- Watch a slow scroll on a phone-sized screen. The barley should stay the same picture until night, and the core should stay alive when scrolling stops.
- Confirm reduced motion shows a still ember and the KIIT line.
- Confirm light mode and dark mode both keep the line readable.
- The night sky photograph can still show a soft horizontal change where it meets the field. Soften that further if it reads as a cut. Some stars in the NASA plate are slightly elongated; if they read as rain, crop or replace that plate with another public-domain night sky of point stars.
- The resting ember should stay a round, quiet glow. A desktop check showed sparks gathering into a swirling core, then a brighter ring, then a quieter ember with the KIIT sentence. If the centre blows out to white, lower particle alpha before adding more particles.
- Scrolling back to the join should clear leftover spark trails, so the barley hold stays clean.
- Do not bring back constellation lines or the wireframe sphere.
- Do not replace the barley end frame with a sharper, unrelated field photograph. That is what made the scroll feel like a different site.
- Do not use, trace, or embed Oppenheimer footage, stills, or music.

### 2. Obsidian-style blog graph

The blog page should open with a living graph of posts. The existing blog list and pagination stay below the graph, and the list must still work without JavaScript.

Build the graph at build time from the `blog` content collection so a new post appears automatically.

Graph rules:

- Each post is a glowing dot.
- Lines show real relationships only: links between posts, shared tags, and neighbouring posts in date order. Style those kinds differently if it helps.
- Do not invent extra relationships.
- Hover or keyboard focus shows a small preview card with the title, date, description or opening words, and the post image if it has one.
- On touch, the first tap shows the preview, and a tap on the card opens the post.
- Hovering a dot lights its connections and dims the rest.
- Dots can be dragged and drift gently, with physics that settles.
- The graph must not trap page scrolling on phones.
- Opening a post should feel like falling through a short wormhole into that dot, under about a second, never blocking navigation, and skipped for reduced motion.
- At the end of each post, show a small version of the graph with that post and its neighbours, so the reader can keep travelling from post to post.
- The graph should look good with only a few posts and still work with many.
- Interaction is wanted on the blog. The homepage rule of nothing to click does not apply here.

The current graph covers hover preview, keyboard focus preview, tap preview, drag, phone scrolling, the dive into a post, reduced-motion skip, and the neighbour graph at the end of a post. Recheck them if you change the graph again.

### 3. Scenes for the other pages

After the blog graph, give the other pages a quiet piece of the same world. Reading and scanning come first.

- Blog list, tag pages, and Explore: a light constellation or wave field behind the content, without making the list harder to tap.
- Blog posts: a calm, barely moving atmosphere in the header only. Nothing moves behind body text.
- About: its own still, quiet scene around the existing About text.
- Friends: the friends list in `src/site.config.ts` is currently empty. A pair of lights that mirror each other can be the scene, but do not invent friend names or links.
- Keep text contrast strong in light and dark mode.
- Lazy-load motion, keep it light on text pages, and provide a still version for reduced motion.

Pages to cover: `/blog`, `/blog/[slug]`, `/tag`, `/tag/[tag]`, `/explore`, `/about`, `/friends`, `/projects`.

A first version of these scenes is on the branch. Check contrast in light and dark mode, and keep motion away from article body text. The projects page shares the listing constellation.

### 4. Page transitions

The existing Astro view transitions and route curtain in `src/components/RouteTransitionOverlay.astro` still run. `src/scripts/lightCarry.ts` adds a short, non-blocking carry of light on page changes. It skips reduced motion and does not delay navigation. The route curtain still covers top-level section changes.

### 5. Projects page

`/projects` is on the branch, with a nav link, an Explore card, and a route-curtain entry. It lists public non-fork repositories from https://github.com/thatboringcoder, using each repository's GitHub name, description, and link. If a repository description is empty, leave it blank rather than guess. Do not add repositories that are not public.

Still to finish:

- Recheck the public repository list against GitHub before treating the page as final. The current list is static.
- Give the page the same quiet scene as the other listing pages, without hiding the names and links.

## Known problems and half-finished work

- The homepage now continues from the barley end frame into dusk, a photographic night sky and moon, a spiralling particle core, a slow light wave, and a resting ember. Constellation lines and the wireframe sphere are gone.
- The particle loop had been stopping after the first frames, so the core never gathered and froze when scrolling stopped. The loop now keeps running while the scene is on screen.
- The sharp foreground grass photograph is no longer laid over the barley, because it made the scroll feel like a different place. Softer field photographs remain only as a faint extra layer.
- A slow phone pass, a reduced-motion pass, and a light-mode pass still need a live check after this scene change.
- The blog graph is in place on `/blog` and at the end of each post. On touch, the first tap shows the card below the graph, and a tap on the card opens the post.
- Other pages now have their own quiet scenes. They still need a live check for contrast, phone smoothness, and reduced motion. The veil is hidden on the homepage.
- `/projects` uses a static list of public non-fork repositories. Recheck that list against GitHub if you change the page.
- A short light-carry transition now runs with page changes. The existing route curtain still covers top-level section changes. Confirm the carry does not block clicks or reduced-motion navigation.
- `pnpm build` prints a warning that `src/icons` is missing. The build still completes.
- Astro allows only one `pnpm dev` server and only one `pnpm preview` server. Use the running one, or stop it before starting another.

## How to check the work

1. Run `pnpm dev` and open `/`.
2. Confirm the barley video plays, then holds its end frame.
3. Scroll down slowly. The first picture after the video should be that same end frame. Then the field should stay, dusk should fall, one light should lift, night and the moon should arrive, sparks should spiral into a core, the core should release a slow wave, and a quiet ember should remain with the KIIT sentence. Scrolling should never stick. If you stop scrolling, the core or ember should keep moving.
4. Turn on reduced motion and confirm the homepage shows a still scene.
5. Check light mode and dark mode.
6. Open `/blog`, a post, `/about`, `/explore`, `/friends`, `/projects`, `/tag`, and `/rss.xml`.
7. On `/blog`, hover or tap a dot, drag a dot, and open a post from the graph. Confirm the original list is still below the graph.
8. Confirm search with the command palette, and confirm a route change still uses the existing view transition.
9. Run `pnpm build`.
10. Compare the branch with `origin/main` and confirm no original page, post, or video file was removed.
11. Read `CREDITS.md` and confirm every photograph still has a source and licence.
