for i in [1,4,7]:
 f=open('数据/inputs/input_%02d.txt'%i);f.readline();f.readline()
 a=[l.split() for l in f];out=list(map(int,a.pop()))
 def leaves(x):
  if x<8258:return [x]
  return leaves(int(a[x-8258][1]))+leaves(int(a[x-8258][2]))
 print(i,leaves(out[0])[:20],leaves(out[1])[:10])
