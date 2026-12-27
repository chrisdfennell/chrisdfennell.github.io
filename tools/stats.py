"""Counts how often Chris's software is downloaded and writes data/stats.json for the page.

Downloads are the download counts of release files (GitHub release assets) of every public,
non-fork repo owned by chrisdfennell. DTM Mods is a separate organization (shared with Steve)
and is not counted. Garmin Connect IQ store installs are added as their own number: the store
gives each app's downloads rounded down (1, 10, 100, 1,000, ...), so it is a "N+" floor. Run by the scheduled workflow (.github/workflows/stats.yml), or by hand:

    python tools/stats.py          # uses GITHUB_TOKEN when set, else the public API limits
"""
import datetime
import json
import os
import sys
import urllib.request

OWNER = "chrisdfennell"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "stats.json")
STORE = "https://apps.garmin.com/api/appsLibraryExternalServices/api/asw/apps/"
# The store cannot list a developer's apps: add each new Connect IQ app's ID here
# (from its store link, apps.garmin.com/apps/<id>).
GARMIN_APPS = {
    "Goat Face": "5c528690-834c-4695-a8e7-ce0192b59030",
    "Passed Note": "26c6b285-4610-4a81-afe8-f5dfa7badf0c",
    "Penumbra": "4c9dabaa-48c4-4ebf-815d-3082b7556264",
    "GridRecon": "44a55871-77f2-42f6-83f1-1035e89cc4f4",
    "SentryKey": "5b059618-6481-4a1e-a0f4-9acd1a2a4ac3",
    "Star Spangled Banner": "f5abc556-925d-41b7-b3e0-8852fb439f8d",
    "Bloom": "7fbc043b-1ad6-4de7-b899-68135c36e92d",
    "Snowfall": "fe7231ad-9f3e-44ca-8b9c-28453b25a698",
    "Autumn": "2ba5d078-7109-4ad7-a350-1d1e0c213405",
    "Summertime": "9ff12cd1-1f5a-4cf7-af07-d0f5c70ce945",
    "Tamawatchi": "19a1527d-152d-4da9-b56d-d8cefbac5319",
    "Abyss": "475f52b1-e347-4389-8c63-02d8e1daa695",
    "Sanctuary": "ee5b9067-0397-44f3-a565-3f2a079809d0",
    "Nimbus": "b8111051-15d0-4341-ba63-0acab5f14482",
    "Aether Luxury Analog": "ce8cbd92-548c-4330-9a6e-2bb133353798",
    "Cyberpunk BCD Binary": "93cb3ab0-ec48-4b77-addd-49d29d79978a",
}


# Which repo each store app is, and which repos have a Docker image: their numbers go on the repo's own strip.
GARMIN_REPOS = {
    "Goat-Watchface": "Goat Face", "PassedNote-Watchface": "Passed Note", "Penumbra": "Penumbra", "GridRecon": "GridRecon",
    "SentryKey": "SentryKey", "StarSpangledBanner-Watchface": "Star Spangled Banner", "Spring-Watchface": "Bloom",
    "WinterTime-Watchface": "Snowfall", "AutumnTime-Watchface": "Autumn", "SummerTime-Watchface": "Summertime",
    "Tamawatchi": "Tamawatchi", "Abyss-Watchface": "Abyss", "Sanctuary-Watchface": "Sanctuary", "nimbus-watchface": "Nimbus",
    "Aether": "Aether Luxury Analog", "CyberpunkBinary": "Cyberpunk BCD Binary",
}
DOCKER_REPOS = {"Kontainr": "fennch/kontainr", "goatos": "fennch/goatos"}


def projects(repos, garmin_counts=None, docker=None):
    """What each public repo's strip of badges says; a number nobody knows is left out."""
    garmin = dict(zip(GARMIN_APPS, garmin_counts or []))
    out = {}
    for r in repos:
        if r["fork"] or r["private"]:
            continue
        shown = [x for x in r["releases"] if not x.get("draft")]
        lic = (r.get("license") or {}).get("spdx_id")
        p = {"downloads": sum(a["download_count"] for x in shown for a in x["assets"]),
             "release": max(shown, key=lambda x: x["published_at"])["tag_name"] if shown else None,
             "stars": r.get("stargazers_count"), "language": r.get("language"),
             "license": None if lic == "NOASSERTION" else lic,
             "garmin": garmin.get(GARMIN_REPOS.get(r["name"])), "docker": (docker or {}).get(r["name"])}
        out[r["name"]] = {k: v for k, v in p.items() if v}
    return out


