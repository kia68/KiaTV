export type TvKeyAction =
  | 'UP'
  | 'DOWN'
  | 'LEFT'
  | 'RIGHT'
  | 'ENTER'
  | 'BACK'
  | 'EXIT'
  | 'CHANNEL_UP'
  | 'CHANNEL_DOWN'
  | 'PLAY'
  | 'PAUSE'
  | 'PLAY_PAUSE'
  | 'STOP'
  | 'RED'
  | 'GREEN'
  | 'YELLOW'
  | 'BLUE'
  | 'DIGIT_0'
  | 'DIGIT_1'
  | 'DIGIT_2'
  | 'DIGIT_3'
  | 'DIGIT_4'
  | 'DIGIT_5'
  | 'DIGIT_6'
  | 'DIGIT_7'
  | 'DIGIT_8'
  | 'DIGIT_9';

export const TIZEN_REMOTE_KEYS = [
  'ChannelUp',
  'ChannelDown',
  'MediaPlay',
  'MediaPause',
  'MediaPlayPause',
  'MediaStop',
  'MediaFastForward',
  'MediaRewind',
  'ColorF0Red',
  'ColorF1Green',
  'ColorF2Yellow',
  'ColorF3Blue',
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  'Info',
  'Guide',
] as const;

export function registerTizenKeys(win: Record<string, any> = typeof window !== 'undefined' ? window : {}): void {
  const inputDevice = win.tizen?.tvinputdevice;
  if (!inputDevice || typeof inputDevice.registerKey !== 'function') {
    return;
  }

  for (const keyName of TIZEN_REMOTE_KEYS) {
    try {
      inputDevice.registerKey(keyName);
    } catch {
      // Manche TV-Fernbedienungen unterstützen nicht alle Sondertasten; sicher ignorieren
    }
  }
}

export function mapKeyEventToAction(
  event: { keyCode?: number; key?: string },
  isTextInputFocused: boolean = false,
  isInputCursorAtStart: boolean = true
): TvKeyAction | null {
  const code = event.keyCode ?? 0;
  const key = event.key ?? '';

  // 1. Samsung Tizen & Android TV Hardware Back / Exit haben immer Vorrang
  if (code === 10009 || code === 4 || key === 'Escape') {
    return 'BACK';
  }
  if (code === 10182) {
    return 'EXIT';
  }

  // 2. Dedizierte TV-Hardware-Sondertasten (CH+/CH-, Farbtasten 403-406, Media-Tasten) gelten immer
  switch (code) {
    case 427:
    case 33:
      return 'CHANNEL_UP';
    case 428:
    case 34:
      return 'CHANNEL_DOWN';
    case 415:
      return 'PLAY';
    case 19:
      return 'PAUSE';
    case 10252:
    case 179:
      return 'PLAY_PAUSE';
    case 413:
      return 'STOP';
    case 403:
      return 'RED';
    case 404:
      return 'GREEN';
    case 405:
      return 'YELLOW';
    case 406:
      return 'BLUE';
  }

  // 3. Wenn ein Textfeld (<input>) fokussiert ist, dürfen Buchstaben, Zahlen und Backspace normal getippt werden
  if (isTextInputFocused) {
    if (code === 38 || key === 'ArrowUp') return 'UP';
    if (code === 40 || key === 'ArrowDown') return 'DOWN';
    if (code === 13 || key === 'Enter') return 'ENTER';
    if ((code === 37 || key === 'ArrowLeft') && isInputCursorAtStart) return 'LEFT';
    return null;
  }

  // Backspace außerhalb von Textfeldern = Zurück
  if (code === 8 || key === 'Backspace') {
    return 'BACK';
  }

  // D-Pad Pfeiltasten & OK/Enter + Tastatur-Shortcuts
  switch (code) {
    case 38:
      return 'UP';
    case 40:
      return 'DOWN';
    case 37:
      return 'LEFT';
    case 39:
      return 'RIGHT';
    case 13:
      return 'ENTER';

    // Tastatur-Shortcuts für Farbtasten (R, G, Y/F, B) außerhalb von Textfeldern
    case 82: // 'R'
      return 'RED';
    case 71: // 'G'
      return 'GREEN';
    case 89: // 'Y'
    case 70: // 'F' (Favorit)
      return 'YELLOW';
    case 66: // 'B'
      return 'BLUE';

    // Zifferntasten 0-9 (Standard 48-57 & Numpad 96-105)
    case 48:
    case 96:
      return 'DIGIT_0';
    case 49:
    case 97:
      return 'DIGIT_1';
    case 50:
    case 98:
      return 'DIGIT_2';
    case 51:
    case 99:
      return 'DIGIT_3';
    case 52:
    case 100:
      return 'DIGIT_4';
    case 53:
    case 101:
      return 'DIGIT_5';
    case 54:
    case 102:
      return 'DIGIT_6';
    case 55:
    case 103:
      return 'DIGIT_7';
    case 56:
    case 104:
      return 'DIGIT_8';
    case 57:
    case 105:
      return 'DIGIT_9';
  }

  return null;
}

export function extractDigitFromAction(action: TvKeyAction): number | null {
  if (!action.startsWith('DIGIT_')) {
    return null;
  }
  const digit = Number(action.replace('DIGIT_', ''));
  return Number.isInteger(digit) && digit >= 0 && digit <= 9 ? digit : null;
}

export function attachTvInputListener(onAction: (action: TvKeyAction, rawEvent: KeyboardEvent) => void): () => void {
  registerTizenKeys();

  const handler = (event: KeyboardEvent) => {
    const activeEl = document.activeElement as HTMLInputElement | null;
    const tag = activeEl?.tagName?.toLowerCase() ?? '';
    const isInput = tag === 'input' || tag === 'textarea';
    const isCursorAtStart =
      !isInput || ((activeEl?.selectionStart ?? 0) === 0 && (activeEl?.selectionEnd ?? 0) === 0);

    const action = mapKeyEventToAction(event, isInput, isCursorAtStart);

    if (action) {
      event.preventDefault();
      event.stopPropagation();
      onAction(action, event);
    }
  };

  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}
