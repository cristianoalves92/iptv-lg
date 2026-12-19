#### Application description

Sintoniza combines broadcast channels and authorized IPTV in one guide. The launcher label is **TV**. The project is MIT licensed and includes no playlists, provider credentials, subscriptions or DRM bypass functionality.

- [Source and installation guide](https://github.com/cristianoalves92/iptv-lg)
- [Latest stable manifest](https://github.com/cristianoalves92/iptv-lg/releases/latest/download/io.github.cristianoalves92.sintoniza.manifest.json)
- [Privacy and optional helpers](https://github.com/cristianoalves92/iptv-lg/blob/master/docs/setup.md)

The original 1.2.2 TV interface was tested on a rooted LG OLED55C8PLA with webOS 4.4.3. Other models and unrooted TVs are unverified. Tuner access depends on firmware. The package does not install startup hooks. Optional broadcast guide and GUIDE key helpers require root and separate installation.

To review, open TV and press OK on the welcome screen or OK then 0 from playback. Pair a browser on a trusted LAN over HTTP and enter an authorized playlist. Press Blue to browse the guide. Green in setup disables the default Cinemeta lookup for missing posters.

#### Submission checklist

- [ ] I have tested the Homebrew edition on a real webOS TV.
- [ ] I confirm that this submission complies with the repository rules.

#### AI use

- [x] This application was built with a coding agent.

Codex assisted substantially with implementation, documentation and tests. The developer directed feature design and tested earlier builds on an LG C8. The screenshots use generated imagery in place of the separately rendered video layer.
