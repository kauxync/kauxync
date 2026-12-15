import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  renderAboutCard,
  renderFooterCard,
  renderHeaderCard,
  renderLanguagesCard,
  renderLinkCard,
  renderProjectCard,
  renderProjectsHeadingCard,
  renderStackCard,
  renderStatsCard,
  renderStreakCard,
} from './lib/cards.mjs';
import { buildSampleData } from './lib/sample-data.mjs';
import { escapeXml, extractFaceGrid } from './lib/utils.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DATA_PATH = path.join(ROOT, 'profile', 'data', 'github.json');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');
const README_PATH = path.join(ROOT, 'README.md');

function pictureTag(name, alt, width) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />
  <img alt="${escapeXml(alt)}" src="profile/cards/${name}-light.svg" width="${width}" />
</picture>`;
}

function buildReadme(config) {
  const projectPairs = [];
  for (let i = 0; i < config.projects.length; i += 2) {
    const pair = config.projects.slice(i, i + 2).map((proj, offset) => {
      const idx = i + offset + 1;
      const pic = pictureTag(
        `project-${idx}`,
        `${proj.name}: ${proj.description}`,
        '49%'
      );
      return `<a href="${escapeXml(proj.url)}">\n${pic}\n</a>`;
    });
    projectPairs.push(`<p align="center">\n${pair.join('\n')}\n</p>`);
  }

  const linkRow = config.links
    .map((link, idx) => {
      const pic = pictureTag(
        `link-${idx + 1}`,
        `${link.label} (${link.handle})`,
        '23%'
      );
      return `<a href="${escapeXml(link.url)}">\n${pic}\n</a>`;
    })
    .join('\n');

  return `<div align="center">

${pictureTag('header', `${config.name} — ${config.role}`, '100%')}

${pictureTag('about', `About ${config.name} — git log`, '100%')}

${pictureTag('stack', `Tech stack: ${config.stack.map((s) => s.name).join(', ')}`, '100%')}

<p align="center">
${pictureTag('stats', `${config.name}'s GitHub stats`, '49%')}
${pictureTag('languages', `${config.name}'s top languages`, '49%')}
</p>

${pictureTag('streak', `${config.name}'s GitHub contribution graph and streak`, '100%')}

${pictureTag('projects-heading', 'Selected projects', '100%')}

${projectPairs.join('\n\n')}

<p align="center">
${linkRow}
</p>

${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}

</div>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

  let data;
  try {
    const rawData = await fs.readFile(DATA_PATH, 'utf8');
    data = { ...JSON.parse(rawData), isSample: false };
    console.log('Loaded live GitHub data from profile/data/github.json');
  } catch {
    data = buildSampleData(config.username);
    console.log('No profile/data/github.json found; using sample data.');
  }

  const photoPath = path.resolve(ROOT, config.photo || 'profile/avatar.png');
  const faceGrid = await extractFaceGrid(photoPath, 40);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const jobs = [];
  for (const mode of ['light', 'dark']) {
    const theme = config.theme[mode];
    const writeCard = async (baseName, promise) => {
      const svg = await promise;
      const outPath = path.join(CARDS_DIR, `${baseName}-${mode}.svg`);
      await fs.writeFile(outPath, svg, 'utf8');
    };

    jobs.push(writeCard('header', renderHeaderCard({ config, faceGrid, mode, theme })));
    jobs.push(writeCard('about', renderAboutCard({ config, theme })));
    jobs.push(writeCard('stack', renderStackCard({ config, theme })));
    jobs.push(writeCard('stats', renderStatsCard({ data, theme })));
    jobs.push(writeCard('languages', renderLanguagesCard({ data, theme })));
    jobs.push(writeCard('streak', renderStreakCard({ data, theme })));
    jobs.push(writeCard('projects-heading', renderProjectsHeadingCard({ config, theme })));
    jobs.push(writeCard('footer', renderFooterCard({ theme })));

    config.projects.forEach((project, i) => {
      jobs.push(writeCard(`project-${i + 1}`, renderProjectCard({ project, index: i, theme })));
    });

    config.links.forEach((link, i) => {
      jobs.push(writeCard(`link-${i + 1}`, renderLinkCard({ link, index: i, theme })));
    });
  }

  await Promise.all(jobs);
  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');

  console.log(`Rendered ${jobs.length} SVG cards to profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
