import sys,os,random,ctypes,subprocess,tempfile,pathlib
D=0x9E3779B97F4A7C15
MASK=(1<<64)-1
def mix(x):
 z=(x+D)&MASK
 z=((z^(z>>30))*0xBF58476D1CE4E5B9)&MASK
 z=((z^(z>>27))*0x94D049BB133111EB)&MASK
 return z^(z>>31)
ops='AND OR XOR NAND NOR XNOR NOT MUX'.split()
def run(exe,f):
 with tempfile.TemporaryFile() as out:
  p=subprocess.Popen([exe,f],stdout=out,stderr=subprocess.PIPE,env=dict(os.environ,OMP_NUM_THREADS='16'),creationflags=subprocess.HIGH_PRIORITY_CLASS)
  assert ctypes.windll.kernel32.SetProcessAffinityMask(ctypes.c_void_p(int(p._handle)),65535)
  r=p.wait(timeout=60);out.seek(0)
  assert not r,(r,p.stderr.read())
  return [int(x,16) for x in out.read().split()]
def trial(i,F,G,O,M,T,kind):
 seed=random.getrandbits(64)
 B=F+66
 path='scratch/fuzz%d.txt'%i
 ids=list(range(B,B+G));random.shuffle(ids);ids=list(range(B))+ids
 graph=[];lines=[None]*G
 for k in range(B,B+G):
  t=random.randrange(8)
  def signal():
   if kind==1 and random.random()<.35:return random.randrange(2)
   if kind==2 and random.random()<.94:return random.randrange(max(0,k-32),k)
   return random.randrange(k)
  a=signal();b=signal();s=signal()
  if kind==1:
   if random.randrange(3)==1:b=a
   if random.randrange(3)==1:s=random.choice([a,b])
  p=[a] if t==6 else [s,a,b] if t==7 else [a,b]
  lines[ids[k]-B]=ops[t]+' '+' '.join(str(ids[x]) for x in p)
  graph.append((t,a,b,s))
 d=[random.randrange(G+B) for _ in range(F)]
 o=[random.randrange(G+B) for _ in range(O)]
 if G:
  d[0]=B+G-1;o[0]=d[0]
 if O>=5:o[1:5]=[0,1,2,66]
 if O>=8:o[-2:]=[d[0],d[0]]
 def join(x):return ' '.join(str(ids[y]) for y in x)
 with open(path,'w') as f:
  print(64,F,G,O,M,T,seed,file=f)
  print(join(d),file=f)
  if G:print(*lines,sep='\n',file=f)
  print(join(o),file=f)
 if G>=200000:
  expected=run('数据/reference.exe',path)
 else:
  expected=[0]*M
  ff=[0]*F
  z=[mix(seed^m) for m in range(M)]
  for t in range(T):
   pi=[0]*64
   for m in range(M):
    x=mix(z[m]+t*D)
    for b in range(64):pi[b]|=((x>>b)&1)<<m
   sig=[0,-1]+pi+ff
   for op,a,b,s in graph:
    x=sig[a];y=sig[b]
    sig.append((x&y,x|y,x^y,~(x&y),~(x|y),~(x^y),~x,(~sig[s]&x)|(sig[s]&y))[op])
   ff=[sig[k] for k in d]
   for j,k in enumerate(o):
    h=mix(t*O+j)
    for m in range(M):
     if sig[k]>>m&1:expected[m]^=h
 actual=run(sys.argv[1],path)
 assert expected==actual,(i,F,G,M,T,expected[:3],actual[:3])
 print(i,'ok',F,G,M,T,flush=True)
random.seed(int(sys.argv[2]))
trial(0,1,0,1,1,1,0)
trial(1,1,0,64,511,64,1)
for i in range(2,20):trial(i,random.randint(1,32),random.randint(1,512),random.randint(1,64),random.choice([63,64,65,127,257,512]),random.randint(2,20),i%3)
for i in range(20,29):trial(i,random.choice([1,32,8192]),random.choice([1024,13000,66000,100000]),64,512,4,i%3)
trial(29,8192,500000,64,4096,512,0)

