import { CATEGORY_DEFINITIONS, IptvChannel } from '../iptv/m3u-parser';
import { PLAYLIST_PRESETS } from '../iptv/presets';
import { TvAppState } from '../navigation/tv-state';
import { PlatformInfo } from '../platform/detect';
import { PlayerEngineMode, PlayerStatusUpdate } from '../platform/player-adapter';

const VISIBLE_CHANNEL_WINDOW = 11; // Virtuelles Fenster für 60fps Performance auf Samsung Tizen TVs

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9äöüÄÖÜ\s]/g, ' ').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TV';
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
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

export function renderTvAppHtml(
  state: TvAppState,
  platformInfo: PlatformInfo,
  playerStatus: PlayerStatusUpdate,
  engineMode: PlayerEngineMode,
  showOsdBanner: boolean,
  clockText: string
): string {
  const activeChannel = state.activeChannel;
  const activeCatDef = activeChannel
    ? CATEGORY_DEFINITIONS[activeChannel.category] ?? { name: activeChannel.category, icon: '📺' }
    : { name: 'Keine Auswahl', icon: '📺' };

  const presetsHtml = PLAYLIST_PRESETS.map((preset, idx) => {
    const isFocused = state.focusZone === 'presets' && state.focusedPresetIndex === idx;
    const isActive = state.activePresetId === preset.id;
    return `
      <button
        type="button"
        class="preset-pill ${isActive ? 'is-active' : ''} ${isFocused ? 'is-focused' : ''}"
        data-action="select-preset"
        data-preset-index="${idx}"
      >
        <span class="preset-name">${escapeHtml(preset.name)}</span>
        <span class="preset-badge">${escapeHtml(preset.badge)}</span>
      </button>
    `;
  }).join('');

  const categoriesHtml = state.categories
    .map((cat, idx) => {
      const isFocused = state.focusZone === 'categories' && state.focusedCategoryIndex === idx;
      const isActive = state.activeCategoryId === cat.id;
      return `
        <div
          class="category-row ${isActive ? 'is-active' : ''} ${isFocused ? 'is-focused' : ''}"
          data-action="select-category"
          data-category-index="${idx}"
        >
          <span class="category-icon">${cat.icon}</span>
          <span class="category-title">${escapeHtml(cat.name)}</span>
          <span class="category-count">${cat.count}</span>
        </div>
      `;
    })
    .join('');

  const { items: visibleChannels, startIndex, endIndex } = computeChannelWindow(
    state.filteredChannels,
    state.focusedChannelIndex
  );

  const channelsHtml =
    visibleChannels.length === 0
      ? `<div class="empty-channels">
          <div class="empty-icon">📭</div>
          <div class="empty-title">Keine Sender in dieser Kategorie</div>
          <div class="empty-sub">Wähle links eine andere Kategorie oder drücke GELB (F) zum Markieren von Favoriten.</div>
        </div>`
      : visibleChannels
          .map((ch, offset) => {
            const realIndex = startIndex + offset;
            const isFocused = state.focusZone === 'channels' && state.focusedChannelIndex === realIndex;
            const isPlaying = state.activeChannel?.url === ch.url;
            const isFav = state.favoriteUrls.has(ch.url);
            const catMeta = CATEGORY_DEFINITIONS[ch.category] ?? {
              name: ch.category,
              icon: '📺',
            };
            const initials = escapeHtml(getInitials(ch.name));

            return `
              <div
                class="channel-row ${isPlaying ? 'is-playing' : ''} ${isFocused ? 'is-focused' : ''}"
                data-action="select-channel"
                data-channel-index="${realIndex}"
              >
                <div class="channel-number">${ch.number}</div>
                <div class="channel-logo-box">
                  ${
                    ch.logo
                      ? `<img src="${escapeHtml(ch.logo)}" alt="" class="channel-logo-img" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
                         <span class="channel-logo-fallback" style="display:none;">${initials}</span>`
                      : `<span class="channel-logo-fallback">${initials}</span>`
                  }
                </div>
                <div class="channel-meta">
                  <div class="channel-name-line">
                    <span class="channel-name">${escapeHtml(ch.name)}</span>
                    ${isPlaying ? '<span class="live-indicator">● LIVE</span>' : ''}
                  </div>
                  <div class="channel-sub-line">
                    <span class="channel-cat-tag">${catMeta.icon} ${escapeHtml(catMeta.name)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  class="fav-btn ${isFav ? 'is-fav' : ''}"
                  data-action="toggle-fav"
                  data-channel-index="${realIndex}"
                  title="Favorit umschalten (Gelbe Taste / F)"
                >
                  ${isFav ? '★' : '☆'}
                </button>
              </div>
            `;
          })
          .join('');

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
      ? 'LIVE ON AIR'
      : playerStatus.status === 'loading'
      ? 'LÄDT STREAM...'
      : playerStatus.status === 'paused'
      ? 'PAUSIERT'
      : playerStatus.status === 'error'
      ? 'STREAM FEHLER'
      : 'BEREIT';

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

    <!-- Haupt-Sidebar & Kategorien-Browser (Ein-/Ausblendbar mit GRÜN oder OK im Vollbild) -->
    <div class="tv-overlay-shell ${state.isSidebarOpen ? 'is-open' : 'is-hidden'}">
      <!-- Top Header mit Playlist-Presets & Suche -->
      <header class="tv-top-bar">
        <div class="brand-block">
          <div class="brand-logo">📺 FreeTV<span>IPTV</span></div>
          <div class="platform-chip">${escapeHtml(platformInfo.label)}</div>
        </div>

        <div class="presets-bar">
          ${presetsHtml}
        </div>

        <div class="search-box ${state.focusZone === 'search' ? 'is-focused' : ''}">
          <span class="search-icon">🔍</span>
          <input
            id="tv-search-input"
            type="text"
            class="search-input"
            placeholder="Sender oder Kanal-Nr. suchen..."
            value="${escapeHtml(state.searchQuery)}"
          />
        </div>

        <div class="clock-block">
          <div class="clock-time">${escapeHtml(clockText)}</div>
          <div class="playlist-status">${escapeHtml(state.playlistStatusText)}</div>
        </div>
      </header>

      <!-- 3-Spalten Hauptbereich: Kategorien | Kategorisierte Sender | Live-Info & Steuerung -->
      <main class="tv-main-grid">
        <!-- Spalte 1: Kategorien -->
        <aside class="categories-panel">
          <div class="panel-header">
            <span>KATEGORIEN</span>
            <span class="panel-badge">${state.categories.length}</span>
          </div>
          <div class="categories-list">
            ${categoriesHtml}
          </div>
        </aside>

        <!-- Spalte 2: Senderliste der gewählten Kategorie -->
        <section class="channels-panel">
          <div class="panel-header">
            <span>${escapeHtml(
              state.categories.find((c) => c.id === state.activeCategoryId)?.name ?? 'Senderliste'
            )}</span>
            <span class="panel-badge">
              ${
                state.filteredChannels.length > 0
                  ? `${startIndex + 1}–${endIndex} von ${state.filteredChannels.length}`
                  : '0 Sender'
              }
            </span>
          </div>
          <div class="channels-list">
            ${channelsHtml}
          </div>
        </section>

        <!-- Spalte 3: Aktiver Sender Info-Karte & Fernbedienungs-Kurzhilfe -->
        <aside class="preview-info-panel">
          <div class="now-playing-card">
            <div class="np-header">
              <span class="np-status-pill ${statusBadgeClass}">${statusLabel}</span>
              <span class="np-engine-pill">Engine: ${escapeHtml(playerStatus.activeEngine.toUpperCase())} (${escapeHtml(
    engineMode.toUpperCase()
  )})</span>
            </div>

            ${
              activeChannel
                ? `
                  <div class="np-channel-hero">
                    <div class="np-channel-num">#${activeChannel.number}</div>
                    <div class="np-channel-titles">
                      <h2 class="np-channel-name">${escapeHtml(activeChannel.name)}</h2>
                      <div class="np-channel-cat">${activeCatDef.icon} ${escapeHtml(activeCatDef.name)}</div>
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
              <button type="button" class="action-btn" data-action="fullscreen">
                ⛶ Vollbild (Grün / OK)
              </button>
              <button type="button" class="action-btn" data-action="cycle-engine">
                ⚙️ Player-Modus: ${escapeHtml(engineMode.toUpperCase())} (Blau)
              </button>
            </div>
          </div>

          <div class="remote-help-card">
            <div class="help-title">SAMSUNG TV FERNBEDIENUNG &amp; TASTATUR</div>
            <div class="help-grid">
              <div><kbd>▲</kbd> <kbd>▼</kbd> <kbd>◄</kbd> <kbd>►</kbd> Navigation</div>
              <div><kbd>OK / Enter</kbd> Sender starten / Vollbild</div>
              <div><kbd>CH+</kbd> <kbd>CH-</kbd> Direktes Zapping</div>
              <div><kbd>0</kbd>–<kbd>9</kbd> Kanalnummer direkt wählen</div>
              <div><span class="dot red"></span> <kbd>Rot (R)</kbd> Länder / M3U-Quelle</div>
              <div><span class="dot green"></span> <kbd>Grün (G)</kbd> Vollbild / Senderliste</div>
              <div><span class="dot yellow"></span> <kbd>Gelb (F)</kbd> ★ Favorit speichern</div>
              <div><span class="dot blue"></span> <kbd>Blau (B)</kbd> HLS.js ↔ Samsung AVPlay</div>
              <div><kbd>Return / Back</kbd> Zurück / App beenden</div>
            </div>
          </div>
        </aside>
      </main>
    </div>

    <!-- Vollbild Zapping-OSD unten (erscheint beim Kanalwechsel im Vollbild) -->
    ${
      !state.isSidebarOpen && showOsdBanner && activeChannel
        ? `
          <div class="fullscreen-osd-banner">
            <div class="osd-num">${activeChannel.number}</div>
            <div class="osd-info">
              <div class="osd-title-row">
                <span class="osd-name">${escapeHtml(activeChannel.name)}</span>
                <span class="np-status-pill ${statusBadgeClass}">${statusLabel}</span>
              </div>
              <div class="osd-sub-row">
                <span>${activeCatDef.icon} ${escapeHtml(activeCatDef.name)}</span>
                <span>•</span>
                <span>Drücke <strong>OK / Enter</strong> für Kategorien &amp; Senderliste</span>
                <span>•</span>
                <span><strong>CH+ / CH-</strong> zum Umschalten</span>
              </div>
            </div>
            <div class="osd-clock">${escapeHtml(clockText)}</div>
          </div>
        `
        : ''
    }

    <!-- Custom M3U URL Modal -->
    ${
      state.focusZone === 'custom-url-modal'
        ? `
          <div class="modal-backdrop">
            <div class="modal-dialog">
              <h3>🔗 Eigene M3U / M3U8 Playlist laden</h3>
              <p>Gib eine beliebige .m3u oder .m3u8 URL ein. Alle Sender werden automatisch nach Kategorien sortiert.</p>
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
                  Playlist laden &amp; kategorisieren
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

    <!-- Samsung Tizen Exit-Bestätigungs-Dialog (Pflicht für Return-Taste auf Hauptebene) -->
    ${
      state.focusZone === 'exit-modal'
        ? `
          <div class="modal-backdrop">
            <div class="modal-dialog">
              <h3>FreeTV IPTV beenden?</h3>
              <p>Möchtest du die App wirklich schließen und zum Samsung Smart Hub zurückkehren?</p>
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
                  App beenden
                </button>
              </div>
            </div>
          </div>
        `
        : ''
    }
  `;
}
