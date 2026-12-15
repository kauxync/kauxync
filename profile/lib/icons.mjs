import * as simpleIcons from 'simple-icons';

const ALIASES = {
  nextjs: 'nextdotjs',
  'next.js': 'nextdotjs',
  nodejs: 'nodedotjs',
  'node.js': 'nodedotjs',
  tailwind: 'tailwindcss',
  tailwindcss: 'tailwindcss',
  css3: 'css',
  postgres: 'postgresql',
  js: 'javascript',
  ts: 'typescript',
};

const LINE_ICONS = {
  mail: `<path d="M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><path d="m22 8-10 6L2 8"/>`,
  email: `<path d="M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><path d="m22 8-10 6L2 8"/>`,
  linkedin: `<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 11v5"/><path d="M8 8v.01"/><path d="M12 16v-5"/><path d="M16 16v-3a2 2 0 0 0-4 0"/>`,
  repo: `<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8"/><path d="M8 11h5"/><path d="M8 15h6"/>`,
  pin: `<path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10Z"/><circle cx="12" cy="11" r="2"/>`,
  code: `<path d="m8 8-4 4 4 4"/><path d="m16 8 4 4-4 4"/><path d="m13 6-2 12"/>`,
};

function toExportKey(slug) {
  const normalized = (ALIASES[slug.toLowerCase()] || slug).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!normalized) return null;
  return 'si' + normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

/**
 * Returns an SVG fragment (inner elements for a 24x24 viewBox) for a given icon slug.
 * Uses simple-icons when available, otherwise falls back to a clean line icon.
 */
export function getIconSvg(slug, color, size = 24) {
  const key = toExportKey(slug);
  const icon = key ? simpleIcons[key] : null;

  if (icon && icon.path) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" aria-hidden="true"><path d="${icon.path}"/></svg>`;
  }

  const lineBody = LINE_ICONS[slug.toLowerCase()] || LINE_ICONS.code;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${lineBody}</svg>`;
}
