# Vercel Deployment

## What was prepared

- The frontend builds to `dist/frontend`
- The backend is exposed as a Vercel serverless function through `api/[...route].ts`
- SPA routes are rewritten to `index.html` through `vercel.json`
- API routes stay under `/api/*`

## Required environment variables

Set these in Vercel Project Settings -> Environment Variables:

```env
DATABASE_URL=
DEFAULT_BUSINESS_ID=

AI_PROVIDER=mock
AI_FALLBACK_TO_MOCK=true
AI_TIMEOUT_MS=12000
AI_MODEL=llama3.2:3b
OLLAMA_BASE_URL=http://localhost:11434

META_MESSENGER_VERIFY_TOKEN=
META_MESSENGER_PAGE_ACCESS_TOKEN=
META_MESSENGER_APP_SECRET=
META_GRAPH_API_BASE_URL=https://graph.facebook.com
```

Notes:

- Use a hosted PostgreSQL database for `DATABASE_URL`
- Keep `AI_PROVIDER=mock` unless you also move AI generation to a hosted provider

## Messenger webhook URL

After deployment, use this callback URL in Meta:

```text
https://YOUR-VERCEL-DOMAIN/api/webhooks/meta/messenger
```

Use the same value from `META_MESSENGER_VERIFY_TOKEN` in Meta's verify token field.

## Health checks

```text
https://YOUR-VERCEL-DOMAIN/api/health
https://YOUR-VERCEL-DOMAIN/api/health/messenger
```
