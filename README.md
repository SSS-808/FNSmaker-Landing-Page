# FNS Maker — landing page

Static site (plain HTML/CSS/JS, no build step) for the FNS Maker club, served at https://fnsmaker.site.

## Edit
- Text and sections: `index.html`
- Colours, fonts, spacing: the variables at the top of `assets/css/style.css`
- Slider, menu, gallery behaviour: `assets/js/main.js`
- After changing CSS or JS, bump the `?v=` number on their links in `index.html` (e.g. `2026121102` → `2026121103`) so Cloudflare and browsers fetch the new file instead of a cached copy.
- Images: `assets/img/` (WebP, keep them under ~200 KB)

Preview locally by opening `index.html` in a browser.

## Deploy
Server: `fnsmaker@100.96.96.70` (Tailscale). nginx serves `/srv/fnsmaker/site` on `127.0.0.1:8088` as the `fnsweb` user; the existing Cloudflare Tunnel publishes it.

1. Merge your change into `main` and push.
2. From PowerShell: `ssh fnsmaker@100.96.96.70 "bash /srv/fnsmaker/site/deploy/deploy.sh"`

First-time server setup and Cloudflare steps: see [deploy/DEPLOY.md](deploy/DEPLOY.md).
