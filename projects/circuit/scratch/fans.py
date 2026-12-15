import sys
from collections import Counter
for i in [1,3,4,7]:
 f=open('数据/inputs/input_%02d.txt'%i);f.readline()
 d=list(map(int,f.readline().split()))
 a=[l.split() for l in f];a.pop()
 def g(x):
  if x<8258:return []
  return list(map(int,a[x-8258][1:]))
 fan=Counter(int(x) for l in a for x in l[1:]);fan.update(d)
 print(i,Counter(fan[x] for x in d).most_common(10))
 cnt=[]
 for x in d:
  j=0
  while x>=8258 and fan[x]==1:
   y=g(x)
   if sum(fan[z]==1 for z in y)!=1:break
   x=next(z for z in y if fan[z]==1);j+=1
  cnt.append(j)
 print(Counter(cnt).most_common(20),max(cnt))
