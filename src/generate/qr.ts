import QRCode from 'qrcode';
import type { ErrorCorrectionLevel, MatrixEncoding } from '../types';

export interface QrOptions {
  errorCorrectionLevel?: ErrorCorrectionLevel;
  /** Force a QR version 1..40. Picked automatically when omitted. */
  version?: number;
}

export function encodeQr(value: string, options: QrOptions = {}): MatrixEncoding {
  if (value.length === 0) throw new CodeKitError('EMPTY_VALUE', 'Cannot encode an empty value');
  try {
    const qr = QRCode.create(value, {
      errorCorrectionLevel: options.errorCorrectionLevel ?? 'M',
      version: options.version,
    });
    return {
      kind: 'matrix',
      format: 'qr-code',
      size: qr.modules.size,
      modules: Uint8Array.from(qr.modules.data as ArrayLike<number>),
    };
  } catch (e) {
    throw new CodeKitError('INVALID_VALUE', `QR encoding failed: ${(e as Error).message}`);
  }
}

export type CodeKitErrorCode =
  | 'EMPTY_VALUE'
  | 'INVALID_VALUE'
  | 'UNSUPPORTED_FORMAT'
  | 'RENDER_FAILED'
  | 'SHARE_FAILED'
  | 'SAVE_FAILED'
  | 'PERMISSION_DENIED';

export class CodeKitError extends Error {
  readonly code: CodeKitErrorCode;
  constructor(code: CodeKitErrorCode, message: string) {
    super(message);
    this.name = 'CodeKitError';
    this.code = code;
  }
}
