import sys,subprocess as sp
from pathlib import Path
d=Path(__file__).resolve().parent
sys.path.insert(0,str(d.parents[1]))
from web_environment import serve,CHROME,NODE
with serve(d/'交卷',0) as port:
 sp.run([str(NODE),str(d/'compare.cjs'),str(CHROME),f'http://127.0.0.1:{port}/index.html'],check=True,creationflags=sp.CREATE_NO_WINDOW|sp.BELOW_NORMAL_PRIORITY_CLASS)

