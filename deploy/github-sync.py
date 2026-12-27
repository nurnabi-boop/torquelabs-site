#!/usr/bin/python3
"""Torque Labs only: fetch CI-promoted site files and pass to existing verified deploy receiver."""
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
import uuid
import fcntl

REPO = Path("/opt/torque/torquelabs-site-repo")
LIVE = Path("/opt/torque/caddy-sites/labs-main")
RECEIVER = Path("/usr/local/sbin/torquelabs-direct")
STATE = Path("/var/lib/torquelabs-github-sync")
SELF = Path("/usr/local/sbin/torquelabs-github-sync")
SERVICE = Path("/etc/systemd/system/torquelabs-github-sync.service")
TIMER = Path("/etc/systemd/system/torquelabs-github-sync.timer")
REF = "refs/remotes/origin/torquelabs-production"
PUBLIC = "https://torquelabs.app/source-commit.txt"
MARKER = "source-commit.txt"

def require(ok, message):
    if not ok:
        raise RuntimeError(message)

def log(event, **details):
    print(json.dumps({"time": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "event": event, **details}), flush=True)

def git(*args, **kwargs):
    return subprocess.run(["/usr/bin/git", "-C", str(REPO), *args],
                          env={**os.environ, "GIT_TERMINAL_PROMPT": "0"}, check=True, **kwargs)

def read_marker(path):
    try:
        return path.read_text(encoding="ascii").strip()
    except (OSError, UnicodeError):
        return ""

def save_marker(path, value):
    with tempfile.NamedTemporaryFile(mode="w", dir=STATE, delete=False, encoding="ascii") as fp:
        fp.write(value + "\n")
        name = fp.name
    os.replace(name, path)

def verify_public(sha):
    for attempt in range(3):
        try:
            req = urllib.request.Request(PUBLIC + "?check=" + uuid.uuid4().hex,
                        headers={"Cache-Control": "no-cache", "Accept-Encoding": "identity"})
            with urllib.request.urlopen(req, timeout=10) as response:
                require(response.status == 200 and response.geturl().split("?")[0] == PUBLIC,
                        "Unexpected public marker response")
                require(response.read(200).decode("ascii").strip() == sha, "Public commit does not match")
            return
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2)

def create_archive(sha, directory):
    marker = directory / MARKER
    marker.write_text(sha + "\n", encoding="ascii")
    archive = directory / "site.tar.gz"
    # Only the tested commit's site subtree. No working tree changes, no remote executable code.
    with archive.open("wb") as out:
        git("archive", "--format=tar.gz", "--add-file=" + str(marker), sha + ":site",
            stdout=out, timeout=60)
    return archive

def sync():
    require(RECEIVER.is_file() and not RECEIVER.is_symlink(), "Verified direct deploy receiver missing")
    with (STATE / "sync.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        git("fetch", "--quiet", "--no-tags", "origin", "refs/heads/production:" + REF, timeout=60)
        sha = git("rev-parse", REF + "^{commit}", capture_output=True, text=True, timeout=10).stdout.strip()
        require(re.fullmatch("[0-9a-f]{40}", sha), "Invalid commit")
        last = STATE / "last-verified"
        if read_marker(last) == sha:
            # Do not overwrite manual rollback or direct deployment until a new tested commit arrives.
            if read_marker(LIVE / MARKER) != sha:
                log("preserving_manual_release", commit=sha)
            else:
                log("already_deployed", commit=sha)
            return
        if read_marker(LIVE / MARKER) == sha:
            verify_public(sha)
            save_marker(last, sha)
            log("already_live_verified", commit=sha)
            return
        failure = STATE / "last-failed"
        if read_marker(failure) == sha and time.time() - failure.stat().st_mtime < 300:
            log("retry_backoff", commit=sha)
            return
        try:
            with tempfile.TemporaryDirectory(dir=STATE, prefix="release-") as tmp:
                archive = create_archive(sha, Path(tmp))
                with archive.open("rb") as source:
                    subprocess.run([str(RECEIVER), "deploy"], stdin=source, check=True, timeout=360)
            try:
                verify_public(sha)
            except Exception:
                if read_marker(LIVE / MARKER) == sha:
                    subprocess.run([str(RECEIVER), "rollback"], check=True, timeout=180)
                raise
            save_marker(last, sha)
            log("github_deployed", commit=sha, verified=True)
        except Exception as exc:
            save_marker(failure, sha)
            log("github_deploy_failed", commit=sha, error=str(exc))
            raise

def install():
    require(RECEIVER.is_file() and not RECEIVER.is_symlink(), "Verified deploy receiver missing")
    require(REPO.is_dir() and (REPO / ".git").exists(), "Expected local repository missing")
    require(LIVE.is_dir() and not LIVE.is_symlink(), "Expected live site missing")
    for path in (STATE, SELF, SERVICE, TIMER):
        require(not path.exists() and not path.is_symlink(), f"Already exists: {path}")
    STATE.mkdir(mode=0o700)
    shutil.copyfile(Path(__file__), SELF)
    SELF.chmod(0o755)
    SERVICE.write_text("""[Unit]
Description=Torque Labs tested GitHub release sync
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/torquelabs-github-sync sync
TimeoutStartSec=720
UMask=0022
PrivateTmp=true
""", encoding="utf-8")
    TIMER.write_text("""[Unit]
Description=Check Torque Labs tested production branch every minute

[Timer]
OnBootSec=30s
OnUnitActiveSec=60s
Persistent=true
AccuracySec=5s

[Install]
WantedBy=timers.target
""", encoding="utf-8")
    SERVICE.chmod(0o644)
    TIMER.chmod(0o644)
    subprocess.run(["systemd-analyze", "verify", str(SERVICE), str(TIMER)], check=True)
    subprocess.run(["systemctl", "daemon-reload"], check=True)
    subprocess.run(["systemctl", "enable", "--now", TIMER.name], check=True)
    print("AUTO_DEPLOY_TIMER_READY", flush=True)
    # Immediate run to validate the actual live release (timer retries if CI has not promoted yet).
    subprocess.run(["systemctl", "start", SERVICE.name], check=True)
    subprocess.run(["journalctl", "-u", SERVICE.name, "-n", "12", "--no-pager"], check=True)
    print("AUTO_DEPLOY_INITIAL_RUN_COMPLETE", flush=True)

def main():
    require(os.geteuid() == 0, "Run as root")
    os.umask(0o022)
    require(len(sys.argv) == 2 and sys.argv[1] in ("install", "sync"), "Invalid operation")
    (install if sys.argv[1] == "install" else sync)()

if __name__ == "__main__":
    main()
