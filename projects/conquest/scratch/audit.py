import json,glob,sys
maxima=[0,0];bad=late=count=0
for path in glob.glob(sys.argv[1]+'/*.jsonl'):
 with open(path) as f:
  seat=int(json.loads(next(f))['players'][0]['label']!='A')
  for l in f:
   try:r=json.loads(l)
   except:break
   if r['type']!='turn':continue
   p=r['players'][seat];t=int(r['turn']>1)
   maxima[t]=max(maxima[t],p['timing']['cpu_ms'])
   bad+=p['commands']!=p['applied']
   late+=p['timing']['cpu_timeout'];count+=1
print(count,maxima,bad,late)
