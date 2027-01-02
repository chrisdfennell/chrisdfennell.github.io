"""Checks index.html (the sections, the headings, the links and the meta tags), robots.txt and sitemap.xml.

    python tools/check_site.py              # structure only (offline)
    python tools/check_site.py --links      # also: every http(s) link answers
    python tools/check_site.py --published  # also: the contact address is filled in

The page must read in full without JavaScript, so everything checked here is plain HTML.
"""
import os
import re
import sys
import urllib.request
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://chrisdfennell.github.io/"
SECTIONS = [("home", "mark"), ("pawbulous", "paw"), ("gamelaunch", "controller"),
            ("bless-you", "virus"), ("games", "rocket"), ("dtm-mods", "tractor"), ("free", "seeds"), ("contact", "badge")]
HEADINGS = ["Software,", "Pawbulous", "GameLaunch", "Bless You", "Still growing.", "DTM Mods", "Take a seed.", "Let's build"]
LINKS = ["https://pawbulo.us", "https://demo.pawbulo.us/#demo",
         "https://play.google.com/store/apps/details?id=com.fennell.gamelaunch", "https://youtu.be/tPAfG_3lNWk",
         "https://dtmmods.com", "https://chrisdfennell.github.io/Pickets/",
         "https://chrisdfennell.github.io/Skein/", "https://showthesteps.org",
         "https://chrisdfennell.github.io/cribbage-online/",
         "https://github.com/chrisdfennell/LabbyTwo/releases/latest",
         "https://github.com/chrisdfennell/lumina/releases/latest",
         "https://rust-and-rivets.com/", "https://sinforged.com", "https://noairbags.fennellss.com",
         "https://countyline.fennellss.com", "https://playblessyou.com",
         "https://apps.garmin.com/developer/4358f092-47c7-4a57-b3ac-e19d4bfc6790/apps",
         "https://github.com/chrisdfennell?tab=repositories&language=monkey+c",
         "https://github.com/chrisdfennell", "https://www.youtube.com/@FennellSoftwareSolutions"]
PLACEHOLDER = "mailto:CONTACT_EMAIL"


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sections, self.hrefs, self.metas, self.icons, self.headings = [], [], {}, [], []
        self.lang, self.text, self._heading = None, [], None
        self.canonical = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang")
        if tag == "section" and "sec" in (a.get("class") or "").split():
            self.sections.append((a.get("id"), a.get("data-picture")))
        if tag == "a" and a.get("href"):
            self.hrefs.append(a["href"])
        if tag == "meta" and a.get("property"):
            self.metas[a["property"]] = a.get("content")
        if tag == "link" and "icon" in (a.get("rel") or ""):
            self.icons.append(a.get("href"))
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")
        if tag in ("h1", "h2"):
            self._heading = []

    def handle_endtag(self, tag):
        if tag in ("h1", "h2") and self._heading is not None:
            self.headings.append(" ".join("".join(self._heading).split()))
            self._heading = None

    def handle_data(self, data):
        self.text.append(data)
        if self._heading is not None:
            self._heading.append(data)


def read_page():
    page = Page()
    with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as f:
        page.feed(f.read())
    return page


def check_structure(page):
    problems = []
    if page.lang != "en":
        problems.append('<html lang="en"> missing')
    if page.sections != SECTIONS:
        problems.append("sections are %s, expected %s" % (page.sections, SECTIONS))
    for h in HEADINGS:
        if not any(x.startswith(h) for x in page.headings):
            problems.append("heading missing: %s" % h)
    if " ".join("".join(page.text).split()).count("Fennell Software Solutions, LLC") < 2:
        problems.append('"Fennell Software Solutions, LLC" appears fewer than twice')
    for link in LINKS:
        if link not in page.hrefs:
            problems.append("link missing: %s" % link)
    if not any(h.startswith("mailto:") for h in page.hrefs):
        problems.append("mailto: link missing")
    if page.metas.get("og:image") != SITE + "img/og.png":
        problems.append("og:image is %r" % page.metas.get("og:image"))
    if not page.icons:
        problems.append("no icon links")
    for href in page.icons:
        if not os.path.exists(os.path.join(ROOT, href)):
            problems.append("icon file missing: %s" % href)
    if page.canonical != SITE:
        problems.append("canonical link is %r" % page.canonical)
    return problems


def check_search_files():
    """robots.txt lets every crawler in (it covers the project sites too) and names the sitemap;
    the sitemap starts with the home page and lists only addresses on this site."""
    problems = []
    try:
        robots = open(os.path.join(ROOT, "robots.txt"), encoding="utf-8").read()
        sitemap = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read()
    except OSError as e:
        return ["missing: %s" % e.filename]
    if 'name="google-site-verification"' not in open(os.path.join(ROOT, "index.html"), encoding="utf-8").read():
        problems.append("the Search Console verification tag is missing")
    if "Sitemap: %ssitemap.xml" % SITE not in robots:
        problems.append("robots.txt does not name the sitemap")
    if re.search(r"^\s*Disallow:\s*\S", robots, re.M):
        problems.append("robots.txt blocks something")
    locs = re.findall(r"<loc>([^<]+)</loc>", sitemap)
    if not locs or locs[0] != SITE:
        problems.append("sitemap does not start with %s" % SITE)
    problems += ["sitemap address off the site: %s" % u for u in locs if not u.startswith((SITE, "https://rust-and-rivets.com/"))]
    return problems


def check_links(page):
    problems = []
    for href in sorted({h for h in page.hrefs if h.startswith("http")}):
        req = urllib.request.Request(href, headers={"User-Agent": "Mozilla/5.0 (site link check)"})
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                if r.status != 200:
                    problems.append("%s answered %s" % (href, r.status))
        except Exception as e:  # any failure to load counts as a broken link
            problems.append("%s failed: %s" % (href, e))
    return problems


def main(args):
    page = read_page()
    problems = check_structure(page) + check_search_files()
    if "--links" in args:
        problems += check_links(page)
    if "--published" in args and PLACEHOLDER in page.hrefs:
        problems.append("the contact address is still the placeholder; run tools/set_contact.py")
    for p in problems:
        print("FAIL", p)
    print("site ok" if not problems else "%d problem(s)" % len(problems))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
