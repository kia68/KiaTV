import './styles/tv.css';
import { IptvChannel, parseM3uPlaylist } from './iptv/m3u-parser';
import { loadChannelsForPreset } from './iptv/playlist-loader';
import { BUILTIN_STARTER_M3U, PLAYLIST_PRESETS } from './iptv/presets';
import { TvStorage } from './iptv/storage';
import {
  createInitialTvState,
  recomputeDerivedData,
  reduceTvAction,
} from './navigation/tv-state';
import { detectPlatform } from './platform/detect';
import { attachTvInputListener } from './platform/input-adapter';
import { exitTvApp, registerVisibilityLifecycle } from './platform/lifecycle';
import { HybridTvPlayer, PlayerStatusUpdate } from './platform/player-adapter';
import { renderTvAppHtml } from './ui/tv-renderer';

function formatClock(now: Date = new Date()): string {
  return now.toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function bootstrapTvApp(): void {
  const appRoot = document.getElementById('app');
  const videoEl = document.getElementById('html5-player') as HTMLVideoElement | null;
  const avObjectEl = document.getElementById('av-player');

  if (!appRoot || !videoEl) {
    return;
  }

  const platformInfo = detectPlatform();
  const storage = new TvStorage();
  const starterChannels = parseM3uPlaylist(BUILTIN_STARTER_M3U);

  const state = createInitialTvState(
    starterChannels,
    storage.getFavorites(),
    storage.getRecentChannels(),
    storage.getPresetId('dach-smart'),
    storage.getCustomM3uUrl()
  );

  let playerStatus: PlayerStatusUpdate = {
    status: 'idle',
    activeEngine: 'hls.js',
  };

  let showOsdBanner = false;
  let osdTimer: number | null = null;
  let numericTimer: number | null = null;

  const triggerOsdBanner = () => {
    showOsdBanner = true;
    if (osdTimer !== null) {
      window.clearTimeout(osdTimer);
    }
    osdTimer = window.setTimeout(() => {
      showOsdBanner = false;
      render();
    }, 4500);
  };

  const player = new HybridTvPlayer(videoEl, avObjectEl, (update) => {
    playerStatus = update;
    render();
  });

  const playChannel = (channel: IptvChannel) => {
    state.activeChannel = channel;
    state.recentUrls = storage.pushRecentChannel(channel.url);
    recomputeDerivedData(state);
    triggerOsdBanner();
    player.play(channel.url);
    render();
  };

  const loadPreset = async (presetId: string) => {
    state.activePresetId = presetId;
    storage.setPresetId(presetId);
    state.isLoadingPlaylist = true;
    state.playlistStatusText = 'Lade & kategorisiere Sender...';
    render();

    const result = await loadChannelsForPreset(presetId, state.customM3uUrl);
    state.allChannels = result.channels;
    state.isLoadingPlaylist = false;
    state.playlistStatusText = `${result.channels.length} Sender (${result.sourceLabel})`;
    state.activeCategoryId = 'all';
    state.focusedCategoryIndex = 0;
    state.focusedChannelIndex = 0;
    recomputeDerivedData(state);

    if (!state.activeChannel && state.filteredChannels.length > 0) {
      playChannel(state.filteredChannels[0]);
    } else {
      render();
    }
  };

  const render = () => {
    appRoot.innerHTML = renderTvAppHtml(
      state,
      platformInfo,
      playerStatus,
      player.getEngineMode(),
      showOsdBanner,
      formatClock()
    );

    // Fokus-Synchronisation ausschließlich anhand von state.focusZone (verhindert Focus-Trap!)
    const searchEl = document.getElementById('tv-search-input') as HTMLInputElement | null;
    if (state.focusZone === 'search') {
      if (searchEl) {
        searchEl.focus();
        searchEl.setSelectionRange(searchEl.value.length, searchEl.value.length);
      }
    } else if (state.focusZone === 'custom-url-modal' && state.customUrlModalFocus === 'input') {
      const customEl = document.getElementById('custom-m3u-input') as HTMLInputElement | null;
      customEl?.focus();
    } else if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
  };

  // Wenn der Nutzer per Maus/Pointer ins Suchfeld klickt, FocusZone synchronisieren
  appRoot.addEventListener('focusin', (e) => {
    const target = e.target as HTMLElement;
    if (target.id === 'tv-search-input' && state.focusZone !== 'search') {
      state.focusZone = 'search';
    }
  });

  // Input-Events für Suche & Custom URL über Event-Delegation
  appRoot.addEventListener('input', (e) => {
    const target = e.target as HTMLInputElement;
    if (target.id === 'tv-search-input') {
      state.focusZone = 'search';
      state.searchQuery = target.value;
      state.focusedChannelIndex = 0;
      recomputeDerivedData(state);
      render();
    } else if (target.id === 'custom-m3u-input') {
      state.customM3uUrl = target.value;
    }
  });

  // Maus- & Touch-Unterstützung (für Browser-Test & Smart-Remote Pointer)
  appRoot.addEventListener('click', (e) => {
    player.unmute();
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
    if (!target) return;

    const action = target.dataset.action;
    if (action === 'select-preset') {
      const idx = Number(target.dataset.presetIndex ?? 0);
      state.focusedPresetIndex = idx;
      state.focusZone = 'presets';
      const chosen = PLAYLIST_PRESETS[idx];
      if (chosen) {
        if (chosen.id === 'custom') {
          state.customUrlModalFocus = 'input';
          state.focusZone = 'custom-url-modal';
          render();
        } else {
          loadPreset(chosen.id);
        }
      }
    } else if (action === 'select-category') {
      const idx = Number(target.dataset.categoryIndex ?? 0);
      const cat = state.categories[idx];
      if (cat) {
        state.focusedCategoryIndex = idx;
        state.activeCategoryId = cat.id;
        state.focusedChannelIndex = 0;
        recomputeDerivedData(state);
        state.focusZone = state.filteredChannels.length > 0 ? 'channels' : 'categories';
        render();
      }
    } else if (action === 'select-channel') {
      const idx = Number(target.dataset.channelIndex ?? 0);
      const ch = state.filteredChannels[idx];
      if (ch) {
        state.focusedChannelIndex = idx;
        state.focusZone = 'channels';
        playChannel(ch);
      }
    } else if (action === 'toggle-fav') {
      e.stopPropagation();
      const idx = Number(target.dataset.channelIndex ?? 0);
      const ch = state.filteredChannels[idx];
      if (ch) {
        state.favoriteUrls = storage.toggleFavorite(ch.url);
        recomputeDerivedData(state);
        render();
      }
    } else if (action === 'fullscreen') {
      state.isSidebarOpen = false;
      triggerOsdBanner();
      render();
    } else if (action === 'cycle-engine') {
      player.cycleEngineMode();
      render();
    } else if (action === 'save-custom-url') {
      storage.setCustomM3uUrl(state.customM3uUrl);
      state.focusZone = 'channels';
      loadPreset('custom');
    } else if (action === 'cancel-custom-url') {
      state.focusZone = 'presets';
      render();
    } else if (action === 'cancel-exit') {
      state.focusZone = state.previousFocusZone;
      render();
    } else if (action === 'confirm-exit') {
      exitTvApp();
    }
  });

  // Fernbedienungs-Steuerung (Samsung Tizen, Android TV, Fire TV & Tastatur)
  attachTvInputListener((action) => {
    player.unmute();
    const effects = reduceTvAction(state, action);

    if (effects.exitApp) {
      exitTvApp();
      return;
    }

    if (effects.scheduleNumericJump) {
      if (numericTimer !== null) {
        window.clearTimeout(numericTimer);
      }
      numericTimer = window.setTimeout(() => {
        const targetNumber = Number(state.numericBuffer);
        state.numericBuffer = '';
        const match = state.allChannels.find((c) => c.number === targetNumber);
        if (match) {
          playChannel(match);
        } else {
          render();
        }
      }, 1200);
      render();
      return;
    }

    if (effects.toggleFavoriteChannel) {
      state.favoriteUrls = storage.toggleFavorite(effects.toggleFavoriteChannel.url);
      recomputeDerivedData(state);
    }

    if (effects.cyclePlayerEngine) {
      player.cycleEngineMode();
    }

    if (effects.togglePlayPause) {
      player.togglePlayPause();
    }

    if (effects.saveCustomUrl !== undefined) {
      storage.setCustomM3uUrl(effects.saveCustomUrl);
      loadPreset('custom');
      return;
    }

    if (effects.loadPresetId) {
      loadPreset(effects.loadPresetId);
      return;
    }

    if (effects.playChannel) {
      playChannel(effects.playChannel);
      return;
    }

    if (!state.isSidebarOpen) {
      triggerOsdBanner();
    }

    render();
  });

  // Samsung Tizen Multitasking Visibility Lifecycle (Suspend/Restore)
  registerVisibilityLifecycle({
    onSuspend: () => player.suspend(),
    onRestore: () => player.restore(),
  });

  // Uhrzeit jede Minute aktualisieren
  window.setInterval(() => render(), 30000);

  // Starte sofort mit dem letzten oder ersten Sender + lade gewählte Playlist im Hintergrund nach
  const lastUrl = storage.getLastChannelUrl();
  const initialChannel =
    state.allChannels.find((c) => c.url === lastUrl) ?? state.allChannels[0] ?? null;

  render();
  if (initialChannel) {
    playChannel(initialChannel);
  }
  loadPreset(state.activePresetId);
}

bootstrapTvApp();
