# Sunseeker

Steuere deine Sunseeker-Mähroboter über Gladys: Start, Pause, Rückkehr zur Station, Akku und Status.

Diese Integration steht in keiner Verbindung zu Sunseeker. Sie nutzt die inoffizielle API der Sunseeker-App, wie die [Home-Assistant-Integration](https://github.com/Sdahl1234/Sunseeker-lawn-mower).

## Installation

1. Öffne in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suche **Sunseeker** und klicke auf **Installieren**.
3. Warte, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffne den Tab **Konfiguration** und trage ein:

- **E-Mail** und **Passwort**: das Konto der Sunseeker-App.
- **Mäher-Familie**: _Kabellos_ (V-, X-, S-Serie) oder _Mit Draht_ (ältere Modelle).
- **Region**: Europa oder Vereinigte Staaten (nur kabellose Modelle).
- **Aktualisierungsintervall**: wie oft Akku und Status gelesen werden (mindestens 60 s, standardmäßig 300 s).

Mit **Verbindung testen** prüfst du das Konto; die Anzahl der gefundenen Mäher wird angezeigt. Die Integration nutzt die **Sunseeker-Cloud** (keine lokale Verbindung), die Mäher müssen also online sein. Das Passwort wird von Gladys gespeichert und nie in die Logs geschrieben.

## Verwendung

Jeder Mäher des Kontos erscheint als Gerät mit:

- **Akku** (%);
- **Status** (Text): `idle`, `working`, `paused`, `returning`, `charging`, `charged`, `error`, `stuck`, `offline`, `sleeping` ...;
- drei Tasten: **Mähen starten**, **Pause** und **Zur Station zurückkehren**.

Um deine Mäher zu sehen, öffne die Integration, starte die Suche und füge die Geräte hinzu.

## Szenen und Dashboards

**Auslöser**

- _Mäher-Status geändert_: Filter nach Mäher und neuem Status. Variablen: `status`, `previous_status`, `battery`.
- _Mäher braucht Hilfe_: bei `error`, `stuck` oder `offline`. Variablen: `status`, `battery`.

**Aktionen**: _Mähen starten_, _Mäher pausieren_, _Zur Station zurückkehren_ (Ausgabe `sent`) und _Status aktualisieren_ (Ausgaben `status`, `battery`).

**Widget** _Mähroboter_: Akku, Status und Tasten Start / Pause / Station. Den Mäher wählst du in den Widget-Einstellungen (standardmäßig der erste).

## Hilfe

Eine Frage oder ein Problem? Frage im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffne ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-sunseeker/issues).
