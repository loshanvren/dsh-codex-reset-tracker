English · [简体中文](README.zh-CN.md)

# Reset Radar

Track **Codex** and **Antigravity** resets with a single DeepSeek Harness status icon. Hover for both summaries. Click to see today’s status, the latest post and recent resets for the current service.

**Reset Radar tracks public announcements.** Check your account to see whether your quota has reset and how much you have left.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/dock-dark.png">
  <img src="assets/dock-light.png" alt="Reset Radar beside the usage and context meters in DeepSeek Harness" width="880">
</picture>

## Install or upgrade

Requires DeepSeek Harness 0.2.1-rc.1 or later. Look for `dsh-codex-reset-tracker` in [DSHMarket](https://awesome-dsh-plugin.com/p/loshanvren/dsh-codex-reset-tracker/). For an existing install, select Update next to the original package name under Installed. DSH displays the plugin as **Reset Radar**. You can also install the release directly. Substitute your DSH profile name for `web` if necessary.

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

For Claude Style, we recommend the tested 0.24.0 release. Version 0.21.5 can intermittently lose composer controls when sending the first message.

## Using Reset Radar

**The status bar shows only the current service.** Switch from a 99% Codex forecast to an Antigravity feed with no schedule and you see just the Antigravity mark. Switch back to see 99% again. Even when both services confirm a reset, the bar shows a single mark with its own check.

The following rules determine which service you see first.

1. Forecasts due today with a known confidence come first, highest displayed percentage first.
2. Next are today’s announcements, confirmed resets, reset cards and schedules due today without a score.
3. Other pending schedules come next. Ties and quiet days follow alphabetical order, Antigravity before Codex.

Closing and reopening the panel keeps your choice. A new bulletin, a forecast change or expiry, local midnight or reloading the page restores the priority order. Updates wait until you close the panel before changing the service you are reading.

| Indicator | Meaning |
| --- | --- |
| Check at the lower right | The source confirmed a reset today in your local time zone. |
| `67%` | The source’s confidence in the next reset, rounded to the nearest whole percent. All confidence levels appear, including for future dates. Even `100%` is still a forecast. |
| Blue dot | The source lists a schedule without a confidence value. |

A check and a percentage can appear together when another reset is scheduled after today’s completion. Expired forecasts and failed refreshes drop the percentage. Open the panel for times.

| Codex in light mode | Antigravity in dark mode |
| --- | --- |
| [![Codex reset schedule and recent events](assets/screenshot-light.jpg)](assets/screenshot-light.jpg) | [![Antigravity reset details for Gemini](assets/screenshot-dark.jpg)](assets/screenshot-dark.jpg) |

The screenshots use public data from December 28, 2026 in the Asia/Shanghai time zone. The plugin uses your local time.

[Watch the switch in DSH](https://github.com/loshanvren/dsh-codex-reset-tracker/blob/master/assets/switch.gif)

- **Switch services.** Hover over the mark at the top right to reveal the other service’s name. Click the mark or the name for a circular reveal. Click again mid-transition to reverse it. The switch also supports Left, Right, Home and End. Reduced motion skips the animation.
- **Read today’s status.** “No reset today” means the source has no confirmed completion for your local day. Check the affected scope, such as Plus or Gemini. A reset card and an unknown result each have their own status.
- **Read a post.** The latest related post appears below the status. Expand long text, follow the author link to the original or use the translation icon when a translation exists. The page remembers reading language separately for each service.
- **Check times and history.** The footer labels the local time zone. Hover over a timestamp for UTC and, when supplied, the original Pacific time. Date-only schedules show just the date. “By” marks a deadline. History lists the newest event first and links to available records. “Posted” identifies an announcement when the completion time is unknown.
- **Close the panel.** Press Esc, click outside or click the highlighted status icon again.
- **Set alerts.** The bell controls the selected service. The first snapshot stays quiet. Later checks can notify you of newly reported completions for today. Existing Codex notification permissions carry over. Antigravity starts muted. Delivery depends on browser and system settings.
- **Check the source.** Click the update time in the footer to visit the source. The refresh button checks only the selected service. If a request fails, the panel flags cached data. A countdown shows when you can retry after a rate limit.

While the page is visible, both services refresh every ten minutes. When you open the panel, return to the page or reconnect, the plugin checks for data older than 60 seconds. Background polling requires both an enabled alert and notification permission. Closing DSH stops polling.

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

The plugin does not read your quota or send chat content or account credentials. It stores notification preferences and recent event IDs locally. Your service selection stays in memory on this page and clears on reload.

[MIT](LICENSE) covers this code. Data, translations, original posts and profile images remain the property of their respective rights holders.
