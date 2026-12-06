// Copies the site's redirects (src/wp/redirects.json, then src/data/redirects.json) into vercel.json, so
// Vercel answers them with a real 301. Without this, a static build only has Astro's meta-refresh pages.
//   node scripts/vercel-redirects.mjs
// Run it after changing either list. astro.config.mjs refuses to build when vercel.json is out of date.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (file) => JSON.parse(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));

/** The redirects as Astro has them: `{ '/old/': '/new/' }`. Vercel and Cloudflare Pages read `:name`, `*`,
    brackets, `?` and `+` in a source as patterns, so a path holding one is refused rather than copied. */
export const redirectMap = () => {
  const map = { ...read('src/wp/redirects.json'), ...read('src/data/redirects.json') };
  const unsafe = Object.keys(map).filter((from) => !/^\/[\w\-./%~]*$/.test(from));
  if (unsafe.length) throw new Error(`Redirect sources with pattern characters (write them by hand in vercel.json): ${unsafe.join(', ')}`);
  return map;
};

/** The same list in vercel.json's format. */
export const vercelRedirects = () => Object.entries(redirectMap()).map(([source, destination]) => ({ source, destination, statusCode: 301 }));

export const vercelIsCurrent = () => JSON.stringify(read('vercel.json').redirects ?? []) === JSON.stringify(vercelRedirects());

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL('../vercel.json', import.meta.url);
  const config = { ...read('vercel.json'), redirects: vercelRedirects() };
  // One redirect or header per line: objects with nothing nested go on one line, as do lists of one such object.
  const json = JSON.stringify(config, null, 2)
    .replace(/\{\n\s+([^{}[\]]+?)\n\s+\}/g, (_, inner) => `{ ${inner.replace(/\n\s+/g, ' ')} }`)
    .replace(/\[\n\s+(\{ [^\n]+ \})\n\s+\]/g, '[$1]');
  fs.writeFileSync(file, `${json}\n`);
  console.log(`vercel.json: ${config.redirects.length} redirects`);
}
