// Applies src/data/seo.ts to the SEO tags kept from the WordPress pages (meta, Open Graph, Yoast JSON-LD).
import { sharpest } from './images';
import * as cheerio from 'cheerio';
import { seoFor } from '../data/seo';
import { CLINICS } from '../data/site';
import siteRedirects from '../data/redirects.json';
import wpRedirects from '../wp/redirects.json';

/** Both redirect lists: the WordPress ones and ours. */
export const redirects: Record<string, string> = { ...wpRedirects, ...siteRedirects };

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Absolute URLs kept from WordPress (Yoast breadcrumbs, og:url) skip the redirects too. The JSON-LD may
// escape slashes ("https:\/\/…"), so both forms are rewritten.
const redirectUrls = (tag: string) =>
  Object.entries(redirects).reduce((t, [from, to]) => {
    const host = 'cliniquesantevoyage.com';
    const esc = (s: string) => s.replaceAll('/', '\\/');
    return t.split(`${host}${from}"`).join(`${host}${to}"`).split(`${host}${esc(from)}"`).join(`${host}${esc(to)}"`);
  }, tag);

// « Clinique du voyageur » is a competitor's name: imported page titles, headings, breadcrumbs and menu
// labels say « Clinique santé-voyage » instead (client's request, 2026-11-29). URLs are left unchanged.
const BRAND = /Clinique du [Vv]oyageur/g;
const OUR_NAME = 'Clinique santé-voyage';

// The site's one name (client's decision, 2026-12-05). Every title ends with it, or starts with it on the
// homepage; the imported Yoast data called the site and the organization « Clinique Santé Voyage ».
export const SITE_NAME = 'Groupe Santé Voyage';
const branded = (title: string) =>
  title.includes(SITE_NAME) || title.startsWith('Redirecting to:') ? title : `${title} | ${SITE_NAME}`;

/** The imported Yoast graph: the site's name, and no site search (WordPress's search is gone). */
function fixYoast(tag: string): string {
  if (!tag.includes('yoast-schema-graph')) return tag;
  try {
    const data = JSON.parse(tag.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, ''));
    for (const node of data['@graph'] ?? []) {
      if (node['@type'] === 'WebSite' || node['@type'] === 'Organization') node.name = SITE_NAME;
      if (node['@type'] === 'WebSite') delete node.potentialAction;
    }
    return `<script type="application/ld+json" class="yoast-schema-graph">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
  } catch {
    return tag;
  }
}

// What every page's head needs when its own tags don't say it: the site icon, and a picture for links shared
// on social networks (the map photo from the homepage, cropped to 1200 × 630).
const ICONS = [
  '<link rel="icon" href="/images/brand/icon-100.png" sizes="100x100">',
  '<link rel="icon" href="/images/brand/icon.png">',
  '<link rel="apple-touch-icon" href="/images/brand/icon.png">',
];
const SHARE_IMAGE = [
  '<meta property="og:image" content="https://cliniquesantevoyage.com/images/share/default.jpg">',
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  '<meta property="og:image:type" content="image/jpeg">',
];

/**
 * For imported pages whose text was rewritten here (the vaccine pages): WordPress's « last modified » date
 * describes the old text, so it goes. The first publication date stays true and is kept.
 */
export function withoutWordPressModified(head: string[]): string[] {
  return head
    .filter((tag) => !tag.startsWith('<meta property="article:modified_time"'))
    .map((tag) => {
      if (!tag.includes('yoast-schema-graph')) return tag;
      try {
        const data = JSON.parse(tag.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, ''));
        for (const node of data['@graph'] ?? []) delete node.dateModified;
        return `<script type="application/ld+json" class="yoast-schema-graph">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
      } catch {
        return tag;
      }
    });
}

export function withSeo(route: string, title: string, imported: string[]): { title: string; head: string[] } {
  const result = withSeoTags(route, title, imported);
  const head = [...result.head];
  if (!head.some((tag) => /^<link rel="(shortcut )?icon"/.test(tag))) head.push(...ICONS);
  if (!head.some((tag) => tag.startsWith('<meta property="og:image"'))) head.push(...SHARE_IMAGE);
  if (!head.some((tag) => tag.startsWith('<meta name="twitter:card"'))) head.push('<meta name="twitter:card" content="summary_large_image">');
  return { title: branded(result.title), head };
}

