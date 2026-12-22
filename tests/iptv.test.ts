import { describe, expect, it } from 'vitest';
import {
  buildCategories,
  filterChannels,
  mergeChannels,
  normalizeCategory,
  parseM3uPlaylist,
} from '../src/iptv/m3u-parser';
import { loadChannelsForPreset } from '../src/iptv/playlist-loader';
import {
  BUILTIN_ADULT_STARTER_M3U,
  BUILTIN_IRAN_STARTER_M3U,
  BUILTIN_MOVIES_STARTER_M3U,
  BUILTIN_STARTER_M3U,
} from '../src/iptv/presets';
import {
  createInitialTvState,
  recomputeDerivedData,
  reduceTvAction,
} from '../src/navigation/tv-state';
import { detectPlatform } from '../src/platform/detect';
import { extractDigitFromAction, mapKeyEventToAction } from '../src/platform/input-adapter';
import { HybridTvPlayer } from '../src/platform/player-adapter';
import { computeChannelWindow, escapeHtml } from '../src/ui/tv-renderer';

describe('M3U Parser & Kategorisierung', () => {
  it('parst das eingebaute Starter-M3U fehlerfrei in kategorisierte Sender', () => {
    const channels = parseM3uPlaylist(BUILTIN_STARTER_M3U);
    expect(channels.length).toBeGreaterThanOrEqual(20);

    const ard = channels.find((c) => c.name.includes('Das Erste'));
    expect(ard).toBeDefined();
    expect(ard?.category).toBe('Vollprogramm');
    expect(ard?.url).toMatch(/^https:\/\//);

    const tagesschau = channels.find((c) => c.name.includes('tagesschau24'));
    expect(tagesschau?.category).toBe('Nachrichten');

    const kika = channels.find((c) => c.name.includes('KiKA'));
    expect(kika?.category).toBe('Kinder');

    const wdr = channels.find((c) => c.name.includes('WDR'));
    expect(wdr?.category).toBe('Regional');

    const redBull = channels.find((c) => c.name.includes('Red Bull'));
    expect(redBull?.category).toBe('Sport');
  });

  it('normalisiert rohe englische, deutsche und mehrdeutige Kategorien zuverlässig', () => {
    expect(normalizeCategory('News;Public', 'Some Channel')).toBe('Nachrichten');
    expect(normalizeCategory('Sports', 'Action Channel')).toBe('Sport');
    expect(normalizeCategory('Kids', 'Toon TV')).toBe('Kinder');
    expect(normalizeCategory('Movies', 'Cinema 24')).toBe('FilmeSerien');
    expect(normalizeCategory('Documentary', 'History World')).toBe('DokuWissen');
    expect(normalizeCategory('Music', 'Hit Radio TV')).toBe('Musik');
    expect(normalizeCategory('', 'NDR Fernsehen')).toBe('Regional');

    // Grenzfälle aus dem Prüfbericht
    expect(normalizeCategory('', 'Welt der Wunder')).toBe('DokuWissen');
    expect(normalizeCategory('Documentary', 'Kabel Eins Doku')).toBe('DokuWissen');
    expect(normalizeCategory('', 'DW')).toBe('Nachrichten');
    expect(normalizeCategory('Öffentlich-Rechtlich', 'Test Kanal')).toBe('Vollprogramm');

    // Adult / Erotik (18+) Erkennung
    expect(normalizeCategory('Adult', 'Playboy TV HD')).toBe('Adult');
    expect(normalizeCategory('XXX TV Online', 'PlayboyX Tv')).toBe('Adult');
    expect(normalizeCategory('+18', 'A3BIKINI - USA (+18) | HD')).toBe('Adult');
    expect(normalizeCategory('', 'XXX MILF')).toBe('Adult');
    expect(normalizeCategory('', 'Brazzers TV')).toBe('Adult');
    expect(normalizeCategory('', 'MyCamTV Young Girls')).toBe('Adult');

    // Filme & Serien Erkennung
    expect(normalizeCategory('VOD Movies', 'Action Cinema')).toBe('FilmeSerien');
    expect(normalizeCategory('', 'Paramount Movie Channel')).toBe('FilmeSerien');
    expect(normalizeCategory('', 'Classic Movies HD')).toBe('FilmeSerien');
    expect(normalizeCategory('', 'Pluto TV Horror Cinema')).toBe('FilmeSerien');
  });

  it('parst das eingebaute Movies-Starter-M3U fehlerfrei mit Kategorie FilmeSerien', () => {
    const channels = parseM3uPlaylist(BUILTIN_MOVIES_STARTER_M3U);
    expect(channels.length).toBeGreaterThanOrEqual(15);
    expect(channels.every((c) => c.category === 'FilmeSerien')).toBe(true);
    expect(channels.every((c) => /^https?:\/\//.test(c.url))).toBe(true);
  });

  it('lädt das movies-cinema Preset mit Offline-Fallback bei Netzwerkfehlern', async () => {
    const failingFetch = async () => {
      throw new Error('Network unreachable');
    };
    const res = await loadChannelsForPreset('movies-cinema', '', failingFetch as unknown as typeof fetch);
    expect(res.loadedRemoteCount).toBe(0);
    expect(res.sourceLabel).toContain('Offline-Starter aktiv');
    expect(res.channels.length).toBeGreaterThanOrEqual(15);
    expect(res.channels.every((c) => c.category === 'FilmeSerien')).toBe(true);
  });

  it('parst das eingebaute Adult-Starter-M3U fehlerfrei mit Kategorie Adult', () => {
    const channels = parseM3uPlaylist(BUILTIN_ADULT_STARTER_M3U);
    expect(channels.length).toBeGreaterThanOrEqual(15);
    expect(channels.every((c) => c.category === 'Adult')).toBe(true);
    expect(channels.every((c) => /^https?:\/\//.test(c.url))).toBe(true);
  });

  it('lädt das adult-xxx Preset mit Offline-Fallback bei Netzwerkfehlern', async () => {
    const failingFetch = async () => {
      throw new Error('Network unreachable');
    };
    const res = await loadChannelsForPreset('adult-xxx', '', failingFetch as unknown as typeof fetch);
    expect(res.loadedRemoteCount).toBe(0);
    expect(res.sourceLabel).toContain('Offline-Starter aktiv');
    expect(res.channels.length).toBeGreaterThanOrEqual(15);
    expect(res.channels.every((c) => c.category === 'Adult')).toBe(true);
  });

  it('lädt das all-channels Preset mit Offline-Fallback bei Netzwerkfehlern', async () => {
    const failingFetch = async () => {
      throw new Error('Network unreachable');
    };
    const res = await loadChannelsForPreset('all-channels', '', failingFetch as unknown as typeof fetch);
    expect(res.loadedRemoteCount).toBe(0);
    expect(res.sourceLabel).toContain('Offline-Starter aktiv');
    expect(res.channels.length).toBeGreaterThanOrEqual(20);
  });

  it('parst das eingebaute Iran/Persisch-Starter-M3U fehlerfrei und lädt iran-persian Fallback', async () => {
    const channels = parseM3uPlaylist(BUILTIN_IRAN_STARTER_M3U);
    expect(channels.length).toBeGreaterThanOrEqual(15);
    expect(channels.some((c) => c.name.includes('Iran International'))).toBe(true);
    expect(channels.some((c) => c.name.includes('MBC Persia'))).toBe(true);
    expect(channels.every((c) => /^https?:\/\//.test(c.url))).toBe(true);

    const failingFetch = async () => {
      throw new Error('Network unreachable');
    };
    const res = await loadChannelsForPreset('iran-persian', '', failingFetch as unknown as typeof fetch);
    expect(res.loadedRemoteCount).toBe(0);
    expect(res.sourceLabel).toContain('Offline-Starter aktiv');
    expect(res.channels.length).toBeGreaterThanOrEqual(15);
  });

  it('dedupliziert identische Sendernamen inkl. (720p)/(1080p) und erhält internationale/regionale Varianten', () => {
    const listA = parseM3uPlaylist(`#EXTM3U
#EXTINF:-1 group-title="News",Tagesschau24 HD
https://example.com/ts24.m3u8`);
    const listB = parseM3uPlaylist(`#EXTM3U
#EXTINF:-1 group-title="News",Tagesschau24 HD (720p) [Geo-blocked]
https://example.com/ts24-other.m3u8
#EXTINF:-1 group-title="Regional",WDR Köln HD (1080p)
https://example.com/wdr-koeln.m3u8
#EXTINF:-1 group-title="Regional",WDR Bonn HD (1080p)
https://example.com/wdr-bonn.m3u8
#EXTINF:-1 group-title="General",Первый канал HD
https://example.com/ru1.m3u8
#EXTINF:-1 group-title="General",Россия HD
https://example.com/ru2.m3u8
#EXTINF:-1 group-title="News",العربية HD
https://example.com/ar1.m3u8`);

    const merged = mergeChannels(listA, listB);
    expect(merged.map((c) => c.name)).toEqual([
      'Tagesschau24 HD',
      'WDR Köln HD',
      'WDR Bonn HD',
      'Первый канал HD',
      'Россия HD',
      'العربية HD',
    ]);
  });

  it('erstellt Kategorien mit korrekten Senderzählern und filtert nach Kategorie & Suche', () => {
    const channels = parseM3uPlaylist(BUILTIN_STARTER_M3U);
    const favs = new Set<string>([channels[0].url, channels[1].id]);
    const recent = [channels[2].id];

    const categories = buildCategories(channels, favs, recent);
    expect(categories[0]).toMatchObject({ id: 'all', count: channels.length });
    expect(categories[1]).toMatchObject({ id: 'favorites', count: 2 });
    expect(categories[2]).toMatchObject({ id: 'recent', count: 1 });

    const favFiltered = filterChannels(channels, 'favorites', '', favs, recent);
    expect(favFiltered).toHaveLength(2);

    const recentFiltered = filterChannels(channels, 'recent', '', favs, recent);
    expect(recentFiltered).toHaveLength(1);

    const searchFiltered = filterChannels(channels, 'all', 'arte', favs, recent);
    expect(searchFiltered.length).toBeGreaterThanOrEqual(1);
    expect(searchFiltered[0].name.toLowerCase()).toContain('arte');
  });

  it('fällt bei Netzwerkfehlern in loadChannelsForPreset sauber auf den Offline-Starter zurück', async () => {
    const failingFetch = async () => {
      throw new Error('Network unreachable');
    };
    const res = await loadChannelsForPreset('dach-smart', '', failingFetch as unknown as typeof fetch);
    expect(res.loadedRemoteCount).toBe(0);
    expect(res.sourceLabel).toContain('Offline-Starter aktiv');
    expect(res.channels.length).toBeGreaterThanOrEqual(20);
  });
});

describe('Samsung Tizen & Android TV Fernbedienungs-Input', () => {
  it('mappt Samsung Tizen Hardware-KeyCodes korrekt', () => {
    expect(mapKeyEventToAction({ keyCode: 10009 })).toBe('BACK'); // Tizen Return
    expect(mapKeyEventToAction({ keyCode: 10182 })).toBe('EXIT'); // Tizen Exit
    expect(mapKeyEventToAction({ keyCode: 427 })).toBe('CHANNEL_UP');
    expect(mapKeyEventToAction({ keyCode: 428 })).toBe('CHANNEL_DOWN');
    expect(mapKeyEventToAction({ keyCode: 403 })).toBe('RED');
    expect(mapKeyEventToAction({ keyCode: 404 })).toBe('GREEN');
    expect(mapKeyEventToAction({ keyCode: 405 })).toBe('YELLOW');
    expect(mapKeyEventToAction({ keyCode: 406 })).toBe('BLUE');
    expect(mapKeyEventToAction({ keyCode: 53 })).toBe('DIGIT_5');
    expect(extractDigitFromAction('DIGIT_5')).toBe(5);
  });

  it('blockiert Buchstaben/Ziffern im Suchfeld, erlaubt aber TV-Sondertasten und LEFT am Feldanfang', () => {
    expect(mapKeyEventToAction({ keyCode: 70 }, true)).toBeNull(); // 'F' im Suchfeld tippen
    expect(mapKeyEventToAction({ keyCode: 8 }, true)).toBeNull(); // Backspace löscht Zeichen im Suchfeld
    expect(mapKeyEventToAction({ keyCode: 427 }, true)).toBe('CHANNEL_UP'); // Hardware CH+ funktioniert immer
    expect(mapKeyEventToAction({ keyCode: 403 }, true)).toBe('RED'); // Hardware Rot funktioniert immer
    expect(mapKeyEventToAction({ keyCode: 37 }, true, false)).toBeNull(); // Cursor mitten im Text -> LEFT bewegt Cursor
    expect(mapKeyEventToAction({ keyCode: 37 }, true, true)).toBe('LEFT'); // Cursor am Anfang -> LEFT verlässt Suchfeld
    expect(mapKeyEventToAction({ keyCode: 10009 }, true)).toBe('BACK'); // Return verlässt trotzdem
    expect(mapKeyEventToAction({ keyCode: 40 }, true)).toBe('DOWN'); // Pfeil runter verlässt Suchfeld
  });
});

describe('Plattform-Erkennung & 2D TV-Navigation State Machine', () => {
  it('erkennt Samsung Tizen TV und Amazon Fire TV anhand User-Agent / globalem Objekt', () => {
    expect(detectPlatform('Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0)').platform).toBe('tizen');
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 11; AFTT Build/...)').platform).toBe('fire-tv');
  });

  it('navigiert mit D-Pad zwischen Kategorien, Senderliste, Vollbild, Custom-URL-Modal und Exit-Modal', () => {
    const channels = parseM3uPlaylist(BUILTIN_STARTER_M3U);
    const state = createInitialTvState(channels, new Set(), []);

    expect(state.focusZone).toBe('channels');
    expect(state.focusedChannelIndex).toBe(0);

    // DOWN in der Senderliste bewegt den Fokus auf Kanal 2
    reduceTvAction(state, 'DOWN');
    expect(state.focusedChannelIndex).toBe(1);

    // ENTER wählt Kanal 2 als aktiven Live-Sender aus
    const playEffects = reduceTvAction(state, 'ENTER');
    expect(playEffects.playChannel?.url).toBe(channels[1].url);

    // Zweites ENTER auf dem bereits laufenden Sender schaltet in den Vollbild-Modus
    reduceTvAction(state, 'ENTER');
    expect(state.isSidebarOpen).toBe(false);

    // BACK im Vollbild öffnet wieder die Senderliste
    reduceTvAction(state, 'BACK');
    expect(state.isSidebarOpen).toBe(true);
    expect(state.focusZone).toBe('channels');

    // Wenn eine Kategorie leer ist (z.B. Favoriten ohne Einträge), fällt der Fokus auf 'categories' zurück
    state.activeCategoryId = 'favorites';
    recomputeDerivedData(state);
    expect(state.filteredChannels).toHaveLength(0);
    expect(state.focusZone).toBe('categories');

    // Custom-URL-Modal: ENTER im Input-Feld wechselt auf 'save', zweites ENTER speichert
    state.focusZone = 'custom-url-modal';
    state.customUrlModalFocus = 'input';
    state.customM3uUrl = 'https://example.com/my.m3u';
    reduceTvAction(state, 'ENTER');
    expect(state.customUrlModalFocus).toBe('save');
    const saveEffects = reduceTvAction(state, 'ENTER');
    expect(saveEffects.saveCustomUrl).toBe('https://example.com/my.m3u');

    // BACK in der Senderliste wechselt in die Kategorien-Spalte
    state.focusZone = 'channels';
    reduceTvAction(state, 'BACK');
    expect(state.focusZone).toBe('categories');

    // BACK in der Kategorien-Spalte öffnet den Samsung-konformen Exit-Bestätigungsdialog
    reduceTvAction(state, 'BACK');
    expect(state.focusZone).toBe('exit-modal');
    expect(state.exitModalConfirmFocused).toBe(false);

    // RIGHT wählt "App beenden" und ENTER löst exitApp aus
    reduceTvAction(state, 'RIGHT');
    expect(state.exitModalConfirmFocused).toBe(true);
    const exitEffects = reduceTvAction(state, 'ENTER');
    expect(exitEffects.exitApp).toBe(true);
  });

  it('berechnet das virtuelle Senderfenster für große Listen korrekt und escaped HTML sicher', () => {
    const channels = parseM3uPlaylist(BUILTIN_STARTER_M3U);
    recomputeDerivedData(createInitialTvState(channels, new Set(), []));
    const win = computeChannelWindow(channels, 10, 5);
    expect(win.items).toHaveLength(5);
    expect(win.startIndex).toBe(8);
    expect(win.endIndex).toBe(13);

    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
    );
  });

  it('setzt Ton beim Senderwechsel und via unmute() zuverlässig zurück', () => {
    const fakeVideo = {
      style: { display: '' },
      muted: true,
      volume: 0,
      src: '',
      paused: false,
      onloadedmetadata: null as (() => void) | null,
      onerror: null as (() => void) | null,
      pause: () => undefined,
      play: () => Promise.resolve(),
      removeAttribute: () => undefined,
      load: () => undefined,
    } as unknown as HTMLVideoElement;

    const player = new HybridTvPlayer(fakeVideo, null, () => undefined);
    player.play('https://example.com/ch1.m3u8');
    expect(fakeVideo.muted).toBe(false);
    expect(fakeVideo.volume).toBe(1);

    fakeVideo.muted = true;
    player.unmute();
    expect(fakeVideo.muted).toBe(false);
    expect(fakeVideo.volume).toBe(1);
  });
});
