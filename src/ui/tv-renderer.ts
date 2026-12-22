import { CATEGORY_DEFINITIONS, IptvChannel } from '../iptv/m3u-parser';
import { PLAYLIST_PRESETS } from '../iptv/presets';
import { TvAppState } from '../navigation/tv-state';
import { PlatformInfo } from '../platform/detect';
import { PlayerEngineMode, PlayerStatusUpdate } from '../platform/player-adapter';
import {
  getCategoryIconSvg,
  getPresetIconSvg,
  stripLeadingSymbols,
  UI_ICONS,
} from './icons';

const VISIBLE_CHANNEL_WINDOW = 8; // Optimales Fenster für große, gut lesbare 10-Foot TV-Typografie (1080p)

export function getChannelWindowSize(viewportHeight: number = 1080): number {
  if (viewportHeight <= 760) return 6;
  if (viewportHeight <= 950) return 7;
  return VISIBLE_CHANNEL_WINDOW;
}

const PRESET_SHORT_LABELS: Record<string, string> = {
  'dach-smart': 'DACH',
  'all-channels': 'Alle Sender',
  'iran-persian': 'Iran / Farsi',
  'movies-cinema': 'Kino',
  'de-only': 'DE',
  'world-categories': 'Weltweit',
  'world-news-sport': 'News & Sport',
  'adult-xxx': '18+',
  custom: 'Eigene URL',
};

const CATEGORY_SHORT_LABELS: Record<string, string> = {
  all: 'Alle Sender',
  favorites: 'Favoriten',
  recent: 'Zuletzt gesehen',
  Vollprogramm: 'Vollprogramm',
  Nachrichten: 'Nachrichten',
  Regional: 'Regional',
  FilmeSerien: 'Filme & Serien',
  Unterhaltung: 'Unterhaltung',
  Sport: 'Sport',
  DokuWissen: 'Doku & Wissen',
  Kinder: 'Kinder',
  Musik: 'Musik',
  WirtschaftWetter: 'Wirtschaft',
  International: 'International',
  Adult: 'Adult 18+',
  Sonstige: 'Weitere',
};

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(name: string): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF\u0590-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF\u4E00-\u9FFF\s]/g, ' ')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TV';
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getCategoryLabel(categoryId: string, fallbackName: string): string {
  return CATEGORY_SHORT_LABELS[categoryId] ?? fallbackName;
}

function getPresetLabel(presetId: string, fallbackName: string): string {
  return PRESET_SHORT_LABELS[presetId] ?? stripLeadingSymbols(fallbackName);
}

export function computeChannelWindow(
  channels: IptvChannel[],
  focusedIndex: number,
  windowSize: number = VISIBLE_CHANNEL_WINDOW
): { items: IptvChannel[]; startIndex: number; endIndex: number } {
  if (channels.length === 0) {
    return { items: [], startIndex: 0, endIndex: 0 };
  }
  const half = Math.floor(windowSize / 2);
  let start = Math.max(0, focusedIndex - half);
  let end = Math.min(channels.length, start + windowSize);
  if (end - start < windowSize) {
    start = Math.max(0, end - windowSize);
  }
  return {
    items: channels.slice(start, end),
    startIndex: start,
    endIndex: end,
  };
}

