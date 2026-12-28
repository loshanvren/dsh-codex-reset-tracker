English · [简体中文](README.zh-CN.md)

# Reset Radar

Track public **Codex** and **Antigravity** reset signals side by side in DeepSeek Harness. Both controls stay below the composer while you type. Click either service for its schedule, announcements and recent resets.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/dock-dark.png">
  <img src="assets/dock-light.png" alt="Codex and Antigravity beside the usage and context meters in the DSH composer" width="880">
</picture>

## Install or upgrade

Requires DeepSeek Harness 0.2.1-rc.1 or later. Search for `dsh-codex-reset-tracker` in [DSHMarket](https://awesome-dsh-plugin.com/p/loshanvren/dsh-codex-reset-tracker/) and choose Install or Update. You can also install the release directly. Substitute your DSH profile name for `web` if necessary.

```sh
dsh plugin --profile web add -w "https://github.com/loshanvren/dsh-codex-reset-tracker/releases/latest/download/dsh-codex-reset-tracker.tgz"
```

Restart the corresponding DSH instance. Versions from v0.4.0 onward upgrade in place. The package name, `codex-reset` configuration entry and `codex_reset` tool stay the same. Both services come in one package.

<details>
<summary>Legacy installs and installing from source</summary>

For v0.3.x, first run `dsh plugin --profile web remove dsh-codex-reset` in the same profile. Then run the install command above. If you applied a patch manually, keep a single entry with ID `codex-reset` and its existing `config`. Change its package name to `dsh-codex-reset-tracker`.

For a source install, run the following commands.

```sh
git clone https://github.com/loshanvren/dsh-codex-reset-tracker.git
cd dsh-codex-reset-tracker
dsh plugin --profile web add .
```

</details>

## Reading the status bar

| Signal | Meaning |
| --- | --- |
| `≥99%` | The source reports a scheduled reset with a confidence value. The bar shows percentages that round to at least 80%. Lower values appear in the details. |
| Planned | The source has a schedule without a qualifying percentage. |
| Reset | A completion was reported today in your local time zone. Open the panel to check which models, plans or quota windows it covers. |
| No ETA | There is no current schedule. |
| Error | That service failed to refresh. The panel marks any cached records and shows a countdown if the service is rate limiting requests. |

In narrow spaces, secondary text gives way to icons, then names shorten to `Cdx` and `Agy`. A check means reset, a clock means planned, and a dash means no schedule. Hover for the full description. Passing a deadline alone never confirms a reset.

| Codex in light mode | Antigravity in dark mode |
| --- | --- |
| [![Codex schedule, announcement and recent resets](assets/screenshot-light.jpg)](assets/screenshot-light.jpg) | [![Antigravity announcement with Gemini scope](assets/screenshot-dark.jpg)](assets/screenshot-dark.jpg) |

The screenshots use a public snapshot from December 28, 2026 in the Asia/Shanghai time zone. Your local time zone is used at runtime.

- **Switch services** by clicking the other side of the bar or the tabs in the panel. Left, Right, Home and End work on both controls. Escape closes the panel and returns focus. Tab enters the bar at your last selection.
- **Read announcements** in the original language or the available translation. Expand longer posts and follow the author link to the original. Each service keeps its own language choice for the page session. History prefers completion or effective times. “Posted” identifies an announcement-only timestamp.
- **Enable alerts** with the bell for each service. The first snapshot stays quiet. Subsequent updates can notify you of new completions today. An existing Codex permission is preserved on upgrade. Antigravity starts muted. Delivery depends on browser permission and system settings.
- **Refresh** the selected service with the circular arrow. The visible page checks every ten minutes and rechecks data older than 60 seconds on focus, reconnect or opening the panel. Background polling requires an enabled bell and notification permission. Closing DSH stops polling.

## Read-only tools

Use `codex_reset` for Codex or `antigravity_reset` for Antigravity. Both accept the same options.

```json
{ "action": "status", "lang": "en", "timeZone": "America/Los_Angeles" }
```

```json
{ "action": "records", "kind": "reset_completed", "page": 1, "pageSize": 5, "lang": "en" }
```

The default `status` action returns the latest Global and Banked resets and the next schedule, with an optional IANA time zone. The `records` action returns 1–10 results per page. Filter `kind` by `all`, `reset_scheduled` or `reset_completed`. Use `reset_scheduled` for historical schedules that have already been fulfilled. Optional `lang` values are `en`, `zh-CN`, `zh-HK`, `ja` and `ko`.

Use `kind` for scheduled versus completed and `resetType` for Global (`global`), Banked (`banked`) or a joint event (`global_and_banked`). Check `scope` for the plans, windows and models affected. For example, a global event can apply to Gemini alone.

### Tool settings

Override these keys in the `config` of the `codex-reset` entry. They apply to agent tools only. The status bar contacts the two public sites directly.

| Key | Default | Purpose |
| --- | --- | --- |
| `apiBaseUrl` | `https://didcodexreset.com/openapi/v1` | Codex API |
| `antigravityApiBaseUrl` | `https://agyreset.com/openapi/v1` | Antigravity API |
| `cacheTtlSeconds` | `60` | Cache successful responses for 5–3600 seconds |
| `timeoutMs` | `20000` | Tool timeout in milliseconds, 1000–120000 |

## Sources and privacy

Thanks to [Did Codex Reset](https://didcodexreset.com/zh/api.html) and [Agy Reset](https://agyreset.com/zh/api) for public reset signals, linked posts and translations. Each API documents a shared limit of 60 requests per IP per hour. No API key is needed. The client requests status, looks up associated schedules when needed and may load author avatars from the respective site. Switching translations requires no API call.

The plugin does not read personal quota or send chat content or account credentials. It stores the selected service, notification preferences and recent event identifiers locally. Public announcements can lag behind your account.

[MIT](LICENSE) covers this code. Data, translations, original posts and profile images remain the property of their respective rights holders.
