/**
 * Einheitliches, minimalistisches SVG-Icon-Set (SF-Symbols / Lucide Stil)
 * für 10-Foot Smart-TV Interfaces — komplett offlinefähig ohne externe Fonts.
 */

function svg(body: string, size: number = 18, extraClass: string = ''): string {
  const cls = extraClass ? `tv-icon ${extraClass}` : 'tv-icon';
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export const UI_ICONS = {
  brand: () =>
    svg(
      '<rect x="2.5" y="4.5" width="19" height="13.5" rx="3.2"/><path d="M8.5 21h7"/><polygon points="10.2 8.7 15.2 11.25 10.2 13.8" fill="currentColor" stroke="none"/>',
      20,
      'tv-icon-brand'
    ),
  search: () => svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>', 16),
  starOutline: () =>
    svg(
      '<polygon points="12 3.2 14.8 8.9 21 9.8 16.5 14.2 17.6 20.4 12 17.5 6.4 20.4 7.5 14.2 3 9.8 9.2 8.9 12 3.2"/>',
      17
    ),
  starFilled: () =>
    svg(
      '<polygon points="12 3.2 14.8 8.9 21 9.8 16.5 14.2 17.6 20.4 12 17.5 6.4 20.4 7.5 14.2 3 9.8 9.2 8.9 12 3.2" fill="currentColor"/>',
      17
    ),
  fullscreen: () =>
    svg(
      '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
      16
    ),
  sliders: () =>
    svg(
      '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="11" cy="18" r="2" fill="currentColor"/>',
      16
    ),
  link: (size: number = 17) =>
    svg(
      '<path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11.2 4.7"/><path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 1 0 7.07 7.07l1.63-1.63"/>',
      size
    ),
  empty: () =>
    svg(
      '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 13h5l2 2.5h4L16 13h5"/>',
      34,
      'tv-icon-empty'
    ),
};

export function getCategoryIconSvg(categoryId: string, size: number = 17): string {
  switch (categoryId) {
    case 'all':
      return svg(
        '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
        size
      );
    case 'favorites':
      return svg(
        '<polygon points="12 3.2 14.8 8.9 21 9.8 16.5 14.2 17.6 20.4 12 17.5 6.4 20.4 7.5 14.2 3 9.8 9.2 8.9 12 3.2"/>',
        size
      );
    case 'recent':
      return svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5l3.2 1.8"/>', size);
    case 'Vollprogramm':
      return svg(
        '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1"/>',
        size
      );
    case 'Nachrichten':
      return svg(
        '<path d="M4 5h12v14H4z"/><path d="M16 9h4v8a2 2 0 0 1-2 2h-2"/><path d="M8 9h4"/><path d="M8 13h4"/>',
        size
      );
    case 'Regional':
      return svg(
        '<path d="M12 21s6-5.4 6-10.5a6 6 0 1 0-12 0C6 15.6 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>',
        size
      );
    case 'FilmeSerien':
      return svg(
        '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 4v16"/><path d="M17 4v16"/><path d="M3 9.5h4"/><path d="M3 14.5h4"/><path d="M17 9.5h4"/><path d="M17 14.5h4"/>',
        size
      );
    case 'Unterhaltung':
      return svg(
        '<path d="M12 3l2.2 4.8L19 10l-4.8 2.2L12 17l-2.2-4.8L5 10l4.8-2.2z"/>',
        size
      );
    case 'Sport':
      return svg(
        '<path d="M6 9H4a2 2 0 0 1-2-2V5h4"/><path d="M18 9h2a2 2 0 0 0 2-2V5h-4"/><path d="M6 4h12v5a6 6 0 0 1-12 0V4z"/><path d="M12 15v5"/><path d="M8 20h8"/>',
        size
      );
    case 'DokuWissen':
      return svg(
        '<circle cx="12" cy="12" r="8.5"/><polygon points="15.5 8.5 13.4 13.4 8.5 15.5 10.6 10.6 15.5 8.5"/>',
        size
      );
    case 'Kinder':
      return svg(
        '<circle cx="12" cy="12" r="8.5"/><path d="M8.8 14.3c.8 1.2 2 1.9 3.2 1.9s2.4-.7 3.2-1.9"/><circle cx="9.2" cy="10" r="0.8" fill="currentColor"/><circle cx="14.8" cy="10" r="0.8" fill="currentColor"/>',
        size
      );
    case 'Musik':
      return svg(
        '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
        size
      );
    case 'WirtschaftWetter':
      return svg('<path d="M4 17l5-5 4 3 7-8"/><path d="M15 7h5v5"/>', size);
    case 'International':
      return svg(
        '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5a13 13 0 0 1 0 17"/><path d="M12 3.5a13 13 0 0 0 0 17"/>',
        size
      );
    case 'Adult':
      return svg(
        '<rect x="4" y="10" width="16" height="10" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
        size
      );
    default:
      return svg(
        '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
        size
      );
  }
}

export function getPresetIconSvg(presetId: string, size: number = 15): string {
  switch (presetId) {
    case 'dach-smart':
      return svg(
        '<rect x="2.5" y="5" width="19" height="13" rx="2.5"/><path d="M8.5 21h7"/>',
        size
      );
    case 'all-channels':
    case 'world-categories':
      return getCategoryIconSvg('International', size);
    case 'iran-persian':
      return getCategoryIconSvg('Regional', size);
    case 'movies-cinema':
      return getCategoryIconSvg('FilmeSerien', size);
    case 'de-only':
      return getCategoryIconSvg('Vollprogramm', size);
    case 'world-news-sport':
      return getCategoryIconSvg('Sport', size);
    case 'adult-xxx':
      return getCategoryIconSvg('Adult', size);
    case 'custom':
      return UI_ICONS.link(size);
    default:
      return getCategoryIconSvg('all', size);
  }
}

/**
 * Entfernt führende Emojis / Flaggen-Symbole für eine saubere, einheitliche TV-Typografie.
 * Kompatibel mit Samsung Tizen 4.0+ (Chromium 56, ohne ES2018 \p{...} Property Escapes).
 */
export function stripLeadingSymbols(label: string): string {
  const cleaned = label
    .replace(
      /^(?:[\uD83C-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\uFE0F\u200D\s])+/g,
      ''
    )
    .trim();
  return cleaned || label.trim();
}
