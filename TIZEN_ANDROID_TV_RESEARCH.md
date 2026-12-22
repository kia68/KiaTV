# Recherche & Architektur-Guide: Samsung Tizen TV, Android TV & Amazon Fire TV (Cross-Platform & Migration)

## 1. Executive Summary & Plattform-Überblick

Wer eine Smart-TV-App entwickelt oder zwischen **Samsung Tizen**, **Android TV (Google TV)** und **Amazon Fire TV** portiert, muss drei unterschiedliche Ökosysteme überbrücken:

| Merkmal | Samsung Tizen TV | Android TV / Google TV | Amazon Fire TV (Fire OS & Vega OS) |
| :--- | :--- | :--- | :--- |
| **Betriebssystem** | Tizen OS (Linux-basiert) | Android (AOSP-basiert) | **Fire OS** (Android-Fork) / **Vega OS** (Linux, neue Geräte) |
| **Paketformat** | `.wgt` (Web App) oder `.tpk` (Native/.NET) | `.apk` / `.aab` | `.apk` (Fire OS) / `.vpkg` (Vega OS) |
| **Primäre Technologie** | **HTML5 / CSS / TypeScript (Chromium)**, optional .NET (C# NUI) oder Flutter-Tizen | **Kotlin / Java** (Compose for TV, Leanback) oder **WebView / React Native / Flutter** | Wie Android TV (Fire OS) bzw. React Native for Vega / Web (Vega OS) |
| **Video-Player** | Samsung `AVPlay` API oder HTML5 `<video>` (MSE/EME mit `hls.js` / `Shaka Player`) | `Media3 (ExoPlayer)` oder HTML5 `<video>` in WebView | `Media3 (ExoPlayer)` (Fire OS) / Shaka & W3C Media (Vega) |
| **DRM** | PlayReady, Widevine (via `AVPlay` oder EME) | Widevine (Level 1 / Level 3) | Widevine & PlayReady |
| **Steuerung** | D-Pad (Pfeiltasten), `Enter (13)`, `Return (10009)`, Farb- & Medientasten | D-Pad (`KEYCODE_DPAD_*`), `KEYCODE_BACK (4)`, MediaKeys | D-Pad (`KEYCODE_DPAD_*`), `KEYCODE_BACK (4)`, Dedizierte Play/Pause/FF/RW-Tasten |
| **Store & Zertifizierung** | Samsung Apps TV Seller Office (Strikte Zertifikats- & Key-Handling-Prüfung) | Google Play Console (Android TV Track) | Amazon Appstore Developer Console |

> [!IMPORTANT]
> **Kernerkenntnis für unsere Code-Architektur:**
> **Samsung Tizen kann keine Android-APKs ausführen.** Umgekehrt kann **Android TV / Fire TV problemlos Web-Apps (via WebView/Capacitor + optionaler ExoPlayer-Bridge), React Native oder Flutter ausführen**.
> Deshalb setzen **über 90 % aller großen Streaming- und TV-Apps** (YouTube, Streaming-Portale, IPTV, Mediatheken) auf eine **gemeinsame Web-/TypeScript-Codebasis (React, Preact, Solid, Vue oder LightningJS)** mit einer dünnen **Plattform-Abstraktionsschicht (Adapter Pattern)**.

---

## 2. Wie erstellt man eine Samsung Tizen TV App?

### 2.1 Die 3 Entwicklungswege auf Tizen TV

1. **Tizen Web App (HTML5 / CSS3 / JS / TS) – *Empfohlener Standard***
   - Läuft auf der integrierten Chromium/WebKit-Engine des Samsung TVs.
   - Voller Zugriff auf Hardware-Funktionen über zwei globale JS-APIs:
     - `tizen.*` (Tizen Web Device API: Input-Keys, App-Lifecycle, Dateisystem, SystemInfo).
     - `webapis.*` (Samsung Product API: `avplay`, `productinfo`, `network`, `sso`, `billing`).
   - Läuft auf **allen** Samsung Smart TVs ab Baujahr 2015 (Tizen 2.3 bis Tizen 9.0+).
   - Paketformat: `.wgt` (signiertes ZIP-Archiv nach W3C-Widget-Standard).

2. **Tizen .NET App (C# / NUI)**
   - Nutzt .NET und Samsungs **NUI (Natural User Interface)**.
   - Wird als `.tpk` paketiert und läuft ab Tizen 4.0 (2018er TVs).
   - *Nachteil*: Kaum Code-Sharing mit Web-Oberflächen und kein Support für ältere TVs.

3. **Flutter-Tizen (`flutter-tizen`)**
   - Offiziell von Samsung gepflegter Community-Embedder für Flutter.
   - Kompiliert Dart-Code nach `.tpk` oder `.wgt` (ab Tizen 6.0 / 2021er TVs gut nutzbar).
   - *Nachteil*: Höherer RAM-Verbrauch auf schwacher TV-Hardware, eingeschränkte Rückwärtskompatibilität vor 2021.

---

### 2.2 Toolchain, Zertifikate & TV Developer Mode

#### Schritt 1: Tools installieren
- **Option A:** **VS Code** mit der Erweiterung **Tizen Web** (modernster Workflow).
- **Option B:** **Tizen Studio** (IDE oder CLI) + **TV Extensions** (über den Package Manager installieren: *TV Extensions-8.0/9.0* + *Samsung Certificate Extension*).
- Wichtige CLI-Tools (im `PATH` verfügbar machen):
  - `tizen` (Build, Package, Install, Run)
  - `sdb` (Smart Development Bridge – das Gegenstück zu `adb` bei Android)

#### Schritt 2: Developer Mode auf dem echten Samsung TV aktivieren
1. TV und Entwicklungs-PC müssen im **selben lokalen Netzwerk (LAN/WLAN)** sein.
2. Auf dem Samsung TV das **Apps**-Panel öffnen.
3. Auf der Fernbedienung zügig die Zahlenkombination **`1` `2` `3` `4` `5`** eingeben.
4. Im Dialog **Developer Mode** auf **ON** stellen und die **IP-Adresse deines PCs** eintragen.
5. TV durch langes Drücken der Power-Taste (2 Sekunden) neu starten.
6. Am PC verbinden:
   ```bash
   sdb connect <TV_IP_ADRESSE>:26101
   sdb devices
   ```

#### Schritt 3: Samsung-Zertifikate erstellen (Pflicht!)
Ohne gültiges **Samsung-Zertifikat** (nicht das generische Tizen-Zertifikat!) verweigert ein echter Samsung TV die Installation mit einem Signaturfehler:
1. Im **Certificate Manager** ein **Samsung**-Profil anlegen (Samsung-Account-Login erforderlich).
2. **Author Certificate** generieren.
3. **Distributor Certificate** generieren (Privilege Level: `Public` oder `Partner`). Dabei wird die **DUID** (Device Unique ID) des verbundenen TVs automatisch eingelesen und in das Zertifikat eingebettet.

---

### 2.3 Anatomie einer Tizen Web App (`config.xml` & `index.html`)

Jede Tizen Web App benötigt im Root-Verzeichnis eine `config.xml` und das Samsung-API-Skript `$WEBAPIS/webapis/webapis.js` in der `index.html`.

#### Beispiel `index.html`:
```html
<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=1920, height=1080, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Smart TV App</title>
  <!-- Samsung Product API (wird auf echtem Samsung TV automatisch bereitgestellt) -->
  <script type="text/javascript" src="$WEBAPIS/webapis/webapis.js"></script>
</head>
<body>
  <div id="app"></div>
  <!-- Optionales AVPlay Hardware-Video-Objekt für Tizen -->
  <object id="av-player" type="application/avplayer" style="position:fixed; top:0; left:0; width:1920px; height:1080px; z-index:-1;"></object>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
```

#### Beispiel `config.xml`:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<widget xmlns="http://www.w3.org/ns/widgets"
        xmlns:tizen="http://tizen.org/ns/widgets"
        id="http://yourdomain.com/MySmartTvApp"
        version="1.0.0"
        viewmodes="maximized">
    <tizen:application id="AbCdEf1234.MySmartTvApp"
                       package="AbCdEf1234"
                       required_version="4.0"/>
    <content src="index.html"/>
    <feature name="http://tizen.org/feature/screen.size.all"/>
    <icon src="icon.png"/>
    <name>MySmartTvApp</name>

    <!-- Netzwerk-Zugriff für API-Calls & Streams erlauben -->
    <access origin="*" subdomains="true"/>

    <!-- Pflicht-Privilegien für TV-Apps -->
    <tizen:privilege name="http://tizen.org/privilege/tv.inputdevice"/>
    <tizen:privilege name="http://tizen.org/privilege/application.launch"/>
    <tizen:privilege name="http://tizen.org/privilege/internet"/>
    <tizen:privilege name="http://developer.samsung.com/privilege/network.public"/>
    <tizen:privilege name="http://developer.samsung.com/privilege/productinfo"/>
    <tizen:privilege name="http://developer.samsung.com/privilege/avplay"/>

    <tizen:profile name="tv-samsung"/>
    <tizen:setting screen-orientation="landscape"
                   context-menu="enable"
                   background-support="disable"
                   encryption="disable"
                   install-location="auto"
                   hwkey-event="enable"/>
</widget>
```

#### Build & Deployment über CLI:
```bash
# 1. Web-App bauen (z.B. Vite/Webpack Output nach dist/)
npm run build

# 2. Als .wgt paketieren und mit Samsung-Profil signieren
tizen package -t wgt -s MySamsungCertProfile -- ./dist

# 3. Auf dem verbundenen TV oder Emulator installieren & starten
tizen install -n MySmartTvApp.wgt -t <TV_DEVICE_NAME>
tizen run -p AbCdEf1234.MySmartTvApp -t <TV_DEVICE_NAME>
```

---

## 3. Umbau & Migration: Android TV ↔ Amazon Fire TV ↔ Samsung Tizen

### 3.1 Migration: Android TV ↔ Amazon Fire TV (Fire OS)

Da **Fire OS** auf Android (AOSP) basiert, können sich Android TV und Fire TV **90–98 % des Codes** (oft sogar dieselbe `.apk`) teilen.

#### Was 1:1 identisch funktioniert:
- **Sprache & UI**: Kotlin/Java, Jetpack Compose for TV (`androidx.tv.material3`), Leanback, XML-Layouts, WebView.
- **Video-Player**: `androidx.media3:media3-exoplayer` (HLS, DASH, Widevine DRM).
- **Fernbedienung (D-Pad)**: `KEYCODE_DPAD_UP/DOWN/LEFT/RIGHT`, `KEYCODE_DPAD_CENTER`, `KEYCODE_BACK`.

#### Was für den Umbau angepasst werden muss:
1. **`AndroidManifest.xml` (Beide Launcher unterstützen):**
   ```xml
   <uses-feature android:name="android.software.leanback" android:required="false" />
   <uses-feature android:name="android.hardware.touchscreen" android:required="false" />

   <activity android:name=".MainActivity" android:exported="true" android:banner="@drawable/tv_banner">
       <intent-filter>
           <action android:name="android.intent.action.MAIN" />
           <!-- Standard Launcher (wichtig für Fire TV) -->
           <category android:name="android.intent.category.LAUNCHER" />
           <!-- Leanback Launcher (wichtig für Android TV / Google TV) -->
           <category android:name="android.intent.category.leanback.LAUNCHER" />
       </intent-filter>
   </activity>
   ```
2. **Google Play Services (GMS) entkoppeln:**
   - Fire TV besitzt **keine Google Play Services**!
   - **Lösung**: Keine harten Abhängigkeiten auf Google Sign-In, Play Billing oder FCM. Stattdessen **OAuth2 Device Flow (Login per QR-Code / 6-stelligem Code am Smartphone)** nutzen – das funktioniert auf Android TV, Fire TV **und** Tizen identisch!
3. **Medientasten auf der Fire TV Fernbedienung:**
   - Fire-TV-Fernbedienungen haben physische Tasten für `KEYCODE_MEDIA_PLAY_PAUSE`, `KEYCODE_MEDIA_FAST_FORWARD`, `KEYCODE_MEDIA_REWIND` und `KEYCODE_MENU`, die über `MediaSession` bzw. `onKeyDown` behandelt werden müssen.

> [!NOTE]
> **Hinweis zu neuen Fire TV-Geräten mit Vega OS:**
> Amazon führt für neue Geräte **Vega OS** (Linux-basiert, kein Android) ein. Vega OS unterstützt **React Native for Vega** sowie **Web-Technologien (HTML5/JS)**. Wer heute eine Web- oder React-Native-Architektur wählt, ist automatisch auch für Vega OS gerüstet!

---

### 3.2 Migration: Android TV / Fire TV ↔ Samsung Tizen

Für die Richtung **Android TV / Fire TV ↔ Tizen** gibt es **4 bewährte Strategien**. Welche die beste ist, hängt davon ab, ob wir neu starten oder bestehenden Code migrieren:

```mermaid
flowchart TD
    Start["Projekt-Ausgangslage"] --> Q1{"Existiert bereits eine große native Kotlin/Java App?"}
    Q1 -- "Nein / Neustart oder Web-App" --> S1["Strategie 1: Shared Web Core (TypeScript + HTML5/React/Vue/LightningJS)"]
    Q1 -- "Ja, bestehende Kotlin-App" --> Q2{"Wie soll umgebaut werden?"}
    Q2 -- "Schnellste Portierung + 1 Codebasis" --> S1
    Q2 -- "Geschäftslogik in Kotlin behalten" --> S4["Strategie 4: Kotlin Multiplatform (KMP -> JS für Tizen) + Web-UI"]
    Q1 -- "React Native Team" --> S2["Strategie 2: React Native TVOS + React Native Web (Tizen)"]
    Q1 -- "Flutter Team" --> S3["Strategie 3: Flutter + flutter-tizen"]

    S1 --> Out1["Tizen: .wgt Paket\nAndroid/Fire TV: APK (WebView/Capacitor + ExoPlayer-Bridge)"]
    S2 --> Out2["Tizen: .wgt via RN-Web\nAndroid/Fire TV: Native APK"]
    S3 --> Out3["Tizen: .tpk/.wgt via flutter-tizen\nAndroid/Fire TV: Native APK"]
```

#### Strategie 1: Shared Web Core + Native Shell (EMPFOHLEN – Industriestandard)
- **Konzept**: Die gesamte TV-Oberfläche, Navigation, API-Kommunikation und State-Logik wird **einmal** in modernem TypeScript (z. B. mit React, Preact, Vue, Solid oder Vanilla TS + Vite) geschrieben.
- **Für Samsung Tizen**: Der Build-Output (`dist/`) wird direkt zusammen mit der `config.xml` als `.wgt` gepackt.
- **Für Android TV & Fire TV**: Derselbe Build-Output wird in eine schlanke Android-App (Kotlin `WebView` oder Capacitor) eingebettet.
  - *Clou für 4K/DRM/Spezial-Formate*: Auf Android TV/Fire TV kann das Web-Frontend über eine `@JavascriptInterface`-Bridge auch einen nativen **ExoPlayer (`SurfaceView` hinter der transparenten WebView)** ansteuern, falls der Browser-Player (`hls.js`) für spezielle Codecs (z. B. AC3/DTS/MPEG-TS) nicht ausreicht. Genauso steuert dieselbe Schnittstelle auf Tizen `webapis.avplay` an!
- **Vorteil**: **~95 % identischer Code** für Samsung Tizen, Android TV, Amazon Fire TV und sogar LG webOS.

#### Strategie 2: React Native (`react-native-tvos` + `react-native-web`)
- Nutzt `react-native-tvos` für native Android TV / Fire TV APKs (und Vega OS).
- Für Samsung Tizen wird das Projekt über `react-native-web` als Web-App kompiliert und in ein `.wgt` verpackt.

#### Strategie 3: Flutter (`flutter` + `flutter-tizen`)
- Ein einziges Dart-Projekt.
- Baut direkt `.apk` für Android TV / Fire TV und über `flutter-tizen` ein `.tpk`/`.wgt` für Samsung TVs (ab Tizen 6.0 / 2021).
- Fokus-Steuerung in Flutter über `Focus`, `FocusableActionDetector` und `Shortcuts`.

#### Strategie 4: Vorhandene native Android TV App (Kotlin) nach Tizen umbauen
Wenn du bereits eine fertige Android-TV-App in Kotlin hast und sie nach Tizen bringen willst (oder umgekehrt):

| Schicht in Android TV | Äquivalent in Samsung Tizen | Migrations-Strategie |
| :--- | :--- | :--- |
| **API-Client / Models / Business-Logik** (Kotlin, Retrofit, Coroutines) | TypeScript (`fetch`) **ODER** Kotlin Multiplatform (`js(IR)`) | Wenn in **Kotlin Multiplatform (KMP)** ausgelagert, lässt sich der Kotlin-Code direkt nach JavaScript für Tizen kompilieren! Alternativ sauber nach TypeScript portieren. |
| **Lokaler Speicher** (`SharedPreferences` / `DataStore` / `Room`) | `localStorage` / `IndexedDB` | Hinter ein `StorageAdapter`-Interface (`getItem`, `setItem`) kapseln. |
| **UI & Layouts** (Jetpack Compose for TV / Leanback XML) | HTML5 / CSS Grid & Flexbox (1920×1080 Skalierung via `rem`/`vw`) | 10-Foot-UI-Komponenten (Sidebar, Hero-Banner, horizontale Swimlanes/Carousels) in Web-Komponenten abbilden. |
| **Fokus-Management** (`Modifier.focusable()`, Android FocusFinder) | Spatial Navigation (`@noriginmedia/norigin-spatial-navigation` oder eigener 2D-Grid-Fokus-Manager) | Auf Tizen gibt es keinen automatischen D-Pad-Fokuswechsel zwischen beliebigen `<div>`-Elementen – ein **Fokus-Manager** im Code übernimmt die Pfeiltasten-Logik! |
| **Navigation & Back-Stack** (`NavHost` / FragmentBackStack + `OnBackPressedCallback`) | Eigener History-/State-Stack + `keydown` für `10009` (Tizen Return) | Wichtig: Auf Tizen beendet `Return (10009)` die App **nicht** automatisch – die App muss selbst auf den vorherigen Screen wechseln oder beim Hauptmenü `tizen.application.getCurrentApplication().exit()` aufrufen! |
| **Video-Player** (`ExoPlayer` / `Media3`) | `hls.js` / `Shaka Player` (HTML5 `<video>`) oder `webapis.avplay` | Über ein `PlayerAdapter`-Interface (`load(url)`, `play()`, `pause()`, `seekTo(ms)`, `destroy()`) abstrahieren. |

---

## 4. Die 5 kritischsten Stolpersteine bei Samsung Tizen (Store-Zertifizierung!)

Wenn wir den Code schreiben, müssen wir diese 5 Punkte von Anfang an einbauen, da Samsung Apps sonst bei der Prüfung ablehnt:

1. **Back-/Return- & Exit-Taste korrekt behandeln:**
   - **Return (`KeyCode 10009`)**: Muss eine Ebene zurücknavigieren. Befindet sich der Nutzer auf dem Startscreen der App, muss ein **Bestätigungsdialog ("App beenden? Ja/Nein")** erscheinen oder `tizen.application.getCurrentApplication().exit()` aufgerufen werden.
   - **Exit (`KeyCode 10182`)**: Muss die App sofort über `tizen.application.getCurrentApplication().exit()` beenden (oder wird vom System direkt behandelt).
2. **Multitasking / App Visibility (`visibilitychange`):**
   - Wenn der Nutzer die Home-Taste drückt oder zu einer anderen App wechselt, feuert `document.addEventListener('visibilitychange', ...)`.
   - Sobald `document.hidden === true` ist, **muss** ein laufendes Video sofort pausiert (`avplay.suspend()` bzw. `video.pause()`) und bei Rückkehr (`document.hidden === false`) via `avplay.restore()` wiederhergestellt werden!
3. **Medientasten registrieren:**
   - Auf Tizen kommen `MediaPlay (415)`, `MediaPause (19)`, `MediaStop (413)`, `MediaFastForward (417)`, `MediaRewind (412)` **nur dann** im `keydown`-Event an, wenn sie beim App-Start explizit über `tizen.tvinputdevice.registerKey(...)` registriert wurden!
4. **Auflösungs-Unabhängigkeit (1080p vs. 4K):**
   - Die UI-Engine von Tizen Web Apps rendert den Viewport standardmäßig auf **1920×1080** (auch auf 4K/8K-TVs, während das Video-Hardware-Overlay darunter nativ in 4K/8K läuft). Alle Größen sollten relativ (`rem` / `%` / `vw`) für 16:9 ausgelegt sein.
5. **CORS & HTTPS:**
   - Auf dem TV gelten strikte Sicherheitsregeln; in `config.xml` muss `<access origin="*" subdomains="true"/>` stehen, und externe Streams/APIs sollten valide TLS-Zertifikate nutzen.

---

## 5. Code-Blaupause für unser Projekt (Cross-Platform TV Starter)

Damit unser Code **sowohl auf Samsung Tizen (`.wgt`) als auch auf Android TV & Amazon Fire TV (`.apk`)** ohne doppelte Entwicklung läuft, nutzen wir folgende Architektur:

```
project-root/
├── src/
│   ├── platform/
│   │   ├── detect.ts          # Erkennt zur Laufzeit: 'tizen' | 'android-tv' | 'fire-tv' | 'web'
│   │   ├── input-adapter.ts   # Vereinheitlicht alle Fernbedienungs-KeyCodes (D-Pad, Back, Media)
│   │   ├── lifecycle.ts       # Vereinheitlicht Exit, Background/Suspend & Netzwerk-Status
│   │   └── player-adapter.ts  # Einheitliches Interface für HTML5/HLS.js, Tizen AVPlay & Android ExoPlayer
│   ├── navigation/
│   │   └── focus-manager.ts   # 10-Foot Spatial Navigation (D-Pad Fokus-Steuerung)
│   ├── ui/                    # Gemeinsame TV-Screens (Home, Details, Player, Settings)
│   └── main.ts
├── tizen/
│   └── config.xml             # Tizen Manifest & Privilegien (wird beim Build nach dist/ kopiert)
└── android/                   # Schlanker Android TV / Fire TV Wrapper (MainActivity + WebView/ExoPlayer)
```

### 5.1 Universeller Fernbedienungs-Adapter (`src/platform/input-adapter.ts`)

Dieser Baustein übersetzt alle Tasten von **Samsung Tizen**, **Android TV**, **Amazon Fire TV** und einer **PC-Tastatur** (zum schnellen Testen im Browser!) in einheitliche Events:

```typescript
export type TvAction =
  | 'UP'
  | 'DOWN'
  | 'LEFT'
  | 'RIGHT'
  | 'ENTER'
  | 'BACK'
  | 'PLAY'
  | 'PAUSE'
  | 'PLAY_PAUSE'
  | 'STOP'
  | 'FAST_FORWARD'
  | 'REWIND'
  | 'RED'
  | 'GREEN'
  | 'YELLOW'
  | 'BLUE';

const TIZEN_KEYS_TO_REGISTER = [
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
];

export function initTvInput(onAction: (action: TvAction, rawEvent: KeyboardEvent) => void): void {
  // 1. Auf Samsung Tizen Sondertasten der Fernbedienung registrieren
  const win = window as any;
  if (win.tizen?.tvinputdevice) {
    TIZEN_KEYS_TO_REGISTER.forEach((keyName) => {
      try {
        win.tizen.tvinputdevice.registerKey(keyName);
      } catch (err) {
        console.warn(`Tizen Key nicht unterstützt: ${keyName}`, err);
      }
    });
  }

  // 2. Einheitlicher KeyDown-Listener für Tizen, Android TV, Fire TV & Browser
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    const action = mapKeyEventToTvAction(e);
    if (action) {
      e.preventDefault();
      onAction(action, e);
    }
  });
}

