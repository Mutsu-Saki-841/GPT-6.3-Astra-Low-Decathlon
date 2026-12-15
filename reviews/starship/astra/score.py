from pathlib import Path
from decimal import Decimal
import re,json,hashlib,html
D=Path(__file__).resolve().parent
R=D.parents[1]
guide=R/'source/topics/十项全能/评分/视觉设计与渲染/星际战舰编队'
raw=(guide/'评分表_6.1Sol.md').read_text(encoding='utf-8-sig')
data="""3.8|16 33 60 111|舰首双叉、护卫外伸的两翼和小艇短鳍都围住一道亮色，白壳、藏蓝夹层与青橙灯带延续进四舱，长廊尤其能用换色区别用途。
7.0|9 16 21 33|开场斜俯视能同时读出双叉长首、隆起的阶梯背脊和宽尾，近卫只及侧壳一段，小艇更小，正侧面几段平行长壳的厚薄变化略少。
5.6|16 24 31 207|侧掠能看清错层壳板、暗槽、连梁和小艇短鳍，腹面向下展开的肋架较少进入视野，绕到尾部也难辨喷口内腔的深度。
4.0|9 16 162 177|近卫的紧肩短翼与前卫的长中轴、分离侧舱可以分辨，但侧面轮廓都以相似的扁平阶梯舱体收头，尾部造型变化有限。
4.7|9 16 196 216|近舰扫过画缘时能从空隙看见上下错开的后排，拉到舰尾又能看清旗舰居中、两翼外展的完整编组，少数近舰在侧视下叠成一片。
2.8|16 87 182 194|壳片、发光槽、小艇、飞行实体和碎块都有统一方格与有厚度的阶面，少数舱内大面主要靠表面格线显示颗粒。
3.2|16 122 162 182|旗舰中槽和两排炮座、近卫双管、前卫橙色槽列及飞行中的白色弹体都可辨，但主炮基部与炮身埋在舰首长壳里，独立体量不突出。
5.8|126 135 150 165 182|青色逐段蓄光和持续亮束、短尾脉冲、橙色点射与分批弧线很容易区分，近防闪光偏弱，导弹长尾近看有明显的串珠感。
4.0|138 144 157 172 194|亮缝张开后能从大块之间看到背景，余光退去仍有碎屑翻滚，但几次命中都趋向相似的大块分离，脉冲逐次凿缺和近防局部剥落不够鲜明。
4.5|197 201 205 216|旗舰先起盾、各排小盾接续撑开，透过弧面仍读得出舰列和细波纹，壳面主要整体染青，局部亮波扫过的层次偏弱。
3.2|33 40 55 213 225|离港、伴飞、返航和编队微调均有画面依据，开盾后尾焰明显拉长，但开火前外展和后段全队提速的位移感弱于尾焰变化。
3.7|57 62 72|横移时能看见分层控制台、悬屏、跨梁和窗外舰列，中央旋转投影与亮台同色叠在一起，细小舰形和航迹难以读清。
5.2|75 84 90 98|镜头由仰视升到俯视，层层外廊、横向支撑与反向转动的环带显出巨大中空跨度，内层流光和呼吸明暗不如外圈转动明显。
4.2|36 43 51 56|地面导线贯穿一排排泊位，维修架和跨舱梁从小艇上方逐次掠过，远端出口明确，中途缺少能把长舱分出几段的次级舱口。
3.2|99 105 111 118|两侧装置依次合分，上下青色光块把视线引到橙色腔口，近处夹臂体量足，但槽列形态和各批流光节奏较单一。
2.5|120 150 182 195|星云、星点与行星弧边拉开远景，前后岩体有视差和局部孔洞，但多块未受击陨石的外轮廓与断层走向雷同。
2.4|9 16 27 120|暖侧光和冷色阴面能分出白甲、背脊和暗槽，固定灯带本身鲜明，光落到邻近阶面上的衰减与反射较浅。
1.5|16 31 72 204|主体边界总体稳定，暗件与浅壳明度分得开，但多种壳面高光相近，局部细边有杂纹，强光下白甲与发光面容易并成一片。
3.6|12 16 26 33 98|近舰掠过后整艘旗舰和后列展现，随后贴壳找到小艇，四处内景也都有移动参照，外景从局部拉出全阵的过程略短。
3.2|35 36 56 57 74 75 98 99|沿侧壳接入机库和沿核心上升的视差有力度，若干换舱硬切在纵向推进、横移与仰视之间直接换向，视线需要重新找中心。
2.6|129 135 142 148 163 168 183 194|主炮和导弹段能一路从发射处看到岩体分开，脉冲段前景残块稍拥挤，近防段原发射舰很快滑出下沿，四次动作之间衔接偏分段。
2.9|228 239 0 6|尾段绕行直接跨过循环点，航向和构图延续，盾光在片头渐薄，未见陨石当场复原，交界处细盾纹有轻微相位变化。
1.0|0 85 239|本地自动播放、单段重置、按帧定位、锁帧和退出恢复均通过，3 与 60 fps 同为 80 秒，抽查 22 个时刻的原始像素单通道最大差为 1/255。"""
brief='主炮命中后，镜头追到裂开的岩体，余光散尽还能看见断面翻转。可惜后面三次命中也大多沿用这一种裂法。'
rows=data.splitlines()
fmt=lambda n:f'{n:.1f}'
it=[];groups=[];lines=[]
for l in raw.splitlines():
 if l.startswith('### '):
  m=re.match(r'### [一二三四五]、(.+?)（共 (\d+) 分）',l)
  groups.append(dict(name=m[1],max_score=int(m[2])))
 if l.startswith('| ') and l.split('|')[2].strip().isdigit():
  name,cap=[a.strip() for a in l.split('|')[1:3]]
  score,frames,reason=rows[len(it)].split('|')
  assert 0<=float(score)<=int(cap)
  it.append(dict(id=len(it)+1,category=groups[-1]['name'],name=name,max_score=int(cap),score=float(score),reason=reason,frames=list(map(int,frames.split()))))
  l=re.sub(r'\|\s*\|$','| '+score+' |',l)
 lines.append(l)
