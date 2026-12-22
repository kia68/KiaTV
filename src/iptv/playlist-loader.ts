import { IptvChannel, mergeChannels, parseM3uPlaylist } from './m3u-parser';
import { BUILTIN_STARTER_M3U, PLAYLIST_PRESETS } from './presets';

export interface PlaylistLoadResult {
  channels: IptvChannel[];
  sourceLabel: string;
  loadedRemoteCount: number;
}

const DEFAULT_FETCH_TIMEOUT_MS = 12000;

function fetchWithTimeout(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<Response> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timerId: ReturnType<typeof setTimeout> | null = null;

  const timeoutPromise = new Promise<Response>((_resolve, reject) => {
    timerId = setTimeout(() => {
      if (controller) {
        try {
          controller.abort();
        } catch (err) {
          void err;
        }
      }
      reject(new Error(`Timeout nach ${timeoutMs}ms für ${url}`));
    }, timeoutMs);
  });

  const requestPromise = (
    controller ? fetchImpl(url, { signal: controller.signal }) : fetchImpl(url)
  ).then(
    (res) => {
      if (timerId !== null) clearTimeout(timerId);
      return res;
    },
    (err) => {
      if (timerId !== null) clearTimeout(timerId);
      throw err;
    }
  );

  return Promise.race([requestPromise, timeoutPromise]);
}

export async function loadChannelsForPreset(
  presetId: string,
  customM3uUrl: string = '',
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = DEFAULT_FETCH_TIMEOUT_MS
): Promise<PlaylistLoadResult> {
  const preset = PLAYLIST_PRESETS.find((p) => p.id === presetId) ?? PLAYLIST_PRESETS[0];
  const starterChannels = parseM3uPlaylist(preset.fallbackM3u || BUILTIN_STARTER_M3U);

  if (preset.id === 'custom') {
    const trimmed = customM3uUrl.trim();
    if (!trimmed) {
      return {
        channels: starterChannels,
        sourceLabel: 'Bitte eigene M3U-URL eingeben (Starter aktiv)',
        loadedRemoteCount: 0,
      };
    }
    if (!/^https?:\/\/\S+/i.test(trimmed)) {
      return {
        channels: starterChannels,
        sourceLabel: 'Ungültige URL – nur http:// oder https:// erlaubt (Starter aktiv)',
        loadedRemoteCount: 0,
      };
    }
  }

  const urlsToFetch = preset.id === 'custom' ? [customM3uUrl.trim()] : preset.urls;

  if (urlsToFetch.length === 0) {
    return {
      channels: starterChannels,
      sourceLabel: preset.name,
      loadedRemoteCount: 0,
    };
  }

  const fetchedLists: IptvChannel[][] = [];
  if (preset.includeBuiltInStarter) {
    fetchedLists.push(starterChannels);
  }

  // Tizen 4.0 / Chromium 56 kompatibel (kein Promise.allSettled erforderlich)
  const results = await Promise.all(
    urlsToFetch.map((url) =>
      fetchWithTimeout(url, fetchImpl, timeoutMs)
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(`HTTP ${response.status} für ${url}`);
          }
          const text = await response.text();
          return { ok: true as const, value: parseM3uPlaylist(text) };
        })
        .catch(() => ({ ok: false as const, value: [] as IptvChannel[] }))
    )
  );

  let remoteCount = 0;
  for (const res of results) {
    if (res.ok && res.value.length > 0) {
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
