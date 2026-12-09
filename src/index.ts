// Generate
export { encodeCode, canEncode, type EncodeOptions } from './generate/encode';
export { generateSvg, generateSvgDataUri, type GenerateOptions, type CodeStyle } from './generate/svg';
export { layoutCode, type LayoutOptions, type CodeLayout } from './generate/layout';
export { CodeView, type CodeViewProps, type CodeViewRef } from './generate/CodeView';
export { CodeKitError, type CodeKitErrorCode } from './generate/qr';
export { gs1CheckDigit } from './generate/barcode/ean';

// Payloads
export { payloads, type WifiPayload, type ContactPayload, type EventPayload } from './payload/build';
export { parseCodeValue, type ParsedPayload } from './payload/parse';

// Scan
export { useCodeScanner, toScannedCode, type UseCodeScannerOptions, type CodeScannerController } from './scan/useCodeScanner';
export { CodeScannerView, type CodeScannerViewProps, type CodeScannerViewRef } from './scan/CodeScannerView';
export { ScannerOverlay, type ScannerOverlayProps } from './scan/ScannerOverlay';
export { ScannerScreen, type ScannerScreenProps, type ScannerScreenLabels, type ScannerScreenTheme } from './scan/ScannerScreen';
export { useScannerPermission, type ScannerPermissionState } from './scan/useScannerPermission';
export { useAppActive } from './scan/useAppActive';

// Share (text only; image share and save live in 'react-native-codekit/share')
export { shareCodeValue, resolvePngBase64, type CodeImageSource } from './share/core';

export * from './types';
