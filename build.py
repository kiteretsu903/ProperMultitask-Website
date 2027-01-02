"""Build the static site into dist/. Run from the website repository root."""

import base64
from datetime import date
from html import escape
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

SRC = Path("src")
ASSETS = Path("assets")
MEDIA = ASSETS / "media"
NIGHT = ASSETS / "night"
MOTION = ASSETS / "motion"
OUT = Path("dist")
APP = "kiteretsu903/ProperMultitask-for-Mac"
INSTALLER = "ProperMultitask.dmg"
SITE = "https://proper-multitask.com"
SHARE_ORIGIN = escape(os.environ.get("SHARE_ORIGIN", SITE).rstrip("/"))


LANGUAGES = {
    "en": "English", "zh-Hans": "简体中文", "zh-Hant": "繁體中文", "ja": "日本語",
    "ko": "한국어", "es": "Español", "fr": "Français", "de": "Deutsch",
    "pt-BR": "Português (Brasil)", "ru": "Русский", "ar": "العربية", "hi": "हिन्दी",
}


RELEASES = {
    "1.0.3": date(2027, 1, 1),
    "1.0.2": date(2026, 12, 31),
    "1.0.1": date(2026, 12, 31),
}


def route(language, page):
    return page if language == "en" else f"/{language}{page}"


FAVICON_LINKS = """<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="/favicon.png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">"""

WEBSITE_SCHEMA = (
    '<script type="application/ld+json">'
    + json.dumps({
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": "ProperMultitask",
        "url": f"{SITE}/",
    }, separators=(",", ":"))
    + "</script>"
)


def metadata(language, page, title, description, translate):
    path = route(language, page)
    alternates = "\n".join([
        *(f'<link rel="alternate" hreflang="{lang}" href="{SITE}{route(lang, page)}">' for lang in LANGUAGES),
        f'<link rel="alternate" hreflang="x-default" href="{SITE}{route("en", page)}">',
    ])
    detect = ""
    if language == "en":
        script = (SRC / "detect.js").read_text().replace("LANGUAGES", json.dumps(list(LANGUAGES)))
        script = script.replace("PAGE_PATH", json.dumps(page))
        detect = f"<script>{script}</script>"
    schema = f"\n{WEBSITE_SCHEMA}" if language == "en" and page == "/" else ""
    share = route(language, "/share.jpg")
    image_alt = escape(translate("ProperMultitask showing three window previews above the Mac taskbar."))
    title = escape(title)
    description = escape(description)
    return f"""{FAVICON_LINKS}
{detect}
{alternates}
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{SITE}{path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ProperMultitask">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{SHARE_ORIGIN}{path}">
<meta property="og:image" content="{SHARE_ORIGIN}/images{share}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{image_alt}">
<meta name="twitter:card" content="summary_large_image">{schema}"""


def inline(path):
    data = base64.b64encode(path.read_bytes()).decode()
    return f"data:image/{path.suffix[1:]};base64,{data}"


def external(path):
    dest = Path("images") / path.name
    if path.parent.parent == ASSETS / "localized":
        dest = Path("images") / path.parent.name / path.name
    if path.is_relative_to(NIGHT):
        dest = Path("images/night") / path.relative_to(NIGHT)
        (OUT / dest.parent).mkdir(parents=True, exist_ok=True)
    shutil.copyfile(path, OUT / dest)
    return "/" + dest.as_posix()


def motion(name):
    return json.loads((MOTION / f"{name}.json").read_text())


