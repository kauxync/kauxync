import crypto from 'node:crypto';
import sharp from 'sharp';

export function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

export function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > maxChars - 1 ? last.slice(0, maxChars - 1) + '…' : last + '…';
  }
  return lines;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

function lerpColor(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex([
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]);
}

/**
 * Builds 7 evenly spaced accent shades from the theme's squares[1..4]
 * (index 0 in the card is reserved for empty background squares).
 */
export function buildSevenShades(squares) {
  const stops = squares.slice(1); // 4 active stops from lightest/lowest to fullest
  const shades = [];
  for (let i = 0; i < 7; i++) {
    const pos = (i / 6) * (stops.length - 1);
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const c1 = stops[idx];
    const c2 = stops[Math.min(stops.length - 1, idx + 1)];
    shades.push(lerpColor(c1, c2, frac));
  }
  return shades;
}

/**
 * Reads an image with sharp, crops to the face/attention center at 40x40,
 * detects plain background pixels as level 0 (empty), and quantizes foreground
 * pixels into levels 1..7 (darkest to brightest luminance).
 */
export async function extractFaceGrid(photoPath, size = 40) {
  const { data } = await sharp(photoPath)
    .resize(size, size, { fit: 'cover', position: sharp.strategy.attention })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Sample 2x2 corners to detect plain background luminance
  const cornerIndices = [
    0, 1, size, size + 1,
    size - 2, size - 1, 2 * size - 2, 2 * size - 1,
    (size - 2) * size, (size - 2) * size + 1, (size - 1) * size, (size - 1) * size + 1,
    (size - 1) * size - 2, (size - 1) * size - 1, size * size - 2, size * size - 1,
  ];
  const cornerVals = cornerIndices.map((i) => data[i]);
  const cornerAvg = cornerVals.reduce((s, v) => s + v, 0) / cornerVals.length;
  const cornerSpread = Math.max(...cornerVals) - Math.min(...cornerVals);
  const hasPlainBg = cornerSpread < 28 && (cornerAvg > 215 || cornerAvg < 35);

  const isBg = (val) => {
    if (!hasPlainBg) return false;
    return Math.abs(val - cornerAvg) < 18;
  };

  let minFg = 255;
  let maxFg = 0;
  for (let i = 0; i < data.length; i++) {
    if (!isBg(data[i])) {
      if (data[i] < minFg) minFg = data[i];
      if (data[i] > maxFg) maxFg = data[i];
    }
  }
  if (maxFg <= minFg) {
    minFg = 0;
    maxFg = 255;
  }

  const grid = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) {
      const val = data[r * size + c];
      if (isBg(val)) {
        row.push(0); // empty background square
      } else {
        // 1 = darkest pixel, 7 = brightest pixel
        const norm = (val - minFg) / (maxFg - minFg);
        const level = Math.min(7, Math.max(1, Math.floor(norm * 6.999) + 1));
        row.push(level);
      }
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Computes total contributions, current streak, and longest streak (with dates)
 * from GitHub contributionCalendar weeks.
 */
export function computeStreaks(weeks) {
  const days = [];
  for (const w of weeks) {
    for (const d of w.contributionDays || []) {
      days.push(d);
    }
  }
  if (days.length === 0) {
    return {
      total: 0,
      rangeLabel: '',
      current: { count: 0, start: '', end: '' },
      longest: { count: 0, start: '', end: '', dates: new Set() },
    };
  }

  let total = 0;
  let longestCount = 0;
  let longestStart = '';
  let longestEnd = '';
  let longestDates = new Set();

  let runCount = 0;
  let runStart = '';
  let runDates = [];

  for (const d of days) {
    total += d.contributionCount;
    if (d.contributionCount > 0) {
      if (runCount === 0) runStart = d.date;
      runCount++;
      runDates.push(d.date);
      if (runCount >= longestCount) {
        longestCount = runCount;
        longestStart = runStart;
        longestEnd = d.date;
        longestDates = new Set(runDates);
      }
    } else {
      runCount = 0;
      runStart = '';
      runDates = [];
    }
  }

  // Current streak: count backwards from last day (allow today to be 0 if yesterday > 0)
  let currentCount = 0;
  let currentStart = '';
  let currentEnd = '';
  let idx = days.length - 1;
  if (days[idx].contributionCount === 0 && idx > 0 && days[idx - 1].contributionCount > 0) {
    idx--;
  }
  if (days[idx].contributionCount > 0) {
    currentEnd = days[idx].date;
    while (idx >= 0 && days[idx].contributionCount > 0) {
      currentStart = days[idx].date;
      currentCount++;
      idx--;
    }
  }

  return {
    total,
    rangeLabel: `${days[0].date} — ${days[days.length - 1].date}`,
    current: { count: currentCount, start: currentStart, end: currentEnd },
    longest: { count: longestCount, start: longestStart, end: longestEnd, dates: longestDates },
  };
}