export function renderChannelsListHtml(
  state: TvAppState,
  channelWindowSize: number
): { html: string; rangeText: string; startIndex: number; endIndex: number } {
  const { items: visibleChannels, startIndex, endIndex } = computeChannelWindow(
    state.filteredChannels,
    state.focusedChannelIndex,
    channelWindowSize
  );

  const html =
    visibleChannels.length === 0
      ? `<div class="empty-channels">
          <div class="empty-icon">${UI_ICONS.empty()}</div>
          <div class="empty-title">Keine Sender gefunden</div>
          <div class="empty-sub">Wähle eine andere Kategorie oder markiere Favoriten mit der gelben Taste (F).</div>
        </div>`
      : visibleChannels
          .map((ch, offset) => {
            const realIndex = startIndex + offset;
            const isFocused = state.focusZone === 'channels' && state.focusedChannelIndex === realIndex;
            const isPlaying = state.activeChannel?.url === ch.url;
            const isFav = state.favoriteUrls.has(ch.url);
            const isKnownOffline = state.offlineUrls.has(ch.url);
            const catMeta = CATEGORY_DEFINITIONS[ch.category] ?? {
              name: ch.category,
              icon: '',
            };
            const catLabel = getCategoryLabel(ch.category, catMeta.name);
            const initials = escapeHtml(getInitials(ch.name));
            const safeLogoUrl = /^https?:\/\/\S+/i.test(ch.logo) ? ch.logo : '';

            return `
              <div
                class="channel-row ${isPlaying ? 'is-playing' : ''} ${isFocused ? 'is-focused' : ''} ${
                  isKnownOffline ? 'is-offline' : ''
                }"
                data-action="select-channel"
                data-channel-index="${realIndex}"
              >
                <div class="channel-number">${ch.number}</div>
                <div class="channel-logo-box">
                  ${
                    safeLogoUrl
                      ? `<img src="${escapeHtml(safeLogoUrl)}" alt="" class="channel-logo-img" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
                         <span class="channel-logo-fallback" style="display:none;">${initials}</span>`
                      : `<span class="channel-logo-fallback">${initials}</span>`
                  }
                </div>
                <div class="channel-meta">
                  <div class="channel-name-line">
                    <span class="channel-name">${escapeHtml(ch.name)}</span>
                    ${isPlaying ? '<span class="live-indicator"><span class="live-dot"></span>LIVE</span>' : ''}
                    ${!isPlaying && isKnownOffline ? '<span class="offline-indicator">OFFLINE</span>' : ''}
                  </div>
                  <div class="channel-sub-line">
                    <span class="channel-cat-tag">${escapeHtml(catLabel)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  class="fav-btn ${isFav ? 'is-fav' : ''}"
                  data-action="toggle-fav"
                  data-channel-index="${realIndex}"
                  aria-label="Favorit umschalten"
                  title="Favorit umschalten (Gelbe Taste / F)"
                >
                  ${isFav ? UI_ICONS.starFilled() : UI_ICONS.starOutline()}
                </button>
              </div>
            `;
          })
          .join('');

  const rangeText =
    state.filteredChannels.length > 0
      ? `${startIndex + 1}–${endIndex} / ${state.filteredChannels.length}`
      : '0';

  return { html, rangeText, startIndex, endIndex };
}

