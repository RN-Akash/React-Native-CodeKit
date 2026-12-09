import { useCallback, useEffect, useRef } from 'react';
import { Linking } from 'react-native';
import { useCameraPermission } from 'react-native-vision-camera';

export type ScannerPermissionState = 'granted' | 'can-ask' | 'blocked';

/**
 * Camera permission for scanning, with an automatic first request.
 * 'blocked' means the user must enable it in Settings: call openSettings().
 */
export function useScannerPermission(options: { requestOnMount?: boolean } = {}) {
  const { hasPermission, canRequestPermission, requestPermission, status } = useCameraPermission();
  const asked = useRef(false);
  const requestOnMount = options.requestOnMount ?? true;

  useEffect(() => {
    if (requestOnMount && canRequestPermission && !asked.current) {
      asked.current = true;
      requestPermission().catch(() => undefined);
    }
  }, [requestOnMount, canRequestPermission, requestPermission]);

  const openSettings = useCallback(() => Linking.openSettings(), []);
  const state: ScannerPermissionState = hasPermission ? 'granted' : canRequestPermission ? 'can-ask' : 'blocked';
  return { state, status, request: requestPermission, openSettings };
}
