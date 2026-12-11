# Homanloo.github.io

My personal website, live at https://homanloo.github.io.

A summer countryside theme with a day and night toggle. Plain HTML, CSS and JavaScript, no build step.

## Layout

| Path | What |
|---|---|
| `index.html` | All the content: hero, About, Background, Work, Projects, Courses, Contact |
| `style.css` | Day and night colours (top of the file), then the styles per section |
| `script.js` | Theme toggle, route map, typing dialogue box, seeds and fireflies |
| `assets/` | Images as WebP: `hero-day`, `hero-night` (same scene), `photo`, `avatar` (favicon); `preview.jpg` is the link preview |

## Preview

```sh
python3 -m http.server
```

Then open http://localhost:8000.

## Images

Keep the large originals out of the repo and commit only WebP versions:

```sh
cwebp -q 80 hero-day.png -o assets/hero-day.webp
cwebp -q 82 -resize 720 720 photo.png -o assets/photo.webp
```

`hero-day` and `hero-night` must have the same composition, or the day and night cross-fade will jump.

## Deploy

Every push to `main` deploys with GitHub Pages. If the deploy job stays queued for long, cancel the run in the Actions tab and re-run it.