function withSeoTags(route: string, title: string, imported: string[]): { title: string; head: string[] } {
  title = title.replace(BRAND, OUR_NAME);
  const head = imported.map(redirectUrls).map((tag) => fixYoast(tag.replace(BRAND, OUR_NAME)));
  const seo = seoFor(route);
  if (!seo) return { title, head };
  const description = seo.description;
  let hasDescription = false;

  const out = head.map((tag) => {
    if (description && /^<meta name="description"/.test(tag)) {
      hasDescription = true;
      return `<meta name="description" content="${attr(description)}">`;
    }
    if (description && /^<meta property="og:description"/.test(tag)) return `<meta property="og:description" content="${attr(description)}">`;
    if (/^<meta property="og:title"/.test(tag)) return `<meta property="og:title" content="${attr(seo.title)}">`;
    if (tag.includes('yoast-schema-graph')) {
      const json = tag.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '');
      try {
        const data = JSON.parse(json);
        for (const node of data['@graph'] ?? []) {
          if (node['@type'] !== 'WebPage' && !(Array.isArray(node['@type']) && node['@type'].includes('WebPage'))) continue;
          node.name = seo.title;
          if (description) node.description = description;
        }
        return `<script type="application/ld+json" class="yoast-schema-graph">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
      } catch {
        return tag;
      }
    }
    return tag;
  });

  // Pages imported without a description (e.g. the Hib pages) get one.
  if (description && !hasDescription) out.unshift(`<meta name="description" content="${attr(description)}">`);
  return { title: seo.title, head: out };
}

// The 2024 posts announcing the Outremont clinic give the address it opened at. The clinic has moved
// since: they show the current one, the same as on the clinic's page and at Priveo (client's request,
// 2026-12-05). The rest of those posts is left as written.
const OLD_OUTREMONT_ADDRESS = '6100, Avenue du Boisé suite 201';
const OUTREMONT_ADDRESS = CLINICS.find((c) => c.href.fr === '/cliniques/montreal/')!.address;

/**
 * Body changes for imported pages: the first visible heading becomes the page's only h1 (with the
 * recommended text, if any), and links to redirected pages point straight at their target.
 */
export function withSeoBody(html: string, route: string, redirects: Record<string, string>): string {
  // Internal links need a trailing slash (trailingSlash: 'always'); files (with a dot) are left alone.
  let out = html.replace(BRAND, OUR_NAME).replaceAll(OLD_OUTREMONT_ADDRESS, OUTREMONT_ADDRESS).replace(/(<img[^>]*\ssrc=")(\/wp-content\/uploads\/[^"]+)/g, (_, pre, src) => pre + sharpest(src)).replace(/href="(\/[^"?#.]*[^"?#./])([?#][^"]*)?"/g, (_, path, rest = '') => `href="${path}/${rest}"`);
  for (const [from, to] of Object.entries(redirects)) out = out.split(`href="${from}"`).join(`href="${to}"`);

  // There are four clinics; the client confirmed there is no Pointe-Claire (West Island) clinic any more.
  // Dated blog posts that mention it are left as written.
  if (out.includes('Pointe-Claire')) {
    const $$ = cheerio.load(out, null, false);
    $$('.elementor-icon-list-item, option')
      .filter((_, el) => /^Pointe-Claire\b/.test($$(el).text().trim()))
      .remove();
    out = $$.html();
  }

  // Every imported page gets one h1: its first visible heading (WordPress styled it as a heading but didn't
  // mark it up as h1). Pages with an SEO override use its recommended text; others keep their own.
  const seo = seoFor(route);
  const $ = cheerio.load(out, null, false);
  if ($('h1').length) return out;
  // The first heading shown on desktop (Elementor keeps hidden copies of some heroes).
  const hero = $('.elementor-heading-title')
    .filter((_, el) => !$(el).parents('.elementor-hidden-desktop').length)
    .first();
  if (!hero.length) return out;
  if (seo?.h1) hero.text(seo.h1);
  (hero.get(0) as unknown as { name: string }).name = 'h1';
  return $.html();
}

/** Blog author and category archives: thin lists of posts, kept out of search like the date archives. */
export const isThinArchive = (route: string) => /^\/(en\/)?(author|category)\//.test(route);

// Imported posts whose Yoast description belongs to another post (the Outremont opening post carried
// the measles post's description): they get an excerpt of their own text instead.
const WRONG_DESCRIPTION = new Set([
  '/decouvrez-notre-nouveau-point-de-service-a-outremont-a-partir-du-1er-mai/',
  '/en/discover-our-new-point-of-service-in-outremont-from-may-1st/',
]);

// The blog index has no text of its own to quote.
const BLOG_INDEX: Record<string, string> = {
  fr: 'Info Santé : les articles et conseils santé-voyage du Groupe Santé Voyage.',
  en: 'Info Santé: travel health articles and advice from Groupe Santé Voyage.',
};

const clip = (s: string, max = 155) => {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:.–-]+$/, '')}…`;
};

/**
 * Imported pages with no description (or a wrong one) get the start of their own text, word for word: the
 * post's content, or else the page's first real paragraph. Author and category archives get noindex.
 */
export function fillDescription(route: string, lang: 'fr' | 'en', head: string[], content: string): string[] {
  if (isThinArchive(route)) {
    return [...head.filter((t) => !/^<meta name="robots"/.test(t)), '<meta name="robots" content="noindex, follow">'];
  }
  // Pages already kept out of search (date archives) are left as they are.
  if (head.some((t) => /^<meta name="robots"[^>]*noindex/.test(t))) return head;
  const has = head.some((t) => /^<meta name="description" content="[^"]+"/.test(t));
  if (has && !WRONG_DESCRIPTION.has(route)) return head;
  let description: string | undefined;
  const blog = route.match(/^\/(en\/)?info-sante\/(?:page\/(\d+)\/)?$/);
  if (blog) description = BLOG_INDEX[lang] + (blog[2] ? (lang === 'fr' ? ` Page ${blog[2]}.` : ` Page ${blog[2]}.`) : '');
  else {
    const $ = cheerio.load(content, null, false);
    $('script, style, form, nav, header, footer, .elementor-location-header, .elementor-location-footer').remove();
    const post = $('[data-widget_type="theme-post-content.default"]');
    const scope = post.length ? post : $.root();
    const blocks = scope
      .find('p, li, h2, h3')
      .map((_, el) => $(el).clone().children('ul, ol').remove().end().text().replace(/\s+/g, ' ').trim())
      .get()
      .filter((t) => t.length > 0);
    // Blocks end with a full stop when they have no punctuation of their own (list items, headings).
    const sentences = blocks.map((t) => (/[.!?:…]$/.test(t) ? t : `${t}.`));
    const text = post.length ? sentences.join(' ') : blocks.find((t) => t.length >= 60) ?? '';
    if (text.length >= 40) description = clip(text.replace(BRAND, OUR_NAME));
  }
  if (!description) return head;
  const meta = `<meta name="description" content="${attr(description)}">`;
  const og = `<meta property="og:description" content="${attr(description)}">`;
  const out = head.filter((t) => !/^<meta (name="description"|property="og:description")/.test(t));
  return [meta, ...out, og];
}
