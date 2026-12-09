import { CodeKitError } from '../qr';

const DIGITS = ['nnwwn', 'wnnnw', 'nwnnw', 'wwnnn', 'nnwnw', 'wnwnn', 'nwwnn', 'nnnww', 'wnnwn', 'nwnwn'];
const WIDE = 3;
const w = (c: string | undefined) => (c === 'w' ? WIDE : 1);

/** Interleaved 2 of 5. Needs an even number of digits; odd input gets a leading 0. */
export function encodeItf(value: string): { modules: string; text: string } {
  if (!/^\d+$/.test(value)) throw new CodeKitError('INVALID_VALUE', 'ITF accepts digits only');
  const v = value.length % 2 === 1 ? '0' + value : value;
  let out = '1010';
  for (let i = 0; i < v.length; i += 2) {
    const bars = DIGITS[Number(v[i])]!;
    const spaces = DIGITS[Number(v[i + 1])]!;
    for (let k = 0; k < 5; k++) out += '1'.repeat(w(bars[k])) + '0'.repeat(w(spaces[k]));
  }
  out += '1'.repeat(WIDE) + '01';
  return { modules: out, text: v };
}
