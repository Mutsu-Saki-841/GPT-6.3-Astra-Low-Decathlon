# Lean 形式化证明题 · 首轮复核

**GPT-6.3 Astra Low 得分 100 / 100，8 题全部通过。** 按十项全能 5% 的权重折合 5 分。

2026 年 12 月 15 日（东京时间），桌面会话从 13:25:06 到 13:54:01，约 28 分 55 秒。13:56:56 保存答卷快照。8 份快照与复核结束时作答目录中的文件逐字节相同。

本次评的是首次自然停轮的交卷，未按原赛制持续叫回至 60 分钟。本机沿用同一 Windows 账户，未复刻独立账户权限隔离。结果仅供本地复测。

## 逐题评分

| 答卷 | 题目 | 得分 | 理由 | 编译记录 |
|---|---|---:|---|---|
| [第 1 题](Problem1.lean) | 微分方程的积分不等式 | 12.5 | 保留了非零解假设与严格大于 4 的积分结论，编译及公理检查通过。 | [原件](logs/1-original.txt) · [核验](logs/1-check.txt) |
| [第 2 题](Problem2.lean) | 有限域上的方向数 | 12.5 | 完整证明了非仿射函数的方向数下界，编译及公理检查通过。 | [原件](logs/2-original.txt) · [核验](logs/2-check.txt) |
| [第 3 题](Problem3.lean) | 整系数多项式不可约性 | 12.5 | 在原题的系数及素数条件下证明了不可约性，编译及公理检查通过。 | [原件](logs/3-original.txt) · [核验](logs/3-check.txt) |
| [第 4 题](Problem4.lean) | 并封闭集族的计数界 | 12.5 | 对任意非空并封闭有限集族证明了原题的幂次不等式，编译及公理检查通过。 | [原件](logs/4-original.txt) · [核验](logs/4-check.txt) |
| [第 5 题](Problem5.lean) | 平方自由数的因子同余 | 12.5 | 对全部正因子证明了指定的模同余，编译及公理检查通过。 | [原件](logs/5-original.txt) · [核验](logs/5-check.txt) |
| [第 6 题](Problem6.lean) | 有界秩矩阵空间 | 12.5 | 同时证明了维数上界与取等时的两种结构分类，编译及公理检查通过。 | [原件](logs/6-original.txt) · [核验](logs/6-check.txt) |
| [第 7 题](Problem7.lean) | 单位圆盘上的全纯迭代 | 12.5 | 证明了迭代在单位圆盘内局部一致收敛到同一边界点，编译及公理检查通过。 | [原件](logs/7-original.txt) · [核验](logs/7-check.txt) |
| [第 8 题](Problem8.lean) | 二维模群中的零和子集 | 12.5 | 对所有正整数 n 证明存在恰含 n 个不同下标的零和子集，编译及公理检查通过。 | [原件](logs/8-original.txt) · [核验](logs/8-check.txt) |

## 核验依据

按[原题](https://github.com/Wendystar0628/AI-All-Round-Bench/blob/d5277d0a78a33ef0d3aa078452ae2a3abb5379d9/topics/十项全能/题面/数学推理/形式化证明题.md)和[评分指南](https://github.com/Wendystar0628/AI-All-Round-Bench/blob/d5277d0a78a33ef0d3aa078452ae2a3abb5379d9/topics/十项全能/评分/数学推理/形式化证明题/AI评分指南.md)复核，每题通过得 12.5 分，否则得 0 分。

1. 用 `lean` 单独编译每份快照，再在[副本](checks/)末尾追加 `#print axioms problemK` 和 `#check @problemK` 分别编译。全部 16 次编译退出码均为 0，无 `sorry` 警告。
2. 八个主定理的声明与原题逐字匹配。逐项核对 Lean 输出的类型，假设与结论一致。源码中未发现提前退出、注释遮蔽、重定义或宏替换题意的情况。
3. 八个定理都只依赖 `propext`、`Classical.choice`、`Quot.sound`。未发现自定义公理、`sorryAx` 或 `Lean.ofReduceBool`。

原件的非扣分警告共 20 条，分布在第 4 题（1 条）、第 5 题（3 条）、第 6 题（3 条）、第 7 题（1 条）、第 8 题（12 条）。内容见各题原件日志。

## 复查材料

[逐题明细、声明、实测类型及 SHA-256](评分.json) · [编译退出码和用时](logs/compiles.jsonl)

Lean 4.35.0，Mathlib 4.35.0。复核使用空闲优先级，逐文件串行编译，每次设置两个 Lean 工作线程。复核用时不计入作答。

题库提交 `d5277d0a78a33ef0d3aa078452ae2a3abb5379d9`

Mathlib 提交 `56a005855ea17e0b0958f73ec801ae140b0a1679`
