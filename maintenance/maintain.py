#!/usr/bin/env python3
"""Maintenance checks for claesbackman.com.

Usage (from the repository root):
  python3 maintenance/maintain.py sitemap            # rewrite sitemap.xml, add missing canonical tags
  python3 maintenance/maintain.py links              # check links between pages in this repo
  python3 maintenance/maintain.py links --external   # ... and links to other sites
  python3 maintenance/maintain.py inventory          # review dates and pages missing from the inventory
  python3 maintenance/maintain.py report [--external] [--out FILE]
                                                     # all checks as one markdown report

Exit status is 1 when something is broken (a broken internal link, an
inventory path that no longer exists), 0 otherwise. Overdue reviews and
external links that could not be reached are reported but do not fail.

Needs Python 3.9+ and PyYAML.
"""
from __future__ import annotations

import argparse
import concurrent.futures as cf
import datetime as dt
import fnmatch
import html.parser
import os
import posixpath
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass, field

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INVENTORY = os.path.join(ROOT, "maintenance", "inventory.yml")
TODAY = dt.date.today()
DUE_SOON_DAYS = 30


# --------------------------------------------------------------------------
# Helpers

def load_inventory() -> dict:
    with open(INVENTORY, encoding="utf-8") as f:
        return yaml.safe_load(f)


def html_files() -> list[str]:
    """All .html files in the repo, as paths relative to the root with '/'."""
    out = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if not d.startswith(".")]
        for name in filenames:
            if name.endswith(".html"):
                rel = os.path.relpath(os.path.join(dirpath, name), ROOT)
                out.append(rel.replace(os.sep, "/"))
    return sorted(out)


def git_last_changed(path: str) -> dt.date | None:
    try:
        out = subprocess.run(
            ["git", "log", "-1", "--format=%cs", "--", path],
            cwd=ROOT, capture_output=True, text=True, check=True,
        ).stdout.strip()
    except (subprocess.CalledProcessError, FileNotFoundError):
        return None
    return dt.date.fromisoformat(out) if out else None


def n(count: int, word: str, plural: str | None = None) -> str:
    return f"{count} {word if count == 1 else (plural or word + 's')}"


def add_months(d: dt.date, months: int) -> dt.date:
    y, m = divmod(d.month - 1 + months, 12)
    year, month = d.year + y, m + 1
    for day in (d.day, 30, 29, 28):
        try:
            return dt.date(year, month, day)
        except ValueError:
            continue
    raise ValueError(d)


