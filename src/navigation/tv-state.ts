import {
  buildCategories,
  filterChannels,
  IptvCategory,
  IptvChannel,
} from '../iptv/m3u-parser';
import { PLAYLIST_PRESETS } from '../iptv/presets';
import { extractDigitFromAction, TvKeyAction } from '../platform/input-adapter';

export type FocusZone = 'presets' | 'categories' | 'channels' | 'search' | 'exit-modal' | 'custom-url-modal';

export interface TvAppState {
  allChannels: IptvChannel[];
  categories: IptvCategory[];
  filteredChannels: IptvChannel[];
  favoriteUrls: Set<string>;
  recentUrls: string[];
  offlineUrls: Set<string>;
  hideOfflineChannels: boolean;
  streamCheckProgress: { checked: number; total: number } | null;

  activePresetId: string;
  focusedPresetIndex: number;

  activeCategoryId: string;
  focusedCategoryIndex: number;

  focusedChannelIndex: number;
  activeChannel: IptvChannel | null;

  searchQuery: string;
  focusZone: FocusZone;
  previousFocusZone: FocusZone;

  isSidebarOpen: boolean;
  exitModalConfirmFocused: boolean; // true = "Beenden", false = "Abbrechen"
  customUrlModalFocus: 'input' | 'save' | 'cancel';
  customM3uUrl: string;

  numericBuffer: string;
  isLoadingPlaylist: boolean;
  playlistStatusText: string;
}

export function createInitialTvState(
  channels: IptvChannel[],
  favoriteUrls: Set<string>,
  recentUrls: string[],
  presetId: string = 'dach-smart',
  customM3uUrl: string = ''
): TvAppState {
  const categories = buildCategories(channels, favoriteUrls, recentUrls);
  const filteredChannels = filterChannels(channels, 'all', '', favoriteUrls, recentUrls);
  const presetIdx = Math.max(
    0,
    PLAYLIST_PRESETS.findIndex((p) => p.id === presetId)
  );

  return {
    allChannels: channels,
    categories,
    filteredChannels,
    favoriteUrls,
    recentUrls,
    offlineUrls: new Set<string>(),
    hideOfflineChannels: true,
    streamCheckProgress: null,
    activePresetId: presetId,
    focusedPresetIndex: presetIdx,
    activeCategoryId: 'all',
    focusedCategoryIndex: 0,
    focusedChannelIndex: 0,
    activeChannel: filteredChannels[0] ?? null,
    searchQuery: '',
    focusZone: 'channels',
    previousFocusZone: 'channels',
    isSidebarOpen: true,
    exitModalConfirmFocused: false,
    customUrlModalFocus: 'input',
    customM3uUrl,
    numericBuffer: '',
    isLoadingPlaylist: false,
    playlistStatusText: `${channels.length} Sender bereit`,
  };
}

export function recomputeDerivedData(state: TvAppState): void {
  // Sicherheitsnetz für TV-Fernbedienung: niemals alle Sender komplett ausblenden (Dead-End verhindern)
  if (
    state.hideOfflineChannels &&
    state.allChannels.length > 0 &&
    state.allChannels.every((c) => state.offlineUrls.has(c.url))
  ) {
    state.hideOfflineChannels = false;
  }

  const excludedUrls = state.hideOfflineChannels ? state.offlineUrls : undefined;
  state.categories = buildCategories(
    state.allChannels,
    state.favoriteUrls,
    state.recentUrls,
    excludedUrls
  );
  const catExists = state.categories.some((c) => c.id === state.activeCategoryId);
  if (!catExists) {
    state.activeCategoryId = 'all';
    state.focusedCategoryIndex = 0;
  } else {
    state.focusedCategoryIndex = Math.max(
      0,
      state.categories.findIndex((c) => c.id === state.activeCategoryId)
    );
  }

  state.filteredChannels = filterChannels(
    state.allChannels,
    state.activeCategoryId,
    state.searchQuery,
    state.favoriteUrls,
    state.recentUrls,
    excludedUrls
  );

  if (state.focusedChannelIndex >= state.filteredChannels.length) {
    state.focusedChannelIndex = Math.max(0, state.filteredChannels.length - 1);
  }

  // Wenn die aktuelle Kategorie leer geworden ist (z.B. letzter Favorit entfernt),
  // Fokus nicht in einer leeren Senderliste hängen lassen, sondern auf 'categories' setzen.
  if (state.filteredChannels.length === 0 && state.focusZone === 'channels') {
    state.focusZone = state.searchQuery ? 'search' : 'categories';
  }
}

export interface TvCommandEffects {
  playChannel?: IptvChannel;
  loadPresetId?: string;
  openCustomUrlModal?: boolean;
  saveCustomUrl?: string;
  toggleFavoriteChannel?: IptvChannel;
  cyclePlayerEngine?: boolean;
  togglePlayPause?: boolean;
  stopPlayback?: boolean;
  exitApp?: boolean;
  scheduleNumericJump?: boolean;
  focusSearchElement?: boolean;
}

