#!/usr/bin/env bash
# Pull the latest main onto the server; run from PowerShell: ssh fnsmaker@100.96.96.70 "bash /srv/fnsmaker/site/deploy/deploy.sh"
set -euo pipefail

SITE_DIR="/srv/fnsmaker/site"

sudo -n -u fnsweb /usr/bin/git -C "$SITE_DIR" pull --ff-only
echo "Deployed commit: $(git -c safe.directory="$SITE_DIR" -C "$SITE_DIR" log -1 --format='%h %s')"
curl -fsS -o /dev/null -w "HTTP %{http_code} from http://127.0.0.1:8088/\n" http://127.0.0.1:8088/
