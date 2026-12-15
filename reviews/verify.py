"""Recompute first-submission scores from the archived reports using only Python's standard library."""
from decimal import Decimal as D, ROUND_HALF_UP
from pathlib import Path
import json,re

ROOT=Path(__file__).resolve().parent

def read(path):
    return json.loads((ROOT/path).read_text(encoding="utf-8-sig"),parse_float=D,parse_int=D)

def verify(ok,source):
    if not ok:
        raise ValueError("Mismatch: "+source)

def rubric(path):
    if path.endswith('.md'):
        rows=[]
        for line in (ROOT/path).read_text(encoding="utf-8-sig").splitlines():
            cols=[c.replace('*','').strip() for c in line.split('|')]
            if len(cols)>=6 and cols[3].isdigit() and 0<int(cols[3])<10:
                rows.append((cols[2],D(cols[3]),D(cols[4])))
        return rows
    return [(item['name'].strip(),item.get('max',item.get('max_score')),item['score']) for item in read(path)['items']]

papers=[
 ('starship',5,23,'starship/astra/result.json','starship/sol/result.json','84.6','86.3'),
 ('harbor',5,19,'harbor/astra/result.json','harbor/opus/评分表.md','87.2','86.4'),
 ('ae-editor',10,26,'ae-physics/astra/ae-editor/result.json','ae-physics/sol/ae-result.json','80.1','80.9'),
 ('jelly-tank',10,23,'ae-physics/astra/jelly-tank/result.json','ae-physics/sol/physics-result.json','83.7','78.8'),
 ('tower-defense',10,19,'tower-defense/astra/动态路由塔防-评分.json','tower-defense/sol/result.json','80.8','88.8'),
 ('nested-os',10,32,'nested-os/astra/操作系统嵌套-评分.json','nested-os/sol/result.json','81.2','80.6')]
aliases={'纵深与初始视角':'纵深层次与初始视角','常驻细小动态':'常驻的细小动态'}

def main():
    values=[]
    lean=read('formal-proof/评分.json')
    verify(len(lean['results'])==8 and sum(i['score'] for i in lean['results'])==lean['score']==100,'Lean')
    values.append(('formal-proof',5,lean['score']))
    math=read('math-olympiad/评分.json')
    verify(len(math['answers'])==24 and sum(i['score'] for i in math['answers'])==math['points']==153,'math')
    values.append(('math-olympiad',5,100*math['points']/math['maximum']))
    perf=read('performance/加权结果.json')
    for name,f in [('raytracing','results.json'),('circuit','result.json')]:
        score=read(f'performance/{name}/{f}')['score']
        verify(score==perf[name],name)
        values.append((name,5,score))
    games=read('conquest/report.json')
    verify(len(games['games'])==480 and games['wins']==446 and games['score']==D('99.7'),'conquest')
    values.append(('conquest',10,games['score']))
    for name,count,score in [('luban',8,'91.48'),('drawing',25,'69.72')]:
        first=read(name+'/评分.json')['results'][0]
        verify(len(first['items'])==count and first['total']==D(score),name)
        values.append((name,10,first['total']))
    for name,weight,count,file1,file2,total1,total2 in papers:
        a,b=rubric(file1),rubric(file2)
        verify(len(a)==len(b)==count,name)
        for rows,total in [(a,total1),(b,total2)]:
            verify(sum(row[1] for row in rows)==100 and sum(row[2] for row in rows)==D(total),name)
        score=D(0)
        for x,y in zip(a,b):
            label=aliases.get(y[0],y[0]) if name=='harbor' else y[0]
            verify(x[0]==label and x[1]==y[1] and 0<=x[2]<=x[1] and 0<=y[2]<=y[1],name+'/'+x[0])
            score+=(x[2]+y[2])*D('0.45')
        values.append((name,weight,score))
    for name,weight,score in values:
        print(f'{name:16} {weight:2}%  {score:.6f}')
    verify(len(values)==13 and sum(w for _,w,_ in values)==100,'weights')
    final=sum(w*s/100 for _,w,s in values)
    verify(final.quantize(D('0.01'),rounding=ROUND_HALF_UP)==D('81.32'),'final')
    print(f'13 tasks, 142 paired items. Weighted total = {final:.9f} -> 81.32')

if __name__=='__main__':
    main()

