"""Counts how often Chris's software is downloaded and writes data/stats.json for the page.

Downloads are the download counts of release files (GitHub release assets) of every public,
non-fork repo owned by chrisdfennell. DTM Mods is a separate organization (shared with Steve)
and is not counted. Run by the scheduled workflow (.github/workflows/stats.yml), or by hand:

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


def summarize(repos, pickets_stars, dtm_repos, now_iso):
    counts = {}
    for r in repos:
        if r["fork"] or r["private"]:
            continue
        n = sum(a["download_count"] for rel in r["releases"] for a in rel["assets"])
        if n > 0:
            counts[r["name"]] = n
    return {"updated": now_iso, "total": sum(counts.values()), "repos": counts,
            "pickets_stars": pickets_stars, "dtm_repos": dtm_repos}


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


def main():
    repos = get("https://api.github.com/users/%s/repos?type=owner&per_page=100" % OWNER)
    for r in repos:
        r["releases"] = [] if r["fork"] else get("https://api.github.com/repos/%s/%s/releases?per_page=100" % (OWNER, r["name"]))
    stars = next((r["stargazers_count"] for r in repos if r["name"] == "Pickets"), None)  # None keeps the star slot hidden
    dtm = get("https://api.github.com/orgs/DTM-Mods").get("public_repos", 0)
    now = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    stats = summarize(repos, stars, dtm, now)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        json.dump(stats, f, indent=1, sort_keys=True)
        f.write("\n")
    print("total %d over %d repos" % (stats["total"], len(stats["repos"])))
    return 0


if __name__ == "__main__":
    sys.exit(main())