function mapKeyEventToTvAction(e: KeyboardEvent): TvAction | null {
  switch (e.keyCode) {
    case 38: return 'UP';
    case 40: return 'DOWN';
    case 37: return 'LEFT';
    case 39: return 'RIGHT';
    case 13: return 'ENTER';

    // BACK / RETURN:
    // 10009 = Samsung Tizen Return
    // 4     = Android / Fire TV Back (falls durchgereicht)
    // 27    = Escape (Browser / Android TV Tastatur)
    // 8     = Backspace (nur wenn kein <input> fokussiert ist)
    case 10009:
    case 4:
    case 27:
      return 'BACK';
    case 8: {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      return tag === 'input' || tag === 'textarea' ? null : 'BACK';
    }

    // MEDIA KEYS (Tizen & Android/Fire TV WebView)
    case 415: return 'PLAY';
    case 19:  return 'PAUSE';
    case 10252:
    case 179: return 'PLAY_PAUSE';
    case 413: return 'STOP';
    case 417:
    case 228: return 'FAST_FORWARD';
    case 412:
    case 227: return 'REWIND';

    // COLOR KEYS (Tizen)
    case 403: return 'RED';
    case 404: return 'GREEN';
    case 405: return 'YELLOW';
    case 406: return 'BLUE';

    default:
      return null;
  }
}
```

### 5.2 App-Lifecycle & Exit-Handler (`src/platform/lifecycle.ts`)

```typescript
export function exitTvApp(): void {
  const win = window as any;
  // 1. Samsung Tizen
  if (win.tizen?.application) {
    win.tizen.application.getCurrentApplication().exit();
    return;
  }
  // 2. Android TV / Fire TV Native WebView Bridge
  if (win.AndroidTvBridge?.exitApp) {
    win.AndroidTvBridge.exitApp();
    return;
  }
  // 3. Fallback im Browser
  window.close();
}

