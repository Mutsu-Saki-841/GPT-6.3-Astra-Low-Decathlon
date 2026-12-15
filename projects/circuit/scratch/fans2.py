from collections import Counter
for i in [1,2,3,4,7]:
 f=open('数据/inputs/input_%02d.txt'%i);f.readline()
 d=list(map(int,f.readline().split()))
 a=[l.split() for l in f];a.pop()
 g=[[]]*8258+[list(map(int,l[1:])) for l in a]
 fan=Counter(z for p in g for z in p);fan.update(d)
 seen=set()
 def dfs(st):
  while st:
   x=st.pop()
   if x in seen:continue
   seen.add(x)
   st.extend(g[x])
 dfs([x for x in d if fan[x]>1])
 print(i,'nofinal',len(seen),Counter(a[x-8258][0] for x in range(8258,len(g)) if x not in seen))
 cells=[0]*len(g)
 def visit(x):
  if x in seen:return 0
  n=0;st=[x]
  while st:
   x=st.pop()
   if x in seen:continue
   seen.add(x);n+=1
   st.extend(g[x])
  return n
 print(sorted([visit(x) for x in d], reverse=True)[:12],flush=True)
