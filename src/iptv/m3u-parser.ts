export interface IptvChannel {
  id: string;
  number: number;
  name: string;
  logo: string;
  rawGroup: string;
  category: string;
  url: string;
  language?: string;
}

export interface IptvCategory {
  id: string;
  name: string;
  icon: string;
  count: number;
}

export const CATEGORY_DEFINITIONS: Record<string, { name: string; icon: string; order: number }> = {
  all: { name: 'Alle Sender (All Channels)', icon: '📺', order: 1 },
  favorites: { name: 'Favoriten', icon: '⭐', order: 2 },
  recent: { name: 'Zuletzt gesehen', icon: '🕒', order: 3 },
  Vollprogramm: { name: 'Vollprogramm & Allgemein', icon: '📡', order: 10 },
  Nachrichten: { name: 'Nachrichten & Info', icon: '📰', order: 11 },
  Regional: { name: 'Regional & DACH', icon: '🏛️', order: 12 },
  FilmeSerien: { name: 'Filme & Serien', icon: '🎬', order: 13 },
  Unterhaltung: { name: 'Unterhaltung & Lifestyle', icon: '🎭', order: 14 },
  Sport: { name: 'Sport & Action', icon: '⚽', order: 15 },
  DokuWissen: { name: 'Doku, Kultur & Wissen', icon: '🌍', order: 16 },
  Kinder: { name: 'Kinder & Familie', icon: '🧸', order: 17 },
  Musik: { name: 'Musik & Radio-TV', icon: '🎵', order: 18 },
  WirtschaftWetter: { name: 'Wirtschaft, Reise & Wetter', icon: '☀️', order: 19 },
  International: { name: 'International & Kultur', icon: '🌐', order: 20 },
  Adult: { name: 'Adult / Erotik (18+)', icon: '🔞', order: 21 },
  Sonstige: { name: 'Weitere Sender', icon: '📂', order: 99 },
};

/**
 * Ordnet rohe group-title Werte (aus iptv-org oder benutzerdefinierten M3U-Listen)
 * sowie Kanalnamen einer klaren, einheitlichen TV-Kategorie zu.
 */
export function normalizeCategory(rawGroup: string, channelName: string = ''): string {
  const g = rawGroup.toLowerCase().trim();
  const n = channelName.toLowerCase().trim();

  // 1. Prüfung anhand des Kanalnamens für bekannte Dritte Programme / Regionalsender
  if (
    /\b(wdr|ndr|br fernsehen|mdr|swr|hr-fernsehen|rbb|sr fernsehen|radio bremen|tv berlin|münchen tv|hamburg 1|baden tv|rheinmain|oberpfalz|niederbayern|franken|augsburg|allgäu)\b/i.test(
      n
    ) ||
    /regional|lokal/i.test(g)
  ) {
    return 'Regional';
  }

  // 2. Nachrichten & Politik (mit negativem Lookahead für "Welt der Wunder")
  if (
    /news|nachrichten|info|politik|legislative|parliament/i.test(g) ||
    /\b(tagesschau|phoenix|zdfinfo|welt(?!\s+der\s+wunder)|n-tv|ntv|euronews|dw|deutsche welle|cnn|bbc news|al jazeera|france 24|bloomberg|cnbc)\b/i.test(
      n
    )
  ) {
    return 'Nachrichten';
  }

  // 3. Sport
  if (
    /sport|auto|motor|outdoor|fight|racing|football|soccer/i.test(g) ||
    /\b(sport|red bull|df1|more than sports|auto motor|esports)\b/i.test(n)
  ) {
    return 'Sport';
  }

  // 4. Kinder & Familie
  if (
    /kids|kinder|animation|family|cartoon/i.test(g) ||
    /\b(kika|super rtl|toggo|nick|cartoon|disney|fix\s*&\s*foxi|ric|junior)\b/i.test(n)
  ) {
    return 'Kinder';
  }

  // 5. Doku, Kultur & Wissen (vor FilmeSerien prüfen, damit z.B. "Kabel Eins Doku" oder "Welt der Wunder" hier landen)
  if (
    /documentary|doku|science|education|history|nature|culture|kultur|wissen/i.test(g) ||
    /\b(arte|3sat|ard-alpha|ard alpha|nasa|terra x|welt der wunder|doku|nat geo|discovery|geo)\b/i.test(n)
  ) {
    return 'DokuWissen';
  }

  // 6. Filme & Serien
  if (
    /movie|film|series|serien|cinema|classic|kino/i.test(g) ||
    /\b(zdfneo|one|tele 5|servustv|kabel eins|prosieben|sat\.1|rtl|vox|nitro|sixx|film|kino|movies?|series?|cinema|cine|paramount|classic movies)\b/i.test(
      n
    )
  ) {
    return 'FilmeSerien';
  }

  // 7. Musik
  if (
    /music|musik|concert|radio|dance|pop|rock|hit/i.test(g) ||
    /\b(deluxe music|mtv|vevo|schlager|musik|music|clubbing|gotv|stingray)\b/i.test(n)
  ) {
    return 'Musik';
  }

  // 8. Unterhaltung & Lifestyle
  if (/entertainment|unterhaltung|comedy|lifestyle|cooking|food|fashion|gaming|relax/i.test(g)) {
    return 'Unterhaltung';
  }

  // 9. Wirtschaft, Reise, Wetter, Shopping
  if (
    /business|weather|wetter|travel|reise|shop|teleshopping/i.test(g) ||
    /\b(qvc|hse|sonnenklar|wetter|channel21|1-2-3\.tv)\b/i.test(n)
  ) {
    return 'WirtschaftWetter';
  }

  // 10. Religion / International
  if (/religious|religion|international/i.test(g) || /\b(bibel tv|k-tv|ewtn|hope tv)\b/i.test(n)) {
    return 'International';
  }

  // 11. Adult & Erotik (18+)
  if (
    /adult|xxx|\+18|18\+|erotic|erotik|nsfw|porn|hentai|sex|cams?/i.test(g) ||
    /\b(playboy|venus|redtraffic|mycamtv|brazzers|hustler|penthouse|dorcel|redlight|sextation|sexdolls|adultiptv|dusk|juice|sextreme|privatex|xxx|adult[os]?|erotik|erotic|cams?|blowjob|milf|gangbang|fetish|threesome|lesbian|hardcore|cuckold|squirt)\b|(\+18|18\+)/i.test(
      n
    )
  ) {
    return 'Adult';
  }

  // 12. Vollprogramm / General / Public
  if (/general|vollprogramm|public|allgemein|öffentlich/i.test(g) || /\b(das erste|ard|zdf|orf|srf)\b/i.test(n)) {
    return 'Vollprogramm';
  }

  if (!g || g === 'undefined' || g === 'unsorted') {
    return 'Vollprogramm';
  }

  return 'Sonstige';
}