export function onAppVisibilityChange(callbacks: {
  onSuspend: () => void;
  onRestore: () => void;
}): void {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      callbacks.onSuspend();
    } else {
      callbacks.onRestore();
    }
  });
}
```

### 5.3 Android TV / Fire TV Native Wrapper (`MainActivity.kt`)

So sieht das Gegenstück auf Android TV / Fire TV aus, das dieselbe Web-UI lädt und die Fernbedienungs-Back-Taste sowie den nativen Exit an die Web-App durchreicht:

```kotlin
package com.example.smarttv

import android.annotation.SuppressLint
import android.os.Bundle
import android.view.KeyEvent
import android.webkit.JavascriptInterface
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.cacheMode = WebSettings.LOAD_DEFAULT
            webViewClient = WebViewClient()
            addJavascriptInterface(AndroidTvBridge(this@MainActivity), "AndroidTvBridge")
            // Lädt das gebaute Web-Bundle direkt aus den APK-Assets:
            loadUrl("file:///android_asset/www/index.html")
        }
        setContentView(webView)
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        // Android/Fire TV Back-Taste als KeyCode 10009 (oder 27) an die Web-App senden,
        // damit exakt derselbe Back-Stack wie auf Samsung Tizen ausgeführt wird!
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            webView.evaluateJavascript(
                "window.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 10009 }));",
                null
            )
            return true
        }
        return super.onKeyDown(keyCode, event)
    }
}

