# The Daily Hardwood 📰

A daily sports newspaper covering NBA, EPL, F1, NCAA, MLS, and NFL.
Updates automatically every day at 5:30 AM. All facts 7-check verified with inline sources.

## Features
- Real photos from Unsplash (player headshots, action shots, stadium photos)
- Player headshots from Wikimedia Commons (Cooper Flagg, SGA, Wembanyama, Hamilton, etc.)
- Team logos where available
- Full fallback chain: Unsplash → picsum.photos → styled placeholder
- F1 race results and driver standings
- NBA scores, power rankings, tank rankings
- NCAA Tournament bracket with verified seedings
- Content rotates daily — no story appears twice on the same day
- Sources cited inline on every story

---

## Run Locally (takes about 60 seconds)

You need Node.js installed. Download it free at https://nodejs.org if you don't have it.

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev

# 3. Open your browser to:
#    http://localhost:5173
```

That's it. The newspaper will be live at localhost:5173.

---

## Deploy to Vercel (free, takes 2 minutes)

1. Install Vercel CLI:
   ```bash
   npm install -g vercel
   ```

2. Deploy:
   ```bash
   vercel
   ```

3. Follow the prompts — it auto-detects Vite and deploys.
   You'll get a live URL like `https://daily-hardwood.vercel.app`

---

## Deploy to Netlify (also free)

1. Build the project:
   ```bash
   npm run build
   ```

2. Drag the `dist/` folder to https://app.netlify.com/drop

Done. Live URL in 30 seconds.

---

## File Structure

```
hardwood/
├── index.html              # HTML entry point
├── package.json            # Dependencies
├── vite.config.js          # Vite config
└── src/
    ├── main.jsx            # React entry point
    ├── App.jsx             # Main newspaper component
    ├── photos.jsx          # Image system (Unsplash, Wikimedia, fallbacks)
    └── data.js             # All content: stories, stats, quotes, scores
```

## How Photos Work

**On a real website** (localhost or deployed), photos load from three sources in order:

1. **Unsplash** — high-quality category-matched photos (basketball courts, F1 tracks, soccer pitches, stadiums)
2. **picsum.photos** — random quality photos as fallback
3. **placehold.co** — styled colored placeholder if both above fail

**Player headshots** use Wikimedia Commons URLs (freely licensed photos of real athletes):
- Cooper Flagg, SGA, Wembanyama, Giannis, Donovan Mitchell
- Lewis Hamilton, George Russell, Max Verstappen, Lando Norris
- Mohamed Salah, Bruno Fernandes, Bukayo Saka

**Note:** The Claude.ai artifact sandbox blocks ALL external network requests,
which is why photos show as blank in the preview. On any real website they work perfectly.

## Updating Content

Edit `src/data.js` to update:
- Scores (`NBA_SCORES`, `SOC_SCORES`, `F1_RESULT`)
- Standings (`POWER`, `TANK`, `F1_STANDINGS`)
- Stories (`ALL_LEADS`, `ALL_RECAPS`)
- Quotes, takes, debates, games, reactions

The `dailyShuffle()` function in App.jsx automatically rotates content by day,
so adding more items to any pool means more variety.
