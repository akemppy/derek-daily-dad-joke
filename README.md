# Dereks Daily Dad Joke

A static GitHub Pages site.
Dedicated to Derek.

One joke per local calendar day, hashed from YYYY-MM-DD.
Same joke all day. A new one at local midnight.
Web Speech API TTS: monotone, lowest pitch, rate 0.7.
Auto-speaks on load if allowed; otherwise a huge tap target. Replay button always available.

## GitHub Pages

Serve from main / root. Relative paths work at / and /repo-name/.
Optional workflow: .github/workflows/pages.yml deploys repo root on push to main.
Or Settings - Pages - Deploy from a branch - main - / (root).

## Local preview

Open index.html, or python3 -m http.server 8080

## Files

- index.html, styles.css, app.js, jokes.js
- .github/workflows/pages.yml
