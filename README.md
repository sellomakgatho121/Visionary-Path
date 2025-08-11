# The Visionary's Path

A full-stack Next.js app for consciousness readings with a card deck, spreads, and a journal persisted on the server filesystem.

## Tech
- Next.js (App Router)
- React 18
- Tailwind CSS
- Framer Motion, next-themes, Lucide icons
- Optional AI insights (OpenAI)

## Getting started
```bash
# Install deps
npm install

# Setup database (PostgreSQL via Prisma)
cp .env.example .env

# Optional: run without DB locally
# Set LOCAL_MODE to true to store journal entries in data/journal.json
echo "LOCAL_MODE=true" >> .env

# Option A: Local Postgres via Docker
docker compose up -d

# Generate client and apply schema
npm run prisma:generate
npm run prisma:push

# Dev server
npm run dev
# http://localhost:3000

# Production build
npm run build
npm start
```

### AI insights (optional)
Set an AI provider and API key to enable `/api/interpret` and the "Generate AI Insight" button.

- OpenAI:
  - `AI_PROVIDER=openai`
  - `OPENAI_API_KEY=...`
  - Optional: `OPENAI_MODEL=gpt-4o-mini`
- Gemini:
  - `AI_PROVIDER=gemini`
  - `GEMINI_API_KEY=...`
  - Optional: `GEMINI_MODEL=gemini-2.5-pro` (default)

To run without OAuth in local preview, set:

```
NEXT_PUBLIC_DISABLE_AUTH=true
```

## Data persistence
- Cards and spreads are static JSON: `data/cards.json`, `data/spreads.json`.
- Journal entries are stored in PostgreSQL via Prisma.

### Prisma model
The `JournalEntry` model stores `spreadName`, `notes`, and `cards` as JSON.

```prisma
model JournalEntry {
  id         Int      @id @default(autoincrement())
  date       DateTime @default(now())
  spreadName String
  notes      String
  cards      Json
}
```

## File structure
```
app/
  App.jsx          # Client app
  layout.js        # Root layout + global CSS
  page.js          # Root page
  api/
    cards/route.js   # GET cards
    spreads/route.js # GET spreads
    journal/route.js # GET/POST journal entries
data/
  cards.json
  spreads.json
  journal.json
```

## Deployment

### Vercel
Use Vercel Postgres/Neon/PlanetScale (with PG adapter) and set `DATABASE_URL` as a Project Environment Variable.

### Render
`render.yaml` provisions a Web Service and a managed PostgreSQL database, wiring `DATABASE_URL` automatically.

Deploy steps:
1. Create a new Blueprint from `render.yaml`.
2. After the first deploy, run `npx prisma db push` in a shell with `DATABASE_URL` set (Render injects it).

## Extending the deck
Edit `data/cards.json` to include all 64 cards. The UI will render whatever is present.
