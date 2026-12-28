# Reset Radar 0.7.1 acceptance

The 0.7.0 review describes the previous interaction. This patch keeps one status button in the document. Its mark, score, confirmation, accessible name and opening behavior all describe the service in the panel.

## What to check

| Signals | First view | After switching |
| --- | --- | --- |
| Codex at 99%, Antigravity quiet | Codex 99% | Antigravity mark alone |
| Codex at 99%, Antigravity at 43% | Codex 99% | Antigravity 43% |
| Codex at 99%, Antigravity confirmed | Codex 99% | Antigravity with a check |
| Both confirmed today | Antigravity with a check | Codex with a check |
| Codex at 99%, Antigravity scheduled without a score | Codex 99% | Antigravity with a blue dot |
| Both quiet | Antigravity mark alone | Codex mark alone |

The first row replays public status snapshots captured at 07:42 in Shanghai. The remaining rows use controlled variants. A score is the confidence of a public forecast. It says nothing about an individual account.

## Verification

- Run `npm ci --ignore-scripts`, `npm test`, `npm run check` and `npm pack --dry-run`. Tests cover the ranking, mouse and keyboard selection, revised deadlines, temporary errors, delayed first responses and local midnight.
- On macOS, the interactive candidate passed 30 scenarios each in Chrome and WebKit on DSH Web 0.4.0-rc.1. Controlled responses covered translation, link targets, API failures, notification requests, new signals and focus recovery.
- Checked the built-in theme and Claude Style 0.21.5 and 0.24.0 at 16 widths from 320 to 1,620 CSS pixels. All 384 initial layouts showed a single button. Both panels fit and remained operable in 768 checks.
- Measured the switch at desktop and compact widths in both engines and all three themes. Removing the percentage used to move the panel 14.5 CSS pixels in a centered row. After the fix the panel and switch stayed in place across all 12 runs. The score space changes over 240 ms and reduced motion disables the transition.
- Mouse-down followed by dragging off the icon or expanded name keeps the keyboard target. The first message replaces the empty chat slot. Both engines retained the choice across that replacement, including after a deliberately delayed empty response.
- Additional review after the layout sweep covered a revised forecast window and an opaque background fallback for older WebKit. The fallback removes readable text from behind a narrow dark panel.

These checks used isolated DSH Web profiles and a local fixture model. Notification requests were simulated. System banner delivery and VoiceOver speech were outside the checks. See the [previous review](2026-12-28-reset-radar.md) for the intermittent first-message issue in Claude Style 0.21.5.