class AndroidTvBridge(private val activity: ComponentActivity) {
    @JavascriptInterface
    fun exitApp() {
        activity.runOnUiThread {
            activity.finishAffinity()
        }
    }
}
```

---

## 6. Architektur einer Free-TV / IPTV-App (Tizen, Android TV & Fire TV)

### 6.1 Wie funktioniert „Free IPTV“ technisch & rechtlich?

Eine IPTV-App besteht technisch aus **drei Kernkomponenten**:
1. **Playlist-Loader & M3U-Parser**: Liest `.m3u`- / `.m3u8`-Senderlisten ein.
2. **10-Foot TV-Oberfläche (Senderliste, Kategorien, Favoriten, Zapping-OSD)**: Optimiert für die TV-Fernbedienung (Pfeiltasten, Channel +/-, Zifferntasten 0–9).
3. **Hybrid Live-Stream-Player**: Spielt Live-Streams (`HLS / .m3u8`, `DASH / .mpd`, `MPEG-TS`) verzögerungsfrei ab.

#### Woher kommen die kostenlosen Sender (Free-to-Air / Public Streams)?
Viele öffentlich-rechtliche und private Free-TV-Sender weltweit (z. B. ARD, ZDF, 3sat, Arte, Tagesschau24, KiKA, DW, NASA TV, Euronews, Red Bull TV sowie hunderte internationale und FAST-Kanäle) stellen ihre Live-Streams **offiziell, legal und unverschlüsselt** als `.m3u8`-Links im Netz bereit.

Die bekannteste, täglich gepflegte Open-Source-Sammlung solcher offiziell freien Streams ist **`iptv-org/iptv`** auf GitHub:
- **Alle freien Sender nach Land (z. B. Deutschland):**
  `https://iptv-org.github.io/iptv/countries/de.m3u`
