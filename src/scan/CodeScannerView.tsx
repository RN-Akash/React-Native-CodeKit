import React, { forwardRef, useImperativeHandle, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { useAppActive } from './useAppActive';
import { ScannerOverlay, type ScannerOverlayProps } from './ScannerOverlay';
import { useCodeScanner, type UseCodeScannerOptions } from './useCodeScanner';

export interface CodeScannerViewProps extends UseCodeScannerOptions {
  /** Pause the camera entirely, e.g. when the screen is not focused. Default true. */
  isActive?: boolean;
  /** 'back' (default) or 'front'. */
  cameraPosition?: 'back' | 'front';
  torch?: boolean;
  /** Pinch to zoom. Default true. */
  enableZoomGesture?: boolean;
  /** Tap to focus. Default true. */
  enableTapToFocus?: boolean;
  /** Draw the default overlay. Pass false to draw your own with children. Default true. */
  showOverlay?: boolean;
  overlayProps?: ScannerOverlayProps;
  style?: StyleProp<ViewStyle>;
  /** Shown when the device has no camera at that position. */
  noCameraFallback?: React.ReactNode;
  children?: React.ReactNode;
  /** Called with whether the current camera has a torch. */
  onTorchAvailability?: (available: boolean) => void;
}

export interface CodeScannerViewRef {
  pause: () => void;
  resume: () => void;
}

/**
 * Camera preview that scans codes, with an optional overlay.
 * Does not ask for permission: use ScannerScreen or useScannerPermission for that.
 */
export const CodeScannerView = forwardRef<CodeScannerViewRef, CodeScannerViewProps>(function CodeScannerView(
  {
    isActive = true,
    cameraPosition = 'back',
    torch = false,
    enableZoomGesture = true,
    enableTapToFocus = true,
    showOverlay = true,
    overlayProps,
    style,
    noCameraFallback = null,
    children,
    onTorchAvailability,
    ...scanOptions
  },
  ref
) {
  const device = useCameraDevice(cameraPosition);
  const appActive = useAppActive();
  const scanner = useCodeScanner(scanOptions);
  const [success, setSuccess] = useState(false);

  useImperativeHandle(ref, () => ({ pause: scanner.pause, resume: scanner.resume }), [scanner.pause, scanner.resume]);

  React.useEffect(() => {
    onTorchAvailability?.(device?.hasTorch ?? false);
  }, [device, onTorchAvailability]);

  React.useEffect(() => {
    if (!scanner.lastScan) return;
    setSuccess(true);
    const t = setTimeout(() => setSuccess(false), 600);
    return () => clearTimeout(t);
  }, [scanner.lastScan]);

  if (device == null) return <View style={[styles.container, style]}>{noCameraFallback}</View>;

  return (
    <View style={[styles.container, style]}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={isActive && appActive}
        outputs={[scanner.output]}
        torchMode={torch && device.hasTorch ? 'on' : 'off'}
        enableNativeZoomGesture={enableZoomGesture}
        enableNativeTapToFocusGesture={enableTapToFocus}
        onError={scanOptions.onError}
      />
      {showOverlay && <ScannerOverlay success={success || scanner.isPaused} paused={scanner.isPaused} {...overlayProps} />}
      {children}
    </View>
  );
});

const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: '#000', overflow: 'hidden' } });