def demo_assets():
    # Inline the first paint. The page loads larger images as sections approach.
    data = {"full": {}, "walls": {}}
    for name in ("blue", "paper", "teal", "sunset", "dusk", "earth"):
        data[name] = inline(MEDIA / f"{name}-960.avif")
        data["walls"][name] = {
            width: external(MEDIA / f"{name}-{width}.avif")
            for width in (1440, 2880, 4608) if width != 4608 or name != "dusk"
        }
    for image in sorted([*MEDIA.glob("*.webp"), *MEDIA.glob("artwork?.avif")]):
        if image.stem.endswith("-preview") or image.stem == "logo":
            continue
        preview = image.with_stem(image.stem + "-preview")
        if preview.exists():
            data[image.stem] = inline(preview)
            data["full"][image.stem] = external(image)
        else:
            data[image.stem] = inline(image)

    for name in ("open", "close", "regions", "native", "curves"):
        data[name] = motion(name)
    data["names"] = json.loads((ASSETS / "names.json").read_text())
    data["icons"] = {p.stem: inline(p) for p in sorted((ASSETS / "icons").glob("*.webp"))}
    data["art"] = {
        p.stem: external(p) if p.stem in ("second", "catalog") else inline(p)
        for p in sorted((ASSETS / "panel").glob("*.webp"))
    }
    data["metrics"] = [motion(f"ink0{i}") for i in range(3)]
    data["skinMetrics"] = data["metrics"]
    data["finder"] = "Finder"
    data["titles"] = ["Porcelain", "Apricot", "Lagoon"]
    return data


def localized_demo(language, base):
    # Native captures and their layout come from the same AppKit run.
    source = ASSETS / "localized" / language
    (OUT / "images" / language).mkdir(exist_ok=True)
    external(source / "share.jpg")
    demo = json.loads((source / "demo.json").read_text())
    data = dict(base, full=base["full"].copy(), art=base["art"].copy())
    for key in ("titles", "finder", "names", "metrics"):
        data[key] = demo[key]
    native = base["native"]
    data["native"] = dict(native, list=demo["list"], height=demo["height"], folders=[
        dict(folder, name=demo["folders"][folder["name"]]) for folder in native["folders"]
    ])
    for key in ("closed", "panelBar", "heroPreview", "toolbar", "notes", "floating",
                "ink00", "ink01", "ink02", "ink10", "ink11", "ink12"):
        data[key] = inline(source / f"{key}.webp")
    for key in ("opened", "photos", "clipboard", "run9", "selection0", "selection1", "selection2"):
        data[key] = inline(source / f"{key}-preview.webp")
        data["full"][key] = external(source / f"{key}.webp")
    data["art"]["second"] = external(source / "second.webp")
    return data


def appearance_assets(lang, data):
    # Only the active appearance travels with the page. Keep previews together for fast scrolling.
    source = NIGHT / lang
    keys = ("opened", "photos", "clipboard", "selection0", "selection1", "selection2")
    plates = ("plate", "plateShadow", "categoryPlate", "categoryPlateShadow", "tools")
    dark = {
        "blue": inline(MEDIA / "night-960.avif"),
        "material": inline(NIGHT / "material.webp"),
        "walls": {"blue": {width: external(MEDIA / f"night-{width}.avif") for width in (1440, 2880, 4608)}},
        "art": {key: inline(NIGHT / f"{key}.webp") for key in plates},
        "full": {key: external(source / f"{key}.webp") for key in keys},
    }
    dark["art"]["second"] = external(source / "second.webp")
    for key in ("closed", "panelBar", "heroPreview", "toolbar", "notes", "floating"):
        dark[key] = inline(source / f"{key}.webp")
    for key in keys:
        dark[key] = inline(source / f"{key}-preview.webp")
    common = data.copy()
    light = {}
    for key, value in dark.items():
        if isinstance(value, dict):
            common[key] = data[key].copy()
            light[key] = {item: common[key].pop(item) for item in value}
        else:
            light[key] = common.pop(key)
    dest = OUT / "images" / lang
    dest.mkdir(exist_ok=True)
    for name, pack in (("dark", dark), ("light", light)):
        (dest / f"{name}.js").write_text("export default " + json.dumps(pack, separators=(",", ":")))
    return common