- **Nach Kategorien (News, Sport, Music, Documentary, Movies):**
  `https://iptv-org.github.io/iptv/categories/news.m3u`
- **Weltweite Hauptliste (~10.000+ freie Kanäle):**
  `https://iptv-org.github.io/iptv/index.m3u`
- **Eigene / Lokale M3U-URLs:** Zusätzlich kann man in der App beliebige eigene `.m3u`-URLs hinzufügen.

> [!IMPORTANT]
> **Rechtlicher Unterschied (Privatgebrauch vs. Öffentlicher App-Store):**
> - **Privat auf deinem eigenen TV (via Samsung Developer Mode `.wgt` oder Android/Fire TV `.apk` Sideloading):** Du kannst die freien `iptv-org`-Listen (z. B. Deutschland, Österreich, Schweiz, International) direkt fest in die App einbauen, sodass beim Start sofort alle Sender mit Logos spielbereit sind.
> - **Veröffentlichung im offiziellen Store (Samsung Seller Office / Google Play / Amazon):** Die Stores verlangen, dass eine IPTV-App entweder **nur als leerer Player** ausgeliefert wird (der Nutzer trägt seine M3U-URL beim ersten Start selbst ein – so machen es *TiviMate*, *IPTV Smarters* oder *Smart IPTV*) oder dass du die Verbreitungsrechte für vorinstallierte Sender nachweist.
> - **Beste Lösung im Code:** Wir bauen ein **Preset-System** ein (auf Knopfdruck lädt die App die öffentlichen Free-TV-Listen oder eine eigene M3U-URL).

