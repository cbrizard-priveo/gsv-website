// @ts-check
import { writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import wpRedirects from './src/wp/redirects.json' with { type: 'json' };
import siteRedirects from './src/data/redirects.json' with { type: 'json' };

// Private preview on Cloudflare Pages or Vercel (CF_PAGES / VERCEL are set by their builds): tell search
// engines to stay away, so the preview never competes with the live site. On Vercel the noindex header
// comes from vercel.json. Set SITE_PRODUCTION=1 (and drop that header) the day a build becomes the real
// cliniquesantevoyage.com.
const previewNoindex = {
  name: 'preview-noindex',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const preview = process.env.CF_PAGES === '1' || process.env.VERCEL === '1';
      if (!preview || process.env.SITE_PRODUCTION === '1') return;
      if (process.env.CF_PAGES === '1') await writeFile(new URL('_headers', dir), '/*\n  X-Robots-Tag: noindex, nofollow\n');
      await writeFile(new URL('robots.txt', dir), 'User-agent: *\nDisallow: /\n');
    },
  },
};

// https://astro.build/config
export default defineConfig({
  site: 'https://cliniquesantevoyage.com',
  trailingSlash: 'always',
  // Old WordPress URLs that redirect elsewhere on the live site, plus our own.
  redirects: { ...wpRedirects, ...siteRedirects },
  integrations: [previewNoindex],
});
