# Fuse — the daily merge challenge

**One board. Everyone. Every day.**

🎮 **Play:** https://ivanxxxx.github.io/fuse/

## What is it?

Fuse is a daily merge puzzle built on the Wordle viral formula: **everyone on Earth gets the exact same board every day**, you get one scored run, and you share your result as an emoji grid. The merge mechanic (slide + combine matching tiles) is one of the most proven addictive loops in mobile gaming (2048, Suika Game).

**The $1M thesis:** a single-file PWA can't charge money directly, but it can go viral. Daily scarcity + emoji-grid sharing + streaks = the highest viral coefficient achievable without a backend. Once validated, monetize via app-store subscription (TWA/Capacitor wrapper).

## Why it's addictive

- **Daily seed** — a deterministic PRNG seeded by the date. Same board for everyone, so scores are comparable and "did you get today's board?" becomes the conversation.
- **One scored run per day** — scarcity + FOMO (the Wordle effect).
- **Emoji-grid sharing** — your final board renders as a 4×4 grid of colored squares, copyable to clipboard or native share sheet. This is the viral engine.
- **Streaks** — daily habit loop.
- **Merge dopamine** — sliding tiles, rising merge pitches, pop animations, haptics.
- **Practice mode** — random boards for "one more try" without burning the daily.

## Tech

Single self-contained HTML file. No dependencies, no build step, no backend, no tracking.

- Deterministic daily seeding (mulberry32 PRNG + FNV-1a date hash)
- Canvas 2D rendering with tile slide/merge/pop animations
- WebAudio synthesized SFX (merge pitch scales with tile value)
- PWA: manifest + offline service worker
- localStorage for streaks/bests (private-mode safe)
- Haptics via Vibration API

## Verified

13/13 logic tests pass (`node test-logic.js`): merge correctness, single-merge-per-move rule, daily-seed determinism, game-over detection, emoji grid shape.

## Files

| File | Purpose |
|---|---|
| `index.html` | The entire game (self-contained) |
| `manifest.webmanifest` | PWA manifest |
| `sw.js` | Service worker (offline cache) |
| `icon-192.png` / `icon-512.png` | App icons |
| `og-image.png` | Social share image |
| `test-logic.js` | Logic test harness |

## License

MIT