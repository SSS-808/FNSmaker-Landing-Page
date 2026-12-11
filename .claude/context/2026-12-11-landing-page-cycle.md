# Cycle log: FNS Maker landing page (2026-12-11)

## Outcome
- https://fnsmaker.site live: static HTML/CSS/JS on Ubuntu server `fnsmaker@100.96.96.70` (Tailscale IP).
- Commits on `main`: `a167ee2` v1, `c47cfda` v2 rebrand, `dcba9d6` posters + deploy guide.

## Decisions
- Plain HTML/CSS/JS, no build step or npm deps, so club members can edit it directly.
- Lao first with English subtitles; fonts Inter + Noto Sans Lao (Google Fonts).
- Brand colours from the FNS Maker gear logo (navy `#13294b`, blue `#1f5fbf`, cyan `#39c6e6`, orange `#f39a2b`); logo cropped from the club poster (no source file exists yet).
- Emails: `info@fnsmaker.site` (club) and `csd.fns@nuol.edu.la` (department). Join = Facebook page, no form.
- Hosting: nginx on `127.0.0.1:8088` only, files owned by system user `fnsweb` (no login shell); `fnsmaker` may only `git pull` as `fnsweb` (sudoers).
- Tunnel: dedicated Cloudflare tunnel `fnsmaker-site`, connector as Docker container `fnsmaker-site-tunnel` (`--network host`), so the server's other tunnels stay untouched.
- Both `fnsmaker.site` and `www` routed to the same site; canonical = apex.

## Lessons
- `100.x.x.x` addresses are Tailscale (private); a public site behind it needs a tunnel, not an A record.
- Cloudflare route must use `127.0.0.1:8088`, not `localhost` (resolves to `::1`) and watch typos (`808` caused a 502).
- Error 1033 = DNS points to a deleted/offline tunnel; after fixing DNS, flush the local DNS cache.
- Git over HTTPS failed (credential dialog); the SSH remote works with the existing key.
- Windows PowerShell piping a script into `ssh … bash -s` can add CR line endings; run the script from the server clone instead.
- Image originals (23 MB) live only in Google Drive; the repo holds WebP versions (~2 MB).

## Open items
- Real logo file (SVG/PNG) to replace the poster crop.
- Optional Cloudflare Email Routing for `info@fnsmaker.site`.
- Old QR codes on past workshop posters may lead to closed forms.

## Cycle 2: mobile-first pass (2026-12-11)
- Target iPhone 13 (390×844); checked 320/360/390/414/768/1440. Page height at 390px: ~16.3k → ~11k px.
- Phones: swipe rows (scroll-snap) for Activities + Past workshops, icon-left compact cards, 2×2 partners, 2-column footer links, ≥44px tap targets, 13px minimum text, sticky Join/Facebook bar (hidden at top, in menu, in lightbox), safe-area insets.
- Past workshops moved from Programs to Activities; module lists collapse in `<details>`.
- Lessons: flex on links drops the space around "·" — add `gap`; `display: contents` lets a thumbnail sit beside the title while the rest spans full width.

## Cycle 3: Programs as poster cards on phones (2026-12-11)
- Tried a swipe carousel first; cards were ~950px tall and narrow, so it was dropped before commit.
- Phones (<640px): full-width 4:5 poster, navy caption strip (title, subtitle, "See details"), buttons below; tap opens a bottom-sheet `<dialog>` filled by cloning the card's details (no duplicate HTML). Closes via ✕, Esc, backdrop, browser back (history.pushState).
- ≥640px untouched: `.program-head` wrapper uses `display: contents`; verified element-by-element against the committed version at 640/768/1100/1440.
- Lessons: wrapping elements changes child-combinator matches (`.program-body > p` lost the subtitle → restored margin explicitly); a stretched `::after` on one button makes a whole card tappable while `z-index` keeps other buttons clickable; the pane can turn a tab into a `data:` snapshot where JS doesn't run — reload from localhost.
