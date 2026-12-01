# Birding-Webapp – Einrichtung

Diese Anleitung führt dich einmalig durch die Einrichtung. Rechne mit etwa 30–45 Minuten.
Am Ende hast du eine App auf dem iPhone-Home-Bildschirm mit:

- deiner Fotoliste (200 Arten, Fotos in Originalqualität, mehrere pro Art)
- den aktuellen ornitho.ch-Meldungen (2, 5 oder 15 Tage), täglich automatisch aktualisiert
- der offiziellen swisstopo-Landeskarte und Luftbildern, beliebig zoombar
- Login, damit nur du deine Fotos siehst (Freunde können eigene Konten erstellen)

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

> Öffentlich sichtbar sind nur der Programmcode und die ornitho-Meldungen. Deine Fotos und Sichtungen sind privat in Firebase gespeichert und durch die Regeln geschützt.

## 2. GitHub Pages: App online stellen

1. Im Repository: **Settings** → links **Pages**.
2. Bei *Source*: **Deploy from a branch**, Branch **main**, Ordner **/ (root)** → **Save**.
3. Nach 1–2 Minuten erscheint oben die Adresse, z. B. `https://DEINNAME.github.io/birding/`. Notiere sie.

## 3. Firebase einrichten

1. Öffne <https://console.firebase.google.com> und melde dich mit deinem Google-Konto an.
2. **Projekt erstellen** → Name `birding` → Google Analytics **deaktivieren** → **Projekt erstellen**.
3. **Blaze-Plan aktivieren** (nötig für den Fotospeicher):
   links unten **Upgrade** → **Blaze** → Kreditkarte hinterlegen.
   - Dabei ein **Budget** setzen, z. B. 5 CHF/Monat, mit E-Mail-Warnung.
     Falls die Frage nicht kommt: <https://console.cloud.google.com/billing> → **Budgets & Benachrichtigungen** → **Budget erstellen**.
   - 5 GB Fotospeicher sind gratis (≈ 500 Originalfotos), darüber ca. 2 Rappen pro GB und Monat.
4. **Login aktivieren:** links **Build → Authentication** → **Jetzt starten** → Reiter **Sign-in method** → **E-Mail/Passwort** → aktivieren → **Speichern**.
   Danach Reiter **Einstellungen** → **Autorisierte Domains** → **Domain hinzufügen** → `DEINNAME.github.io`.
5. **Datenbank:** links **Build → Firestore Database** → **Datenbank erstellen** →
   Standort **europe-west6 (Zürich)** → **Im Produktionsmodus starten** → **Erstellen**.
   Dann Reiter **Regeln** → alles löschen → Inhalt der Datei `firestore.rules` einfügen → **Veröffentlichen**.
6. **Fotospeicher:** links **Build → Storage** → **Jetzt starten** →
   Standort **us-central1** (nur die US-Standorte haben die 5 GB gratis) → **Im Produktionsmodus starten** → **Fertig**.
   Dann Reiter **Regeln** → alles löschen → Inhalt der Datei `storage.rules` einfügen → **Veröffentlichen**.
7. **Web-App registrieren:** oben links Zahnrad → **Projekteinstellungen** → unten bei *Meine Apps* auf **</>** (Web) →
   Name `Birding` → *Firebase Hosting* **nicht** ankreuzen → **App registrieren**.
   Es erscheint ein Code-Block mit `const firebaseConfig = { apiKey: ..., ... }`.
8. **Konfiguration eintragen:** auf GitHub die Datei `config.js` öffnen → Bleistift (Bearbeiten) →
   die sechs Werte (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`) aus Firebase übernehmen → **Commit changes**.

> Der `apiKey` von Firebase ist kein Geheimnis und darf öffentlich sein. Geschützt werden deine Daten durch die Regeln aus Schritt 5 und 6.

## 4. Automatische ornitho-Meldungen

1. Im Repository: **Settings → Actions → General** → ganz unten bei *Workflow permissions* **Read and write permissions** wählen → **Save**.
2. Reiter **Actions** → falls nötig **I understand my workflows, go ahead and enable them**.
3. Links **ornitho-Meldungen aktualisieren** → rechts **Run workflow** → bei *Tage* `15` eintragen → **Run workflow**.
   Der erste Lauf dauert einige Minuten. Danach läuft er jeden Morgen automatisch und holt die letzten 2 Tage neu.
   (Fehlt der Eintrag links? Dann wurde der Ordner `.github` nicht hochgeladen – nachholen.)

> Bitte den Abruf nicht häufiger als einmal täglich laufen lassen. Die Daten gehören den Beobachterinnen und Beobachtern sowie der Vogelwarte; die App ist nur für den privaten Gebrauch gedacht.

## 5. Auf dem iPhone installieren

1. In **Safari** die Adresse aus Schritt 2 öffnen.
2. **Konto erstellen** mit E-Mail und Passwort.
3. Unten auf **Teilen** (Quadrat mit Pfeil) → **Zum Home-Bildschirm** → **Hinzufügen**.

Die App öffnet sich nun im Vollbild mit eigenem Symbol, wie eine normale App.

## Freunde

Schick ihnen einfach die Adresse. Jede Person erstellt ein eigenes Konto und sieht nur ihre eigenen Fotos und Sichtungen.
Beachte: Die Fotos deiner Freunde zählen zu deinem Firebase-Speicher (und damit zu deinem Budget).

## Probleme?

- **«Firebase ist noch nicht eingerichtet»** → `config.js` ist noch nicht ausgefüllt (Schritt 3.8).
- **Login geht nicht** → Domain `DEINNAME.github.io` bei den autorisierten Domains eingetragen? (Schritt 3.4)
- **Fotos laden nicht hoch** → Storage-Regeln veröffentlicht? Blaze-Plan aktiv? (Schritt 3.3 und 3.6)
- **Keine neuen Meldungen** → Reiter *Actions* öffnen und den letzten Lauf anschauen.
