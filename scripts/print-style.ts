/** The shared print style (src/print/style.ts) with its fonts and logo read from disk. */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import {
  newDocument as newSharedDocument,
  parseLogo,
  type Fonts,
  type PrintResources,
} from '../src/print/style';

export * from '../src/print/style';

export const LOGO_PATH = join(__dirname, '..', 'assets', 'logo', 'icon.svg');

const FONT_DIR = join(dirname(require.resolve('dejavu-fonts-ttf/package.json')), 'ttf');
const font = (file: string) => new Uint8Array(readFileSync(join(FONT_DIR, file)));

let resources: PrintResources | undefined;
export function nodeResources(): PrintResources {
  resources ??= {
    fonts: {
      regular: font('DejaVuSansMono.ttf'),
      bold: font('DejaVuSansMono-Bold.ttf'),
      italic: font('DejaVuSansMono-Oblique.ttf'),
      boldItalic: font('DejaVuSansMono-BoldOblique.ttf'),
    } satisfies Fonts,
    logo: parseLogo(readFileSync(LOGO_PATH, 'utf8')),
  };
  return resources;
}

/** As the shared `newDocument`, resolving a Buffer. */
export function newDocument(options: Omit<Parameters<typeof newSharedDocument>[0], 'resources'>) {
  const { doc, finish } = newSharedDocument({ ...options, resources: nodeResources() });
  return { doc, finish: async () => Buffer.from(await finish()) };
}
