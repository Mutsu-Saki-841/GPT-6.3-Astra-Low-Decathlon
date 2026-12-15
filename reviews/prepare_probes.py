"""Create a fresh, disposable workspace. No builds, installation, or tests are run."""
from pathlib import Path
import shutil
import sys
R=Path(__file__).resolve().parent
P=R.parent/'projects'

if __name__=='__main__':
    if len(sys.argv)!=2:
        raise SystemExit('python prepare_probes.py <new-directory>')
    work=Path(sys.argv[1]).resolve()
    if work.exists() or R in work.parents or P in work.parents:
        raise SystemExit('Choose a new directory outside projects and reviews')
    work.mkdir(parents=True)
    for group in ['probes','starship/astra','ae-physics/astra']:
        shutil.copytree(R/group,work/group,ignore=shutil.ignore_patterns('*.jpg','*.png','*.html','__pycache__'))
    shutil.copy2(R/'web_environment.py',work/'web_environment.py')
    copies={
        'starship':['starship/astra/交卷','probes/sol/starship/submission'],
        'harbor':['probes/sol/test'],
        'ae-editor':['ae-physics/astra/ae-editor/交卷','ae-physics/astra/ae-editor/measure/probe','probes/sol/ae/submission'],
        'jelly-tank':['ae-physics/astra/jelly-tank/交卷','probes/sol/physics/submission'],
        'nested-os':['probes/sol/nested-os/submission','probes/astra/os/app'],
        'tower-defense':['probes/sol/tower-defense/submission','probes/astra/verify']
    }
    for k,dests in copies.items():
        for dest in dests:
            shutil.copytree(P/k,work/dest,ignore=shutil.ignore_patterns('node_modules','scratch','*.md','__pycache__'))
            if dest.endswith('/submission'):
                (work/dest).parent.joinpath('evidence').mkdir(exist_ok=True)
    print('Prepared:', work)