def thumbnail(match):
    key = match[1]
    return f'src="{inline(ASSETS / "thumbnails" / (key + ".webp"))}"'


def homepage(repo, release):
    html = (SRC / "page.html").read_text()
    for ext in ("css", "html", "js"):
        html = html.replace("FEATURES_" + ext.upper(), (SRC / f"features.{ext}").read_text())
        html = html.replace("BROWSE_" + ext, (SRC / "panel" / f"panel.{ext}").read_text())
    stars = f"{repo['stargazers_count']:,}" if repo else ""
    html = html.replace("APP_REPO", APP).replace("STAR_COUNT", stars)
    source = installer = "#"
    if release is not None:
        source = f"https://github.com/{APP}"
        tag = release["tag_name"]
        if tag != f"v{next(iter(RELEASES))}":
            raise ValueError(f"Website changelog must start with the latest release: {tag}")
        if not any(asset["name"] == INSTALLER and asset["state"] == "uploaded" for asset in release["assets"]):
            raise ValueError(f"Missing installer in {tag}: {INSTALLER}")
        installer = "/download"
    html = html.replace("REPO_URL", source).replace("INSTALLER_URL", escape(installer))
    html = html.replace("PUBLIC_REPO", json.dumps(release is not None))
    html = re.sub(r'data-art="(\w+)"', thumbnail, html)
    return html


def all_features(data, lang):
    html = (SRC / "all-features.html").read_text()
    # Clip the native taskbar capture to the same buttons as the homepage.
    row = data["metrics"][0]
    left = int(row[0][0]) - 1
    width = 1440 - 2 * left
    finder_end = round(row[4][0] + row[4][1] + 1 - left)
    html = html.replace("BAR_LEFT", str(left)).replace("BAR_WIDTH", str(width)).replace("FINDER_END", str(finder_end))
    # Same cubic segments and normal offsets as the homepage's concentric().
    unit, offset = data["curves"][2:]
    def contour(x, y, w, h, side, pad):
        profile = [side * v + pad * (u - v) for v, u in zip(unit, offset)]
        points = list(zip(profile[::2], profile[1::2]))
        path = ""
        for k in range(4):
            for j, (dx, dy) in enumerate(reversed(points) if k % 2 else points):
                px = x + (w - dx if k < 2 else dx)
                py = y + (h - dy if k in (1, 2) else dy)
                command = ("L" if k else "M") if j == 0 else ("C" if j == 1 else " ")
                path += f"{command}{px:.3f} {py:.3f}"
        return path + "Z"

    buttons = []
    for i, (x, w, h, _, icon, *_) in enumerate(row):
        side = h * .65 if i < 4 else icon
        # Exclude the outer half-pixel blended with the captured wallpaper.
        inset = .5
        buttons.append(contour(x+inset, 27-h+inset, w-2*inset, h-2*inset, side, (h-side)/2-inset))
    html = html.replace("BAR_BUTTONS", "".join(buttons)).replace("PANEL_BAR", data["panelBar"])

    # ShelfTileGeometry.folderContour for the captured nine-icon folder.
    length = data["native"]["folders"][0]["anchor"][2]
    pad = data["regions"]["boxes"][0][2] * .18 * 104 / length
    gap = 104 * .055
    side = (104 - 2 * (pad + gap)) / 3
    html = html.replace("FOLDER_PATH", contour(0, 0, 104, 104, side, pad))
    html = html.replace("FOLDER_PAD", f"{pad:.3f}px").replace("FOLDER_GAP", f"{gap:.3f}px")
    html = html.replace("NIGHT_BAR", external(NIGHT / lang / "panelBar.webp"))
    html = html.replace("CREATIVE", inline(ASSETS / "panel" / "creative.webp"))
    return html


def app_source(app_dir, filename):
    if app_dir:
        return (app_dir / filename).read_text()
    return subprocess.check_output([
        "gh", "api", f"repos/{APP}/contents/{filename}?ref=main",
        "-H", "Accept: application/vnd.github.raw+json",
    ], text=True)


