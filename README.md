# 📺 FreeTV IPTV — Samsung Tizen TV & Android TV / Fire TV

Eine moderne, performante und werbefreie Cross-Platform Smart-TV IPTV-Applikation für **Samsung Tizen TV** (`.wgt`), **Android TV / Google TV / Amazon Fire TV** (`.apk`) sowie moderne Webbrowser.

Entwickelt für den direkten TV-Einsatz mit **10-Foot-Interface**, vollständiger Fernbedienungs-Navigation (D-Pad, Farbtasten, Channel +/-, Ziffern), nativer Hardware-Beschleunigung (**Samsung AVPlay** + **hls.js**), automatischer Genre-Kategorisierung, Favoritenverwaltung und integrierten Presets.

---

## 📑 Inhaltsverzeichnis
1. [Funktionen & Highlights](#-funktionen--highlights)
2. [Voraussetzungen](#-voraussetzungen)
3. [Lokale Entwicklung & Web-Build](#-lokale-entwicklung--web-build)
4. [Einfachste Wege im Vergleich (Quick-Guide)](#-einfachste-wege-im-vergleich-quick-guide)
5. [Methode A: Installation per USB-Stick (Samsung Tizen `userwidget`)](#-methode-a-installation-per-usb-stick-samsung-tizen-userwidget)
6. [Methode B: Komplett OHNE Installation (Samsung TV Web Browser)](#-methode-b-komplett-ohne-installation-samsung-tv-web-browser)
7. [Methode C: Standard-Weg über Tizen CLI & SDB-Netzwerk](#-methode-c-standard-weg-über-tizen-cli--sdb-netzwerk)
8. [Installation auf Android TV & Amazon Fire TV (.apk per USB)](#-installation-auf-android-tv--amazon-fire-tv-apk)
9. [Steuerung per TV-Fernbedienung](#-steuerung-per-tv-fernbedienung)
10. [Fehlerbehebung (Troubleshooting)](#-fehlerbehebung-troubleshooting)

---

## ✨ Funktionen & Highlights

- **Hybrid-Player-Engine:**
  - Auf Samsung Smart TV: Automatische Nutzung der nativen **Samsung AVPlay Hardware-Pipeline** (`webapis.avplay`) für ruckelfreies 1080p/4K-Streaming und minimale CPU-/RAM-Last.
  - Im Browser & Android TV: Zuverlässiges HLS-Streaming via **`hls.js`**.
- **Integrierte Playlists (Presets):**
  - 🇩🇪 **DACH & Top Free-TV:** Das Erste, ZDF, 3sat, ARTE, ORF, SRF und alle regionalen Dritten Programme.
  - 🌐 **Alle Sender (All Channels):** Vollständige globale Playlist mit über 11.000 weltweiten Free-TV-Sendern (iptv-org & Free-TV).
  - 🇮🇷 **Iran & Persisch (Farsi):** Über 200 iranische & persischsprachige Sender (Iran International, MBC Persia, Persiana Cinema/Family/Docs/Junior, Avang TV, Tapesh, IRIB 1–3, Varzesh, Nasim, iFilm & mehr).
  - 🎬 **Filme & Serien (Kino):** Spielfilm-, Serien- & Cinema-Streams (ZDFneo HD, Pluto TV Action/Crime/Drama/Horror/Thrillers/Romance, Paramount Movie Channel, Classic Cinema & weltweite Film-Streams).
  - 🇩🇪 **Deutschland Komplett:** Offizielle freie HLS-Streams aus Deutschland.
  - 🗂️ **Weltweit (Kategorisiert):** Tausende internationale Sender nach Genres.
  - 📰⚽ **News, Sport & Musik:** Nachrichten, Red Bull TV, NASA TV, Deluxe Music.
  - 🔞 **Adult & Erotik (18+):** Geprüfte Live-Streams (Playboy, Brazzers, Hustler, RedTraffic, MyCamTV HD).
  - 🔗 **Eigene M3U-URL:** Beliebige eigene `.m3u` / `.m3u8` Playlist-URL eingeben und dauerhaft im TV-Speicher sichern.
- **Offline-Garantie:** Integrierte Fallback-Starter-M3Us sorgen dafür, dass die App auch bei Netzwerkausfällen oder GitHub-Drosselung sofort mit verifizierten Live-Sendern startet.
- **Virtualisierte Senderliste:** DOM-Rendering mit festem Sichtfenster (Fensterung) – flüssige 60 FPS selbst bei Playlists mit über 10.000 Sendern.

---

## 🛠 Voraussetzungen

| Werkzeug | Version | Zweck |
| :--- | :--- | :--- |
| **Node.js** | `>= 18.0.0` | Build-System & Paketmanager (`npm`) |
| **Tizen Studio + CLI** | `>= 4.0` | CLI-Tools (`tizen`, `sdb`) und Zertifikatsverwaltung für Samsung TVs |
| **Samsung Certificate Extension** | Aktuell | Signierung für echte Samsung-Hardware (über Tizen Package Manager) |
| **Android SDK / adb** *(optional)* | `>= 30` | Falls Installation auf Android TV / Fire TV gewünscht |

---

## 🚀 Lokale Entwicklung & Web-Build

### 1. Repository klonen & Abhängigkeiten installieren:
```bash
git clone https://github.com/<dein-user>/android-Tizen.git
cd android-Tizen
npm install
```

### 2. Tests ausführen (Vitest):
```bash
npm run test
```

### 3. Entwicklungs-Server starten:
```bash
npm run dev
```
Öffne `http://localhost:5173` im Browser. Die App kann am PC vollständig per Tastatur (Pfeiltasten, Enter, Backspace) wie an einem echten TV bedient werden.

### 4. Produktions-Bundle bauen:
```bash
npm run build
```
Das fertige, in sich geschlossene Web-Paket wird im Ordner `dist/` erzeugt (inklusive `index.html`, kompilierter JavaScript-/CSS-Assets und der Samsung `config.xml`).

---

---

## ⚡ Einfachste Wege im Vergleich (Quick-Guide)

Je nachdem, welche Hardware und wie viel Zeit du hast, gibt es drei Wege:

| Weg | Dauer | Benötigt | Eignung |
| :--- | :--- | :--- | :--- |
| **1. TV-Webbrowser** | **1 Minute** | Nur TV & PC/Handy (kein USB, keine Tools) | **Allerschnellster Test** ohne jede Installation |
| **2. USB-Stick (`userwidget`)** | **3 Minuten** | FAT32 USB-Stick | **Direkte TV-Installation ohne SDB-Kabel/Netzwerk-CLI** |
| **3. SDB / Tizen Studio** | **5 Minuten** | Tizen CLI & Entwickler-PC | **Permanente Entwickler-Installation** mit Samsung-Zertifikat |

---

## 💾 Methode A: Installation per USB-Stick (Samsung Tizen `userwidget`)

Samsung Smart TVs (Tizen OS) besitzen eine eingebaute Funktion, Widgets von einem USB-Stick automatisch zu erkennen und zu installieren.

### Vorbereitung des USB-Sticks:
1. Nimm einen normalen USB-Stick und formatiere ihn als **FAT32** (NTFS/exFAT wird vom TV-Installationsdienst oft nicht erkannt).
2. Erstelle direkt im Hauptverzeichnis (Root) des USB-Sticks einen Ordner mit dem exakten Namen:
   ```text
   userwidget
   ```
3. Baue das Widget-Paket oder kopiere die generierte Datei `FreeTV_IPTV.wgt` (oder den Inhalt des `dist/`-Ordners als ZIP mit Endung `.wgt`) in diesen Ordner:
   ```text
   USB-Stick (FAT32)
   └── userwidget/
       └── FreeTV_IPTV.wgt
   ```

### Am Samsung TV ausführen:
1. Öffne das Menü **Apps** auf dem TV.
2. Gib mit der Fernbedienung schnell `1 2 3 4 5` ein ➜ Stelle **Developer Mode** auf **ON**.
3. Starte den Fernseher neu (Power-Taste auf der Fernbedienung für 3 Sekunden gedrückt halten).
4. Stecke den USB-Stick in einen freien USB-Port des Samsung TVs.
5. Der TV erkennt das Widget automatisch. Oben rechts erscheint die Benachrichtigung:
   > *"App installation with USB package will be started..."*
   > gefolgt von *"Userwidget installed successfully"*.
6. Die App erscheint nun direkt in deinen Apps und kann gestartet werden!

> [!NOTE]
> *Hinweis zu neueren Modellen (ab 2023):* Wenn der TV *"Installation with USB package has failed"* meldet, verlangt die neuere Samsung-Firmware zwingend ein verifiziertes Zertifikat mit deiner TV-DUID. Nutze in diesem Fall **Methode B** (Browser) oder **Methode C** (SDB).

---

## 🌐 Methode B: Komplett OHNE Installation (Samsung TV Web Browser)

Da diese IPTV-Applikation eine vollwertige, moderne Single-Page-Web-Applikation mit **HLS-Streaming** ist, läuft sie direkt im vorinstallierten Samsung Smart-TV Internet-Browser – **ganz ohne Entwicklermodus, ohne USB-Stick und ohne Tizen Studio!**

### Variante 1: Über das lokale Heimnetzwerk (sofort verfügbar)
1. Auf deinem PC im Projektordner:
   ```bash
   npm run build
   npx serve dist -l 5000
   ```
2. Auf deinem Samsung TV die vorinstallierte App **„Internet“** (der blaue Samsung Web-Browser) öffnen.
3. Die IP deines PCs aufrufen, z. B.:
   ```text
   http://192.168.178.50:5000
   ```
4. Im TV-Browser oben rechts auf das **Vollbild-Symbol** klicken und die Seite zu den **Lesezeichen** hinzufügen. Die TV-Fernbedienung (Pfeiltasten, Enter, Back) steuert die App wie eine installierte App!

### Variante 2: 1-Klick Cloud-Hosting (dauerhaft verfügbar von überall)
Lade den Ordner `dist/` kostenlos auf **Vercel**, **Netlify** oder **GitHub Pages** hoch:
- Auf dem TV einfach `https://deine-iptv-app.vercel.app` im Browser öffnen.
- Läuft auf jedem Smart TV, Smartphone, Tablet oder PC weltweit!

---

## 💻 Methode C: Standard-Weg über Tizen CLI & SDB-Netzwerk

### Schritt 1: Developer Mode am Samsung TV aktivieren
1. TV und Computer müssen mit **demselben lokalen Netzwerk (WLAN oder LAN)** verbunden sein.
2. Schalte den Fernseher ein und drücke auf der Fernbedienung die **Home**-Taste.
3. Öffne das Menü **Apps**.
4. Drücke auf der Fernbedienung nacheinander zügig die Ziffern:
   ```
   1  2  3  4  5
   ```
5. Es erscheint das Fenster **Developer Mode Configuration**:
   - Schalte den Modus auf **ON**.
   - Trage bei **Host PC IP** die lokale IPv4-Adresse deines Entwicklungs-PCs ein (z. B. `192.168.178.50`).
6. Klicke auf **OK**.
7. **Wichtig:** Starte den Fernseher neu, indem du die **Power-Taste auf der Fernbedienung für 3 Sekunden gedrückt hältst**, bis das Samsung-Logo erscheint.

---

### Schritt 2: PC mit dem Fernseher verbinden (SDB)

Ermittle die IP-Adresse deines TVs (im TV-Menü unter: *Einstellungen ➜ Allgemein ➜ Netzwerk ➜ Netzwerkstatus ➜ IP-Einstellungen*).

Öffne dein Terminal und verbinde dich über die **Samsung Development Bridge (`sdb`)**:
```bash
# Standard-Port für Tizen TV ist 26101
sdb connect 192.168.178.100:26101
```

Überprüfe, ob der TV erkannt wird:
```bash
sdb devices
```
Ausgabebeispiel:
```text
List of devices attached
192.168.178.100:26101    UE55TU8079    device
```
Notiere dir den Gerätenamen oder die IP (z. B. `UE55TU8079` oder `192.168.178.100:26101`).

---

### Schritt 3: Samsung-Zertifikat anlegen (Pflicht!)

> [!IMPORTANT]
> Ein echter Samsung TV akzeptiert aus Sicherheitsgründen **keine generischen Tizen-Zertifikate**. Du benötigst ein kostenloses **Samsung-Zertifikat**, das die Seriennummer / DUID deines TVs enthält.

1. Öffne den **Tizen Certificate Manager**:
   - In VS Code via Tizen Extension oder im Terminal: `tizen-studio/tools/certificate-manager/certificate-manager`
2. Klicke auf das **`+` (Neues Profil)**.
3. Wähle **Samsung** (nicht Tizen).
4. Wähle **TV** als Gerätetyp.
5. Melde dich mit deinem kostenlosen Samsung-Account an.
6. Erstelle ein **Author Certificate**.
7. Erstelle ein **Distributor Certificate**:
   - Privilege Level: **Public** (oder Partner).
   - Der verbundene TV wird automatisch erkannt und seine **DUID** wird eingetragen.
8. Gib dem Profil einen Namen (z. B. `MySamsungProfile`).

---

### Schritt 4: .wgt-Paket erstellen & signieren

Führe im Projektverzeichnis folgenden Befehl aus:
```bash
# 1. Frisches Web-Bundle bauen
npm run build

# 2. Mit deinem Samsung-Profil als .wgt paketieren
tizen package -t wgt -s MySamsungProfile -- ./dist
```
Im Projektordner entsteht die signierte Datei `FreeTV_IPTV.wgt` (bzw. `samsung-tizen-iptv.wgt`).

---

### Schritt 5: App auf dem TV installieren & starten

Installiere das Paket direkt auf dem Fernseher (`<DEVICE>` durch den Namen aus `sdb devices` ersetzen):
```bash
# Installation auf dem TV
tizen install -n FreeTV_IPTV.wgt -t UE55TU8079

# App direkt auf dem TV starten
tizen run -p FreeIptv01.SamsungFreeIptv -t UE55TU8079
```

Die App erscheint nun zusätzlich im App-Grid deines Samsung TVs und kann wie eine normale App jederzeit mit der Fernbedienung geöffnet und zu den Favoriten der Startleiste hinzugefügt werden.

---

## 🤖 Installation auf Android TV & Amazon Fire TV (.apk)

Für Android TV, Google TV und Fire TV Sticks liegt im Ordner `android/` ein nativer Kotlin/WebView-Wrapper bereit, der das Web-Bundle mit voller Fernbedienungsunterstützung ausführt:

1. **Web-Assets bereitstellen:**
   Kopiere den Inhalt von `dist/` in den Assets-Ordner des Android-Projekts:
   ```bash
   npm run build
   mkdir -p android/app/src/main/assets/www
   cp -r dist/* android/app/src/main/assets/www/
   ```

2. **APK über Android Studio oder Gradle bauen:**
   ```bash
   cd android
   ./gradlew assembleDebug
   ```

### Weg 1: Direkt per USB-Stick (Einfachste Methode!)
1. Kopiere die fertige `.apk` (z. B. `app-debug.apk`) auf einen normalen USB-Stick.
2. Stecke den USB-Stick in den USB-Anschluss deines Android TV / Google TV / Fire TV.
3. Öffne auf dem TV einen beliebigen Dateimanager (z. B. **„File Commander“**, **„AnExplorer“** oder **„CX File Explorer“** aus dem Google Play Store bzw. Amazon Appstore).
4. Navigiere zum USB-Stick, klicke die `.apk` an und wähle **Installieren** (einmalig „Unbekannte Apps installieren“ erlauben). **Fertig!**

### Weg 2: Über die App „Downloader“ (Ohne PC am TV)
1. Installiere auf dem TV die kostenlose App **„Downloader by AFTVnews“**.
2. Gib die Download-URL deiner gehosteten APK ein.
3. Die App wird automatisch heruntergeladen und installiert.

### Weg 3: Per ADB über das Heimnetzwerk
1. Am TV: *Einstellungen ➜ Entwickleroptionen ➜ ADB-Debugging* auf **ON**.
2. Am PC im Terminal verbinden & installieren:
   ```bash
   adb connect <TV-IP>:5555
   adb install app/build/outputs/apk/debug/app-debug.apk
   ```

---

## 🎮 Steuerung per TV-Fernbedienung

Die Benutzeroberfläche ist speziell für **Standard-TV-Fernbedienungen** und Samsung One Remote optimiert:

| Fernbedienungstaste | Taste am PC-Keyboard | Funktion |
| :--- | :--- | :--- |
| **D-Pad Hoch / Runter** | `↑` / `↓` | Sender / Kategorien durchblättern |
| **D-Pad Links / Rechts** | `←` / `→` | Zwischen Sidebar (Kategorien) & Senderliste wechseln |
| **OK / Enter** | `Enter` | Sender starten / Im laufenden Stream: Vollbild an/aus |
| **Zurück / Return (`10009`)** | `Escape` / `Backspace` | Vollbild verlassen / App-Beenden-Dialog öffnen |
| **CH+ / CH- (`427`/`428`)** | `PageUp` / `PageDown` | Schnelles Zappen zum nächsten / vorherigen Sender |
| **🔴 Rot (`403`)** | `1` (im Hauptmenü) | Schnellwahl: Preset DACH & Free-TV |
| **🟢 Grün (`404`)** | `2` (im Hauptmenü) | Schnellwahl: Alle Kategorien |
| **🟡 Gelb (`405`)** | `F` | Aktuell markierten Sender zu **Favoriten ⭐** hinzufügen |
| **🔵 Blau (`406`)** | `V` | Direkt in Vollbildansicht umschalten |
| **Zifferntasten `0` - `9`** | `0` - `9` | Direkte Programmplatzanwahl |

---

## ❓ Fehlerbehebung (Troubleshooting)

### 1. `sdb connect` schlägt fehl (`failed to connect`)
- Prüfe, ob PC und TV im selben WLAN/Subnetz sind (kein Gäste-WLAN!).
- Stelle sicher, dass der Port `:26101` angegeben wurde (`sdb connect <IP>:26101`).
- Starte den TV neu (Power-Taste 3 Sekunden gedrückt halten).

### 2. Installationsfehler: `Certificate verification failed` (`closed: -12`)
- **Ursache:** Das `.wgt`-Paket wurde nicht mit einem **Samsung-Zertifikat** signiert, oder die **DUID** deines Fernsehers fehlt im Distributor-Zertifikat.
- **Lösung:** Im Certificate Manager sicherstellen, dass ein *Samsung Certificate* gewählt wurde und der Fernseher während der Erstellung via `sdb connect` verbunden war.

### 3. Stream startet nicht / schwarzes Bild
- Prüfe deine Internetverbindung.
- Wechsle oben in der Preset-Leiste auf `🇩🇪 DACH & Top Free-TV` – dort sind verifizierte öffentlich-rechtliche HLS-Streams mit 100% Verfügbarkeit hinterlegt.
- Auf Samsung Tizen wird automatisch die native Hardware-Pipeline `webapis.avplay` angesprochen.

---

## 📄 Lizenz & Rechtlicher Hinweis
Dieses Projekt ist für den privaten Empfang frei zugänglicher, unverschlüsselter Free-to-Air Streams (öffentlich-rechtliche Sender und offizielle freie Web-Streams) konzipiert. Es werden keine urheberrechtlich geschützten Pay-TV-Inhalte gehostet.
