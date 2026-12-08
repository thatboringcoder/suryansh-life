# suryansh.life

Personal website of **Suryansh**, built with [Astro Orbit](https://github.com/hansmartensdev/Astro-Orbit).

## Commands

```bash
pnpm install    # install dependencies
pnpm dev        # local dev server at http://localhost:4321
pnpm build      # production build + Pagefind blog search index
pnpm preview    # serve the built site locally
pnpm check      # Astro and TypeScript diagnostics
pnpm lint       # ESLint
pnpm test       # Vitest unit tests
pnpm validate   # lint, check, and build
```

## Customization

- **`src/config/site.config.ts`** — name, wordmark (`s/`), URL, email, location, and social links.
- **`src/config/theme.config.ts`** — site copy, `language`, `brandColor`, `darkOnly`, `showcase`, and `newsletter` toggle.
- **`src/config/services.config.ts`** — optional homepage services section (`show: false` by default).
- **`src/content/blog/en/`** — add new blog posts as `.md` or `.mdx` files.
- **`src/content/work/`** — add new projects as `.md` or `.mdx` files, with images in `src/assets/work/`.
- **`src/assets/about/`** — optional portrait photo imported in `src/pages/about.astro`.

## Credits & License

Built with [Astro Orbit](https://github.com/hansmartensdev/Astro-Orbit) by [Hans Martens](https://hansmartens.dev), which is based on the **SWM26** website by [Southwell Media](https://github.com/southwellmedia) and [Velocity](https://github.com/southwellmedia/velocity).

MIT License — see [LICENSE](LICENSE).
