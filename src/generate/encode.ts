import type { CodeEncoding, ErrorCorrectionLevel, GeneratableFormat } from '../types';
import { encodeCode128 } from './barcode/code128';
import { encodeCode39 } from './barcode/code39';
import { encodeEan13, encodeEan8, encodeUpcA } from './barcode/ean';
import { encodeItf } from './barcode/itf';
import { CodeKitError, encodeQr } from './qr';

export interface EncodeOptions {
  /** QR only. Default 'M'. */
  errorCorrectionLevel?: ErrorCorrectionLevel;
  /** QR only. Force a version 1..40. */
  version?: number;
}

/** Turn a value into modules for the chosen format. Pure JS, no native code. */
export function encodeCode(
  value: string,
  format: GeneratableFormat = 'qr-code',
  options: EncodeOptions = {}
): CodeEncoding {
  switch (format) {
    case 'qr-code':
      return encodeQr(value, options);
    case 'code-128':
      return { kind: 'linear', format, modules: encodeCode128(value), text: value };
    case 'code-39':
      return { kind: 'linear', format, ...encodeCode39(value) };
    case 'ean-13':
      return { kind: 'linear', format, ...encodeEan13(value) };
    case 'ean-8':
      return { kind: 'linear', format, ...encodeEan8(value) };
    case 'upc-a':
      return { kind: 'linear', format, ...encodeUpcA(value) };
    case 'itf':
      return { kind: 'linear', format, ...encodeItf(value) };
    default:
      throw new CodeKitError('UNSUPPORTED_FORMAT', `Cannot generate format "${String(format)}"`);
  }
}

/** True when the value can be encoded in the format, without throwing. */
export function canEncode(value: string, format: GeneratableFormat): boolean {
  try {
    encodeCode(value, format);
    return true;
  } catch {
    return false;
  }
}