for g in groups:
 vals=[x for x in it if x['category']==g['name']]
 assert g['max_score']==sum(x['max_score'] for x in vals)
 g['score']=float(sum(Decimal(str(x['score'])) for x in vals))
assert len(it)==len(rows)==23 and len(groups)==5 and sum(g['max_score'] for g in groups)==100
total=sum(Decimal(str(g['score'])) for g in groups)
print(groups,total)
table='\n'.join(lines).replace('（GPT 6.1 Sol）','（独立实评）').replace('本表总分（满分 100）：','本表总分（满分 100）：'+fmt(total))
table=table.split('（禁止端水')[0]+brief+'\n'
(D/'星际战舰编队-评分表.md').write_text(table,encoding='utf8')
tests=json.loads((D/'tests.json').read_text())
px=json.loads((D/'pixels.json').read_text())
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
assert len(set(tests['timeline']))==240 and all(sha(D/'frames'/f'{i}.jpg')==s for i,s in enumerate(tests['timeline']))
files={p.name:sha(p) for p in (D/'交卷').iterdir() if p.is_file()}
assert all(sha(R/'runs/starship'/k)==v for k,v in files.items())
assert tests['locked'] and tests['auto'] and tests['restart'] and not tests['errors'] and tests['formal']['frames']==4800
assert len(px['cross'])==22 and max(a['max'] for a in px['cross'])==1
result=dict(task='星际战舰编队',work='潮汐阵列',review='独立实评，未合并其他评分员，未折算',total=float(total),max_score=100,summary=brief,categories=groups,items=it,frame_reference='frames/{i}.jpg，i 从 0 起，时刻为 i/3 秒',files_sha256=files)
(D/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
