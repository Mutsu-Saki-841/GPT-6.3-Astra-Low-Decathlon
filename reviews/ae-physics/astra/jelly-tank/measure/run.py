from pathlib import Path
import sys, subprocess, shutil
d=Path(__file__).resolve().parent
sys.path.insert(0,str(d.parents[3]))
from web_environment import serve, CHROME, NODE
copy=d/'probe'
shutil.copytree(d.parent/'交卷',copy,dirs_exist_ok=True)
with (copy/'lab.js').open('a',encoding='utf8') as f:
 f.write('\n'+(d/'observe.js').read_text(encoding='utf8'))
with serve(copy,0) as port:
 subprocess.run([str(NODE),str(d/'measure.cjs'),str(CHROME),f'http://127.0.0.1:{port}/index.html'],cwd=d,check=True,creationflags=subprocess.CREATE_NO_WINDOW|subprocess.BELOW_NORMAL_PRIORITY_CLASS)