/**
 * Verarbeitet jede TV-Fernbedienungs-Aktion deterministisch und gibt Seiteneffekte zurück.
 */
export function reduceTvAction(state: TvAppState, action: TvKeyAction): TvCommandEffects {
  const effects: TvCommandEffects = {};

  if (action === 'EXIT') {
    effects.exitApp = true;
    return effects;
  }

  // 1. Exit-Bestätigungs-Modal (isoliert vor Zapping / Medientasten / Ziffern)
  if (state.focusZone === 'exit-modal') {
    if (action === 'LEFT') {
      state.exitModalConfirmFocused = false;
    } else if (action === 'RIGHT') {
      state.exitModalConfirmFocused = true;
    } else if (action === 'BACK') {
      state.focusZone = state.previousFocusZone;
    } else if (action === 'ENTER') {
      if (state.exitModalConfirmFocused) {
        effects.exitApp = true;
      } else {
        state.focusZone = state.previousFocusZone;
      }
    }
    return effects;
  }

  // 2. Custom-M3U-URL Modal (isoliert vor Zapping / Medientasten / Ziffern)
  if (state.focusZone === 'custom-url-modal') {
    if (action === 'BACK') {
      state.focusZone = 'presets';
      return effects;
    }
    if (action === 'DOWN') {
      if (state.customUrlModalFocus === 'input') {
        state.customUrlModalFocus = 'save';
      }
    } else if (action === 'UP') {
      state.customUrlModalFocus = 'input';
    } else if (action === 'LEFT') {
      if (state.customUrlModalFocus === 'cancel') state.customUrlModalFocus = 'save';
    } else if (action === 'RIGHT') {
      if (state.customUrlModalFocus === 'save') state.customUrlModalFocus = 'cancel';
    } else if (action === 'ENTER') {
      if (state.customUrlModalFocus === 'input') {
        state.customUrlModalFocus = 'save';
      } else if (state.customUrlModalFocus === 'save') {
        effects.saveCustomUrl = state.customM3uUrl;
        state.focusZone = 'channels';
      } else if (state.customUrlModalFocus === 'cancel') {
        state.focusZone = 'presets';
      }
    }
    return effects;
  }

  // Zifferntasten (0-9) für direkte Kanalwahl
  const digit = extractDigitFromAction(action);
  if (digit !== null) {
    if (state.numericBuffer.length < 4) {
      state.numericBuffer += String(digit);
      effects.scheduleNumericJump = true;
    }
    return effects;
  }

  // Farbtasten funktionieren global (außer in Modals)
  if (action === 'GREEN') {
    state.isSidebarOpen = !state.isSidebarOpen;
    return effects;
  }
  if (action === 'YELLOW') {
    const targetChannel =
      state.isSidebarOpen && state.focusZone === 'channels'
        ? state.filteredChannels[state.focusedChannelIndex] ?? state.activeChannel
        : state.activeChannel;
    if (targetChannel) {
      effects.toggleFavoriteChannel = targetChannel;
    }
    return effects;
  }
  if (action === 'BLUE') {
    effects.cyclePlayerEngine = true;
    return effects;
  }
  if (action === 'RED') {
    state.isSidebarOpen = true;
    state.focusZone = 'presets';
    return effects;
  }

  // Channel Up / Down Zapping (in "Zuletzt gesehen" über allChannels zappen, um 2-Sender-Schleife zu vermeiden)
  if (action === 'CHANNEL_UP' || action === 'CHANNEL_DOWN') {
    const useAllList = state.activeCategoryId === 'recent' || state.filteredChannels.length === 0;
    const rawList = useAllList ? state.allChannels : state.filteredChannels;
    const list =
      state.hideOfflineChannels && state.offlineUrls.size > 0
        ? rawList.filter((c) => !state.offlineUrls.has(c.url))
        : rawList;
    if (list.length === 0) return effects;

    const currentIdx = state.activeChannel
      ? list.findIndex((c) => c.url === state.activeChannel?.url)
      : 0;
    const delta = action === 'CHANNEL_UP' ? 1 : -1;
    const nextIdx = (Math.max(0, currentIdx) + delta + list.length) % list.length;
    const nextChannel = list[nextIdx];
    if (!useAllList) {
      state.focusedChannelIndex = nextIdx;
    }
    state.activeChannel = nextChannel;
    effects.playChannel = nextChannel;
    return effects;
  }

  if (action === 'PLAY' || action === 'PAUSE' || action === 'PLAY_PAUSE') {
    effects.togglePlayPause = true;
    return effects;
  }

  if (action === 'STOP') {
    effects.stopPlayback = true;
    return effects;
  }

  // 3. Vollbild-Modus (wenn Sidebar ausgeblendet ist)
  if (!state.isSidebarOpen) {
    if (action === 'ENTER' || action === 'LEFT' || action === 'RIGHT') {
      state.isSidebarOpen = true;
      state.focusZone = state.filteredChannels.length > 0 ? 'channels' : 'categories';
    } else if (action === 'UP') {
      return reduceTvAction(state, 'CHANNEL_UP');
    } else if (action === 'DOWN') {
      return reduceTvAction(state, 'CHANNEL_DOWN');
    } else if (action === 'BACK') {
      state.isSidebarOpen = true;
      state.focusZone = state.filteredChannels.length > 0 ? 'channels' : 'categories';
    }
    return effects;
  }

  // 4. Wenn Sidebar offen ist und BACK gedrückt wird:
  if (action === 'BACK') {
    if (state.searchQuery) {
      state.searchQuery = '';
      recomputeDerivedData(state);
      return effects;
    }
    if (state.focusZone === 'search' || state.focusZone === 'presets') {
      state.focusZone = state.filteredChannels.length > 0 ? 'channels' : 'categories';
      return effects;
    }
    if (state.focusZone === 'channels') {
      state.focusZone = 'categories';
      return effects;
    }
    // In 'categories' -> öffne Exit-Dialog (Samsung Tizen Zertifizierungs-Standard)
    state.previousFocusZone = state.focusZone;
    state.exitModalConfirmFocused = false;
    state.focusZone = 'exit-modal';
    return effects;
  }

  // 5. Navigation in Zone: 'presets' (Obere Leiste: Länderauswahl / M3U-Quellen)
  if (state.focusZone === 'presets') {
    if (action === 'LEFT') {
      state.focusedPresetIndex = Math.max(0, state.focusedPresetIndex - 1);
    } else if (action === 'RIGHT') {
      if (state.focusedPresetIndex < PLAYLIST_PRESETS.length - 1) {
        state.focusedPresetIndex++;
      } else {
        state.focusZone = 'search';
        effects.focusSearchElement = true;
      }
    } else if (action === 'DOWN') {
      state.focusZone = 'categories';
    } else if (action === 'ENTER') {
      const chosen = PLAYLIST_PRESETS[state.focusedPresetIndex];
      if (chosen) {
        if (chosen.id === 'custom') {
          state.customUrlModalFocus = 'input';
          state.focusZone = 'custom-url-modal';
          effects.openCustomUrlModal = true;
        } else {
          state.activePresetId = chosen.id;
          effects.loadPresetId = chosen.id;
        }
      }
    }
    return effects;
  }

  // 6. Navigation in Zone: 'search' (Suchfeld oben rechts)
  if (state.focusZone === 'search') {
    if (action === 'LEFT') {
      state.focusZone = 'presets';
    } else if (action === 'DOWN' || action === 'ENTER') {
      state.focusZone = state.filteredChannels.length > 0 ? 'channels' : 'categories';
    }
    return effects;
  }

  // 7. Navigation in Zone: 'categories' (Linke Spalte: Kategorien)
  if (state.focusZone === 'categories') {
    if (action === 'UP') {
      if (state.focusedCategoryIndex === 0) {
        state.focusZone = 'presets';
      } else {
        state.focusedCategoryIndex--;
        const cat = state.categories[state.focusedCategoryIndex];
        if (cat) {
          state.activeCategoryId = cat.id;
          state.focusedChannelIndex = 0;
          recomputeDerivedData(state);
        }
      }
    } else if (action === 'DOWN') {
      if (state.focusedCategoryIndex < state.categories.length - 1) {
        state.focusedCategoryIndex++;
        const cat = state.categories[state.focusedCategoryIndex];
        if (cat) {
          state.activeCategoryId = cat.id;
          state.focusedChannelIndex = 0;
          recomputeDerivedData(state);
        }
      }
    } else if (action === 'RIGHT' || action === 'ENTER') {
      if (state.filteredChannels.length > 0) {
        state.focusZone = 'channels';
      }
    }
    return effects;
  }

  // 8. Navigation in Zone: 'channels' (Mittlere Spalte: Senderliste der Kategorie)
  if (state.focusZone === 'channels') {
    if (action === 'UP') {
      if (state.focusedChannelIndex === 0) {
        state.focusZone = 'search';
        effects.focusSearchElement = true;
      } else {
        state.focusedChannelIndex--;
      }
    } else if (action === 'DOWN') {
      if (state.focusedChannelIndex < state.filteredChannels.length - 1) {
        state.focusedChannelIndex++;
      }
    } else if (action === 'LEFT') {
      state.focusZone = 'categories';
    } else if (action === 'RIGHT') {
      // Rechts auf der Senderliste blendet die Sidebar aus -> Vollbild-TV
      state.isSidebarOpen = false;
    } else if (action === 'ENTER') {
      const selected = state.filteredChannels[state.focusedChannelIndex];
      if (selected) {
        if (state.activeChannel?.url === selected.url) {
          // Zweites ENTER auf demselben laufenden Sender -> Vollbild öffnen!
          state.isSidebarOpen = false;
        } else {
          state.activeChannel = selected;
          effects.playChannel = selected;
        }
      }
    }
    return effects;
  }

  return effects;
}
