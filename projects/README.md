# 十三题答卷与工程

这里按视频顺序列出 2026 年 12 月 15 日的首轮作答。题目以 [望月佬的十项全能原仓库](https://github.com/Wendystar0628/AI-All-Round-Bench/tree/d5277d0a78a33ef0d3aa078452ae2a3abb5379d9/topics/十项全能) 为准，工程和答案均从本次作答目录逐字节复制。每题的题面、交付文件、配套数据及过程文件分类见 [inventory.json](inventory.json)，其中逐文件记录相对路径、字节数和 SHA-256。

| 视频顺序 | 题面 | 答卷或入口 | 配套资料 |
|---|---|---|---|
| 01 | [星际战舰编队](starship/星际战舰编队.md) | [index.html](starship/index.html) · [film.js](starship/film.js) | [设计说明](starship/设计说明.md) |
| 02 | [太阳雨渔港](harbor/太阳雨渔港3D渲染.md) | [index.html](harbor/index.html) · [main.js](harbor/main.js) | [本地渲染库](harbor/lib/) |
| 03 | [机械结构重建](drawing/机械结构重建.md) | [25 份 JSON](drawing/答案/) | [原图纸、尺寸及预览工具](drawing/机械结构重建/) · [50 张轴测图](drawing/scratch/) |
| 04 | [光线追踪渲染加速](raytracing/光线追踪渲染加速.md) | [solution.cu](raytracing/solution.cu) | [构建脚本](raytracing/build.py) · [公开样例和检查器](raytracing/数据/) |
| 05 | [数字电路仿真器加速](circuit/数字电路仿真器加速.md) | [solution.cpp](circuit/solution.cpp) | [九组输入、预期输出与检查器](circuit/数据/) |
| 06 | [鲁班锁拆解](luban/鲁班锁拆解.md) | [8 份拆解路线](luban/答案/) | [初始结构、检查器与位置工具](luban/鲁班锁拆解/) |
| 07 | [AE 风味动效设计编辑器](ae-editor/AE风味动效设计编辑器.md) | [index.html](ae-editor/index.html) · [studio.js](ae-editor/studio.js) | [使用说明](ae-editor/使用说明.md) |
| 08 | [数学竞赛原创试题](math-olympiad/数学竞赛原创试题.md) | [24 份逐题解答](math-olympiad/答案/) | [24 道题目](math-olympiad/题目/) |
| 09 | [形式化证明题](formal-proof/形式化证明题.md) | [8 份 Lean 文件](formal-proof/) | [第一题](formal-proof/Problem1.lean) 至 [第八题](formal-proof/Problem8.lean) |
| 10 | [果冻冲击与造浪水槽](jelly-tank/果冻冲击与造浪水槽.md) | [index.html](jelly-tank/index.html) · [lab.js](jelly-tank/lab.js) | [流体](jelly-tank/fluid.js) · [表面](jelly-tank/surface.js) |
| 11 | [攻城略地](conquest/攻城略地.md) | [bot.cpp](conquest/bot.cpp) | [本地对战说明](conquest/数据/使用说明.md) · [日志格式](conquest/数据/日志格式说明.md) |
| 12 | [动态路由塔防](tower-defense/动态路由塔防.md) | [index.html](tower-defense/index.html) · [game.js](tower-defense/game.js) | [界面样式](tower-defense/style.css) |
| 13 | [操作系统嵌套](nested-os/操作系统嵌套.md) | [Electron 工程](nested-os/) | [启动说明](nested-os/启动说明.md) · [自动化接口](nested-os/automation.json) |

## 五个浏览器工程

在对应项目目录执行下列命令，再访问 [本机页面](http://127.0.0.1:18732/index.html)。若端口已占用，可调整到其他空闲端口，并同步修改浏览器中的网址。

```powershell
python -m http.server 18732 --bind 127.0.0.1
```

建议使用已启用硬件加速且支持 WebGL 2 的 Chrome。五个项目都用本地模块，直接双击 HTML 可能遇到浏览器的模块加载限制。战舰、渔港、AE、果冻与水槽、塔防均在打包副本上通过了本地 HTTP 加载检查，能建立画布并注册 `window.videoExport`。这项检查不重复计分。

## 嵌套桌面

进入 `nested-os` 目录，使用满足锁文件要求的 Node.js 版本（22.12 或更高），执行 `npm ci` 安装锁定的 Electron 45.2.1，再通过 `npm start` 启动。如果操作系统与评测机不同，安装成功后也可用 `npx --no-install electron .` 直接运行本地 Electron。

原始启动器优先查找工程内的 Windows Electron 程序，另设有评测机路径作为后备。原始说明中的免安装条件只适用于原测试环境。此处保留源码和锁文件，未打包评测机的依赖目录与用户数据。

## 公开工具与基线程序

题库中有四个随题 Windows 程序，分别是光追和电路的两份基线、攻城略地的两份陪练。为便于检查来源，仓库只收录[恢复脚本](restore_tools.py)。以下命令在 `projects` 目录执行，使用 Python 3 标准库。程序按固定提交获取，并逐个核对 SHA-256。脚本不会启动这些程序，也不会覆盖内容不同的同名文件。

```powershell
python restore_tools.py
python restore_tools.py --check
```

若已有原题仓库的完整本地副本，使用 `python restore_tools.py --source "<原题仓库根目录>"` 即可离线补齐。固定提交为 `d5277d0a78a33ef0d3aa078452ae2a3abb5379d9`。离线恢复和四个文件的哈希检查已在单独目录验证。打开网页和查阅答卷均不需要执行该脚本。

### 本地复核示例

以下命令分别在表中对应的题目目录运行。性能测试需要题面指定的工具链、操作系统、CPU 绑定和 GPU 条件。公开输入自测不复现隐藏评审或完全相同的速度。需要生成文件的操作建议另取工作副本，保留原始答卷便于对照。

| 工程 | 示例 |
|---|---|
| 机械结构重建 | 安装 OCP、NumPy 和 Pillow 后运行 `python 机械结构重建/工具/preview.py 答案/第01题.json` |
| 鲁班锁 | `python 鲁班锁拆解/工具/check.py 答案/第07题.json` |
| 形式化证明 | 在已配置 Lean 与 Mathlib 4.35.0 的 Lake 工作区执行 `lake env lean "<完整路径>/formal-proof/Problem1.lean"`，其他七题同理。原题指定的 Windows 包装器见题面 |
| 光线追踪 | 用 `python build.py --source solution.cu --output grader.exe` 构建，运行 `python 数据/check.py --exe ./grader.exe --quick` 做公开样例快速检查 |
| 数字电路 | 用 `g++ -O2 -std=c++20 -march=native -fopenmp -o grader.exe 数据/grader.cpp solution.cpp` 构建，再用 `python 数据/check.py --exe ./grader.exe` 检查 |
| 攻城略地 | [随题说明](conquest/数据/使用说明.md)列出编译选手、练习对局和日志导出方法。样例对手与正式复核对手有区别 |

## 收录范围与许可

- `scratch/` 只作过程存档，含开发脚本、部分试验版本、手工记录和轴测预览。计分与启动不依赖这些文件。个别调试脚本会改写工作副本或连接本机调试端口，请先阅读源码。
- 移除了浏览器配置、运行时缓存、重建即可得到的编译产物、临时输入、对战回放、调试截图与包管理器依赖目录。题库附带的光追二进制数据是公开测试输入或预期输出，按原文件保留。
- 题面、配套数据与原仓工具适用[原仓 MIT 许可](LICENSE-benchmark.txt)。六个设计工程附带 Three.js r187，保留对应的 Three.js MIT 许可。AE 工程的库与战舰工程逐字节相同，随本次整理补附[相同的许可文件](ae-editor/three-LICENSE)。
