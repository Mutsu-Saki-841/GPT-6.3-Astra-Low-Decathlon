from pathlib import Path
import json
from statistics import mean
from collections import Counter
D=Path(__file__).resolve().parent
def data(n):return json.loads((D/f'{n}.json').read_text(encoding='utf8'))
def entry(s):
 return [round(mean(b['p'][1] for b in s['balls'] if b['id']==i),3) for i in range(3)] if s['balls'] else []
out={}
for n in ['tank','inverted','high','AB_empty','AB_low','AB_rapid']:
 if not (D/f'{n}.json').exists():continue
 d=data(n);ss=d['samples'];last=next(s for s in ss if s['tick']==360)
 w=[s for s in ss if 360<s['tick']<=840];a=out[n]={'params':ss[0]['params'],'Y3':entry(last),'surface3':last['topAvg'],'meanY3':last['meanY'],'maxBubbles':max(s['bubbles'] for s in ss),'nodes':dict(Counter(str(x[0]) if x[0]!='noise' else 'noise'+str(x[1]) for x in d['notes']))}
 if w:a.update(maxFoam=max(s['foam'] for s in w),peak95=max(s['p95'] for s in w),peak=max(s['maxSurface'] for s in w),avgFoam=mean(s['foam'] for s in w),waveStroke=[round(s['stroke'],3) for s in w],Yend=entry(ss[-1]),endFoam=ss[-1]['foam'],endStroke=ss[-1]['stroke'],veloRangeById=[round(max(abs(b['v'][0]) for s in w for b in s['balls'] if b['id']==i),3) for i in range(3)])
 print(n,a)
print('2nd',len(data('second')['sample']['balls']),len(data('second')['notes']),len(data('tank')['notes']))
for n in ['soft','hard','normal','heavy','light','crack','multi','offset']:
 d=data(n);ss=d['samples'];a=out[n]={'params':ss[0]['params'],'minCenterSkinY':min(s['g'][0]['mid'] for s in ss),'maxWidth':max(s['g'][0]['width'] for s in ss),'minBallY':min(s['balls'][0]['p'][1] for s in ss),'minVolRatio':min(g['vol'] for s in ss for g in s['g']),'maxVolRatio':max(g['vol'] for s in ss for g in s['g']),'maxBalls':max(len(s['balls']) for s in ss),'maxParts':max(len(s['g']) for s in ss),'nodes':dict(Counter(str(x[0]) if x[0]!='noise' else 'noise'+str(x[1]) for x in d['notes']))}
(D/'metrics.json').write_text(json.dumps(out,indent=2),encoding='utf8')
