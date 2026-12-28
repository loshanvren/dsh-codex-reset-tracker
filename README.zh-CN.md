[English](README.md) · 简体中文

# 重置雷达 · Reset Radar

在 DeepSeek Harness 输入框下方，同时看 **Codex** 和 **Antigravity** 的公开重置信号。点哪个平台，就打开哪个平台的详情。两个入口位置固定，写消息时也能看见。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/dock-dark.png">
  <img src="assets/dock-light.png" alt="输入框下的状态栏同时显示 Codex 预测和 Antigravity 排期，旁边保留 DSH 用量与上下文信息" width="880">
</picture>

## 安装或升级

适用于 DeepSeek Harness 0.2.1-rc.1 及以上版本。在 [DSHMarket](https://awesome-dsh-plugin.com/p/loshanvren/dsh-codex-reset-tracker/) 搜索 `dsh-codex-reset-tracker`，点击安装或更新。也可以在终端安装发布包，按需把 `web` 换成自己的 DSH 配置档案名。

```sh
dsh plugin --profile web add -w "https://github.com/loshanvren/dsh-codex-reset-tracker/releases/latest/download/dsh-codex-reset-tracker.tgz"
```

重启对应的 DSH 实例。v0.4.0 及以后的版本可原位升级，继续使用原包名、`codex-reset` 配置项和 `codex_reset` 工具。两个平台共用一个插件。

<details>
<summary>旧版迁移和源码安装</summary>

v0.3.x 的旧包名是 `dsh-codex-reset`。先在同一配置档案执行 `dsh plugin --profile web remove dsh-codex-reset`，再运行上面的安装命令。如曾手工应用补丁，请保留一条 ID 为 `codex-reset` 的记录和原有 `config`，将包名改为 `dsh-codex-reset-tracker`。

从源码安装可直接运行以下命令。

```sh
git clone https://github.com/loshanvren/dsh-codex-reset-tracker.git
cd dsh-codex-reset-tracker
dsh plugin --profile web add .
```

</details>

## 看懂状态栏

| 你看到的状态 | 含义 |
| --- | --- |
| `≥99%` | 原站提供了重置排期和置信度。状态栏显示四舍五入后达到 80% 的预测，较低的数值可在详情查看。 |
| 已排期 | 已有计划，暂未达到概率展示条件。 |
| 已重置 | 本地今天已有完成记录。点开确认涉及的模型、套餐或额度周期。 |
| 暂无排期 | 数据源当前没有有效的未来排期。 |
| 加载失败 | 仅该平台获取失败。上次成功的数据会在详情中标明，遇到限流会显示可重试时间。 |

窄栏会依次收起辅助文字、将名称缩为 `Cdx` 和 `Agy`。勾号表示已重置，时钟表示有排期，短横线表示暂无排期。悬停可查看完整说明。预测到期不会自动变成已完成。

| Codex · 浅色 | Antigravity · 深色 |
| --- | --- |
| [![Codex 排期、公告和最近重置](assets/screenshot-light.jpg)](assets/screenshot-light.jpg) | [![Antigravity 公告和 Gemini 适用范围](assets/screenshot-dark.jpg)](assets/screenshot-dark.jpg) |

截图使用 2026 年 12 月 28 日的公开数据快照，时间按上海时区显示。实际使用时跟随本地时区。

- **切换**　点击状态栏另一侧或浮层顶部的平台名。键盘支持左右方向键、Home 和 End。按 Esc 收起，焦点回到当前平台。下次用 Tab 进入时会定位到上次选择的平台。
- **公告**　点作者查看原帖。有译文时可切换中英文，长文可展开。两个平台分别记住本页中的语言选择。历史时间优先用完成或生效时间，仅有完成公告时标注「公告」。
- **通知**　点各自的铃铛单独开关。首次读取保持静默，只提醒新出现的当日完成记录。升级时已获授权的 Codex 通知会保留，Antigravity 需要单独开启。浏览器授权和系统通知设置会影响送达。
- **刷新**　页面可见时每 10 分钟检查一次。切回前台、打开详情或重新联网时会检查数据是否超过 60 秒。手动刷新只查询当前平台。后台轮询限于启用通知且已获授权的平台，关闭 DSH 后停止。

## 只读工具

`codex_reset` 查询 Codex，`antigravity_reset` 查询 Antigravity。两者用法相同。

```json
{ "action": "status", "lang": "zh-CN", "timeZone": "Asia/Shanghai" }
```

```json
{ "action": "records", "kind": "reset_completed", "page": 1, "pageSize": 5, "lang": "zh-CN" }
```

`status` 为默认操作，返回最新全体重置、重置卡和下次排期，可指定 IANA 时区。`records` 每页 1 至 10 条，`kind` 可选 `all`、`reset_scheduled` 或 `reset_completed`。查看已兑现的历史排期请指定 `reset_scheduled`。可选的 `lang` 支持 `en`、`zh-CN`、`zh-HK`、`ja` 和 `ko`。

`kind` 区分排期和完成，`resetType` 区分全体重置（`global`）、重置卡（`banked`）和联合事件（`global_and_banked`）。实际影响范围看 `scope`，例如某次重置可能只覆盖 Gemini。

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

插件不读取个人剩余额度，也不上传会话内容或账号凭据。选择的平台、通知偏好和近期事件标识保存在本地。公开公告可能晚于实际重置，请以自己的账号为准。

代码使用 [MIT 许可证](LICENSE)。数据、译文、原帖及作者头像的权利归各自权利人所有。
