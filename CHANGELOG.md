# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- An error of Gladys right after the connection (restart, too many requests) no longer stops the integration.

## [1.1.0] - 2026-12-06

### Added

- First version of the Sunseeker integration, created from the Gladys JavaScript template.
- Sunseeker cloud client (EU and US regions, wireless and wired mowers): login, mower list, battery and status.
- One Gladys device per mower, with battery, status and Start / Pause / Return to base buttons.
- Scene triggers `mower_status_changed` and `mower_problem`, scene actions to start, pause, send home and refresh a mower.
- Dashboard widget showing a mower's battery and status with command buttons.
- "Test the connection" button in the Configuration screen.
- Documentation and manifest texts in English, French, German and Spanish, and a cover image.

### Changed

- The SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1).

### Removed

- The demo devices, weather provider and demo scenes of the template.

[Unreleased]: https://github.com/gboulvin/gladys-sunseeker/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-sunseeker/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-sunseeker/releases/tag/v1.1.0
