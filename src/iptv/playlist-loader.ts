import { IptvChannel, mergeChannels, parseM3uPlaylist } from './m3u-parser';
import { BUILTIN_STARTER_M3U, PLAYLIST_PRESETS } from './presets';

export interface PlaylistLoadResult {
  channels: IptvChannel[];
  sourceLabel: string;
  loadedRemoteCount: number;
}

export async function loadChannelsForPreset(
  presetId: string,
  customM3uUrl: string = '',
  fetchImpl: typeof fetch = fetch
): Promise<PlaylistLoadResult> {
  const preset = PLAYLIST_PRESETS.find((p) => p.id === presetId) ?? PLAYLIST_PRESETS[0];
  const starterChannels = parseM3uPlaylist(preset.fallbackM3u || BUILTIN_STARTER_M3U);

  const urlsToFetch =
    preset.id === 'custom'
      ? customM3uUrl.trim()
        ? [customM3uUrl.trim()]
        : []
      : preset.urls;

  if (urlsToFetch.length === 0) {
    return {
      channels: starterChannels,
      sourceLabel: preset.id === 'custom' ? 'Bitte eigene M3U-URL eingeben (Starter aktiv)' : preset.name,
      loadedRemoteCount: 0,
    };
  }

  const fetchedLists: IptvChannel[][] = [];
  if (preset.includeBuiltInStarter) {
    fetchedLists.push(starterChannels);
  }

  const results = await Promise.allSettled(
    urlsToFetch.map(async (url) => {
      const response = await fetchImpl(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} für ${url}`);
      }
      const text = await response.text();
      return parseM3uPlaylist(text);
    })
  );

  let remoteCount = 0;
  for (const res of results) {
    if (res.status === 'fulfilled' && res.value.length > 0) {
      fetchedLists.push(res.value);
      remoteCount += res.value.length;
    }
  }

  if (remoteCount === 0) {
    return {
      channels: starterChannels,
      sourceLabel: `${preset.name} (Offline-Starter aktiv)`,
      loadedRemoteCount: 0,
    };
  }

  const merged = mergeChannels(...fetchedLists);
  return {
    channels: merged,
    sourceLabel: preset.name,
    loadedRemoteCount: remoteCount,
  };
}
