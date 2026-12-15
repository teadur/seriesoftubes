# Your own copy of the game

The game is the page at **https://seriesoftub.es**, on GitHub Pages and nowhere else
([ADR 0001](adr/0001-github-pages-only.md)). It is also MIT-licensed static files, so you may put a copy on an address
of your own: for a LAN, a class or a test of your branch. This page is about the **page**; for a multiplayer server see
[HOSTING.md](HOSTING.md). What you host is yours to run, and saves stay with the address they were made on.

## Settings

Three environment variables, all optional. Not set: as on seriesoftub.es. Set: your address instead. Set but
**empty**: switched off.

| Variable | What it changes | Not set | Empty |
| --- | --- | --- | --- |
| `SOT_SITE_URL` | The copy's own address (`https://tubes.example.org`, no path): canonical link, link previews, structured data, sitemap, `robots.txt`, `CNAME`, and the link the share button sends | seriesoftub.es | as not set |
| `SOT_STATS_URL` | The [ridiculytics](https://github.com/fjaeckel/ridiculytics) collector that counts visits, under your host name | counts on seriesoftub.es only, so your copy counts nothing | no counter, and the page's security policy allows none |
| `SOT_RELAY_URL` | The multiplayer server the game offers (`wss://…/fed`) | the project's server list | offers none; players can still type an address |

With a collector of your own, the visitors' data is your responsibility: `site/privacy.html` describes the one on
seriesoftub.es. A copy built without the project's signing key also has no copy of its multiplayer ban list
(`federation/authority.json`); servers enforce theirs themselves.

## In a container

The site is built when the container starts (about a second), so the settings are ordinary runtime variables:

```bash
docker build -f docker/site.Dockerfile -t tubes-site .
docker run --rm -p 8080:8080 \
  -e SOT_SITE_URL=https://tubes.example.org -e SOT_STATS_URL= -e SOT_RELAY_URL= \
  tubes-site
```

It listens on `PORT` (8080), runs as an unprivileged user and keeps no state. Put it behind something that does HTTPS:
browsers allow offline play and multiplayer only on a secure page (or on `localhost`).

## As static files

The same variables work for a build you upload yourself. The files must sit at the root of a host name, not in a folder:

```bash
SOT_SITE_URL=https://tubes.example.org SOT_STATS_URL= SOT_RELAY_URL= npm run build   # into _site/
```
