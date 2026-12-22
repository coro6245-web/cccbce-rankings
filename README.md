# CCCBCE rankings

A bar crawl scoreboard: everyone signs in with a name and a 4-digit PIN, rates each stop on vibes, drinks and people, and a live leaderboard names the overall winner.

- `index.html` is the page.
- `api/login.js` and `api/scores.js` are Vercel serverless functions.
- Scores live in Upstash Redis (add it from Vercel's Storage tab).
- Set an `ADMIN_PIN` environment variable to unlock "Host tools", which let the host rate for someone without a phone.

To start a fresh scoreboard, delete the `cccbce:scores` and `cccbce:users` keys in the Upstash data browser.
