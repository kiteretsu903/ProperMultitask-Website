# ProperMultitask website

The site is static HTML, CSS and JavaScript. Edit the landing page in `src/page.html`, the homepage demos in `src/features.*`, the All Features page in `src/all-features.html`, and the App Panel demo in `src/panel/`. The optimized images, thumbnails and motion data in `assets/` are ready to use. Building does not require macOS or a running copy of the app.

## Build

Use Python 3.10+, Pandoc and the GitHub CLI signed in to an account that can read [the app repository](https://github.com/kiteretsu903/ProperMultitask-for-Mac).

```sh
python3 build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://localhost:8000). The build reads PRIVACY.md and SECURITY.md from the app's main branch. To build offline or test unpublished policy edits, run `python3 build.py ../mac-taskbar` with the path to a local app checkout. Rebuild after policy changes.

## Preview

Use `dev` for website changes. From the website root, after signing in with `npx wrangler@4 login`, run

```sh
SHARE_ORIGIN=https://dev.propermultitask-preview.pages.dev python3 build.py
npx wrangler@4 pages deploy dist --project-name propermultitask-preview --branch dev
```

The [dev preview](https://dev.propermultitask-preview.pages.dev) uses Cloudflare Pages Direct Upload. Anyone with the link can view it. Pushing to GitHub does not deploy. The production branch is reserved for `main` and has no automatic deployment.

## Link previews

The preview build points Open Graph links and images at the dev site. Canonical URLs always use proper-multitask.com. For production, run `python3 build.py` without `SHARE_ORIGIN`.

[Website card](assets/social/share.jpg) (1200 × 630) ships with the site. [GitHub card](assets/social/github-social.jpg) (1280 × 640) is for the app repository’s Social preview setting.
