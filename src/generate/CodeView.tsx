import React, { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, Rect, Text as SvgText } from 'react-native-svg';
import type { GeneratableFormat } from '../types';
import { encodeCode } from './encode';
import { layoutCode } from './layout';
import { CodeKitError } from './qr';
import type { GenerateOptions } from './svg';
import { generateSvg } from './svg';

export interface CodeViewProps extends Omit<GenerateOptions, 'format'> {
  value: string;
  format?: GeneratableFormat;
  style?: StyleProp<ViewStyle>;
  /** Shown when the value cannot be encoded. Default: nothing. */
  fallback?: React.ReactNode;
  /** Called when the value cannot be encoded. */
  onError?: (error: Error) => void;
  /** Optional logo in the middle of a QR code. Use errorCorrectionLevel 'H' with it. */
  logo?: React.ReactNode;
  /** Logo box size as a share of the QR size. Default 0.22. */
  logoSize?: number;
  accessibilityLabel?: string;
}

export interface CodeViewRef {
  /** PNG of the rendered code as base64 (no data: prefix). */
  toPngBase64(options?: { width?: number; height?: number }): Promise<string>;
  /** PNG of the rendered code as a data URI. */
  toPngDataUri(options?: { width?: number; height?: number }): Promise<string>;
  /** The same code as an SVG string. */
  toSvg(): string;
}

type SvgRef = { toDataURL: (cb: (base64: string) => void, opts?: { width?: number; height?: number }) => void };

/** Render a QR code or barcode. Pass a ref to export it as PNG or SVG. */
export const CodeView = forwardRef<CodeViewRef, CodeViewProps>(function CodeView(props, ref) {
  const {
    value,
    format = 'qr-code',
    style,
    fallback = null,
    onError,
    logo,
    logoSize = 0.22,
    color = '#000000',
    backgroundColor = '#FFFFFF',
    textColor,
    fontFamily,
    accessibilityLabel,
    ...rest
  } = props;
  const svgRef = useRef<SvgRef | null>(null);

  const layout = useMemo(() => {
    try {
      return layoutCode(encodeCode(value, format, rest), rest);
    } catch (e) {
      onError?.(e as Error);
      return null;
    }
    // rest is a fresh object each render; depend on its primitive fields
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, format, rest.size, rest.quietZone, rest.barHeight, rest.showText, rest.fontSize, rest.errorCorrectionLevel, rest.version]);

  useImperativeHandle(
    ref,
    () => ({
      toPngBase64: (opts) =>
        new Promise<string>((resolve, reject) => {
          const svg = svgRef.current;
          if (!svg) return reject(new CodeKitError('RENDER_FAILED', 'Code is not rendered yet'));
          svg.toDataURL((b64) => resolve(b64), opts);
        }),
      toPngDataUri: async (opts) => {
        const svg = svgRef.current;
        if (!svg) throw new CodeKitError('RENDER_FAILED', 'Code is not rendered yet');
        const b64 = await new Promise<string>((res) => svg.toDataURL(res, opts));
        return `data:image/png;base64,${b64}`;
      },
      toSvg: () =>
        generateSvg(value, { ...rest, format, color, backgroundColor, textColor, fontFamily }),
    }),
    [value, format, rest, color, backgroundColor, textColor, fontFamily]
  );

  if (!layout) return <>{fallback}</>;
  const box = layout.width * logoSize;

  return (
    <View
      style={[{ width: layout.width, height: layout.height }, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? `${format} code: ${value}`}
    >
      <Svg
        ref={svgRef as never}
        width={layout.width}
        height={layout.height}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
      >
        {backgroundColor !== 'transparent' && (
          <Rect x={0} y={0} width={layout.width} height={layout.height} fill={backgroundColor} />
        )}
        <Path d={layout.path} fill={color} />
        {layout.text && (
          <SvgText
            x={layout.text.x}
            y={layout.text.y}
            fontSize={layout.text.fontSize}
            fontFamily={fontFamily}
            textAnchor="middle"
            fill={textColor ?? color}
          >
            {layout.text.value}
          </SvgText>
        )}
      </Svg>
      {logo && format === 'qr-code' && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: (layout.width - box) / 2,
            top: (layout.height - box) / 2,
            width: box,
            height: box,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: backgroundColor === 'transparent' ? undefined : backgroundColor,
            borderRadius: box * 0.18,
            overflow: 'hidden',
          }}
        >
          {logo}
        </View>
      )}
    </View>
  );
});
