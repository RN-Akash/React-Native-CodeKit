/**
 * Image sharing and saving. Import from 'react-native-codekit/share'.
 * Needs the optional peers react-native-share (share) and
 * react-native-fs + @react-native-camera-roll/camera-roll (save).
 */
import { Platform } from 'react-native';
import RNShare from 'react-native-share';
import * as RNFS from 'react-native-fs';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { CodeKitError } from '../generate/qr';
import { resolvePngBase64, type CodeImageSource } from './core';

export { shareCodeValue, resolvePngBase64, type CodeImageSource } from './core';

export interface ShareCodeOptions {
  /** Text sent with the image (for example the code value). */
  message?: string;
  title?: string;
  /** File name without extension. Default 'code'. */
  filename?: string;
  /** Export size in px. Default: the rendered size. */
  size?: number;
}

/** Share a code as a PNG image. Resolves false if the user cancelled. */
export async function shareCodeImage(source: CodeImageSource, options: ShareCodeOptions = {}): Promise<boolean> {
  const b64 = await resolvePngBase64(source, options.size);
  try {
    const res = await RNShare.open({
      url: `data:image/png;base64,${b64}`,
      type: 'image/png',
      filename: options.filename ?? 'code',
      message: options.message,
      title: options.title,
      failOnCancel: false,
    });
    return res.success !== false && !res.dismissedAction;
  } catch (e) {
    throw new CodeKitError('SHARE_FAILED', (e as Error).message);
  }
}

/** Write a code PNG to the app cache and return its file:// URI. */
export async function saveCodeToFile(
  source: CodeImageSource,
  options: { filename?: string; size?: number; directory?: string } = {}
): Promise<string> {
  const b64 = await resolvePngBase64(source, options.size);
  const dir = options.directory ?? RNFS.CachesDirectoryPath;
  const path = `${dir}/${options.filename ?? `code-${Date.now()}`}.png`;
  try {
    await RNFS.writeFile(path, b64, 'base64');
  } catch (e) {
    throw new CodeKitError('SAVE_FAILED', (e as Error).message);
  }
  return Platform.OS === 'android' ? `file://${path}` : path;
}

/**
 * Save a code PNG to the photo library. You need the photo library add
 * permission set up as described in @react-native-camera-roll/camera-roll.
 */
export async function saveCodeToGallery(
  source: CodeImageSource,
  options: { album?: string; size?: number } = {}
): Promise<string> {
  const file = await saveCodeToFile(source, { size: options.size });
  try {
    const asset = await CameraRoll.saveAsset(file, { type: 'photo', album: options.album });
    return asset.node.image.uri;
  } catch (e) {
    const msg = (e as Error).message ?? '';
    throw new CodeKitError(/denied|permission/i.test(msg) ? 'PERMISSION_DENIED' : 'SAVE_FAILED', msg);
  } finally {
    RNFS.unlink(file.replace(/^file:\/\//, '')).catch(() => undefined);
  }
}
