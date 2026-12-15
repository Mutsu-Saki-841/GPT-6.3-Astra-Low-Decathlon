# 画面工程

在本地浏览器打开 [stage.html](stage.html) 可用方向键查阅题卡、评分、折算说明和榜单。它是画面模板，演示段使用静帧占位。正式版的立绘、实录画面与滚榜由 production 下的脚本合成。[分镜时间码](分镜时间码.txt) 采用 60 fps。

## 排名与开销

榜单取自[望月佬的十项全能官网](https://octathlon.wendystars.com/decathlon/) 2026 年 12 月 15 日的[数据快照](../results/official/)。定时榜的 33 位完赛者加本机 Low 共 34 位，不限时榜保留官网 16 位。

[订阅分摊](帕累托前沿-订阅.png)和 [API 标价](帕累托前沿-API.png)分别有 30 和 33 位参评者提供价格数据。按开销从低到高排列，同价先取高分，只有超过此前最高分的点才进入前沿。两图的坐标均为线性刻度。紫线连接全榜前沿，灰线连接各厂商自己的前沿。在 stage.html 里将鼠标移至圆点可查具体数值。

官网 Astra 的 API 人民币字段为 1,480.8 元，作图直接使用该字段。本轮 Low 的订阅分摊沿用测试时确定的公式，以官网给出的 220.6 美元和汇率 6.7133 计算分母，约为 1,480.95 元。详见[开销与用量](../results/开销与用量.md)。

## 复用画面

制作环境为 Windows、Python 3.12、Node.js、Playwright、Chromium、FFmpeg 和支持 H.264 NVENC 的 NVIDIA 显卡。字体使用微软雅黑与内嵌 Saira。以下命令在 film 目录运行。

~~~powershell
npm install
npx playwright install chromium
python -m pip install -r requirements.txt
node production/capture.cjs
node production/lock.cjs
~~~

可用 CHROME_PATH 指向已有 Chromium。只查阅模板无须安装依赖。脚本从 [机械结构重建工程](../projects/drawing/scratch/) 读取轴测图，从 [鲁班锁工程](../projects/luban/) 读取第 7 副答案。生成的帧和片段保存在 production/frames 和 production/clips。

## 重剪视频

仓库不含成片、录屏或他人音乐。合成前在 media 目录提供本机录制的 1920 × 1080、60 fps 素材。时间码中的场景边界以本轮录屏为准。

| 文件 | 帧数 | 内容 |
|---|---:|---|
| starship.mp4 | 4800 | 舰队导览 |
| harbor.mp4 | 3600 | 渔港导览 |
| ae-editor.mp4 | 1800 | 原作演示与操作各 15 秒 |
| jelly-tank.mp4 | 2184 | 三段果冻冲击和完整水槽 |
| tower-defense.mp4 | 3240 | 三关各 18 秒 |
| nested-os.mp4 | 3240 | 桌面、投送、飞控 |

~~~powershell
python production/render.py
python production/lock.py
ffmpeg -f concat -safe 0 -i production/cuts.txt -f ffmetadata -i production/chapters.txt -map 0:v -map_metadata 1 -map_chapters 1 -c copy -movflags +faststart result.mp4
~~~

默认跳过已生成的章节。局部重做时向 render.py 传入章节编号，鲁班锁前后两段分别是 41 与 42。时长合计 92,094 帧。更换实录时请同步调整 capture.cjs 的分镜标签。录屏和编码环境不同会导致逐帧差异。

## 素材与署名

角色形象设计参考：小叶子XIYZ（B 站）  
美术和制作：喵了个猫了个咪了个猫  
[MeowAI](https://github.com/Xzms0/MeowAI) · [立绘许可](production/astra/LICENSE)

设计资源来自 [Wendystar0628 / AI-All-Round-Bench](https://github.com/Wendystar0628/AI-All-Round-Bench/tree/d5277d0a78a33ef0d3aa078452ae2a3abb5379d9)。[上游许可](Wendystar-MIT.txt) · [Saira 字体许可](Saira-OFL.txt)。模型和厂商标志用于识别参测对象。版式参考 [望月佬的原视频](https://www.bilibili.com/video/BV1aAyFzjEjT/)。
