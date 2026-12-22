export function exitTvApp(win: Record<string, any> = typeof window !== 'undefined' ? window : {}): void {
  try {
    if (win.tizen?.application) {
      win.tizen.application.getCurrentApplication().exit();
      return;
    }
  } catch (err) {
    console.warn('Tizen exit fehlgeschlagen:', err);
  }

  try {
    if (win.AndroidTvBridge && typeof win.AndroidTvBridge.exitApp === 'function') {
      win.AndroidTvBridge.exitApp();
      return;
    }
  } catch (err) {
    console.warn('AndroidTvBridge exit fehlgeschlagen:', err);
  }

  if (typeof win.close === 'function') {
    win.close();
  }
}

export function registerVisibilityLifecycle(callbacks: {
  onSuspend: () => void;
  onRestore: () => void;
}): () => void {
  const listener = () => {
    if (document.hidden) {
      callbacks.onSuspend();
    } else {
      callbacks.onRestore();
    }
  };

  document.addEventListener('visibilitychange', listener);
  return () => document.removeEventListener('visibilitychange', listener);
}
