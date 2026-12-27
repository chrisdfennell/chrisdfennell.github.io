"""Tests for tools/badges.py (run: python -m unittest discover tests)."""
import os
import sys
import unittest
import xml.etree.ElementTree as ET

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "tools"))
from badges import PICKETS, SMALL, all_badges, letters, readme_badges, strip  # noqa: E402

STATS = {"total": 1234567, "garmin_installs": 2860, "pickets_stars": 47, "dtm_repos": 42, "pickets": {"release": "v1.19.1", "issues": 1}, "repos": {n: 1000 for n in SMALL}}


class Badges(unittest.TestCase):
    def test_every_badge_is_a_picture_that_says_its_number(self):
        made = {k: v for k, v in all_badges(STATS, letters()).items() if not k.startswith("made/")}
        self.assertEqual(len(made), 8 + len(SMALL) + len(PICKETS))
        for name, svg in made.items():
            root = ET.fromstring(svg)
            self.assertGreater(int(root.get("width")), 40, name)
            self.assertNotIn("href", svg, name)     # nothing to fetch
        self.assertIn('aria-label="1,234,567 downloads"', made["downloads"])
        self.assertIn('aria-label="v1.19.1 newest release"', made["pickets-release"])
        self.assertIn('aria-label="1 open issue"', made["pickets-issues"])
        self.assertIn('aria-label="2,860+ installs"', made["garmin-small"])

    def test_what_could_not_be_counted_has_no_badge(self):
        s = dict(STATS, pickets_stars=None, repos={}, pickets=None)
        del s["garmin_installs"]
        self.assertEqual(sorted(k for k in all_badges(s, letters()) if not k.startswith("made/")), sorted(["downloads", "dtm-mods"] + ["pickets-" + p[0] for p in PICKETS]))

    def test_every_letter_of_the_fixed_badges_can_be_drawn(self):
        f = letters()
        for slug, (bold, beside) in readme_badges().items():
            self.assertEqual([c for c in bold if c not in f["bold"]["glyphs"]] + [c for c in beside if c not in f["semi"]["glyphs"]], [], slug)

    def test_a_repo_strip_says_what_is_known_and_wraps(self):
        full = {"downloads": 1, "garmin": 1000, "docker": 2300, "release": "v1.2.0-beta (x)", "stars": 3, "language": "Monkey C", "license": "MIT"}
        svg = strip(letters(), full)
        root = ET.fromstring(svg)
        self.assertIn("1 download, 1,000+ Garmin installs, 2,300 Docker pulls, v1.2.0-beta (x) newest release, 3 stars, Monkey C, MIT license", svg)
        self.assertLessEqual(int(root.get("width")), 490)
        self.assertGreater(int(root.get("height")), 24)
        self.assertEqual(int(ET.fromstring(strip(letters(), {"language": "C#"})).get("height")), 24)
        self.assertIsNone(strip(letters(), {}))


if __name__ == "__main__":
    unittest.main()
