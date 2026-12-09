import { CodeKitError } from '../qr';

// Bar patterns for symbol values 0..105, 11 modules each. 106 (stop) is 13 modules.
export const PATTERNS = [
  '11011001100', '11001101100', '11001100110', '10010011000', '10010001100',
  '10001001100', '10011001000', '10011000100', '10001100100', '11001001000',
  '11001000100', '11000100100', '10110011100', '10011011100', '10011001110',
  '10111001100', '10011101100', '10011100110', '11001110010', '11001011100',
  '11001001110', '11011100100', '11001110100', '11101101110', '11101001100',
  '11100101100', '11100100110', '11101100100', '11100110100', '11100110010',
  '11011011000', '11011000110', '11000110110', '10100011000', '10001011000',
  '10001000110', '10110001000', '10001101000', '10001100010', '11010001000',
  '11000101000', '11000100010', '10110111000', '10110001110', '10001101110',
  '10111011000', '10111000110', '10001110110', '11101110110', '11010001110',
  '11000101110', '11011101000', '11011100010', '11011101110', '11101011000',
  '11101000110', '11100010110', '11101101000', '11101100010', '11100011010',
  '11101111010', '11001000010', '11110001010', '10100110000', '10100001100',
  '10010110000', '10010000110', '10000101100', '10000100110', '10110010000',
  '10110000100', '10011010000', '10011000010', '10000110100', '10000110010',
  '11000010010', '11001010000', '11110111010', '11000010100', '10001111010',
  '10100111100', '10010111100', '10010011110', '10111100100', '10011110100',
  '10011110010', '11110100100', '11110010100', '11110010010', '11011011110',
  '11011110110', '11110110110', '10101111000', '10100011110', '10001011110',
  '10111101000', '10111100010', '11110101000', '11110100010', '10111011110',
  '10111101110', '11101011110', '11110101110', '11010000100', '11010010000',
  '11010011100', '1100011101011',
];

const START_A = 103;
const START_B = 104;
const START_C = 105;
const CODE_A = 101; // in set B or C
const CODE_B = 100; // in set A or C
const CODE_C = 99; // in set A or B
const STOP = 106;

type CodeSet = 'A' | 'B' | 'C';

const isDigitRun = (s: string, i: number, n: number) => {
  if (i + n > s.length) return false;
  for (let k = i; k < i + n; k++) {
    const c = s.charCodeAt(k);
    if (c < 48 || c > 57) return false;
  }
  return true;
};

const valueInSet = (ch: number, set: 'A' | 'B'): number | null => {
  if (set === 'B') return ch >= 32 && ch <= 127 ? ch - 32 : null;
  if (ch >= 32 && ch <= 95) return ch - 32;
  if (ch >= 0 && ch <= 31) return ch + 64;
  return null;
};

/**
 * Encode text as Code 128, switching between sets A, B and C to keep the
 * symbol short (digit runs use set C, two digits per symbol).
 * Supports ASCII 0..127.
 */
export function encodeCode128(text: string): string {
  if (text.length === 0) throw new CodeKitError('EMPTY_VALUE', 'Cannot encode an empty value');
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) > 127) {
      throw new CodeKitError('INVALID_VALUE', 'Code 128 supports ASCII characters only');
    }
  }

  const values: number[] = [];
  let set: CodeSet;
  // Start in C when the data begins with 4+ digits (or is exactly 2 digits).
  const leadDigits = (() => {
    let n = 0;
    while (isDigitRun(text, n, 1)) n++;
    return n;
  })();
  if (leadDigits >= 4 || (leadDigits === 2 && text.length === 2)) {
    set = 'C';
    values.push(START_C);
  } else {
    const first = text.charCodeAt(0);
    set = first < 32 ? 'A' : 'B';
    values.push(set === 'A' ? START_A : START_B);
  }

  let i = 0;
  while (i < text.length) {
    if (set === 'C') {
      if (isDigitRun(text, i, 2)) {
        values.push(Number(text.substr(i, 2)));
        i += 2;
        continue;
      }
      const ch = text.charCodeAt(i);
      set = ch < 32 ? 'A' : 'B';
      values.push(set === 'A' ? CODE_A : CODE_B);
      continue;
    }
    // In A or B: switch to C for runs of 4+ digits (6+ in the middle keeps it optimal enough).
    let run = 0;
    while (isDigitRun(text, i + run, 1)) run++;
    if (run >= 4 && (run >= 6 || i + run === text.length)) {
      if (run % 2 === 1) {
        // encode one digit in the current set first so the rest pairs up
        values.push(valueInSet(text.charCodeAt(i), set)!);
        i++;
      }
      values.push(CODE_C);
      set = 'C';
      continue;
    }
    const ch = text.charCodeAt(i);
    let v = valueInSet(ch, set);
    if (v === null) {
      set = set === 'A' ? 'B' : 'A';
      values.push(set === 'A' ? CODE_A : CODE_B);
      v = valueInSet(ch, set)!;
    }
    values.push(v);
    i++;
  }

  let checksum = values[0]!;
  for (let k = 1; k < values.length; k++) checksum += values[k]! * k;
  values.push(checksum % 103, STOP);
  return values.map((v) => PATTERNS[v]).join('');
}
