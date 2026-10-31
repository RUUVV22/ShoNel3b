# Scorpion Night iPhone and character update — 29 October 2026

- Read Expo SDK 57 orientation/audio documentation and the asset style guide.
- Visually inspected every supplied role card. Updated بنت الليل to السهران and الفزّاع to الصياد; other printed names match the registry.
- Integrated six replacement ElevenLabs Bilal recordings, regenerated all 56 narration mappings and measured cue durations with ffprobe. All 19 SFX remain present.
- Fixed helper artwork mapping to the supplied 04-helper.png. No new visual artwork generated.
- Added visual-viewport resize handling, an explicit rotated-table fallback, unrestricted PWA orientation, safe-area table measurement and content-derived service-worker cache versioning.
- Web narration reuses a gesture-activated media element across phase/layout remounts.
- Adjusted lower seats and constrained the instruction panel to avoid overlapping cards. Long private information scrolls within the panel.
- Fixed private comparison text being displayed as an unknown role.

## Verification

- npm test: 66 passed, 0 failed, including role actions, privacy, selected-only night order, timings, voting, reconnect and lobby return.
- npm run build:web: passed after final edits; no missing card art or narration sources.
- git diff --check: passed.
- Real local Socket.IO rooms with 4 and 16 players viewed in Playwright WebKit at 844×390 and 1440×900. Captured screenshots.
- At 390×844, the portrait prompt's افتح الطاولة button opened the rotated table. Resizing to landscape returned to the regular layout.
- Browser media instrumentation observed successful MP3 playback. No browser runtime errors; four React Native Web deprecation warnings.
- Confirmed host return to the same 16-player shared lobby with its room code and roster preserved.

## Limits

- WebKit on Windows with phone-sized viewports, not a physical iPhone or Google's iOS embedded browser. Audible pronunciation was not independently reviewed.
- The attachment contains the written UI specification only, without its referenced design image. Exact typography/artwork comparison against that image remains unverified. Existing Tajawal typography and approved courtyard/card art were retained.
- Expo Doctor: 20/21 checks passed. Existing patch mismatches: @expo/metro-runtime 57.0.16 (expected ~57.0.17), expo 57.0.28 (~57.0.31), expo-asset 57.0.19 (~57.0.20), expo-constants 57.0.21 (~57.0.22), expo-linking 57.0.12 (~57.0.13). Dependencies were not changed.
- Changes are local; the public website and backend have not been deployed.
