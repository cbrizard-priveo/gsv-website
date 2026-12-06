// SEO tags for pages built from our own data (the imported pages keep their Yoast tags).
const SITE = 'https://cliniquesantevoyage.com';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

interface Seo {
  description: string;
  path: string;
  alternates: { fr: string; en: string };
  lang: 'fr' | 'en';
  title: string;
  /** Absolute URL of the sharing image (og:image). */
  image?: string;
  jsonLd?: object;
}

export function seoHead({ description, path, alternates, lang, title, image, jsonLd }: Seo): string[] {
  return [
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${SITE}${path}">`,
    `<link rel="alternate" hreflang="fr-CA" href="${SITE}${alternates.fr}">`,
    `<link rel="alternate" hreflang="en-CA" href="${SITE}${alternates.en}">`,
    `<link rel="alternate" hreflang="x-default" href="${SITE}${alternates.fr}">`,
    `<meta property="og:locale" content="${lang === 'fr' ? 'fr_CA' : 'en_CA'}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${SITE}${path}">`,
    `<meta property="og:site_name" content="Groupe Santé Voyage">`,
    ...(image ? [`<meta property="og:image" content="${esc(image)}">`] : []),
    ...(jsonLd ? [`<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`] : []),
  ];
}

export const absolute = (path: string) => `${SITE}${path}`;

/** The organization's node in every page's graph (see pageJsonLd). */
export const ORGANIZATION_ID = `${SITE}/#organization`;

/**
 * JSON-LD for a page built from our own data: the page (WebPage, AboutPage, ContactPage…), its breadcrumb
 * from the homepage, and the organization (Groupe Santé Voyage, with its main phone and email).
 */
export function pageJsonLd({ type = 'WebPage', title, description, path, lang, props = {}, extra = [] }: {
  type?: string;
  title: string;
  description: string;
  path: string;
  lang: 'fr' | 'en';
  /** More properties of the page itself (about, dateModified, citation…). */
  props?: object;
  /** More nodes for the graph (FAQPage, MedicalClinic…); their own @context, if any, is dropped. */
  extra?: object[];
}): object {
  const home = lang === 'fr' ? '/' : '/en/';
  const org = {
    '@type': 'MedicalOrganization',
    '@id': ORGANIZATION_ID,
    name: 'Groupe Santé Voyage',
    alternateName: 'Clinique Santé Voyage',
    url: `${SITE}/`,
    logo: `${SITE}/wp-content/uploads/2023/08/Logo_GSV_FR.png`,
    telephone: '+1-855-582-2246',
    email: 'info@cliniquesantevoyage.com',
    foundingDate: '1997',
    sameAs: ['https://www.facebook.com/groupesantevoyage', 'https://www.instagram.com/grsantevoyage/', 'https://www.linkedin.com/company/10534724/'],
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': type,
        '@id': `${SITE}${path}`,
        url: `${SITE}${path}`,
        name: title,
        description,
        inLanguage: lang === 'fr' ? 'fr-CA' : 'en-CA',
        publisher: { '@id': org['@id'] },
        breadcrumb: { '@id': `${SITE}${path}#breadcrumb` },
        ...props,
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${SITE}${path}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: lang === 'fr' ? 'Accueil' : 'Home', item: `${SITE}${home}` },
          { '@type': 'ListItem', position: 2, name: title.replace(/\s*\|.*$/, '') },
        ],
      },
      org,
      ...extra.map((node) => {
        const { '@context': _context, ...rest } = node as Record<string, unknown>;
        return rest;
      }),
    ],
  };
}
