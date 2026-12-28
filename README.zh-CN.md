[English](README.md) · 简体中文

# 重置雷达 · Reset Radar

在 DeepSeek Harness 输入框下方用一个图标追踪 **Codex** 和 **Antigravity**。悬停查看两家的摘要，点开看当前平台今天的重置状态、作者原帖和近期记录。

**插件只追踪公开的重置信号。** 你的账号是否已重置、还剩多少额度，请以账号页面为准。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/dock-dark.png">
  <img src="assets/dock-light.png" alt="输入框下方的重置图标与 DSH 用量、上下文信息排在同一行" width="880">
</picture>

## 安装或升级

适用于 DeepSeek Harness 0.2.1-rc.1 及以上版本。在 [DSHMarket](https://awesome-dsh-plugin.com/p/loshanvren/dsh-codex-reset-tracker/) 搜索 `dsh-codex-reset-tracker`。已安装的用户直接在「已安装」里找到原包名，点击更新。安装后插件名为「重置雷达」（Reset Radar）。也可以在终端安装发布包，将 `web` 换成你使用的 DSH 配置名称。

```sh
dsh plugin --profile web add -w "https://github.com/loshanvren/dsh-codex-reset-tracker/releases/latest/download/dsh-codex-reset-tracker.tgz"
```

重启对应的 DSH 实例。v0.4.0 及以后的版本可原位升级，继续使用原包名、`codex-reset` 配置项和 `codex_reset` 工具。两个平台共用一个插件。

<details>
<summary>旧版迁移和源码安装</summary>

v0.3.x 的旧包名是 `dsh-codex-reset`。先在同一配置下执行 `dsh plugin --profile web remove dsh-codex-reset`，再运行上面的安装命令。如曾手工应用补丁，请保留一条 ID 为 `codex-reset` 的记录和原有 `config`，将包名改为 `dsh-codex-reset-tracker`。

从源码安装可直接运行以下命令。

```sh
git clone https://github.com/loshanvren/dsh-codex-reset-tracker.git
cd dsh-codex-reset-tracker
dsh plugin --profile web add .
```

</details>

如使用 Claude Style，建议升级至已验证的 0.24.0。0.21.5 在发送第一条消息时偶尔会让输入框组件消失。

## 看懂图标和详情

**状态栏始终只显示当前平台。** 例如，Codex 标着 99%，切到暂无排期的 Antigravity 后，状态栏只留 Antigravity 图标。切回 Codex 才会再次显示 99%。即使两家今天都已重置，状态栏也只亮出当前平台的一枚勾。

默认先看哪家，取决于两边的公开消息。

1. 优先显示今天有明确重置概率的平台。两家都有时，先显示百分比较高的那家。
2. 其次是今天的消息，包括已重置、已发放重置卡、今天有排期但没有概率，以及今天发布的其他预告。
3. 再看更晚的排期。条件相同或都没有消息时，按字母顺序先显示 Antigravity。

手动切换后，收起面板再打开会停在刚才的平台。新消息、排期变化、预测到期、跨天或页面重载时重新排序。如果你还在看推文，等收起面板后才应用新的默认顺序。

| 标记 | 含义 |
| --- | --- |
| 图标右下角的小勾 | 按你的时区计算，今天已有确认的重置记录。 |
| `67%` | 数据源对下次重置的预测置信度，四舍五入到整数。没有最低显示门槛，明天或更晚的排期也会显示。即使是 `100%`，仍需等待重置确认。 |
| 蓝点 | 已有排期，数据源尚未提供置信度。 |

同一平台今天重置后又有新排期，小勾和预测百分比可以同时出现。排期过期或刷新失败时，旧百分比会消失。具体时间请点开面板查看。

| Codex · 浅色 | Antigravity · 深色 |
| --- | --- |
| [![Codex 排期和最近重置记录](assets/screenshot-light.jpg)](assets/screenshot-light.jpg) | [![Antigravity 的 Gemini 重置详情](assets/screenshot-dark.jpg)](assets/screenshot-dark.jpg) |

截图使用 2026 年 12 月 28 日的公开数据快照，按上海时区显示。实际使用时跟随本地时区。

[查看切换实录](https://github.com/loshanvren/dsh-codex-reset-tracker/blob/master/assets/switch.gif)

- **切换平台**　将鼠标放在面板右上角的图标上，另一家平台的名称会向左展开。点图标或名称切换，正文从按钮处圆形展开。中途再点可反向切回。也可用左右方向键、Home 和 End。系统开启「减少动态效果」时直接切换。
- **查看今天的状态**　「今天尚未重置」表示公开接口还没有本地当天的完成记录。已重置时看适用范围，例如 Plus 或 Gemini。只发放重置卡会单独说明。时间信息不明时显示「无法确认」。
- **阅读推文**　最新相关推文直接显示在状态下方。长文点「全文」，点作者打开原帖。有译文时可用旁边的翻译图标切换，两个平台各自保留本页的阅读语言。
- **核对时间与记录**　底部标明本地时区，如北京时间。悬停时间可对照 UTC 和接口给出的太平洋时间。「最迟」表示截止时间。只精确到某天的排期只显示日期。历史记录按时间倒序，可打开对应来源。只有发帖时间时标为「公告」，不推算重置时刻。
- **收起面板**　按 Esc、点面板外部或再次点亮起的状态栏图标。
- **开启通知**　铃铛只控制当前平台。首次读取保持静默，后续只提醒新出现的当日完成记录。升级后保留已授权的 Codex 通知，Antigravity 默认关闭。通知能否送达还取决于浏览器权限和系统设置。
- **核对来源**　点击面板底部的更新时间可打开数据源。刷新按钮只查询当前平台。刷新失败时，面板会标明哪些是上次获取的数据。遇到限流时，可根据倒计时稍后重试。

页面可见时，两个平台每 10 分钟刷新一次。打开详情、切回前台或重新联网时，会检查数据是否已超过 60 秒。后台只轮询已开启提醒且获得通知权限的平台。关闭 DSH 后停止轮询。

## 只读工具

`codex_reset` 查询 Codex，`antigravity_reset` 查询 Antigravity。两者用法相同。

```json
{ "action": "status", "lang": "zh-CN", "timeZone": "Asia/Shanghai" }
```

```json
{ "action": "records", "kind": "reset_completed", "page": 1, "pageSize": 5, "lang": "zh-CN" }
```

`status` 为默认操作，返回最新全局重置、重置卡和下次排期，可指定 IANA 时区。`records` 每页 1 至 10 条，`kind` 可选 `all`、`reset_scheduled` 或 `reset_completed`。查看已兑现的历史排期请指定 `reset_scheduled`。可选的 `lang` 支持 `en`、`zh-CN`、`zh-HK`、`ja` 和 `ko`。

`kind` 区分排期和完成，`resetType` 区分全局重置（`global`）、重置卡（`banked`）和联合事件（`global_and_banked`）。实际影响范围看 `scope`，例如某次重置可能只覆盖 Gemini。

### 工具配置

在 `codex-reset` 条目的 `config` 中修改。以下配置只作用于智能体工具，状态栏直接访问两个公开站点。

| 配置 | 默认值 | 用途 |
| --- | --- | --- |
| `apiBaseUrl` | `https://didcodexreset.com/openapi/v1` | Codex 接口 |
| `antigravityApiBaseUrl` | `https://agyreset.com/openapi/v1` | Antigravity 接口 |
| `cacheTtlSeconds` | `60` | 成功响应缓存时长，5 至 3600 秒 |
| `timeoutMs` | `20000` | 调用超时，1000 至 120000 毫秒 |

## 数据来源与隐私

感谢 [Did Codex Reset](https://didcodexreset.com/zh/api.html) 和 [Agy Reset](https://agyreset.com/zh/api) 提供公开信号、原帖关联和译文。两个接口均无需密钥，文档标明每个 IP 每站每小时 60 次请求。状态栏会请求状态，必要时补查关联排期并从对应站点加载作者头像。切换译文无需请求接口。

插件不读取个人额度，也不上传会话内容或账号凭据。通知偏好和近期事件标识保存在本地。当前平台只在本页记忆，重载后按最新动态选择。

代码使用 [MIT 许可证](LICENSE)。数据、译文、原帖及作者头像的权利归各自权利人所有。
