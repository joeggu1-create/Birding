# Birding-Webapp – Einrichtung

Diese Anleitung führt dich einmalig durch die Einrichtung. Rechne mit etwa 30–45 Minuten.
Am Ende hast du eine App auf dem iPhone-Home-Bildschirm mit:

- deiner Fotoliste (200 Arten, Fotos in Originalqualität, mehrere pro Art)
- den aktuellen ornitho.ch-Meldungen (2, 5 oder 15 Tage), täglich automatisch aktualisiert und nur für dich sichtbar
- der offiziellen swisstopo-Landeskarte und Luftbildern, beliebig zoombar
- Login – nur du hast Zugriff

Du brauchst: ein GitHub-Konto (gratis) und ein Google-Konto für Firebase (Kreditkarte für den Blaze-Plan).

---

## 1. GitHub: Code hochladen

1. Konto erstellen auf <https://github.com> (falls noch keines).
2. Oben rechts **+** → **New repository**.
   - Name: `birding`
   - **Public** wählen (GitHub Pages ist für öffentliche Repositories gratis).
   - Nichts weiter ankreuzen → **Create repository**.
3. Auf der leeren Repository-Seite auf **uploading an existing file** klicken.
4. Den **Inhalt** des entpackten Ordners `birding-webapp` (nicht den Ordner selbst) ins Fenster ziehen.
   Wichtig: Der Ordner `.github` muss mit hochgeladen werden. Falls er fehlt (siehe Schritt 4.3), lade ihn separat hoch.
5. Unten **Commit changes**.

> Öffentlich sichtbar ist nur der Programmcode. Deine Fotos, Sichtungen und die ornitho-Meldungen liegen geschützt in Firebase.

## 2. GitHub Pages: App online stellen

1. Im Repository: **Settings** → links **Pages**.
2. Bei *Source*: **Deploy from a branch**, Branch **main**, Ordner **/ (root)** → **Save**.
3. Nach 1–2 Minuten erscheint oben die Adresse, z. B. `https://DEINNAME.github.io/birding/`. Notiere sie.

## 3. Firebase einrichten

1. Öffne <https://console.firebase.google.com> und melde dich mit deinem Google-Konto an.
2. **Projekt erstellen** → Name `birding` → Google Analytics **deaktivieren** → **Projekt erstellen**.
3. **Blaze-Plan aktivieren** (nötig für den Fotospeicher):
   links unten **Upgrade** → **Blaze** → Kreditkarte hinterlegen → **Budget mit E-Mail-Warnung** setzen (z. B. 5 CHF/Monat).
   Hinweis: Für Speicher und Datenbank gibt es keine harte Obergrenze, nur Warnungen. Deshalb schränken wir weiter unten den Zugriff strikt auf dich ein.
4. **Login aktivieren:** links **Build → Authentication** → **Jetzt starten** → Reiter **Sign-in method** → **E-Mail/Passwort** → aktivieren → **Speichern**.
   Danach Reiter **Einstellungen** → **Autorisierte Domains** → **Domain hinzufügen** → `joeggu1-create.github.io`.
5. **Datenbank:** links **Build → Firestore Database** → **Datenbank erstellen** → Standort **europe-west6 (Zürich)** → **Im Produktionsmodus starten**.
6. **Fotospeicher:** links **Build → Storage** → **Jetzt starten** → Standort **us-central1** (nur US-Standorte haben 5 GB gratis) → **Im Produktionsmodus starten**.
7. **Web-App registrieren:** Zahnrad → **Projekteinstellungen** → unten bei *Meine Apps* auf **</>** → Name `Birding` → *Hosting* **nicht** ankreuzen → **App registrieren**.
8. **Konfiguration eintragen:** auf GitHub die Datei `config.js` öffnen → Bleistift → die sechs Werte aus Firebase übernehmen → **Commit changes**.

## 4. Nur du hast Zugriff

1. Öffne auf dem iPhone oder Computer deine App: `https://joeggu1-create.github.io/Birding/` → **Konto erstellen** mit deiner E-Mail und einem guten Passwort.
2. In Firebase: **Authentication → Nutzer**. Dort steht jetzt dein Konto. Kopiere die **Nutzer-UID** (lange Zeichenfolge).
3. **Datenbank-Regeln:** **Firestore Database → Regeln** → alles löschen → Inhalt von `firestore.rules` einfügen → `DEINE_UID` durch deine UID ersetzen → **Veröffentlichen**.
4. **Speicher-Regeln:** **Storage → Regeln** → alles löschen → Inhalt von `storage.rules` einfügen → `DEINE_UID` ersetzen (2x) → **Veröffentlichen**.
5. **Registrierung abschalten:** **Authentication → Einstellungen → Nutzeraktionen** → **«Erstellen (Registrierung) aktivieren»** ausschalten → **Speichern**.

Ab jetzt kann sich niemand mehr registrieren, und selbst ein fremdes Konto hätte keinen Zugriff auf deine Fotos, Sichtungen oder Meldungen.
Die Adresse der Seite ist zwar öffentlich, Fremde sehen aber nur die Login-Seite.

## 5. Automatische ornitho-Meldungen (geschützt)

Die Meldungen werden täglich in deine Firebase-Datenbank geschrieben – nicht öffentlich auf GitHub.

1. **Schlüssel erstellen:** Firebase → Zahnrad → **Projekteinstellungen → Dienstkonten** → **Neuen privaten Schlüssel generieren** → es wird eine JSON-Datei heruntergeladen.
2. **Schlüssel bei GitHub hinterlegen:** Repository → **Settings → Secrets and variables → Actions** → **New repository secret**
   - Name: `FIREBASE_SERVICE_ACCOUNT`
   - Secret: den **ganzen Inhalt** der JSON-Datei (mit dem Windows-Editor öffnen, alles kopieren) → **Add secret**.
3. **Die heruntergeladene JSON-Datei danach löschen.** Sie ist ein Generalschlüssel zu deinem Firebase-Projekt; gib sie nie weiter und lade sie nie ins Repository hoch.
4. Reiter **Actions** → **ornitho-Meldungen aktualisieren** → **Run workflow** → bei *Tage* `15` → **Run workflow**.
   Der erste Lauf dauert einige Minuten. Danach läuft er jeden Morgen automatisch.

> Bitte den Abruf nicht häufiger als einmal täglich laufen lassen. Die Daten gehören den Beobachterinnen und Beobachtern sowie der Vogelwarte; die App ist nur für deinen privaten Gebrauch.

## 6. Auf dem iPhone installieren

1. In **Safari** die Adresse öffnen und anmelden.
2. Unten auf **Teilen** (Quadrat mit Pfeil) → **Zum Home-Bildschirm** → **Hinzufügen**.

## Probleme?

- **«Firebase ist noch nicht eingerichtet»** → `config.js` ist noch nicht ausgefüllt (Schritt 3.8).
- **Login geht nicht** → Domain `joeggu1-create.github.io` bei den autorisierten Domains eingetragen? (Schritt 3.4)
- **Fotos laden nicht hoch / nichts sichtbar** → Regeln mit deiner UID veröffentlicht? (Schritt 4)
- **Keine Meldungen** → Reiter *Actions* öffnen und den letzten Lauf anschauen. Fehlt der Schlüssel, steht dort «FIREBASE_SERVICE_ACCOUNT fehlt».
