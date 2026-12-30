import type { FaviconBundleAsset } from './types';

/**
 * Encodes an HTMLCanvasElement into a genuine uncompressed 32-bit BGRA BMP Blob.
 * Browsers do not consistently implement canvas.toBlob('image/bmp'), so we write
 * the standard BITMAPFILEHEADER (14 bytes) + BITMAPINFOHEADER (40 bytes) directly.
 */
export function encodeCanvasToBmpBlob(canvas: HTMLCanvasElement): Blob {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for BMP export.');
  }

  const width = canvas.width;
  const height = canvas.height;
  const imageData = ctx.getImageData(0, 0, width, height);
  const src = imageData.data;

  // 24-bit BGR with 4-byte row padding for universal BMP viewer compatibility
  const rowBytes = width * 3;
  const paddedRowBytes = (rowBytes + 3) & ~3;
  const pixelArraySize = paddedRowBytes * height;
  const headerSize = 14 + 40;
  const fileSize = headerSize + pixelArraySize;

  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // BITMAPFILEHEADER
  view.setUint8(0, 0x42); // 'B'
  view.setUint8(1, 0x4d); // 'M'
  view.setUint32(2, fileSize, true);
  view.setUint32(6, 0, true); // reserved
  view.setUint32(10, headerSize, true); // pixel data offset

  // BITMAPINFOHEADER
  view.setUint32(14, 40, true); // header size
  view.setInt32(18, width, true);
  view.setInt32(22, height, true); // positive = bottom-up rows
  view.setUint16(26, 1, true); // color planes
  view.setUint16(28, 24, true); // bits per pixel
  view.setUint32(30, 0, true); // BI_RGB (no compression)
  view.setUint32(34, pixelArraySize, true);
  view.setInt32(38, 2835, true); // ~72 DPI horizontal
  view.setInt32(42, 2835, true); // ~72 DPI vertical
  view.setUint32(46, 0, true); // colors in palette
  view.setUint32(50, 0, true); // important colors

  // Pixel data (bottom-to-top, BGR order)
  for (let y = 0; y < height; y += 1) {
    const srcY = height - 1 - y;
    const rowOffset = headerSize + y * paddedRowBytes;
    for (let x = 0; x < width; x += 1) {
      const si = (srcY * width + x) * 4;
      const alpha = src[si + 3] / 255;
      // Blend transparent pixels onto white
      const r = Math.round(src[si] * alpha + 255 * (1 - alpha));
      const g = Math.round(src[si + 1] * alpha + 255 * (1 - alpha));
      const b = Math.round(src[si + 2] * alpha + 255 * (1 - alpha));
      const di = rowOffset + x * 3;
      bytes[di] = b;
      bytes[di + 1] = g;
      bytes[di + 2] = r;
    }
  }

  return new Blob([buffer], { type: 'image/bmp' });
}

/**
 * Packs one or more PNG-encoded square images into a valid binary .ico file.
 */
export function encodePngEntriesToIcoBlob(
  entries: { size: number; pngBytes: Uint8Array }[],
): Blob {
  const count = entries.length;
  const headerSize = 6 + count * 16;
  const totalBytes =
    headerSize + entries.reduce((sum, entry) => sum + entry.pngBytes.byteLength, 0);

  const buffer = new ArrayBuffer(totalBytes);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // ICONDIR header
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type = 1 (ICO)
  view.setUint16(4, count, true);

  let dataOffset = headerSize;

  entries.forEach((entry, index) => {
    const entryOffset = 6 + index * 16;
    const dimByte = entry.size >= 256 ? 0 : entry.size;
    view.setUint8(entryOffset, dimByte); // width
    view.setUint8(entryOffset + 1, dimByte); // height
    view.setUint8(entryOffset + 2, 0); // palette colors
    view.setUint8(entryOffset + 3, 0); // reserved
    view.setUint16(entryOffset + 4, 1, true); // color planes
    view.setUint16(entryOffset + 6, 32, true); // bits per pixel
    view.setUint32(entryOffset + 8, entry.pngBytes.byteLength, true); // image size
    view.setUint32(entryOffset + 12, dataOffset, true); // image offset

    bytes.set(entry.pngBytes, dataOffset);
    dataOffset += entry.pngBytes.byteLength;
  });

  return new Blob([buffer], { type: 'image/x-icon' });
}

/**
 * Renders square PNG favicon assets (16, 32, 48, 180) and a multi-size favicon.ico
 * containing 16x16, 32x32, and 48x48 icons.
 */
export async function generateFaviconBundle(
  img: HTMLImageElement,
  sizes: number[] = [16, 32, 48, 180],
): Promise<FaviconBundleAsset[]> {
  const assets: FaviconBundleAsset[] = [];
  const icoEntries: { size: number; pngBytes: Uint8Array }[] = [];

  for (const size of sizes) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize canvas for favicon generation.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Center-crop square cover fit so non-square logos never stretch
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const side = Math.min(srcW, srcH);
    const sx = (srcW - side) / 2;
    const sy = (srcH - side) / 2;

    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error(`Failed to encode ${size}x${size} PNG favicon.`));
        },
        'image/png',
      );
    });

    const fileName =
      size === 180 ? 'apple-touch-icon-180x180.png' : `favicon-${size}x${size}.png`;

    assets.push({
      fileName,
      blob: pngBlob,
      sizeLabel: `${size}×${size} PNG`,
      dimension: size,
    });

    if (size <= 48) {
      icoEntries.push({
        size,
        pngBytes: new Uint8Array(await pngBlob.arrayBuffer()),
      });
    }
  }

  if (icoEntries.length > 0) {
    const icoBlob = encodePngEntriesToIcoBlob(icoEntries);
    assets.unshift({
      fileName: 'favicon.ico',
      blob: icoBlob,
      sizeLabel: icoEntries.map((e) => `${e.size}×${e.size}`).join(', ') + ' ICO',
    });
  }

  return assets;
}
