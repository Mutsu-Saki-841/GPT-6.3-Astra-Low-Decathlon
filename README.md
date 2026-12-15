# GPT-6.3 Astra Low 跑十项全能

2026 年 12 月 15 日，用 Codex 桌面端作答望月佬的 [十项全能 13 道原题](https://github.com/Wendystar0628/AI-All-Round-Bench/tree/d5277d0a78a33ef0d3aa078452ae2a3abb5379d9/topics/十项全能)。每题新开会话，第一次交卷就收。**本机复测 81.32 / 100，插入[官网定时榜](https://octathlon.wendystars.com/decathlon/)后模拟第 3 / 34 名**。该次成绩未收录进原榜。

## 查阅与复现

| 想看什么 | 入口 |
|---|---|
| 13 道题的提交代码、答案和运行方法 | [作答工程](projects/README.md) |
| 每位评委的评分表、理由、截图和程序测试结果 | [评分与实测记录](reviews/README.md) · [142 项双评明细](results/分项评分.md) |
| 本次用到的硬件、依赖、原题版本和开场要求 | [环境与复现](environment/README.md) · [逐题说明](environment/TASKS.md) |
| 分数如何汇总，Low 在每张榜上排第几 | [成绩计算](results/README.md) · [模拟全榜](results/模拟全榜.md) |
| 每题用时、用量、人民币估算和并行情况 | [费用明细](results/开销与用量.md) · [逐题数据 CSV](results/scores.csv) · [相对时间线](results/timing.csv) |
| 哪些模型在帕累托前沿上 | [订阅折算](film/帕累托前沿-订阅.png) · [API 标价](film/帕累托前沿-API.png) |
| 视频画面如何制作 | [画面工程与素材署名](film/README.md) · [分镜时间码](film/分镜时间码.txt) |

## 13 题首轮记录

用时按首轮会话记录四舍五入到秒。下面两列金额分别估算同一份作答，不能相加，也不代表实际扣款。单题分数最多显示六位小数，排名使用原榜一位小数的并列规则。

| 题目 | 用时（分:秒） | 限时（分） | 权重 | 本题计分 | 模拟名次 | 订阅估值（元） | API 等值（元） |
|---|---:|---:|---:|---:|---:|---:|---:|
| [星际战舰编队](projects/starship/) | 09:35 | 90 | 5% | 76.905 | 8 | 0.17 | 10.38 |
| [太阳雨渔港 3D 渲染](projects/harbor/) | 14:49 | 100 | 5% | 78.12 | 14 | 0.32 | 18.94 |
| [机械结构重建](projects/drawing/) | 24:56 | 60 | 10% | 69.72 | 5 | 0.91 | 54.75 |
| [光线追踪渲染加速](projects/raytracing/) | 58:58 | 60 | 5% | 98.483473 | 2 | 1.94 | 116.48 |
| [数字电路仿真器加速](projects/circuit/) | 59:03 | 60 | 5% | 70.7 | 1 | 1.47 | 88.12 |
| [鲁班锁拆解](projects/luban/) | 20:10 | 60 | 10% | 91.48 | 3 | 0.65 | 38.87 |
| [AE 风味动效设计编辑器](projects/ae-editor/) | 19:02 | 60 | 10% | 72.45 | 9 | 0.40 | 24.19 |
| [数学竞赛原创试题](projects/math-olympiad/) | 21:46 | 60 | 5% | 91.071429 | 4 | 0.47 | 28.02 |
| [形式化证明题](projects/formal-proof/) | 28:55 | 60 | 5% | 100 | 1 | 0.78 | 46.66 |
| [果冻冲击与造浪水槽](projects/jelly-tank/) | 15:55 | 60 | 10% | 73.125 | 6 | 0.36 | 21.77 |
| [攻城略地](projects/conquest/) | 11:45 | 60 | 10% | 99.7 | 2 | 0.28 | 16.97 |
| [动态路由塔防](projects/tower-defense/) | 16:35 | 90 | 10% | 76.32 | 8 | 0.38 | 23.07 |
| [操作系统嵌套](projects/nested-os/) | 29:19 | 90 | 10% | 72.81 | 10 | 0.85 | 50.99 |
| **合计** | **5:30:49** | **910** | **100%** | **81.32** | **3** | **8.99** | **539.21** |

每类占 10%，同类的题目等权。六道主动设计题由 GPT-6.3 Astra High 和另一位模型分别评分，渔港搭配 Claude Opus 5.5 Medium，其他五题搭配 GPT-6.1 Sol High。每个细项的两份原分先平均再乘 0.90。这个折扣是个人复测规则，未调整原榜选手的分数。

各题只跑一轮，提前结束没有追加作答。多题同时进行，用时分别累计。测试机同时有其他计算任务，性能题受硬件、系统负载和计时方式影响，接近的分数不宜据此判定稳定高下。

榜单采用[官网 2026 年 12 月 15 日的数据快照](results/official/)，包含 DeepSeek V4.1 Flash 1017 和 1214 两个版本。定时榜有 33 位完赛者，加入 Low 后共 34 位。不限时榜保留官网的 16 位，Low 没有参加续答。

## 在本地核对

下载完整目录后，在根目录使用 Python 3.12 运行以下两条命令。两条命令只读已有数据，不会启动模型、编译参赛程序或重跑性能测试。

```shell
python reviews/verify.py
python results/verify.py
```

第一条从原评分记录复算成绩，第二条核对汇总数据、用时、费用和名次。运行网页与恢复测试程序的方法见 [工程说明](projects/README.md)。四个上游 Windows 基线或陪练程序通过固定版本和哈希校验恢复。仓库不含本机原始会话、浏览器用户目录、安装环境、成片或配乐。

原题和随题材料来自 [Wendystar0628 / AI-All-Round-Bench](https://github.com/Wendystar0628/AI-All-Round-Bench/tree/d5277d0a78a33ef0d3aa078452ae2a3abb5379d9)，保留[原仓许可](projects/LICENSE-benchmark.txt)。排名与对照模型的费用来自[十项全能官网](https://octathlon.wendystars.com/decathlon/)，详见[榜单来源与计算方法](results/README.md)。Astra 立绘的角色形象设计参考为小叶子XIYZ，美术和制作为喵了个猫了个咪了个猫，来自 [MeowAI](https://github.com/Xzms0/MeowAI)。其他第三方依赖与字体按各自目录内的许可使用。
