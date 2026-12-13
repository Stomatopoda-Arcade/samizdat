import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

/**
 * Reads the bundled demo set. `assets/sets/demo.zip` is generated from `sets/demo/` by
 * `npm run set:demo`; Metro bundles it because `zip` is listed in `metro.config.js`.
 */
export async function loadDemoSetBytes(): Promise<Uint8Array> {
  const asset = Asset.fromModule(require('../../assets/sets/demo.zip'));
  await asset.downloadAsync();
  if (!asset.localUri) throw new Error('The demo set is missing from this build.');
  return new File(asset.localUri).bytes();
}
