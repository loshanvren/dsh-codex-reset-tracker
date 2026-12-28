# Reset Radar v0.7.0 acceptance

The comparison starts at `72165f6` (v0.6.4). The package, loader, plugin row, Codex tool and release asset names stay stable. The display name changes in English and Chinese.

## Findings closed before release

- A completed reset suppressed a newly announced schedule of the same type. The December 27 Codex timeline has a completion at 06:50 in Shanghai followed by a new announcement at 09:21. Replaying the sequence now shows both today's completion and the 99% forecast for the following morning. Coverage also considers model, plan and quota window.
- The accessible summary could say “No” for an unscored upcoming schedule. It now reports the daily answer separately from the next schedule. Narrow controls take their names from the visible text and provide a full description.
- Renewing browser permission could overwrite another service's choice. A signal temporarily missing its stable ID could also trigger a repeat. Regression tests cover renewal, missing IDs and distinct signals that reuse a post.
- A remounted composer lost its announcement language. Both feeds now keep a page-local selection.
- A theme transition briefly cloned the visible status bar, and WebKit could report a resize loop. The transition copy now hides the tracker. Positioning observes the anchor and composer seat without observing the panel it sizes.

## Checks

Run `npm ci --ignore-scripts`, `npm test`, `npm run check` and `npm pack --dry-run`. The test suite uses fixed times and controlled API responses. It never needs an account.

For host checks, install the archive into a disposable DSH web profile. The following cases were exercised on macOS.

| Surface | Result |
| --- | --- |
| DSH 0.2.1-rc.1, 0.2.2-rc.1, 0.3.0-rc.1 and 0.4.0-rc.1 | Both buttons opened the corresponding panels in new and active conversations. |
| Built-in theme and Claude Style 0.21.5 and 0.24.0 | One visible pair through the first message transition. Both services remained selectable in narrow layouts. |
| Chrome and WebKit on DSH 0.4.0-rc.1 | Verified direct switching, keyboard focus, Escape, persisted selection, per-service language, long posts, source links, short-window scrolling and retry recovery. |
| Controlled responses and a browser notification stub | An isolated 429 disabled only that refresh button. A stale prediction disappeared from the bar. A new completion fired once. Muting the service prevented the next alert. |
| Public endpoints | The status and paginated history operations returned data for both services. Cache hits reused successful responses. |

The screenshots replay the same public snapshot for consistent timing. Notification tests check the browser API call and its content. System-level banner delivery depends on browser and OS settings.
