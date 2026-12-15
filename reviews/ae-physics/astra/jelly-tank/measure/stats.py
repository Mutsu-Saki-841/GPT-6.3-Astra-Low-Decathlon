from pathlib import Path
import json
from statistics import mean
D=Path(__file__).resolve().parent
for p in sorted(D.glob('*.json')):
 d=json.loads(p.read_text(encoding='utf8'))
 if p.stem=='controls':
  print('controls',[(s['tick'],s['paused'],s['slow'],s['audio']) for s in d])
 elif p.stem=='second': print('second',len(d['sample']['balls']),len(d['notes']),d['sample']['aud'])
 else:
  ss=d['samples']
  if ss[0]['tank']:
   def vals(s):return [round(mean(b['p'][1] for b in s['balls'] if b['id']==i),3) for i in range(3)]
   print(p.stem,ss[0]['params'],len(ss),sorted(set(str(v[0]) for v in d['notes'])))
   print('group Y',vals(ss[5]),vals(ss[-1]))
   print('peakfoam',max(s['foam'] for s in ss[6:]) if len(ss)>6 else None,'bubble peak',max(s['bubbles'] for s in ss),'avg water Y',[(round(s['meanY'],3),round(s['topAvg'],3) if s['topAvg'] else 0) for s in [ss[0],ss[5],ss[-1]]])
   if len(ss)>6: 
    print('amp stroke, p95, peak, foam, balls',[(s['tick'],round(s['stroke'],2),round(s['p95'],2),round(s['maxSurface'],2),s['foam'],vals(s)) for s in ss[6::3]])
  else:
   print(p.stem,ss[0]['params'], 'parts',len(ss[-1]['g']),'sounds',sorted(set(str(v[0]) for v in d['notes'])))
   print('min topcenter y,max width,vol,min ball y,peak b.y after,rebound',round(min(s['g'][0]['mid'] for s in ss),3),round(max(s['g'][0]['width'] for s in ss),3), [round(k(g['vol'] for s in ss for g in s['g']),4) for k in (min,max)],round(min(s['balls'][0]['p'][1] for s in ss),3),round(max(s['balls'][0]['p'][1] for s in ss[9:]),3),round(max(s['balls'][0]['v'][1] for s in ss),3))
   if p.stem in ['hard','normal','soft','offset','multi']:print([(s['tick'],round(s['g'][0]['mid'],2),round(s['balls'][0]['p'][0],2),round(s['balls'][0]['p'][1],2),len(s['balls']),len(s['g'])) for s in ss[::2]])
