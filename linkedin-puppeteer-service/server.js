import express from 'express';
import { createBrowser, scrapeProfile } from './scraper.js';

const app = express();

app.get('/health', (_req, res) => res.json({ ok: true }));

// GET /profile?url=...&login=1
app.get('/profile', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ error: 'Missing ?url' });
  const login = req.query.login === '1' || Boolean(process.env.LINKEDIN_EMAIL);

  const browser = await createBrowser();
  try {
    const result = await scrapeProfile(browser, { url, login });
    res.json(result);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: String(e) });
  } finally {
    try { await browser.close(); } catch {}
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('listening on', port));