# Changelog

## [0.7.1] - 2026-12-28

### Changed

- Show one status icon at all times. Switching services updates the mark, probability, confirmation, tooltip and accessible name together. Hover over the icon for both summaries.
- Replace the switch arrows with a single service mark. Hover or focus it to reveal the destination name. The icon and name share a stationary click target.
- Keep the selected service when the panel closes or DSH moves from an empty chat to a conversation. Fresh reports, changed or expired forecasts, local midnight and page reloads restore the default order.

### Fixed

- Keep the panel still when the percentage appears or disappears in a centered status bar.
- Retain keyboard focus after a cancelled mouse press in WebKit.
- Use an opaque panel on browsers that cannot reliably blur the content behind it.

## [0.7.0] - 2026-12-28

### Added

- Track Codex and Antigravity in one status bar entry. Switch from the other service’s icon with a reversible circular reveal, keyboard support and a reduced-motion mode.
- Read the latest linked post below today’s answer. Expand longer posts, switch translation with one control and open the original from the author line.
- Choose completion alerts independently. Upgrades retain Codex preferences and notification history. Antigravity starts muted.
- Query public Antigravity status and history with `antigravity_reset`. Both read-only tools support a time zone for schedules and keep separate caches and retry delays.

### Changed

- Show today’s scored forecasts first, followed by today’s news and then other pending schedules. Break ties by service name. A refresh keeps the current post open.
- Mark today’s confirmations with a check and show the next forecast’s rounded confidence, or a blue dot if unknown. Distinct pending and completed signals can coexist. Expiry or a failed refresh clears stale percentages from the bar.
- Show local time with UTC and source-time details. Preserve date-only schedules and distinguish deadlines and posts from known completion times. Identify the affected plan or model when available.
- Keep the existing package name, loader ID, configuration entry, release URL and `codex_reset` tool.

## [0.6.4] - 2026-11-18

### Fixed

- Show the reset popover immediately above the Codex entry in a docked conversation. Keep it inside the window as the composer moves and let the content scroll when vertical space is limited.
- Place the Codex entry beside the active statistics in Claude Style, including its context meter and compact footer. Use the host's menu styling for the popover and a single surface behind its content and actions.

## [0.6.3] - 2026-11-13

### Changed

- Align the Yes or No answer to the right. Group today’s confirmed type and its completion time under the question when the time identifies a single event.
- Stack the absolute and relative history times in very narrow windows so they fit beside the reset type.

## [0.6.2] - 2026-11-13

### Fixed

- Show the confirmed reset type beside **Yes** in the popover. The label describes today’s completed resets; the forecast below continues to describe the next schedule.

## [0.6.1] - 2026-11-13

### Fixed

- Show the linked Tibo announcement when the latest reset confirmation has no post of its own. A Banked reset can now update both the recent history and the post above it, with the completion time and publication time shown separately.

[0.7.1]: https://github.com/loshanvren/dsh-codex-reset-tracker/releases/tag/v0.7.1
[0.7.0]: https://github.com/loshanvren/dsh-codex-reset-tracker/releases/tag/v0.7.0
[0.6.4]: https://github.com/loshanvren/dsh-codex-reset-tracker/releases/tag/v0.6.4
[0.6.3]: https://github.com/loshanvren/dsh-codex-reset-tracker/releases/tag/v0.6.3
[0.6.2]: https://github.com/loshanvren/dsh-codex-reset-tracker/releases/tag/v0.6.2
[0.6.1]: https://github.com/loshanvren/dsh-codex-reset-tracker/releases/tag/v0.6.1

See [previous releases](https://github.com/loshanvren/dsh-codex-reset-tracker/releases) for earlier changes.
