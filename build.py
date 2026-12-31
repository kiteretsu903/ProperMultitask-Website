"""Build the static site into dist/. Run from the website repository root."""

import base64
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
MOTION = ASSETS / "motion"
OUT = Path("dist")
APP = "kiteretsu903/ProperMultitask-for-Mac"
SITE = "https://proper-multitask.com"
SHARE_ORIGIN = escape(os.environ.get("SHARE_ORIGIN", SITE).rstrip("/"))


def metadata(path, title, description):
    title = escape(title)
    description = escape(description)
    return f"""<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{SITE}{path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ProperMultitask">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{SHARE_ORIGIN}{path}">
<meta property="og:image" content="{SHARE_ORIGIN}/images/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="ProperMultitask showing three window previews above the Mac taskbar.">
<meta name="twitter:card" content="summary_large_image">"""


def inline(path):
    data = base64.b64encode(path.read_bytes()).decode()
    return f"data:image/{path.suffix[1:]};base64,{data}"


def external(path):
    shutil.copyfile(path, OUT / "images" / path.name)
    return "images/" + path.name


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
    for image in sorted([*MEDIA.glob("*.webp"), *MEDIA.glob("lake?.avif")]):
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
    return json.dumps(data, separators=(",", ":"))


def thumbnail(match):
    key = match[1]
    attribute = "href" if key == "icon" else "src"
    return f'{attribute}="{inline(ASSETS / "thumbnails" / (key + ".webp"))}"'


def homepage(logo, app_dir):
    html = (SRC / "page.html").read_text()
    html = html.replace("PAGE_METADATA", metadata(
        "/", "ProperMultitask for Mac — Taskbar, Window Previews and App Launcher",
        "Preview and switch between windows, launch apps and manage your Mac with trackpad gestures. ProperMultitask is free and open source.",
    ))
    for ext in ("css", "html", "js"):
        html = html.replace("FEATURES_" + ext.upper(), (SRC / f"features.{ext}").read_text())
        html = html.replace("BROWSE_" + ext, (SRC / "panel" / f"panel.{ext}").read_text())
    repo = None if app_dir else json.loads(subprocess.check_output(["gh", "api", f"repos/{APP}"]))
    stars = f"{repo['stargazers_count']:,}" if repo else ""
    html = html.replace("APP_REPO", APP).replace("STAR_COUNT", stars)
    html = html.replace("PUBLIC_REPO", json.dumps(repo is not None and not repo["private"]))
    html = re.sub(r'data-art="(\w+)"', thumbnail, html)
    html = html.replace("LOGO", logo).replace("DATA", demo_assets())
    (OUT / "index.html").write_text(html)


def all_features(logo):
    html = (SRC / "all-features.html").read_text().replace("LOGO", logo)
    html = html.replace("PAGE_METADATA", metadata(
        "/features/", "All Features — ProperMultitask for Mac",
        "Explore ProperMultitask’s Mac taskbar, window previews, Launchpad alternative, trackpad gestures and clipboard history. Check macOS and Rectangle compatibility.",
    ))
    # Clip the native taskbar capture to the same buttons as the homepage.
    buttons = "".join(
        f'<rect x="{x}" y="{27-h}" width="{w}" height="{h}" rx="8"/>'
        for x, w, h, *_ in motion("ink00")
    )
    html = html.replace("BAR_BUTTONS", buttons).replace("PANEL_BAR", inline(MEDIA / "panelBar.webp"))
    html = html.replace("CREATIVE", inline(ASSETS / "panel" / "creative.webp"))
    dest = OUT / "features"
    dest.mkdir(exist_ok=True)
    (dest / "index.html").write_text(html)


def policies(logo, app_dir):
    template = (SRC / "policy.html").read_text().replace("LOGO", logo)
    for name, description in (
        ("privacy", "How ProperMultitask handles window previews, clipboard history, notes and update checks on your Mac."),
        ("security", "How to report a security issue privately and how ProperMultitask protects your data and verifies updates."),
    ):
        filename = name.upper() + ".md"
        if app_dir:
            markdown = (app_dir / filename).read_text()
        else:
            markdown = subprocess.check_output([
                "gh", "api", f"repos/{APP}/contents/{filename}?ref=main",
                "-H", "Accept: application/vnd.github.raw+json",
            ], text=True)
        body = subprocess.check_output([
            "pandoc", "-f", "gfm", "-t", "html5", "--wrap=none", "--email-obfuscation=none",
        ], input=markdown, text=True)
        body = body.replace('href="PRIVACY.md"', 'href="../privacy/index.html"')
        title = markdown.splitlines()[0].removeprefix("# ")
        html = template.replace("PAGE_METADATA", metadata(f"/{name}/", f"{title} | ProperMultitask", description))
        html = html.replace("CURRENT_" + name, 'aria-current="page"')
        dest = OUT / name
        dest.mkdir(exist_ok=True)
        (dest / "index.html").write_text(re.sub("CURRENT_(privacy|security)", "", html).replace("CONTENT", body))


if __name__ == "__main__":
    (OUT / "images").mkdir(parents=True, exist_ok=True)
    external(ASSETS / "social" / "share.jpg")
    logo = inline(MEDIA / "logo.webp")
    app_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    policies(logo, app_dir)
    homepage(logo, app_dir)
    all_features(logo)
