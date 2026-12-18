# Sintoniza

A live TV app for LG webOS that combines antenna or cable channels with IPTV in one guide. Browse by channel, category, favorites or recent viewing. When a matching stream is available, the app can fall back to IPTV if the broadcast signal fails.

![English program guide with fictional channels and schedules](docs/guide.png)

*Browser preview using sample listings. The app appears as **TV** on the launcher.*

## Compatibility

Development started on a rooted LG OLED55C8PLA running webOS 4. The 1.0.0 build has been tested with simulated TV services in a browser. Hardware validation of this build is pending. Other models and firmware versions may restrict tuner access, playback or remote keys. This is an independent project with no affiliation to LG.

## Install

1. Obtain the IPK from the **Test and package** workflow artifact or build it locally. Unzip the artifact first.
2. Install the IPK with a webOS package manager you already use. Alternatively, with a paired webOS CLI profile, run the commands below. Replace `tv` with your profile name.
3. Open **TV**. If your television exposes the broadcast channel list, the app imports it. Otherwise, add an IPTV source or see [optional tuner integration](docs/setup.md).

```sh
ares-install -d tv dist/com.cristiano.sintoniza.direct_1.0.0_all.ipk
ares-launch -d tv com.cristiano.sintoniza.direct
```

The existing application ID is retained for upgrades. This app does not replace LG Live TV or automatically open at power-on.

## Set up channels

Press **OK** to open the lineup, then **0** for setup. If no channels are available, press **OK** on the welcome screen. Open the address shown on the TV in a browser on the same trusted network and enter the six-digit code. Keep the TV panel open until you finish.

- **IPTV sources** accepts M3U or Xtream Codes and optional XMLTV listings. No subscriptions, channels or credentials are bundled.
- **Channel lineup** lets you drag channels, assign numbers, hide entries and choose a preferred source. Select **Edit → Find logo** to search the [IPTV-org directory](https://github.com/iptv-org/api), choose an image and save the lineup. A custom URL overrides the provider logo.
- **Language** follows the device by default. Press **Blue** in the TV setup panel to switch between English and Portuguese (Portugal). The browser has its own language selector on the pairing screen. Channel names and program descriptions come from providers.

See [Setup and privacy](docs/setup.md) before entering credentials.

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
| Red | Return to the previous channel |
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
