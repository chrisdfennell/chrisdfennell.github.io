# chrisdfennell.github.io

The home page of Fennell Software Solutions, LLC: <https://chrisdfennell.github.io/>.

Plain static files served by GitHub Pages: no build step. `index.html` holds all the text and
links and reads fine without JavaScript; `js/` adds the animated blooms behind it.

## Run it locally

```
python -m http.server 8137
```

then open <http://localhost:8137/>. Add `?motion=reduce` to see the page as visitors who turn
off motion see it.

## Check it

```
npm test                          # the JavaScript logic (Node 20 or newer)
python -m unittest discover tests # the download stats script
python tools/check_site.py        # sections, headings, links, meta tags
python tools/check_site.py --links
```

## The contact address

`index.html` carries a placeholder; put the address in with:

```
$env:SITE_CONTACT_EMAIL = "..."; python tools/set_contact.py
```

## Download numbers

`data/stats.json` holds the release download counts of every public repo of chrisdfennell
(not DTM Mods, a separate organization), Pickets' stars and the DTM-Mods repo count. The
workflow `.github/workflows/stats.yml` rewrites it every six hours (or by hand: Actions >
Download stats > Run workflow); `python tools/stats.py` does the same locally.
The workflow commits to `main` whenever the counts change, so run `git pull` before you push.

## Fonts and pictures

Rajdhani (SIL Open Font License, `fonts/OFL.txt`), subset to the characters the page uses. The
icons and the social card come from the private brand repo (`make_brand.py`).
