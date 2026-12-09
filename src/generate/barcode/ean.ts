import { CodeKitError } from '../qr';

const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
// Parity of the left six digits of EAN-13, chosen by the first digit.
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

/** GS1 mod 10 check digit for the given digits (without check digit). */
export function gs1CheckDigit(digits: string): number {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const d = digits.charCodeAt(digits.length - 1 - i) - 48;
    sum += i % 2 === 0 ? d * 3 : d;
  }
  return (10 - (sum % 10)) % 10;
}

function normalise(value: string, length: number, name: string): string {
  if (!/^\d+$/.test(value)) throw new CodeKitError('INVALID_VALUE', `${name} accepts digits only`);
  if (value.length === length - 1) return value + gs1CheckDigit(value);
  if (value.length === length) {
    const expected = gs1CheckDigit(value.slice(0, -1));
    if (Number(value[length - 1]) !== expected) {
      throw new CodeKitError('INVALID_VALUE', `${name} check digit should be ${expected}`);
    }
    return value;
  }
  throw new CodeKitError('INVALID_VALUE', `${name} needs ${length - 1} or ${length} digits`);
}

export function encodeEan13(value: string): { modules: string; text: string } {
  const v = normalise(value, 13, 'EAN-13');
  const parity = PARITY[Number(v[0])]!;
  let out = '101';
  for (let i = 1; i <= 6; i++) out += (parity[i - 1] === 'L' ? L : G)[Number(v[i])];
  out += '01010';
  for (let i = 7; i <= 12; i++) out += R[Number(v[i])];
  out += '101';
  return { modules: out, text: v };
}

export function encodeEan8(value: string): { modules: string; text: string } {
  const v = normalise(value, 8, 'EAN-8');
  let out = '101';
  for (let i = 0; i < 4; i++) out += L[Number(v[i])];
  out += '01010';
  for (let i = 4; i < 8; i++) out += R[Number(v[i])];
  out += '101';
  return { modules: out, text: v };
}

/** UPC-A is EAN-13 with a leading 0. */
export function encodeUpcA(value: string): { modules: string; text: string } {
  const v = normalise(value, 12, 'UPC-A');
  return { modules: encodeEan13('0' + v).modules, text: v };
}
