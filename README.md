# ProperMultitask website

The site is static HTML, CSS and JavaScript. Edit the landing page in `src/page.html`, the homepage demos in `src/features.*`, the All Features page in `src/all-features.html`, and the App Panel demo in `src/panel/`. The optimized images, thumbnails and motion data in `assets/` are ready to use. Building does not require macOS or a running copy of the app.

## Build

Use Python 3.10+, Pandoc and the GitHub CLI signed in to an account that can read [the app repository](https://github.com/kiteretsu903/ProperMultitask-for-Mac).

```sh
python3 build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://localhost:8000). The build reads PRIVACY.md, SECURITY.md and published release notes from the app's main branch. To build offline or test unpublished policy edits, run `python3 build.py ../mac-taskbar` with the path to a local app checkout. Rebuild after policy changes.

## Languages

The build generates five pages in 12 languages. English lives at the unprefixed root (`/`, `/features/`, …) and runs `detect.js` to redirect first-time visitors based on browser preferences while honoring explicit choices made in the language picker. Other languages use explicit prefixes like `/zh-Hant/features/` and never auto-redirect. Legacy `/en/*` paths 301-redirect to the root routes via `_redirects`. Use the globe in Explore or the footer to switch languages on the current page.

Mark English copy with `{{…}}` in HTML or `localize("…")` in JavaScript, then add the English key and its translation to each file in `locales/`. Policy keys follow the app’s Markdown, with `{link}` standing in for link destinations. Missing or obsolete translations fail the build.

Each directory in `assets/localized/` contains the native screenshots for one language, its share card and `demo.json`. Refresh the captures and data together. The demo uses the app’s button frames, app names and alphabetical list positions to align the interactive controls. The original English captures and shared artwork stay in `assets/media/` and `assets/panel/`.

## Changelog and indexing

For each public release, add its version and publication date (America/New_York) to the top of `RELEASES` in `build.py`. The build reads `docs/releases/v<version>.md` from the app repository. Translate the date and any new text in `locales/`. Test with the app checkout before publication. The production build requires the first entry to match GitHub Latest.

The sitemap lists the explicit language routes. To test localized 404 responses locally, run `npx wrangler@4 pages dev dist` instead of Python’s file server.

## Preview

Use `dev` for website changes. From the website root, after signing in with `npx wrangler@4 login`, run

```sh
SHARE_ORIGIN=https://dev.propermultitask-preview.pages.dev python3 build.py
npx wrangler@4 pages deploy dist --project-name propermultitask-preview --branch dev
```

The [dev preview](https://dev.propermultitask-preview.pages.dev) uses Cloudflare Pages Direct Upload. Anyone with the link can view it. Pushing to GitHub does not deploy. The production branch is reserved for `main` and has no automatic deployment.

## Link previews

The preview build points Open Graph links and images at the dev site. Canonical URLs always use proper-multitask.com. Offline builds, private repositories and preview origins keep the launch notices.

## Production

All three download buttons use [`/download`](https://proper-multitask.com/download). Cloudflare Pages redirects this path with HTTP 302 to [GitHub Latest](https://github.com/kiteretsu903/ProperMultitask-for-Mac/releases/latest/download/ProperMultitask.dmg). Attach `ProperMultitask.dmg` before making a release Latest. Downloads follow Latest immediately. Rebuild and deploy from a clean main checkout after each release to publish the translated changelog. The build checks for the installer.

```sh
unset SHARE_ORIGIN
python3 build.py
npx wrangler@4 pages deploy dist --project-name propermultitask-preview --branch main
```

[Website card](assets/social/share.jpg) (1200 × 630) ships with the site. [GitHub card](assets/social/github-social.jpg) (1280 × 640) is for the app repository’s Social preview setting.
