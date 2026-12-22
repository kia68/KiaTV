import './styles/tv.css';
import { IptvChannel, parseM3uPlaylist } from './iptv/m3u-parser';
import { loadChannelsForPreset } from './iptv/playlist-loader';
import { BUILTIN_STARTER_M3U, PLAYLIST_PRESETS } from './iptv/presets';
import { TvStorage } from './iptv/storage';
import { runBatchStreamCheck, setCachedStreamStatus } from './iptv/stream-checker';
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

/**
 * Hält ein Ziel-Element im Scroll-Container sichtbar (Chromium 56 / Tizen 4.0 kompatibel).
 */
function ensureElementInScrollView(
  container: HTMLElement | null,
  target: HTMLElement | null,
  axis: 'x' | 'y'
): void {
  if (!container || !target) return;
  if (axis === 'x') {
    const left = target.offsetLeft;
    const right = left + target.offsetWidth;
    if (left < container.scrollLeft) {
      container.scrollLeft = Math.max(0, left - 8);
    } else if (right > container.scrollLeft + container.clientWidth) {
      container.scrollLeft = right - container.clientWidth + 8;
    }
  } else {
    const top = target.offsetTop;
    const bottom = top + target.offsetHeight;
    if (top < container.scrollTop) {
      container.scrollTop = Math.max(0, top - 8);
    } else if (bottom > container.scrollTop + container.clientHeight) {
      container.scrollTop = bottom - container.clientHeight + 8;
    }
  }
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
  let autoSkipTimer: number | null = null;
  let categoryCheckDebounceTimer: number | null = null;
  let activeCheckAbortController: AbortController | null = null;
  let consecutiveAutoSkips = 0;
  let loadRequestId = 0;
  let streamCheckRunId = 0;

  const cancelBackgroundStreamCheck = () => {
    streamCheckRunId += 1;
    if (categoryCheckDebounceTimer !== null) {
      window.clearTimeout(categoryCheckDebounceTimer);
      categoryCheckDebounceTimer = null;
    }
    if (activeCheckAbortController) {
      try {
        activeCheckAbortController.abort();
      } catch (err) {
        void err;
      }
      activeCheckAbortController = null;
    }
    state.streamCheckProgress = null;
  };

  const cancelAutoSkip = () => {
    if (autoSkipTimer !== null) {
      window.clearTimeout(autoSkipTimer);
      autoSkipTimer = null;
    }
  };

  const cancelNumericJump = () => {
    if (numericTimer !== null) {
      window.clearTimeout(numericTimer);
      numericTimer = null;
    }
    state.numericBuffer = '';
  };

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

  const startBackgroundStreamCheck = (channelsToScan: IptvChannel[], maxChannels: number = 500) => {
    cancelBackgroundStreamCheck();

    // Auf echtem Samsung Tizen TV spielt AVPlay auch Streams ohne CORS-Header nativ ab,
    // und bei Offline-Gerät Starter-Liste nicht leeren.
    if (
      platformInfo.supportsAvPlay ||
      (typeof navigator !== 'undefined' && navigator.onLine === false)
    ) {
      return;
    }

    const runId = ++streamCheckRunId;
    const total = Math.min(channelsToScan.length, maxChannels);
    if (total === 0) {
      return;
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    activeCheckAbortController = controller;
    state.streamCheckProgress = { checked: 0, total };
    render();

    runBatchStreamCheck(channelsToScan, {
      concurrency: 10,
      maxChannels,
      timeoutMs: 4000,
      signal: controller ? controller.signal : undefined,
      isCancelled: () => runId !== streamCheckRunId,
      onBatch: ({ checked, total: batchTotal, newlyOffline, newlyOnline }) => {
        if (runId !== streamCheckRunId) return;

        let changed = false;
        for (const url of newlyOffline) {
          if (!state.offlineUrls.has(url)) {
            state.offlineUrls.add(url);
            changed = true;
          }
        }
        for (const url of newlyOnline) {
          if (state.offlineUrls.has(url)) {
            state.offlineUrls.delete(url);
            changed = true;
          }
        }

        state.streamCheckProgress =
          checked >= batchTotal ? null : { checked, total: batchTotal };

        if (changed) {
          recomputeDerivedData(state);
        }
        render();
      },
    }).catch(() => {
      if (runId === streamCheckRunId) {
        state.streamCheckProgress = null;
        render();
      }
    });
  };

  const scheduleCategoryStreamCheck = () => {
    if (state.allChannels.length <= 500) return;
    if (categoryCheckDebounceTimer !== null) {
      window.clearTimeout(categoryCheckDebounceTimer);
    }
    categoryCheckDebounceTimer = window.setTimeout(() => {
      categoryCheckDebounceTimer = null;
      startBackgroundStreamCheck(state.filteredChannels, 60);
    }, 250);
  };

  const player = new HybridTvPlayer(videoEl, avObjectEl, (update) => {
    playerStatus = update;

    if (update.status === 'playing') {
      consecutiveAutoSkips = 0;
      if (state.activeChannel) {
        setCachedStreamStatus(state.activeChannel.url, true);
        if (state.offlineUrls.has(state.activeChannel.url)) {
          state.offlineUrls.delete(state.activeChannel.url);
          recomputeDerivedData(state);
        }
      }
    } else if (update.status === 'error' && state.activeChannel) {
      // Desktop-Hinweis für fehlendes AVPlay nicht als defekten Stream werten
      const isDesktopAvPlayHint =
        player.getEngineMode() === 'avplay' && !platformInfo.supportsAvPlay;
      const isModalOpen =
        state.focusZone === 'exit-modal' || state.focusZone === 'custom-url-modal';

      if (!isDesktopAvPlayHint) {
        const failedUrl = state.activeChannel.url;
        const prevIdx = Math.max(0, state.focusedChannelIndex);
        setCachedStreamStatus(failedUrl, false);
        if (!state.offlineUrls.has(failedUrl)) {
          state.offlineUrls.add(failedUrl);
          recomputeDerivedData(state);
        }

        // Bei aktivem Offline-Filter automatisch zum nächsten Nachfolger-Sender springen (max. 5x)
        if (state.hideOfflineChannels && !isModalOpen && consecutiveAutoSkips < 5) {
          const pool =
            state.filteredChannels.length > 0
              ? state.filteredChannels
              : state.allChannels.filter((c) => !state.offlineUrls.has(c.url));
          const candidateAtPos = pool.length > 0 ? pool[Math.min(prevIdx, pool.length - 1)] : undefined;
          const nextChannel =
            candidateAtPos && candidateAtPos.url !== failedUrl
              ? candidateAtPos
              : pool.find((c) => c.url !== failedUrl);
          if (nextChannel) {
            consecutiveAutoSkips += 1;
            cancelAutoSkip();
            playerStatus = {
              ...update,
              message: 'Sender offline — wechsle automatisch zum nächsten Live-Sender...',
            };
            autoSkipTimer = window.setTimeout(() => {
              autoSkipTimer = null;
              if (
                !state.hideOfflineChannels ||
                state.focusZone === 'exit-modal' ||
                state.focusZone === 'custom-url-modal'
              ) {
                return;
              }
              playChannel(nextChannel, true);
            }, 450);
          }
        }
      }
    }

    render();
  });

  const playChannel = (channel: IptvChannel, isAutoSkip: boolean = false) => {
    cancelAutoSkip();
    if (!isAutoSkip) {
      consecutiveAutoSkips = 0;
    }
    state.activeChannel = channel;
    state.recentUrls = storage.pushRecentChannel(channel.url);
    recomputeDerivedData(state);
    const filteredIdx = state.filteredChannels.findIndex((c) => c.url === channel.url);
    if (filteredIdx >= 0) {
      state.focusedChannelIndex = filteredIdx;
    }
    triggerOsdBanner();
    player.play(channel.url);
    render();
  };

  const loadPreset = async (presetId: string) => {
    const reqId = ++loadRequestId;
    cancelBackgroundStreamCheck();
    cancelAutoSkip();
    consecutiveAutoSkips = 0;
    state.activePresetId = presetId;
    storage.setPresetId(presetId);
    state.isLoadingPlaylist = true;
    state.playlistStatusText = 'Lade & kategorisiere Sender...';
    render();

    const result = await loadChannelsForPreset(presetId, state.customM3uUrl);
    // Veraltete Antworten aus früheren Preset-Wechseln verwerfen
    if (reqId !== loadRequestId) return;

    state.allChannels = result.channels;
    state.isLoadingPlaylist = false;
    state.playlistStatusText =
      result.loadedRemoteCount === 0
        ? result.sourceLabel
        : `${result.channels.length} Sender (${result.sourceLabel})`;
    state.activeCategoryId = 'all';
    state.focusedCategoryIndex = 0;
    state.focusedChannelIndex = 0;
    recomputeDerivedData(state);

    if (!state.activeChannel && state.filteredChannels.length > 0) {
      playChannel(state.filteredChannels[0]);
    } else {
      render();
    }

    // Automatischer Live-Check nur wenn Remote-Playlist geladen wurde (sonst Offline-Starter schützen!)
    if (result.loadedRemoteCount > 0) {
      const scanTarget =
        state.allChannels.length <= 500 ? state.allChannels : state.filteredChannels;
      const scanLimit = state.allChannels.length <= 500 ? 500 : 80;
      startBackgroundStreamCheck(scanTarget, scanLimit);
    }
  };

  const render = () => {
    const nextHtml = renderTvAppHtml(
      state,
      platformInfo,
      playerStatus,
      player.getEngineMode(),
      showOsdBanner,
      formatClock()
    );

    const activeEl = document.activeElement as HTMLElement | null;
    const isTypingInSearch =
      state.isSidebarOpen && activeEl?.id === 'tv-search-input' && state.focusZone === 'search';
    const isTypingInCustomUrl =
      activeEl?.id === 'custom-m3u-input' &&
      state.focusZone === 'custom-url-modal' &&
      state.customUrlModalFocus === 'input';

    // IME- & Cursor-Schutz: Bei aktivem Text-Input niemals das <input>-Element durch innerHTML zerstören!
    if (isTypingInSearch) {
      const inputEl = activeEl as HTMLInputElement;
      if (inputEl.value !== state.searchQuery) {
        inputEl.value = state.searchQuery;
      }
      const tmp = document.createElement('div');
      tmp.innerHTML = nextHtml;
      const patchSelectors = [
        '.categories-panel',
        '.channels-panel',
        '.preview-info-panel',
        '.clock-block',
      ];
      for (const selector of patchSelectors) {
        const currentEl = appRoot.querySelector(selector);
        const freshEl = tmp.querySelector(selector);
        if (currentEl && freshEl) {
          currentEl.innerHTML = freshEl.innerHTML;
        }
      }
      const searchBox = appRoot.querySelector('.search-box');
      if (searchBox) {
        searchBox.classList.add('is-focused');
      }
      return;
    }

    if (isTypingInCustomUrl) {
      const clockTime = appRoot.querySelector('.clock-time');
      if (clockTime) {
        clockTime.textContent = formatClock();
      }
      return;
    }

    // Scrollpositionen vor DOM-Update sichern
    const prevPresetsBar = appRoot.querySelector<HTMLElement>('.presets-bar');
    const prevCategoriesList = appRoot.querySelector<HTMLElement>('.categories-list');
    const savedPresetsScrollLeft = prevPresetsBar ? prevPresetsBar.scrollLeft : 0;
    const savedCategoriesScrollTop = prevCategoriesList ? prevCategoriesList.scrollTop : 0;

    appRoot.innerHTML = nextHtml;

    // Scrollpositionen wiederherstellen und Fokus/Auswahl sichtbar halten
    const nextPresetsBar = appRoot.querySelector<HTMLElement>('.presets-bar');
    const nextCategoriesList = appRoot.querySelector<HTMLElement>('.categories-list');
    if (nextPresetsBar) {
      nextPresetsBar.scrollLeft = savedPresetsScrollLeft;
      const presetTarget =
        nextPresetsBar.querySelector<HTMLElement>('.preset-pill.is-focused') ??
        nextPresetsBar.querySelector<HTMLElement>('.preset-pill.is-active');
      ensureElementInScrollView(nextPresetsBar, presetTarget, 'x');
    }
    if (nextCategoriesList) {
      nextCategoriesList.scrollTop = savedCategoriesScrollTop;
      const catTarget =
        nextCategoriesList.querySelector<HTMLElement>('.category-row.is-focused') ??
        nextCategoriesList.querySelector<HTMLElement>('.category-row.is-active');
      ensureElementInScrollView(nextCategoriesList, catTarget, 'y');
    }

    // Fokus-Synchronisation ausschließlich anhand von state.focusZone (verhindert Focus-Trap!)
    const searchEl = document.getElementById('tv-search-input') as HTMLInputElement | null;
    if (state.focusZone === 'search') {
      if (searchEl) {
        searchEl.focus();
        searchEl.setSelectionRange(searchEl.value.length, searchEl.value.length);
      }
    } else if (state.focusZone === 'custom-url-modal' && state.customUrlModalFocus === 'input') {
      const customEl = document.getElementById('custom-m3u-input') as HTMLInputElement | null;
      if (customEl) {
        customEl.focus();
        customEl.setSelectionRange(customEl.value.length, customEl.value.length);
      }
    } else if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
  };

  // Wenn der Nutzer per Maus/Pointer in ein Eingabefeld klickt, FocusZone synchronisieren
  appRoot.addEventListener('focusin', (e) => {
    const target = e.target as HTMLElement;
    if (target.id === 'tv-search-input' && state.focusZone !== 'search') {
      state.focusZone = 'search';
      appRoot.querySelectorAll('.is-focused').forEach((el) => el.classList.remove('is-focused'));
      appRoot.querySelector('.search-box')?.classList.add('is-focused');
    } else if (
      target.id === 'custom-m3u-input' &&
      (state.focusZone !== 'custom-url-modal' || state.customUrlModalFocus !== 'input')
    ) {
      state.focusZone = 'custom-url-modal';
      state.customUrlModalFocus = 'input';
      appRoot.querySelectorAll('.modal-dialog .is-focused').forEach((el) => el.classList.remove('is-focused'));
      target.classList.add('is-focused');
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
          cancelNumericJump();
          cancelAutoSkip();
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
        scheduleCategoryStreamCheck();
      }
    } else if (action === 'toggle-hide-offline') {
      cancelAutoSkip();
      state.hideOfflineChannels = !state.hideOfflineChannels;
      recomputeDerivedData(state);
      render();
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
    const prevCategoryId = state.activeCategoryId;
    const effects = reduceTvAction(state, action);

    if (state.focusZone === 'exit-modal' || state.focusZone === 'custom-url-modal') {
      cancelNumericJump();
      cancelAutoSkip();
    }

    if (effects.exitApp) {
      exitTvApp();
      return;
    }

    if (effects.scheduleNumericJump) {
      if (numericTimer !== null) {
        window.clearTimeout(numericTimer);
      }
      numericTimer = window.setTimeout(() => {
        numericTimer = null;
        if (state.focusZone === 'exit-modal' || state.focusZone === 'custom-url-modal') {
          state.numericBuffer = '';
          return;
        }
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

    if (effects.stopPlayback) {
      cancelAutoSkip();
      player.stop();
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

    if (state.activeCategoryId !== prevCategoryId) {
      scheduleCategoryStreamCheck();
    }
  });

  // Samsung Tizen Multitasking Visibility Lifecycle (Suspend/Restore)
  registerVisibilityLifecycle({
    onSuspend: () => player.suspend(),
    onRestore: () => player.restore(),
  });

  // Fenstergröße (z.B. 720p vs 1080p) dynamisch neu berechnen
  window.addEventListener('resize', () => render());

  // Uhrzeit jede halbe Minute aktualisieren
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

const webapisReady = (window as unknown as { __webapisReady?: Promise<void> }).__webapisReady;
if (webapisReady && typeof webapisReady.then === 'function') {
  webapisReady.then(() => bootstrapTvApp());
} else {
  bootstrapTvApp();
}
