export type TvPlatform = 'tizen' | 'android-tv' | 'fire-tv' | 'browser';

export interface PlatformInfo {
  platform: TvPlatform;
  label: string;
  supportsAvPlay: boolean;
  supportsAndroidBridge: boolean;
}

export function detectPlatform(
  userAgent: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  win: Record<string, unknown> = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : {}
): PlatformInfo {
  const hasTizen = Boolean(win.tizen) || /Tizen|SMART-TV|Maple/i.test(userAgent);
  const hasAvPlay = Boolean((win.webapis as Record<string, unknown> | undefined)?.avplay);
  const hasAndroidBridge = Boolean(win.AndroidTvBridge);

  if (hasTizen) {
    return {
      platform: 'tizen',
      label: 'Samsung Tizen TV',
      supportsAvPlay: hasAvPlay,
      supportsAndroidBridge: false,
    };
  }

  if (/AFT[A-Z0-9]+|Amazon|FireTV/i.test(userAgent)) {
    return {
      platform: 'fire-tv',
      label: 'Amazon Fire TV',
      supportsAvPlay: false,
      supportsAndroidBridge: hasAndroidBridge,
    };
  }

  if (hasAndroidBridge || /Android.*(TV|BRAVIA|SHIELD|GoogleTV|Chromecast)/i.test(userAgent)) {
    return {
      platform: 'android-tv',
      label: 'Android TV / Google TV',
      supportsAvPlay: false,
      supportsAndroidBridge: hasAndroidBridge,
    };
  }

  return {
    platform: 'browser',
    label: 'Web / TV Simulator',
    supportsAvPlay: false,
    supportsAndroidBridge: false,
  };
}
