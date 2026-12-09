import { CodeKitError } from '../qr';

// n = narrow, w = wide; bar, space, bar, space ... (9 elements).
const TABLE: Record<string, string> = {
  '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn', '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw', '8': 'wnnwnnwnn', '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw', B: 'nnwnnwnnw', C: 'wnwnnwnnn', D: 'nnnnwwnnw', E: 'wnnnwwnnn',
  F: 'nnwnwwnnn', G: 'nnnnnwwnw', H: 'wnnnnwwnn', I: 'nnwnnwwnn', J: 'nnnnwwwnn',
  K: 'wnnnnnnww', L: 'nnwnnnnww', M: 'wnwnnnnwn', N: 'nnnnwnnww', O: 'wnnnwnnwn',
  P: 'nnwnwnnwn', Q: 'nnnnnnwww', R: 'wnnnnnwwn', S: 'nnwnnnwwn', T: 'nnnnwnwwn',
  U: 'wwnnnnnnw', V: 'nwwnnnnnw', W: 'wwwnnnnnn', X: 'nwnnwnnnw', Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn', '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', $: 'nwnwnwnnn',
  '/': 'nwnwnnnwn', '+': 'nwnnnwnwn', '%': 'nnnwnwnwn', '*': 'nwnnwnwnn',
};

const WIDE = 3;

function charModules(ch: string): string {
  const pattern = TABLE[ch]!;
  let out = '';
  for (let i = 0; i < 9; i++) {
    out += (i % 2 === 0 ? '1' : '0').repeat(pattern[i] === 'w' ? WIDE : 1);
  }
  return out;
}

/** Code 39 (uppercase A-Z, digits, space and - . $ / + %). Lowercase is upper-cased. */
export function encodeCode39(value: string): { modules: string; text: string } {
  const v = value.toUpperCase();
  if (v.length === 0) throw new CodeKitError('EMPTY_VALUE', 'Cannot encode an empty value');
  for (const ch of v) {
    if (ch === '*' || TABLE[ch] === undefined) {
      throw new CodeKitError('INVALID_VALUE', `Code 39 cannot encode "${ch}"`);
    }
  }
  const chars = `*${v}*`.split('');
  return { modules: chars.map(charModules).join('0'), text: v };
}
