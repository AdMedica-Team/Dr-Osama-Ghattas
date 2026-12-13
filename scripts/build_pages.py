#!/usr/bin/env python3
"""Build the multi-page site from the one-page templates.

Sources (edit these, then run `python3 scripts/build_pages.py`):
  site-src/template-en.html, site-src/template-ar.html  - shared parts and the original sections
  site-src/partials/<page>.<lang>.html                  - content written only for the inner pages

Output: client/<page>.html (English) and client/<page>-ar.html (Arabic).
Do not edit the generated pages by hand: the next build overwrites them.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "site-src"
OUT = ROOT / "client"
BASE = "https://admedica-team.github.io/Dr-Osama-Ghattas/"

# slug, nav label, page-hero lead, page sections (template section ids or "partial")
PAGES = [
    ("index", {"en": "Home", "ar": "الرئيسية"}, None,
     ["about", "achievements", "intl-videos", "videos", "testimonials"]),
    ("ecosystem", {"en": "Ecosystem", "ar": "المنظومة"},
     {"en": "The brands and services Dr. Osama Ghattas is building around men's health.",
      "ar": "العلامات والخدمات التي يبنيها د. أسامة غطاس حول صحة الرجل."},
     ["ecosystem", "ghattas-mens-health", "services", "insights"]),
    ("services", {"en": "Services", "ar": "الخدمات"},
     {"en": "Specialist care in andrology and male reproductive surgery with Dr. Osama Ghattas.",
      "ar": "رعاية متخصصة في طب وجراحات الذكورة مع د. أسامة غطاس."},
     ["partial"]),
    ("doctors", {"en": "Doctors", "ar": "الأطباء"},
     {"en": "The international experts who work with Dr. Osama Ghattas and Dar El Zokora.",
      "ar": "الخبراء الدوليون الذين يعملون مع د. أسامة غطاس ودار الذكورة."},
     ["partial", "videos"]),
    ("consultation", {"en": "Online Consultation", "ar": "استشارة أونلاين"},
     {"en": "Start your consultation from wherever you are, in Egypt or abroad. Send your request and the booking team will contact you to arrange the appointment.",
      "ar": "ابدأ استشارتك من مكانك، سواء كنت داخل مصر أو خارجها. أرسل طلبك وسيتواصل معك فريق الحجز لترتيب الموعد."},
     ["partial"]),
    ("dzac", {"en": "DZAC Conference", "ar": "مؤتمر DZAC"},
     {"en": "The annual scientific conference in andrology and men's health founded by Dr. Osama Ghattas.",
      "ar": "المؤتمر العلمي السنوي لطب الذكورة وصحة الرجل الذي أسسه د. أسامة غطاس."},
     ["partial"]),
]
DOCTOR = {"en": "Dr. Osama Ghattas", "ar": "د. أسامة غطاس"}

# Mobile bottom bar: slug (or "#book"), label, icon
ICONS = {
    "home": '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
    "grid": '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    "person": '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    "chat": '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    "book": '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><path d="m9 15 2 2 4-4"/>',
}
BOTTOM = [
    ("index", {"en": "Home", "ar": "الرئيسية"}, "home"),
    ("services", {"en": "Services", "ar": "الخدمات"}, "grid"),
    ("doctors", {"en": "Doctors", "ar": "الأطباء"}, "person"),
    ("consultation", {"en": "Consult", "ar": "استشارة"}, "chat"),
    ("#book", {"en": "Book", "ar": "احجز"}, "book"),
]
BOTTOM_SCRIPT = """  <script>
    (function () {
      var nav = document.querySelector('.bottom-nav');
      if (!nav) return;
      var links = [].slice.call(nav.querySelectorAll('a'));
      var current = nav.querySelector('[aria-current="page"]');
      var book = document.getElementById('book');
      function update() {
        var mid = window.innerHeight * 0.45, r = book && book.getBoundingClientRect();
        var onBook = r && r.top <= mid && r.bottom > mid;
        links.forEach(function (a) { a.classList.toggle('is-active', onBook ? a.dataset.target === 'book' : a === current); });
      }
      window.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
      update();
    })();
  </script>"""


def fname(slug, lang):
    return f"{slug}.html" if lang == "en" else f"{slug}-ar.html"


def url(slug, lang):
    return BASE if (slug, lang) == ("index", "en") else BASE + fname(slug, lang)


def section_span(html, sec_id):
    """Start/end of <section ... id="sec_id"> up to its matching </section>."""
    m = re.search(r'<section\b[^>]*\bid="%s"' % re.escape(sec_id), html)
    if not m:
        raise SystemExit(f"section #{sec_id} not found")
    depth, pos = 0, m.start()
    for t in re.finditer(r"<section\b|</section>", html[m.start():]):
        depth += 1 if t.group(0) != "</section>" else -1
        if depth == 0:
            return m.start(), m.start() + t.end()
    raise SystemExit(f"section #{sec_id} not closed")


def one(pattern, html, what, flags=re.S):
    m = re.search(pattern, html, flags)
    if not m:
        raise SystemExit(f"{what} not found")
    return m


def parse(lang):
    t = (SRC / f"template-{lang}.html").read_text(encoding="utf-8")
    hero_s = t.index("<!-- Hero Section -->")
    hero_e = t.index("</section>", hero_s) + len("</section>")
    about_s = t.index("<!-- About Section -->")
    junk_s = t.index("<!-- SERVICES SECTION -->")
    eco_s, _ = section_span(t, "ecosystem")
    _, book_e = section_span(t, "book")
    sections = {}
    for sid in ["ecosystem", "ghattas-mens-health", "achievements", "services", "videos", "intl-videos",
                "testimonials", "insights", "book"]:
        s, e = section_span(t, sid)
        sections[sid] = t[s:e]
    sections["about"] = t[about_s:junk_s].rstrip()
    return {
        "head": t[:hero_s], "hero": t[hero_s:hero_e], "mid": t[hero_e:about_s],
        "junk": t[junk_s:eco_s].rstrip(), "tail": t[book_e:], "sections": sections,
    }


def nav_items(lang, slug, indent):
    out = []
    for s, label, _, _ in PAGES:
        cur = ' class="is-current" aria-current="page"' if s == slug else ""
        out.append(f'{indent}<li><a href="{fname(s, lang)}"{cur}>{label[lang]}</a></li>')
    return "\n".join(out)


def build_page(lang, parts, slug, label, lead, plan, idmap):
    other = "ar" if lang == "en" else "en"
    name = label[lang]
    head = parts["head"]

    # SEO: per-page title, description, canonical, hreflang and social tags
    if slug != "index":
        title = f"{name} | {DOCTOR[lang]}"
        head = re.sub(r"<title>.*?</title>", f"<title>{title}</title>", head, count=1)
        head = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + lead[lang], head, count=1)
        head = re.sub(r'(<meta (?:property|name)="(?:og|twitter):title" content=")[^"]*', lambda m: m.group(1) + title, head)
        head = re.sub(r'(<meta (?:property|name)="(?:og|twitter):description" content=")[^"]*', lambda m: m.group(1) + lead[lang], head)
    head = re.sub(r'(<link rel="canonical" href=")[^"]*', lambda m: m.group(1) + url(slug, lang), head, count=1)
    head = re.sub(r'(<meta property="og:url" content=")[^"]*', lambda m: m.group(1) + url(slug, lang), head, count=1)
    head = re.sub(r'(hreflang="en" href=")[^"]*', lambda m: m.group(1) + url(slug, "en"), head)
    head = re.sub(r'(hreflang="ar" href=")[^"]*', lambda m: m.group(1) + url(slug, "ar"), head)
    head = re.sub(r'(hreflang="x-default" href=")[^"]*', lambda m: m.group(1) + url(slug, "en"), head)

    # Navigation: one link per page, language switch to the same page
    head = re.sub(r'<ul class="nav-links">.*?</ul>',
                  lambda m: '<ul class="nav-links">\n' + nav_items(lang, slug, "          ") + "\n        </ul>",
                  head, count=1, flags=re.S)
    lang_li = one(r'<li><a href="[^"]*" class="mobile-lang-btn">.*?</li>', head, "mobile language link").group(0)
    lang_li = re.sub(r'href="[^"]*"', f'href="{fname(slug, other)}"', lang_li, count=1)
    head = re.sub(r'<ul class="mobile-nav-links">.*?</ul>',
                  lambda m: '<ul class="mobile-nav-links">\n' + nav_items(lang, slug, "        ")
                  + "\n        " + lang_li + "\n      </ul>", head, count=1, flags=re.S)
    head = re.sub(r'<a href="[^"]*" class="btn-lang">', f'<a href="{fname(slug, other)}" class="btn-lang">', head, count=1)

    # Body
    if slug == "index":
        top = parts["hero"]
    else:
        home = PAGES[0][1][lang]
        top = (f'<section class="page-hero" aria-labelledby="pageTitle">\n'
               f'    <div class="page-hero-inner">\n'
               f'      <nav class="crumbs" aria-label="Breadcrumb"><a href="{fname("index", lang)}">{home}</a><span aria-hidden="true">/</span><span aria-current="page">{name}</span></nav>\n'
               f'      <h1 id="pageTitle">{name}</h1>\n'
               f'      <p>{lead[lang]}</p>\n'
               f'    </div>\n'
               f'  </section>')
    dzac5 = one(r'\s*<article class="dzac5-card".*?</article>', parts["sections"]["ecosystem"], "DZAC5 card").group(0)
    blocks = []
    for sid in plan:
        if sid == "partial":
            p = (SRC / "partials" / f"{slug}.{lang}.html").read_text(encoding="utf-8")
            blocks.append(p.replace("{DZAC5_CARD}", dzac5.strip("\n")).rstrip())
        elif sid == "ecosystem":
            link = {"en": "Discover the DZAC conference <span>→</span>", "ar": "اكتشف مؤتمر DZAC <span>←</span>"}[lang]
            strip = (re.search(r'<div class="dzac-strip">.*?</div>', dzac5, re.S).group(0))
            strip = re.sub(r'<a href="[^"]*"[^>]*>.*?</a>', f'<a href="{fname("dzac", lang)}">{link}</a>', strip, flags=re.S)
            blocks.append(parts["sections"]["ecosystem"].replace(dzac5, "\n      " + strip))
        else:
            blocks.append(parts["sections"][sid])
    blocks.append(parts["sections"]["book"])
    body = top + "\n" + parts["mid"] + parts["junk"] + "\n\n  " + "\n\n  ".join(b.strip() for b in blocks)

    # The About card points to the DZAC page now that it exists
    body = re.sub(r'class="about-dzac" href="[^"]*"( target="_blank" rel="noopener")?',
                  f'class="about-dzac" href="{fname("dzac", lang)}"', body)

    # Mobile bottom bar for the pages
    tail = parts["tail"]
    items = []
    for target, blabel, icon in BOTTOM:
        svg = f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[icon]}</svg>'
        if target == "#book":
            items.append(f'    <a href="#book" data-target="book" class="bn-book">{svg}<span>{blabel[lang]}</span></a>')
        else:
            cur = ' aria-current="page"' if target == slug else ""
            items.append(f'    <a href="{fname(target, lang)}" data-target="{target}"{cur}>{svg}<span>{blabel[lang]}</span></a>')
    navm = one(r'<nav class="bottom-nav"[^>]*>', tail, "bottom nav").group(0)
    tail = re.sub(r'<nav class="bottom-nav".*?</nav>\s*<script>.*?</script>',
                  lambda m: navm + "\n" + "\n".join(items) + "\n  </nav>\n" + BOTTOM_SCRIPT,
                  tail, count=1, flags=re.S)

    html = head + body + tail

    # In-page links to sections that now live on another page
    present = set(re.findall(r'\bid="([^"]+)"', html))

    def fix(m):
        target = m.group(1)
        if target in present or target not in idmap:
            return m.group(0)
        return f'href="{fname(idmap[target], lang)}#{target}"'
    html = re.sub(r'href="#([A-Za-z][\w-]*)"', fix, html)
    return html


def main():
    for lang in ("en", "ar"):
        parts = parse(lang)
        idmap = {}
        for slug, _, _, plan in PAGES:
            for sid in plan:
                if sid != "partial":
                    idmap.setdefault(sid, slug)
        idmap.update({"launch-interest": "ecosystem", "dzac5": "dzac"})
        for slug, label, lead, plan in PAGES:
            out = OUT / fname(slug, lang)
            out.write_text(build_page(lang, parts, slug, label, lead, plan, idmap), encoding="utf-8")
            print("wrote", out.relative_to(ROOT))


if __name__ == "__main__":
    main()
