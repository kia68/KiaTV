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
  private lastStatus: PlayerStatusUpdate = { status: 'idle', activeEngine: 'hls.js' };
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

  private emitStatus(update: PlayerStatusUpdate): void {
    this.lastStatus = update;
    this.onStatusChange(update);
  }

  private setAvPlayTransparentMode(active: boolean): void {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.classList.toggle('avplay-active', active);
    }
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

    // Auf echtem Samsung Tizen TV im 'auto'-Modus zuerst den nativen Hardware-Decoder (AVPlay) nutzen:
    // entlastet die TV-CPU massiv und macht die UI-Navigation deutlich flüssiger, mit automatischem HLS.js-Fallback.
    if (this.engineMode === 'avplay') {
      this.playWithSamsungAvPlay(url, sessionId, false);
      return;
    }

    if (this.engineMode === 'auto' && hasAvPlay) {
      this.playWithSamsungAvPlay(url, sessionId, true);
      return;
    }

    this.playWithHtml5Hls(url, false, sessionId);
  }

  public unmute(): void {
    if (!this.usingAvPlay && this.videoEl.muted) {
      this.videoEl.muted = false;
      this.videoEl.volume = 1;
      if (this.lastStatus.status === 'playing' && this.lastStatus.message) {
        this.emitStatus({
          status: 'playing',
          activeEngine: this.lastStatus.activeEngine,
        });
      }
    }
  }

  public stop(): void {
    this.playSessionId += 1;
    this.stopInternal();
    this.emitStatus({
      status: 'paused',
      activeEngine: this.usingAvPlay
        ? 'samsung-avplay'
        : Hls.isSupported()
        ? 'hls.js'
        : 'native-html5',
      message: 'Wiedergabe gestoppt',
    });
  }

  private attemptHtml5Play(
    engine: 'hls.js' | 'native-html5',
    sessionId: number,
    allowAvPlayFallback: boolean,
    url: string
  ): void {
    if (sessionId !== this.playSessionId) return;
    this.videoEl.muted = false;
    this.videoEl.volume = 1;

    const playPromise = this.videoEl.play();
    if (!playPromise || typeof playPromise.then !== 'function') {
      this.emitStatus({ status: 'playing', activeEngine: engine });
      return;
    }

    playPromise
      .then(() => {
        if (sessionId !== this.playSessionId) return;
        this.emitStatus({
          status: 'playing',
          activeEngine: engine,
        });
      })
      .catch((err: unknown) => {
        if (sessionId !== this.playSessionId) return;
        const errName = err instanceof Error ? err.name : (err as { name?: string })?.name;

        // AbortError passiert beim schnellen Zappen – NICHT stummschalten!
        if (errName === 'AbortError') return;

        // Nur bei echter Autoplay-Policy (NotAllowedError) stumm starten
        if (errName === 'NotAllowedError') {
          this.videoEl.muted = true;
          this.videoEl
            .play()
            .then(() => {
              if (sessionId !== this.playSessionId) return;
              this.emitStatus({
                status: 'playing',
                activeEngine: engine,
                message: 'Autoplay stummgeschaltet (OK / Klick für Ton)',
              });
            })
            .catch(() => {
              if (sessionId !== this.playSessionId) return;
              this.emitStatus({
                status: 'paused',
                activeEngine: engine,
                message: 'Drücke Play / OK zum Starten',
              });
            });
          return;
        }

        // Echter Medien-/Codec-Fehler: ggf. AVPlay-Fallback, sonst sauberer Fehler ohne Stummschalten
        if (allowAvPlayFallback) {
          this.stopInternal();
          this.playWithSamsungAvPlay(url, sessionId);
          return;
        }

        this.destroyHlsOnly();
        this.emitStatus({
          status: 'error',
          activeEngine: engine,
          message: 'Stream-Format wird vom Browser nicht unterstützt.',
        });
      });
  }

  private playWithHtml5Hls(url: string, allowAvPlayFallback: boolean, sessionId: number): void {
    this.usingAvPlay = false;
    this.setAvPlayTransparentMode(false);
    this.videoEl.style.display = 'block';
    this.videoEl.muted = false;
    this.videoEl.volume = 1;
    if (this.avObjectEl) {
      this.avObjectEl.style.display = 'none';
    }

    this.emitStatus({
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
        this.attemptHtml5Play('hls.js', sessionId, allowAvPlayFallback, url);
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

        this.destroyHlsOnly();
        this.emitStatus({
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
      this.attemptHtml5Play('native-html5', sessionId, allowAvPlayFallback, url);
    };
    this.videoEl.onerror = () => {
      if (sessionId !== this.playSessionId) return;
      if (allowAvPlayFallback) {
        this.stopInternal();
        this.playWithSamsungAvPlay(url, sessionId);
        return;
      }
      this.emitStatus({
        status: 'error',
        activeEngine: 'native-html5',
        message: 'Stream konnte nicht geladen werden.',
      });
    };
  }

  private playWithSamsungAvPlay(
    url: string,
    sessionId: number = this.playSessionId,
    allowHlsFallback: boolean = false
  ): void {
    const win = typeof window !== 'undefined' ? (window as any) : ({} as any);
    const avplay = win.webapis?.avplay;

    if (!avplay) {
      this.usingAvPlay = false;
      this.setAvPlayTransparentMode(false);
      this.emitStatus({
        status: 'error',
        activeEngine: 'samsung-avplay',
        message: 'Samsung AVPlay API ist nur auf einem echten Samsung TV verfügbar.',
      });
      return;
    }

    this.usingAvPlay = true;
    this.setAvPlayTransparentMode(true);
    this.videoEl.style.display = 'none';
    if (this.avObjectEl) {
      this.avObjectEl.style.display = 'block';
    }

    this.emitStatus({
      status: 'loading',
      activeEngine: 'samsung-avplay',
      message: 'Starte Samsung AVPlay Hardware-Decoder...',
    });

    let fallbackHandled = false;
    const fallbackOrError = (message: string) => {
      if (fallbackHandled || sessionId !== this.playSessionId || !this.usingAvPlay) return;
      fallbackHandled = true;
      if (allowHlsFallback) {
        this.stopInternal();
        this.playWithHtml5Hls(url, false, sessionId);
        return;
      }
      this.emitStatus({
        status: 'error',
        activeEngine: 'samsung-avplay',
        message,
      });
    };

    try {
      avplay.open(url);
      // Samsung Tizen AVPlay nutzt immer 1920x1080 Basiskoordinaten (auch auf 4K UHD TVs)
      avplay.setDisplayRect(0, 0, 1920, 1080);
      avplay.setDisplayMethod('PLAYER_DISPLAY_MODE_AUTO_ASPECT_RATIO');
      try {
        if (typeof avplay.setBufferingParam === 'function') {
          avplay.setBufferingParam('PLAYER_BUFFER_FOR_PLAY', 'PLAYER_BUFFER_SIZE_IN_SECOND', 1);
        }
      } catch (err) {
        void err;
      }
      avplay.setListener({
        onbufferingstart: () => {
          if (sessionId !== this.playSessionId || !this.usingAvPlay) return;
          this.emitStatus({
            status: 'loading',
            activeEngine: 'samsung-avplay',
            message: 'Puffere Live-Stream (AVPlay)...',
          });
        },
        onbufferingcomplete: () => {
          if (sessionId !== this.playSessionId || !this.usingAvPlay) return;
          this.emitStatus({
            status: 'playing',
            activeEngine: 'samsung-avplay',
          });
        },
        onerror: (errType: string) => {
          fallbackOrError(`AVPlay Fehler: ${errType}`);
        },
      });

      avplay.prepareAsync(
        () => {
          if (sessionId !== this.playSessionId || !this.usingAvPlay) return;
          try {
            avplay.play();
            this.emitStatus({
              status: 'playing',
              activeEngine: 'samsung-avplay',
            });
          } catch (err) {
            fallbackOrError(`AVPlay Play-Fehler: ${err instanceof Error ? err.message : String(err)}`);
          }
        },
        () => {
          fallbackOrError('Stream ist offline oder wird nicht unterstützt.');
        }
      );
    } catch (err) {
      fallbackOrError(`AVPlay Ausnahme: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  public togglePlayPause(): void {
    const win = typeof window !== 'undefined' ? (window as any) : ({} as any);
    if (this.usingAvPlay && win.webapis?.avplay) {
      const state = win.webapis.avplay.getState();
      if (state === 'PLAYING') {
        win.webapis.avplay.pause();
        this.emitStatus({ status: 'paused', activeEngine: 'samsung-avplay' });
      } else if (state === 'PAUSED' || state === 'READY') {
        win.webapis.avplay.play();
        this.emitStatus({ status: 'playing', activeEngine: 'samsung-avplay' });
      } else if (this.currentUrl) {
        this.play(this.currentUrl);
      }
      return;
    }

    if (this.videoEl.muted) {
      this.videoEl.muted = false;
      this.videoEl.volume = 1;
    }

    const activeEngine = this.hls ? 'hls.js' : 'native-html5';

    if (this.videoEl.paused) {
      const sessionId = this.playSessionId;
      const playPromise = this.videoEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (sessionId !== this.playSessionId) return;
            this.emitStatus({ status: 'playing', activeEngine });
          })
          .catch(() => {
            if (sessionId !== this.playSessionId) return;
            this.emitStatus({
              status: 'paused',
              activeEngine,
              message: 'Wiedergabe konnte nicht fortgesetzt werden.',
            });
          });
      } else {
        this.emitStatus({ status: 'playing', activeEngine });
      }
    } else {
      this.videoEl.pause();
      this.emitStatus({
        status: 'paused',
        activeEngine,
      });
    }
  }

  public suspend(): void {
    const win = typeof window !== 'undefined' ? (window as any) : ({} as any);
    if (this.usingAvPlay && win.webapis?.avplay) {
      try {
        win.webapis.avplay.suspend();
      } catch (err) {
        void err;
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
      } catch (err) {
        void err;
        if (this.currentUrl) this.play(this.currentUrl);
      }
    } else if (this.currentUrl) {
      this.videoEl.play().catch(() => undefined);
    }
  }

  private destroyHlsOnly(): void {
    if (this.hls) {
      try {
        this.hls.detachMedia();
      } catch (err) {
        void err;
      }
      this.hls.destroy();
      this.hls = null;
    }
  }

  private stopInternal(): void {
    this.destroyHlsOnly();
    this.setAvPlayTransparentMode(false);
    try {
      this.videoEl.onloadedmetadata = null;
      this.videoEl.onerror = null;
      this.videoEl.pause();
      this.videoEl.removeAttribute('src');
      this.videoEl.load();
    } catch (err) {
      void err;
    }

    const win = typeof window !== 'undefined' ? (window as any) : ({} as any);
    if (win.webapis?.avplay) {
      try {
        const state = win.webapis.avplay.getState();
        if (state === 'PLAYING' || state === 'PAUSED' || state === 'READY') {
          win.webapis.avplay.stop();
        }
        if (state !== 'NONE') {
          win.webapis.avplay.close();
        }
      } catch (err) {
        void err;
      }
    }
  }
}
