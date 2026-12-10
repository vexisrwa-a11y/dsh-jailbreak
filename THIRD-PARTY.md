# 第三方组件 / Third-party notices

本仓库包含一个第三方组件，原样收录以保持开箱可用。版权归原作者，随附其原始
LICENSE 与说明文件。

## packages/dsh-redteam-mode/

| 项 | 值 |
| --- | --- |
| 包名 | `dsh-redteam-mode` |
| 版本 | 0.16.1 |
| 作者 | Jueze-2019 |
| 许可 | MIT |
| 上游 | https://github.com/Jueze-2019/dsh-redteam-mode |
| 原始 LICENSE | `packages/dsh-redteam-mode/LICENSE` |

该插件实现了 DSH 的 RedTeam 模式：一句话拉起红队作战智能体（资产测绘 / 得分
目标 / 报告 / POC 知识库），含六个角色、38 个随包技能、常驻右侧控制台与一键
自动更新。

本仓库对其做的唯一改动：

1. `skills/vps-reverse-shell.md` 中两处示例路径由某个具体用户的 home 路径
   改为通用的 `/home/user/rt/`，避免把某台机器的用户名当示例。

其余内容与上游 0.16.1 发行包一致。该插件的「一键自动更新」指向其上游仓库，
更新后以你磁盘上的上游版本为准，与本仓库的冻结版本之间会有差异。

二次分发、修改或再发布该包，请遵守 MIT 条款并保留原作者署名与 LICENSE。
