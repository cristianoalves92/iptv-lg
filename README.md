# Sintoniza

A live TV app for LG webOS that combines antenna or cable channels with IPTV in one guide. Browse by channel, category, favorites or recent viewing. When a matching stream is available, the app can fall back to IPTV if the broadcast signal fails.

![DVB guide captured on an LG OLED55C8PLA with TVI HD selected](docs/guide.png)

*[Original DVB guide capture](docs/tv/guide-dvb.png) from an LG OLED55C8PLA. Only the video inset uses an AI-generated illustration. The app appears as **TV** on the launcher.*

[Install](#install) · [Pair a browser](#pair-a-browser) · [M3U](#m3u-and-xmltv) · [Xtream](#xtream-codes) · [Lineup](#organize-the-lineup) · [Guide](#tv-guide) · [Themes](#color-themes) · [Troubleshooting](#troubleshooting)

## DVB screenshots

The interface was captured on an LG OLED55C8PLA running webOS 4.4.3. An AI-generated quiz show scene illustrates the video layer in both previews.

| Now playing and up next | Broadcast audio and subtitles |
| --- | --- |
| [![Current broadcast and next show](docs/tv/banner.png)](docs/tv/banner.png) | [![Audio language and DVB subtitle options](docs/tv/tracks.png)](docs/tv/tracks.png) |

## Compatibility

The original 1.2.2 TV interface was tested on a rooted LG OLED55C8PLA running webOS 4 (firmware **5.50.70**). The TV loaded the combined DVB and IPTV lineup and all six theme palettes. Preview, save and cancel were tested in English and Portuguese using simulated TV services in a browser. The new Homebrew package ID has not yet been tested on hardware. Other models and firmware versions may restrict tuner access, playback or remote keys. This is an independent project with no affiliation to LG.

## Install

The current package is **1.2.3**. It includes a fix for saving IPTV source changes from the browser.

1. Download the [Homebrew edition IPK](https://github.com/cristianoalves92/iptv-lg/releases/download/v1.2.3/io.github.cristianoalves92.sintoniza_1.2.3_all.ipk) or open the latest successful [Test and package run](https://github.com/cristianoalves92/iptv-lg/actions/workflows/package.yml), download the **sintoniza-webos** artifact and extract the IPK into `dist/`. You can also [build it locally](#build-and-test).
2. Install the IPK with a webOS package manager you already use. Alternatively, with a paired webOS CLI profile, run the commands below. Replace `tv` with your profile name.
3. Open **TV**. If your television exposes the broadcast channel list, the app imports it. Otherwise, add an IPTV source or see [optional tuner integration](docs/setup.md).

```sh
ares-install -d tv dist/io.github.cristianoalves92.sintoniza_1.2.3_all.ipk
ares-launch -d tv io.github.cristianoalves92.sintoniza
```

The Homebrew edition uses `io.github.cristianoalves92.sintoniza`. It installs separately from the original `com.cristiano.sintoniza.direct` app. Settings and saved sources do not transfer. To upgrade an existing installation in place, use the [legacy 1.2.3 IPK](https://github.com/cristianoalves92/iptv-lg/releases/download/v1.2.3/com.cristiano.sintoniza.direct_1.2.3_all.ipk). Both editions appear as **TV**. Avoid running both setup panels at once.

 This app does not replace LG Live TV or automatically open at power-on.

## Set up channels

Choose a starting point. All everyday configuration happens on the TV or in a browser on the same network. You can close the browser after saving.

| What you want | First steps |
| --- | --- |
| Antenna or cable only | Run the LG channel scan, then open **TV**. If the list is empty, check [broadcast access](docs/setup.md#broadcast-channels). |
| IPTV only | Open **TV**, press **OK** on the welcome screen and [pair a browser](#pair-a-browser). |
| DVB and IPTV together | Scan DVB channels first, then add an IPTV source. Check the combined lineup after the refresh. |
| Update existing settings | Open **TV**, press **OK** and then **0**. Pair again for each save. |

### Pair a browser

1. Open setup using the steps above. On the TV, **Blue** switches between English and Portuguese (Portugal). The initial language follows the device.
2. On a computer or phone, enter the **exact HTTP address** shown on the TV, including port 8787. Use the same trusted home network. No desktop companion is required.
3. Choose the browser language independently and enter the six-digit pairing code. Leave the TV panel open. A session lasts up to ten minutes. Five incorrect attempts lock the code.
4. Save either **IPTV sources** or **Channel lineup**. Wait for confirmation on the TV. To make another change, reopen setup for a fresh code. **Back** disconnects the browser.

**Privacy:** Pairing uses unencrypted HTTP. Use a trusted network and never forward port 8787 to the internet. Credentials and cached stream addresses are stored on the TV and may be readable with root access. See [data storage and external requests](docs/setup.md#browser-pairing).

### M3U and XMLTV

Open **IPTV sources → M3U playlist**. Set **Action** to **Add** or **Replace**. Enter a playlist URL reachable from the TV. For a local file, serve it through an HTTP or HTTPS server on your network. A file path on your computer will not work.

For example, with xTeVe, replace `media.example` with the host address on your network.

| Field | Example |
| --- | --- |
| Playlist URL | `http://media.example:34400/m3u/xteve.m3u` |
| XMLTV URL | `http://media.example:34400/xmltv/xteve.xml` |

Leave **XMLTV URL** blank to use the first guide URL advertised by `url-tvg` or `x-tvg-url` in the playlist header. Without either URL, M3U channels can still play. For reliable guide matching, use the same identifier in all three places below.

```m3u
#EXTM3U
#EXTINF:-1 tvg-id="sample.tv" tvg-chno="12" tvg-logo="https://media.example/logo.png",Sample TV
https://media.example/live/index.m3u8
```

```xml
<tv>
  <channel id="sample.tv"><display-name>Sample TV</display-name></channel>
  <programme channel="sample.tv" start="20300101180000 +0000" stop="20300101200000 +0000">
    <title>Sample Film</title>
    <desc>A sample listing.</desc>
    <date>2025</date>
    <icon src="https://media.example/poster.jpg"/>
    <star-rating><value>8/10</value></star-rating>
  </programme>
</tv>
```

These examples illustrate the format. Use real stream addresses and current times. The importer keeps programs that have not ended and start within the next 48 hours.

### Xtream Codes

1. In **IPTV sources → Xtream Codes**, select **Add** or **Replace**.
2. Enter the server base URL, including its scheme and port, for example `https://media.example:8443`. Leave out `player_api.php`, query parameters and credentials.
3. Enter the provider username and password separately. Choose **HLS** for `.m3u8` or **MPEG-TS** for `.ts` according to provider and TV support.
4. Leave **XMLTV URL** empty to use the server's `xmltv.php` endpoint or supply a separate guide URL. The importer uses the provider's `epg_channel_id` for guide matching.

### Save, refresh or remove sources

The editor supports one M3U playlist and one Xtream account at the same time. It imports live channels. No subscriptions, playlists or credentials are bundled.

- Leave **Keep current settings** selected for any source you want to preserve. Saved credentials are never displayed in the form. When replacing a source, enter its complete settings again.
- Choose **Remove** to drop a source. The form requires at least one IPTV source to remain. DVB channels are preserved.
- Select **Save and refresh**. Validation can take a minute. Every source must return channels, and each manually supplied XMLTV URL must return matching listings. If validation fails, the previous settings remain in place.
- Opening or resuming **TV** triggers an IPTV refresh. The app attempts to show saved channels first and retries failed updates. Switching on the television directly into another app or HDMI does not run this refresh.

### Organize the lineup

Pair again and open **Channel lineup**. Search by name or number, filter by category, or select **Hidden** to find channels you want to restore.

| Task | Steps |
| --- | --- |
| Mix IPTV and DVB | Drag the handle beside a channel to its new position, or enter a number from 1 to 99999. An occupied number swaps the two channels. |
| Rename or categorize | Select **Edit**, change **Name**, and choose or type a category. Categories become guide filters. |
| Hide or restore | Select **Hide** or **Show**. Keep at least one channel visible. |
| Change the default feed | In **Edit → Primary source**, select an available feed or **Automatic · DVB first**. |
| Choose a logo | Select **Edit → Find logo**, search by channel name or ID and choose a result. Alternatively, enter an HTTP or HTTPS image URL. Clear the field to restore the provider logo. |
| Apply edits | Select **Save lineup** and wait for confirmation. |
| Reset the lineup | Select **Restore defaults** and confirm. This immediately restores automatic names and numbering, shows hidden channels and clears custom categories, logos and source preferences. |

The app groups matching station names and recognized aliases, removing common quality labels. Numbered, regional and time-shifted stations can remain separate. Automatic selection prefers DVB, then ranks available IPTV variants, favoring Full HD. If playback fails, the app tries remaining feeds. Matching depends on provider names and cannot guarantee that two feeds carry identical programming.

Press **Yellow** to see available feeds, use **Up / Down** and press **OK** to try one now. **Back** or **Yellow** closes the picker. Use the browser setting above for a lasting preference.

### Logos, audio and subtitles

Recently displayed logos are stored locally for immediate reuse while the IPTV list loads. If no image is available, the top banner shows the channel name. The guide and channel list use the generic app icon. [IPTV-org](https://github.com/iptv-org/api) logo lookup is optional.

While watching a DVB feed, press **Green**. Use **Up / Down** to select an audio language, subtitle track or the option to disable subtitles, then press **OK**. **Green** or **Back** closes the panel. Audio description, hearing-impaired captions and teletext depend on the broadcast and firmware. Caption changes use LG system settings. This panel controls DVB tracks only.

## TV guide

Press **Blue** while watching. The grid shows seven rows over two hours. Where supported, the live preview at the top right continues playing the tuned channel while you browse.

| Key in the guide | Action |
| --- | --- |
| Left / Right | Move one program at a time, starting from the current program |
| Up / Down | Compare channels at the selected time without retuning |
| CH + / − | Move seven rows, or reorder a favorite by one position in Favorites |
| Green | Add or remove the selected channel from Favorites |
| Blue | Cycle through all channels, Favorites, Recent, IPTV, DVB and categories |
| Red | Return to the current time |
| Yellow | Open source selection |
| OK | Watch the selected channel live, including when a future program is highlighted |
| Back | Close the guide without changing channels |

A combined channel can appear in both DVB and IPTV filters. On firmware that intercepts the physical **GUIDE** key, use **Blue** or review the [optional C8 listener](docs/setup.md#optional-homebrew-tools-for-the-c8).

### Posters and ratings

Pause on a film or series. When artwork is available it appears at the upper left beside the program title. A star rating appears with the timing details. For example, a listing titled *Black Bag* on a movie channel can return a poster and rating. Results vary by title, language and provider.

The guide uses XMLTV images and ratings first. If an image is missing, online lookup is enabled by default. After a short pause, the TV can send the selected title and optional year to Cinemeta and request artwork from MetaHub. No API key is required. Ambiguous titles, translated names or unavailable artwork can leave the poster area empty.

To turn online lookup off or on, press **OK → 0 → Green** while watching. Check the displayed setting, then press **Back**. XMLTV images can still load from their original hosts.

## Color themes

Press **OK** to open the channel list, then **Red** to open the theme picker. Pressing **Red** while watching a channel takes you back to the previous channel.

![English theme picker showing a turquoise Lagoon preview beside the sample channel list, with Cinema marked as saved](docs/themes.png)

Use the **arrow keys** to preview a theme. The checkmark stays beside the saved theme. Press **OK** to keep your choice on this TV or **Back** to cancel.

| Theme | Appearance |
| --- | --- |
| Cinema (default) | Warm amber on dark brown |
| Lagoon | Turquoise on deep teal |
| Midnight | Light blue on navy |
| Forest | Lime on dark green |
| Orchid | Lavender on deep purple |
| OLED | White on black with charcoal panels |

## Remote control

| Key | Action |
| --- | --- |
| OK | Open the lineup or confirm a selection |
| CH + / − or digits | Tune a channel while watching. Press OK to confirm digits immediately |
| Arrows in the lineup | Up / Down moves one channel. Left / Right moves nine channels |
| 0 in the lineup | Open setup |
| Up | Show the current program banner |
| Left, right or down while watching | Show program details |
| Yellow | Choose a broadcast or IPTV source |
| Green | Select DVB audio and subtitles, toggle a favorite in the guide or switch online poster lookup in setup |
| Blue | Open the guide, cycle guide lists or change language in setup |
| Red | Previous channel while watching, color themes in the lineup, or return to now in the guide |
| Back | Close the current panel |

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The setup page does not open | Keep setup visible. Enter the displayed HTTP address again. Check that the TV and browser can reach each other and that guest Wi-Fi or a VPN is not isolating them. |
| The code expired or the session ended | Press **Back**, reopen setup and use the new code. A successful save ends that session. |
| Source changes always fail on an older build | Upgrade to 1.2.3. Reopen setup, select **Replace** and re-enter all fields for that source. |
| Channels play but listings are empty | Confirm the XMLTV URL works from the TV network. Check channel IDs, timestamps and time zones. For DVB, review the [optional EPG helper](docs/setup.md#optional-homebrew-tools-for-the-c8). |
| The wrong stream plays | Press **Yellow** to test alternatives. Save the working feed as **Primary source** in the browser. Check the Xtream format if every variant fails. |
| Logos or posters are missing | Check the image URL and the TV's internet access. For logos, try **Find logo**. For posters, check the Green setting in setup. Some titles have no unique match. |
| The GUIDE key opens LG's menu | Press **Blue** while watching. The optional key listener is specific to the tested rooted C8. |

## Optional C8 integration and removal

The normal IPK installation leaves Homebrew startup hooks unchanged. See [setup and privacy](docs/setup.md) for SSH prerequisites, tuner snapshots, automatic DVB guide updates, the physical GUIDE key, removing helpers and uninstalling the app.

## Homebrew Channel

The proposed catalog name is **Sintoniza**. The launcher shows **TV**. Catalog submission is pending. Until approval, use the IPK installation steps above. See the [Homebrew release guide](homebrew/README.md) for local packaging, checksums, release drafts and submission.

## Build and test

Use Node.js 22, npm and a POSIX shell on Linux, macOS or WSL. Run these commands from the repository root.

```sh
scripts/test
scripts/build
```

The build downloads the pinned webOS CLI with npx and writes the IPK to `dist/`. The build stages an explicit list of runtime files, including an empty IPTV configuration. It excludes local channel exports, personal artwork and program caches.

See the [changelog](CHANGELOG.md) for the release checklist and planned work. Please write issues and pull requests in English. Redact credentials, playlist URLs, pairing codes and device identifiers.

## License

Sintoniza is released under the [MIT License](LICENSE). The bundled SAX parser retains its [ISC license](iptv-service/LICENSE-sax). External playlists, TV content and channel trademarks belong to their respective owners. Use sources and artwork you have permission to access.
