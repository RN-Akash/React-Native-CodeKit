import JsBarcodeEncoders from 'jsbarcode/bin/barcodes';
import { encodeCode, canEncode } from '../generate/encode';
import { generateSvg, generateSvgDataUri, toBase64 } from '../generate/svg';
import { gs1CheckDigit } from '../generate/barcode/ean';

const js = (JsBarcodeEncoders as any).default ?? JsBarcodeEncoders;
const ref = (name: string, value: string) => new js[name](value, { flat: true }).encode().data as string;
const lin = (v: string, f: Parameters<typeof encodeCode>[1]) => {
  const e = encodeCode(v, f);
  if (e.kind !== 'linear') throw new Error('expected linear');
  return e;
};

describe('EAN / UPC', () => {
  it('matches the reference for EAN-13, EAN-8 and UPC-A', () => {
    for (const v of ['5901234123457', '4006381333931', '0012345678905']) expect(lin(v, 'ean-13').modules).toBe(ref('EAN13', v));
    for (const v of ['96385074', '40170725']) expect(lin(v, 'ean-8').modules).toBe(ref('EAN8', v));
    for (const v of ['036000291452', '012345678905']) expect(lin(v, 'upc-a').modules).toBe(ref('UPC', v));
  });
  it('adds a missing check digit and rejects a wrong one', () => {
    expect(lin('590123412345', 'ean-13').text).toBe('5901234123457');
    expect(gs1CheckDigit('03600029145')).toBe(2);
    expect(() => encodeCode('5901234123458', 'ean-13')).toThrow(/check digit/);
    expect(canEncode('abc', 'ean-8')).toBe(false);
  });
});

describe('Code 39 and ITF', () => {
  it('matches the reference', () => {
    for (const v of ['A1', 'HELLO-123', 'CODE 39 $/+%.', '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'])
      expect(lin(v, 'code-39').modules).toBe(ref('CODE39', v).replace(/0$/, '')); // reference adds a trailing gap
    for (const v of ['1234', '00123456789012', '9876543210']) expect(lin(v, 'itf').modules).toBe(ref('ITF', v));
  });
  it('pads odd ITF input and upper-cases Code 39', () => {
    expect(lin('123', 'itf').text).toBe('0123');
    expect(lin('abc', 'code-39').text).toBe('ABC');
    expect(canEncode('a@b', 'code-39')).toBe(false);
  });
});

import { PATTERNS } from '../generate/barcode/code128';
import { BARS } from 'jsbarcode/bin/barcodes/CODE128/constants';

function decode128(modules: string): number[] {
  const table = new Map(PATTERNS.map((p, i) => [p, i] as const));
  const vals: number[] = [];
  for (let i = 0; i < modules.length; i += 11) {
    const len = modules.length - i === 13 ? 13 : 11;
    const v = table.get(modules.slice(i, i + len));
    if (v === undefined) throw new Error(`bad symbol at ${i}`);
    vals.push(v);
    if (len === 13) break;
  }
  return vals;
}

function decodeText(vals: number[]): string {
  let set = vals[0] === 103 ? 'A' : vals[0] === 104 ? 'B' : 'C';
  let out = '';
  for (const v of vals.slice(1, -2)) {
    if (set === 'C') {
      if (v === 100) set = 'B';
      else if (v === 101) set = 'A';
      else out += String(v).padStart(2, '0');
    } else if (v === 99) set = 'C';
    else if (set === 'B' && v === 101) set = 'A';
    else if (set === 'A' && v === 100) set = 'B';
    else if (set === 'B') out += String.fromCharCode(v + 32);
    else out += String.fromCharCode(v < 64 ? v + 32 : v - 64);
  }
  return out;
}

describe('Code 128', () => {
  it('uses the standard symbol table', () => {
    expect(PATTERNS).toEqual((BARS as number[]).map(String));
  });

  it.each(['Hello, World!', 'Ab12345', '1234567890', '12', 'ABC123456789xyz', 'line\tbreak', 'x1234y', '123456a', 'ab1234'])(
    'round-trips %j with a valid checksum',
    (text) => {
      const vals = decode128(lin(text, 'code-128').modules);
      let sum = vals[0]!;
      for (let k = 1; k < vals.length - 2; k++) sum += vals[k]! * k;
      expect(vals[vals.length - 2]).toBe(sum % 103);
      expect(vals[vals.length - 1]).toBe(106);
      expect(decodeText(vals)).toBe(text);
    }
  );

  it('matches the reference encoder for plain text', () => {
    expect(lin('Hello', 'code-128').modules).toBe(ref('CODE128B', 'Hello'));
    expect(lin('123456', 'code-128').modules).toBe(ref('CODE128C', '123456'));
  });

  it('uses set C for long digit runs (shorter than set B)', () => {
    expect(lin('1234567890', 'code-128').modules.length).toBe(11 * 7 + 13);
  });

  it('rejects non-ASCII', () => {
    expect(canEncode('héllo', 'code-128')).toBe(false);
  });
});

describe('QR and SVG output', () => {
  it('builds a QR matrix of the right size', () => {
    const e = encodeCode('https://example.com', 'qr-code');
    expect(e.kind).toBe('matrix');
    if (e.kind === 'matrix') {
      expect(e.size).toBe(25); // version 2 at level M
      expect(e.modules.length).toBe(625);
      expect(e.modules[0]).toBe(1); // finder pattern corner
    }
    const h = encodeCode('x'.repeat(300), 'qr-code', { errorCorrectionLevel: 'H' });
    expect(h.kind === 'matrix' && h.size > 50).toBe(true);
  });
  it('renders SVG strings and data URIs', () => {
    const svg = generateSvg('hello', { size: 120, color: '#123456' });
    expect(svg).toMatch(/^<svg[^>]+width="120"/);
    expect(svg).toContain('fill="#123456"');
    const bar = generateSvg('<A&B>', { format: 'code-128' });
    expect(bar).toContain('&lt;A&amp;B&gt;');
    expect(generateSvgDataUri('hi')).toMatch(/^data:image\/svg\+xml;base64,/);
  });
  it('base64 encodes UTF-8 like Buffer does', () => {
    for (const s of ['', 'a', 'ab', 'abc', 'héllo wörld ✓ 🎉']) expect(toBase64(s)).toBe(Buffer.from(s).toString('base64'));
  });
});
