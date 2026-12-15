"""One clock per run. A repeated desktop call can never reset the deadline."""
import json,time,sys
from pathlib import Path
def clock(cwd,seconds=3600,manual=False):
    cwd=cwd.resolve()
    if cwd.name not in ('circuit','raytracing') or cwd.parent.name!='runs':
        raise ValueError('请在该题的作答根目录运行计时工具')
    path=cwd.parent/'.oneshot'/'mailbox'/cwd.name/'time_limit.json'
    if manual and path.is_file():return path
    path.parent.mkdir(parents=True,exist_ok=True)
    start=time.time()
    try:
        with path.open('x',encoding='utf8') as f:
            json.dump(dict(start=start,deadline=start+seconds,used_before=0),f)
    except FileExistsError:
        if not manual:raise
    return path
if __name__=='__main__':
    cwd=Path.cwd().resolve()
    if cwd.parent.parent!=Path(__file__).resolve().parents[1]:
        raise SystemExit('工作目录不匹配')
    info=json.loads(clock(cwd,manual=True).read_text('utf8'))
    print('已启用本题时钟，剩余',max(0,round(info['deadline']-time.time())),'秒。重复调用不重置。')
