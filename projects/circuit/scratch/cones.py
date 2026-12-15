import sys,collections
for i in map(int,sys.argv[1:]):
 f=open('数据/inputs/input_%02d.txt'%i)
 f.readline()
 d=list(map(int,f.readline().split()))
 a=[l.split() for l in f]; out=list(map(int,a.pop()))
 def dump(x,depth):
  if x<8258 or not depth:return str(x)
  op,*p=a[x-8258];return op+'('+','.join(dump(int(y),depth-1) for y in p)+')'
 print(i,dump(d[0],4),dump(out[0],4))
 for seq in (d,out):
  stack=seq[:]; seen=set(); g=collections.Counter()
  while stack:
   x=stack.pop()
   if x in seen:continue
   seen.add(x)
   if x>=8258:
    op,*p=a[x-8258];g[op]+=1;stack.extend(map(int,p))
  print(len(seen),g,flush=True)
