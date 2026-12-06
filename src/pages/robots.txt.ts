// /robots.txt, as on Priveo's site: everything open with the sitemap, or everything closed on a private
// preview. A build on Cloudflare Pages or Vercel (which set CF_PAGES / VERCEL) is a preview until
// SITE_PRODUCTION=1 says it is the real cliniquesantevoyage.com. Nothing is closed to AI crawlers.
import type { APIRoute } from 'astro';
import { absolute } from '../lib/seo';

const preview = (process.env.CF_PAGES === '1' || process.env.VERCEL === '1') && process.env.SITE_PRODUCTION !== '1';

export const GET: APIRoute = () =>
  new Response(preview ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n\nSitemap: ${absolute('/sitemap.xml')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
