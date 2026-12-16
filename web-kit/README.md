# web-kit

Scaffold a ready-to-ship static site in seconds. No build step, no dependencies —
the output is plain HTML/CSS/JS you can host anywhere (Vercel, Netlify, GitHub Pages, S3).

Part of the **Websites Team** toolset (see `web/CONSTITUTION.md`): spin up a polished
site for a film, a documentary, or an app launch fast, then fill in real content.

## Usage

```bash
web-kit/new-site movie       "Film Title"          # dark cinematic
web-kit/new-site documentary "Doc Title"           # warm editorial
web-kit/new-site app-landing "App Name"            # product page + installable PWA
```

By default a site is written to `./sites/<slug>`. Change it with `--out`.

### Options

| Option            | What it does                                            |
|-------------------|---------------------------------------------------------|
| `--out <dir>`     | Output directory (default `./sites/<slug>`)             |
| `--tagline "..."` | One-line tagline used in the hero and social meta       |
| `--force`         | Overwrite the output directory if it already exists     |
| `--list`          | List templates and exit                                 |
| `-h`, `--help`    | Show help                                               |

### Examples

```bash
web-kit/new-site movie       "The Power of a Lost Woman"
web-kit/new-site documentary "Road to Redemption" --tagline "One year. One comeback."
web-kit/new-site app-landing "Nothing to Something" --out ./public
```

## Templates

- **movie** — trailer, synopsis, cast & crew, screenings & tickets, press kit.
- **documentary** — watch page, chapters/episodes, resources, donate / host a screening, email signup.
- **app-landing** — store buttons, features, pricing, FAQ, installable PWA
  (`manifest.webmanifest` + `sw.js` + SVG icons), and `privacy.html` / `terms.html`.

Each template shares the same shape: `index.html`, `assets/style.css`, `assets/app.js`.
Content is deliberately placeholder — **replace it before you ship.**

## Preview a generated site

```bash
cd sites/<slug>
python3 -m http.server 8080     # open http://localhost:8080
```

(The app-landing PWA needs to be served over http/https for the service worker and install
prompt to work — opening `index.html` as a `file://` won't register the worker.)

## Honesty

These templates follow the project Constitution: don't ship claims, reviews, prices,
or tax/legal statements you can't back up. The legal pages are starting points, not
legal advice — have counsel review them.

## Swap the PWA icons

`app-landing` ships with SVG icons (`assets/icon.svg`, `assets/icon-maskable.svg`), which
install fine on modern browsers. For the widest device coverage, also export PNGs at
192×192 and 512×512 and add them to `manifest.webmanifest`.
