import pathlib,sys
exec(pathlib.Path('scratch/fuzz.py').read_text(encoding='utf-8-sig').split('def trial')[0])
for i in range(4):
 F,G,T=8192,500000,5
 B=F+66;N=B+G
 path='scratch/long%d.txt'%i
 with open(path,'w') as f:
  print('64 8192 500000 64 256',T,2**64-1,file=f)
  print(*[N-1-k if k<4096 else (k%4096)+66 for k in range(F)],file=f)
  for k in range(B,N):
   a=(k-1 if k>B else 2)
   if i==0:print('XOR',a,a,file=f)
   if i==1:print('NOT',a,file=f)
   if i==2:print('MUX',2+k%64,a,66+k%F,file=f)
   if i==3:print(['AND','OR','XOR','NAND','NOR','XNOR'][k%6],a,(k-40000 if k>B+40000 else k%64+2),file=f)
  print(*(list(range(66,98))+list(range(N-32,N))),file=f)
 ref=run('数据/reference.exe',path)
 actual=run(sys.argv[1],path)
 assert ref==actual,i
 print('stress',i,'ok',flush=True)
