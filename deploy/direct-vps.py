#!/usr/bin/python3
"""Restricted root-owned receiver for torquelabs.app static releases."""
import ctypes
import fcntl
import gzip
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import shutil
import stat
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.request
import uuid

PARENT = Path("/opt/torque/caddy-sites")
LIVE = PARENT / "labs-main"
PREVIOUS = PARENT / ".torquelabs-direct-previous"
HISTORY = PARENT / ".torquelabs-direct-history"
STATE = Path("/var/lib/torquelabs-direct")
SELF = Path("/usr/local/sbin/torquelabs-direct")
GATE = Path("/usr/local/sbin/torquelabs-ssh-gate")
LEGACY = Path("/usr/local/bin/torquelabs-site-pull")
SUDOERS = Path("/etc/sudoers.d/torquelabs-direct")
DOMAIN = "https://torquelabs.app"
MAX_ARCHIVE = 32 * 1024 * 1024
MAX_EXTRACT = 128 * 1024 * 1024
MAX_FILES = 10000

def require(condition, message):
    if not condition:
        raise RuntimeError(message)

def real_dir(path):
    return path.is_dir() and not path.is_symlink()

def log(event, **details):
    record = {"time": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
              "event": event, **details}
    print(json.dumps(record), flush=True)
    with (STATE / "deployments.jsonl").open("a", encoding="utf-8") as f:
        f.write(json.dumps(record) + "\n")

def atomic_exchange(a, b):
    require(real_dir(a) and real_dir(b), "Release paths must be real directories")
    libc = ctypes.CDLL(None, use_errno=True)
    rename = libc.renameat2
    rename.argtypes = [ctypes.c_int, ctypes.c_char_p, ctypes.c_int, ctypes.c_char_p, ctypes.c_uint]
    rename.restype = ctypes.c_int
    if rename(-100, os.fsencode(a), -100, os.fsencode(b), 2) != 0:
        err = ctypes.get_errno()
        raise OSError(err, os.strerror(err))

def bounded_copy(src, dst, limit):
    n = 0
    while True:
        chunk = src.read(1024 * 1024)
        if not chunk:
            return n
        n += len(chunk)
        require(n <= limit, "Archive size limit exceeded")
        dst.write(chunk)

def extract(archive, destination):
    count = total = 0
    seen = set()
    with tarfile.open(fileobj=archive, mode="r:") as tf:
        for member in tf:
            count += 1
            require(count <= MAX_FILES, "Too many archive entries")
            p = PurePosixPath(member.name)
            require(not p.is_absolute() and ".." not in p.parts and "\\" not in member.name,
                    "Unsafe archive path")
            if not p.parts:
                require(member.isdir(), "Root must be a directory")
                continue
            require(not any(part.startswith(".") and part != ".well-known" for part in p.parts),
                    "Hidden files are excluded")
            require(p not in seen, "Duplicate archive entry")
            seen.add(p)
            dest = destination.joinpath(*p.parts)
            if member.isdir():
                dest.mkdir(parents=True, exist_ok=True, mode=0o755)
            elif member.isfile():
                total += member.size
                require(total <= MAX_EXTRACT, "Extracted size limit exceeded")
                dest.parent.mkdir(parents=True, exist_ok=True, mode=0o755)
                with tf.extractfile(member) as src, dest.open("xb") as dst:
                    bounded_copy(src, dst, member.size)
                dest.chmod(0o644)
            else:
                raise RuntimeError("Links and special files are forbidden")
    for required in ("index.html", "version.txt"):
        path = destination / required
        require(path.is_file() and path.stat().st_size > 0, "Missing " + required)
    require((destination / "version.txt").stat().st_size < 4096, "Invalid version")
    destination.chmod(0o755)

def fetch_bytes(route, nonce):
    url = f"{DOMAIN}{route}?deploy_check={nonce}"
    request = urllib.request.Request(url, headers={"Cache-Control": "no-cache", "Accept-Encoding": "identity"})
    with urllib.request.urlopen(request, timeout=10) as response:
        require(response.status == 200, f"HTTP {response.status} {route}")
        require(response.url.split("?")[0].startswith(DOMAIN + "/"), "Unexpected redirect")
        return response.read(MAX_EXTRACT + 1)

def verify(root):
    nonce = uuid.uuid4().hex
    checks = [("/version.txt", "version.txt"), ("/", "index.html")]
    if (root / "deployment-id.txt").is_file():
        checks.append(("/deployment-id.txt", "deployment-id.txt"))
    if (root / "r/claude-f/index.html").is_file():
        checks.append(("/r/claude-f/", "r/claude-f/index.html"))
    for route, file in checks:
        expected = (root / file).read_bytes()
        for attempt in range(3):
            try:
                actual = fetch_bytes(route, nonce + str(attempt))
                require(hashlib.sha256(actual).digest() == hashlib.sha256(expected).digest(),
                        "Live content mismatch: " + route)
                break
            except Exception:
                if attempt == 2:
                    raise
                time.sleep(2)

