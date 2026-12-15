import sys,pathlib
sys.path.insert(0,'数据')
import check
for i in map(int,sys.argv[2:]):
 print(i,check.run_once(pathlib.Path(sys.argv[1]).resolve(),i,pathlib.Path('数据/expected/expected_%02d.txt'%i).read_bytes()),flush=True)
