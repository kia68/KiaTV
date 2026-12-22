import Hls from 'hls.js';

export type PlayerEngineMode = 'auto' | 'hls' | 'avplay';
export type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export interface PlayerStatusUpdate {
  status: PlaybackStatus;
  activeEngine: 'hls.js' | 'native-html5' | 'samsung-avplay';
  message?: string;
}

export class HybridTvPlayer {
  private videoEl: HTMLVideoElement;
  private avObjectEl: HTMLElement | null;
  private hls: Hls | null = null;
  private currentUrl: string = '';
  private engineMode: PlayerEngineMode = 'auto';
  private usingAvPlay: boolean = false;
  private playSessionId: number = 0;
  private mediaRecoveryCount: number = 0;
  private swapAudioCodecAttempted: boolean = false;
  private onStatusChange: (update: PlayerStatusUpdate) => void;

  constructor(
    videoEl: HTMLVideoElement,
    avObjectEl: HTMLElement | null,
    onStatusChange: (update: PlayerStatusUpdate) => void
  ) {
    this.videoEl = videoEl;
    this.avObjectEl = avObjectEl;
    this.onStatusChange = onStatusChange;
  }

  public getEngineMode(): PlayerEngineMode {
    return this.engineMode;
  }

  public cycleEngineMode(): PlayerEngineMode {
    const order: PlayerEngineMode[] = ['auto', 'hls', 'avplay'];
    const idx = order.indexOf(this.engineMode);
    this.engineMode = order[(idx + 1) % order.length];
    if (this.currentUrl) {
      this.play(this.currentUrl);
    }
    return this.engineMode;
  }

  public play(url: string): void {
    this.currentUrl = url;
    this.playSessionId += 1;
    this.mediaRecoveryCount = 0;
    this.swapAudioCodecAttempted = false;
    const sessionId = this.playSessionId;
    this.stopInternal();

    const win = typeof window !== 'undefined' ? (window as any) : ({} as any);
    const hasAvPlay = Boolean(win.webapis?.avplay);

    if (this.engineMode === 'avplay' && hasAvPlay) {
      this.playWithSamsungAvPlay(url, sessionId);
      return;
    }

    this.playWithHtml5Hls(url, hasAvPlay && this.engineMode === 'auto', sessionId);
  }

  public unmute(): void {
    if (!this.usingAvPlay && this.videoEl.muted) {
      this.videoEl.muted = false;
      this.videoEl.volume = 1;
    }
  }

