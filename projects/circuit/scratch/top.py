from collections import Counter,defaultdict
import sys
for i in map(int,sys.argv[1:]):
 f=open('数据/inputs/input_%02d.txt'%i); f.readline()
 d=list(map(int,f.readline().split()))
 a=[l.split() for l in f]; out=list(map(int,a.pop()))
 g={i:(o,*map(int,p)) for i,(o,*p) in enumerate(a,8258)}
 def op(x):return g[x][0] if x>=8258 else 'FF' if x>=66 else 'PI'
 fan=Counter(x for o,*p in g.values() for x in p)
 fan.update(d)
 if i<=6:
  xp={(x,y):v for v,(o,x,*q) in g.items() if o=='XOR' for y in q}
  fa={}
  for r,(o,*p) in g.items():
   if o!='OR' or any(op(x)!='AND' for x in p):continue
   for u,v in [p,p[::-1]]:
    _,x,y=g[u];_,h,z=g[v]
    if xp.get((x,y))==h and (h,z) in xp:
     fa[r]=(x,y,z,h,u,v,xp[h,z])
  print(i,len(fa),Counter(tuple(op(t) for t in p[:3]) for p in fa.values()).most_common(12))
  print(Counter(tuple(fan[t] for t in p[3:6]) for p in fa.values()).most_common())
  S={p[-1] for p in fa.values()}
  def kind(x):return 'carry' if x in fa else 'sum' if x in S else op(x)
  print(Counter(tuple(kind(t) for t in p[:3]) for p in fa.values()).most_common(14))
  print(Counter(fan[r] for r in fa),Counter(fan[r] for r in S))
  print(Counter(tuple(kind(y) for y in g[t][1:]) for p in fa.values() for t in p[:3] if kind(t)=='AND').most_common(10))
  for x,p in list(fa.items())[:2]:print(x,p,[g.get(t) for t in p[:3]])
 else:
  layers={x:0 for x in range(66,4162)}
  for j in range(1,10):
   cur=[(r,s,x,y) for r,(o,s,*p) in g.items() if o=='MUX' for x,y in [p] if layers.get(x)==layers.get(y)==j-1]
   if not cur:break
   layers.update({r:j for r,*_ in cur})
   print(i,j,len(cur),len(set(s for _,s,*_ in cur)),Counter(fan[r] for r,*_ in cur).most_common(5),Counter(s for _,s,*_ in cur).most_common(4))
  print('writes',Counter(g[x][0] for x in d[:4096]),'taps',Counter(layers.get(x) for x in d[4096:]),flush=True)
