# Deploying fnsmaker.site — step by step

## How the pieces fit

```
Visitor ──HTTPS──▶ Cloudflare ◀──tunnel (outbound)── cloudflared ──▶ nginx 127.0.0.1:8088 ──▶ /srv/fnsmaker/site
                  (DNS + SSL)                  (Docker container,      (user www-data)        (git clone, owner fnsweb)
                                                fnsmaker-site-tunnel)
```

Analogy: the server sits in a building with no front door (Tailscale-only IP, no open ports).
`cloudflared` is a phone line the server dialled out to Cloudflare. Visitors call Cloudflare,
Cloudflare passes the call down the line, and nginx (the receptionist) hands over the files.

| Thing | Where | Owner |
|---|---|---|
| Website files | `/srv/fnsmaker/site` (a git clone of `main`) | `fnsweb` (system user, cannot log in) |
| Web server | nginx, site config `/etc/nginx/sites-available/fnsmaker`, listens only on `127.0.0.1:8088` | root |
| Tunnel | Cloudflare tunnel `fnsmaker-site`; connector = Docker container `fnsmaker-site-tunnel` (`--network host`, auto-restart) | `fnsmaker` (docker group) |
| Domain routes | `fnsmaker.site` and `www.fnsmaker.site` → `HTTP 127.0.0.1:8088` | Cloudflare dashboard |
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

### Step 3 — Cloudflare tunnel (already done; repeat only to rebuild)
1. https://dash.cloudflare.com: `fnsmaker.site` must show **Active**. In **DNS → Records**, delete any old `A`/`AAAA`/`CNAME` for `fnsmaker.site` (`@`).
2. **Zero Trust → Networks → Tunnels → Create a tunnel** → name `fnsmaker-site` → Operating System **Docker**.
   Copy only the token (`eyJ…`) from the command shown. It is a password: never share or commit it.
3. Start the connector on the server (`ssh fnsmaker@100.96.96.70`, then):

   ```bash
   docker run -d --name fnsmaker-site-tunnel --restart unless-stopped --network host cloudflare/cloudflared:latest tunnel --no-autoupdate run --token PASTE_TOKEN_HERE
   ```

   `--network host` lets the container reach nginx; `--restart unless-stopped` survives reboots.
   To replace an old connector first: `docker rm -f fnsmaker-site-tunnel`.
4. In the tunnel's **Public Hostname** / **Published application routes**: Subdomain *(empty)* · Domain `fnsmaker.site` ·
   Type `HTTP` · URL **`127.0.0.1:8088`** → Save. Use `127.0.0.1`, not `localhost` (that can resolve to IPv6 `::1`, where nginx does not listen).
5. **SSL/TLS → Edge Certificates → Always Use HTTPS**: On.

6. Add a second route the same way with Subdomain `www` (same service `127.0.0.1:8088`). If it says a DNS record exists, delete the old `www` record in **DNS → Records** first.

Both addresses serve the same page; `<link rel="canonical">` in `index.html` tells search engines the main one is `https://fnsmaker.site/`.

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
| Cloudflare error **1033** | DNS points to a tunnel that is offline or deleted | `docker ps` (is `fnsmaker-site-tunnel` Up?), `docker logs --tail 20 fnsmaker-site-tunnel`; in DNS, the record must point to the `fnsmaker-site` tunnel |
| **502 Bad Gateway** | Tunnel works, nginx doesn't answer | route URL must be `127.0.0.1:8088`; `systemctl status nginx`, `curl -I http://127.0.0.1:8088/` |
| Still an old error after a DNS fix | Your PC cached old DNS | `ipconfig /flushdns`, browser `chrome://net-internals/#dns` → Clear host cache |
| **404** on every page | Site folder empty or wrong | `ls /srv/fnsmaker/site` |
| Old version after deploy | Browser cache | Ctrl+F5, or Cloudflare → Caching → Purge Everything |
| `sudo: a password is required` in deploy | Sudoers rule missing | re-run Step 2 |
