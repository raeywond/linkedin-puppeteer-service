# LinkedIn Puppeteer Service (Render)

HTTP API that scrapes LinkedIn profile pages using Puppeteer (headless Chromium).  
**Educational use only.** Login is optional via env vars.

## Deploy on Render
1. Push this folder as a GitHub repo.
2. On Render: New → Web Service → pick your repo.
3. Render detects `Dockerfile`. Choose a plan (starter is fine).
4. Set environment variables:
   - `LINKEDIN_EMAIL`, `LINKEDIN_PASSWORD` (optional for logged-in data)
   - optional `USER_AGENT`
5. After deploy, test:
   - `GET /health` → `{ ok: true }`
   - `GET /profile?url=https://www.linkedin.com/in/williamhgates/&login=1`

## n8n
Use an HTTP Request node (GET) to call `/profile`, then map fields.
