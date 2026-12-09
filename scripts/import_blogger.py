#!/usr/bin/env python3
"""Import posts from the old Blogger site (smithsme.com) into Markdown.

Reads the public Blogger feed, cleans the HTML (removes the Microsoft Word
styling that came from copy-paste), downloads every image into
public/images/posts/<slug>/, writes src/content/posts/<slug>.md and
generates public/_redirects so old Blogger links keep working.

Usage:  python3 scripts/import_blogger.py [path/to/feed.json]
Without a path it downloads the feed from www.smithsme.com.
Existing Markdown files are NOT overwritten (so your edits are safe);
pass --force to re-import everything.
"""
import html
import json
import re
import sys
import urllib.request
from pathlib import Path

from bs4 import BeautifulSoup, Comment
from markdownify import MarkdownConverter

ROOT = Path(__file__).resolve().parent.parent
POSTS_DIR = ROOT / "src" / "content" / "posts"
IMG_DIR = ROOT / "public" / "images" / "posts"
FEED_URL = "https://www.smithsme.com/feeds/posts/default?alt=json&max-results=500"

# Old Blogger path -> new slug, section, type, topics, translation pair.
# section: strategy | marketing | execution ; type: essay | note | book
# These are a first pass: edit the front matter of each .md file to change them.
MAP = {
    "2020/08/lpmtedx.html": dict(slug="lets-plant-meat-start-with-why", section="strategy", topics=["Business"]),
    "2020/04/miserablejobs.html": dict(slug="miserable-job", section="execution", type="book", topics=["Books", "Business"],
                                        book="The Three Signs of a Miserable Job", bookAuthor="Patrick Lencioni"),
    "2019/07/passing-baton.html": dict(slug="passing-the-baton", section="execution", topics=["Business"], pair="passing-the-baton"),
    "2019/07/familybusiness.html": dict(slug="passing-the-baton-th", section="execution", topics=["Business"], pair="passing-the-baton"),
    "2019/07/sme-thailand-inno-awards-2019.html": dict(slug="sme-thailand-inno-awards-2019", section="execution", topics=["Business"]),
    "2019/07/intellectual-intensive-business.html": dict(slug="intellectual-intensive-business", section="strategy", topics=["Business", "Economy"]),
    "2019/05/exponential-thinking.html": dict(slug="exponential-thinking", section="strategy", topics=["FTI", "AI"]),
    "2019/01/northern-thailand-food-valley-2019.html": dict(slug="northern-thailand-food-valley-2019", section="execution", topics=["FTI", "Economy"]),
    "2018/09/snackseasoning.html": dict(slug="snack-seasoning-trends", section="marketing", topics=["Business"]),
    "2018/06/4_24.html": dict(slug="four-star-agriculture", section="strategy", topics=["Economy"]),
    "2017/12/5foodtrends.html": dict(slug="five-global-food-trends", section="marketing", topics=["Business"]),
    "2017/12/globalfoodtrend.html": dict(slug="global-trends-novel-food", section="marketing", topics=["Business"]),
    "2017/06/how-to-innovate-like-great-company.html": dict(slug="how-to-innovate-like-a-great-company", section="strategy", topics=["Business"]),
    "2017/06/amazon.html": dict(slug="amazon-supermarket", section="strategy", topics=["Business", "Economy"]),
    "2017/02/little-thai-kitchen.html": dict(slug="little-thai-kitchen", section="marketing", topics=["Business"]),
    "2016/12/elon-musk-spacex-nothing-is-impossible.html": dict(slug="elon-musk-spacex", section="strategy", topics=["Business"]),
    "2016/09/outside-looking-in-vs-inside-looking.html": dict(slug="outside-in-inside-out", section="marketing", topics=["Business"]),
    "2016/05/find-right-man-for-right-job-sme.html": dict(slug="right-person-right-job", section="execution", topics=["Business"]),
    "2016/04/job-interview-execution.html": dict(slug="job-interview-new-graduates", section="execution", topics=["Business"]),
    "2016/04/strategy.html": dict(slug="kaset-pordee-standard", section="strategy", topics=["Economy"]),
    "2016/03/normal-0-false-false-false.html": dict(slug="knowledge-keep-or-share", section="execution", topics=["Business"]),
    "2015/04/marketing.html": dict(slug="brand-presenter", section="marketing", topics=["Business"]),
    "2014/08/360-marketing.html": dict(slug="360-branding", section="marketing", topics=["Business"]),
    "2014/04/strategy.html": dict(slug="market-gap-lessons", section="strategy", topics=["Business"]),
    "2014/03/strategy_9.html": dict(slug="lonely-blue-ocean", section="strategy", topics=["Business"]),
    "2014/03/strategy.html": dict(slug="new-waters-existing-business", section="strategy", topics=["Business"]),
    "2014/02/6-execution.html": dict(slug="six-tips-new-graduates", section="execution", topics=["Business"]),
    "2014/02/smith-sme-blog-sme.html": dict(slug="welcome", section="strategy", topics=["Business"]),
}

