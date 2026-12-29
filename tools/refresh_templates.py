#!/usr/bin/env python3
"""POP 틀 목록 검증 + 대기함(template-inbox.json) 병합.

  python3 tools/refresh_templates.py            # 검증 + 병합
  python3 tools/refresh_templates.py --check    # 검증만 (CI용)
"""
import json, os, sys, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CATALOG = os.path.join(ROOT, "data", "pop-templates.json")
INBOX = os.path.join(ROOT, "data", "template-inbox.json")

KINDS = {"clean", "timesale", "flash", "fresh", "butcher", "seafood", "bogo", "split",
         "bigprice", "mart3", "photoprice", "plain", "minimal", "vivid",
         "tred", "tyellow", "tink", "tstrike", "tbadge",
         "closing", "bundle", "origin", "weekend",
         "blankwhite", "blankcream", "blankyellow", "blankboard", "blankgrid",
         "hm_yellow", "hm_redcard", "hm_warehouse", "hm_whred", "hm_fresh_origin", "hm_flash",
         "hm_bogo", "hm_compare", "hm_md", "hm_esl", "hm_endcap", "pick_today", "meat_grade",
         "fish_auction", "fruit_brix", "bakery_deli", "drink_box", "refill_large", "dusk_sticker",
         "gift_premium", "open_clearance",
         "frame"}
REQUIRED = ("id", "name", "kind", "bg", "accent", "ink")
COLOR_KEYS = ("bg", "accent", "ink", "soft")


def is_color(v):
    return isinstance(v, str) and v.startswith("#") and len(v) in (4, 7)


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def validate(catalog):
    errors = []
    tpls = catalog.get("templates")
    if not isinstance(tpls, list) or len(tpls) < 8:
        errors.append("templates must be a list of at least 8 items")
        return errors
    ids = set()
    for i, t in enumerate(tpls):
        for k in REQUIRED:
            if k not in t:
                errors.append(f"[{i}] missing {k}")
        if t.get("kind") not in KINDS:
            errors.append(f"[{i}] unknown kind {t.get('kind')}")
        if t.get("id") in ids:
            errors.append(f"[{i}] duplicate id {t.get('id')}")
        ids.add(t.get("id"))
        for c in COLOR_KEYS:
            if c in t and not is_color(t[c]):
                errors.append(f"[{i}] bad color {c}={t[c]}")
        if t.get("w", 1200) < 600 or t.get("h", 1600) < 600:
            errors.append(f"[{i}] size too small")
    return errors


def main():
    check_only = "--check" in sys.argv
    catalog = load(CATALOG)
    errors = validate(catalog)
    if errors:
        print("INVALID")
        for e in errors:
            print(" -", e)
        sys.exit(1)
    print(f"OK · {len(catalog['templates'])} templates · version {catalog.get('version')}")

    if check_only or not os.path.exists(INBOX):
        return

    inbox = load(INBOX)
    pending = inbox.get("pending") or []
    if not pending:
        print("inbox empty")
        return

    have = {t["id"] for t in catalog["templates"]}
    added = 0
    for t in pending:
        if t.get("id") in have:
            print("skip duplicate", t.get("id"))
            continue
        t.setdefault("w", 1600 if t.get("kind") == "split" else 1200)
        t.setdefault("h", 1200 if t.get("kind") == "split" else 1600)
        t.setdefault("soft", "#FFF3F3")
        t.setdefault("note", "자동 추가")
        catalog["templates"].append(t)
        have.add(t["id"])
        added += 1

    if added:
        catalog["version"] = datetime.date.today().strftime("%Y.%m.%d") + "-r" + str(len(pending))
        catalog["updated"] = datetime.date.today().isoformat()
        with open(CATALOG, "w", encoding="utf-8") as f:
            json.dump(catalog, f, ensure_ascii=False, indent=2)
            f.write("\n")
        with open(INBOX, "w", encoding="utf-8") as f:
            json.dump({"pending": []}, f, ensure_ascii=False, indent=2)
            f.write("\n")
        print(f"merged {added} templates → version {catalog['version']}")


if __name__ == "__main__":
    main()
