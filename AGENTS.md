# AGENTS.md — Projektregeln & Qualitätsstandards (Samsung Tizen / Android TV IPTV App)

## 1. Projektziel & Single Source of Truth
Dieses Repository enthält eine **Cross-Platform Smart-TV IPTV-Applikation** (primär für **Samsung Tizen TV** `.wgt` sowie kompatibel mit **Android TV / Amazon Fire TV** `.apk` und Desktop-Browsern).
Ziel ist der private Empfang frei verfügbarer Live-TV-Streams (Free-to-Air M3U8/HLS-Playlists wie `iptv-org`) mit **automatischer Kategorisierung**, Favoritenverwaltung, Zapping per TV-Fernbedienung und einem **Hybrid-Player (`hls.js` + Samsung `webapis.avplay`)**.

## 2. Rollenmodell: Autor vs. Prüfer
1. **Autor (Hauptagent):**
   - Entwirft die Architektur, implementiert Features (`src/`), Plattform-Konfigurationen (`tizen/config.xml`, `android/`) und Unit-Tests (`tests/`).
   - Gibt seinen eigenen Code **nicht** selbst frei, sondern übergibt nach Abschluss der Implementierung an einen unabhängigen **Prüfer-Subagenten**.
2. **Prüfer (Review-Subagent):**
   - Analysiert den Diff, die Anforderungen und die Tests ohne Vorannahmen.
   - Sucht aktiv nach Gegenbeispielen, Grenzfällen (z. B. fehlerhafte M3U-Zeilen, leere Kategorien, Fokus-Überlauf am Listenanfang/-ende, Tizen KeyCodes `10009`, `427`/`428`, Zifferntasten, XSS in Sendernamen/Logos) und verifiziert, dass erwartete Testwerte aus den fachlichen Anforderungen stammen.

## 3. Technische Leitplanken
- **Sprache & Build:** TypeScript (strict), Vite (relativer `base: './'` Pfad, damit die App direkt aus dem lokalen Dateisystem in Tizen `.wgt` und Android `file:///android_asset/` läuft).
- **Performance auf TV-Hardware:** Da Playlists tausende Sender umfassen können, darf das DOM niemals alle tausend Zeilen gleichzeitig rendern (Windowed / Virtualized List Rendering für die Senderliste).
- **Samsung Tizen Pflichten:**
  - Registrierung der Fernbedienungstasten via `tizen.tvinputdevice.registerKey(...)`.
  - Behandlung von `Return (10009)` und `Exit (10182)`.
  - Behandlung von `visibilitychange` (Pausieren/Suspendieren bei Hintergrundwechsel).

## 4. Definition of Done (DoD)
- [ ] `npm run test` (Vitest) läuft fehlerfrei durch.
- [ ] `npm run build` erzeugt ein valides, in sich geschlossenes Web-Bundle in `dist/` inklusive `config.xml` für Samsung Tizen.
- [ ] Unabhängige Prüfung durch den Prüfer-Subagenten abgeschlossen und alle Befunde behoben.
