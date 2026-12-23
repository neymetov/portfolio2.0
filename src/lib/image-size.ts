/** Width and height of a PNG, JPEG, WebP or GIF, read from the first bytes of the file. */
export const parseImageSize = (b: Uint8Array): { width: number; height: number } | null => {
  const u16 = (i: number) => (b[i] << 8) | b[i + 1];
  const le16 = (i: number) => b[i] | (b[i + 1] << 8);
  const le24 = (i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
  const ascii = (i: number, n: number) => String.fromCharCode(...b.slice(i, i + n));
  if (b.length < 30) return null;
  // PNG
  if (b[0] === 0x89 && ascii(1, 3) === 'PNG') return { width: ((b[16] << 24) | (b[17] << 16) | (b[18] << 8) | b[19]) >>> 0, height: ((b[20] << 24) | (b[21] << 16) | (b[22] << 8) | b[23]) >>> 0 };
  // GIF
  if (ascii(0, 3) === 'GIF') return { width: le16(6), height: le16(8) };
  // WebP
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') {
    const kind = ascii(12, 4);
    if (kind === 'VP8X') return { width: le24(24) + 1, height: le24(27) + 1 };
    if (kind === 'VP8L') {
      const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (kind === 'VP8 ') return { width: le16(26) & 0x3fff, height: le16(28) & 0x3fff };
    return null;
  }
  // JPEG: walk the segments until a start-of-frame marker
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const marker = b[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: u16(i + 5), width: u16(i + 7) };
      i += 2 + u16(i + 2);
    }
  }
  return null;
};

/** Size of a picture in public/ (build time only). `null` when it cannot be read: the page then relies on CSS. */
export const imageSizeOf = async (publicPath: string | null | undefined) => {
  if (!publicPath || !publicPath.startsWith('/')) return null;
  try {
    const [{ open }, { join }] = await Promise.all([import('node:fs/promises'), import('node:path')]);
    const file = await open(join(process.cwd(), 'public', decodeURI(publicPath)), 'r');
    try {
      const buffer = new Uint8Array(65536);
      const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
      return parseImageSize(buffer.subarray(0, bytesRead));
    } finally {
      await file.close();
    }
  } catch {
    return null;
  }
};
