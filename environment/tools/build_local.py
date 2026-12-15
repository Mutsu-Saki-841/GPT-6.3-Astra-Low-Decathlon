"""Use the upstream CUDA build implementation and optionally override its compiler paths."""
import argparse
import os
from pathlib import Path
import sys

sys.dont_write_bytecode = True
tools = Path(__file__).resolve().parent
sys.path.insert(0, str(Path.cwd()))
import build as upstream

for flag, attr, local in (("BENCH_VCVARS", "VC", tools / "vcvars64.bat"),
                          ("BENCH_NVCC", "NVCC", tools / "cuda/bin/nvcc.exe")):
    if os.getenv(flag):
        setattr(upstream, attr, os.environ[flag])
    elif local.is_file():
        setattr(upstream, attr, str(local))

if len(sys.argv) > 1 and sys.argv[1] == "--grade":
    import evaluate
    del sys.argv[1]
    evaluate.main()
else:
    p = argparse.ArgumentParser()
    p.add_argument("--source", type=Path, default=Path("solution.cu"))
    p.add_argument("--output", type=Path, default=Path("grader.exe"))
    p.add_argument("--cpus", default=upstream.SETTINGS["cpus"])
    a = p.parse_args()
    print(upstream.build(a.source, a.output, a.cpus))

