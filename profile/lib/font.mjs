import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FONT_DIR = path.resolve(__dirname, '../../node_modules/@fontsource/jetbrains-mono/files');

let regularBuffer = null;
let boldBuffer = null;

async function loadFonts() {
  if (!regularBuffer) {
    regularBuffer = await fs.readFile(path.join(FONT_DIR, 'jetbrains-mono-latin-400-normal.woff2'));
  }
  if (!boldBuffer) {
    boldBuffer = await fs.readFile(path.join(FONT_DIR, 'jetbrains-mono-latin-700-normal.woff2'));
  }
}

/**
 * Subset JetBrains Mono (400 & 700) to only the characters used in a card
 * and return CSS @font-face rules with base64-encoded woff2 data URIs.
 */
export async function buildEmbeddedFontCss(textContent) {
  await loadFonts();
  const uniqueChars = Array.from(new Set([' ', ...textContent])).join('');

  const [regSub, boldSub] = await Promise.all([
    subsetFont(regularBuffer, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(boldBuffer, uniqueChars, { targetFormat: 'woff2' }),
  ]);

  return `@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  font-display: block;
  src: url(data:font/woff2;base64,${regSub.toString('base64')}) format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  font-display: block;
  src: url(data:font/woff2;base64,${boldSub.toString('base64')}) format('woff2');
}`;
}
