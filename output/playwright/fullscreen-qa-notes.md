# Full-screen Scorpion Night check — 2026-10-24

- Browser: http://localhost:8082, room 5AW2B, Islam with three simulated friends.
- Verified actual browser Fullscreen API enabled; viewport 1920×1080, document scroll dimensions 1920×1080. Entire board, all seats, center cards and controls visible.
- Played card selection, dealing, private reveal, selected night phases, seer two-center-card selection and confirmation, private reveal, discussion, early voting, final cards/votes/night recap, and new round.
- Replay retained four players, incremented round to 2 and reset card selection to 0/7. Left this setup open for user review.
- npm test: 66 passed, 0 failed.
- Browser: 0 errors, 4 warnings.
- Outstanding visible issue: المساعد shows الرسم مفقود.
- Native devices and audible sound quality not verified. Other role variants covered by automated tests, not all manually played in this round.
- Screenshots: fullscreen-setup.png, fullscreen-reveal.png, fullscreen-seer.png, fullscreen-discussion.png, fullscreen-voting.png, fullscreen-results.png.