---

### 6.2 Der technische Ablauf (Pipeline)

```mermaid
flowchart LR
    M3U["M3U-Quellen\n(iptv-org Free TV / Eigene URL)"] --> Parser["M3U-Parser\n(Name, Logo, Gruppe, Stream-URL)"]
    Parser --> Store["State & Favoriten\n(localStorage)"]
    Store --> UI["TV UI (1920x1080)\nKategorien | Senderliste | Live-OSD"]
    UI --> Player{"Hybrid Video Player"}
    Player -- "Tizen Hardware (CORS-frei)" --> AVPlay["Samsung webapis.avplay"]
    Player -- "Web / Android WebView" --> HLS["hls.js (<video>)"]
    Player -- "Android/Fire TV Native" --> Exo["ExoPlayer Bridge"]
```

---

### 6.3 Baustein 1: M3U-Playlist-Format & Parser (`src/iptv/m3u-parser.ts`)

Eine `.m3u`-Datei sieht intern so aus:
```m3u
#EXTM3U
#EXTINF:-1 tvg-id="DasErste.de" tvg-logo="https://.../ard.png" group-title="Vollprogramm",Das Erste HD
https://mcdn.daserste.de/daserste/de/master.m3u8
```

Unser TypeScript-Parser zerlegt jede `.m3u`-Datei in strukturierte Sender-Objekte:

