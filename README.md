# Reel Estate

See the building before you sign. Search a Dubai area or building and see what public resident videos show about leaks, noise, parking, crowding, amenities, costs and views.

Live: https://reel-estate-truekey.vercel.app

## How it works
- `scripts/seed.ts` searches Oriane for resident videos per area (`data/targets.ts`), filters agents/ads, and uses Gemini to extract findings for a fixed tag list (`lib/tags.ts`).
- `lib/aggregate.ts` turns findings into tag states: good / watch / mixed / once / none (2+ videos and 70% agreement; confidence < 0.6 dropped; videos older than 12 months count half).
- Seeded results live in `data/buildings/*.json`. `/api/search` runs the same pipeline live for new places and streams progress.
- Videos are only linked to their original platform, never downloaded or re-hosted.

## Run locally
```
npm install
cp .env.example .env.local   # add ORIANE_API_KEY and GEMINI_API_KEY
npm run dev
npx tsx scripts/seed.ts [slug...]   # re-seed (BROAD=1 for a wider second pass)
```

Based on public resident videos. Not an official rating. Always visit before you sign.
