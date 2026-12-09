# react-native-codekit

One API to **scan**, **generate** and **share** QR codes and barcodes in React Native, with a **ready made scanner screen**.

- `ScannerScreen`: a complete scanner screen with the camera permission flow, overlay, torch, close button, hint text and a result slot.
- `useCodeScanner` / `CodeScannerView`: headless or embeddable scanning with de-duplication, single or continuous mode, and haptics.
- `CodeView`: renders QR, Code 128, Code 39, EAN-13, EAN-8, UPC-A and ITF, with an optional logo. Export it as PNG or SVG.
- `generateSvg`: pure JS image data, with no native code.
- `payloads` / `parseCodeValue`: build and read wifi, contact, event, email, SMS, phone, geo and URL codes.
- `shareCodeImage`, `saveCodeToGallery`, `shareCodeValue`: share or save what you generated.

Written in TypeScript. Scanning runs on [VisionCamera v5](https://github.com/mrousavy/react-native-vision-camera) and its official ML Kit barcode plugin, so it works on both iOS and Android.

## Install

```sh
npm install react-native-codekit
# rendering
npm install react-native-svg
# scanning
npm install react-native-vision-camera react-native-vision-camera-barcode-scanner \
  react-native-nitro-modules react-native-nitro-image
# optional: image share and save (only if you import 'react-native-codekit/share')
npm install react-native-share react-native-fs @react-native-camera-roll/camera-roll

npx pod-install
```

Requirements: React Native 0.76+ (New Architecture), iOS 15.5+ (ML Kit), VisionCamera 5.2+.

### Permissions

**iOS** `Info.plist`:

```xml
<key>NSCameraUsageDescription</key>
<string>Scan QR codes and barcodes</string>
<!-- only for saveCodeToGallery -->
<key>NSPhotoLibraryAddUsageDescription</key>
<string>Save generated codes to your photos</string>
```

**Android** `AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.CAMERA" />
```

## Scan

### Ready made screen

```tsx
import { ScannerScreen } from 'react-native-codekit';

<ScannerScreen
  formats={['qr-code', 'ean-13']}         // default: all formats
  onScan={(code) => {
    console.log(code.value, code.format, code.contentType);
    navigation.goBack();
  }}
  onClose={() => navigation.goBack()}
  labels={{ title: 'Scan ticket', hint: 'Fit the QR code inside the frame' }}
  theme={{ primaryColor: '#2563EB' }}
/>
```

It asks for camera permission when it opens. If the user has blocked it, the screen shows an Open Settings button. The camera stops while the app is in the background.

To show a result over the camera and let the user scan again:

```tsx
<ScannerScreen
  onScan={save}
  renderResult={({ code, rescan }) => <ResultCard code={code} onAgain={rescan} />}
/>
```

| Prop | Default | |
|---|---|---|
| `onScan(code)` | required | Called once for each new code |
| `formats` | `'all'` | `CodeFormat[]`. Fewer formats scan faster |
| `mode` | `'single'` | `'single'` pauses after a scan; `'continuous'` keeps going |
| `cooldownMs` | `2000` | Continuous mode: ignore the same code again within this window |
| `filter(code)` | | Return `false` to ignore a code |
| `vibrate` | `true` | Short vibration on success |
| `highResolution` | `false` | Use the full resolution stream for tiny or dense codes |
| `onClose` | | Shows a close button |
| `showTorchButton` / `initialTorch` | `true` / `false` | Torch button, shown only when the camera has a torch |
| `labels`, `theme`, `insets` | | Text (for translation), colours, safe area |
| `overlayProps` | | See `ScannerOverlay` below |
| `renderPermission`, `renderResult`, `torchIcon`, `closeIcon`, `children` | | Custom UI |
| `cameraPosition`, `enableZoomGesture`, `enableTapToFocus`, `isActive` | `'back'`, `true`, `true`, `true` | Camera |

### Embedded view

```tsx
import { CodeScannerView, useScannerPermission } from 'react-native-codekit';

function Checkout() {
  const { state, request, openSettings } = useScannerPermission();
  const [torch, setTorch] = useState(false);
  if (state !== 'granted') return <Button title="Allow camera" onPress={state === 'blocked' ? openSettings : request} />;
  return (
    <CodeScannerView
      style={{ height: 260, borderRadius: 16 }}
      formats={['ean-13', 'upc-a']}
      mode="continuous"
      torch={torch}
      overlayProps={{ windowAspectRatio: 0.45, windowWidth: 0.85 }}
      onScan={(c) => addToCart(c.value)}
    />
  );
}
```

### Headless hook

Use the hook with your own `<Camera>`:

```tsx
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { useCodeScanner } from 'react-native-codekit';

const device = useCameraDevice('back');
const scanner = useCodeScanner({ onScan: (c) => console.log(c.value) });
// scanner.isPaused, scanner.resume(), scanner.pause(), scanner.lastScan
<Camera device={device!} isActive outputs={[scanner.output]} style={StyleSheet.absoluteFill} />
```

### `ScannedCode`

```ts
{
  value: string;              // decoded text
  format: CodeFormat | 'unknown';
  contentType: 'url' | 'wifi' | 'email' | 'phone' | 'sms' | 'geo' | 'contact' | 'event' | 'product' | 'text';
  rawBytes?: ArrayBuffer;
  bounds?: { left; top; right; bottom };  // camera frame coordinates
  scannedAt: number;
}
```

## Generate

```tsx
import { CodeView, payloads } from 'react-native-codekit';

<CodeView value="https://example.com" size={220} />
<CodeView value={payloads.wifi({ ssid: 'Office', password: 'secret' })} errorCorrectionLevel="H"
          logo={<Image source={logo} style={{ width: 40, height: 40 }} />} />
<CodeView value="5901234123457" format="ean-13" size={280} />
<CodeView value="ORDER-0042" format="code-128" color="#111" backgroundColor="transparent" showText={false} />
```

| Prop | Default | |
|---|---|---|
| `value` | required | |
| `format` | `'qr-code'` | `'qr-code' \| 'code-128' \| 'code-39' \| 'ean-13' \| 'ean-8' \| 'upc-a' \| 'itf'` |
| `size` | 200 QR, 300 barcode | Width in px |
| `color`, `backgroundColor`, `textColor`, `fontFamily` | black on white | |
| `errorCorrectionLevel` | `'M'` | QR: `L M Q H`. Use `H` with a logo |
| `quietZone` | 2 QR, 10 barcode | Margin in modules |
| `barHeight`, `showText`, `fontSize` | | Barcodes |
| `logo`, `logoSize` | `0.22` | QR centre logo |
| `fallback`, `onError` | | Shown or called when the value cannot be encoded |

EAN-13, EAN-8 and UPC-A add the check digit if you leave it out, and reject a wrong one.

### Image data

```ts
import { generateSvg, generateSvgDataUri, encodeCode, canEncode } from 'react-native-codekit';

const svg = generateSvg('hello', { size: 512, color: '#0F172A' }); // SVG string, pure JS
const uri = generateSvgDataUri('hello');                            // data:image/svg+xml;base64,...
const png = await codeRef.current.toPngBase64({ width: 1024, height: 1024 }); // from a rendered CodeView
canEncode('12345', 'ean-13');                                        // false
```

## Share and save

```ts
import { shareCodeValue } from 'react-native-codekit';
import { shareCodeImage, saveCodeToGallery, saveCodeToFile } from 'react-native-codekit/share';

const ref = useRef<CodeViewRef>(null);
<CodeView ref={ref} value={url} />

await shareCodeImage(ref, { message: url });    // PNG through the share sheet
await saveCodeToGallery(ref, { album: 'Codes' });
const file = await saveCodeToFile(ref);          // file path in the cache folder
await shareCodeValue(url);                       // text only, no extra native modules
```

All of them also accept a PNG base64 string in place of the ref.

## Payloads

```ts
payloads.url('https://…')
payloads.wifi({ ssid, password, security: 'WPA', hidden })
payloads.contact({ firstName, lastName, organization, phone, email, url, address })
payloads.event({ title, start: new Date(), end, location })
payloads.email('a@b.co', { subject, body })
payloads.phone('+1 555 0100'); payloads.sms(number, message); payloads.geo(lat, lng)

parseCodeValue('WIFI:T:WPA;S:Office;P:secret;;')
// { type: 'wifi', ssid: 'Office', password: 'secret', security: 'WPA', hidden: false }
```

## Errors

Every error the toolkit throws is a `CodeKitError` with a `code`: `EMPTY_VALUE`, `INVALID_VALUE`, `UNSUPPORTED_FORMAT`, `RENDER_FAILED`, `SHARE_FAILED`, `SAVE_FAILED` or `PERMISSION_DENIED`.

## Development

```sh
npm install
npm run typecheck
npm test        # encoders are checked against a reference implementation
npm run build   # lib/module (ESM) + lib/typescript (types)
```

See `example/App.tsx` for a full screen that uses every part.

## Not in v0.1

- Scanning a code from a gallery image (the barcode plugin supports it through Nitro Image, so it can be added).
- Restricting scans to the overlay window, or drawing boxes around detected codes.
- Generating Data Matrix, PDF417 and Aztec (they can be scanned already).

## License

MIT
