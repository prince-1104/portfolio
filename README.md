# Prince Prasad — portfolio studio

This is the Vercel-ready portfolio for Prince Prasad, Agentic AI Engineer at Noeticminds Consulting. It is a dark-first, motion-led React site with a Three.js hero, a pointer-following 3D rocket, animated 3D project showcases, step-by-step venture demos, and a private `/admin` studio backed by Neon Postgres.

## Local development

```powershell
npm install
Copy-Item .env.example .env.local
# Set DATABASE_URL and ADMIN_SETUP_KEY in .env.local
npm run setup
npm run dev
```

Open `http://127.0.0.1:5173/` for the site and `/admin` for the private studio. The setup key is only used once to create the first admin password. Keep `.env.local` and `.local/` private.

Useful checks:

```powershell
npm test
npm run build
```

## Vercel deployment

Import this folder as the Vercel project. The included `vercel.json` sets the Vite build, output directory, `/admin` rewrite, and security headers. Add these server-only project environment variables in Vercel before the first deploy:

- `DATABASE_URL` — the Neon pooled connection string
- `ADMIN_SETUP_KEY` — the one-time setup key generated locally

Optional Neon Object Storage variables are listed in `.env.example`. If they are omitted, uploads are stored as encrypted-connection Postgres `bytea` records instead, so the studio remains usable.

After deployment, open `/admin`, use the setup key once, and then sign in with the password you choose. Content changes are validated and published atomically; the studio also keeps the previous published revision for a one-click restore.

## GitHub chart

The chart reads the public contribution calendar of the username set in the studio through `/api/portfolio?action=activity` (`server/github.js`). No token is needed. Vercel caches the answer for six hours. If GitHub is unreachable or changes its page, visitors see the counts saved in the studio.

## Content editing

The public page is seeded from `server/seed.json`. Once the database is initialized, edit the live copy from `/admin` instead of changing the deployed bundle. The studio can edit profile, appearance, scenes, highlights, projects, skills, jobs, ventures and their demo steps, activity, contact, labels, and SEO metadata; it can also upload and remove supported media.

