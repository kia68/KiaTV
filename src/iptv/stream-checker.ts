import { IptvChannel } from './m3u-parser';

const DEFAULT_CHECK_TIMEOUT_MS = 4000;
const OFFLINE_CACHE_TTL_MS = 5 * 60 * 1000; // 5 Minuten TTL für Offline-Treffer
const MAX_MANIFEST_BYTES = 16384; // Max. 16 KB lesen – schützt TV-RAM vor endlosen Raw-Streams

interface CacheEntry {
  online: boolean;
  ts: number;
}

const streamStatusCache = new Map<string, CacheEntry>();

export function clearStreamCheckCache(): void {
  streamStatusCache.clear();
}

export function getCachedStreamStatus(url: string, now: number = Date.now()): boolean | undefined {
  const entry = streamStatusCache.get(url);
  if (!entry) return undefined;
  if (!entry.online && now - entry.ts > OFFLINE_CACHE_TTL_MS) {
    streamStatusCache.delete(url);
    return undefined;
  }
  return entry.online;
}

export function setCachedStreamStatus(url: string, online: boolean, now: number = Date.now()): void {
  streamStatusCache.set(url, { online, ts: now });
}

function readBoundedText(response: Response, maxBytes: number): Promise<string> {
  const body = response.body;
  if (body && typeof body.getReader === 'function') {
    const reader = body.getReader();
    const decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null;
    let totalBytes = 0;
    let text = '';

    const pump = (): Promise<string> =>
      reader.read().then((chunk) => {
        if (chunk.done || !chunk.value) {
          return text;
        }
        const bytes = chunk.value;
        const remaining = maxBytes - totalBytes;
        const slice = bytes.byteLength > remaining ? bytes.subarray(0, remaining) : bytes;
        totalBytes += slice.byteLength;

        if (decoder) {
          text += decoder.decode(slice, { stream: true });
        } else {
          for (let i = 0; i < slice.length; i++) {
            text += String.fromCharCode(slice[i]);
          }
        }

        const alreadyValidHls =
          text.indexOf('#EXTM3U') !== -1 &&
          (text.indexOf('#EXT-X-STREAM-INF') !== -1 ||
            text.indexOf('#EXTINF:') !== -1 ||
            text.indexOf('#EXT-X-TARGETDURATION') !== -1);

        if (totalBytes >= maxBytes || alreadyValidHls) {
          return reader.cancel().then(
            () => text,
            () => text
          );
        }
        return pump();
      });

    return pump();
  }

  return response.text();
}

function cancelResponseBody(response: Response): void {
  try {
    response.body?.cancel?.();
  } catch (err) {
    void err;
  }
}

/**
 * Prüft, ob ein HLS-/Live-Stream erreichbar ist und tatsächlich spielbaren Inhalt liefert
 * (HTTP 200, kein HTML-Fehler, kein leeres #EXTM3U-Manifest, max. 16 KB Body-Read mit durchgehendem Timeout).
 * Kompatibel mit Samsung Tizen 4.0 / Chromium 56.
 */
export async function checkStreamOnline(
  url: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = DEFAULT_CHECK_TIMEOUT_MS,
  externalSignal?: AbortSignal
): Promise<boolean> {
  const cached = getCachedStreamStatus(url);
  if (cached !== undefined) {
    return cached;
  }

  if (externalSignal?.aborted) {
    return true;
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timerId: ReturnType<typeof setTimeout> | null = null;
  let onExternalAbort: (() => void) | null = null;

  if (externalSignal && controller) {
    onExternalAbort = () => {
      try {
        controller.abort();
      } catch (err) {
        void err;
      }
    };
    externalSignal.addEventListener('abort', onExternalAbort);
  }

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timerId = setTimeout(() => {
      if (controller) {
        try {
          controller.abort();
        } catch (err) {
          void err;
        }
      }
      reject(new Error('Stream check timeout'));
    }, timeoutMs);
  });

  try {
    const req = controller
      ? fetchImpl(url, { method: 'GET', signal: controller.signal })
      : fetchImpl(url, { method: 'GET' });

    const response = await Promise.race([req, timeoutPromise]);

    if (!response.ok) {
      cancelResponseBody(response);
      setCachedStreamStatus(url, false);
      return false;
    }

    const contentType = (response.headers?.get?.('content-type') || '').toLowerCase();
    const looksLikePlaylistUrl = /\.m3u8?(?:$|\?)/i.test(url);

    if (contentType.indexOf('text/html') !== -1) {
      cancelResponseBody(response);
      setCachedStreamStatus(url, false);
      return false;
    }

    // Direkte Video-/Audio-/Raw-MPEG-TS-Streams: niemals den endlosen Body herunterladen!
    if (
      contentType.indexOf('video/') === 0 ||
      contentType.indexOf('audio/') === 0 ||
      (contentType.indexOf('application/octet-stream') !== -1 && !looksLikePlaylistUrl)
    ) {
      cancelResponseBody(response);
      setCachedStreamStatus(url, true);
      return true;
    }

    // HLS-Manifest begrenzt (max. 16 KB) und unter demselben Timeout lesen
    const text = await Promise.race([
      readBoundedText(response, MAX_MANIFEST_BYTES),
      timeoutPromise,
    ]);

    const isValidHls =
      text.indexOf('#EXTM3U') !== -1 &&
      (text.indexOf('#EXT-X-STREAM-INF') !== -1 ||
        text.indexOf('#EXTINF:') !== -1 ||
        text.indexOf('#EXT-X-TARGETDURATION') !== -1);

    setCachedStreamStatus(url, isValidHls);
    return isValidHls;
  } catch (err) {
    void err;
    if (externalSignal?.aborted) {
      return true;
    }
    setCachedStreamStatus(url, false);
    return false;
  } finally {
    if (timerId !== null) clearTimeout(timerId);
    if (externalSignal && onExternalAbort) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export interface BatchCheckOptions {
  concurrency?: number;
  maxChannels?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  isCancelled: () => boolean;
  onBatch: (progress: {
    checked: number;
    total: number;
    newlyOffline: string[];
    newlyOnline: string[];
  }) => void;
}

/**
 * Prüft eine Senderliste in parallelen Batches im Hintergrund, ohne das UI zu blockieren.
 */
export async function runBatchStreamCheck(
  channels: IptvChannel[],
  options: BatchCheckOptions
): Promise<void> {
  const concurrency = options.concurrency ?? 10;
  const maxChannels = options.maxChannels ?? 500;
  const timeoutMs = options.timeoutMs ?? DEFAULT_CHECK_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl ?? fetch;

  const targets = channels.slice(0, maxChannels);
  const total = targets.length;
  if (total === 0) return;

  let checked = 0;

  for (let i = 0; i < total; i += concurrency) {
    if (options.isCancelled() || options.signal?.aborted) return;
    const chunk = targets.slice(i, i + concurrency);

    const results = await Promise.all(
      chunk.map((ch) =>
        checkStreamOnline(ch.url, fetchImpl, timeoutMs, options.signal).then((online) => ({
          url: ch.url,
          online,
        }))
      )
    );

    if (options.isCancelled() || options.signal?.aborted) return;

    const newlyOffline: string[] = [];
    const newlyOnline: string[] = [];
    for (const r of results) {
      if (r.online) {
        newlyOnline.push(r.url);
      } else {
        newlyOffline.push(r.url);
      }
    }

    checked += chunk.length;
    options.onBatch({
      checked,
      total,
      newlyOffline,
      newlyOnline,
    });
  }
}
