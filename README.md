# torquelabs.app

The Torque Labs main site.

- `site/` holds the files that are served at https://torquelabs.app.
- The VPS checks this repo every minute. When `main` has a new commit, it copies `site/` into the folder Caddy serves, so a push goes live within about a minute.
- The previous version is kept on the VPS next to the live folder (`labs-main.prev`), so a bad push can be undone by pushing a fix or reverting the commit.
- `deploy/pull.sh` is the script the VPS runs. The VPS uses its own installed copy, so editing it here does not change the server.
