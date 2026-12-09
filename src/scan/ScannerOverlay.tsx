import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, type LayoutRectangle } from 'react-native';

export interface ScannerOverlayProps {
  /** Scan window width as a share of the screen width. Default 0.7. */
  windowWidth?: number;
  /** Window height / width. Default 1 (square). Use about 0.45 for barcodes. */
  windowAspectRatio?: number;
  /** Dimmed area colour. Default 'rgba(0,0,0,0.55)'. */
  maskColor?: string;
  /** Corner marker colour. Default '#FFFFFF'. */
  frameColor?: string;
  /** Colour used when a code was just found. Default '#34C759'. */
  successColor?: string;
  cornerLength?: number;
  cornerThickness?: number;
  borderRadius?: number;
  /** Show the moving scan line. Default true. */
  showScanLine?: boolean;
  scanLineColor?: string;
  /** Turns the frame successColor. */
  success?: boolean;
  /** Paused: hides the scan line. */
  paused?: boolean;
  onWindowLayout?: (rect: LayoutRectangle) => void;
}

/** The dimmed mask, corner markers and scan line drawn over the camera. */
export function ScannerOverlay({
  windowWidth = 0.7,
  windowAspectRatio = 1,
  maskColor = 'rgba(0,0,0,0.55)',
  frameColor = '#FFFFFF',
  successColor = '#34C759',
  cornerLength = 28,
  cornerThickness = 4,
  borderRadius = 12,
  showScanLine = true,
  scanLineColor,
  success = false,
  paused = false,
  onWindowLayout,
}: ScannerOverlayProps) {
  const [size, setSize] = React.useState({ width: 0, height: 0 });
  const line = useRef(new Animated.Value(0)).current;

  const w = size.width * windowWidth;
  const h = w * windowAspectRatio;
  const left = (size.width - w) / 2;
  const top = Math.max(0, (size.height - h) / 2 - size.height * 0.05);
  const color = success ? successColor : frameColor;

  useEffect(() => {
    if (!showScanLine || paused || h === 0) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(line, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(line, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [showScanLine, paused, h, line]);

  useEffect(() => {
    if (w > 0) onWindowLayout?.({ x: left, y: top, width: w, height: h });
  }, [w, h, left, top, onWindowLayout]);

  const corner = (pos: object, edges: object) => (
    <View style={[styles.corner, { width: cornerLength, height: cornerLength, borderColor: color }, pos, edges]} />
  );
  const t = cornerThickness;

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(e) => setSize(e.nativeEvent.layout)}
    >
      {size.width > 0 && (
        <>
          <View style={[styles.mask, { backgroundColor: maskColor, top: 0, left: 0, right: 0, height: top }]} />
          <View style={[styles.mask, { backgroundColor: maskColor, top: top + h, left: 0, right: 0, bottom: 0 }]} />
          <View style={[styles.mask, { backgroundColor: maskColor, top, left: 0, width: left, height: h }]} />
          <View style={[styles.mask, { backgroundColor: maskColor, top, right: 0, width: left, height: h }]} />
          <View style={{ position: 'absolute', left, top, width: w, height: h }}>
            {corner({ top: 0, left: 0 }, { borderTopWidth: t, borderLeftWidth: t, borderTopLeftRadius: borderRadius })}
            {corner({ top: 0, right: 0 }, { borderTopWidth: t, borderRightWidth: t, borderTopRightRadius: borderRadius })}
            {corner({ bottom: 0, left: 0 }, { borderBottomWidth: t, borderLeftWidth: t, borderBottomLeftRadius: borderRadius })}
            {corner({ bottom: 0, right: 0 }, { borderBottomWidth: t, borderRightWidth: t, borderBottomRightRadius: borderRadius })}
            {showScanLine && !paused && (
              <Animated.View
                style={[
                  styles.line,
                  {
                    backgroundColor: scanLineColor ?? color,
                    transform: [{ translateY: line.interpolate({ inputRange: [0, 1], outputRange: [8, h - 10] }) }],
                  },
                ]}
              />
            )}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  mask: { position: 'absolute' },
  corner: { position: 'absolute' },
  line: { position: 'absolute', left: 12, right: 12, height: 2, borderRadius: 1, opacity: 0.85 },
});
