import React, { useCallback, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { ScannedCode } from '../types';
import { CodeScannerView, type CodeScannerViewProps, type CodeScannerViewRef } from './CodeScannerView';
import { useScannerPermission } from './useScannerPermission';

export interface ScannerScreenLabels {
  title?: string;
  hint?: string;
  permissionTitle?: string;
  permissionMessage?: string;
  permissionButton?: string;
  settingsButton?: string;
  noCamera?: string;
  close?: string;
  torchOn?: string;
  torchOff?: string;
}

const DEFAULT_LABELS: Required<ScannerScreenLabels> = {
  title: 'Scan code',
  hint: 'Point the camera at a QR code or barcode',
  permissionTitle: 'Camera access needed',
  permissionMessage: 'Allow camera access to scan codes.',
  permissionButton: 'Allow camera',
  settingsButton: 'Open Settings',
  noCamera: 'No camera found on this device',
  close: 'Close',
  torchOn: 'Turn torch off',
  torchOff: 'Turn torch on',
};

export interface ScannerScreenTheme {
  primaryColor?: string;
  textColor?: string;
  backgroundColor?: string;
  buttonBackground?: string;
}

export interface ScannerScreenProps
  extends Omit<CodeScannerViewProps, 'torch' | 'children' | 'style' | 'onTorchAvailability'> {
  /** Called when the user taps close. Hides the close button when omitted. */
  onClose?: () => void;
  labels?: ScannerScreenLabels;
  theme?: ScannerScreenTheme;
  /** Show the torch button when the camera has one. Default true. */
  showTorchButton?: boolean;
  initialTorch?: boolean;
  /** Safe area padding. Default: status bar height / 50 on iOS, and 34 at the bottom on iOS. */
  insets?: { top?: number; bottom?: number };
  style?: StyleProp<ViewStyle>;
  /** Replace the permission screen. */
  renderPermission?: (p: { state: 'can-ask' | 'blocked'; request: () => void; openSettings: () => void }) => React.ReactNode;
  /**
   * Draw something after a scan, for example a result card. Single mode stays paused
   * until you call rescan.
   */
  renderResult?: (p: { code: ScannedCode; rescan: () => void }) => React.ReactNode;
  /** Extra content over the camera, between the top bar and the bottom hint. */
  children?: React.ReactNode;
  torchIcon?: (on: boolean) => React.ReactNode;
  closeIcon?: React.ReactNode;
}

/**
 * A complete scanner screen: permission flow, camera, overlay, torch,
 * close button, hint text and an optional result slot. Drop it into
 * a navigator screen or a Modal.
 */
export function ScannerScreen({
  onClose,
  labels: labelOverrides,
  theme = {},
  showTorchButton = true,
  initialTorch = false,
  insets,
  style,
  renderPermission,
  renderResult,
  children,
  torchIcon,
  closeIcon,
  onScan,
  ...scannerProps
}: ScannerScreenProps) {
  const labels = { ...DEFAULT_LABELS, ...labelOverrides };
  const primary = theme.primaryColor ?? '#34C759';
  const textColor = theme.textColor ?? '#FFFFFF';
  const buttonBg = theme.buttonBackground ?? 'rgba(0,0,0,0.45)';
  const top = insets?.top ?? (Platform.OS === 'ios' ? 50 : (StatusBar.currentHeight ?? 24));
  const bottom = insets?.bottom ?? (Platform.OS === 'ios' ? 34 : 16);

  const permission = useScannerPermission();
  const [torch, setTorch] = useState(initialTorch);
  const [hasTorch, setHasTorch] = useState(false);
  const [result, setResult] = useState<ScannedCode | null>(null);
  const scannerRef = useRef<CodeScannerViewRef>(null);

  const handleScan = useCallback(
    (code: ScannedCode) => {
      setResult(code);
      onScan(code);
    },
    [onScan]
  );
  const rescan = useCallback(() => {
    setResult(null);
    scannerRef.current?.resume();
  }, []);

  const container = [styles.fill, { backgroundColor: theme.backgroundColor ?? '#000' }, style];

  if (permission.state !== 'granted') {
    if (renderPermission) {
      return (
        <View style={container}>
          {renderPermission({
            state: permission.state,
            request: () => void permission.request(),
            openSettings: () => void permission.openSettings(),
          })}
        </View>
      );
    }
    const blocked = permission.state === 'blocked';
    return (
      <View style={[container, styles.center, { paddingTop: top, paddingBottom: bottom }]}>
        {onClose && <CloseButton onPress={onClose} top={top} label={labels.close} bg={buttonBg} icon={closeIcon} color={textColor} />}
        <Text style={[styles.permTitle, { color: textColor }]}>{labels.permissionTitle}</Text>
        <Text style={[styles.permText, { color: textColor }]}>{labels.permissionMessage}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => (blocked ? permission.openSettings() : permission.request())}
          style={({ pressed }) => [styles.permButton, { backgroundColor: primary, opacity: pressed ? 0.8 : 1 }]}
        >
          <Text style={styles.permButtonText}>{blocked ? labels.settingsButton : labels.permissionButton}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={container}>
      <CodeScannerView
        ref={scannerRef}
        {...scannerProps}
        onScan={handleScan}
        torch={torch}
        onTorchAvailability={setHasTorch}
        overlayProps={{ successColor: primary, ...scannerProps.overlayProps }}
        noCameraFallback={
          scannerProps.noCameraFallback ?? (
            <View style={[styles.fill, styles.center]}>
              <Text style={[styles.permText, { color: textColor }]}>{labels.noCamera}</Text>
            </View>
          )
        }
      >
        <View style={[styles.topBar, { paddingTop: top }]} pointerEvents="box-none">
          {onClose ? (
            <CloseButton onPress={onClose} label={labels.close} bg={buttonBg} icon={closeIcon} color={textColor} />
          ) : (
            <View style={styles.iconButton} />
          )}
          <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
            {labels.title}
          </Text>
          {showTorchButton && hasTorch ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={torch ? labels.torchOn : labels.torchOff}
              accessibilityState={{ checked: torch }}
              onPress={() => setTorch((t) => !t)}
              style={[styles.iconButton, { backgroundColor: torch ? primary : buttonBg }]}
              hitSlop={8}
            >
              {torchIcon ? torchIcon(torch) : <Text style={[styles.iconText, { color: textColor }]}>{torch ? '⚡︎' : 'ϟ'}</Text>}
            </Pressable>
          ) : (
            <View style={styles.iconButton} />
          )}
        </View>
        <View style={styles.fill} pointerEvents="box-none">
          {children}
        </View>
        <View style={[styles.bottom, { paddingBottom: bottom + 16 }]} pointerEvents="box-none">
          {result && renderResult ? (
            renderResult({ code: result, rescan })
          ) : (
            <Text style={[styles.hint, { color: textColor }]}>{labels.hint}</Text>
          )}
        </View>
      </CodeScannerView>
    </View>
  );
}

function CloseButton({
  onPress,
  top,
  label,
  bg,
  icon,
  color,
}: {
  onPress: () => void;
  top?: number;
  label: string;
  bg: string;
  icon?: React.ReactNode;
  color: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={[styles.iconButton, { backgroundColor: bg }, top !== undefined && { position: 'absolute', top, left: 16 }]}
    >
      {icon ?? <Text style={[styles.iconText, { color }]}>✕</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 2,
  },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600' },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 20, fontWeight: '600' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: 24 },
  hint: { fontSize: 15, textAlign: 'center', opacity: 0.9 },
  permTitle: { fontSize: 20, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  permText: { fontSize: 15, textAlign: 'center', opacity: 0.85, marginBottom: 24 },
  permButton: { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12 },
  permButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});

