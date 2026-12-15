import glob,json,sys
for p in glob.glob(sys.argv[1]):
 f=open(p);s=json.loads(next(f))['initial_state']
 print(p,' '.join('%d:%d/%d'%(i,a['troops'],a['growth']) for i,a in enumerate(s['nodes'])))
 for l in f:
  r=json.loads(l)
  if r['type']!='turn':break
  s=r['state']
  print(r['turn'],*(sum(a['growth'] for a in s['nodes'] if a['owner']==i) for i in (1,2)),*(' '.join('%d>%d:%d'%tuple(c) for c in a['commands'])+' |' for a in r['players']))
  if r['turn']>=int(sys.argv[2]):break
