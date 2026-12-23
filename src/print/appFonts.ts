import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

const FONT_ASSETS = {
  regular: require('dejavu-fonts-ttf/ttf/DejaVuSansMono.ttf'),
  bold: require('dejavu-fonts-ttf/ttf/DejaVuSansMono-Bold.ttf'),
  italic: require('dejavu-fonts-ttf/ttf/DejaVuSansMono-Oblique.ttf'),
  boldItalic: require('dejavu-fonts-ttf/ttf/DejaVuSansMono-BoldOblique.ttf'),
} as const;

async function read(module: number): Promise<Uint8Array> {
  const asset = Asset.fromModule(module);
  await asset.downloadAsync();
  if (!asset.localUri) throw new Error('A font for the PDF is missing from this build.');
  return new File(asset.localUri).bytes();
}

/** The bundled print fonts, the same files that `set:pack` and `rules:pdf` read. */
export async function loadAppFonts(): Promise<Record<keyof typeof FONT_ASSETS, Uint8Array>> {
  const [regular, bold, italic, boldItalic] = await Promise.all([
    read(FONT_ASSETS.regular),
    read(FONT_ASSETS.bold),
    read(FONT_ASSETS.italic),
    read(FONT_ASSETS.boldItalic),
  ]);
  return { regular, bold, italic, boldItalic };
}