export function renderTvAppHtml(
  state: TvAppState,
  platformInfo: PlatformInfo,
  playerStatus: PlayerStatusUpdate,
  engineMode: PlayerEngineMode,
  showOsdBanner: boolean,
  clockText: string,
  channelWindowSize: number = getChannelWindowSize(
    typeof window !== 'undefined' ? window.innerHeight : 1080
  )
): string {
  const activeChannel = state.activeChannel;
  const activeCatDef = activeChannel
    ? CATEGORY_DEFINITIONS[activeChannel.category] ?? { name: activeChannel.category, icon: '' }
    : { name: 'Keine Auswahl', icon: '' };
  const activeCatLabel = activeChannel
    ? getCategoryLabel(activeChannel.category, activeCatDef.name)
    : 'Keine Auswahl';
  const activeCatIcon = activeChannel ? getCategoryIconSvg(activeChannel.category, 14) : '';

  const presetsHtml = PLAYLIST_PRESETS.map((preset, idx) => {
    const isFocused = state.focusZone === 'presets' && state.focusedPresetIndex === idx;
    const isActive = state.activePresetId === preset.id;
    const label = getPresetLabel(preset.id, preset.name);
    return `
      <button
        type="button"
        class="preset-pill ${isActive ? 'is-active' : ''} ${isFocused ? 'is-focused' : ''}"
        data-action="select-preset"
        data-preset-index="${idx}"
        title="${escapeHtml(stripLeadingSymbols(preset.name))}"
      >
        <span class="preset-icon">${getPresetIconSvg(preset.id, 14)}</span>
        <span class="preset-name">${escapeHtml(label)}</span>
      </button>
    `;
  }).join('');

  const categoriesHtml = state.categories
    .map((cat, idx) => {
      const isFocused = state.focusZone === 'categories' && state.focusedCategoryIndex === idx;
      const isActive = state.activeCategoryId === cat.id;
      const label = getCategoryLabel(cat.id, cat.name);
      return `
        <div
          class="category-row ${isActive ? 'is-active' : ''} ${isFocused ? 'is-focused' : ''}"
          data-action="select-category"
          data-category-index="${idx}"
        >
          <span class="category-icon">${getCategoryIconSvg(cat.id, 17)}</span>
          <span class="category-title">${escapeHtml(label)}</span>
          <span class="category-count">${cat.count}</span>
        </div>
      `;
    })
    .join('');

  const { html: channelsHtml, rangeText: channelsRangeText } = renderChannelsListHtml(
    state,
    channelWindowSize
  );

  const statusBadgeClass =
    playerStatus.status === 'playing'
      ? 'status-playing'
      : playerStatus.status === 'loading'
      ? 'status-loading'
      : playerStatus.status === 'error'
      ? 'status-error'
      : 'status-idle';

  const statusLabel =
    playerStatus.status === 'playing'
      ? 'LIVE'
      : playerStatus.status === 'loading'
      ? 'LÄDT'
      : playerStatus.status === 'paused'
      ? 'PAUSIERT'
      : playerStatus.status === 'error'
      ? 'OFFLINE'
      : 'BEREIT';

  const activeCategoryObj = state.categories.find((c) => c.id === state.activeCategoryId);
  const activeCategoryHeading = activeCategoryObj
    ? getCategoryLabel(activeCategoryObj.id, activeCategoryObj.name)
    : 'Senderliste';

  const cleanStatusText = stripLeadingSymbols(state.playlistStatusText || '')
    .replace(/[\uD83C-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\uFE0F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const offlineInPresetCount = state.allChannels.reduce(
    (acc, ch) => acc + (state.offlineUrls.has(ch.url) ? 1 : 0),
    0
  );

  const onlineFilterLabel = state.streamCheckProgress
    ? `Prüfe ${state.streamCheckProgress.checked}/${state.streamCheckProgress.total}`
    : offlineInPresetCount > 0
    ? state.hideOfflineChannels
      ? `Nur Online (${offlineInPresetCount} aus)`
      : `Alle (+${offlineInPresetCount} aus)`
    : '';

  const channelSummaryText = state.isLoadingPlaylist
    ? 'Lade Sender...'
    : cleanStatusText || `${state.allChannels.length.toLocaleString('de-DE')} Sender`;

  return `
    <!-- Numerisches Kanalwahl-Overlay (Zifferntasten 0-9) -->
    ${
      state.numericBuffer
        ? `<div class="numeric-osd">
             <span class="numeric-label">KANAL</span>
             <span class="numeric-digits">${escapeHtml(state.numericBuffer)}</span>
           </div>`
        : ''
    }

    <!-- Apple TV / Cinematic Glass UI Shell -->
    <div class="tv-overlay-shell ${state.isSidebarOpen ? 'is-open' : 'is-hidden'}">
      <!-- Minimalistische Floating Top-Bar -->
      <header class="tv-top-bar">
        <div class="brand-block">
          <div class="brand-mark">${UI_ICONS.brand()}</div>
          <div class="brand-logo">KiaTV</div>
        </div>

        <nav class="presets-bar" aria-label="Playlist-Quellen">
          ${presetsHtml}
        </nav>

        <div class="top-bar-right">
          <div class="search-box ${state.focusZone === 'search' ? 'is-focused' : ''}">
            <span class="search-icon">${UI_ICONS.search()}</span>
            <input
              id="tv-search-input"
              type="text"
              class="search-input"
              placeholder="Suchen..."
              value="${escapeHtml(state.searchQuery)}"
            />
          </div>

          <div class="clock-block">
            <div class="clock-time">${escapeHtml(clockText)}</div>
            <div class="playlist-status ${state.isLoadingPlaylist ? 'is-loading' : ''}">${escapeHtml(
              channelSummaryText
            )}</div>
          </div>
        </div>
      </header>

      <!-- Hauptbereich: Schlanke Glass-Listen links, offenes Live-TV-Bild rechts -->
      <main class="tv-main-grid">
        <!-- Spalte 1: Kategorien -->
        <aside class="categories-panel glass-surface">
          <div class="panel-header">
            <span class="panel-title">Kategorien</span>
            <span class="panel-meta">${state.categories.length}</span>
          </div>
          <div class="categories-list">
            ${categoriesHtml}
          </div>
        </aside>

        <!-- Spalte 2: Senderliste -->
        <section class="channels-panel glass-surface">
          <div class="panel-header">
            <span class="panel-title">${escapeHtml(activeCategoryHeading)}</span>
            <div class="panel-header-right">
              ${
                onlineFilterLabel
                  ? `<button
                      type="button"
                      class="filter-status-pill ${state.hideOfflineChannels ? 'is-filtering' : ''} ${
                        state.streamCheckProgress ? 'is-checking' : ''
                      }"
                      data-action="toggle-hide-offline"
                      title="Offline-Sender ausblenden oder anzeigen"
                    >${escapeHtml(onlineFilterLabel)}</button>`
                  : ''
              }
              <span class="panel-meta">${channelsRangeText}</span>
            </div>
          </div>
          <div class="channels-list">
            ${channelsHtml}
          </div>
        </section>

        <!-- Spalte 3: Offene Live-Bühne mit schwebender Now-Playing-Karte unten rechts -->
        <aside class="preview-info-panel">
          <div class="now-playing-card glass-surface">
            <div class="np-header">
              <span class="np-status-pill ${statusBadgeClass}">
                <span class="status-dot"></span>
                ${statusLabel}
              </span>
              <span class="np-engine-pill">${escapeHtml(platformInfo.label)} · ${escapeHtml(
    playerStatus.activeEngine.toUpperCase()
  )}</span>
            </div>

            ${
              activeChannel
                ? `
                  <div class="np-channel-hero">
                    <div class="np-channel-num">${String(activeChannel.number).padStart(2, '0')}</div>
                    <div class="np-channel-titles">
                      <h2 class="np-channel-name">${escapeHtml(activeChannel.name)}</h2>
                      <div class="np-channel-cat">${activeCatIcon}<span>${escapeHtml(activeCatLabel)}</span></div>
                    </div>
                  </div>
                `
                : `<div class="np-empty">Kein Sender ausgewählt</div>`
            }

            ${
              playerStatus.message
                ? `<div class="np-message-banner ${
                    playerStatus.status === 'error' ? 'is-error' : ''
                  }">${escapeHtml(playerStatus.message)}</div>`
                : ''
            }

            <div class="np-quick-actions">
              <button type="button" class="action-btn action-btn-primary" data-action="fullscreen">
                ${UI_ICONS.fullscreen()}
                <span>Vollbild</span>
              </button>
              <button type="button" class="action-btn" data-action="cycle-engine">
                ${UI_ICONS.sliders()}
                <span>Player: ${escapeHtml(engineMode.toUpperCase())}</span>
              </button>
            </div>
          </div>
        </aside>
      </main>

      <!-- Dezente einzeilige Fernbedienungs-Fußzeile -->
      <footer class="tv-footer-bar">
        <div class="footer-group">
          <span class="hint-item"><kbd>◄ ▲ ▼ ►</kbd> Navigieren</span>
          <span class="hint-item"><kbd>OK</kbd> Abspielen / Vollbild</span>
          <span class="hint-item"><kbd>CH ±</kbd> Zappen</span>
          <span class="hint-item"><kbd>0–9</kbd> Direktwahl</span>
        </div>
        <div class="footer-group">
          <span class="hint-item"><span class="dot red"></span>Quellen</span>
          <span class="hint-item"><span class="dot green"></span>Vollbild</span>
          <span class="hint-item"><span class="dot yellow"></span>Favorit</span>
          <span class="hint-item"><span class="dot blue"></span>Engine</span>
          <span class="hint-item"><kbd>Zurück</kbd> Menü / Beenden</span>
        </div>
      </footer>
    </div>

    <!-- Vollbild Zapping-OSD unten (Apple TV Floating Glass Capsule) -->
    ${
      !state.isSidebarOpen && showOsdBanner && activeChannel
        ? `
          <div class="fullscreen-osd-banner glass-surface">
            <div class="osd-num">${String(activeChannel.number).padStart(2, '0')}</div>
            <div class="osd-divider"></div>
            <div class="osd-info">
              <div class="osd-title-row">
                <span class="osd-name">${escapeHtml(activeChannel.name)}</span>
                <span class="np-status-pill ${statusBadgeClass}">
                  <span class="status-dot"></span>
                  ${statusLabel}
                </span>
              </div>
              <div class="osd-sub-row">
                <span class="osd-cat">${activeCatIcon}<span>${escapeHtml(activeCatLabel)}</span></span>
                <span class="osd-sep">·</span>
                <span>OK für Senderliste</span>
                <span class="osd-sep">·</span>
                <span>CH ± zum Umschalten</span>
              </div>
            </div>
            <div class="osd-clock">${escapeHtml(clockText)}</div>
          </div>
        `
        : ''
    }

    <!-- Custom M3U URL Modal (Apple TV Alert Sheet) -->
    ${
      state.focusZone === 'custom-url-modal'
        ? `
          <div class="modal-backdrop">
            <div class="modal-dialog glass-surface">
              <div class="modal-header">
                <span class="modal-icon">${UI_ICONS.link()}</span>
                <h3>Eigene M3U-Playlist</h3>
              </div>
              <p>Gib eine beliebige .m3u oder .m3u8 URL ein. Alle Sender werden automatisch kategorisiert.</p>
              <input
                id="custom-m3u-input"
                type="url"
                class="modal-input ${state.customUrlModalFocus === 'input' ? 'is-focused' : ''}"
                placeholder="https://example.com/playlist.m3u"
                value="${escapeHtml(state.customM3uUrl)}"
              />
              <div class="modal-actions">
                <button
                  type="button"
                  class="modal-btn primary ${state.customUrlModalFocus === 'save' ? 'is-focused' : ''}"
                  data-action="save-custom-url"
                >
                  Playlist laden
                </button>
                <button
                  type="button"
                  class="modal-btn ${state.customUrlModalFocus === 'cancel' ? 'is-focused' : ''}"
                  data-action="cancel-custom-url"
                >
                  Abbrechen
                </button>
              </div>
            </div>
          </div>
        `
        : ''
    }

    <!-- Samsung Tizen Exit-Bestätigungs-Dialog -->
    ${
      state.focusZone === 'exit-modal'
        ? `
          <div class="modal-backdrop">
            <div class="modal-dialog glass-surface">
              <div class="modal-header">
                <span class="modal-icon">${UI_ICONS.brand()}</span>
                <h3>KiaTV beenden?</h3>
              </div>
              <p>Möchtest du die App schließen und zum Startbildschirm zurückkehren?</p>
              <div class="modal-actions">
                <button
                  type="button"
                  class="modal-btn ${!state.exitModalConfirmFocused ? 'is-focused' : ''}"
                  data-action="cancel-exit"
                >
                  Weiter fernsehen
                </button>
                <button
                  type="button"
                  class="modal-btn danger ${state.exitModalConfirmFocused ? 'is-focused' : ''}"
                  data-action="confirm-exit"
                >
                  Beenden
                </button>
              </div>
            </div>
          </div>
        `
        : ''
    }
  `;
}