SUFFIX = re.compile(r"\s*-\s*(Strategy|Marketing|Execution)\s*$", re.I)


def fetch(url, binary=False):
    req = urllib.request.Request(url, headers={"User-Agent": "smithsme-import/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    return data if binary else data.decode("utf-8")


def optimize(path, max_w=1400):
    """Shrink big photos: max 1400px wide, JPEG quality 82. Returns final path."""
    from PIL import Image
    im = Image.open(path)
    has_alpha = im.mode in ("RGBA", "LA", "P") and "transparency" in im.info or im.mode in ("RGBA", "LA")
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    if path.suffix.lower() == ".png" and not has_alpha and path.stat().st_size > 150_000:
        out = path.with_suffix(".jpg")
        im.convert("RGB").save(out, "JPEG", quality=82, optimize=True, progressive=True)
        path.unlink()
        return out
    if path.suffix.lower() in (".jpg", ".jpeg"):
        im.convert("RGB").save(path, "JPEG", quality=82, optimize=True, progressive=True)
    elif im.size != Image.open(path).size:
        im.save(path, optimize=True)
    return path


def detect_lang(text):
    th = len(re.findall("[฀-๿]", text))
    en = len(re.findall("[A-Za-z]", text))
    ratio = th / (th + en + 1)
    if ratio > 0.75:
        return "th"
    if ratio < 0.1:
        return "en"
    return "both"


def clean_html(raw):
    # Word "conditional comments" and XML islands
    raw = re.sub(r"(?is)<!--\[if.*?<!\[endif\]-->", "", raw)
    raw = re.sub(r"(?is)<xml>.*?</xml>", "", raw)
    soup = BeautifulSoup(raw, "html.parser")
    for c in soup.find_all(string=lambda s: isinstance(s, Comment)):
        c.extract()
    for t in soup.find_all(["style", "script", "meta", "link", "xml"]):
        t.decompose()
    for t in soup.find_all(re.compile(r"^[a-z]+:")):  # o:p, v:shape, w:...
        t.unwrap()
    # Unwrap links that only point to the full-size copy of the image they contain
    for a in soup.find_all("a"):
        img = a.find("img")
        href = a.get("href", "")
        if img and ("googleusercontent" in href or "bp.blogspot" in href):
            a.replace_with(img)
    # Source line-wraps are just spaces; real breaks come from <br>, <p> and <div>
    for node in soup.find_all(string=True):
        if node.parent and node.parent.name not in ("pre", "code"):
            node.replace_with(re.sub(r"\s+", " ", str(node)))
    for d in soup.find_all("div"):
        d.name = "p"
    for img in soup.find_all("img"):  # images on their own line
        img.insert_before(soup.new_tag("br"))
        img.insert_after(soup.new_tag("br"))
    for t in soup.find_all(True):
        for attr in ("style", "class", "lang", "align", "face", "size", "color", "border", "width", "height",
                     "data-original-width", "data-original-height", "imageanchor"):
            t.attrs.pop(attr, None)
    return soup


class Converter(MarkdownConverter):
    def convert_iframe(self, el, text, *args, **kwargs):
        src = el.get("src", "")
        m = re.search(r"youtube\.com/embed/([\w-]+)", src)
        if m:
            vid = m.group(1)
            return (f'\n\n<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/{vid}" '
                    f'title="YouTube video" loading="lazy" allowfullscreen></iframe></div>\n\n')
        return ""


def to_markdown(soup):
    md = Converter(heading_style="ATX", bullets="-", strip=["span", "font", "div"]).convert_soup(soup)
    md = md.replace(" ", " ")
    md = re.sub(r"[ \t]+\n", "\n", md)
    md = re.sub(r"\n{3,}", "\n\n", md)
    md = re.sub(r"(?m)^\*\*\s*\*\*$", "", md)
    return md.strip() + "\n"


def yaml_str(s):
    return json.dumps(s, ensure_ascii=False)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv
    feed = json.loads(Path(args[0]).read_text("utf-8") if args else fetch(FEED_URL))
    entries = feed["feed"]["entry"]
    POSTS_DIR.mkdir(parents=True, exist_ok=True)
    redirects = []
    for e in entries:
        url = next(l["href"] for l in e["link"] if l["rel"] == "alternate")
        old_path = url.split(".com/", 1)[1]
        meta = MAP.get(old_path)
        if not meta:
            print("!! no mapping for", old_path)
            continue
        slug = meta["slug"]
        redirects.append((f"/{old_path}", f"/posts/{slug}/"))
        out = POSTS_DIR / f"{slug}.md"
        if out.exists() and not force:
            print("skip (exists)", slug)
            continue

        soup = clean_html(e["content"]["$t"])
        # Download images
        img_dir = IMG_DIR / slug
        n = 0
        cover = None
        for img in soup.find_all("img"):
            src = img.get("src", "")
            if src.startswith("//"):
                src = "https:" + src
            if "googleusercontent.com" not in src and "bp.blogspot.com" not in src:
                if "ytimg.com" in src or "blogblog.com" in src:
                    img.decompose()
                continue
            n += 1
            big = re.sub(r"/s\d+(-[a-z0-9-]+)?/", "/w1400/", src)
            ext = (re.search(r"\.(jpe?g|png|gif|webp)", src.lower()) or [None, "jpg"])[1].replace("jpeg", "jpg")
            fname = f"{n:02d}.{ext}"
            img_dir.mkdir(parents=True, exist_ok=True)
            dest = img_dir / fname
            if not dest.exists():
                try:
                    dest.write_bytes(fetch(big, binary=True))
                except Exception as ex:  # fall back to original size
                    print("   retry original", ex)
                    dest.write_bytes(fetch(src, binary=True))
            dest = optimize(dest)
            fname = dest.name
            local = f"/images/posts/{slug}/{fname}"
            img["src"] = local
            img["alt"] = img.get("alt") or ""
            cover = cover or local

        body = to_markdown(soup)
        title = SUFFIX.sub("", html.unescape(e["title"]["$t"]).strip())
        plain = re.sub(r"<[^>]+>|!\[[^\]]*\]\([^)]*\)|https?://\S+", "", body)
        desc = re.sub(r"\s+", " ", re.sub(r"[#*_>\[\]()]", "", plain)).strip()[:180]
        tags = [html.unescape(c["term"]) for c in e.get("category", [])]
        fm = [
            "---",
            f"title: {yaml_str(title)}",
            f"date: {e['published']['$t'][:10]}",
            f"type: {meta.get('type', 'essay')}",
            f"section: {meta['section']}",
            f"lang: {detect_lang(plain)}",
            f"topics: {yaml_str(meta['topics'])}",
            f"tags: {yaml_str(tags)}",
            f"description: {yaml_str(desc)}",
        ]
        if cover:
            fm.append(f"cover: {cover}")
        if meta.get("pair"):
            fm.append(f"translationKey: {meta['pair']}")
        if meta.get("book"):
            fm.append(f"book: {yaml_str(meta['book'])}")
            fm.append(f"bookAuthor: {yaml_str(meta['bookAuthor'])}")
        fm.append(f"legacyUrl: {yaml_str(url)}")
        fm.append("---\n")
        out.write_text("\n".join(fm) + "\n" + body, "utf-8")
        print(f"ok  {slug}  ({n} images)")

    # Old Blogger URLs -> new URLs (301), plus Blogger's label/search pages
    lines = ["# Generated by scripts/import_blogger.py: old Blogger links -> new pages"]
    for old, new in redirects:
        lines.append(f"{old}  {new}  301!")
    lines += [
        "/search/label/*  /tags/  301",
        "/search  /archive/  301",
        "/feeds/posts/default  /rss.xml  301",
        "/feeds/*  /rss.xml  301",
    ]
    (ROOT / "public").mkdir(exist_ok=True)
    (ROOT / "public" / "_redirects").write_text("\n".join(lines) + "\n", "utf-8")
    print("wrote public/_redirects with", len(redirects), "post redirects")


if __name__ == "__main__":
    main()
