#!/usr/bin/env python3
"""Run from local Torque Labs checkout; direct SSH, no GitHub push required."""
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
KEY = Path.home() / ".ssh" / "torquelabs-deploy"
TARGET = "torque-deploy@187.126.19.250"
SSH = ["ssh", "-i", str(KEY), "-o", "IdentitiesOnly=yes",
       "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=yes",
       "-o", "HostKeyAlgorithms=ssh-ed25519", TARGET]

def call(cmd, **kwargs):
    subprocess.run(cmd, cwd=ROOT, check=True, **kwargs)

def check():
    # app.js loads these intentionally split fragments and concatenates them
    # in this exact order. Check that executable bundle, not each fragment.
    fragments = [SITE / "a" / f"j{i}.js" for i in range(1, 6)]
    with tempfile.TemporaryDirectory() as temp:
        bundle = Path(temp) / "combined-app.js"
        bundle.write_bytes(b"".join(part.read_bytes() for part in fragments))
        call(["node", "--check", str(bundle)])
    for file in sorted(SITE.rglob("*.js")):
        if file not in fragments:
            call(["node", "--check", str(file)])
    call(["node", "tests/social-access.test.cjs"])
    call(["node", "tests/free-ai.test.cjs"])

def main():
    if len(sys.argv) != 2 or sys.argv[1] not in {"status", "check", "deploy", "rollback"}:
        raise SystemExit("Usage: python deploy/direct.py status|check|deploy|rollback")
    action = sys.argv[1]
    if action == "check":
        check()
        return
    if action != "deploy":
        call(SSH + [action])
        return
    check()
    with tempfile.TemporaryFile() as archive:
        with tarfile.open(fileobj=archive, mode="w:gz") as tf:
            for path in sorted(SITE.rglob("*")):
                if path.is_symlink():
                    raise RuntimeError(f"Refusing symlink: {path}")
                if path.is_file():
                    rel = path.relative_to(SITE)
                    if any(part.startswith(".") and part != ".well-known" for part in rel.parts):
                        continue
                    tf.add(path, arcname=rel.as_posix(), recursive=False)
        archive.seek(0)
        call(SSH + ["deploy"], stdin=archive)
    call(SSH + ["status"])

if __name__ == "__main__":
    main()
