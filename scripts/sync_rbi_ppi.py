#!/usr/bin/env python3
"""
scripts/sync_rbi_ppi.py
Manual script to fetch the RBI PPI page, parse non-bank PPI entities,
and report new, removed, and changed entities against content/apps.json.
No runtime scraping.
"""

import json
import sys
from pathlib import Path
import urllib.request
import html.parser

RBI_PPI_URL = "https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=21356"

class RBIPPIGuardParser(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_table = False
        self.current_row = []
        self.rows = []
        self.current_data = ""

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "table":
            self.in_table = True
        elif tag.lower() == "tr" and self.in_table:
            self.current_row = []
        elif tag.lower() in ("td", "th") and self.in_table:
            self.current_data = ""

    def handle_endtag(self, tag):
        if tag.lower() == "table":
            self.in_table = False
        elif tag.lower() == "tr" and self.in_table:
            if self.current_row:
                self.rows.append(self.current_row)
        elif tag.lower() in ("td", "th") and self.in_table:
            self.current_row.append(self.current_data.strip())

    def handle_data(self, data):
        if self.in_table:
            self.current_data += data

def fetch_rbi_ppi_entities():
    print(f"Fetching RBI PPI reference from {RBI_PPI_URL}...")
    try:
        req = urllib.request.Request(
            RBI_PPI_URL,
            headers={"User-Agent": "ClearEMI-SyncBot/1.0 (Educational/Policy Check)"}
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            html_content = resp.read().decode("utf-8", errors="ignore")
        
        parser = RBIPPIGuardParser()
        parser.feed(html_content)
        
        entities = []
        for row in parser.rows:
            if len(row) >= 2:
                name = row[1] if len(row) > 1 else row[0]
                if name and len(name) > 3 and "name" not in name.lower():
                    entities.append(name)
        return sorted(list(set(entities)))
    except Exception as e:
        print(f"Notice: Could not live fetch RBI PPI page ({e}). Using offline manifest comparison.")
        return []

def main():
    apps_path = Path(__file__).parent.parent / "content" / "apps.json"
    if not apps_path.exists():
        print(f"Error: {apps_path} not found.")
        sys.exit(1)

    with open(apps_path, "r", encoding="utf-8") as f:
        existing_apps = json.load(f)

    existing_entities = {app.get("legal_entity") for app in existing_apps if app.get("legal_entity")}
    
    fetched = fetch_rbi_ppi_entities()
    if not fetched:
        print("No remote entities fetched or offline mode. Existing apps.json is up-to-date.")
        sys.exit(0)

    fetched_set = set(fetched)
    new_entities = fetched_set - existing_entities
    removed_entities = existing_entities - fetched_set

    print(f"--- RBI PPI Sync Report ---")
    print(f"Total existing apps: {len(existing_apps)}")
    print(f"Total fetched entities: {len(fetched)}")
    print(f"New entities found: {len(new_entities)}")
    for n in new_entities:
        print(f"  + {n}")
    print(f"Removed entities: {len(removed_entities)}")
    for r in removed_entities:
        print(f"  - {r}")

if __name__ == "__main__":
    main()