def localized_markdown(markdown, translate):
    # The app owns the sections, copy and link targets. A changed paragraph
    # needs a matching translation before the website can be built.
    lines = []
    for line in markdown.splitlines():
        prefix, text = re.fullmatch(r"(#{1,6} |- )?(.*)", line).groups()
        if text:
            links = re.findall(r"\]\(([^)]+)\)", text)
            text = translate(re.sub(r"\]\([^)]+\)", "]({link})", text))
            for link in links:
                text = text.replace("{link}", link, 1)
        lines.append((prefix or "") + text)
    body = subprocess.check_output([
        "pandoc", "-f", "gfm-raw_html", "-t", "html5", "--wrap=none", "--email-obfuscation=none",
    ], input="\n".join(lines), text=True)
    if "**" in body:
        raise ValueError(f"Unrendered emphasis in {body}")
    return body, lines[0].removeprefix("# ")


def policy(name, markdown, translate):
    body, heading = localized_markdown(markdown, translate)
    body = body.replace('href="PRIVACY.md"', 'href="../privacy/"')
    html = (SRC / "policy.html").read_text().replace("CURRENT_" + name, 'aria-current="page"')
    html = re.sub("CURRENT_(privacy|security)", "", html).replace("CONTENT", body)
    return html, heading + " | ProperMultitask"


def changelog(notes, translate):
    entries = []
    for version, published in RELEASES.items():
        body, _ = localized_markdown(notes[version], translate)
        label = translate(f"{published:%B} {published.day}, {published.year}")
        entries.append(f"""<section id="v{version}">
<div class="version">
<h2><bdi dir="ltr">{version}</bdi></h2>
<time datetime="{published}">{escape(label)}</time>
<a href="https://github.com/{APP}/releases/tag/v{version}">{escape(translate("View on GitHub"))} <span aria-hidden="true">↗</span></a>
</div>
<div class="notes">{body}</div>
</section>""")
    return (SRC / "changelog.html").read_text().replace("RELEASE_NOTES", "\n".join(entries))


def language_picker(language, page):
    options = []
    for code, name in LANGUAGES.items():
        selected = " selected" if code == language else ""
        direction = "rtl" if code == "ar" else "ltr"
        options.append(f'<option value="{route(code, page)}" lang="{code}" dir="{direction}"{selected}>{name}</option>')
    return (SRC / "language.html").read_text().replace("OPTIONS", "".join(options))


