#!/bin/sh
# Copies the newest torquelabs.app site from GitHub into the folder Caddy serves.
# Installed on the VPS as /usr/local/bin/torquelabs-site-pull and run by cron every minute.
# Only runs when GitHub has a new commit (or with --force).
set -eu
REPO=/opt/torque/torquelabs-site-repo
DEST=/opt/torque/caddy-sites/labs-main
exec 9>/tmp/torquelabs-site-pull.lock
flock -n 9 || exit 0
FORCE=${1:-}
if [ ! -d "$REPO/.git" ]; then
  # First run: needs the server's read-only deploy key to be added to the GitHub repo.
  git clone -q --depth 1 git@github-torquelabs-site:nurnabi-boop/torquelabs-site.git "$REPO" || exit 1
  FORCE=--force
fi
cd "$REPO"
git fetch -q --depth 1 origin main
if [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] && [ "$FORCE" != "--force" ]; then
  exit 0
fi
git reset -q --hard origin/main
if [ ! -s site/index.html ]; then
  echo "$(date -Is) site/index.html missing, nothing deployed" >&2
  exit 1
fi
NEW=$(mktemp -d /opt/torque/caddy-sites/.labs-main-new.XXXXXX)
cp -a site/. "$NEW"/
chmod -R a+rX "$NEW"
rm -rf "$DEST.prev"
if [ -d "$DEST" ]; then mv "$DEST" "$DEST.prev"; fi
mv "$NEW" "$DEST"
echo "$(date -Is) deployed $(git rev-parse --short HEAD)"
