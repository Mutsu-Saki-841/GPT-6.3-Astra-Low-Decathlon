from pathlib import Path
from decimal import Decimal as Dec
from PIL import Image
import numpy as np,hashlib,json,re,html
D=Path(__file__).resolve().parent
R=D.parents[1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def calc(seq):return float(sum(Dec(str(x['score'])) for x in seq))
def load(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def dump(p,obj):p.write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf8')
for ae in [True,False]:
 key='ae-editor' if ae else 'jelly-tank'
 name='AE风味动效设计编辑器' if ae else '果冻冲击与造浪水槽'
 g=R/'source/topics/十项全能/评分'/('复杂交互应用' if ae else '物理模拟')/name
 d=D/key
 sc=(d/'scores.txt').read_text(encoding='utf-8-sig').splitlines()
 table=(g/'评分表_6.1Sol.md').read_text(encoding='utf-8-sig')
 note=('换成“金”后，字块、锤击变形和火星一起更新。最影响实际制作的是画布空间手柄报错，变形中的碰撞面也会漏接粒子。' if ae else '正中能吞住大半颗球，连击后四块还会弹动。近端浪峰翻落很清楚，到了远壁，拍击、回落和反射就难以分辨了。')
 cats=[];it=[];lines=[]
 for line in table.splitlines():
  if line.startswith('### '):
   m=re.match(r'### [一二三四五六七八]、(.+?)（共 (\d+) 分）',line)
   cats.append(dict(name=m[1],max_score=int(m[2])))
  if line.startswith('| ') and line.split('|')[2].strip().isdigit():
   title,cap,criterion=[s.strip() for s in line.split('|')[1:4]]
   score,evidence,reason=sc[len(it)].split('|')
   assert 0<=float(score)<=int(cap)
   f=evidence.split()
   assert all((d/e).is_file() for e in f)
   it.append(dict(id=len(it)+1,name=title,category=cats[-1]['name'],max_score=int(cap),score=float(score),reason=reason,evidence=f))
   line=re.sub(r'\|\s*\|$','| '+score+' |',line)
  lines.append(line)
 for cat in cats:
  vals=[x for x in it if x['category']==cat['name']]
  cat['score']=calc(vals)
  assert sum(x['max_score'] for x in vals)==cat['max_score']
 total=calc(it)
 assert len(sc)==len(it)==(26 if ae else 23) and sum(x['max_score'] for x in cats)==100 and total==calc(cats)
 table='\n'.join(lines).replace('（GPT 6.1 Sol）','（独立实评）').replace('本表总分（满分 100）：',f'本表总分（满分 100）：{total:.1f}').split('（禁止端水')[0]+note+'\n'
 scores=[float(s.split('|')[-2]) for s in table.splitlines() if s.startswith('| ') and s.split('|')[2].strip().isdigit()]
 assert scores==[i['score'] for i in it]
 (d/'评分表.md').write_text(table,encoding='utf8')
 files={p.name:sha(p) for p in (d/'交卷').iterdir() if p.is_file()}
 assert all(sha(R/'runs'/key/f)==v for f,v in files.items())
 log=load(d/'preview.json');assert not log['errors']
 tests=[];frames=[]
 for o in log['runs']:
  assert len(o['samples'])==o['frames'] and o['clock'] and len(set(x[1] for x in o['samples']))>4
  for i,(f,h) in enumerate(o['samples']):
   assert sha(d/(f+'.jpg'))==h
   frames.append([f+'.jpg',o['id']+'　'+format(i/o['fps'],'.2f')+' 秒'])
  for i,j,exact in o['tests']:
   assert i*o['other']['fps']==j*o['fps']
   p,q=o['samples'][i][0]+'.jpg',f"extra-{o['id']}-{j}.jpg"
   a,b=[np.asarray(Image.open(d/f),dtype=np.int16) for f in [p,q]]
   diff=np.abs(a-b)
   tests.append(dict(preview=p,comparison=q,mean_abs_rgb=float(diff.mean()),fraction_pixels_over20=float((diff.max(2)>20).mean())))
 dump(d/'comparison.json',tests)
 print(name,total,cats,len(frames),len(tests),max(x['mean_abs_rgb'] for x in tests))
 dump(d/'result.json',dict(task=name,review='按原题及官方评分表独立实评，未合并其他评委，未打折',total=total,max_score=100,categories=cats,items=it,summary=note,files_sha256=files))
 intro=('本机无窗口 Chrome 以 1920 × 1080 显示完整编辑器。3 fps 预览共 45 帧，60 fps 返回 900 帧，抽查 6 组同刻画面。另用 4K 窗口抽帧。题面 4.2 没有单独分值。'
 if ae else '本机无窗口 Chrome 以 1920 × 1080 逐帧检查四段演示。5 fps 预览共 182 帧，另以 10 fps 顺序推进全片，比较每段首、中、末共 12 组同刻画面。4K 窗口另测正中初帧。音效依据源码与实际音频节点。')
 check=('从空工程建矩形和椭圆，设置位置关键帧、表达式与节点，验证保存重开。示例在第 8.33 秒把“火”换为“金”，跳走再返回、撤销和重做的画布哈希分别与对应状态一致。双击位置关键帧创建空间手柄时报错，复现记录见第 2 项。'
 if ae else '固定落高 2.4、质量 2.7、抗裂 3，把硬度由 1.8 调到 0.2，果冻最大宽度由 2.831 增至 3.280。另每隔 0.8 秒释放 16 球，共 64 球，第 3.2 秒有效水柱平均顶高约 1.96，同刻空槽约 1.82。此处比较的是估计液面，不能视为精确水量。')
 gallery=([('fire.png','原字 · 火'),('gold.png','改字 · 金'),('nodes.jpg','空工程 · 圆环分布'),('measure/ui-focus.png','倾斜孔板 · 景深')] if ae else [('frames/jelly-center-9.jpg','正中 · 1.8 秒'),('frames/jelly-multi-17.jpg','连击 · 3.4 秒'),('frames/tank-full-4.jpg','入水 · 0.8 秒'),('frames/tank-full-66.jpg','翻卷 · 13.2 秒')])
 method='measure/取证说明.md' if ae else 'measure/说明.md'
 css="""*{box-sizing:border-box}body{background:#111622;color:#e9edf6;font:16px/1.65 system-ui,"Microsoft YaHei",sans-serif;margin:0}main{width:min(1060px,93%);margin:32px auto 80px}h1{font-size:clamp(24px,3vw,36px);margin:15px 0}small,a{color:#88d9ef}a{text-underline-offset:4px}h2{font-size:21px;margin:35px 0 6px}p{margin:6px 0;color:#c8d1df}b{color:#ffbf88;float:right;font-variant-numeric:tabular-nums}nav{display:flex;gap:14px;flex-wrap:wrap;margin:16px 0}aside{background:#1e2738;padding:20px;border-radius:10px;margin:18px 0}section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}img{display:block;width:100%;border-radius:6px}section img{aspect-ratio:16/9;object-fit:contain;background:#121722}article{border-top:1px solid #343f50;padding:13px 0}article a{font-size:14px;margin:0 16px 0 0;display:inline-block}input{width:100%;accent-color:#76d0e5}button{background:#324661;border:0;color:white;border-radius:5px;padding:7px 12px;margin:3px;cursor:pointer}output{font-size:15px;color:#ffc083}summary{cursor:pointer}@media(max-width:670px){section{grid-template-columns:1fr}h1 b{float:none;display:block}aside{padding:12px}}"""
 doc=f'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>{name} · 独立评分</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style><main><small>十项全能　 /　 GPT-6.3 Astra Low　 /　 独立实评</small><h1><b>{total:.1f} / 100</b>{name}</h1><p>{note}</p><aside>'
 for i,c in enumerate(cats):
  doc+=f'<div><b>{c["score"]:.1f} / {c["max_score"]}</b><a href="#c{i}">{c["name"]}</a></div>'
 doc+='</aside><section>'+''.join(f'<a href="{f}" target="_blank"><img src="{f}" alt="{label}">{label}</a>' for f,label in gallery)+'</section>'
 doc+=f'<h2>测试记录</h2><p>{intro}</p><p>{check}</p><p>交卷副本用于页面操作和截图。另在测试副本调用原有函数，记录参数及内部状态。功能以实际交付质量计分，未改动原作，未合并其他评委或打折。</p><nav><a href="评分表.md">原格式评分表</a><a href="result.json">分项 JSON</a><a href="{method}">取证说明</a><a href="preview.json">导出日志</a><a href="comparison.json">同刻对比</a><a href="4k.jpg">4K 窗口截图</a></nav>'
 doc+='<details open><summary>演示逐帧预览</summary><aside><a target="_blank" id="full"><img id="pic" alt="演示截图"></a><input type="range" min="0" value="0" aria-label="帧序号" id="seek"><button id="prev">上一帧</button><button id="next">下一帧</button>　<output id="stamp"></output><div>'
 for i,(f,t) in enumerate(frames):
  if t.endswith('　0.00 秒'):doc+=f'<button data-i="{i}">{t.split()[0]}</button>'
 doc+='</div></aside></details>'
 for i,c in enumerate(cats):
  doc+=f'<h2 id="c{i}"><b>{c["score"]:.1f} / {c["max_score"]}</b>{c["name"]}</h2>'
  for x in it:
   if x['category']!=c['name']:continue
   doc+=f'<article><b>{x["score"]:.1f} / {x["max_score"]}</b><strong>{x["id"]:02d}　{x["name"]}</strong><p>{html.escape(x["reason"])}</p>'
   for n,f in enumerate(x['evidence']):
    label=('数据' if f.endswith('json') else '截图')+str(n+1)
    doc+=f'<a href="{f}" target="_blank">{label}</a>'
   doc+='</article>'
 doc+='<script>const frames='+json.dumps(frames,ensure_ascii=False)+""",q=id=>document.getElementById(id),s=q('seek');s.max=frames.length-1;function show(i){s.value=i;const [f,t]=frames[+s.value];q('pic').src=q('full').href=f;q('stamp').textContent=t}q('prev').onclick=()=>show(+s.value-1);q('next').onclick=()=>show(+s.value+1);s.oninput=()=>show(+s.value);document.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>show(b.dataset.i));show(0)</script></main></html>"""
 assert all((d/f).is_file() for f in re.findall('href="([^"#]+)"',doc))
 (d/'审核报告.html').write_text(doc,encoding='utf8')
