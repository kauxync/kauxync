import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');
const README_PATH = path.join(ROOT, 'README.md');

async function main() {
  const files = (await fs.readdir(CARDS_DIR)).filter((f) => f.endsWith('.svg')).sort();
  if (files.length === 0) {
    throw new Error('No SVG files found in profile/cards/');
  }

  const readme = await fs.readFile(README_PATH, 'utf8');
  let failures = 0;

  for (const file of files) {
    const fullPath = path.join(CARDS_DIR, file);
    const content = await fs.readFile(fullPath, 'utf8');
    const issues = [];

    if (!content.includes('<svg ') || !content.includes('</svg>')) {
      issues.push('Missing <svg> root');
    }
    if (/<script/i.test(content)) {
      issues.push('Contains <script>');
    }
    if (/:hover/i.test(content)) {
      issues.push('Contains :hover');
    }
    if (/https?:\/\//i.test(content.replace('http://www.w3.org/2000/svg', ''))) {
      issues.push('Contains external http(s) URL');
    }
    if (!content.includes('data:font/woff2;base64,')) {
      issues.push('Missing embedded base64 JetBrains Mono font');
    }
    if (!content.includes('prefers-reduced-motion')) {
      issues.push('Missing prefers-reduced-motion media query');
    }
    if (!readme.includes(`profile/cards/${file}`)) {
      issues.push('Not referenced in README.md');
    }

    try {
      const meta = await sharp(Buffer.from(content)).metadata();
      if (!meta.width || !meta.height) {
        issues.push('librsvg failed to read SVG dimensions');
      }
    } catch (err) {
      issues.push(`librsvg parse error: ${err.message}`);
    }

    if (issues.length > 0) {
      failures++;
      console.error(`FAIL ${file}: ${issues.join('; ')}`);
    } else {
      console.log(`OK   ${file} (${(Buffer.byteLength(content) / 1024).toFixed(1)} KB)`);
    }
  }

  if (failures > 0) {
    console.error(`\n${failures} card(s) failed validation.`);
    process.exit(1);
  }
  console.log(`\nAll ${files.length} SVG cards passed validation.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
