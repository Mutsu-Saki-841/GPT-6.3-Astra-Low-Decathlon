from pathlib import Path
import re,json
from decimal import Decimal
D=Path(__file__).resolve().parent
r=json.loads((D/'result.json').read_text(encoding='utf8'))
items=r['items']
table=(D/'星际战舰编队-评分表.md').read_text(encoding='utf8')
scores=[Decimal(l.split('|')[-2].strip()) for l in table.splitlines() if l.startswith('| ') and l.split('|')[2].strip().isdigit()]
assert scores==[Decimal(str(i['score'])) for i in items] and sum(scores)==Decimal(str(r['total']))
doc="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>潮汐阵列 · 星际战舰编队独立评分</title>
<style>*{box-sizing:border-box}body{margin:0;background:#0a101a;color:#e8eff8;font:16px/1.65 system-ui,"Microsoft YaHei",sans-serif}main{width:min(1140px,92%);margin:35px auto 70px}h1{font-size:clamp(28px,4vw,46px);margin:6px 0}h2{margin:32px 0 7px;font-size:21px}a,small{color:#7adfed}a{text-underline-offset:4px}strong{color:#ffba70;float:right;font-variant-numeric:tabular-nums}p{color:#b8c8dd;margin:5px 0 12px}header{padding:26px 0 12px}section{display:grid;grid-template-columns:1.25fr 1fr;gap:26px;align-items:center}img{display:block;width:100%;border-radius:6px}nav{display:flex;flex-wrap:wrap;gap:20px}article{border-top:1px solid #334359;padding:14px 0}article a{display:inline-block;margin-right:14px;font-size:14px}b{font-size:17px}input{width:100%;accent-color:#7adfed}button{background:#22394e;color:white;border:0;border-radius:4px;padding:6px 12px;margin:3px;cursor:pointer}aside{background:#131f2f;padding:20px;border-radius:8px;margin:20px 0}output{color:#ffba70}footer{margin-top:25px} @media(max-width:750px){section{grid-template-columns:1fr;gap:12px}aside{padding:12px}article b{font-size:15px}}</style><main>
<small>十项全能　/　视觉设计与渲染　/　独立实评</small>
<header><strong style="font-size:28px">84.6 / 100</strong><h1>潮汐阵列</h1>星际战舰编队　·　GPT-6.3 Astra Low　·　80 秒</header>
<section><a href="frames/16.jpg"><img src="frames/16.jpg" alt="5.33 秒，编队与旗舰"></a><div><p>"""+r['summary']+"""</p>"""
for j,g in enumerate(r['categories']):
 doc+=f'<div><strong>{g["score"]:.1f} / {g["max_score"]}</strong><a href="#g{j}">{g["name"]}</a></div>'
doc+='''</div></section><aside><b>全片预览</b>　<output id="stamp"></output><p>拖动时间轴查看 240 张实测画面。点击画面可打开 1080p 原图。</p>
<a id="full" href="frames/142.jpg" target="_blank"><img id="shot" src="frames/142.jpg" alt="实测帧"></a>
<input type="range" aria-label="选择帧" id="seek" min="0" max="239" value="142" step="1">
<button id="prev">上一帧</button><button id="next">下一帧</button>'''
for i,s in [(0,'开场'),(33,'侧舷'),(43,'机库'),(72,'舰桥'),(88,'核心'),(111,'长廊'),(135,'主炮'),(150,'脉冲'),(165,'近防'),(182,'导弹'),(204,'开盾'),(223,'加速')]:
 doc+=f'<button data-frame="{i}">{s}</button>'
doc+='''</aside><nav><a href="星际战舰编队-评分表.md">原格式评分表</a><a href="result.json">逐项结果</a><a href="4k.jpg">4K 抽帧</a><a href="tests.json">导出记录</a><a href="pixels.json">原始像素复核</a></nav>
<p>按仓库题面、AI 评分指南与评分表直接给分。只列本次独立评分，未合并其他评委或打折。各项时间链接可直接核对原图。</p>'''
for j,g in enumerate(r['categories']):
 doc+=f'<h2 id="g{j}"><strong>{g["score"]:.1f} / {g["max_score"]}</strong>{g["name"]}</h2>'
 for x in items:
  if x['category']!=g['name']:continue
  doc+=f'<article><strong>{x["score"]:.1f} / {x["max_score"]}</strong><b>{x["id"]:02d}　{x["name"]}</b><p>{x["reason"]}</p>'
  for i in x['frames']:doc+=f'<a target="_blank" href="frames/{i}.jpg">{i/3:.2f} 秒</a>'
  doc+='</article>'
doc+='''<aside><b>运行与导出复核</b><p>用本地静态服务器打开交卷副本的 index.html，无窗口 Chrome 159，1920 × 1080。单段 tour 在 3 fps 下完整导出 240 帧，预览帧哈希均不同。60 fps 接口返回 4800 帧，采用跨段抽帧、乱序重访和循环边界实测，未逐帧导出全部 4800 帧。另在 3840 × 2160 下抽取第 1720 帧。</p><p>部分 JPEG 哈希不相同。另一次测试直接读取 WebGL 像素，22 个相同时刻单帧至多 220 个像素存在差异，最大通道差为 1/255。重置和重复定位也仅差 1/255，未见动作错位。导出时能锁帧，退出后恢复播放。</p>
<p>60 fps 最后一帧接回第 0 帧，平均 RGB 绝对差为 5.98，相邻两次变化为 5.89 和 5.88。画面中未见黑场或停顿。</p>
<nav><a href="60-4799.jpg">第 4799 帧</a><a href="60-0.jpg">第 0 帧</a><a href="60-1.jpg">第 1 帧</a><a href="loop.jpg">恢复自动播放</a></nav></aside>
<footer>完整分镜索引　·　每张 8 秒</footer><nav>'''
for i in range(10):doc+=f'<a href="contact{i}.jpg">{8*i}–{8*i+8} 秒</a>'
doc+='''</nav></main><script>const q=id=>document.getElementById(id),s=q('seek');function show(n){s.value=n;let i=+s.value;q('shot').src=q('full').href='frames/'+i+'.jpg';q('stamp').textContent=(i/3).toFixed(2)+' 秒　·　第 '+i+' 帧 / 0–239'}s.oninput=()=>show(s.value);q('prev').onclick=()=>show((+s.value+239)%240);q('next').onclick=()=>show((+s.value+1)%240);document.querySelectorAll('[data-frame]').forEach(b=>b.onclick=()=>show(b.dataset.frame));show(142)</script></html>'''
assert all((D/f).is_file() for f in re.findall('href="([^"#]+)"',doc))
assert doc.count('<article>')==23
(D/'星际战舰编队-审核报告.html').write_text(doc,encoding='utf8')
print('OK',len(scores),sum(scores))
