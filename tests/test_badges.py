"""Tests for tools/badges.py (run: python -m unittest discover tests)."""
import os
import sys
import unittest
import xml.etree.ElementTree as ET

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "tools"))
from badges import SMALL, all_badges, letters  # noqa: E402

STATS = {"total": 1234567, "garmin_installs": 2860, "pickets_stars": 47, "dtm_repos": 42, "repos": {n: 1000 for n in SMALL}}


class Badges(unittest.TestCase):
    def test_every_badge_is_a_picture_that_says_its_number(self):
        made = all_badges(STATS, letters())
        self.assertEqual(len(made), 5 + len(SMALL))
        for name, svg in made.items():
            root = ET.fromstring(svg)
            self.assertGreater(int(root.get("width")), 40, name)
            self.assertNotIn("href", svg, name)     # nothing to fetch
        self.assertIn('aria-label="1,234,567 downloads"', made["downloads"])
        self.assertIn('aria-label="2,860+ installs"', made["garmin-small"])

    def test_what_could_not_be_counted_has_no_badge(self):
        s = dict(STATS, pickets_stars=None, repos={})
        del s["garmin_installs"]
        self.assertEqual(sorted(all_badges(s, letters())), ["downloads", "dtm-mods"])


if __name__ == "__main__":
    unittest.main()