def build(language, home, features, policies, notes, logo, data):
    urls = []
    catalog = json.loads((Path("locales") / f"{language}.json").read_text()) if language != "en" else None
    used = set()

    def translate(key):
        used.add(key)
        if catalog is None:
            return key
        if not catalog.get(key, "").strip():
            raise ValueError(f"Missing {language} translation: {key}")
        value = catalog[key]
        for token in ("{letter}", "{command}", "]({link})", "**"):
            if key.count(token) != value.count(token):
                raise ValueError(f"{language}: expected {token} in {key}")
        return value

    lang = language
    direction = "rtl" if lang == "ar" else "ltr"

    def localize_html(template):
        html = template.replace('<html lang="en">', f'<html lang="{lang}" dir="{direction}">')
        html = re.sub(r"\{\{(.+?)\}\}", lambda m: escape(translate(m[1])), html)
        return html.replace("LOGO", logo)

    def write(page, template, title, description):
        html = template.replace("LANGUAGE_PICKER", language_picker(language, page))
        html = html.replace("THEME_BUTTON", (SRC / "theme.html").read_text())
        head = metadata(language, page, title, translate(description), translate)
        html = html.replace("PAGE_METADATA", head + "\n<script>" + (SRC / "theme.js").read_text() + "</script>")
        if "DETAILS_CSS" in html:
            html = html.replace("DETAILS_CSS", (SRC / "details.css").read_text())
        html = html.replace("LOCALE_CSS", (SRC / "language.css").read_text())
        # HTML text/attributes and JS strings require different escaping.
        html = localize_html(html)
        html = re.sub(r'localize\("([^"]+)"\)', lambda m: json.dumps(translate(m[1])).replace("<", r"\u003c"), html)
        html = html.replace("{command}", '<kbd aria-label="Command">⌘</kbd>')
        html = html.replace("const assets=DATA", "const assets=" + data)
        dest = OUT / route(language, page).strip("/")
        dest.mkdir(parents=True, exist_ok=True)
        (dest / "index.html").write_text(html)
        urls.append(SITE + route(language, page))

    write("/", home, translate("ProperMultitask: Open-Source Mac Taskbar & Window Manager"),
          "Preview and switch between windows, launch apps and manage your Mac with trackpad gestures. ProperMultitask is free and open source.")
    write("/features/", features, translate("All Features | ProperMultitask for Mac"),
          "Explore ProperMultitask’s Mac taskbar, window previews, Launchpad alternative, trackpad gestures and clipboard history. Check macOS and Rectangle compatibility.")
    write("/changelog/", changelog(notes, translate), translate("Changelog") + " | ProperMultitask",
          "See what’s new in each release of ProperMultitask for Mac.")
    for name, description in (
        ("privacy", "How ProperMultitask handles window previews, clipboard history, notes and update checks on your Mac."),
        ("security", "How to report a security issue privately and how ProperMultitask protects your data and verifies updates."),
    ):
        page_html, title = policy(name, policies[name], translate)
        write(f"/{name}/", page_html, title, description)
    error = localize_html((SRC / "404.html").read_text())
    error_dest = (OUT / "404.html") if language == "en" else (OUT / language / "404.html")
    error_dest.write_text(error.replace("HOME_URL", route(language, "/")))
    if catalog and catalog.keys() - used:
        raise ValueError(f"Obsolete {language} translations: {catalog.keys() - used}")
    return urls


if __name__ == "__main__":
    (OUT / "images").mkdir(parents=True, exist_ok=True)
    external(ASSETS / "social" / "share.jpg")
    for icon_file in ("favicon.ico", "favicon.png", "apple-touch-icon.png"):
        shutil.copyfile(ASSETS / "social" / icon_file, OUT / icon_file)
    logo = inline(MEDIA / "logo.webp")
    app_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    policies = {name: app_source(app_dir, name.upper() + ".md") for name in ("privacy", "security")}
    notes = {version: app_source(app_dir, f"docs/releases/v{version}.md") for version in RELEASES}
    repo = None if app_dir else json.loads(subprocess.check_output(["gh", "api", f"repos/{APP}"]))
    release = None
    if repo and not repo["private"] and SHARE_ORIGIN == SITE:
        release = json.loads(subprocess.check_output(["gh", "api", f"repos/{APP}/releases/latest"]))
    home, base = homepage(repo, release), demo_assets()
    urls = []
    for language in LANGUAGES:
        data = base if language == "en" else localized_demo(language, base)
        common = appearance_assets(language, data)
        localized_home = home.replace("DEMO_LANG", language)
        for i, title in enumerate(data["titles"]):
            localized_home = localized_home.replace(f"ART_TITLE_{i}", escape(title))
        urls.extend(build(language, localized_home, all_features(data, language), policies, notes, logo,
                          json.dumps(common, separators=(",", ":")).replace("<", r"\u003c")))

    entries = "".join(f"  <url><loc>{escape(url)}</loc></url>\n" for url in urls)
    (OUT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + entries + "</urlset>\n")
    (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n")
    redirects = "/en / 301\n/en/ / 301\n/en/* /:splat 301\n"
    if release is not None:
        redirects += f"/download https://github.com/{APP}/releases/latest/download/{INSTALLER} 302\n"
    (OUT / "_redirects").write_text(redirects)