class PageParser(html.parser.HTMLParser):
    LINK_ATTRS = {"a": "href", "link": "href", "area": "href", "script": "src",
                  "img": "src", "iframe": "src", "source": "src", "video": "src",
                  "audio": "src", "embed": "src"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links: list[str] = []
        self.redirect = False
        self.noindex = False
        self.base: str | None = None   # <base href="...">
        self.is_page = False           # False for fragments meant to be included in another page

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("html", "head", "body", "title"):
            self.is_page = True
        if tag == "base" and a.get("href") and self.base is None:
            self.base = a["href"].strip()
            return
        if tag == "meta":
            if (a.get("http-equiv") or "").lower() == "refresh":
                self.redirect = True
            if (a.get("name") or "").lower() == "robots" and "noindex" in (a.get("content") or "").lower():
                self.noindex = True
            return
        attr = self.LINK_ATTRS.get(tag)
        if attr and a.get(attr):
            self.links.append(a[attr].strip())


def parse_page(rel: str) -> PageParser:
    p = PageParser()
    with open(os.path.join(ROOT, rel), encoding="utf-8", errors="replace") as f:
        try:
            p.feed(f.read())
        except Exception:  # malformed HTML: keep what was parsed
            pass
    return p


def looks_templated(url: str) -> bool:
    """Links built at run time by JavaScript, e.g. href="${url}"."""
    return any(t in url for t in ("${", "{{", "'+", "\"+", "+'", "+\""))


# --------------------------------------------------------------------------
# Sitemap

def page_url(base: str, rel: str) -> str:
    if rel == "index.html":
        return base.rstrip("/") + "/"
    if rel.endswith("/index.html"):
        rel = rel[: -len("index.html")]
    return base.rstrip("/") + "/" + urllib.parse.quote(rel)


def sitemap_pages(inv: dict) -> list[str]:
    excl = inv.get("sitemap_exclude", [])
    pages = []
    for rel in html_files():
        if any(fnmatch.fnmatch(rel, pat) for pat in excl):
            continue
        p = parse_page(rel)
        if p.redirect or p.noindex or not p.is_page:
            continue
        pages.append(rel)
    return pages


def build_sitemap(inv: dict) -> str:
    base = inv["site"]["url"]
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<!-- Generated by maintenance/maintain.py. Do not edit by hand. -->',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    pages = sitemap_pages(inv)
    # Home page first, then alphabetical.
    pages.sort(key=lambda r: (r != "index.html", r.lower()))
    for rel in pages:
        lines.append("  <url>")
        lines.append(f"    <loc>{page_url(base, rel)}</loc>")
        changed = git_last_changed(rel)
        if changed:
            lines.append(f"    <lastmod>{changed.isoformat()}</lastmod>")
        lines.append("  </url>")
    lines.append("</urlset>")
    return "\n".join(lines) + "\n"


CANONICAL_RE = re.compile(r"""<link\b[^>]*\brel\s*=\s*["']?canonical\b""", re.I)
HEAD_RE = re.compile(r"<head(\s[^>]*)?>", re.I)
TITLE_END_RE = re.compile(r"</title\s*>", re.I)  # for pages that leave out <head>


def add_canonicals(inv: dict) -> list[str]:
    """Give every sitemap page a canonical tag pointing to its sitemap URL.

    Without one, Google picks the main version itself among /dir/ and
    /dir/index.html, page and page.html, or URLs with ?query strings, and
    reports the rest as "Duplicate without user-selected canonical". Pages
    that already have a canonical tag are left alone.
    """
    base = inv["site"]["url"]
    changed = []
    for rel in sitemap_pages(inv):
        path = os.path.join(ROOT, rel)
        with open(path, encoding="utf-8", errors="surrogateescape", newline="") as f:
            text = f.read()
        if CANONICAL_RE.search(text):
            continue
        m = HEAD_RE.search(text) or TITLE_END_RE.search(text)
        if not m:
            continue
        nl = "\r\n" if "\r\n" in text[:2000] else "\n"
        tag = f'{nl}<link rel="canonical" href="{page_url(base, rel)}">'
        text = text[: m.end()] + tag + text[m.end():]
        with open(path, "w", encoding="utf-8", errors="surrogateescape", newline="") as f:
            f.write(text)
        changed.append(rel)
    return changed


def cmd_sitemap(_args) -> int:
    inv = load_inventory()
    added = add_canonicals(inv)
    if added:
        print(f"Added a canonical tag to {n(len(added), 'page')}:")
        for rel in added:
            print(f"  {rel}")
    xml = build_sitemap(inv)
    path = os.path.join(ROOT, "sitemap.xml")
    old = open(path, encoding="utf-8").read() if os.path.exists(path) else ""
    if old == xml:
        print("sitemap.xml is up to date.")
    else:
        with open(path, "w", encoding="utf-8") as f:
            f.write(xml)
        print(f"Wrote sitemap.xml with {xml.count('<loc>')} pages.")
    return 0


# --------------------------------------------------------------------------
# Links

@dataclass
class LinkResults:
    broken_internal: list[tuple[str, str]] = field(default_factory=list)  # (page, link)
    broken_external: dict[str, tuple[str, list[str]]] = field(default_factory=dict)  # url -> (reason, pages)
    unverified_external: dict[str, tuple[str, list[str]]] = field(default_factory=dict)
    external_checked: int = 0
    external_skipped: int = 0


def collect_links(inv: dict):
    """Return (internal problems, external url -> pages that link to it)."""
    base = inv["site"]["url"].rstrip("/")
    hosts = {urllib.parse.urlparse(base).netloc} | set(inv["site"].get("aliases", []))
    elsewhere = inv.get("served_elsewhere") or []
    broken: list[tuple[str, str]] = []
    external: dict[str, set[str]] = {}

    for rel in html_files():
        page = parse_page(rel)
        if not page.is_page:
            continue  # a fragment; its links resolve against the page that includes it
        page_dir = posixpath.dirname(rel)
        if page.base and not urllib.parse.urlparse(page.base).scheme:
            page_dir = posixpath.normpath(posixpath.join(page_dir, page.base))
        for link in page.links:
            if not link or link.startswith("#") or looks_templated(link):
                continue
            parsed = urllib.parse.urlparse(link)
            if parsed.scheme in ("mailto", "tel", "javascript", "data", "blob"):
                continue
            if parsed.scheme in ("http", "https") or link.startswith("//"):
                url = link if parsed.scheme else "https:" + link
                url = url.split("#")[0]
                if urllib.parse.urlparse(url).netloc in hosts:
                    # Link to our own domain written out in full: check like an internal link.
                    target = urllib.parse.urlparse(url).path.lstrip("/")
                else:
                    external.setdefault(url, set()).add(rel)
                    continue
            elif parsed.scheme:
                continue
            else:
                path = urllib.parse.unquote(parsed.path)
                if not path:
                    continue
                target = path.lstrip("/") if path.startswith("/") else posixpath.join(page_dir, path)
            target = posixpath.normpath(target) if target else ""
            if target.startswith(".."):
                broken.append((rel, link))
                continue
            full = os.path.join(ROOT, target)
            if os.path.isfile(full) or os.path.isfile(os.path.join(full, "index.html")) or target in ("", "."):
                continue
            if any(target.startswith(prefix.rstrip("/")) for prefix in elsewhere):
                # Served by another repo under the same domain: check the live URL.
                external.setdefault(f"{base}/{urllib.parse.quote(target)}", set()).add(rel)
                continue
            broken.append((rel, link))
    return broken, external


def check_url(url: str, timeout: float = 20.0) -> tuple[str, str]:
    """Return ("ok" | "broken" | "unverified", reason)."""
    headers = {
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36 site-link-check",
        "Accept": "text/html,application/xhtml+xml,application/pdf,*/*;q=0.8",
    }
    last = "no response"
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(url, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                if r.status < 400:
                    return "ok", str(r.status)
                last = str(r.status)
        except urllib.error.HTTPError as e:
            last = f"HTTP {e.code}"
            if e.code in (404, 410) and method == "GET":
                return "broken", last
            # Many servers reject HEAD; try GET before deciding.
            continue
        except urllib.error.URLError as e:
            reason = str(e.reason)
            if "Name or service not known" in reason or "nodename nor servname" in reason \
                    or "No address associated" in reason:
                return "broken", "domain does not exist"
            last = reason
        except Exception as e:  # timeouts, TLS errors, resets
            last = type(e).__name__ + (f": {e}" if str(e) else "")
    return "unverified", last


def check_links(inv: dict, external: bool) -> LinkResults:
    res = LinkResults()
    broken, ext = collect_links(inv)
    res.broken_internal = broken
    if not external:
        return res
    skip = [d.lower() for d in inv.get("link_skip_domains", [])]
    todo = {}
    for url, pages in ext.items():
        netloc = urllib.parse.urlparse(url).netloc.lower()
        if any(netloc == d or netloc.endswith("." + d) for d in skip):
            res.external_skipped += 1
        else:
            todo[url] = sorted(pages)
    with cf.ThreadPoolExecutor(max_workers=12) as pool:
        futures = {pool.submit(check_url, u): u for u in todo}
        for fut in cf.as_completed(futures):
            url = futures[fut]
            status, reason = fut.result()
            res.external_checked += 1
            if status == "broken":
                res.broken_external[url] = (reason, todo[url])
            elif status == "unverified":
                res.unverified_external[url] = (reason, todo[url])
    # Retry the unverified ones once, slowly: most are temporary.
    for url in list(res.unverified_external):
        status, reason = check_url(url, timeout=30)
        if status == "ok":
            del res.unverified_external[url]
        elif status == "broken":
            res.broken_external[url] = (reason, res.unverified_external.pop(url)[1])
    return res


def links_markdown(res: LinkResults, external: bool) -> list[str]:
    out = ["## Links", ""]
    if res.broken_internal:
        out.append(f"**{n(len(res.broken_internal), 'broken link')} between pages on the site.** "
                   "The file they point to does not exist in this repo:")
        out.append("")
        for page, link in res.broken_internal:
            out.append(f"- `{page}` → `{link}`")
    else:
        out.append("All links between pages on the site work.")
    out.append("")
    if not external:
        return out
    out.append(f"Checked {res.external_checked} links to other sites "
               f"({res.external_skipped} skipped: sites that block automated checks).")
    out.append("")
    if res.broken_external:
        out.append(f"**{n(len(res.broken_external), 'link')} to other sites broken** (page gone or domain gone):")
        out.append("")
        for url, (reason, pages) in sorted(res.broken_external.items()):
            out.append(f"- {url} ({reason}), linked from {', '.join(f'`{p}`' for p in pages)}")
        out.append("")
    if res.unverified_external:
        out.append(f"<details><summary>{n(len(res.unverified_external), 'link')} could not be checked "
                   "(the site refused the request or timed out; often fine in a browser)</summary>")
        out.append("")
        for url, (reason, pages) in sorted(res.unverified_external.items()):
            out.append(f"- {url} ({reason}), linked from {', '.join(f'`{p}`' for p in pages)}")
        out.append("")
        out.append("</details>")
        out.append("")
    return out


def cmd_links(args) -> int:
    inv = load_inventory()
    res = check_links(inv, args.external)
    print("\n".join(links_markdown(res, args.external)))
    return 1 if res.broken_internal else 0


# --------------------------------------------------------------------------
# Inventory

@dataclass
class InventoryResults:
    missing_paths: list[tuple[str, str]] = field(default_factory=list)  # (id, path)
    overdue: list[tuple[dict, dt.date]] = field(default_factory=list)
    due_soon: list[tuple[dict, dt.date]] = field(default_factory=list)
    source_changed: list[tuple[dict, dt.date]] = field(default_factory=list)
    uncovered: list[str] = field(default_factory=list)
    problems: list[str] = field(default_factory=list)


def item_paths(item: dict) -> list[str]:
    p = item.get("path", [])
    return [p] if isinstance(p, str) else list(p)


def check_inventory(inv: dict) -> InventoryResults:
    res = InventoryResults()
    seen = set()
    covered: list[str] = []
    for item in inv.get("items", []):
        iid = item.get("id", "?")
        if iid in seen:
            res.problems.append(f"Duplicate id `{iid}`.")
        seen.add(iid)
        for p in item_paths(item):
            covered.append(p.rstrip("/"))
            if not os.path.exists(os.path.join(ROOT, p)):
                res.missing_paths.append((iid, p))
        if item.get("status") == "archived":
            continue
        last = item.get("last_reviewed")
        every = item.get("review_every")
        if not isinstance(last, dt.date) or not isinstance(every, int):
            res.problems.append(f"`{iid}` needs a last_reviewed date (YYYY-MM-DD) and review_every (months).")
            continue
        due = add_months(last, every)
        if due < TODAY:
            res.overdue.append((item, due))
        elif (due - TODAY).days <= DUE_SOON_DAYS:
            res.due_soon.append((item, due))
        src = item.get("source")
        if src:
            changed = git_last_changed(src)
            if changed and changed > last:
                res.source_changed.append((item, changed))

    def is_covered(rel: str) -> bool:
        return any(rel == c or rel.startswith(c + "/") for c in covered)

    for rel in html_files():
        if rel.startswith("maintenance/"):
            continue
        if not is_covered(rel):
            res.uncovered.append(rel)
    return res


def inventory_markdown(res: InventoryResults) -> list[str]:
    out = ["## Reviews", ""]
    if res.overdue:
        out.append(f"**{n(len(res.overdue), 'item')} overdue for review:**")
        out.append("")
        for item, due in sorted(res.overdue, key=lambda x: x[1]):
            out.append(f"- [ ] **{item['title']}** (`{item['id']}`, {', '.join(item_paths(item))}): "
                       f"due {due.isoformat()}, last reviewed {item['last_reviewed']}")
        out.append("")
    if res.due_soon:
        out.append(f"Due in the next {DUE_SOON_DAYS} days:")
        out.append("")
        for item, due in sorted(res.due_soon, key=lambda x: x[1]):
            out.append(f"- [ ] {item['title']} (`{item['id']}`): due {due.isoformat()}")
        out.append("")
    if res.source_changed:
        out.append("The source changed after the last review, so these may be out of date:")
        out.append("")
        for item, changed in res.source_changed:
            out.append(f"- [ ] {item['title']} (`{item['id']}`): `{item['source']}` changed {changed.isoformat()}, "
                       f"last reviewed {item['last_reviewed']}")
        out.append("")
    if not (res.overdue or res.due_soon or res.source_changed):
        out.append("Nothing is due for review.")
        out.append("")
    out.append("When you have reviewed an item, set its `last_reviewed` in "
               "`maintenance/inventory.yml` to today's date.")
    out.append("")
    if res.uncovered or res.missing_paths or res.problems:
        out.append("## Inventory")
        out.append("")
    if res.uncovered:
        out.append(f"**{n(len(res.uncovered), 'page')} not in the inventory.** Add an item for each "
                   "new project to `maintenance/inventory.yml` so it gets reviewed:")
        out.append("")
        for rel in res.uncovered:
            out.append(f"- `{rel}`")
        out.append("")
    if res.missing_paths:
        out.append("**Inventory items whose path no longer exists** (moved or deleted?):")
        out.append("")
        for iid, p in res.missing_paths:
            out.append(f"- `{iid}`: `{p}`")
        out.append("")
    for p in res.problems:
        out.append(f"- {p}")
    if res.problems:
        out.append("")
    return out


def cmd_inventory(_args) -> int:
    res = check_inventory(load_inventory())
    print("\n".join(inventory_markdown(res)))
    return 1 if (res.missing_paths or res.problems) else 0


# --------------------------------------------------------------------------
# Report

def cmd_report(args) -> int:
    inv = load_inventory()
    links = check_links(inv, args.external)
    invres = check_inventory(inv)
    sitemap_stale = False
    path = os.path.join(ROOT, "sitemap.xml")
    if os.path.exists(path):
        sitemap_stale = open(path, encoding="utf-8").read() != build_sitemap(inv)

    needs_action = bool(
        links.broken_internal or links.broken_external or invres.overdue or invres.due_soon
        or invres.source_changed or invres.uncovered or invres.missing_paths or invres.problems
        or sitemap_stale
    )
    lines = [f"# Site maintenance report, {TODAY.isoformat()}", ""]
    if not needs_action:
        lines += ["Everything checks out: no broken links, nothing due for review.", ""]
    lines += inventory_markdown(invres)
    lines += links_markdown(links, args.external)
    if sitemap_stale:
        lines += ["## Sitemap", "",
                  "`sitemap.xml` is out of date. Run `python3 maintenance/maintain.py sitemap` "
                  "or wait for the next push to main, which regenerates it.", ""]
    lines += ["---", "_Generated by `maintenance/maintain.py`. "
              "See `maintenance/README.md` for how this works._"]
    text = "\n".join(lines) + "\n"
    if len(text) > 60000:  # GitHub issue bodies are limited to 65,536 characters
        text = text[:60000] + "\n\n…report truncated. Run the script locally for the full list.\n"
    if args.out:
        with open(args.out, "w", encoding="utf-8") as f:
            f.write(text)
        # Tell the workflow whether to open or close the issue.
        gh_out = os.environ.get("GITHUB_OUTPUT")
        if gh_out:
            with open(gh_out, "a") as f:
                f.write(f"needs_action={'true' if needs_action else 'false'}\n")
    else:
        print(text)
    return 1 if (links.broken_internal or invres.missing_paths or invres.problems) else 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("sitemap").set_defaults(func=cmd_sitemap)
    p = sub.add_parser("links")
    p.add_argument("--external", action="store_true")
    p.set_defaults(func=cmd_links)
    sub.add_parser("inventory").set_defaults(func=cmd_inventory)
    p = sub.add_parser("report")
    p.add_argument("--external", action="store_true")
    p.add_argument("--out")
    p.set_defaults(func=cmd_report)
    args = ap.parse_args()
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
