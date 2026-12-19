# Setup and privacy

## Browser pairing

The TV hosts the setup page on port 8787 while the setup panel is open. The pairing session lasts up to ten minutes. Five incorrect PIN attempts block the session. Reopen the panel for a new code. Use a trusted home network. HTTP carries the PIN and source settings without encryption. Never forward this port to the internet.

The service stores provider credentials, channel preferences and cached stream URLs locally on the TV. Anyone with root access may read them. Use trusted providers and avoid sharing screenshots or diagnostic logs containing credentials.

Logo lookup is optional. When you select **Find logo**, the browser downloads public channel and logo catalogs from IPTV-org. Searches run locally. The directory receives no playlist, credentials or search text from the app. Preview images load from third-party servers, which receive normal web requests. Saving a selection stores the URL. The TV downloads images as needed and caches them across sessions. The cache holds up to 256 images and 6 MiB of image data. Images over 192 KiB use direct loading. After seven days the app can refresh an image in the background. If the source is unavailable, the saved copy remains usable until eviction. Changing the URL starts a new cache entry.

### Image storage and program lookup

The TV interface keeps up to 180 recently stored logo entries within a 1.5 million character budget. It uses channel IDs and display names to retrieve images before the IPTV refresh completes. The service keeps a separate disk cache for posters with the same 6 MiB budget as logos. Posters must fit the 192 KiB image limit.

Online poster lookup defaults to on. With the channel list open, press **0**, then **Green** to change it. With lookup enabled, pausing for about 600 ms on a program without XMLTV artwork can send the title and optional year to Cinemeta. A matching title can trigger requests for metadata and an image from MetaHub. These external services receive normal network information such as the TV's public IP address. Disabling lookup leaves provider-supplied XMLTV image requests enabled.

## Broadcast channels

First complete a channel scan in LG settings. Reopen the app after rescanning. Some firmware restricts the channel list API. If DVB discovery fails, the IPTV setup screen remains available. If your firmware also restricts playback, installing a guide helper alone will not enable playback.

## Optional Homebrew tools for the C8

These developer tools require an already rooted TV with Homebrew, a verified SSH host key and the webOS CLI device profile named `tv` in `~/.webos/ose/novacom-devices.json`. The SSH helper reads the password from that local profile. Review the scripts before running them. The file paths and developer app UID 99 are specific to the original OLED55C8PLA setup (firmware 5.50.70).

| Command | Effect |
| --- | --- |
| `scripts/install-direct` | Build and install the app via SSH and attempt a tuner snapshot |
| `scripts/sync` | Refresh the on-device station snapshot after a rescan |
| `scripts/install-guide` | Install the optional DVB station and EPG updater, refreshed every three hours |
| `scripts/install-guide-key` | Install the optional GUIDE key listener for the foreground app |
| `scripts/remove-helpers` | Remove the two Homebrew startup hooks. Fully restart the TV to stop running processes |

The optional hooks are named `65-sintoniza-guide` and `66-sintoniza-key` in `/var/lib/webosbrew/init.d`. The helper directory is `/var/lib/webosbrew/sintoniza`. The app package does not install these hooks.

The helper scripts on master target the Homebrew application ID. For an existing legacy installation, use the scripts from the v1.2.3 tag. The two sets of helpers share startup paths. Installing one replaces the corresponding helper for the other edition.

### Choosing helpers

Run commands from the repository root on the computer with the configured profile. Only run the commands for the features you want. Installing the app with the standard webOS CLI does not require the SSH scripts.

1. To refresh missing DVB channels after a scan, run `scripts/sync` with the app installed, then reopen **TV**.
2. To keep broadcast listings updated, run `scripts/install-guide`. The helper starts immediately and repeats every three hours. The app checks for published data every five minutes while visible and when resumed.
3. If the LG menu intercepts **GUIDE**, run `scripts/install-guide-key` to enable the optional listener. Test with **TV** in the foreground. The LG panel may appear briefly. The Blue shortcut works independently.
4. To roll back both startup hooks, run `scripts/remove-helpers` and fully restart the TV. Neither helper sets the default power-on app.

## Uninstall

If you installed the optional helpers, remove them first and restart the TV. Remove the app in the launcher or run `ares-install -d tv --remove io.github.cristianoalves92.sintoniza`. The helper directory may retain channel data. Review it before removing any files. Do not rely on uninstalling the app to securely erase provider credentials.
