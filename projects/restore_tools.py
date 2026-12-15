"""Recover four public benchmark binaries, checking SHA-256 before writing. Never executes them."""
import argparse
import hashlib
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
REV = 'd5277d0a78a33ef0d3aa078452ae2a3abb5379d9'
BASE = 'topics/十项全能/题面/'
TOOLS = [
    ('circuit/数据/reference.exe', '性能优化/性能工程/数字电路仿真器加速/reference.exe',
     '31f09cefa7596117cbeb71fa7492bba7a19faac069e0bf6c00de50e49d6cb62f'),
    ('raytracing/数据/reference.exe', '性能优化/性能工程/光线追踪渲染加速/数据/reference.exe',
     'd4d5e61cb81d8e0d83aaf1b2cf69aa56969dd43087fbe57e16fd2826c1b30cef'),
    ('conquest/数据/sparring_weak.exe', '算法对抗/攻城略地/sparring_weak.exe',
     '196fa80a43332a51b9f7d4232c0b8d3a0baeeffb3e5193377c216d9eec380201'),
    ('conquest/数据/sparring_strong.exe', '算法对抗/攻城略地/sparring_strong.exe',
     'e57c8b025e33c67e2aa96aa193e0eb5589705e1c725f8bd2b1e64b43f3a0a11a'),
]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    opts = parser.add_mutually_exclusive_group()
    opts.add_argument('--source', type=Path, help='Local AI-All-Round-Bench checkout root for offline recovery')
    opts.add_argument('--check', action='store_true', help='Only verify files in projects/, without downloading')
    args = parser.parse_args()
    errors = 0
    for rel, upstream, digest in TOOLS:
        dst = ROOT / rel
        try:
            if ROOT not in dst.resolve().parents or dst.is_symlink():
                raise ValueError('Unexpected destination')
            if dst.exists() or args.check:
                if hashlib.sha256(dst.read_bytes()).hexdigest() != digest:
                    raise ValueError('Checksum mismatch, existing file left unchanged')
                print('OK', rel)
                continue
            if args.source is not None:
                data = (args.source / BASE / upstream).read_bytes()
            else:
                url = 'https://raw.githubusercontent.com/Wendystar0628/AI-All-Round-Bench/' + REV + '/' + quote(BASE + upstream)
                with urlopen(url, timeout=60) as response:
                    data = response.read(32 * 1024 * 1024)
            if hashlib.sha256(data).hexdigest() != digest:
                raise ValueError('Unexpected SHA-256, refusing to save')
            with dst.open('xb') as fp:
                fp.write(data)
            print('Restored', rel, digest)
        except (OSError, ValueError) as exc:
            errors += 1
            print('Error', rel, exc)
    raise SystemExit(int(errors != 0))

if __name__ == '__main__':
    main()
