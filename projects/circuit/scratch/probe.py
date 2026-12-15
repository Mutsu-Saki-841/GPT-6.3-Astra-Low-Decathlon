from collections import Counter
for i in range(1,10):
 f=open('数据/inputs/input_%02d.txt'%i)
 print(f.readline().strip())
 d=list(map(int,f.readline().split()))
 a=[l.split() for l in f]; out=a.pop()
 print(d[:8],d[4096:4104],out[:6],Counter(x[0] for x in a))
 print(a[:5])
