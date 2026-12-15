"""Offline preparation for a clean retest. Reads public materials only, never executes answers."""
from argparse import ArgumentParser
import json
import hashlib
from pathlib import Path
from shutil import copyfile
import sys

ROOT = Path(__file__).resolve().parent
MANIFEST = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
TASKS = {t["key"]: t for t in MANIFEST["tasks"]}


def valid(file, expected):
    if not file.is_file():
        return False
    with file.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest() == expected


def main():
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("target", type=Path, nargs="?", help="new empty destination for all selected tasks")
    cli.add_argument("--task", choices=TASKS, action="append", help="repeat to select multiple tasks")
    cli.add_argument("--source", type=Path, help="original benchmark checkout, with exact Git blob line endings")
    cli.add_argument("--projects", type=Path, default=ROOT.parent / "projects", help="archived submission root")
    cli.add_argument("--check", action="store_true", help="verify without writing any files")
    cli.add_argument("--lean", default=r"C:\Lean")
    cli.add_argument("--ucrt64", default=r"C:\msys64\ucrt64")
    args = cli.parse_args()
    if not args.check and args.target is None:
        cli.error("Supply target or --check")
    base = args.target.resolve() if args.target else None
    if not args.check and (base.exists() or base.is_relative_to(ROOT.parent)):
        cli.error("Choose a new directory outside the published snapshot")
    selected = list(dict.fromkeys(args.task or TASKS))
    files = []
    bad = []
    for slug in selected:
        for rel, rec in TASKS[slug]["files"].items():
            key = Path(slug) / rel
            if key.is_absolute() or ".." in key.parts:
                cli.error("Unsafe relative path")
            src = args.projects / key
            if args.source:
                src = args.source / rec["upstream"]
            digest = rec["sha256"]
            replacement = None
            if not valid(src, digest):
                # Some Git checkouts translate LF to CRLF. Accept only exact original bytes by SHA-256.
                if src.is_file() and src.stat().st_size < 25_000_000:
                    raw = src.read_bytes()
                    if b"\0" not in raw:
                        lf = raw.replace(b"\r\n", b"\n")
                        replacement = next((d for d in (lf, lf.replace(b"\n", b"\r\n")) if hashlib.sha256(d).hexdigest() == digest), None)
                if replacement is None:
                    bad.append(key)
                    continue
            files.append((key, src, digest, replacement))
    if bad:
        for key in bad[:10]:
            print("missing or changed:", key, file=sys.stderr)
        cli.error(f"{len(bad)} files unavailable. See README for restore_tools.py, --source and line endings.")
    print(f"Verified {len(files)} original files for {len(selected)} tasks.")
    if args.check:
        return
    base.mkdir(parents=True)
    for key, src, digest, replacement in files:
        dest = base / "runs" / key
        dest.parent.mkdir(parents=True, exist_ok=True)
        if replacement is None:
            copyfile(src, dest)
        else:
            dest.write_bytes(replacement)
        if not valid(dest, digest):
            raise RuntimeError(f"copy failed: {key}")
    control = base / "control"
    control.mkdir()
    for slug in selected:
        (base / "runs" / slug / "scratch").mkdir()
        template = ROOT / "prompts" / f"{slug}-开场.txt"
        msg = template.read_text(encoding="utf-8")
        msg = msg.replace("{{BASE}}", str(base)).replace("{{LEAN}}", args.lean).replace("{{UCRT64}}", args.ucrt64)
        (control / template.name).write_text(msg, encoding="utf-8")
    tools = base / "setup4"
    tools.mkdir()
    for name in ("clock4.py", "build_local.py"):
        copyfile(ROOT / "tools" / name, tools / name)
    print("Clean workspaces:", base / "runs")
    print("Prompt copies:", control)
    print("Before testing, install required tools and check the prompt paths. No timers or models were started.")


if __name__ == "__main__":
    main()

