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

export function sharpest(src: string): string {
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
