import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
puppeteer.use(StealthPlugin());

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

export async function createBrowser() {
  return puppeteer.launch({
    headless: 'new',
    args: [
      '--no-sandbox','--disable-setuid-sandbox',
      '--disable-dev-shm-usage','--disable-gpu',
      '--window-size=1920,1080'
    ],
    defaultViewport: { width: 1200, height: 900 }
  });
}

async function ensureLogin(page) {
  const email = process.env.LINKEDIN_EMAIL;
  const pass  = process.env.LINKEDIN_PASSWORD;
  if (!email || !pass) throw new Error('Missing LINKEDIN_EMAIL / LINKEDIN_PASSWORD');

  await page.goto('https://www.linkedin.com/login', { waitUntil: 'networkidle2' });
  await page.type('#username', email, { delay: 40 });
  await page.type('#password', pass, { delay: 40 });
  await Promise.all([
    page.click('button[type=submit]'),
    page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(()=>{})
  ]);
  await sleep(800);
}

async function autoScroll(page) {
  await page.evaluate(async () => {
    await new Promise(res => {
      let y = 0; const step = 400;
      const t = setInterval(() => {
        window.scrollBy(0, step); y += step;
        if (y > 6 * window.innerHeight) { clearInterval(t); res(); }
      }, 250);
    });
  });
}

export async function scrapeProfile(browser, { url, login=false }) {
  const page = await browser.newPage();
  await page.setUserAgent(process.env.USER_AGENT ||
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36');

  if (login) await ensureLogin(page);

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForTimeout(1200);
  await autoScroll(page);

  const data = await page.evaluate(() => {
    const pick = (el) => el ? el.innerText.trim() : null;
    const q = (s) => document.querySelector(s);
    const qAll = (s) => Array.from(document.querySelectorAll(s));

    const name = pick(q('h1'));
    const headline = pick(q('.text-body-medium, .text-body-small, .pv-top-card--list li'));
    const location = pick(q('.text-body-small.t-black--light, .pv-top-card--list-bullet'));
    const about = pick(q('#about, .pv-about-section, .pv-top-card--summary'));

    const experiences = qAll('#experience-section li, .experience-section__list li, section#experience-section li, .pv-profile-section.experience-section ul li')
      .slice(0, 15).map(li => ({
        title: pick(li.querySelector('h3, .t-16')),
        company: pick(li.querySelector('.pv-entity__secondary-title, .pv-entity__company-summary-info a')),
        dateRange: pick(li.querySelector('.pv-entity__date-range span:last-child, .date-range')),
        location: pick(li.querySelector('.pv-entity__location span:last-child')),
        description: pick(li.querySelector('.pv-entity__description, .description'))
      }));

    const educations = qAll('#education-section li, .education-section__list li, .pv-profile-section.education-section ul li')
      .slice(0, 10).map(li => ({
        school: pick(li.querySelector('h3, .pv-entity__school-name')),
        degree: pick(li.querySelector('.pv-entity__degree-name .pv-entity__comma-item, .degree')),
        dates: pick(li.querySelector('.pv-entity__dates time'))
      }));

    const skills = qAll('.pv-skill-category-entity__name, .pv-skill-entity__skill-name, .skill-pill')
      .slice(0, 50).map(el => pick(el)).filter(Boolean);

    return { name, headline, location, about, experiences, educations, skills };
  });

  await page.close();
  return { url, scrapedAt: new Date().toISOString(), data };
}