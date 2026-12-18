# Setup and privacy

## Browser pairing

The TV hosts the setup page on port 8787 while the setup panel is open. The pairing session lasts up to ten minutes. Five incorrect PIN attempts block the session. Reopen the panel for a new code. Use a trusted home network. HTTP carries the PIN and source settings without encryption. Never forward this port to the internet.

The service stores provider credentials, channel preferences and cached stream URLs locally on the TV. Anyone with root access may read them. Use trusted providers and avoid sharing screenshots or diagnostic logs containing credentials.

Logo lookup is optional. When you select **Find logo**, the browser downloads public channel and logo catalogs from IPTV-org. Searches run locally. The directory receives no playlist, credentials or search text from the app. Preview images load from third-party servers, which receive normal web requests. Saving a selection stores the URL. The TV subsequently requests that URL. Some images may change or become unavailable.

## Broadcast channels

First complete a channel scan in LG settings. Reopen the app after rescanning. Some firmware restricts the channel list API. If DVB discovery fails, the IPTV setup screen remains available. If your firmware also restricts playback, installing a guide helper alone will not enable playback.

## Optional Homebrew tools for the C8

These developer tools require an already rooted TV with Homebrew, a verified SSH host key and the webOS CLI device profile named `tv` in `~/.webos/ose/novacom-devices.json`. The SSH helper reads the password from that local profile. Review the scripts before running them. The file paths and developer app UID 99 are specific to the original C8 setup.

| Command | Effect |
| --- | --- |
| `scripts/install-direct` | Build and install the app via SSH and attempt a tuner snapshot |
| `scripts/sync` | Refresh the on-device station snapshot after a rescan |
| `scripts/install-guide` | Install the optional DVB station and EPG updater, refreshed every three hours |
| `scripts/install-guide-key` | Install the optional GUIDE key listener for the foreground app |
| `scripts/remove-helpers` | Remove the two Homebrew startup hooks. Fully restart the TV to stop running processes |

The optional hooks are named `65-sintoniza-guide` and `66-sintoniza-key` in `/var/lib/webosbrew/init.d`. The helper directory is `/var/lib/webosbrew/sintoniza`. The app package does not install these hooks.

## Uninstall

If you installed the optional helpers, remove them first and restart the TV. Remove the app in the launcher or run `ares-install -d tv --remove com.cristiano.sintoniza.direct`. The helper directory may retain channel data. Review it before removing any files. Do not rely on uninstalling the app to securely erase provider credentials.
