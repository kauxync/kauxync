import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 4321);

function buildHtml(config) {
  const renderSection = (mode) => {
    const isDark = mode === 'dark';
    const bg = isDark ? '#0d1117' : '#ffffff';
    const border = isDark ? '#30363d' : '#d0d7de';
    const fg = isDark ? '#e6edf3' : '#1f2328';
    const projectPairs = [];
    for (let i = 0; i < config.projects.length; i += 2) {
      const pair = config.projects
        .slice(i, i + 2)
        .map(
          (p, off) =>
            `<a href="${p.url}" target="_blank" rel="noreferrer" style="width:49%;display:inline-block;"><img src="/profile/cards/project-${i + off + 1}-${mode}.svg" alt="${p.name}" style="width:100%;display:block;" /></a>`
        )
        .join('');
      projectPairs.push(`<div class="pair">${pair}</div>`);
    }

    const linksRow = config.links
      .map(
        (l, idx) =>
          `<a href="${l.url}" target="_blank" rel="noreferrer" style="width:23%;display:inline-block;"><img src="/profile/cards/link-${idx + 1}-${mode}.svg" alt="${l.label}" style="width:100%;display:block;" /></a>`
      )
      .join('');

    return `
      <section class="readme-box" style="background:${bg};border:1px solid ${border};color:${fg};">
        <div class="badge-bar">${mode.toUpperCase()} MODE — GitHub README width (896px)</div>
        <div class="stack">
          <img src="/profile/cards/header-${mode}.svg" alt="Header" class="full" />
          <img src="/profile/cards/about-${mode}.svg" alt="About" class="full" />
          <img src="/profile/cards/stack-${mode}.svg" alt="Stack" class="full" />
          <div class="pair">
            <img src="/profile/cards/stats-${mode}.svg" alt="Stats" class="half" />
            <img src="/profile/cards/languages-${mode}.svg" alt="Languages" class="half" />
          </div>
          <img src="/profile/cards/streak-${mode}.svg" alt="Streak" class="full" />
          <img src="/profile/cards/projects-heading-${mode}.svg" alt="Projects" class="full" />
          ${projectPairs.join('\n')}
          <div class="links">${linksRow}</div>
          <img src="/profile/cards/footer-${mode}.svg" alt="Footer" class="full" />
        </div>
      </section>`;
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${config.name} (@${config.username}) — Profile Cards Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px 16px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      background: #1a1617;
      color: #f5ece9;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 40px;
    }
    .readme-box {
      width: 100%;
      max-width: 896px;
      border-radius: 10px;
      padding: 24px;
    }
    .badge-bar {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.06em;
      margin-bottom: 16px;
      opacity: 0.75;
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .full { width: 100%; display: block; }
    .pair { display: flex; justify-content: space-between; align-items: flex-start; gap: 2%; }
    .half { width: 49%; display: block; }
    .links { display: flex; justify-content: space-between; align-items: center; gap: 2%; }
  </style>
</head>
<body>
  ${renderSection('light')}
  ${renderSection('dark')}
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/' || urlPath === '/index.html') {
      const config = JSON.parse(
        await fs.readFile(path.join(ROOT, 'profile', 'config.json'), 'utf8')
      );
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(buildHtml(config));
      return;
    }

    if (urlPath.startsWith('/profile/cards/') && urlPath.endsWith('.svg')) {
      const filePath = path.join(ROOT, urlPath);
      const svg = await fs.readFile(filePath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
      res.end(svg);
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    res.writeHead(500);
    res.end(err.message);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview running at http://localhost:${PORT}/`);
});
