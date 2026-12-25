# Site maintenance

This folder keeps track of everything on claesbackman.com and checks it automatically, so problems come to you instead of you having to look for them.

## What happens automatically

**On every push to `main`** (`.github/workflows/maintenance.yml`):

- `sitemap.xml` is regenerated from the pages in the repo and committed by a bot. Redirects, `noindex` pages and HTML fragments are left out. Do not edit `sitemap.xml` by hand.
- Every page in the sitemap gets a `<link rel="canonical">` tag pointing to its sitemap URL, if it does not have one, and the bot commits that too. This tells Google that `/dir/`, `/dir/index.html` and `/dir/index.html?ref=...` are one page. Pull after pushing a rebuilt paper site or deck, since the rebuild drops the tag and the bot puts it back.
- Every link between pages on the site is checked. If one is broken, the run fails and GitHub emails you.

**Every Monday morning**, a full check runs and its result appears as one GitHub issue labelled `maintenance`:

- Items whose review is overdue, or due within 30 days.
- Paper websites whose paper PDF changed after the site was last reviewed.
- Pages that are not in the inventory, usually a new project you have not registered yet.
- Broken links to other sites. Sites that refuse automated checks are listed separately, folded away, because those links usually work in a browser.

The issue is updated each week and closed automatically once nothing is left to do. To run the check now, open the **Actions** tab, choose **Site maintenance**, and click **Run workflow**.

## What you do

**When you review something**, open `inventory.yml`, set that item's `last_reviewed` to today's date, and commit. A review means you read the item through, click around to see that it works, and fix anything that is no longer true.

**When you add a new project** (a paper website, explorable, guide or workshop), add an item for it to `inventory.yml`. If you forget, the weekly issue lists the pages that are missing.

**When a course or talk is finished**, set `status: archived`. Its links are still checked, but it never comes up for review.

## Running the checks yourself

From the repository root (needs Python 3 and `pip install pyyaml`):

```bash
python3 maintenance/maintain.py report              # everything except links to other sites
python3 maintenance/maintain.py report --external   # everything, takes a few minutes
python3 maintenance/maintain.py sitemap             # regenerate sitemap.xml
```

## Files

- `inventory.yml`: every item on the site, how often it needs a review, and when it was last reviewed. Also holds the settings: other addresses of the site, paths served by other repos (none at the moment), pages left out of the sitemap, and sites the link check skips.
- `maintain.py`: the checks.
