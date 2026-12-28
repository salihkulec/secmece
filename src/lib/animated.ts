// Hareketli resim (GIF, WebP, APNG) algılama. Hem tarayıcıda hem sunucuda kullanılır.

/** Hareketli resimler küçültülmeden saklandığı için sınırı ayrı ve daha yüksek. */
export const MAX_ANIMATED_BYTES = 10 * 1024 * 1024;

const at = (b: Uint8Array, i: number, s: string) => {
  for (let k = 0; k < s.length; k++) if (b[i + k] !== s.charCodeAt(k)) return false;
  return true;
};

/** GIF bloklarını gezer; ikinci kareyi görünce true döner. */
function gifHasFrames(b: Uint8Array): boolean {
  const table = (flags: number) => (flags & 0x80 ? 3 * 2 ** ((flags & 7) + 1) : 0);
  let i = 13 + table(b[10]);
  let frames = 0;
  const skipBlocks = () => {
    while (i < b.length && b[i] !== 0) i += b[i] + 1;
    i++;
  };
  while (i < b.length) {
    if (b[i] === 0x21) {
      i += 2;
      skipBlocks();
    } else if (b[i] === 0x2c) {
      if (++frames > 1) return true;
      i += 10 + table(b[i + 9]) + 1;
      skipBlocks();
    } else return false;
  }
  return false;
}

/** Dosya hareketliyse MIME türünü, değilse null döner. */
export function animatedMime(b: Uint8Array): "image/gif" | "image/webp" | "image/png" | null {
  if (at(b, 0, "GIF8")) return gifHasFrames(b) ? "image/gif" : null;
  if (at(b, 0, "RIFF") && at(b, 8, "WEBP")) return at(b, 12, "VP8X") && (b[20] & 0x02) !== 0 ? "image/webp" : null;
  if (at(b, 1, "PNG")) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    for (let i = 8; i + 8 <= b.length && !at(b, i + 4, "IDAT"); i += 12 + v.getUint32(i)) {
      if (at(b, i + 4, "acTL")) return "image/png";
    }
  }
  return null;
}
