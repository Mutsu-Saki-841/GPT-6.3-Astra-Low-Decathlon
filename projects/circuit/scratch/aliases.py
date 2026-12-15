import pathlib,sys,itertools
exec(pathlib.Path('scratch/fuzz.py').read_text(encoding='utf-8-sig').split('def trial')[0])
for index,(F,M) in enumerate([(32,79),(8192,512)]):
 n=F+66
 gates=['NOT 2','NOT 3','NOT 66']
 wires=[0,1,2,3,66,n,n+1,n+2]
 ops=['AND','OR','XOR','NAND','NOR','XNOR','NOT','MUX']
 for op in ops:
  for x in itertools.product(wires,repeat=3 if op=='MUX' else 1 if op=='NOT' else 2):
   gates.append(op+' '+' '.join(map(str,x)))
 if index==0:gates=gates[:512]
 else:gates=gates*15
 path='scratch/aliases%d.txt'%index
 with open(path,'w') as f:
  print(64,F,len(gates),64,M,11,18446744073709551615,file=f)
  print(2,*[n+(k*47)%len(gates) for k in range(1,F)],file=f)
  print(*gates,sep='\n',file=f)
  print(*[n+(k*173+11)%len(gates) for k in range(64)],file=f)
 assert run(sys.argv[1],path)==run('数据/reference.exe',path)
 print('aliases',index,'pass')
