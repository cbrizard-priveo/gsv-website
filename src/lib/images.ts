// The sharpest local copy of a WordPress image. WordPress kept resized copies (« photo-768x512.jpg »)
// next to the upload (« photo.jpg ») and, for big uploads, a « photo-scaled.jpg »; the old pages often
// pointed at a small copy. Given any of them, this returns the widest file that exists in public/.
// Build time only (reads the file system).
import fs from 'node:fs';
import path from 'node:path';

const PUBLIC = path.resolve('public');
const cache = new Map<string, string>();

/** Width of a JPEG, PNG or WebP file, read from its header; 0 if unknown. */
function widthOf(file: string): number {
  const b = fs.readFileSync(file);
  if (b[0] === 0x89 && b[1] === 0x50) return b.readUInt32BE(16); // PNG
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8X') return 1 + b.readUIntLE(24, 3);
    if (kind === 'VP8 ') return b.readUInt16LE(26) & 0x3fff;
    if (kind === 'VP8L') return 1 + (((b[22] & 0x3f) << 8) | b[21]);
    return 0;
  }
  // JPEG: walk the markers to the frame header (SOF0-SOF15, except DHT/JPG/DAC).
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) return 0;
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return b.readUInt16BE(i + 7);
    i += 2 + b.readUInt16BE(i + 2);
  }
  return 0;
}

// Old images too small to look sharp at their size, replaced by free Unsplash photos (Unsplash licence:
// free for commercial use, no attribution required), downloaded 2026-11-30 at 1600 px wide.
// Key: the old file (any WordPress size of it); value: the new photo and its Unsplash id.
const REPLACED: Record<string, { src: string; unsplash: string }> = {
  '/wp-content/uploads/2019/12/ha.jpg': { src: '/images/photos/hepatite-a.jpg', unsplash: 'CXyQ5_64LaM' },
  '/wp-content/uploads/2019/12/pneumo-e1600736834104.jpg': { src: '/images/photos/pneumocoque.jpg', unsplash: 'uFjORuZQczQ' },
  '/wp-content/uploads/2019/12/enfant-qui-prend-sa-temperature-e1600736753825.png': { src: '/images/photos/varicelle.jpg', unsplash: 'Kru-gp6dgS0' },
  '/wp-content/uploads/2019/12/EJ.jpg': { src: '/images/photos/encephalite-japonaise.jpg', unsplash: 'VsNWi5gNIbE' },
  '/wp-content/uploads/2019/12/diphterie.jpg': { src: '/images/photos/diphterie.jpg', unsplash: 'I42Vb-7r1cU' },
  '/wp-content/uploads/2019/12/cholera.jpg': { src: '/images/photos/cholera.jpg', unsplash: '5rlcg8JvMWc' },
  '/wp-content/uploads/2019/12/VPH2.png': { src: '/images/photos/vph.jpg', unsplash: 'K0DMl4NmOPo' },
  '/wp-content/uploads/2021/12/groupe-sante-voyage-vaccins-obligatoire-vaccination.jpg': { src: '/images/photos/vaccination.jpg', unsplash: '5gUNHmQ0xE8' },
  '/wp-content/uploads/elementor/thumbs/pexels-karolina-grabowska-7195306-scaled-qawxr71gezhq8230tpb29symkujsxx3mupc4tvgxnc.jpg': { src: '/images/photos/telemedecine.jpg', unsplash: 'c1ZGaJTOnJs' },
  // « Tout-en-un » photo: Unsplash uN8TV9Pw2ik, downloaded 2026-12-01 (chosen by the client).
  '/wp-content/uploads/2021/11/groupe-sante-voyage-tout-en-un.jpg': { src: '/images/photos/vaccination-voyage.jpg', unsplash: 'uN8TV9Pw2ik' },
};
/** The old file a WordPress size belongs to (« photo-300x200.jpg » → « photo.jpg »). */
const original = (src: string) => src.replace(/-\d+x\d+(\.\w+)$/, '$1');

export function sharpest(src: string): string {
  const replaced = REPLACED[src] ?? REPLACED[original(src)];
  if (replaced) return replaced.src;
  if (!src.startsWith('/wp-content/uploads/')) return src;
  const hit = cache.get(src);
  if (hit) return hit;
  const dir = path.posix.dirname(src);
  const ext = path.posix.extname(src);
  const stem = path.posix.basename(src, ext).replace(/-\d+x\d+$/, '').replace(/-scaled$/, '');
  const same = new RegExp(`^${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(-scaled|-\\d+x\\d+)?${ext.replace('.', '\\.')}$`);
  let best = src;
  let bestWidth = -1;
  try {
    for (const f of fs.readdirSync(path.join(PUBLIC, dir))) {
      if (!same.test(f)) continue;
      const w = widthOf(path.join(PUBLIC, dir, f));
      if (w > bestWidth) [best, bestWidth] = [`${dir}/${f}`, w];
    }
  } catch {
    // Folder missing: keep the original path.
  }
  cache.set(src, best);
  return best;
}
