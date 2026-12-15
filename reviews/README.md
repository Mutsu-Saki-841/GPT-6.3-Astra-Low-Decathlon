# 评分与实测记录

2026 年 12 月 15 日 · GPT-6.3 Astra Low 个人复测。评估的是 13 道题的首轮交卷。**总分 81.32 / 100**。答卷入口见 [projects](../projects/README.md)，原始题库和评分规则见 [AI-All-Round-Bench 固定版本](https://github.com/Wendystar0628/AI-All-Round-Bench/tree/d5277d0a78a33ef0d3aa078452ae2a3abb5379d9/topics/十项全能)。

## 从归档成绩复算

在仓库根目录执行 `python reviews/verify.py`。脚本只使用 Python 标准库，读取本目录的各题结果，核对 12 份分项评分的名称、上限和合计，按权重计算总分。不会启动浏览器、编译工程或重跑基准。

### 七道标准题

|题目与复核说明|主记录|内容|得分|权重|
|---|---|---|---:|---:|
|[形式化证明题](formal-proof/Lean复核.md)|[数据](formal-proof/评分.json) · [日志](formal-proof/logs/)|8 题，原件及追加公理检查的副本|100|5%|
|[数学竞赛原创试题](math-olympiad/数学竞赛复核.md)|[数据](math-olympiad/评分.json)|24 题本地阅卷，153 / 168|91.071429|5%|
|[光线追踪渲染加速](performance/性能优化复核.md)|[数据](performance/raytracing/results.json)|编译记录、基线与提交、各测试样例|98.483473|5%|
|[数字电路仿真器加速](performance/性能优化复核.md)|[数据](performance/circuit/result.json)|7 组正确性与 9 组性能测试|70.7|5%|
|[攻城略地](conquest/攻城略地复核.md)|[逐局数据](conquest/report.json)|96 张地图、5 档对手，共 480 局|99.7|10%|
|[鲁班锁拆解](luban/鲁班锁复核.md)|[数据](luban/评分.json)|8 副锁、160 步|91.48|10%|
|[机械结构重建](drawing/机械结构重建复核.md)|[数据](drawing/评分.json)|25 件模型，取评分器总分|69.72|10%|

标准题贡献 44.102745 分。数学竞赛采用本地复核，测试机和后台负载影响性能成绩。性能重测说明见[两题共用报告](performance/性能优化复核.md)。攻城略地的种子取自[原仓库种子表](https://github.com/Wendystar0628/AI-All-Round-Bench/blob/d5277d0a78a33ef0d3aa078452ae2a3abb5379d9/topics/十项全能/评分/算法对抗/攻城略地/seeds.json)。

### 六道设计题

每个细项取两评均值，再乘 0.90。折扣是本次复测的自定规则。142 个细项按各题权重加总，贡献 37.22175 分。点击原始分数查看对应评分表，点击“报告”查看截图及实测细节。HTML 报告适合将整个目录下载后本地打开。

|题目|GPT-6.3 Astra High|另一位评审|细项数|折后|权重|
|---|---|---|---:|---:|---:|
|[AE 风味动效设计编辑器](ae-physics/AE与果冻水槽-双评成绩汇总.md)|[80.1](ae-physics/astra/ae-editor/评分表.md) · [报告](ae-physics/astra/ae-editor/审核报告.html)|Sol [80.9](ae-physics/sol/ae-评分表.md) · [报告](ae-physics/sol/审核报告.html)|26|72.45|10%|
|[动态路由塔防](tower-defense/动态路由塔防-双评成绩汇总.md)|[80.8](tower-defense/astra/动态路由塔防-评分.md) · [报告](tower-defense/astra/动态路由塔防-评分.html)|Sol [88.8](tower-defense/sol/评分表_6.1Sol.md) · [报告](tower-defense/sol/审核报告.html)|19|76.32|10%|
|[果冻冲击与造浪水槽](ae-physics/AE与果冻水槽-双评成绩汇总.md)|[83.7](ae-physics/astra/jelly-tank/评分表.md) · [报告](ae-physics/astra/jelly-tank/审核报告.html)|Sol [78.8](ae-physics/sol/physics-评分表.md) · [报告](ae-physics/sol/审核报告.html)|23|73.125|10%|
|[太阳雨渔港](harbor/)|[87.2](harbor/astra/太阳雨渔港-评分表.md) · [报告](harbor/astra/太阳雨渔港-审核报告.html)|Opus [86.4](harbor/opus/评分表.md) · [截图](harbor/opus/shots/)|19|78.12|5%|
|[星际战舰编队](starship/星际战舰编队-成绩汇总.md)|[84.6](starship/astra/星际战舰编队-评分表.md) · [报告](starship/astra/星际战舰编队-审核报告.html)|Sol [86.3](starship/sol/评分表_6.1Sol.md) · [报告](starship/sol/审核报告.html)|23|76.905|5%|
|[操作系统嵌套](nested-os/操作系统嵌套-双评成绩汇总.md)|[81.2](nested-os/astra/操作系统嵌套-评分.md) · [报告](nested-os/astra/操作系统嵌套-评分.html)|Sol [80.6](nested-os/sol/评分表_6.1Sol.md) · [报告](nested-os/sol/审核报告.html)|32|72.81|10%|

- Sol 为 GPT-6.1 Sol High，Opus 为 Claude Opus 5.5 Medium。原汇总中的 A、B 沿用当时顺序，应以本表和链接识别评委。部分报告的模板文件名中含 Sol，实际评审以各次作答记录核对结果为准。
- 渔港采用镜头操作复测后的 87.2 分。Opus 的 86.4 来自评分回复，评委标为估分。两处细项名称的简写按名称对应关系归并。果冻、水槽作为一题，场景共享部分只计一次。
- 分数展示会舍入。复算保留底层精度，机械结构重建以程序给出的整题结果为准。

## 复核脚本和证据范围

- 本目录保留原评分、逐项理由、关键输出与图文报告所引用的证据。清理了个人会话标识和本机目录，`$BENCH` 表示原评测根目录。未收录编译产物、临时浏览器配置、完整逐帧序列及未被报告使用的测试副本。
- [probes](probes/) 收集网页和桌面程序的专项实测代码、部分状态记录。星际战舰和 AE、果冻的 Astra 实测脚本与对应报告放在一起。脚本记录当时的检查方法；部分需要按先后顺序运行、打开本地服务或提供特定的工具链。实际复评分数仍取决于评审判断。
- 想重跑浏览器检查，可在仓库根目录执行 `python reviews/prepare_probes.py ../review-replay`，它会在新目录中准备答卷副本，不修改归档。脚本按照本次 Windows 环境组织，需 Node、Python、playwright-core 和本机 Chrome，并设置 `CHROME_PATH`。Electron 探针另需应用依赖或 `ELECTRON_PATH`。例如在准备的目录安装 playwright-core 后，可执行 `python starship/astra/audit.py` 或 `python ae-physics/astra/test.py preview ae-editor jelly-tank`。执行时会写出新截图和记录。
- 光追评测入口 [grade_ray.py](performance/grade_ray.py) 依赖原题库固定版本和 Windows 上的 CUDA 与 MSVC。在副本中设置 `BENCH_SOURCE` 指向题库根目录，`VCVARS64` 和 `NVCC` 指向各自工具文件。首次计时的结果文件保留在本目录。
