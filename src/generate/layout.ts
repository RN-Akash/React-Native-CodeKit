import type { CodeEncoding } from '../types';

export interface LayoutOptions {
  /** Width of the whole image in px (QR: also the height). Default 200 for QR, 300 for barcodes. */
  size?: number;
  /** Quiet zone in modules. Default 2 for QR, 10 for barcodes. */
  quietZone?: number;
  /** Barcodes only: bar height in px. Default size * 0.35. */
  barHeight?: number;
  /** Barcodes only: print the value under the bars. Default true. */
  showText?: boolean;
  /** Barcodes only: font size in px. Default barHeight * 0.18 (min 10). */
  fontSize?: number;
}

export interface CodeLayout {
  width: number;
  height: number;
  /** One SVG path covering every dark module, in px. */
  path: string;
  text?: { value: string; x: number; y: number; fontSize: number };
}

const r = (n: number) => Math.round(n * 1000) / 1000;

/** Compute pixel geometry for an encoding. Shared by the SVG string and the component. */
export function layoutCode(encoding: CodeEncoding, options: LayoutOptions = {}): CodeLayout {
  if (encoding.kind === 'matrix') {
    const size = options.size ?? 200;
    const quiet = options.quietZone ?? 2;
    const cells = encoding.size + quiet * 2;
    const m = size / cells;
    let path = '';
    for (let y = 0; y < encoding.size; y++) {
      let x = 0;
      while (x < encoding.size) {
        if (!encoding.modules[y * encoding.size + x]) {
          x++;
          continue;
        }
        const start = x;
        while (x < encoding.size && encoding.modules[y * encoding.size + x]) x++;
        // horizontal runs keep the path small and avoid hairline gaps
        path += `M${r((start + quiet) * m)} ${r((y + quiet) * m)}h${r((x - start) * m)}v${r(m)}h${r(-(x - start) * m)}z`;
      }
    }
    return { width: size, height: size, path };
  }

  const width = options.size ?? 300;
  const quiet = options.quietZone ?? 10;
  const total = encoding.modules.length + quiet * 2;
  const m = width / total;
  const barHeight = options.barHeight ?? Math.round(width * 0.35);
  const showText = options.showText ?? true;
  const fontSize = options.fontSize ?? Math.max(10, Math.round(barHeight * 0.18));
  const top = Math.round(m * quiet * 0.5);
  let path = '';
  let i = 0;
  const mods = encoding.modules;
  while (i < mods.length) {
    if (mods[i] !== '1') {
      i++;
      continue;
    }
    const start = i;
    while (i < mods.length && mods[i] === '1') i++;
    path += `M${r((start + quiet) * m)} ${top}h${r((i - start) * m)}v${barHeight}h${r(-(i - start) * m)}z`;
  }
  const textGap = showText ? Math.round(fontSize * 1.4) : 0;
  const height = top * 2 + barHeight + textGap;
  return {
    width,
    height,
    path,
    text: showText
      ? { value: encoding.text, x: width / 2, y: top + barHeight + fontSize * 1.15, fontSize }
      : undefined,
  };
}
