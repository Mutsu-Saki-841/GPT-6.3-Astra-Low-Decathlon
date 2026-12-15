from pathlib import Path
import sys,subprocess as sp
d=Path(__file__).resolve().parent
sys.path.insert(0,str(d.parents[3]))
from web_environment import serve,CHROME,NODE
(d/'probe/studio.js').write_bytes((d.parent/'交卷/studio.js').read_bytes()+b'\n'+(d/'checks2.txt').read_bytes())
with serve(d/'probe',0) as port,serve(d.parent/'交卷',0) as q:
 sp.run([str(NODE),str(d/'test2.cjs'),str(CHROME),f'http://127.0.0.1:{port}/index.html',f'http://127.0.0.1:{q}/index.html'],check=True,creationflags=sp.CREATE_NO_WINDOW|sp.BELOW_NORMAL_PRIORITY_CLASS)