function extractAttribute(extinfLine: string, attrName: string): string {
  const regex = new RegExp(`${attrName}="([^"]*)"`, 'i');
  const match = extinfLine.match(regex);
  return match ? match[1].trim() : '';
}

/**
 * Parst einen M3U/M3U8-Text in ein Array kategorisierter IptvChannel-Objekte.
 * Ignoriert ungültige Einträge oder nicht-HTTP(S) URLs sicher.
 */
export function parseM3uPlaylist(m3uContent: string): IptvChannel[] {
  if (!m3uContent || typeof m3uContent !== 'string') {
    return [];
  }

  const lines = m3uContent.split(/\r?\n/);
  const channels: IptvChannel[] = [];
  const seenUrls = new Set<string>();

  let pendingMeta: {
    id: string;
    name: string;
    logo: string;
    rawGroup: string;
    language: string;
  } | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const commaIndex = line.lastIndexOf(',');
      const rawName = commaIndex !== -1 ? line.slice(commaIndex + 1).trim() : 'Unbekannter Sender';
      // Bereinige optionale Status-Tags wie [Geo-blocked] sowie Auflösungs-Klammern wie (720p) oder (1080p)
      const cleanName =
        rawName
          .replace(/\s*\[[^\]]*\]\s*/g, ' ')
          .replace(/\s*\(\d{3,4}[pi]\)\s*/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim() || 'Unbekannter Sender';

      const logo = extractAttribute(line, 'tvg-logo');
      const rawGroup = extractAttribute(line, 'group-title');
      const tvgId = extractAttribute(line, 'tvg-id');
      const language = extractAttribute(line, 'tvg-language');

      pendingMeta = {
        id:
          tvgId ||
          cleanName
            .toLowerCase()
            .replace(/[^a-z0-9\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF\u0590-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF\u4E00-\u9FFF]+/g, '-'),
        name: cleanName,
        logo: /^https?:\/\//i.test(logo) ? logo : '',
        rawGroup,
        language,
      };
      continue;
    }

    // Überspringe andere Kommentar-/Direktiv-Zeilen (wie #EXTVLCOPT oder #EXTGRP)
    if (line.startsWith('#')) {
      if (line.startsWith('#EXTGRP:') && pendingMeta && !pendingMeta.rawGroup) {
        pendingMeta.rawGroup = line.replace('#EXTGRP:', '').trim();
      }
      continue;
    }

    // Prüfe auf valide Stream-URL (http:// oder https://)
    if (/^https?:\/\/\S+/i.test(line) && pendingMeta) {
      const normalizedUrl = line.trim();
      if (!seenUrls.has(normalizedUrl)) {
        seenUrls.add(normalizedUrl);
        const category = normalizeCategory(pendingMeta.rawGroup, pendingMeta.name);
        const number = channels.length + 1;

        channels.push({
          id: `${pendingMeta.id}-${number}`,
          number,
          name: pendingMeta.name,
          logo: pendingMeta.logo,
          rawGroup: pendingMeta.rawGroup || 'Allgemein',
          category,
          url: normalizedUrl,
          language: pendingMeta.language || undefined,
        });
      }
      pendingMeta = null;
    }
  }

  return channels;
}

