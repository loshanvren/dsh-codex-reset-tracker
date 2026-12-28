# Reset Radar 0.7.0 acceptance

The baseline is `72165f6` (0.6.4). The package, plugin ID, configuration entry, release asset and Codex tool retain their existing names. The UI name is Reset Radar / 重置雷达.

## Product behavior

- Open either visible service directly. A single button exchanges the two service marks and reveals the new content from the top right. The title area, button, popover and footer stay in place. A second click during the transition reverses it. Reduced motion skips the effect. The other pane is inert and excluded from the accessibility tree.
- Today's scored forecasts come first by displayed confidence. A 72% tie puts Antigravity first. A 0% forecast due today still leads a completed event. An undated forecast announced today counts as news. Other pending schedules follow. With two quiet feeds only Antigravity appears. A refresh does not take the current view away.
- A check marks a confirmed event today. A forecast is independent of that event. In the December 27 Codex replay the 06:50 completion and the later 99% forecast both appeared. In the December 28 replay, the 07:42 forecast was replaced by a Plus completion. The 08:04 post time stayed a post time.
- Show today's answer, scope, the latest associated post, then history. Label the local zone and expose UTC and supplied Pacific time on hover. Keep date-only records at day precision. Keep model, plan and window scope attached to the specific event.

## Code review

Different pending and completed signals can share the same scope. Tests cover explicit links, unrelated signals, missing IDs and legacy fallback. Future completions no longer appear early in history. An accessible reset-card label identifies a card even with another prediction. Notification permission renewal preserves the other service’s choice. Separate stores and retry windows prevent failure of one site from hiding the other’s data.

## Verification

Run `npm ci --ignore-scripts`, `npm test`, `npm run check` and `npm pack --dry-run`. The 113 automated tests use controlled responses and a fixed time zone. The app checks used packed builds in disposable DSH web profiles on a Mac.

| Surface | Evidence |
| --- | --- |
| DSH 0.2.1-rc.1, 0.2.2-rc.1, 0.3.0-rc.1 and 0.4.0-rc.1 | Checked layout, direct opening, new chats and active conversations. |
| Chrome and WebKit | Checked pointer and keyboard input, focus, Escape, interruption, reduced motion, refresh during reading, independent language choices, long posts and short windows. |
| Visual candidate | 1,248 width and scenario checks at 320–1,620 CSS pixels, 576 panel checks and 60 rapid clicks. No missed rapid click. Axe reported no violations on 20 screens. The lowest measured ratio across 197 text samples was 5.44:1. |
| Failure cases | A 429 blocks the affected source only. Stale scores leave the status bar. A new completion fires the notification API once. Muting the service prevents its next alert. |
| Public endpoints | Both status and paginated history actions returned live data for each service. Repeating a successful call reused its cached result. |

The visual checks preceded the final data and accessible-name corrections. Browser notification tests used a stub. They verify the call and content. Delivery of a macOS banner depends on browser and system permissions.

## Known theme issue

With Claude Style 0.21.5, sending the first message intermittently hit a React `removeChild` error in `conversation.input.placeholder`, which can take down composer controls. We reproduced the same missing placeholder child in a separate profile without Reset Radar. Three isolated reruns with the plugin passed after one failure. The built-in theme and Claude Style 0.24.0 did not show this problem in these checks.
