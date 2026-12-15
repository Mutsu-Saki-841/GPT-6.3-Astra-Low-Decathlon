import sys
for i in [4,5,6]:
 f=open('数据/inputs/input_%02d.txt'%i); f.readline();f.readline()
 a=[l.split() for l in f];a.pop()
 def g(x):
  if x<8258:return ('in',)
  o,*p=a[x-8258];return (o,*map(int,p))
 def row(x):
  while g(x)[0]=='OR':
   _,u,v=g(x)
   if g(u)[0]!='AND' or g(v)[0]!='AND':return
   _,l,r=g(u);_,h,z=g(v)
   if g(h)!=('XOR',l,r):return
   yield x,l,r,z
   x=z
 w={4:16,5:8,6:32}[i]
 for x in range(8258,508258):
  r=list(row(x))
  if len(r)==w-1 and g(r[0][2])[0]=='AND':
   print(i)
   for k,l,v,z in r[:3]+r[-2:]:print(k,l,g(l),v,g(v),z,g(z))
   print([g(g(z)[t]) for t in (1,2)])
   break
