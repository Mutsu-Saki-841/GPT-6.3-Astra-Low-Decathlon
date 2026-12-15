import sys
from collections import Counter
for i,w in [(7,32),(8,64),(9,16)]:
 f=open('数据/inputs/input_%02d.txt'%i);f.readline()
 d=list(map(int,f.readline().split()))
 a=[l.split() for l in f];a.pop()
 def g(x):
  if x<8258:return []
  return list(map(int,a[x-8258][1:]))
 fan=Counter(z for p in a for z in p[1:]);fan.update(map(str,d))
 x=d[:4096]
 while all(t>=8258 and a[t-8258][0]=='MUX' for t in x):
  s,x,b=map(list,zip(*map(g,x)))
  print(i,len(set(s)),len(set(b)),s[:1],b[:1],Counter(fan[str(z)] for z in x).most_common(2))
 print(x[:6],flush=True)
