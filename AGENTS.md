# Torque Labs site: direct deployment workflow
- Project: torquelabs.app. Only `site/` is public deployment content. Preserve existing integrations and resource data. Do not deploy other projects from this repository.
- When the owner requests an implementation or correction to the live Torque Labs site, edit the local checkout, run relevant tests, then use `python deploy/direct.py deploy` to publish directly over the restricted SSH connection. A GitHub push is not required. For audits, previews, or review-only requests, do not deploy.
- First production deployment must be explicitly approved. Do not claim success until the receiver reports a verified deployment and the public site and changed route are checked.
- Connection check: `python deploy/direct.py status`. The deployment user can only run status, deploy, and rollback; never ask for a private key, password, or root SSH access.
- Tests require Node.js and Playwright: `npm install --no-save --ignore-scripts playwright@1.62.1`, then `npx playwright install chromium`. The deploy command checks JS syntax and runs the social access browser suite before streaming a gzip archive of the site.
- Preserve GitHub for source control and history; commit/push as requested, not as a deployment prerequisite.
- Rollback: `python deploy/direct.py rollback` after the owner authorizes rollback, unless the receiver automatically rolls back a failed deployment verification.
- Do not change DNS, other apps, databases, Supabase authentication/payment settings, server security settings, or root-owned deployment tooling without explicit approval.
