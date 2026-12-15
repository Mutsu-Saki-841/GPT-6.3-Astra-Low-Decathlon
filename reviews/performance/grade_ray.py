"""Run the original evaluator, directing its two compiler paths to the local installation."""
import sys,os
from pathlib import Path
review=Path(__file__).resolve().parent
root=review.parents[1]
folder=Path(os.environ['BENCH_SOURCE'])/'topics/十项全能/评分/性能优化/性能工程/光线追踪渲染加速'
os.chdir(folder)
sys.path.insert(0,str(folder))
import build,evaluate
build.VC=os.environ['VCVARS64']
build.NVCC=os.environ['NVCC']
sys.argv=['evaluate.py','--source',str(review/'solution.cu'),'--output',str(review/'raytracing')]
evaluate.main()