```typescript
export interface IptvChannel {
  id: string;
  number: number;
  name: string;
  logo: string;
  group: string;
  url: string;
}

export function parseM3uPlaylist(m3uContent: string): IptvChannel[] {
  const lines = m3uContent.split(/\r?\n/);
  const channels: IptvChannel[] = [];
  let currentMeta: Partial<IptvChannel> | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const nameMatch = line.split(',');
      const name = (nameMatch[nameMatch.length - 1] || 'Unbekannter Sender').trim();
      const logoMatch = line.match(/tvg-logo="([^"]*)"/i);
      const groupMatch = line.match(/group-title="([^"]*)"/i);
      const idMatch = line.match(/tvg-id="([^"]*)"/i);

      currentMeta = {
        id: idMatch?.[1] || name.toLowerCase().replace(/\s+/g, '-'),
        name,
        logo: logoMatch?.[1] || '',
        group: groupMatch?.[1] || 'Allgemein',
      };
    } else if (!line.startsWith('#') && currentMeta) {
      channels.push({
        id: `${currentMeta.id}-${channels.length + 1}`,
        number: channels.length + 1,
        name: currentMeta.name || `Kanal ${channels.length + 1}`,
        logo: currentMeta.logo || '',
        group: currentMeta.group || 'Allgemein',
        url: line,
      });
      currentMeta = null;
    }
  }

  return channels;
}
```

