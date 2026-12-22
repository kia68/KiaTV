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
  checkStreamOnline,
  clearStreamCheckCache,
  runBatchStreamCheck,
  setCachedStreamStatus,
} from '../src/iptv/stream-checker';
import {
  createInitialTvState,
  recomputeDerivedData,
  reduceTvAction,
} from '../src/navigation/tv-state';
import { detectPlatform } from '../src/platform/detect';
import { extractDigitFromAction, mapKeyEventToAction } from '../src/platform/input-adapter';
import { HybridTvPlayer, PlayerStatusUpdate } from '../src/platform/player-adapter';
import { getPresetIconSvg, stripLeadingSymbols } from '../src/ui/icons';
import {
  computeChannelWindow,
  escapeHtml,
  getChannelWindowSize,
  renderTvAppHtml,
} from '../src/ui/tv-renderer';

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

  it('parst das eingebaute Movies-Starter-M3U fehlerfrei ohne URL-Duplikate mit Kategorie FilmeSerien', () => {
    const extinfCount = (BUILTIN_MOVIES_STARTER_M3U.match(/^#EXTINF:/gm) ?? []).length;
    const channels = parseM3uPlaylist(BUILTIN_MOVIES_STARTER_M3U);
    expect(channels.length).toBe(extinfCount);
    expect(channels.length).toBeGreaterThanOrEqual(18);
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

  it('lehnt ungültige Custom-M3U URL-Schemata (file://, javascript:) sicher ab', async () => {
    let fetchCalled = false;
    const spyFetch = async () => {
      fetchCalled = true;
      return new Response('');
    };
    const res = await loadChannelsForPreset(
      'custom',
      'file:///etc/passwd',
      spyFetch as unknown as typeof fetch
    );
    expect(fetchCalled).toBe(false);
    expect(res.sourceLabel).toContain('nur http:// oder https://');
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

  it('rendert das einheitliche Apple-TV-Glass-UI mit SVG-Icons, ohne Emojis und XSS-sicher', () => {
    expect(stripLeadingSymbols('🇩🇪 DACH & Top Free-TV')).toBe('DACH & Top Free-TV');
    expect(stripLeadingSymbols('📰⚽ News, Sport & Musik')).toBe('News, Sport & Musik');
    expect(stripLeadingSymbols('18+ Sender')).toBe('18+ Sender');

    const channels = parseM3uPlaylist(`#EXTM3U
#EXTINF:-1 group-title="News",<img src=x onerror=alert(1)> فارسی TV
https://example.com/live.m3u8`);
    const state = createInitialTvState(channels, new Set(), []);
    const html = renderTvAppHtml(
      state,
      { platform: 'tizen', label: 'Samsung Tizen TV', supportsAvPlay: true, supportsAndroidBridge: false },
      { status: 'playing', activeEngine: 'hls.js' },
      'auto',
      false,
      '17:30'
    );

    expect(html).toContain('KiaTV');
    expect(html).not.toContain('FreeTV');
    expect(html).toContain('<svg class="tv-icon');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img src=x onerror=alert(1)>');
    expect(html).toContain('Iran / Farsi');
    expect(html).not.toContain('🇩🇪');
    expect(html).not.toContain('📺');
    expect(stripLeadingSymbols('🔥')).toBe('🔥');
    expect(getPresetIconSvg('custom', 14)).toContain('width="14"');

    // Dynamische Fenstergröße (720p vs 1080p für große 10-Foot Typografie) & Grenzwerte
    expect(getChannelWindowSize(720)).toBe(6);
    expect(getChannelWindowSize(900)).toBe(7);
    expect(getChannelWindowSize(1080)).toBe(8);
    expect(computeChannelWindow([], 0, 10)).toEqual({ items: [], startIndex: 0, endIndex: 0 });
    expect(computeChannelWindow(channels, 0, 10).items).toHaveLength(1);

    // Defense-in-Depth für Logo-URL, playlistStatusText & Modal-XSS
    channels[0].logo = 'javascript:alert(1)';
    state.playlistStatusText = 'DACH (Offline-Starter aktiv)';
    state.searchQuery = '"><script>x()</script>';
    state.focusZone = 'custom-url-modal';
    state.customM3uUrl = '" onmouseover="alert(1)';
    const modalHtml = renderTvAppHtml(
      state,
      { platform: 'browser', label: 'Web', supportsAvPlay: false, supportsAndroidBridge: false },
      { status: 'error', activeEngine: 'hls.js', message: '<b>Err</b>' },
      'auto',
      false,
      '17:35',
      7
    );
    expect(modalHtml).not.toContain('javascript:alert(1)');
    expect(modalHtml).toContain('Offline-Starter aktiv');
    expect(modalHtml).toContain('&quot;&gt;&lt;script&gt;x()&lt;/script&gt;');
    expect(modalHtml).toContain('&lt;b&gt;Err&lt;/b&gt;');
  });

  it('behandelt Audio-Fehler (AbortError vs NotAllowedError vs NotSupportedError), unmute() & AVPlay IDLE-close korrekt', async () => {
    const statuses: PlayerStatusUpdate[] = [];
    let playCallCount = 0;

    const fakeVideo = {
      style: { display: '' },
      muted: false,
      volume: 1,
      src: '',
      paused: false,
      onloadedmetadata: null as (() => void) | null,
      onerror: null as (() => void) | null,
      pause: () => undefined,
      removeAttribute: () => undefined,
      load: () => undefined,
      play: () => {
        playCallCount += 1;
        if (playCallCount === 1) {
          const err = new Error('Autoplay blocked');
          err.name = 'NotAllowedError';
          return Promise.reject(err);
        }
        if (playCallCount === 2) {
          return Promise.resolve();
        }
        if (playCallCount === 3) {
          const err = new Error('Aborted');
          err.name = 'AbortError';
          return Promise.reject(err);
        }
        const err = new Error('Unsupported');
        err.name = 'NotSupportedError';
        return Promise.reject(err);
      },
    } as unknown as HTMLVideoElement;

    const player = new HybridTvPlayer(fakeVideo, null, (s) => statuses.push(s));

    // 1) NotAllowedError -> stumm neu starten, dann unmute() räumt Banner auf
    player.play('https://example.com/ch1.m3u8');
    fakeVideo.onloadedmetadata?.({} as Event);
    await new Promise((r) => setTimeout(r, 10));
    expect(fakeVideo.muted).toBe(true);
    expect(statuses[statuses.length - 1]?.message).toContain('Autoplay stummgeschaltet');

    player.unmute();
    expect(fakeVideo.muted).toBe(false);
    expect(statuses[statuses.length - 1]?.status).toBe('playing');
    expect(statuses[statuses.length - 1]?.message).toBeUndefined();

    // 2) AbortError -> darf NICHT stummschalten
    player.play('https://example.com/ch2.m3u8');
    fakeVideo.onloadedmetadata?.({} as Event);
    await new Promise((r) => setTimeout(r, 10));
    expect(fakeVideo.muted).toBe(false);

    // 3) NotSupportedError -> kein Stummschalten, sondern sauberer Fehlerstatus
    player.play('https://example.com/ch3.m3u8');
    fakeVideo.onloadedmetadata?.({} as Event);
    await new Promise((r) => setTimeout(r, 10));
    expect(fakeVideo.muted).toBe(false);
    expect(statuses[statuses.length - 1]?.status).toBe('error');

    // 4) AVPlay State IDLE muss bei stopInternal() trotzdem close() aufrufen
    let closeCalls = 0;
    let stopCalls = 0;
    (globalThis as any).window = {
      innerWidth: 1280,
      innerHeight: 720,
      webapis: {
        avplay: {
          getState: () => 'IDLE',
          stop: () => {
            stopCalls += 1;
          },
          close: () => {
            closeCalls += 1;
          },
        },
      },
    };
    try {
      player.stop();
      expect(stopCalls).toBe(0);
      expect(closeCalls).toBe(1);
    } finally {
      delete (globalThis as any).window;
    }
  });

  it('isoliert Modals vor Zapping/Tasten, verhindert Exit-LEFT-Wrap und vermeidet 2-Sender-Schleife in recent', () => {
    const channels = parseM3uPlaylist(BUILTIN_STARTER_M3U);
    const state = createInitialTvState(channels, new Set(), [channels[0].url, channels[1].url]);

    // Exit-Modal: zweimal LEFT bleibt sicher auf "Weiter fernsehen" (false)
    state.focusZone = 'exit-modal';
    state.exitModalConfirmFocused = false;
    reduceTvAction(state, 'LEFT');
    expect(state.exitModalConfirmFocused).toBe(false);
    expect(reduceTvAction(state, 'CHANNEL_UP').playChannel).toBeUndefined();
    expect(reduceTvAction(state, 'STOP').stopPlayback).toBeUndefined();

    // Recent-Kategorie: CH+ zappt über allChannels (kein 2-Sender-Ping-Pong)
    state.focusZone = 'channels';
    state.activeCategoryId = 'recent';
    state.activeChannel = channels[0];
    recomputeDerivedData(state);
    const first = reduceTvAction(state, 'CHANNEL_UP');
    expect(first.playChannel?.url).toBe(channels[1].url);
    const second = reduceTvAction(state, 'CHANNEL_UP');
    expect(second.playChannel?.url).toBe(channels[2].url);

    // STOP-Taste liefert stopPlayback Effekt
    expect(reduceTvAction(state, 'STOP').stopPlayback).toBe(true);
  });

  it('erkennt tote/leere Streams zuverlässig und blendet Offline-Sender dynamisch aus', async () => {
    clearStreamCheckCache();

    const mockFetch = async (url: string) => {
      if (url.includes('live.m3u8')) {
        return new Response('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1200000\nchunk.m3u8', {
          status: 200,
          headers: { 'content-type': 'application/vnd.apple.mpegurl' },
        });
      }
      if (url.includes('empty.m3u8')) {
        return new Response('#EXTM3U\n', {
          status: 200,
          headers: { 'content-type': 'application/vnd.apple.mpegurl' },
        });
      }
      if (url.includes('html.m3u8')) {
        return new Response('<html>404 Not Found</html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        });
      }
      if (url.includes('direct.ts')) {
        return new Response('', {
          status: 200,
          headers: { 'content-type': 'video/mp2t' },
        });
      }
      return new Response('Offline', { status: 404 });
    };

    expect(await checkStreamOnline('https://ex.test/live.m3u8', mockFetch as typeof fetch)).toBe(true);
    expect(await checkStreamOnline('https://ex.test/direct.ts', mockFetch as typeof fetch)).toBe(true);
    expect(await checkStreamOnline('https://ex.test/empty.m3u8', mockFetch as typeof fetch)).toBe(false);
    expect(await checkStreamOnline('https://ex.test/html.m3u8', mockFetch as typeof fetch)).toBe(false);
    expect(await checkStreamOnline('https://ex.test/dead.m3u8', mockFetch as typeof fetch)).toBe(false);

    // Batch-Prüfung & Offline-Filterung in State + Zapping
    const channels = parseM3uPlaylist(`#EXTM3U
#EXTINF:-1 group-title="News",Live Kanal 1
https://ex.test/live.m3u8
#EXTINF:-1 group-title="News",Leeres Manifest
https://ex.test/empty.m3u8
#EXTINF:-1 group-title="News",Toter Kanal
https://ex.test/dead.m3u8
#EXTINF:-1 group-title="News",Direct Video Kanal
https://ex.test/direct.ts`);

    const state = createInitialTvState(channels, new Set(), []);
    const foundOffline: string[] = [];
    await runBatchStreamCheck(channels, {
      concurrency: 2,
      fetchImpl: mockFetch as typeof fetch,
      isCancelled: () => false,
      onBatch: ({ newlyOffline }) => {
        foundOffline.push(...newlyOffline);
      },
    });

    expect(foundOffline).toEqual(['https://ex.test/empty.m3u8', 'https://ex.test/dead.m3u8']);

    foundOffline.forEach((u) => state.offlineUrls.add(u));
    recomputeDerivedData(state);

    expect(state.filteredChannels.map((c) => c.name)).toEqual([
      'Live Kanal 1',
      'Direct Video Kanal',
    ]);
    expect(state.categories[0].count).toBe(2);

    // CH+ überspringt automatisch die Offline-Sender
    state.activeChannel = state.filteredChannels[0];
    const next = reduceTvAction(state, 'CHANNEL_UP');
    expect(next.playChannel?.name).toBe('Direct Video Kanal');

    // Toggle "Alle inkl. Offline" blendet sie wieder ein
    state.hideOfflineChannels = false;
    recomputeDerivedData(state);
    expect(state.filteredChannels).toHaveLength(4);

    // Sicherheitsnetz: wenn alle Sender als offline markiert sind, darf TV-UI nicht leer hängenbleiben
    state.hideOfflineChannels = true;
    channels.forEach((c) => state.offlineUrls.add(c.url));
    recomputeDerivedData(state);
    expect(state.hideOfflineChannels).toBe(false);
    expect(state.filteredChannels).toHaveLength(4);
  });

  it('schützt vor endlosem application/octet-stream, hängendem Body-Timeout und aktualisiert Cache bei Recovery', async () => {
    clearStreamCheckCache();

    let octetBodyCanceled = false;
    const rawStreamFetch = async (url: string) => {
      if (url.includes('raw-ts')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/octet-stream' }),
          body: {
            cancel: () => {
              octetBodyCanceled = true;
              return Promise.resolve();
            },
          },
          text: () => {
            throw new Error('Darf text() bei Raw-Stream niemals aufrufen');
          },
        } as unknown as Response;
      }
      // Simuliert hängenden Body-Read trotz HTTP 200 Header
      return {
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/vnd.apple.mpegurl' }),
        body: null,
        text: () => new Promise<string>(() => undefined),
      } as unknown as Response;
    };

    expect(
      await checkStreamOnline('https://ex.test/raw-ts', rawStreamFetch as typeof fetch, 500)
    ).toBe(true);
    expect(octetBodyCanceled).toBe(true);

    // Hängender Body-Read muss am Timeout scheitern (kein ewiges Hängen!)
    expect(
      await checkStreamOnline('https://ex.test/hanging.m3u8', rawStreamFetch as typeof fetch, 60)
    ).toBe(false);

    // Recovery via setCachedStreamStatus überschreibt vorheriges false
    setCachedStreamStatus('https://ex.test/hanging.m3u8', true);
    expect(
      await checkStreamOnline('https://ex.test/hanging.m3u8', rawStreamFetch as typeof fetch, 60)
    ).toBe(true);
  });

  it('bevorzugt Samsung AVPlay (1920x1080 DisplayRect) im auto-Modus und fällt bei Fehler auf HTML5/HLS zurück', () => {
    const statuses: PlayerStatusUpdate[] = [];
    let rectArgs: number[] = [];
    let prepareErrorCb: (() => void) | null = null;
    let listenerErrorCb: ((errType: string) => void) | null = null;
    let currentAvState = 'NONE';
    let videoLoadCalls = 0;

    const fakeVideo = {
      style: { display: '' },
      muted: false,
      volume: 1,
      src: '',
      paused: false,
      onloadedmetadata: null as (() => void) | null,
      onerror: null as (() => void) | null,
      pause: () => undefined,
      play: () => Promise.resolve(),
      removeAttribute: () => undefined,
      load: () => {
        videoLoadCalls += 1;
      },
    } as unknown as HTMLVideoElement;

    (globalThis as any).window = {
      webapis: {
        avplay: {
          open: () => {
            currentAvState = 'IDLE';
          },
          setDisplayRect: (...args: number[]) => {
            rectArgs = args;
          },
          setDisplayMethod: () => undefined,
          setBufferingParam: () => undefined,
          setListener: (l: { onerror?: (errType: string) => void }) => {
            listenerErrorCb = l.onerror ?? null;
          },
          prepareAsync: (_ok: () => void, err: () => void) => {
            prepareErrorCb = err;
          },
          getState: () => currentAvState,
          stop: () => undefined,
          close: () => {
            currentAvState = 'NONE';
          },
        },
      },
    };

    try {
      const player = new HybridTvPlayer(fakeVideo, null, (s) => statuses.push(s));
      player.play('https://example.com/live.m3u8');
      expect(rectArgs).toEqual([0, 0, 1920, 1080]);
      expect(statuses[statuses.length - 1]?.activeEngine).toBe('samsung-avplay');

      const loadsBeforeFallback = videoLoadCalls;
      // Doppelter AVPlay-Fehler (listener.onerror + prepareAsync-err) darf Fallback nur 1x auslösen!
      const triggerListenerErr = listenerErrorCb as ((e: string) => void) | null;
      const triggerErr = prepareErrorCb as (() => void) | null;
      triggerListenerErr?.('PLAYER_ERROR_CONNECTION_FAILED');
      triggerErr?.();
      expect(statuses[statuses.length - 1]?.activeEngine).toBe('native-html5');
      expect(videoLoadCalls).toBe(loadsBeforeFallback + 1);
    } finally {
      delete (globalThis as any).window;
    }
  });
});
