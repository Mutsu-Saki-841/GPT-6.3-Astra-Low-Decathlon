from collections import Counter
import sys
for i in map(int,sys.argv[1:]):
 f=open('数据/inputs/input_%02d.txt'%i)
 f.readline()
 d=list(map(int,f.readline().split()))
 a=[l.split() for l in f]; out=list(map(int,a.pop()))
 stack=out[:]; seen=set(); g=Counter(); ff=set()
 while stack:
  x=stack.pop()
  if x in seen: continue
  seen.add(x)
  if x>=8258:
   op,*p=a[x-8258];g[op]+=1;stack.extend(map(int,p))
  elif x>=66:
   ff.add(x);stack.append(d[x-66])
 print(i,len(seen),len(ff),g,flush=True)
 print(Counter(a[x-8258][0] for x in d if x>=8258),flush=True)
 if i>=7:
  def dump(x,depth):
   if x<8258 or not depth:return str(x)
   op,*p=a[x-8258];return op+'('+','.join(dump(int(y),depth-1) for y in p)+')'
  print(dump(d[0],4),dump(d[4096],3),dump(out[0],3))
