import { Share } from 'react-native';
import { CodeKitError } from '../generate/qr';
import type { CodeViewRef } from '../generate/CodeView';

/** A rendered code: a CodeView ref, or PNG base64 (with or without the data: prefix). */
export type CodeImageSource = CodeViewRef | { current: CodeViewRef | null } | string;

/** Share the text value of a code with the system share sheet. No native extras needed. */
export async function shareCodeValue(value: string, options: { title?: string } = {}): Promise<boolean> {
  try {
    const res = await Share.share({ message: value, title: options.title }, { dialogTitle: options.title });
    return res.action === Share.sharedAction;
  } catch (e) {
    throw new CodeKitError('SHARE_FAILED', (e as Error).message);
  }
}

/** Resolve any CodeImageSource to raw PNG base64. */
export async function resolvePngBase64(source: CodeImageSource, size?: number): Promise<string> {
  if (typeof source === 'string') return source.replace(/^data:image\/png;base64,/, '');
  const ref = 'toPngBase64' in source ? source : source.current;
  if (!ref) throw new CodeKitError('RENDER_FAILED', 'Code is not rendered yet');
  return ref.toPngBase64(size ? { width: size, height: size } : undefined);
}