  private playWithHtml5Hls(url: string, allowAvPlayFallback: boolean, sessionId: number): void {
    this.usingAvPlay = false;
    this.videoEl.style.display = 'block';
    this.videoEl.muted = false;
    this.videoEl.volume = 1;
    if (this.avObjectEl) {
      this.avObjectEl.style.display = 'none';
    }

    this.onStatusChange({
      status: 'loading',
      activeEngine: Hls.isSupported() ? 'hls.js' : 'native-html5',
      message: 'Verbinde mit Live-Stream...',
    });

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
        manifestLoadingTimeOut: 12000,
        manifestLoadingMaxRetry: 2,
        levelLoadingTimeOut: 12000,
      });
      this.hls = hls;

      hls.loadSource(url);
      hls.attachMedia(this.videoEl);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (sessionId !== this.playSessionId) return;
        this.videoEl.muted = false;
        this.videoEl.volume = 1;
        this.videoEl
          .play()
          .then(() => {
            if (sessionId !== this.playSessionId) return;
            this.onStatusChange({
              status: 'playing',
              activeEngine: 'hls.js',
            });
          })
          .catch((err: unknown) => {
            if (sessionId !== this.playSessionId) return;
            const errName = err instanceof Error ? err.name : (err as { name?: string })?.name;
            // AbortError passiert beim schnellen Zappen – NICHT stummschalten!
            if (errName === 'AbortError') return;

            // Nur bei echter Autoplay-Policy (NotAllowedError) stumm starten
            this.videoEl.muted = true;
            this.videoEl
              .play()
              .then(() => {
                if (sessionId !== this.playSessionId) return;
                this.onStatusChange({
                  status: 'playing',
                  activeEngine: 'hls.js',
                  message: 'Autoplay stummgeschaltet (OK / Klick für Ton)',
                });
              })
              .catch(() => {
                if (sessionId !== this.playSessionId) return;
                this.onStatusChange({
                  status: 'paused',
                  activeEngine: 'hls.js',
                  message: 'Drücke Play / OK zum Starten',
                });
              });
          });
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (sessionId !== this.playSessionId) return;
        if (!data.fatal) return;

        if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          if (this.mediaRecoveryCount === 0) {
            this.mediaRecoveryCount += 1;
            hls.recoverMediaError();
            return;
          }
          if (!this.swapAudioCodecAttempted) {
            this.swapAudioCodecAttempted = true;
            this.mediaRecoveryCount += 1;
            hls.swapAudioCodec();
            hls.recoverMediaError();
            return;
          }
        }

        // Auf Samsung Tizen automatisch auf den Hardware-Player AVPlay umschalten (umgeht CORS & Codec-Limits!)
        if (allowAvPlayFallback) {
          this.stopInternal();
          this.playWithSamsungAvPlay(url, sessionId);
          return;
        }

        this.onStatusChange({
          status: 'error',
          activeEngine: 'hls.js',
          message: 'Stream offline oder durch Server (CORS/Geo) blockiert.',
        });
      });
      return;
    }

    // Nativer HTML5 HLS-Support (z.B. Safari / Tizen WebKit)
    this.videoEl.src = url;
    this.videoEl.onloadedmetadata = () => {
      if (sessionId !== this.playSessionId) return;
      this.videoEl.muted = false;
      this.videoEl.volume = 1;
      this.videoEl.play().catch(() => undefined);
      this.onStatusChange({
        status: 'playing',
        activeEngine: 'native-html5',
      });
    };
    this.videoEl.onerror = () => {
      if (sessionId !== this.playSessionId) return;
      if (allowAvPlayFallback) {
        this.stopInternal();
        this.playWithSamsungAvPlay(url, sessionId);
        return;
      }
      this.onStatusChange({
        status: 'error',
        activeEngine: 'native-html5',
        message: 'Stream konnte nicht geladen werden.',
      });
    };
  }

  private playWithSamsungAvPlay(url: string, sessionId: number = this.playSessionId): void {
    const win = typeof window !== 'undefined' ? (window as any) : ({} as any);
    const avplay = win.webapis?.avplay;

    if (!avplay) {
      this.onStatusChange({
        status: 'error',
        activeEngine: 'samsung-avplay',
        message: 'Samsung AVPlay API ist nur auf einem echten Samsung TV verfügbar.',
      });
      return;
    }

    this.usingAvPlay = true;
    this.videoEl.style.display = 'none';
    if (this.avObjectEl) {
      this.avObjectEl.style.display = 'block';
    }

    this.onStatusChange({
      status: 'loading',
      activeEngine: 'samsung-avplay',
      message: 'Starte Samsung AVPlay Hardware-Decoder...',
    });

    try {
      avplay.open(url);
      avplay.setDisplayRect(0, 0, 1920, 1080);
      avplay.setDisplayMethod('PLAYER_DISPLAY_MODE_AUTO_ASPECT_RATIO');
      avplay.setListener({
        onbufferingstart: () => {
          if (sessionId !== this.playSessionId) return;
          this.onStatusChange({
            status: 'loading',
            activeEngine: 'samsung-avplay',
            message: 'Puffere Live-Stream (AVPlay)...',
          });
        },
        onbufferingcomplete: () => {
          if (sessionId !== this.playSessionId) return;
          this.onStatusChange({
            status: 'playing',
            activeEngine: 'samsung-avplay',
          });
        },
        onerror: (errType: string) => {
          if (sessionId !== this.playSessionId) return;
          this.onStatusChange({
            status: 'error',
            activeEngine: 'samsung-avplay',
            message: `AVPlay Fehler: ${errType}`,
          });
        },
      });

      avplay.prepareAsync(
        () => {
          if (sessionId !== this.playSessionId) return;
          avplay.play();
          this.onStatusChange({
            status: 'playing',
            activeEngine: 'samsung-avplay',
          });
        },
        () => {
          if (sessionId !== this.playSessionId) return;
          this.onStatusChange({
            status: 'error',
            activeEngine: 'samsung-avplay',
            message: 'Stream ist offline oder wird nicht unterstützt.',
          });
        }
      );
    } catch (err) {
      this.onStatusChange({
        status: 'error',
        activeEngine: 'samsung-avplay',
        message: `AVPlay Ausnahme: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  }

  public togglePlayPause(): void {
    const win = typeof window !== 'undefined' ? (window as any) : ({} as any);
    if (this.usingAvPlay && win.webapis?.avplay) {
      const state = win.webapis.avplay.getState();
      if (state === 'PLAYING') {
        win.webapis.avplay.pause();
        this.onStatusChange({ status: 'paused', activeEngine: 'samsung-avplay' });
      } else if (state === 'PAUSED') {
        win.webapis.avplay.play();
        this.onStatusChange({ status: 'playing', activeEngine: 'samsung-avplay' });
      }
      return;
    }

    if (this.videoEl.muted) {
      this.videoEl.muted = false;
    }

    if (this.videoEl.paused) {
      this.videoEl.play().catch(() => undefined);
      this.onStatusChange({
        status: 'playing',
        activeEngine: this.hls ? 'hls.js' : 'native-html5',
      });
    } else {
      this.videoEl.pause();
      this.onStatusChange({
        status: 'paused',
        activeEngine: this.hls ? 'hls.js' : 'native-html5',
      });
    }
  }

  public suspend(): void {
    const win = typeof window !== 'undefined' ? (window as any) : ({} as any);
    if (this.usingAvPlay && win.webapis?.avplay) {
      try {
        win.webapis.avplay.suspend();
      } catch {
        // Ignorieren
      }
    } else {
      this.videoEl.pause();
    }
  }

  public restore(): void {
    const win = typeof window !== 'undefined' ? (window as any) : ({} as any);
    if (this.usingAvPlay && win.webapis?.avplay) {
      try {
        win.webapis.avplay.restore();
      } catch {
        if (this.currentUrl) this.play(this.currentUrl);
      }
    } else if (this.currentUrl) {
      this.videoEl.play().catch(() => undefined);
    }
  }

  private stopInternal(): void {
    if (this.hls) {
      try {
        this.hls.detachMedia();
      } catch {
        // Ignorieren
      }
      this.hls.destroy();
      this.hls = null;
    }
    try {
      this.videoEl.onloadedmetadata = null;
      this.videoEl.onerror = null;
      this.videoEl.pause();
      this.videoEl.removeAttribute('src');
      this.videoEl.load();
    } catch {
      // In JSDOM / manchen Browsern nicht implementiert
    }

    const win = typeof window !== 'undefined' ? (window as any) : ({} as any);
    if (win.webapis?.avplay) {
      try {
        const state = win.webapis.avplay.getState();
        if (state !== 'NONE' && state !== 'IDLE') {
          win.webapis.avplay.stop();
          win.webapis.avplay.close();
        }
      } catch {
        // Ignorieren
      }
    }
  }
}
