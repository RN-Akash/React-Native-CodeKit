import { useCallback, useMemo, useRef, useState } from 'react';
import { Vibration } from 'react-native';
import {
  useBarcodeScannerOutput,
  type Barcode,
  type TargetBarcodeFormat,
} from 'react-native-vision-camera-barcode-scanner';
import type { CameraOutput } from 'react-native-vision-camera';
import { parseCodeValue } from '../payload/parse';
import type { CodeFormat, ScannedCode } from '../types';

export interface UseCodeScannerOptions {
  /** Formats to look for. Fewer formats scan faster. Default: all. */
  formats?: CodeFormat[] | 'all';
  /** Called with each new code that passes the filter. */
  onScan: (code: ScannedCode) => void;
  /**
   * 'single' (default) pauses after the first code until resume() is called.
   * 'continuous' keeps reporting new codes.
   */
  mode?: 'single' | 'continuous';
  /** Continuous mode: ignore the same value again within this window. Default 2000 ms. */
  cooldownMs?: number;
  /** Return false to ignore a code (wrong prefix, wrong format...). */
  filter?: (code: ScannedCode) => boolean;
  /** Short vibration on a successful scan. Default true. */
  vibrate?: boolean;
  /** Scan on the full-resolution stream: better for tiny codes, uses more battery. Default false. */
  highResolution?: boolean;
  onError?: (error: Error) => void;
}

export interface CodeScannerController {
  /** Pass to <Camera outputs={[output]} />, or let CodeScannerView do it. */
  output: CameraOutput;
  isPaused: boolean;
  pause: () => void;
  resume: () => void;
  lastScan: ScannedCode | null;
}

const FORMAT_MAP: Partial<Record<CodeFormat, TargetBarcodeFormat>> = {
  'qr-code': 'qr-code',
  'code-128': 'code-128',
  'code-39': 'code-39',
  'code-93': 'code-93',
  codabar: 'codabar',
  'ean-13': 'ean-13',
  'ean-8': 'ean-8',
  'upc-a': 'upc-a',
  'upc-e': 'upc-e',
  itf: 'itf',
  'data-matrix': 'data-matrix',
  'pdf-417': 'pdf-417',
  aztec: 'aztec',
};

/** Convert a native Barcode into the toolkit's ScannedCode. */
export function toScannedCode(b: Barcode): ScannedCode | null {
  const value = b.rawValue ?? b.displayValue;
  if (value == null) return null;
  return {
    value,
    format: b.format === 'unknown' ? 'unknown' : (b.format as CodeFormat),
    contentType: parseCodeValue(value).type,
    rawBytes: b.rawBytes,
    bounds: b.boundingBox,
    scannedAt: Date.now(),
  };
}

/** Headless scanning: gives you a camera output plus pause / resume and de-duplication. */
export function useCodeScanner(options: UseCodeScannerOptions): CodeScannerController {
  const opts = useRef(options);
  opts.current = options;
  const [isPaused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const [lastScan, setLastScan] = useState<ScannedCode | null>(null);
  const seen = useRef(new Map<string, number>());

  const formatsKey = options.formats === undefined || options.formats === 'all' ? 'all' : options.formats.join(',');
  const barcodeFormats = useMemo<TargetBarcodeFormat[]>(() => {
    if (formatsKey === 'all') return ['all-formats'];
    const mapped = formatsKey
      .split(',')
      .map((f) => FORMAT_MAP[f as CodeFormat])
      .filter((f): f is TargetBarcodeFormat => f !== undefined);
    return mapped.length ? mapped : ['all-formats'];
  }, [formatsKey]);

  const pause = useCallback(() => {
    pausedRef.current = true;
    setPaused(true);
  }, []);
  const resume = useCallback(() => {
    pausedRef.current = false;
    seen.current.clear();
    setPaused(false);
  }, []);

  const onBarcodeScanned = useCallback((barcodes: Barcode[]) => {
    if (pausedRef.current) return;
    const o = opts.current;
    const now = Date.now();
    const cooldown = o.cooldownMs ?? 2000;
    for (const b of barcodes) {
      const code = toScannedCode(b);
      if (!code) continue;
      if (o.filter && !o.filter(code)) continue;
      const key = `${code.format}:${code.value}`;
      const last = seen.current.get(key);
      if (last !== undefined && now - last < cooldown) continue;
      seen.current.set(key, now);
      if ((o.mode ?? 'single') === 'single') {
        pausedRef.current = true;
        setPaused(true);
      }
      if (o.vibrate ?? true) Vibration.vibrate(40);
      setLastScan(code);
      o.onScan(code);
      if (pausedRef.current) return;
    }
  }, []);

  const output = useBarcodeScannerOutput({
    barcodeFormats,
    outputResolution: options.highResolution ? 'full' : 'preview',
    onBarcodeScanned,
    onError: (e: Error) => opts.current.onError?.(e),
  });

  return { output, isPaused, pause, resume, lastScan };
}