def deploy():
    require(real_dir(LIVE), "Existing live site is not a real directory")
    require(not PREVIOUS.exists() or real_dir(PREVIOUS), "Invalid rollback directory")
    release = uuid.uuid4().hex
    stage = Path(tempfile.mkdtemp(prefix=".labs-main-stage-", dir=PARENT))
    exchanged = False
    try:
        with tempfile.TemporaryFile(dir=STATE) as compressed, tempfile.TemporaryFile(dir=STATE) as raw:
            bounded_copy(sys.stdin.buffer, compressed, MAX_ARCHIVE)
            compressed.seek(0)
            with gzip.GzipFile(fileobj=compressed) as stream:
                bounded_copy(stream, raw, MAX_EXTRACT)
            raw.seek(0)
            extract(raw, stage)
        (stage / "deployment-id.txt").write_text(release + "\n", encoding="ascii")
        (stage / "deployment-id.txt").chmod(0o644)
        # Preserve the existing rollback until this new release is verified.
        if PREVIOUS.exists():
            HISTORY.mkdir(mode=0o700, exist_ok=True)
            require(real_dir(HISTORY), "Invalid history directory")
        atomic_exchange(LIVE, stage)
        exchanged = True
        try:
            verify(LIVE)
        except Exception as exc:
            atomic_exchange(LIVE, stage)
            exchanged = False
            log("verification_failed_rolled_back", error=str(exc))
            verify(LIVE)
            raise
        if PREVIOUS.exists():
            PREVIOUS.rename(HISTORY / ("previous-" + release))
        stage.rename(PREVIOUS)
        exchanged = False
        log("deployed", release=release, version=(LIVE / "version.txt").read_text().strip(), verified=True)
    finally:
        # If a post-swap operation failed, keep both trees for recovery.
        if not exchanged and stage.exists():
            shutil.rmtree(stage)

def rollback():
    require(real_dir(LIVE) and real_dir(PREVIOUS), "No rollback release available")
    atomic_exchange(LIVE, PREVIOUS)
    try:
        verify(LIVE)
    except Exception as exc:
        atomic_exchange(LIVE, PREVIOUS)
        log("rollback_verification_failed_restored", error=str(exc))
        raise
    log("rolled_back", version=(LIVE / "version.txt").read_text().strip(), verified=True)

def install():
    require(os.geteuid() == 0, "Install from root web console")
    require(real_dir(LIVE), "Expected live site directory is missing or symlink")
    require(GATE.is_file() and not GATE.is_symlink(), "SSH status gate not installed")
    require(LEGACY.is_file() and not LEGACY.is_symlink(), "Legacy script not found")
    for path in (SELF, SUDOERS, STATE, GATE.with_suffix(".status-backup"), LEGACY.with_suffix(".github-backup")):
        require(not path.exists() and not path.is_symlink(), "Already exists; stop: " + str(path))
    require(shutil.which("sudo") and shutil.which("visudo"), "sudo/visudo missing")
    # Validate narrowly scoped sudo policy before installing anything.
    policy = "torque-deploy ALL=(root) NOPASSWD: /usr/local/sbin/torquelabs-direct deploy, /usr/local/sbin/torquelabs-direct rollback\n"
    with tempfile.NamedTemporaryFile(mode="w", dir="/etc/sudoers.d", prefix=".torquelabs-check-") as f:
        f.write(policy)
        f.flush()
        subprocess.run(["visudo", "-cf", f.name], check=True)
    # Verify atomic exchange works on the target filesystem using empty test directories.
    with tempfile.TemporaryDirectory(dir=PARENT) as a, tempfile.TemporaryDirectory(dir=PARENT) as b:
        atomic_exchange(Path(a), Path(b))
    STATE.mkdir(mode=0o700)
    shutil.copyfile(Path(__file__), SELF)
    SELF.chmod(0o755)
    shutil.copy2(GATE, GATE.with_suffix(".status-backup"))
    shutil.copy2(LEGACY, LEGACY.with_suffix(".github-backup"))
    SUDOERS.write_text(policy, encoding="utf-8")
    SUDOERS.chmod(0o440)
    # Existing pull entry point is preserved as .github-backup; prevents accidental overwrite.
    legacy = "#!/bin/sh\necho 'Direct SSH deployment is enabled; legacy GitHub pull is disabled.' >&2\nexit 0\n"
    legacy_tmp = LEGACY.with_suffix(".direct-tmp")
    legacy_tmp.write_text(legacy, encoding="utf-8")
    legacy_tmp.chmod(0o755)
    os.replace(legacy_tmp, LEGACY)
    gate = """#!/bin/sh
case "${SSH_ORIGINAL_COMMAND:-}" in
 status) echo SSH_CONNECTED; cat /opt/torque/caddy-sites/labs-main/version.txt ;;
 deploy) exec /usr/bin/sudo -n /usr/local/sbin/torquelabs-direct deploy ;;
 rollback) exec /usr/bin/sudo -n /usr/local/sbin/torquelabs-direct rollback ;;
 *) echo Command-not-permitted >&2; exit 1 ;;
esac
"""
    gate_tmp = GATE.with_suffix(".direct-tmp")
    gate_tmp.write_text(gate, encoding="utf-8")
    gate_tmp.chmod(0o755)
    os.replace(gate_tmp, GATE)
    log("installed", live=str(LIVE), version=(LIVE / "version.txt").read_text().strip())
    print("DIRECT_DEPLOY_READY", flush=True)

def main():
    os.umask(0o022)
    require(len(sys.argv) == 2 and sys.argv[1] in ("install", "deploy", "rollback"), "Invalid operation")
    require(os.geteuid() == 0, "Root receiver required")
    if sys.argv[1] == "install":
        install()
        return
    with (STATE / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        try:
            (deploy if sys.argv[1] == "deploy" else rollback)()
        except Exception as exc:
            log("failed", error=str(exc))
            raise

if __name__ == "__main__":
    main()
