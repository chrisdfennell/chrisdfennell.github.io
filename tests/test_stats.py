"""Tests for tools/stats.py (run: python -m unittest discover tests)."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "tools"))
from stats import GARMIN_APPS, GARMIN_REPOS, pickets_now, projects, summarize  # noqa: E402


def repo(name, counts, fork=False, private=False):
    return {"name": name, "fork": fork, "private": private,
            "releases": [{"assets": [{"download_count": c} for c in release]} for release in counts]}


class Summarize(unittest.TestCase):
    def setUp(self):
        self.out = summarize([
            repo("Pickets", [[1000, 500], [264]]),
            repo("Skein", [[1272]]),
            repo("ForkedThing", [[999]], fork=True),
            repo("Secret", [[50]], private=True),
            repo("NoReleases", []),
            repo("ZeroDownloads", [[0, 0]]),
        ], pickets_stars=44, dtm_repos=41, now_iso="2026-12-06T21:00:00Z", garmin_counts=[1000, 100, 10, 0])

    def test_counts_every_asset_of_every_release(self):
        self.assertEqual(self.out["repos"]["Pickets"], 1764)
        self.assertEqual(self.out["total"], 1764 + 1272)

    def test_skips_forks_private_and_empty_repos(self):
        self.assertEqual(set(self.out["repos"]), {"Pickets", "Skein"})

    def test_keys(self):
        self.assertEqual(set(self.out), {"updated", "total", "repos", "pickets_stars", "dtm_repos", "garmin_installs"})
        self.assertEqual(self.out["updated"], "2026-12-06T21:00:00Z")
        self.assertEqual((self.out["pickets_stars"], self.out["dtm_repos"]), (44, 41))

    def test_garmin_installs_is_the_sum_of_the_store_floors(self):
        self.assertEqual(self.out["garmin_installs"], 1110)

    def test_pickets_newest_release_and_issues_without_drafts_and_pull_requests(self):
        rel = [{"tag_name": "v2", "draft": True, "published_at": None}, {"tag_name": "v1.9", "published_at": "2026-12-27T01:00:00Z"},
               {"tag_name": "v1.8", "published_at": "2026-12-20T01:00:00Z"}]
        self.assertEqual(pickets_now(rel, [{"number": 1}, {"number": 2, "pull_request": {}}]), {"release": "v1.9", "issues": 1})
        self.assertEqual(pickets_now([], []), {"release": None, "issues": 0})

    def test_projects_leave_out_what_is_not_known(self):
        self.assertEqual(set(GARMIN_REPOS.values()) - set(GARMIN_APPS), set())
        r = {"name": "Penumbra", "fork": False, "private": False, "language": "Monkey C", "stargazers_count": 0, "license": {"spdx_id": "MIT"},
             "releases": [{"tag_name": "v1", "published_at": "2026-01-01T00:00:00Z", "assets": [{"download_count": 7}]}]}
        bare = {"name": "Bare", "fork": False, "private": False, "language": None, "license": {"spdx_id": "NOASSERTION"}, "releases": []}
        out = projects([r, bare, dict(r, name="Secret", private=True), dict(r, name="Fork", fork=True)], list(range(1, len(GARMIN_APPS) + 1)))
        self.assertEqual(out, {"Penumbra": {"downloads": 7, "release": "v1", "language": "Monkey C", "license": "MIT", "garmin": 3}, "Bare": {}})

    def test_no_garmin_line_when_the_store_failed(self):
        out = summarize([], None, 0, "2026-12-06T21:00:00Z", garmin_counts=None)
        self.assertNotIn("garmin_installs", out)


if __name__ == "__main__":
    unittest.main()
