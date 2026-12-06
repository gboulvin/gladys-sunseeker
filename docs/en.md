# Sunseeker

Control your Sunseeker robot mowers from Gladys: start, pause, return to base, battery and status.

This integration is not affiliated with Sunseeker. It relies on the unofficial API of the Sunseeker app, as the [Home Assistant integration](https://github.com/Sdahl1234/Sunseeker-lawn-mower) does.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Sunseeker** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **E-mail** and **Password**: the account of the Sunseeker mobile app.
- **Mower family**: _Wireless_ (V, X, S series) or _Wired_ (older models).
- **Region**: Europe or United States (wireless models only).
- **Refresh interval**: how often battery and status are read (60 s minimum, 300 s by default).

Use **Test the connection** to check the account: it reports the number of mowers found. The integration talks to the **Sunseeker cloud** (there is no local connection), so the mowers must be online. The password is stored by Gladys and never written to the logs.

## Usage

Every mower of the account appears as a device with:

- **Battery** (%);
- **Status** (text): `idle`, `working`, `paused`, `returning`, `charging`, `charged`, `error`, `stuck`, `offline`, `sleeping`...;
- three buttons: **Start mowing**, **Pause** and **Return to base**.

To see your mowers, open the integration and use the scan, then add the devices.

## Scenes and dashboards

**Triggers**

- _Mower status changed_: filter by mower and new status. Variables: `status`, `previous_status`, `battery`.
- _Mower needs help_: fired on `error`, `stuck` or `offline`. Variables: `status`, `battery`.

**Actions**: _Start mowing_, _Pause the mower_, _Return to base_ (output `sent`) and _Refresh the status_ (outputs `status`, `battery`).

**Widget** _Robot mower_: battery, status and Start / Pause / Home buttons. Choose the mower in the widget settings (the first one by default).

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-sunseeker/issues).
