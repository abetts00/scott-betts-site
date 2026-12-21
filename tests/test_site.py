import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
import json
import re
from data import build


class StableTests(unittest.TestCase):
    def test_fastest_win(self):
        rows = [{"finish": finish, "time": time} for finish, time in [
            ("3rd", "1:55.0"), ("1st", "1:58.4"), ("Scratched", "1:49.2"),
            ("1st", "0:27.1 - 1:56.0")]]
        record = build.horse_stats({"starts": rows})
        self.assertEqual((record["best"],record["starts"],record["w"]), ("1:56.0",3,2))
        self.assertIsNone(build.horse_stats({"starts":rows[:1]})["best"])

    def test_trainer_totals(self):
        horses = [{"starts": [
            {"date": "2026-12-20", "finish": "1st", "purse": 9000},
            {"date": "2026-12-23", "finish": "1st", "purse": 10000},
            {"date": "2027-01-02", "finish": "2nd", "purse": 12000},
            {"date": "2027-01-03", "finish": "Scratched", "purse": None},
            {"date": "2027-01-04", "finish": "4th", "purse": None}]}]
        base = {"starts": 10, "wins": 2, "seconds": 1, "thirds": 1, "earnings": 1000}
        t = build.trainer_totals(horses, base, "2026-12-20")
        self.assertEqual((t["starts"], t["wins"], t["seconds"], t["earnings"], t["missingPurse"]), (13, 3, 2, 9000, 1))
        y = build.trainer_totals(horses, None, "2026-12-20", 2027)
        self.assertEqual((y["starts"], y["seconds"], y["earnings"], y["last"]), (2, 1, 3000, "2027-01-04"))

    def test_owner_portal_link_in_nav(self):
        cfg = {"name": "Test Stable", "ownerPortalUrl": "http://portal.example/owner/login?t=1"}
        page = build.page(cfg, "Title", "", "home")
        self.assertIn('<a href="http://portal.example/owner/login?t=1" class="portal">Owner Portal</a>', page)
        self.assertNotIn("Owner Portal", build.page({"name": "Test Stable"}, "Title", "", "home"))
        # Owner Portal replaces "Meet Scott" in the menu.
        nav = re.search(r"<nav>(.*?)</nav>", page).group(1)
        self.assertNotIn("about.html", nav)
        self.assertTrue(nav.endswith("Owner Portal</a>"))

    def test_about_page_still_linked_from_home(self):
        with TemporaryDirectory() as tmp:
            with patch("sys.argv", ["build", "data/data.json", "data/config.json", tmp]):
                build.main()
            root = Path(tmp)
            self.assertTrue((root / "about.html").exists())
            self.assertIn('<a class="btn" href="about.html">Read Scott\'s story</a>', (root / "index.html").read_text())

    def test_links_and_duplicate_guard(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            data = root / "races.json"
            data.write_bytes(Path("data/data.json").read_bytes())
            with patch("sys.argv", ["build", str(data), "data/config.json", tmp]):
                build.main()
                for page in root.glob("*.html"):
                    for href in re.findall(r'href="(horse-[^"]+.html)"', page.read_text()):
                        self.assertTrue((root/href).exists(), href)
                feed = json.loads(data.read_text())
                rows = next(h["starts"] for h in feed["horses"] if h.get("starts"))
                rows.append(rows[0])
                data.write_text(json.dumps(feed))
                with self.assertRaises(ValueError):
                    build.main()
