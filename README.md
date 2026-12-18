# Sintoniza

A live TV app for LG webOS that combines antenna or cable channels with IPTV in one guide. Browse by channel, category, favorites or recent viewing. When a matching stream is available, the app can fall back to IPTV if the broadcast signal fails.

![English program guide with fictional channels and schedules](docs/guide.png)

*Browser preview using sample listings. The app appears as **TV** on the launcher.*

## Compatibility

Version 1.0.1 was installed on a rooted LG OLED55C8PLA running webOS 4. The TV loaded the combined DVB and IPTV lineup and all six theme palettes. Preview, save and cancel were tested in English and Portuguese using simulated TV services in a browser. Other models and firmware versions may restrict tuner access, playback or remote keys. This is an independent project with no affiliation to LG.

## Install

1. Open the latest successful [Test and package run](https://github.com/cristianoalves92/iptv-lg/actions/workflows/package.yml), download the **sintoniza-webos** artifact and extract the IPK into `dist/`. You can also [build it locally](#build-and-test).
2. Install the IPK with a webOS package manager you already use. Alternatively, with a paired webOS CLI profile, run the commands below. Replace `tv` with your profile name.
3. Open **TV**. If your television exposes the broadcast channel list, the app imports it. Otherwise, add an IPTV source or see [optional tuner integration](docs/setup.md).

```sh
ares-install -d tv dist/com.cristiano.sintoniza.direct_1.0.1_all.ipk
ares-launch -d tv com.cristiano.sintoniza.direct
```

The existing application ID is retained for upgrades. This app does not replace LG Live TV or automatically open at power-on.

## Set up channels

Press **OK** to open the lineup, then **0** for setup. If no channels are available, press **OK** on the welcome screen. Open the address shown on the TV in a browser on the same trusted network and enter the six-digit code. Keep the TV panel open until you finish.

- **IPTV sources** accepts M3U or Xtream Codes and optional XMLTV listings. No subscriptions, channels or credentials are bundled.
- **Channel lineup** lets you drag channels, assign numbers, hide entries and choose a preferred source. Select **Edit → Find logo** to search the [IPTV-org directory](https://github.com/iptv-org/api), choose an image and save the lineup. A custom URL overrides the provider logo.
- **Language** follows the device by default. Press **Blue** in the TV setup panel to switch between English and Portuguese (Portugal). The browser has its own language selector on the pairing screen. Channel names and program descriptions come from providers.

See [Setup and privacy](docs/setup.md) before entering credentials.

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
| CH + / − or digits | Tune a channel |
| Up | Show the current program banner |
| Left, right or down while watching | Show program details |
| Yellow | Choose a broadcast or IPTV source |
| Green | Select DVB audio and subtitles, or toggle a favorite in the guide |
| Blue | Open the guide, cycle guide lists or change language in setup |
| Red | Return to the previous channel while watching, or open color themes in the channel list |
| Back | Close the current panel |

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
