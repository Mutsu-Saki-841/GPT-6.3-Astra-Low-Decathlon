import sys, pathlib,subprocess,os,ctypes,tempfile
for i in map(int,sys.argv[2:]):
 with tempfile.TemporaryFile() as out:
  p=subprocess.Popen([sys.argv[1],'数据/inputs/input_%02d.txt'%i],stdout=out,env=dict(os.environ,OMP_NUM_THREADS='16'),creationflags=subprocess.HIGH_PRIORITY_CLASS)
  assert ctypes.windll.kernel32.SetProcessAffinityMask(ctypes.c_void_p(int(p._handle)),65535)
  p.wait(timeout=60);out.seek(0)
  print(i,out.read()==pathlib.Path('数据/expected/expected_%02d.txt'%i).read_bytes(),flush=True)
