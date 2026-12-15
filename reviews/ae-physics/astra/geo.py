import sys,subprocess as sp
from pathlib import Path
d=Path(__file__).resolve().parent
sys.path.insert(0,str(d.parents[1]))
from web_environment import serve,CHROME,NODE
for key in sys.argv[2:]:
 with serve(d/key/'geo',0) as port:
  sp.run([str(NODE),str(d/'test.cjs'),str(CHROME),f'http://127.0.0.1:{port}/index.html',key,sys.argv[1]],check=True,creationflags=sp.CREATE_NO_WINDOW|sp.BELOW_NORMAL_PRIORITY_CLASS)

