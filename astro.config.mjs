// @ts-check
import { writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import { redirectMap, vercelIsCurrent } from './scripts/vercel-redirects.mjs';

// The redirects: old WordPress URLs that redirect elsewhere on the live site (src/wp/redirects.json), plus
// our own (src/data/redirects.json). A static build can only turn them into meta-refresh pages, so the host
// gets the list too and answers with a real 301: Vercel reads it from vercel.json, Cloudflare Pages from
// the _redirects file written below.
const redirects = redirectMap();
if (!vercelIsCurrent()) throw new Error('vercel.json does not match the redirect lists: run `node scripts/vercel-redirects.mjs`.');

// Files the host reads, written after the build. Cloudflare Pages gets the redirects. And a private
// preview on Cloudflare Pages or Vercel (CF_PAGES / VERCEL are set by their builds) tells search engines
// to stay away, so it never competes with the live site: robots.txt closes everything
// (src/pages/robots.txt.ts) and every page carries a noindex header, from vercel.json on Vercel and from
// the _headers file written here on Cloudflare Pages. Set SITE_PRODUCTION=1 (and drop the header in
// vercel.json) the day a build becomes the real cliniquesantevoyage.com.
const hostFiles = {
  name: 'host-files',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      if (process.env.CF_PAGES === '1') {
        const lines = Object.entries(redirects).map(([from, to]) => `${from} ${to} 301`);
        await writeFile(new URL('_redirects', dir), `${lines.join('\n')}\n`);
      }
      if (process.env.CF_PAGES === '1' && process.env.SITE_PRODUCTION !== '1') await writeFile(new URL('_headers', dir), '/*\n  X-Robots-Tag: noindex, nofollow\n');
    },
  },
};

// https://astro.build/config
export default defineConfig({
  site: 'https://cliniquesantevoyage.com',
  trailingSlash: 'always',
  redirects,
  integrations: [hostFiles],
});
