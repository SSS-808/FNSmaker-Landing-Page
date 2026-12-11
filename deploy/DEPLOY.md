# Deploying fnsmaker.site — step by step

## How the pieces fit

```
Visitor ──HTTPS──▶ Cloudflare ◀──tunnel (outbound)── cloudflared ──▶ nginx 127.0.0.1:8088 ──▶ /srv/fnsmaker/site
                  (DNS + SSL)                          (on the server)    (user www-data)        (git clone, owner fnsweb)
```

Analogy: the server sits in a building with no front door (Tailscale-only IP, no open ports).
`cloudflared` is a phone line the server dialled out to Cloudflare. Visitors call Cloudflare,
Cloudflare passes the call down the line, and nginx (the receptionist) hands over the files.

| Thing | Where | Owner |
|---|---|---|
| Website files | `/srv/fnsmaker/site` (a git clone of `main`) | `fnsweb` (system user, cannot log in) |
| Web server | nginx, site config `/etc/nginx/sites-available/fnsmaker`, listens only on `127.0.0.1:8088` | root |
| Tunnel | existing `cloudflared` systemd service, token in `/etc/cloudflared/token` | root |
| Deploy permission | `/etc/sudoers.d/fnsmaker-deploy`: `fnsmaker` may run only `git pull` as `fnsweb` | root |

## One-time setup

### Step 1 — Code on GitHub
`main` on https://github.com/SSS-808/FNSmaker-Landing-Page must contain the version you want live.

### Step 2 — Server setup (needs your sudo password, ~2 min)
From PowerShell on your PC:

```powershell
ssh -t fnsmaker@100.96.96.70 "curl -fsSL https://raw.githubusercontent.com/SSS-808/FNSmaker-Landing-Page/main/deploy/setup.sh -o /tmp/fnsmaker-setup.sh && sudo bash /tmp/fnsmaker-setup.sh"
```

It installs nginx, creates `fnsweb`, clones the site, enables the nginx config, adds the deploy sudoers rule
and tests the site. Success ends with:

```
HTTP 200 from http://127.0.0.1:8088/
Done. Next: add the public hostname in the Cloudflare dashboard.
```

Safe to run again; it skips what already exists.

### Step 3 — Cloudflare: point the domain at the tunnel
1. Log in to https://dash.cloudflare.com and check `fnsmaker.site` shows **Active** under your websites.
2. Open **DNS → Records** for `fnsmaker.site`. If there is an `A`, `AAAA` or `CNAME` record named `fnsmaker.site` (`@`) or `www`, delete it (the tunnel creates its own).
3. Open **Zero Trust → Networks → Tunnels**. Open the tunnel whose **Connector** shows hostname `fnsmaker`.
   The tunnels for the Docker apps (club-management, phytoguard) show a container ID instead; don't use those, they cannot reach nginx.
4. Go to the **Public Hostname** tab (newer dashboards: **Published application routes**) → **Add**:
   - Subdomain: *(empty)* · Domain: `fnsmaker.site` · Service type: `HTTP` · URL: `localhost:8088` → Save.
5. Add a second one: Subdomain `www` · Domain `fnsmaker.site` · `HTTP` · `localhost:8088` → Save.
6. **SSL/TLS → Edge Certificates → Always Use HTTPS**: On.

DNS usually updates within a minute or two.

### Step 4 — Check it
- Open https://fnsmaker.site and https://www.fnsmaker.site.
- Or from PowerShell: `curl.exe -I https://fnsmaker.site` → first line `HTTP/1.1 200` (or `HTTP/2 200`).

### Step 5 (optional) — Make info@fnsmaker.site receive mail
Cloudflare → `fnsmaker.site` → **Email → Email Routing** → Enable → add custom address `info` →
destination = the club's Gmail → confirm the verification email. Cloudflare adds the MX records for you.

## Updating the site later

1. Make changes on a branch, commit, merge into `main`, push.
2. Deploy:

```powershell
ssh fnsmaker@100.96.96.70 "bash /srv/fnsmaker/site/deploy/deploy.sh"
```

It prints the deployed commit and `HTTP 200`. No password needed. Browsers may cache CSS/images for up to 7 days;
press Ctrl+F5 to see changes immediately.

## Troubleshooting

| You see | Meaning | Check on the server |
|---|---|---|
| Cloudflare error **1033** | Tunnel offline | `systemctl status cloudflared` |
| **502 Bad Gateway** | Tunnel works, nginx doesn't answer | `systemctl status nginx`, `curl -I http://127.0.0.1:8088/` |
| **404** on every page | Site folder empty or wrong | `ls /srv/fnsmaker/site` |
| Old version after deploy | Browser cache | Ctrl+F5, or Cloudflare → Caching → Purge Everything |
| `sudo: a password is required` in deploy | Sudoers rule missing | re-run Step 2 |
