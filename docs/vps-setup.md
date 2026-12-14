# Hosting the owner panel and site on a VPS

Actra's backend (database, edge functions, Telegram bot, weekly report job) runs
on hosted Supabase and stays there. The Android app installs on phones from
`releases/`. Only two things need a web host:

| What | Source | Served at (example) |
|---|---|---|
| Owner panel (Telegram Mini App for venue owners) | `panel/` (built output, committed) | `https://panel.example.com/` |
| Public pages (home, privacy, delete account) | `site/` | `https://example.com/` |

Today the panel is served from the founder's PC by `supabase/scripts/serve-panel.mjs`
through a Cloudflare quick tunnel, whose address changes on every start and dies
when the PC is off. A VPS gives it a permanent address.

Replace `example.com`, `panel.example.com`, `user` and `VPS_IP` below with your own.

---

## 1. What you need

- A VPS running Ubuntu 22.04 or 24.04 with SSH access (1 vCPU / 512 MB is plenty:
  it only serves static files).
- A domain. Create two DNS **A** records pointing to the VPS IP:
  - `panel.example.com` → `VPS_IP`
  - `example.com` → `VPS_IP` (only if you host `site/` too)
- On your Windows PC (only to rebuild the panel): this repo, Flutter (the build script expects
  `D:\lab\flutter\bin`), Node.js, and `supabase/.env` filled in (it is git-ignored
  and never goes to the VPS).

## 2. The owner panel build is in the repo

`panel/` holds a ready-built owner panel, so the VPS needs no Flutter. Rebuild it
only when the panel code changes (see section 8).

## 3. Install Caddy on the VPS

Caddy serves static files and gets HTTPS certificates from Let's Encrypt by
itself. Telegram only opens Mini Apps over HTTPS.

```bash
ssh user@VPS_IP

sudo apt update
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update
sudo apt install -y caddy

sudo ufw allow OpenSSH
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable

sudo apt install -y git
```

## 4. Get the files from GitHub (on the VPS)

```bash
sudo git clone https://github.com/sardor710/actrauz.git /opt/actra
sudo chmod -R a+rX /opt/actra
```

Caddy serves `/opt/actra/panel` and `/opt/actra/site` straight from the clone.

## 5. Configure Caddy (on the VPS)

Replace `/etc/caddy/Caddyfile` with:

```caddyfile
panel.example.com {
	root * /opt/actra/panel
	encode zstd gzip
	# Single-page app: unknown paths load index.html
	try_files {path} /index.html
	file_server
	header {
		Cache-Control "no-cache"
		X-Content-Type-Options "nosniff"
	}
}

example.com {
	root * /opt/actra/site
	encode zstd gzip
	try_files {path} {path}.html
	file_server
}
```

`no-cache` matches what `serve-panel.mjs` sends: browsers revalidate on each
open, so owners get a new build as soon as you pull it. `{path}.html` lets
`/privacy` serve `privacy.html`.

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

The first request to each domain fetches its certificate (DNS must already
point at the VPS). If it fails, `sudo journalctl -u caddy -n 50` says why.

## 6. Check it

```powershell
curl.exe -I https://panel.example.com/
```

```powershell
curl.exe -I https://example.com/privacy
```

Both should answer `HTTP/1.1 200` (or `HTTP/2 200`). Opening the panel in a
normal browser shows its page; signing in only works from inside Telegram,
since the panel signs owners in with Telegram's Mini App data.

## 7. Point the bot at the panel (founder's go required)

This is the T8 go-live step. It runs **on your PC** (it needs `supabase/.env`),
not on the VPS. It saves `OWNER_PANEL_URL`, adds `/panel` to the bot's commands,
and re-sets the menu button of **every real venue owner** to this address.

Dry run first; it changes nothing:

```powershell
cd D:\actra\supabase
node scripts/panel-url.mjs https://panel.example.com/ --dry-run
```

Then, with the founder's go:

```powershell
node scripts/panel-url.mjs https://panel.example.com/
```

After this, **do not run `serve-panel.mjs --point-bot`** again: it would move
every owner back to a temporary tunnel address. Plain `serve-panel.mjs`
(without `--point-bot`) is still fine for local testing.

The Monday owner reports are a separate switch (`node scripts/deploy.mjs jobs`)
and also need the founder's go.

## 8. Updating the panel later

On your PC, rebuild (the script also copies the build into `panel/`), then push:

```powershell
cd D:\actra
app\tool\build_owner_panel.cmd
git add panel
git commit -m "Rebuild owner panel"
git push
```

On the VPS:

```bash
sudo git -C /opt/actra pull
```

No Caddy reload is needed. The address stays the same, so the bot needs no
change. To roll back: `sudo git -C /opt/actra checkout <older-commit> -- panel`.

## What does not go on the VPS

- **`supabase/.env`** and any Telegram bot token or Supabase access token. The
  panel build only carries the project URL and anon key, which are public by
  design.
- **Edge functions, migrations, the bot webhook**: deploy them to Supabase with
  `node supabase\scripts\deploy.mjs` from your PC, as before.
- **The APKs**: distribute them from `releases/` or through Google Play.
