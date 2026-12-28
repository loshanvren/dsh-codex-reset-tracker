# Changelog

## [0.7.0] - 2026-12-28

### Added

- Reset Radar tracks Codex and Antigravity in one composer status bar. Open either service directly, switch with the keyboard, and return to the last selected service with Tab.
- Show the applicable model, plan or quota window, deadline, linked author and available translation. Long announcements expand in place. A posted timestamp is identified when no completion time is available.
- Choose completion notifications independently. Keep Codex preferences and notification history during an upgrade.
- Query public Antigravity status and history with `antigravity_reset`. Both read-only tools support a time zone for schedules and isolate caches and retry delays.

### Changed

- Keep both controls accessible in new and active conversations, narrow windows and Claude Style. A failed refresh labels cached data and clears the affected bar prediction.
- Preserve the existing package name, loader ID, configuration entry, release URL and `codex_reset` tool.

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

[0.7.0]: https://github.com/loshanvren/dsh-codex-reset-tracker/releases/tag/v0.7.0
[0.6.4]: https://github.com/loshanvren/dsh-codex-reset-tracker/releases/tag/v0.6.4
[0.6.3]: https://github.com/loshanvren/dsh-codex-reset-tracker/releases/tag/v0.6.3
[0.6.2]: https://github.com/loshanvren/dsh-codex-reset-tracker/releases/tag/v0.6.2
[0.6.1]: https://github.com/loshanvren/dsh-codex-reset-tracker/releases/tag/v0.6.1

See [previous releases](https://github.com/loshanvren/dsh-codex-reset-tracker/releases) for earlier changes.