---

### 6.4 Baustein 2: Das CORS-Problem bei Live-Streams & die Lösung

Wenn man einen `.m3u8`-Stream in einem normalen Webbrowser abspielt, blockieren manche TV-Server den Abruf wegen fehlender **CORS-Header (`Access-Control-Allow-Origin`)**.

Deshalb nutzt eine professionelle Tizen/Android-IPTV-App einen **mehrstufigen Hybrid-Player**:
1. **Auf Samsung Tizen TV:**
   - Versuch 1: **`hls.js` (`<video>`)** – extrem schnelles Umschalten (Zapping < 0.5 s).
   - Fallback (oder Direktmodus): **Samsung `webapis.avplay`** – da `AVPlay` ein nativer C++-Systemdienst des Fernsehers ist, **existiert dort keine CORS-Prüfung** und er dekodiert selbst exotische TV-Streams (MPEG-TS, Dolby AC3, HEVC/H.265) direkt in Hardware!
2. **Auf Android TV / Fire TV:**
   - In der Android-`WebView` aktivieren wir `allowUniversalAccessFromFileURLs = true`, wodurch lokale Apps beliebige externe `.m3u8`-Streams ohne CORS-Blockade laden können.
   - Zusätzlich kann unsere `AndroidTvBridge` den Stream an den nativen Android **`ExoPlayer`** übergeben.

---

### 6.5 Baustein 3: TV-Fernbedienungs-Steuerung speziell für IPTV

Für echtes TV-Gefühl unterstützen wir folgende Tasten-Belegung:
- **`UP` / `DOWN` (wenn Senderliste offen ist):** Durch die Sender scrollen.
- **`ENTER`:** Ausgewählten Sender starten / Im Vollbild Senderliste ein-/ausblenden.
- **`ChannelUp (427)` / `ChannelDown (428)` (oder `UP`/`DOWN` im Vollbild):** Direktes Zapping zum nächsten/vorherigen Kanal!
- **`LEFT` / `RIGHT`:** Wechsel zwischen *Kategorien/Ländern* (links) und *Senderliste* (rechts).
- **`Zifferntasten 0–9` (`48`–`57`):** Direkte Eingabe der Kanalnummer (z. B. `1` + `2` → springt nach 1,5 Sekunden automatisch zu Kanal 12).
- **`Gelbe Taste (405)` / Favoriten-Button:** Sender zu *Meine Favoriten* hinzufügen oder entfernen.
- **`BACK / Return (10009)`:** Schließt das Sender-Overlay → beim zweiten Drücken im Hauptmenü erscheint der Samsung-konforme Exit-Dialog.

