# Birding-Webapp – Einrichtung

Diese Anleitung führt dich einmalig durch die Einrichtung. Rechne mit etwa 30–45 Minuten.
Am Ende hast du eine App auf dem iPhone-Home-Bildschirm mit:

- deiner Fotoliste (200 Arten, Fotos in Originalqualität, mehrere pro Art)
- den aktuellen ornitho.ch-Meldungen (2, 5 oder 15 Tage), bei Bedarf per Knopfdruck geholt und nur für dich sichtbar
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

## 5. ornitho-Meldungen holen (bei Bedarf)

ornitho.ch sperrt automatische Abrufe von Servern. Deshalb holst du die Meldungen bei Bedarf selbst über deinen Browser –
mit einem Lesezeichen «Birding holen». Es holt nur, was du im Info-Tab eingestellt hast (Kantone, Seltenheit, Tage).

**Einmalig einrichten** (App → Tab «Info» → «Einmalig: Lesezeichen «Birding holen» einrichten»):
- Computer: den Knopf «Birding holen» mit der Maus in die Lesezeichenleiste ziehen.
- iPhone: «Code kopieren» → in Safari irgendeine Seite als Lesezeichen sichern → Lesezeichen bearbeiten: Name «Birding holen», Adresse durch den kopierten Code ersetzen.

**Meldungen holen:**
1. App → «Info» → **«Meldungen von ornitho.ch holen»** → ornitho.ch öffnet sich.
2. Dort das Lesezeichen **«Birding holen»** antippen und kurz warten.
3. Computer: Die Daten kommen automatisch in die App. iPhone: «Kopieren» → zurück in die App → «Daten einfügen» → «Übernehmen».

> Bitte nur bei Bedarf verwenden und nicht im Minutentakt. Die Daten gehören den Beobachterinnen und Beobachtern sowie der Vogelwarte; die App ist nur für deinen privaten Gebrauch.

## 6. Auf dem iPhone installieren

1. In **Safari** die Adresse öffnen und anmelden.
2. Unten auf **Teilen** (Quadrat mit Pfeil) → **Zum Home-Bildschirm** → **Hinzufügen**.

## Probleme?

- **«Firebase ist noch nicht eingerichtet»** → `config.js` ist noch nicht ausgefüllt (Schritt 3.8).
- **Login geht nicht** → Domain `joeggu1-create.github.io` bei den autorisierten Domains eingetragen? (Schritt 3.4)
- **Fotos laden nicht hoch / nichts sichtbar** → Regeln mit deiner UID veröffentlicht? (Schritt 4)
- **Keine Meldungen** → Im Info-Tab «Meldungen von ornitho.ch holen» und dort das Lesezeichen antippen (Schritt 5).
