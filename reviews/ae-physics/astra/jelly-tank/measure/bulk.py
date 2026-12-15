from pathlib import Path
import sys, subprocess, shutil
d=Path(__file__).resolve().parent
sys.path.insert(0,str(d.parents[3]))
from web_environment import serve, CHROME, NODE
copy=d/'probe'


with serve(copy,0) as port:
 subprocess.run([str(NODE),str(d/'bulk.cjs'),str(CHROME),f'http://127.0.0.1:{port}/index.html'],cwd=d,check=True,creationflags=subprocess.CREATE_NO_WINDOW|subprocess.BELOW_NORMAL_PRIORITY_CLASS)


