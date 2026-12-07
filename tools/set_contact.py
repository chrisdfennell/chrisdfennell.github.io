"""Puts the contact address into index.html, replacing the placeholder.

The address is not kept in this repo's tools or docs. Set it in the environment and run:

    set SITE_CONTACT_EMAIL=you@example.com      (cmd)
    $env:SITE_CONTACT_EMAIL = "you@example.com" (PowerShell)
    python tools/set_contact.py
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLACEHOLDER = "mailto:CONTACT_EMAIL"


def main():
    address = os.environ.get("SITE_CONTACT_EMAIL", "").strip()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", address):
        print("SITE_CONTACT_EMAIL is not set to an email address; nothing changed")
        return 1
    path = os.path.join(ROOT, "index.html")
    with open(path, encoding="utf-8") as f:
        html = f.read()
    if PLACEHOLDER not in html:
        print("no placeholder in index.html; nothing changed")
        return 1
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(html.replace(PLACEHOLDER, "mailto:" + address))
    print("contact set")
    return 0


if __name__ == "__main__":
    sys.exit(main())
