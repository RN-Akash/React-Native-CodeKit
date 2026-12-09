/**
 * Every code format the toolkit knows about. Names match
 * react-native-vision-camera-barcode-scanner so scan results and
 * generator input use the same vocabulary.
 */
export type CodeFormat =
  | 'qr-code'
  | 'code-128'
  | 'code-39'
  | 'code-93'
  | 'codabar'
  | 'ean-13'
  | 'ean-8'
  | 'upc-a'
  | 'upc-e'
  | 'itf'
  | 'data-matrix'
  | 'pdf-417'
  | 'aztec';

/** Formats this package can generate (draw) today. */
export type GeneratableFormat =
  | 'qr-code'
  | 'code-128'
  | 'code-39'
  | 'ean-13'
  | 'ean-8'
  | 'upc-a'
  | 'itf';

export const GENERATABLE_FORMATS: readonly GeneratableFormat[] = [
  'qr-code',
  'code-128',
  'code-39',
  'ean-13',
  'ean-8',
  'upc-a',
  'itf',
] as const;

/** QR error correction level: L 7%, M 15%, Q 25%, H 30% of data can be restored. */
export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

/** A 2D code as a square grid of dark (true) and light (false) modules. */
export interface MatrixEncoding {
  kind: 'matrix';
  format: GeneratableFormat;
  size: number;
  /** Row major, length size * size. 1 = dark. */
  modules: Uint8Array;
}

/** A 1D code as a run of modules, '1' = bar, '0' = space. */
export interface LinearEncoding {
  kind: 'linear';
  format: GeneratableFormat;
  /** Module string such as "1101001...". */
  modules: string;
  /** The human readable text to print under the bars. */
  text: string;
}

export type CodeEncoding = MatrixEncoding | LinearEncoding;

/** A code found by the scanner, normalised. */
export interface ScannedCode {
  value: string;
  format: CodeFormat | 'unknown';
  /** What the value looks like (url, wifi, email ...), from parseCodeValue. */
  contentType: import('./payload/parse').ParsedPayload['type'];
  /** Raw bytes when the native scanner provides them. */
  rawBytes?: ArrayBuffer;
  /** Bounding box in camera frame coordinates. */
  bounds?: { left: number; top: number; right: number; bottom: number };
  /** Milliseconds since epoch when the code was read. */
  scannedAt: number;
}
