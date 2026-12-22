const STORAGE_KEYS = {
  FAVORITES: 'samsung_iptv_favorites_v1',
  RECENT: 'samsung_iptv_recent_v1',
  PRESET_ID: 'samsung_iptv_preset_id_v1',
  CUSTOM_M3U_URL: 'samsung_iptv_custom_m3u_v1',
  LAST_CHANNEL_URL: 'samsung_iptv_last_channel_url_v1',
} as const;

const MAX_RECENT_CHANNELS = 25;

export class TvStorage {
  private store: Storage | null;

  constructor(customStorage?: Storage) {
    if (customStorage) {
      this.store = customStorage;
    } else {
      try {
        this.store = typeof window !== 'undefined' ? window.localStorage : null;
      } catch {
        this.store = null;
      }
    }
  }

  public getFavorites(): Set<string> {
    try {
      const raw = this.store?.getItem(STORAGE_KEYS.FAVORITES);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
    } catch {
      return new Set();
    }
  }

  public toggleFavorite(channelUrl: string): Set<string> {
    const favs = this.getFavorites();
    if (favs.has(channelUrl)) {
      favs.delete(channelUrl);
    } else {
      favs.add(channelUrl);
    }
    try {
      this.store?.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(Array.from(favs)));
    } catch {
      // Ignore storage quota errors
    }
    return favs;
  }

  public getRecentChannels(): string[] {
    try {
      const raw = this.store?.getItem(STORAGE_KEYS.RECENT);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }

  public pushRecentChannel(channelUrl: string): string[] {
    const current = this.getRecentChannels().filter((u) => u !== channelUrl);
    const updated = [channelUrl, ...current].slice(0, MAX_RECENT_CHANNELS);
    try {
      this.store?.setItem(STORAGE_KEYS.RECENT, JSON.stringify(updated));
      this.store?.setItem(STORAGE_KEYS.LAST_CHANNEL_URL, channelUrl);
    } catch {
      // Ignore
    }
    return updated;
  }

  public getPresetId(defaultId: string = 'dach-smart'): string {
    try {
      return this.store?.getItem(STORAGE_KEYS.PRESET_ID) || defaultId;
    } catch {
      return defaultId;
    }
  }

  public setPresetId(presetId: string): void {
    try {
      this.store?.setItem(STORAGE_KEYS.PRESET_ID, presetId);
    } catch {
      // Ignore
    }
  }

  public getCustomM3uUrl(): string {
    try {
      return this.store?.getItem(STORAGE_KEYS.CUSTOM_M3U_URL) || '';
    } catch {
      return '';
    }
  }

  public setCustomM3uUrl(url: string): void {
    try {
      this.store?.setItem(STORAGE_KEYS.CUSTOM_M3U_URL, url.trim());
    } catch {
      // Ignore
    }
  }

  public getLastChannelUrl(): string {
    try {
      return this.store?.getItem(STORAGE_KEYS.LAST_CHANNEL_URL) || '';
    } catch {
      return '';
    }
  }
}
