# Admin Portal Deployment

## Environment Files

Create local env files from the tracked examples:

```sh
cp .env.development.example .env.development
cp .env.production.example .env.production
```

Use these values:

```sh
# .env.development
VITE_API_BASE_URL=http://localhost:8080

# .env.production
VITE_API_BASE_URL=https://your-real-api-domain.com
```

Do not commit `.env.development` or `.env.production`. They are intentionally ignored by Git.

## Commands

```sh
npm install
npm run dev
npm run build:dev
npm run build
npm run preview
```

`npm run build` is the production build. It fails if `VITE_API_BASE_URL` is missing, not HTTPS, or still points to a placeholder/local host.

## Production Checklist

- Backend API is deployed and reachable over HTTPS.
- `.env.production` or the hosting provider env contains `VITE_API_BASE_URL=https://your-real-api-domain.com`.
- Backend CORS allows the admin portal domain.
- Admin login user exists in the backend with `ADMIN` role.
- Build output from `dist/` is hosted as a static site.
- Static host rewrites unknown routes to `/index.html` so React Router pages reload correctly.
- Tokens are never stored in the repo or deployment docs.

## Static Host Rewrite Examples

Netlify:

```txt
/* /index.html 200
```

Vercel:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/" }]
}
```
