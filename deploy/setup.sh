#!/usr/bin/env bash
# One-time server setup; run on the server with: sudo bash setup.sh
set -euo pipefail

REPO_URL="https://github.com/SSS-808/FNSmaker-Landing-Page.git"
SITE_USER="fnsweb"
SITE_HOME="/srv/fnsmaker"
SITE_DIR="$SITE_HOME/site"
DEPLOY_USER="${SUDO_USER:-fnsmaker}"

if [[ $EUID -ne 0 ]]; then echo "Run with sudo." >&2; exit 1; fi

echo "==> Installing nginx and git"
apt-get update -q
apt-get install -y -q nginx git

echo "==> Creating system user $SITE_USER (no login shell)"
if ! id "$SITE_USER" >/dev/null 2>&1; then
  useradd --system --home-dir "$SITE_HOME" --create-home --shell /usr/sbin/nologin "$SITE_USER"
fi
chmod 755 "$SITE_HOME"
cd "$SITE_HOME"

echo "==> Cloning site into $SITE_DIR"
if [[ ! -d "$SITE_DIR/.git" ]]; then
  sudo -u "$SITE_USER" git clone --branch main "$REPO_URL" "$SITE_DIR"
else
  sudo -u "$SITE_USER" git -C "$SITE_DIR" pull --ff-only
fi

echo "==> Configuring nginx on 127.0.0.1:8088"
install -m 644 "$SITE_DIR/deploy/nginx.conf" /etc/nginx/sites-available/fnsmaker
ln -sf /etc/nginx/sites-available/fnsmaker /etc/nginx/sites-enabled/fnsmaker
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl enable --now nginx
systemctl reload nginx

echo "==> Letting $DEPLOY_USER run only 'git pull' as $SITE_USER without a password"
echo "$DEPLOY_USER ALL=($SITE_USER) NOPASSWD: /usr/bin/git -C $SITE_DIR pull --ff-only" > /etc/sudoers.d/fnsmaker-deploy
chmod 440 /etc/sudoers.d/fnsmaker-deploy
visudo -cf /etc/sudoers.d/fnsmaker-deploy

echo "==> Check"
curl -fsS -o /dev/null -w "HTTP %{http_code} from http://127.0.0.1:8088/\n" http://127.0.0.1:8088/
echo "Done. Next: add the public hostname in the Cloudflare dashboard."
