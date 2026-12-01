// @ts-check
import { writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import wpRedirects from './src/wp/redirects.json' with { type: 'json' };
import siteRedirects from './src/data/redirects.json' with { type: 'json' };

// Private preview on Cloudflare Pages (CF_PAGES is set by its build): tell search engines to stay away, so
// the preview never competes with the live site. Set SITE_PRODUCTION=1 in the Cloudflare project the day
// this build becomes the real cliniquesantevoyage.com.
const previewNoindex = {
  name: 'preview-noindex',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      if (process.env.CF_PAGES !== '1' || process.env.SITE_PRODUCTION === '1') return;
      await writeFile(new URL('_headers', dir), '/*\n  X-Robots-Tag: noindex, nofollow\n');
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
