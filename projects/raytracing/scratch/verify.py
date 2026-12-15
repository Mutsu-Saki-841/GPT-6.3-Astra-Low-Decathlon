import sys,subprocess
sys.path.insert(0,"数据")
from rt_eval import bind_self
bind_self("16-27")
import numpy as np
from pathlib import Path
p=Path("scratch")
name=sys.argv[1]
for j in range(5):
 f=p/('extra%d.bin'%j) if j<4 else Path('数据/sample.bin')
 out=p/(name+'stress%d.bin'%j)
 subprocess.run([str(p/(name+'.exe')),str(f),str(out)],check=True,timeout=120)
 x=np.fromfile(p/('ref%d.bin'%j) if j<4 else '数据/sample_expected.bin','f').reshape(-1,3)
 y=np.fromfile(out,'f').reshape(-1,3)
 err=y-x
 mask=(np.abs(err)<=.003+.002*np.abs(x)).all(1)
 print(j,'finite',np.isfinite(y).all(),'diff',(~mask).sum(),'bias',err[mask].mean(0),'rmse',np.mean(err[mask]**2)**.5)
