# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Christmas lights for the December snow effect and the Christmas Santas: strings of colored, slowly twinkling bulbs around the screen edges. Turn them off with `snow.showLights` / `santas.showLights`, and adjust them with the new `lights` options (`edges`, `spacing`, `bulbSize`, `colors`, `wireColor`, `twinkle`).
- April Fools' Day mirrored screen effect: on April 1 the whole mirror is flipped horizontally (`forceEffect: "mirrored"`, `enabledEffects.mirrored`).
- Crawling spider for the October effect: a spider crawls across the screen every 20–60 s along a random, wandering path. New `spiderwebs` options: `crawlingSpider`, `crawlDelayMin`, `crawlDelayMax`, `crawlSpeed`, `crawlerSize`.
- Screenshots in the README.
- ESLint configuration (including the module checker's package.json rules) with `lint` and `lint:fix` scripts.
- Dependabot configuration, CHANGELOG and CODE_OF_CONDUCT.
- Emoji and symbol snowflakes for the December snow effect: mix emojis or text symbols (e.g. `❄️`, `❅`, `❆`, `*`) in with the snow, drifting with the wind. New `snow` options: `emojis`, `emojiCount`, `emojiSizeMin`, `emojiSizeMax`, `emojiColor`. Set `snow.count: 0` for emoji-only snow. The preview has a matching Symbols field. ([#8](https://github.com/bl8demast3r/MMM-OverlayEffects/pull/8), thanks [realoliwer](https://github.com/realoliwer))
- Performance options for Raspberry Pi: `maxFps` caps the frame rate without slowing motion down, and `renderScale` (0.25–1) draws the effects at a lower resolution to save CPU/GPU. Both are off by default. ([#9](https://github.com/bl8demast3r/MMM-OverlayEffects/pull/9), thanks [realoliwer](https://github.com/realoliwer))

### Changed

- Faster drawing: snowflakes are drawn from cached dot images, emoji images are shared between particles, and the animation also pauses while the page is hidden. Snowflake and emoji sizes and snowflake opacity are rounded to fewer steps so the cached images can be reused. ([#9](https://github.com/bl8demast3r/MMM-OverlayEffects/pull/9))

### Fixed

- The hanging spider's thread now extends above the top of the screen, so its end is never visible while the spider bobs down.
- Spider webs now reach the screen edges on displays under about 800px tall, where they used to sit slightly inset.

## [1.0.0] - 2026-10-04

### Added

- Initial release: fullscreen holiday and seasonal overlay effects (spider webs, snow, fireworks, hearts, confetti, clovers, turkeys and Santas), scheduled by date with config and notification overrides.

[Unreleased]: https://github.com/bl8demast3r/MMM-OverlayEffects/compare/39f1be9...HEAD
[1.0.0]: https://github.com/bl8demast3r/MMM-OverlayEffects/commit/39f1be9
