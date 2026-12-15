import { buildEmbeddedFontCss } from './font.mjs';
import { getIconSvg } from './icons.mjs';
import { textToPixelGrid } from './pixel-font.mjs';
import {
  buildSevenShades,
  computeStreaks,
  escapeXml,
  shortHash,
  wrapText,
} from './utils.mjs';

const CYCLE = '12s';

async function wrapCard({ width, height, theme, title, extraCss, body, textUsed }) {
  const fontCss = await buildEmbeddedFontCss(textUsed + title);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <style>
${fontCss}
    svg {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .card-bg {
      fill: ${theme.card};
      stroke: ${theme.border};
      stroke-width: 1.5;
    }
    .t-primary { fill: ${theme.text}; }
    .t-secondary { fill: ${theme.secondary}; }
    .t-accent { fill: ${theme.squares[3]}; }
    .badge-bg { fill: ${theme.squares[0]}; stroke: ${theme.border}; stroke-width: 1; }
${extraCss}
    @media (prefers-reduced-motion: reduce) {
      * {
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
  <rect class="card-bg" x="1" y="1" width="${width - 2}" height="${height - 2}" rx="12" ry="12"/>
${body}
</svg>
`;
}

function sampleBadge(theme, x, y) {
  return `
  <g transform="translate(${x}, ${y})">
    <rect class="badge-bg" x="0" y="0" width="96" height="22" rx="6"/>
    <text x="48" y="15" text-anchor="middle" font-size="10.5" font-weight="700" class="t-secondary">Sample data</text>
  </g>`;
}

/**
 * 1. Header Card (1280x420)
 */
export async function renderHeaderCard({ config, faceGrid, mode, theme }) {
  const width = 1280;
  const height = 420;
  const shades = buildSevenShades(theme.squares);

  // Left: 40x40 face grid
  const faceSize = 40;
  const cell = 7;
  const step = 8.5;
  const faceX = 40;
  const faceY = 40;

  let faceRects = '';
  for (let r = 0; r < faceSize; r++) {
    for (let c = 0; c < faceSize; c++) {
      const level = faceGrid[r][c];
      const fill =
        level === 0
          ? theme.squares[0]
          : mode === 'light'
            ? shades[7 - level]
            : shades[level - 1];
      const x = (faceX + c * step).toFixed(1);
      const y = (faceY + r * step).toFixed(1);
      // Ripple delay from top-left to bottom-right
      const delay = (((r + c) / (faceSize * 2)) * 1.4).toFixed(2);
      const cls = level === 0 ? 'f-bg' : 'f-px';
      faceRects += `    <rect class="${cls}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.5" fill="${fill}" style="animation-delay:${delay}s"/>\n`;
    }
  }

  // Right: 5x7 pixel font name on a contribution-style grid
  const { grid, rows, cols } = textToPixelGrid(config.name, 2, 2);
  const availW = 770;
  const pStep = Math.min(10.5, availW / cols);
  const pCell = +(pStep * 0.82).toFixed(2);
  const gridW = cols * pStep;
  const gridX = Math.round(430 + (availW - gridW) / 2);
  const gridY = 64;

  let nameRects = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isName = grid[r][c];
      const x = (gridX + c * pStep).toFixed(1);
      const y = (gridY + r * pStep).toFixed(1);
      // Deterministic pseudo-random shade for background contribution graph
      const hash = ((r * 73 + c * 37 + 13) % 10);
      const bgShade = hash < 6 ? theme.squares[0] : hash < 9 ? theme.squares[1] : theme.squares[2];

      if (isName) {
        const colDelay = ((c / cols) * 1.3).toFixed(2);
        const sweepDelay = (2.2 + (c / cols) * 1.0).toFixed(2);
        nameRects += `    <rect class="n-bg" x="${x}" y="${y}" width="${pCell}" height="${pCell}" rx="1.8" fill="${bgShade}"/>\n`;
        nameRects += `    <rect class="n-lit" x="${x}" y="${y}" width="${pCell}" height="${pCell}" rx="1.8" fill="${theme.squares[4]}" style="animation-delay:${colDelay}s"/>\n`;
        nameRects += `    <rect class="n-sweep" x="${x}" y="${y}" width="${pCell}" height="${pCell}" rx="1.8" fill="#ffffff" style="animation-delay:${sweepDelay}s"/>\n`;
      } else {
        const d = (((r + c) / (rows + cols)) * 0.9).toFixed(2);
        nameRects += `    <rect class="f-bg" x="${x}" y="${y}" width="${pCell}" height="${pCell}" rx="1.8" fill="${bgShade}" style="animation-delay:${d}s"/>\n`;
      }
    }
  }

  const pinIcon = getIconSvg('pin', theme.squares[3], 18);
  const roleText = config.role;
  const locText = config.location;
  const handleText = `@${config.username}`;

  const extraCss = `
    .f-px {
      transform-box: fill-box;
      transform-origin: center;
      animation: sqPop ${CYCLE} ease-in-out infinite;
    }
    .f-bg {
      animation: bgFade ${CYCLE} ease-in-out infinite;
    }
    .n-lit {
      transform-box: fill-box;
      transform-origin: center;
      animation: nameLit ${CYCLE} ease-in-out infinite;
    }
    .n-sweep {
      opacity: 0;
      animation: lightSweep ${CYCLE} ease-in-out infinite;
    }
    .h-meta {
      animation: metaIn ${CYCLE} ease-in-out infinite;
    }
    @keyframes sqPop {
      0%, 2% { opacity: 0.12; transform: scale(0.45); }
      14%, 84% { opacity: 1; transform: scale(1); }
      92%, 100% { opacity: 0.12; transform: scale(0.45); }
    }
    @keyframes bgFade {
      0%, 2% { opacity: 0.25; }
      14%, 84% { opacity: 1; }
      92%, 100% { opacity: 0.25; }
    }
    @keyframes nameLit {
      0%, 4% { opacity: 0; transform: scale(0.5); }
      14%, 84% { opacity: 1; transform: scale(1); }
      92%, 100% { opacity: 0; transform: scale(0.5); }
    }
    @keyframes lightSweep {
      0%, 10% { opacity: 0; }
      14% { opacity: 0.55; }
      20%, 100% { opacity: 0; }
    }
    @keyframes metaIn {
      0%, 6% { opacity: 0; transform: translateY(6px); }
      18%, 84% { opacity: 1; transform: translateY(0); }
      92%, 100% { opacity: 0; transform: translateY(6px); }
    }
  `;

  const body = `
  <!-- 40x40 Face Grid -->
  <g>
${faceRects}  </g>
  <!-- Name Pixel Grid -->
  <g>
${nameRects}  </g>
  <!-- Role & Location -->
  <g class="h-meta">
    <text x="${gridX}" y="242" font-size="20" font-weight="700" class="t-primary">${escapeXml(roleText)}</text>
    <g transform="translate(${gridX}, 272)">
      ${pinIcon}
      <text x="26" y="15" font-size="16" class="t-secondary">${escapeXml(locText)}</text>
    </g>
    <rect class="badge-bg" x="${gridX}" y="324" width="${handleText.length * 10 + 28}" height="32" rx="8"/>
    <text x="${gridX + 14}" y="345" font-size="14" font-weight="700" class="t-accent">${escapeXml(handleText)}</text>
  </g>
`;

  return wrapCard({
    width,
    height,
    theme,
    title: `${config.name} (${handleText}) — ${roleText}`,
    extraCss,
    body,
    textUsed: roleText + locText + handleText + config.name,
  });
}

/**
 * 2. About Card (1280x290) — git log --graph
 */
export async function renderAboutCard({ config, theme }) {
  const width = 1280;
  const height = 290;
  const commits = config.about.slice(0, 4);

  const startX = 64;
  const startY = 86;
  const rowGap = 48;
  const lineH = rowGap * Math.max(0, commits.length - 1);

  let rowsSvg = '';
  let textUsed = '$ git log --graph --oneline (HEAD -> main) ';

  commits.forEach((item, idx) => {
    const y = startY + idx * rowGap;
    const hash = shortHash(`${item.message}|${item.date}`);
    const isHead = idx === 0;
    const delay = (0.2 + idx * 0.32).toFixed(2);
    const msgX = isHead ? 334 : 194;
    textUsed += hash + item.message + item.date;

    rowsSvg += `
    <g class="commit-row" style="animation-delay:${delay}s">
      <rect x="${startX - 7}" y="${y - 7}" width="14" height="14" rx="3" fill="${isHead ? theme.squares[4] : theme.squares[2]}" stroke="${theme.card}" stroke-width="2"/>
      <text x="94" y="${y + 5}" font-size="14" font-weight="700" class="t-accent">${hash}</text>
      ${isHead ? `<rect class="badge-bg" x="172" y="${y - 12}" width="144" height="22" rx="5"/><text x="244" y="${y + 3}" text-anchor="middle" font-size="12" font-weight="700" class="t-accent">(HEAD -&gt; main)</text>` : ''}
      <text x="${msgX}" y="${y + 5}" font-size="15" class="t-primary">${escapeXml(item.message)}</text>
      <text x="1232" y="${y + 5}" text-anchor="end" font-size="13" class="t-secondary">${escapeXml(item.date)}</text>
    </g>`;
  });

  const extraCss = `
    .branch-line {
      stroke-dasharray: ${lineH};
      stroke-dashoffset: 0;
      animation: drawBranch ${CYCLE} ease-in-out infinite;
    }
    .commit-row {
      animation: commitIn ${CYCLE} ease-in-out infinite;
    }
    @keyframes drawBranch {
      0%, 2% { stroke-dashoffset: ${lineH}; }
      18%, 86% { stroke-dashoffset: 0; }
      93%, 100% { stroke-dashoffset: ${lineH}; }
    }
    @keyframes commitIn {
      0%, 2% { opacity: 0; transform: translateX(-8px); }
      12%, 86% { opacity: 1; transform: translateX(0); }
      93%, 100% { opacity: 0; transform: translateX(-8px); }
    }
  `;

  const body = `
  <text x="40" y="42" font-size="14" font-weight="700" class="t-secondary">$ git log --graph --oneline</text>
  <line class="branch-line" x1="${startX}" y1="${startY}" x2="${startX}" y2="${startY + lineH}" stroke="${theme.squares[2]}" stroke-width="3" stroke-linecap="round"/>
  ${rowsSvg}
`;

  return wrapCard({
    width,
    height,
    theme,
    title: 'About — git log',
    extraCss,
    body,
    textUsed,
  });
}

/**
 * 3. Stack Card (1280x320) — 8 square tiles per row, flipping in one by one
 */
export async function renderStackCard({ config, theme }) {
  const width = 1280;
  const height = 320;
  const items = config.stack.slice(0, 16);

  const cols = 8;
  const tileW = 132;
  const tileH = 104;
  const gap = 16;
  const startX = Math.round((width - (cols * tileW + (cols - 1) * gap)) / 2);
  const startY = 74;

  let tilesSvg = '';
  let textUsed = `stack ${items.length} tools `;

  items.forEach((item, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = startX + c * (tileW + gap);
    const y = startY + r * (tileH + gap);
    const delay = (idx * 0.09).toFixed(2);
    const iconSvg = getIconSvg(item.icon, theme.text, 34);
    textUsed += item.name;

    tilesSvg += `
    <g class="stack-tile" style="animation-delay:${delay}s">
      <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
      <g transform="translate(${x + (tileW - 34) / 2}, ${y + 20})">
        ${iconSvg}
      </g>
      <text x="${x + tileW / 2}" y="${y + 82}" text-anchor="middle" font-size="12" font-weight="700" class="t-primary">${escapeXml(item.name)}</text>
    </g>`;
  });

  const extraCss = `
    .stack-tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: tileFlip ${CYCLE} ease-in-out infinite;
    }
    @keyframes tileFlip {
      0%, 2% { opacity: 0; transform: scaleX(0.05) scaleY(0.92); }
      12%, 86% { opacity: 1; transform: scaleX(1) scaleY(1); }
      93%, 100% { opacity: 0; transform: scaleX(0.05) scaleY(0.92); }
    }
  `;

  const body = `
  <text x="40" y="44" font-size="15" font-weight="700" class="t-secondary">stack</text>
  <text x="1240" y="44" text-anchor="end" font-size="13" class="t-secondary">${items.length} tools</text>
  ${tilesSvg}
`;

  return wrapCard({
    width,
    height,
    theme,
    title: 'Tech Stack',
    extraCss,
    body,
    textUsed,
  });
}

/**
 * 4. Stats Card (630x340, half width) — stacked block towers on log scale
 */
export async function renderStatsCard({ data, theme }) {
  const width = 630;
  const height = 340;
  const metrics = [
    { label: 'commits', value: data.stats.commits },
    { label: 'prs', value: data.stats.prs },
    { label: 'issues', value: data.stats.issues },
    { label: 'stars', value: data.stats.stars },
    { label: 'repos', value: data.stats.repos },
  ];

  const maxBlocks = 11;
  const maxVal = Math.max(10, ...metrics.map((m) => m.value));
  const colW = 72;
  const colGap = 34;
  const startX = Math.round((width - (metrics.length * colW + (metrics.length - 1) * colGap)) / 2);
  const baseY = 282;
  const blockH = 14;
  const blockGap = 4;
  const stepY = blockH + blockGap;

  let towersSvg = '';
  let textUsed = 'github stats Sample data ';

  metrics.forEach((m, colIdx) => {
    const x = startX + colIdx * (colW + colGap);
    const valStr = String(m.value);
    textUsed += m.label + valStr;

    const litBlocks =
      m.value <= 0
        ? 0
        : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / Math.log10(maxVal + 1)) * maxBlocks)));

    // Draw subtle empty slots + lit dropping blocks
    for (let b = 0; b < maxBlocks; b++) {
      const by = baseY - (b + 1) * stepY;
      towersSvg += `<rect x="${x}" y="${by}" width="${colW}" height="${blockH}" rx="3" fill="${theme.squares[0]}" opacity="0.45"/>`;
      if (b < litBlocks) {
        const shadeIdx = Math.min(4, 1 + Math.floor((b / maxBlocks) * 4));
        const delay = (colIdx * 0.14 + b * 0.07).toFixed(2);
        towersSvg += `<rect class="drop-block" x="${x}" y="${by}" width="${colW}" height="${blockH}" rx="3" fill="${theme.squares[shadeIdx]}" style="animation-delay:${delay}s"/>`;
      }
    }

    const topY = baseY - Math.max(1, litBlocks) * stepY - 10;
    const numDelay = (colIdx * 0.14 + litBlocks * 0.07).toFixed(2);
    towersSvg += `<text class="tower-num" x="${x + colW / 2}" y="${topY}" text-anchor="middle" font-size="16" font-weight="700" style="animation-delay:${numDelay}s">${valStr}</text>`;
    towersSvg += `<text x="${x + colW / 2}" y="306" text-anchor="middle" font-size="13" class="t-secondary">${m.label}</text>`;
  });

  const extraCss = `
    .drop-block {
      transform-box: fill-box;
      transform-origin: center;
      animation: blockDrop ${CYCLE} cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    .tower-num {
      fill: ${theme.text};
      animation: numFade ${CYCLE} ease-in-out infinite;
    }
    @keyframes blockDrop {
      0%, 2% { opacity: 0; transform: translateY(-28px) scale(0.85); }
      12%, 86% { opacity: 1; transform: translateY(0) scale(1); }
      93%, 100% { opacity: 0; transform: translateY(-28px) scale(0.85); }
    }
    @keyframes numFade {
      0%, 5% { opacity: 0; }
      14%, 86% { opacity: 1; }
      93%, 100% { opacity: 0; }
    }
  `;

  const body = `
  <text x="32" y="40" font-size="15" font-weight="700" class="t-secondary">github stats</text>
  ${data.isSample ? sampleBadge(theme, width - 124, 22) : ''}
  ${towersSvg}
`;

  return wrapCard({
    width,
    height,
    theme,
    title: 'GitHub Stats',
    extraCss,
    body,
    textUsed,
  });
}

/**
 * 5. Languages Card (630x340, half width) — 10x10 percentage grid + legend
 */
export async function renderLanguagesCard({ data, theme }) {
  const width = 630;
  const height = 340;
  const topLangs = data.languages.slice(0, 5);

  // Allocate 100 squares across top languages
  const cells = [];
  const counts = topLangs.map((l) => Math.round(l.percentage));
  const sum = counts.reduce((a, b) => a + b, 0);
  if (counts.length > 0 && sum !== 100) {
    counts[0] = Math.max(0, counts[0] + (100 - sum));
  }

  topLangs.forEach((lang, idx) => {
    for (let k = 0; k < counts[idx] && cells.length < 100; k++) {
      cells.push(lang.color);
    }
  });
  while (cells.length < 100) {
    cells.push(theme.squares[0]);
  }

  const gridX = 34;
  const gridY = 66;
  const sq = 20;
  const gap = 4;

  let gridSvg = '';
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gridX + c * (sq + gap);
    const y = gridY + r * (sq + gap);
    const delay = (i * 0.016).toFixed(2);
    gridSvg += `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${theme.squares[0]}" opacity="0.45"/>`;
    gridSvg += `<rect class="lang-sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${cells[i]}" style="animation-delay:${delay}s"/>`;
  }

  let legendSvg = '';
  let textUsed = 'languages Sample data ';
  topLangs.forEach((lang, idx) => {
    const ly = 84 + idx * 44;
    const pct = `${Math.round(lang.percentage)}%`;
    textUsed += lang.name + pct;
    legendSvg += `
    <g transform="translate(310, ${ly})">
      <rect x="0" y="0" width="16" height="16" rx="4" fill="${lang.color}"/>
      <text x="26" y="13" font-size="14" font-weight="700" class="t-primary">${escapeXml(lang.name)}</text>
      <text x="286" y="13" text-anchor="end" font-size="13" class="t-secondary">${pct}</text>
    </g>`;
  });

  const extraCss = `
    .lang-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: langPop ${CYCLE} ease-in-out infinite;
    }
    @keyframes langPop {
      0%, 2% { opacity: 0; transform: scale(0.3); }
      10%, 86% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.3); }
    }
  `;

  const body = `
  <text x="32" y="40" font-size="15" font-weight="700" class="t-secondary">languages</text>
  ${data.isSample ? sampleBadge(theme, width - 124, 22) : ''}
  ${gridSvg}
  ${legendSvg}
`;

  return wrapCard({
    width,
    height,
    theme,
    title: 'Top Languages',
    extraCss,
    body,
    textUsed,
  });
}

/**
 * 6. Streak Card (1280x320, full width) — full year graph + longest streak highlight + stats
 */
export async function renderStreakCard({ data, theme }) {
  const width = 1280;
  const height = 320;
  const weeks = data.calendar?.weeks ?? [];
  const streaks = computeStreaks(weeks);

  const sq = 11.5;
  const step = 14.5;
  const graphX = 40;
  const graphY = 92;

  // Order longest streak dates sequentially for day-by-day lighting
  const orderedStreakDates = Array.from(streaks.longest.dates);
  const streakIndexMap = new Map(orderedStreakDates.map((d, i) => [d, i]));

  let graphSvg = '';
  weeks.slice(-53).forEach((w, wIdx) => {
    for (const day of w.contributionDays || []) {
      const x = (graphX + wIdx * step).toFixed(1);
      const y = (graphY + day.weekday * step).toFixed(1);
      const c = day.contributionCount;
      const lvl = c === 0 ? 0 : c <= 2 ? 1 : c <= 5 ? 2 : c <= 8 ? 3 : 4;
      const baseDelay = ((wIdx / 53) * 1.1).toFixed(2);
      graphSvg += `<rect class="cal-sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${theme.squares[lvl]}" style="animation-delay:${baseDelay}s"/>`;

      if (streakIndexMap.has(day.date)) {
        const sIdx = streakIndexMap.get(day.date);
        const sDelay = (1.5 + (sIdx / Math.max(1, orderedStreakDates.length)) * 1.1).toFixed(2);
        graphSvg += `<rect class="streak-lit" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${theme.squares[4]}" stroke="${theme.text}" stroke-width="1.1" style="animation-delay:${sDelay}s"/>`;
      }
    }
  });

  const statsX = 846;
  const statItems = [
    {
      label: 'Total Contributions',
      value: String(streaks.total),
      dates: streaks.rangeLabel,
    },
    {
      label: 'Current Streak',
      value: `${streaks.current.count} days`,
      dates: streaks.current.count > 0 ? `${streaks.current.start} — ${streaks.current.end}` : 'No active streak',
    },
    {
      label: 'Longest Streak',
      value: `${streaks.longest.count} days`,
      dates: streaks.longest.count > 0 ? `${streaks.longest.start} — ${streaks.longest.end}` : '—',
    },
  ];

  let statsSvg = '';
  let textUsed = 'contributions & streak Sample data ';
  statItems.forEach((st, idx) => {
    const sy = 76 + idx * 74;
    textUsed += st.label + st.value + st.dates;
    statsSvg += `
    <g transform="translate(${statsX}, ${sy})">
      <rect x="0" y="0" width="394" height="62" rx="8" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
      <text x="16" y="24" font-size="12" class="t-secondary">${escapeXml(st.label)}</text>
      <text x="16" y="48" font-size="19" font-weight="700" class="t-primary">${escapeXml(st.value)}</text>
      <text x="378" y="47" text-anchor="end" font-size="11.5" class="t-secondary">${escapeXml(st.dates)}</text>
    </g>`;
  });

  const extraCss = `
    .cal-sq {
      animation: calPop ${CYCLE} ease-in-out infinite;
    }
    .streak-lit {
      animation: streakPop ${CYCLE} ease-in-out infinite;
    }
    @keyframes calPop {
      0%, 2% { opacity: 0.15; }
      10%, 86% { opacity: 1; }
      93%, 100% { opacity: 0.15; }
    }
    @keyframes streakPop {
      0%, 10% { opacity: 0; }
      16%, 86% { opacity: 1; }
      93%, 100% { opacity: 0; }
    }
  `;

  const body = `
  <text x="40" y="44" font-size="15" font-weight="700" class="t-secondary">contributions &amp; streak</text>
  ${data.isSample ? sampleBadge(theme, 272, 26) : ''}
  ${graphSvg}
  <text x="40" y="232" font-size="12" class="t-secondary">Highlighted squares show the longest streak day by day</text>
  ${statsSvg}
`;

  return wrapCard({
    width,
    height,
    theme,
    title: 'Contributions and Streak',
    extraCss,
    body,
    textUsed,
  });
}

/**
 * 7a. Projects Heading Card (1280x76)
 */
export async function renderProjectsHeadingCard({ config, theme }) {
  const width = 1280;
  const height = 76;
  const count = config.projects.length;
  const titleText = 'projects';
  const subText = `${count} selected repositories`;

  let squaresSvg = '';
  for (let i = 0; i < 6; i++) {
    const shade = theme.squares[Math.min(4, i % 5)];
    const delay = (i * 0.12).toFixed(2);
    squaresSvg += `<rect class="hd-sq" x="${1120 + i * 20}" y="31" width="14" height="14" rx="3" fill="${shade}" style="animation-delay:${delay}s"/>`;
  }

  const extraCss = `
    .hd-sq {
      animation: hdPop ${CYCLE} ease-in-out infinite;
    }
    @keyframes hdPop {
      0%, 2% { opacity: 0.2; transform: scale(0.5); }
      12%, 86% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0.2; transform: scale(0.5); }
    }
  `;

  const body = `
  <text x="40" y="44" font-size="16" font-weight="700" class="t-primary">${titleText}</text>
  <text x="148" y="44" font-size="13" class="t-secondary">${subText}</text>
  ${squaresSvg}
`;

  return wrapCard({
    width,
    height,
    theme,
    title: 'Projects',
    extraCss,
    body,
    textUsed: titleText + subText,
  });
}

/**
 * 7b. Individual Project Card (630x210, half width)
 */
export async function renderProjectCard({ project, index, theme }) {
  const width = 630;
  const height = 210;
  const repoIcon = getIconSvg('repo', theme.squares[3], 20);
  const descLines = wrapText(project.description, 52, 2);

  let tagsSvg = '';
  let tagX = 32;
  let textUsed = project.name + project.description + project.language;

  for (const tag of project.tags.slice(0, 3)) {
    textUsed += tag;
    const tagW = tag.length * 8.2 + 20;
    tagsSvg += `
    <g transform="translate(${tagX}, 158)">
      <rect x="0" y="0" width="${tagW}" height="24" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${tagW / 2}" y="16" text-anchor="middle" font-size="12" class="t-secondary">${escapeXml(tag)}</text>
    </g>`;
    tagX += tagW + 10;
  }

  let accentSquares = '';
  for (let i = 0; i < 4; i++) {
    const delay = (index * 0.15 + i * 0.1).toFixed(2);
    accentSquares += `<rect class="p-sq" x="${532 + i * 18}" y="30" width="12" height="12" rx="2.5" fill="${theme.squares[i + 1]}" style="animation-delay:${delay}s"/>`;
  }

  const extraCss = `
    .p-sq {
      animation: pPop ${CYCLE} ease-in-out infinite;
    }
    .p-body {
      animation: pFade ${CYCLE} ease-in-out infinite;
    }
    @keyframes pPop {
      0%, 2% { opacity: 0.15; transform: scale(0.5); }
      14%, 86% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0.15; transform: scale(0.5); }
    }
    @keyframes pFade {
      0%, 3% { opacity: 0.4; }
      14%, 86% { opacity: 1; }
      93%, 100% { opacity: 0.4; }
    }
  `;

  const body = `
  <g class="p-body">
    <g transform="translate(32, 28)">${repoIcon}</g>
    <text x="62" y="44" font-size="18" font-weight="700" class="t-primary">${escapeXml(project.name)}</text>
    ${accentSquares}
    <text x="32" y="88" font-size="14" class="t-secondary">${escapeXml(descLines[0] || '')}</text>
    ${descLines[1] ? `<text x="32" y="110" font-size="14" class="t-secondary">${escapeXml(descLines[1])}</text>` : ''}
    ${tagsSvg}
    <g transform="translate(598, 174)">
      <rect x="-110" y="-11" width="12" height="12" rx="3" fill="${project.languageColor || theme.squares[3]}"/>
      <text x="-90" y="-1" font-size="13" font-weight="700" class="t-primary">${escapeXml(project.language)}</text>
    </g>
  </g>
`;

  return wrapCard({
    width,
    height,
    theme,
    title: `Project: ${project.name}`,
    extraCss,
    body,
    textUsed,
  });
}

/**
 * 8. Individual Link Button Card (300x88)
 */
export async function renderLinkCard({ link, index, theme }) {
  const width = 300;
  const height = 88;
  const iconSvg = getIconSvg(link.icon, theme.text, 26);

  let dots = '';
  for (let i = 0; i < 3; i++) {
    const delay = (index * 0.12 + i * 0.1).toFixed(2);
    dots += `<rect class="l-sq" x="${254}" y="${22 + i * 16}" width="10" height="10" rx="2.5" fill="${theme.squares[i + 2]}" style="animation-delay:${delay}s"/>`;
  }

  const extraCss = `
    .l-sq {
      animation: lPop ${CYCLE} ease-in-out infinite;
    }
    @keyframes lPop {
      0%, 2% { opacity: 0.15; }
      14%, 86% { opacity: 1; }
      93%, 100% { opacity: 0.15; }
    }
  `;

  const body = `
  <rect x="20" y="20" width="48" height="48" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
  <g transform="translate(31, 31)">${iconSvg}</g>
  <text x="82" y="39" font-size="15" font-weight="700" class="t-primary">${escapeXml(link.label)}</text>
  <text x="82" y="61" font-size="12.5" class="t-secondary">${escapeXml(link.handle)}</text>
  ${dots}
`;

  return wrapCard({
    width,
    height,
    theme,
    title: `${link.label} (${link.handle})`,
    extraCss,
    body,
    textUsed: link.label + link.handle,
  });
}

/**
 * 9. Footer Card (1280x110) — "git push origin main", bar of squares, "Everything up-to-date"
 */
export async function renderFooterCard({ theme }) {
  const width = 1280;
  const height = 110;
  const cmdText = '$ git push origin main';
  const doneText = 'Everything up-to-date';

  const barCount = 28;
  const barX = 360;
  const barY = 46;
  const sq = 16;
  const step = 20;

  let barSvg = '';
  for (let i = 0; i < barCount; i++) {
    const x = barX + i * step;
    const delay = (0.15 + i * 0.06).toFixed(2);
    const shade = theme.squares[Math.min(4, 1 + Math.floor((i / barCount) * 4))];
    barSvg += `<rect x="${x}" y="${barY}" width="${sq}" height="${sq}" rx="3" fill="${theme.squares[0]}"/>`;
    barSvg += `<rect class="ft-sq" x="${x}" y="${barY}" width="${sq}" height="${sq}" rx="3" fill="${shade}" style="animation-delay:${delay}s"/>`;
  }

  const extraCss = `
    .ft-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: ftFill ${CYCLE} ease-in-out infinite;
    }
    .ft-done {
      animation: ftDone ${CYCLE} ease-in-out infinite;
    }
    @keyframes ftFill {
      0%, 2% { opacity: 0; transform: scale(0.4); }
      10%, 86% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes ftDone {
      0%, 14% { opacity: 0; }
      22%, 86% { opacity: 1; }
      93%, 100% { opacity: 0; }
    }
  `;

  const body = `
  <text x="40" y="60" font-size="16" font-weight="700" class="t-primary">${cmdText}</text>
  ${barSvg}
  <text class="ft-done t-accent" x="1240" y="60" text-anchor="end" font-size="15" font-weight="700">${doneText}</text>
`;

  return wrapCard({
    width,
    height,
    theme,
    title: 'Footer — git push origin main',
    extraCss,
    body,
    textUsed: cmdText + doneText,
  });
}