/**
 * Führt mehrere Senderlisten zusammen und nummeriert sie ohne Duplikate neu durch.
 * Unterstützt alle Unicode-Schriftsysteme (Lateinisch, Umlaute, Kyrillisch, Arabisch etc.).
 */
export function mergeChannels(...channelLists: IptvChannel[][]): IptvChannel[] {
  const merged: IptvChannel[] = [];
  const seenUrls = new Set<string>();
  const seenNames = new Set<string>();

  for (const list of channelLists) {
    for (const ch of list) {
      const nameKey = ch.name
        .toLowerCase()
        .replace(/[^a-z0-9\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF\u0590-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF\u4E00-\u9FFF]/g, '');
      if (seenUrls.has(ch.url) || (nameKey && seenNames.has(nameKey))) {
        continue;
      }
      seenUrls.add(ch.url);
      if (nameKey) seenNames.add(nameKey);
      merged.push({
        ...ch,
        number: merged.length + 1,
      });
    }
  }

  return merged;
}

/**
 * Erzeugt die sortierte Kategorien-Liste inklusive Zähler für Sidebar & Filterung.
 */
export function buildCategories(
  channels: IptvChannel[],
  favoriteIds: Set<string>,
  recentIds: string[],
  excludedUrls?: Set<string>
): IptvCategory[] {
  const visibleChannels =
    excludedUrls && excludedUrls.size > 0
      ? channels.filter((c) => !excludedUrls.has(c.url))
      : channels;

  const counts = new Map<string, number>();

  for (const ch of visibleChannels) {
    counts.set(ch.category, (counts.get(ch.category) ?? 0) + 1);
  }

  const favCount = visibleChannels.filter((c) => favoriteIds.has(c.url) || favoriteIds.has(c.id)).length;
  const recentSet = new Set(recentIds);
  const recentCount = visibleChannels.filter((c) => recentSet.has(c.url) || recentSet.has(c.id)).length;

  const categories: IptvCategory[] = [
    {
      id: 'all',
      name: CATEGORY_DEFINITIONS.all.name,
      icon: CATEGORY_DEFINITIONS.all.icon,
      count: visibleChannels.length,
    },
    {
      id: 'favorites',
      name: CATEGORY_DEFINITIONS.favorites.name,
      icon: CATEGORY_DEFINITIONS.favorites.icon,
      count: favCount,
    },
    {
      id: 'recent',
      name: CATEGORY_DEFINITIONS.recent.name,
      icon: CATEGORY_DEFINITIONS.recent.icon,
      count: recentCount,
    },
  ];

  const dynamicIds = Array.from(counts.keys()).sort((a, b) => {
    const orderA = CATEGORY_DEFINITIONS[a]?.order ?? 50;
    const orderB = CATEGORY_DEFINITIONS[b]?.order ?? 50;
    return orderA - orderB;
  });

  for (const catId of dynamicIds) {
    const count = counts.get(catId) ?? 0;
    if (count === 0) continue;
    const def = CATEGORY_DEFINITIONS[catId] ?? { name: catId, icon: '📁', order: 50 };
    categories.push({
      id: catId,
      name: def.name,
      icon: def.icon,
      count,
    });
  }

  return categories;
}

/**
 * Filtert die Senderliste anhand der gewählten Kategorie und eines optionalen Suchbegriffs.
 */
export function filterChannels(
  channels: IptvChannel[],
  categoryId: string,
  searchQuery: string,
  favoriteUrls: Set<string>,
  recentUrls: string[],
  excludedUrls?: Set<string>
): IptvChannel[] {
  const activePool =
    excludedUrls && excludedUrls.size > 0
      ? channels.filter((c) => !excludedUrls.has(c.url))
      : channels;

  let base: IptvChannel[];

  if (categoryId === 'all') {
    base = activePool;
  } else if (categoryId === 'favorites') {
    base = activePool.filter((c) => favoriteUrls.has(c.url) || favoriteUrls.has(c.id));
  } else if (categoryId === 'recent') {
    const byKey = new Map<string, IptvChannel>();
    for (const c of activePool) {
      byKey.set(c.url, c);
      byKey.set(c.id, c);
    }
    base = recentUrls.map((u) => byKey.get(u)).filter((c): c is IptvChannel => Boolean(c));
  } else {
    base = activePool.filter((c) => c.category === categoryId);
  }

  const q = searchQuery.trim().toLowerCase();
  if (!q) {
    return base;
  }

  return base.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.rawGroup.toLowerCase().includes(q) ||
      String(c.number) === q
  );
}
