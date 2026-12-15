import pathlib,random,sys
exec(pathlib.Path('scratch/fuzz.py').read_text(encoding='utf-8-sig').split('def trial')[0])
random.seed(int(sys.argv[2]))
for i in range(1,10):
 lines=pathlib.Path('数据/inputs/input_%02d.txt'%i).read_bytes().splitlines()
 lines[0]=('64 8192 500000 64 512 17 %d'%random.getrandbits(64)).encode()
 d=lines[1].split()
 for k in range(0 if i<7 else 4096,8192,3):d[k]=str(random.randrange(508258)).encode()
 lines[1]=b' '.join(d)
 lines[-1]=' '.join(map(str,[0,1,2,8257]+[random.randrange(508258) for _ in range(60)])).encode()
 path='scratch/mut%d.txt'%i
 pathlib.Path(path).write_bytes(b'\n'.join(lines)+b'\n')
 expected=run('数据/reference.exe',path)
 actual=run(sys.argv[1],path)
 assert actual==expected,i
 print(i,'ok')

