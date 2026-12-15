import sys,subprocess,struct
sys.path.insert(0,"数据")
import rt_eval
rt_eval.bind_self("16-27")
import numpy as np
from pathlib import Path
p=Path('scratch')
data=Path("数据/inputs/input_01.bin").read_bytes()
exe=sys.argv[1]
for k,(w,h,s,a,d,n) in enumerate([(507,403,1,3,8,176522),(389,297,8,64,1,176522),(385,289,256,0,8,7),(401,305,9,1,4,529566)]):
 f=p/('extra%d.bin'%k)
 hdr=struct.pack('<8I',0x31544252,w,h,s,a,d,n,789+k)
 eye=np.frombuffer(data[32:96],np.float32).copy()
 eye[0]+=1.01*(k-2)
 tri=np.frombuffer(data[96:],np.float32).reshape(-1,13)
 if k==3:
  tri=np.tile(tri,(3,1))
  for j in range(1,3):
   tri[176522*j:176522*(j+1),1:9:3]+=j*8.1
 if k==2:tri=tri[np.argsort(np.ptp(tri[:,:9].reshape(-1,3,3),1).max(1))[-7:]]
 f.write_bytes(hdr+eye.tobytes()+tri.tobytes())
 for path,out in [('数据/reference.exe','ref'),(f'scratch/{exe}.exe',exe)]:
  subprocess.run([path,str(f),str(p/(out+str(k)+'.bin'))],check=True,timeout=120)
 x=np.fromfile(p/('ref'+str(k)+'.bin'),'f').reshape(-1,3)
 y=np.fromfile(p/(exe+str(k)+'.bin'),'f').reshape(-1,3)
 delta=y-x
 mask=(np.abs(delta)<=.003+.002*np.abs(x)).all(1)
 print(k,'finite',np.isfinite(y).all(),'different pixels',(~mask).sum(),'bias',delta[mask].mean(0),'rmse',np.mean(delta[mask]**2)**.5,flush=True)
