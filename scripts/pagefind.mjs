/**
 * The blog's search index (Pagefind), built after `astro build`.
 *
 * Where the pages are depends on the adapter: dist/client for Vercel,
 * Cloudflare and Node, dist itself for Netlify. Vercel then publishes
 * .vercel/output/static, not dist/client, so the index is also copied there:
 * an index made only in dist/client never went live, and the search field
 * stayed hidden.
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';

const source = ['dist/client', 'dist'].find((dir) => existsSync(`${dir}/index.html`));
if (!source) throw new Error('[pagefind] No built pages found in dist/client or dist. Run astro build first.');

execFileSync('pagefind', ['--site', source, '--glob', 'blog/**/*.html'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

for (const target of ['.vercel/output/static']) {
  if (existsSync(target)) {
    cpSync(`${source}/pagefind`, `${target}/pagefind`, { recursive: true });
    // eslint-disable-next-line no-console -- build output, as pagefind's own
    console.log(`[pagefind] index copied to ${target}/pagefind`);
  }
}

// Cloudflare Pages publishes `dist` as its root, whereas `@astrojs/cloudflare`
// writes static assets to `dist/client` for Cloudflare Workers. Promote
// `dist/client` into `dist` on Pages builds so `/` serves the site directly.
if (process.env.CF_PAGES && !process.env.WORKERS_CI && source === 'dist/client') {
  for (const entry of readdirSync('dist/client')) {
    if (entry === '.assetsignore') continue;
    cpSync(`dist/client/${entry}`, `dist/${entry}`, { recursive: true });
  }
  rmSync('dist/client', { recursive: true, force: true });
  rmSync('dist/server', { recursive: true, force: true });
  // `@astrojs/cloudflare` writes `.wrangler/deploy/config.json` pointing at
  // `dist/server/wrangler.json` for Workers deploys; remove it on Pages so
  // Wrangler does not fail looking for the deleted server config.
  rmSync('.wrangler/deploy', { recursive: true, force: true });
  // eslint-disable-next-line no-console -- build output, as pagefind's own
  console.log('[cloudflare-pages] promoted dist/client to dist');
}
