import type { GeneratableFormat } from '../types';
import { encodeCode, type EncodeOptions } from './encode';
import { layoutCode, type LayoutOptions } from './layout';

export interface CodeStyle {
  /** Module / bar colour. Default '#000000'. */
  color?: string;
  /** Background colour, or 'transparent'. Default '#FFFFFF'. */
  backgroundColor?: string;
  /** Text colour for barcodes. Defaults to color. */
  textColor?: string;
  fontFamily?: string;
}

export interface GenerateOptions extends EncodeOptions, LayoutOptions, CodeStyle {
  format?: GeneratableFormat;
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Generate a code as an SVG document string. Pure JS: works anywhere,
 * with no native module, so it is the cheapest way to get image data.
 */
export function generateSvg(value: string, options: GenerateOptions = {}): string {
  const encoding = encodeCode(value, options.format ?? 'qr-code', options);
  const l = layoutCode(encoding, options);
  const color = options.color ?? '#000000';
  const bg = options.backgroundColor ?? '#FFFFFF';
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${l.width}" height="${l.height}" viewBox="0 0 ${l.width} ${l.height}" shape-rendering="crispEdges">`,
  ];
  if (bg !== 'transparent') parts.push(`<rect width="100%" height="100%" fill="${esc(bg)}"/>`);
  parts.push(`<path d="${l.path}" fill="${esc(color)}"/>`);
  if (l.text) {
    parts.push(
      `<text x="${l.text.x}" y="${l.text.y}" font-size="${l.text.fontSize}" font-family="${esc(options.fontFamily ?? 'monospace')}" text-anchor="middle" fill="${esc(options.textColor ?? color)}">${esc(l.text.value)}</text>`
    );
  }
  parts.push('</svg>');
  return parts.join('');
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** UTF-8 safe base64, without relying on btoa or Buffer. */
export function toBase64(input: string): string {
  const bytes: number[] = [];
  for (const ch of input) {
    let c = ch.codePointAt(0)!;
    if (c < 0x80) bytes.push(c);
    else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else {
      bytes.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
  }
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!;
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    out += B64[a >> 2]! + B64[((a & 3) << 4) | ((b ?? 0) >> 4)]!;
    out += b === undefined ? '=' : B64[((b & 15) << 2) | ((c ?? 0) >> 6)]!;
    out += c === undefined ? '=' : B64[c & 63]!;
  }
  return out;
}

/** Generate a code as a `data:image/svg+xml;base64,...` URI. */
export function generateSvgDataUri(value: string, options: GenerateOptions = {}): string {
  return `data:image/svg+xml;base64,${toBase64(generateSvg(value, options))}`;
}
