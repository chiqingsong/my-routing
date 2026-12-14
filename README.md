# My Routing

为 FlClash 补充个人分流规则与地区选择，保留机场原有规则。

## 使用

在订阅扩展中通过 URL 导入[脚本](https://raw.githubusercontent.com/chiqingsong/my-routing/main/flclash/My-Routing.js)，选择脚本模式，绑定并应用。

- `X / Grok / Cursor`、`YouTube`、`Siri` 可以选择节点或地区组；对应规则优先于机场规则。
- Google 组紧跟 YouTube，默认选美国节点。Google 通用规则使用内核的 Google GeoSite 分类；原订阅里的海外 AI、谷歌 FCM 和明确直连的域名仍按原订阅匹配。
- 提供香港、台湾、日本、韩国、新加坡、美国、马来西亚、德国、荷兰、英国十个地区组，按节点名称识别地区。未匹配的节点归入「🌐 其他地区节点」。每组可手选节点，或选择组内自动测速；没有匹配节点的地区使用 `REJECT`。
- 业务组先展示地区组，再按同样的地区顺序展示已有节点：美国、日本、新加坡、台湾、香港、韩国、马来西亚、德国、荷兰、英国、其他地区。X / Grok / Cursor、Siri、PAOLUZ 默认选美国节点组。已有的手动选择优先。
- 美国自动组优先在未标倍率和不超过 1 倍的节点中测速，整组不可用时才使用高于 1 倍的节点。只有一档时直接测速。不同机场的节点一起参与，D1–D4 同级。
- 支持 `US01`、`USA-2` 等地区标记和合并器的「 · 来源」后缀。倍率可写成 `[2.5]`、`0.5x`、`×2`、`0.8倍`、`倍率:3` 等。按 PAOLUZ 的惯例，末尾的 `[3]` 视为 3 倍，`[03]` 视为编号。未标注时无法从名称确定实际计费。
- 订阅提供含 `DIRECT` 的「绕过代理」组时，脚本会把它加入自建的手选组。若引用会成环，该组选用 DIRECT 作为手动直连选项。
- 「💸 低倍率节点」按标注倍率从低到高排列，收录低于 1 倍的节点，保留原地区归属。自动选择按延迟测速，未标注倍率的节点不参与。
- 自动组使用 300 秒间隔和懒测速。美国组内测速的切换容差为 80 毫秒，其他自建测速组为 50 毫秒。国外媒体、Netflix、DisneyPlus 组仅隐藏，规则仍保留。
- 已接入的规则集每 24 小时更新；修改脚本后需在 FlClash 同步并重新应用。

## DNS

脚本保留订阅的 DNS 监听地址与 Fake-IP 兼容列表。国内域名、代理节点域名及直连出站需要解析的域名使用国内加密 DNS。默认解析通过订阅中仅包含实际代理节点的自动选择组访问 Google / Cloudflare DoH；没有合适组时创建 DNS 自动选择组。自动组仍需有可用节点，不能保证立即故障切换。FlClash 的 DNS 覆写项应保持为空，避免覆盖脚本设置。

## 规则与来源

| 文件 | 上游 | 更新方式 |
| --- | --- | --- |
| [X&Grok&Cursor.list](rules/X&Grok&Cursor.list) | [blackmatrix7 Twitter](https://github.com/blackmatrix7/ios_rule_script/blob/master/rule/Loon/Twitter/Twitter.list)、v2fly [Cursor](https://github.com/v2fly/domain-list-community/blob/master/data/cursor) / [xAI](https://github.com/v2fly/domain-list-community/blob/master/data/xai) | 每周检查，有变化时开 PR |
| YouTube | [blackmatrix7 Clash 兼容清单](https://github.com/blackmatrix7/ios_rule_script/blob/master/rule/Clash/YouTube/YouTube.list) | 直接引用上游，保留域名和 IP 规则；新建组默认跟随 PAOLUZ（如有） |
| [GitHub.list](rules/GitHub.list) | [MetaCubeX GitHub](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/classical/github.list) | 每周检查，有变化时开 PR。策略组排在 Google 后，默认选美国节点 |
| [Siri.list](rules/Siri.list) | [ddgksf2013](https://github.com/ddgksf2013/Filter/blob/master/AppleIntelligence.list)、[RocM301](https://github.com/RocM301/Apple-Rule/blob/main/Apple-AI.list) | 每周检查，有变化时开 PR |
| [TelegramSG.list](rules/TelegramSG.list)、[TelegramUS.list](rules/TelegramUS.list)、[TelegramEU.list](rules/TelegramEU.list) | [RzMY 区域映射与生成器](https://github.com/RzMY/Telegram-CIDR-Regions)、[RIPEstat 数据接口](https://stat.ripe.net/docs/data-api/api-endpoints/announced-prefixes) | 每日自动生成 |
| US Brokers | [盈透](rules/IBKR.list)、[嘉信](https://github.com/forecho/broker-rules/blob/main/Source/broker/schwab.conf) | 盈透按[官方文档](https://www.interactivebrokers.com/support/faq/content/host-ports-documentation-1179651256)手动维护，嘉信直接引用上游。共用一个策略组，默认选美国节点组 |
| [Non-US-Brokers.list](rules/Non-US-Brokers.list) | 长桥与 LongPort 域名 | 手动维护，新建组默认直连 |
| Steam、Epic | ACL4SSR [Steam](https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/06ff293e02565adceef9aa92321efa2603f68f32/Clash/Ruleset/Steam.list)、[Epic](https://raw.githubusercontent.com/ACL4SSR/ACL4SSR/06ff293e02565adceef9aa92321efa2603f68f32/Clash/Ruleset/Epic.list) | 固定版本。Steam 默认跟随 PAOLUZ，缺少时选美国节点组。Epic 默认选绕过代理，缺少时选 DIRECT |

Siri 清单也包含 Apple Relay 等服务，覆盖范围不限于 Siri。Telegram SG、US、EU 已接入脚本，默认分别选择新加坡、美国、德国地区组，可手动更换出口；三份规则均优先于机场规则。

GitHub 清单包含 GitHub Pages、Copilot、Actions 和容器仓库等域名。同步时只接受精确域名和域名后缀，排除 npm 和已停止维护的 Atom 域名。

## 维护

新增独立分流组时，同时修改脚本的 `routes`。

X / Grok / Cursor、Siri 和 GitHub 的[上游检查](.github/workflows/update-upstream-rules.yml)每周一北京时间 09:37 运行，也可手动触发。规则有增删时更新同一个 PR，合并后设备从原地址拉取。手动添加规则时，在规则行旁加一行 `# Keep: <完整规则>`，防止后续同步删掉。运行 `python3 scripts/update_rules.py` 可预览差异。

Telegram 使用改造后的[生成器](scripts/update_telegram.py)，按上游映射划分 SG（DC5）、US（DC1/DC3）、EU（DC2/DC4）。它只保留最新快照中仍宣告的网段，拆分跨区域重叠；获取或校验失败时不发布更新。[自动任务](.github/workflows/update-telegram.yml)计划每天北京时间 09:23 运行，可能受 GitHub 调度延迟影响，仅在规则变化时提交，也可在 Actions 手动触发。

本地检查与生成：

```sh
node --test tests/routing.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/update_telegram.py
```

Telegram 生成器的上游 MIT 许可保留在 [LICENSE-Telegram](LICENSE-Telegram)。GitHub 清单的上游 GPL-3.0 许可保留在 [LICENSE-GitHub-rules](LICENSE-GitHub-rules)。
