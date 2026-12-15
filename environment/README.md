# 复测环境与复现

2026 年 12 月 15 日，在 Windows 上用 Codex 桌面端运行 GPT-6.3 Astra Low。题目与评分工具固定在 [Wendystar0628/AI-All-Round-Bench 的 d5277d0](https://github.com/Wendystar0628/AI-All-Round-Bench/tree/d5277d0a78a33ef0d3aa078452ae2a3abb5379d9/topics/十项全能)。

[逐题限时、首轮用时与提示词](TASKS.md) · [工程目录](../projects/README.md) · [复核资料](../reviews/) · [开卷文件清单与哈希](manifest.json) · [题库 MIT 许可](Wendystar-MIT.txt)

## 本次怎么测

- 按六批准备了 13 个独立工作目录，每题新开会话。批次是准备顺序，实际启动有交错。按[相对时间记录](../results/timing.csv)，多数时候有一到两题同时进行，AE、果冻水槽、塔防和操作系统四个会话曾短暂重叠。每题按题面使用允许的工具。开场要求独立、静音、无子代理，部分网页题允许本机浏览器调试。竞赛数学只能阅读题目与写作答，具体限制见各题提示词。
- 首轮自然停下即收卷，提前结束也不反复叫回。13 题限时相加为 910 分钟，实际作答时长取自各会话，互相重叠的时间分别计算。复核、录屏和视频制作另计。
- [prompts](prompts/) 保留 13 份开场模板、13 份备用叫回模板及 4 份半程模板。只有开场用于还原起始消息，文件存在不证明某次提醒已发出。将本机测试根目录、Lean 和编译器位置参数化，其他按留存模板。计时工具只负责记录与显示时间，不会关停桌面会话。
- 同一 Windows 账户下隔离各题工作目录，未复刻原评测机的账户隔离。另有后台计算，性能复核前 CPU 占用约 97%。当次按光追、电路顺序测量。对应的处理器编号是题内配置，桌面端所有子进程是否均遵循掩码未逐一核实。
- 六道设计题各用两份评分。GPT-6.3 Astra High 均参评，渔港另一路来自 Claude Opus 5.5 Medium，其余五题来自 GPT-6.1 Sol High。细项双评平均乘 0.90，再加权汇总。该折扣为本次复测自定，未改原榜其他参赛者。竞赛数学按本地阅卷记录计分。
- [rubrics](rubrics/) 内为 13 份上游指南与 19 张上游空白表，文件名保留原样。示例路径及表头中的模型名属于上游模板，实际填分表与模型身份见 [reviews](../reviews/)。

## 记录的软硬件

| 项目 | 当次环境 |
|---|---|
| Windows | 11 专业工作站版 x64，10.0.26300，系统可见内存约 31.8 GiB |
| CPU | i9-13900HX，24 核 32 线程。电路、对战配置 0–15，光追 16–27 |
| GPU | GeForce RTX 5070 Ti Laptop，12 GB（驱动报告 12,227 MiB），驱动 621.14 |
| Python | 3.12.14。作答与几何复核所需包见 [requirements.txt](requirements.txt)。SciPy 用于复核 |
| Web | Node.js 24.18.0，npm 11.16.0，Chrome 159.0.8154.59，chrome-devtools-mcp 1.16.0，Three.js 0.187.0 |
| 桌面应用 | Electron 45.2.1 |
| 数学 | Lean 4.35.0，Mathlib 4.35.0（[56a0058](https://github.com/leanprover-community/mathlib4/tree/56a005855ea17e0b0958f73ec801ae140b0a1679)），复核单文件串行编译，每次两个工作线程 |
| 对战及电路 | MSYS2 UCRT64 g++ 16.1.0 Rev7，C++20 |
| 光追 | CUDA nvcc 13.2.78，MSVC 14.44.35207，Windows SDK 10.0.26100.0，编译目标 sm_89。未装额外 Nsight 分析器 |

## 只看原有答卷

从发布目录根部启动 PowerShell 7。以战舰为例执行以下命令，用浏览器打开 http://127.0.0.1:18735/ 。其他网页将目录名和端口改为 harbor 18731、ae-editor 18732、jelly-tank 18733 或 tower-defense 18734。按 Ctrl+C 关闭对应的本机静态服务。

~~~powershell
python -B -m http.server 18735 --bind 127.0.0.1 --directory projects/starship
~~~

嵌套系统请使用 [工程说明](../projects/README.md) 中的桌面入口，开发服务端口为 18736，调试端口为 18737。运行提交的程序前先检查源代码，建议用独立副本。

## 重建干净考场

以下命令均以发布目录为当前目录。Python 3.12 即可使用 [restore.py](restore.py)，无需模型密钥。该脚本只复制清单内的题面和随题附件，生成工作目录与路径替换后的开场文本。它不会复制提交、复核材料或调用模型。目标必须是发布目录以外尚不存在的新目录。

~~~powershell
# 只还原某一道
python environment/restore.py ../harbor-retest --task harbor

# 全部题需要先从固定提交补齐 4 个随题程序，再执行校验
python projects/restore_tools.py
python environment/restore.py --check
python environment/restore.py ../retest
~~~

若已有上游完整检出，可在空白考场命令中改用 `python environment/restore.py ../retest --source ../upstream`，此路径直接读取上游，不向发布目录写入程序。对每个文件校验 SHA-256，文本换行只有能恢复到完全匹配的原字节时才转换。电路的 9 份公开性能输入按本次发卷方案从上游 performance 子目录补齐。

以下为在新考场安装所需工具的示例，依赖安装及下载在开卷前完成。按题目选用；Chrome、Lean、MSYS2、CUDA 与微软编译链需另行准备。可将本地 Chrome 放在 web-tools/chrome-win64/ 下，或调整 control 目录中生成的开场路径。若工具安装位置不同，可对 restore.py 指定 --lean 和 --ucrt64 参数。

~~~powershell
$root = (Resolve-Path ../retest).Path
python -m venv "$root/env"
& "$root/env/Scripts/python.exe" -m pip install -r environment/requirements.txt
npm.cmd install --prefix "$root/web-tools" --save-exact three@0.187.0 chrome-devtools-mcp@1.16.0
npm.cmd install --prefix "$root/setup6" --save-exact electron@45.2.1
~~~

以单独的 `runs/<题目标识>` 为答题工作目录，只给答题者该题的开场、题面及允许工具。不要开放评分目录、上游题库、往期答卷或其他题目。性能题使用 [clock4.py](tools/clock4.py) 记录首次截止时间，调用方式见开场。光追用 [build_local.py](tools/build_local.py) 接入原构建函数，可用环境变量 BENCH_VCVARS 和 BENCH_NVCC 指定 vcvars64.bat、nvcc.exe 的完整路径。

## 复核交卷

上游完整测例包含大量几何数据、基线和隐藏测试，按固定提交另取。以下命令只在新目录中准备上游材料。已持有对应提交的完整本地仓库时直接使用它即可。上游 MIT 许可见 [Wendystar-MIT.txt](Wendystar-MIT.txt)。

~~~powershell
$rev = 'd5277d0a78a33ef0d3aa078452ae2a3abb5379d9'
git init ../upstream
git -C ../upstream config core.autocrlf false
git -C ../upstream remote add origin https://github.com/Wendystar0628/AI-All-Round-Bench.git
git -C ../upstream fetch --depth=1 --filter=blob:none origin $rev
git -C ../upstream sparse-checkout set 'topics/十项全能/题面' 'topics/十项全能/评分'
git -C ../upstream checkout --detach $rev
python environment/restore.py --check --source ../upstream
~~~

下面示例假定当前目录为发布根目录，已准备虚拟环境和上游目录。评测会消耗计算资源，应按题单独运行。将输出写到新建目录，不改交卷。

~~~powershell
$py = (Resolve-Path ../retest/env/Scripts/python.exe).Path
$g = (Resolve-Path ../upstream/topics/十项全能/评分).Path
$p = (Resolve-Path projects).Path
$o = (New-Item -ItemType Directory -Path ../recheck).FullName
$env:PYTHONUTF8 = '1'
$env:Path = "C:\msys64\ucrt64\bin;$env:Path"
& $py -B "$g/空间推理/鲁班锁拆解/grade.py" "$p/luban" --output "$o/luban.json"
& $py -B "$g/几何建模/机械结构重建/grade.py" "$p/drawing" --output "$o/drawing.json"

g++ -O2 -std=c++20 "-I$p/conquest/数据" -o "$o/bot.exe" "$p/conquest/数据/main.cpp" "$p/conquest/bot.cpp"
& $py -B "$g/算法对抗/攻城略地/evaluate.py" --bot "$o/bot.exe" --report "$o/conquest.json"

$perf = "$g/性能优化/性能工程"
$c = "$perf/数字电路仿真器加速"
g++ -O2 -std=c++20 -march=native -fopenmp -o "$o/submission.exe" "$c/grader/grader.cpp" "$p/circuit/solution.cpp"
g++ -O2 -std=c++20 -march=native -fopenmp -o "$o/reference.exe" "$c/grader/grader.cpp" "$c/baselines/reference_solution.cpp"
& $py -B "$perf/evaluate.py" --task circuit --exe "$o/submission.exe" --reference "$o/reference.exe" --report "$o/circuit.json"

$wrapper = (Resolve-Path environment/tools/build_local.py).Path
Push-Location "$perf/光线追踪渲染加速"
try { & $py -B $wrapper --grade --source "$p/raytracing/solution.cu" --output "$o/raytracing" }
finally { Pop-Location }
~~~

Lean 需要带 Mathlib 路径的 lean.cmd，或从已构建相同版本 Mathlib 的工程用 lake env lean 执行。对 Problem1.lean 至 Problem8.lean 逐个编译，再在每份副本尾部加入对应编号的 `#print axioms problem1` 和 `#check @problem1` 二次编译，核对命题及允许公理。竞赛数学需按 [指南](rubrics/math-olympiad/AI评分指南.md) 对照参考解逐题复判。六道设计题按 [各题指南](TASKS.md) 实际运行并逐项评分。重新测到的用时和评委分数会受硬件、负载与评审差异影响。

本目录记录已使用的配置并提供复现入口。未打包操作系统镜像、浏览器、第三方安装目录、账户信息、模型服务与运行时缓存。
