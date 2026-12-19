# Homebrew Channel distribution

The catalog name is **Sintoniza**. The LG launcher label is **TV**. Use `io.github.cristianoalves92.sintoniza` for all catalog upgrades. The original `v1.2.3` tag builds the legacy ID. The Homebrew edition is built from the separate source revision linked in the release notes. The package contains an empty source list. Install the optional root helpers separately only on a compatible TV.

## Local release check

Run from the repository root with Node.js 22, npm, a POSIX shell, ar and tar.

```sh
scripts/test
scripts/build
node scripts/homebrew.cjs v1.2.3
(cd dist/homebrew && shasum -a 256 -c SHA256SUMS)
```

The version argument must match `direct/appinfo.json`. The output directory contains the IPK, the Homebrew manifest and checksums for both. The manifest references the versioned IPK. Always upload the exact file used to generate it. Rebuilding can change the checksum.

## First publication

1. Review the [submission rules](https://repo.webosbrew.org/submit), public history, screenshots, credits and license. The listing uses the open-source pool and assumes the source repository and assets are publicly readable. A private repository will fail anonymous download checks.
2. Merge the reviewed changes into `master`. Run the local checks. Test the exact release candidate on hardware, including pairing, source saving, playback, guide navigation and an upgrade from the previous package.
3. After approval to release, push a matching version tag from the reviewed commit. For version 1.2.3 use `git tag -a v1.2.3 -m "Sintoniza 1.2.3"` and `git push origin v1.2.3`. The package workflow builds and attaches all three files to a **draft**. Ordinary pushes only create a workflow artifact.
4. Download the draft assets and verify their checksums. Test the draft IPK on the target TV. Review release notes and publish the draft as the latest stable release when ready.
5. Run `node scripts/check-homebrew.cjs` to verify public access without GitHub credentials. A draft or private release cannot pass this step.
6. In a fork of [webosbrew/apps-repo](https://github.com/webosbrew/apps-repo), copy only [the listing](packages/io.github.cristianoalves92.sintoniza.yml) into the upstream `packages/` directory. Open a pull request using [the prepared text](submission.md). The maintainers review catalog submissions.

## Updates

Increment the app version and update the changelog and installation examples. Repeat the checks, tag and draft review. Keep the manifest filename and application ID stable. The catalog points to the latest stable release. Update the catalog entry separately if the project moves or its description, icons or screenshots change.