def docker_pulls():
    out = {}
    for repo, image in DOCKER_REPOS.items():
        try:
            req = urllib.request.Request("https://hub.docker.com/v2/repositories/%s/" % image, headers={"User-Agent": "site-stats"})
            with urllib.request.urlopen(req, timeout=30) as r:
                out[repo] = int(json.load(r)["pull_count"])
        except Exception as e:  # never let it stop the GitHub numbers
            print("Docker Hub skipped for %s: %s" % (repo, e))
    return out


def summarize(repos, pickets_stars, dtm_repos, now_iso, garmin_counts=None, pickets=None):
    counts = {}
    for r in repos:
        if r["fork"] or r["private"]:
            continue
        n = sum(a["download_count"] for rel in r["releases"] for a in rel["assets"])
        if n > 0:
            counts[r["name"]] = n
    out = {"updated": now_iso, "total": sum(counts.values()), "repos": counts,
           "pickets_stars": pickets_stars, "dtm_repos": dtm_repos}
    if garmin_counts is not None:
        out["garmin_installs"] = sum(garmin_counts)
    if pickets is not None:
        out["pickets"] = pickets
    return out


def garmin_counts():
    """Each store app's rounded download count; None if any record fails (a partial sum would undercount)."""
    try:
        counts = []
        for app_id in GARMIN_APPS.values():
            req = urllib.request.Request(STORE + app_id, headers={"User-Agent": "site-stats"})
            with urllib.request.urlopen(req, timeout=30) as r:
                n = json.load(r)["downloadCount"]
            if not isinstance(n, int):
                return None
            counts.append(n)
        return counts
    except Exception as e:  # the store's API is undocumented: never let it stop the GitHub numbers
        print("Garmin store skipped: %s" % e)
        return None


def get(url):
    """All pages of a GitHub API list (or the one object), following the Link header."""
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "site-stats"}
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = "Bearer " + token
    items, page = [], url
    while page:
        with urllib.request.urlopen(urllib.request.Request(page, headers=headers), timeout=30) as r:
            body = json.load(r)
            if not isinstance(body, list):
                return body
            items += body
            links = r.headers.get("Link") or ""
            page = next((p.split(";")[0].strip(" <>") for p in links.split(",") if 'rel="next"' in p), None)
    return items


def pickets_now(releases, issues):
    """Pickets' newest release (drafts don't count) and its open issues (GitHub lists pull requests among them)."""
    out = [r for r in releases if not r.get("draft")]
    return {"release": max(out, key=lambda r: r["published_at"])["tag_name"] if out else None,
            "issues": sum("pull_request" not in i for i in issues)}


def main():
    repos = get("https://api.github.com/users/%s/repos?type=owner&per_page=100" % OWNER)
    for r in repos:
        r["releases"] = [] if r["fork"] else get("https://api.github.com/repos/%s/%s/releases?per_page=100" % (OWNER, r["name"]))
    stars = next((r["stargazers_count"] for r in repos if r["name"] == "Pickets"), None)  # None keeps the star slot hidden
    dtm = get("https://api.github.com/orgs/DTM-Mods").get("public_repos", 0)
    pickets = next((pickets_now(r["releases"], get("https://api.github.com/repos/%s/Pickets/issues?state=open&per_page=100" % OWNER))
                    for r in repos if r["name"] == "Pickets"), None)
    now = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    garmin = garmin_counts()
    stats = summarize(repos, stars, dtm, now, garmin, pickets)
    stats["projects"] = projects(repos, garmin, docker_pulls())
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        json.dump(stats, f, indent=1, sort_keys=True)
        f.write("\n")
    print("total %d over %d repos; Garmin %s+" % (stats["total"], len(stats["repos"]), stats.get("garmin_installs", "-")))
    return 0


if __name__ == "__main__":
    sys.exit(main())
