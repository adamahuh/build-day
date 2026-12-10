// B2 checks: runs headless Chromium against a local static server and the real Supabase project.
// Usage: node tests/b2.cjs http://localhost:8123 [outdir]
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:8123';
const out = process.argv[3] || '.';
const results = [];
const check = (name, pass, detail = '') => { results.push({ name, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

(async () => {
  const browser = await chromium.launch();
  for (const [label, w, h] of [['desktop', 1280, 900], ['phone', 390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await ctx.route(/instagram\.com|vercel\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>stub</title>' }));
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    const arenasResp = page.waitForResponse((r) => r.url().includes('/rest/v1/arenas'));
    await page.goto(base + '/');
    const ar = await arenasResp;
    check(`${label}: arenas read from Supabase`, ar.status() === 200, `HTTP ${ar.status()}`);
    await page.waitForSelector('#grid .card .handle');
    check(`${label}: 12 arena cards (4 sample champions + 8 unclaimed)`, (await page.locator('#grid .card').count()) === 12 && (await page.locator('#grid .card:not(.empty)').count()) === 4);
    check(`${label}: sample-data banner visible`, await page.locator('.banner').isVisible());
    check(`${label}: no horizontal overflow`, !(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)));
    check(`${label}: title`, (await page.title()).startsWith('Commenluencers'));
    const small = await page.evaluate(() => [...document.querySelectorAll('nav a, .btn, .seg button, .wm, .note a')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent.trim() + ':' + Math.round(e.getBoundingClientRect().height)));
    check(`${label}: tap targets >= 44px`, small.length === 0, small.join(', '));
    await page.screenshot({ path: `${out}/b2-${label}.png`, fullPage: true });

    if (label === 'desktop') {
      const first = () => page.locator('#grid .card:not(.empty) .score').first().innerText();
      const before = await first();
      await page.click('[data-win=all]');
      const after = await first();
      check('toggle: All-time changes the score', before.startsWith('47') && after.startsWith('118'), `${before.split('\n')[0]} -> ${after.split('\n')[0]}`);

      const h1Has = (s) => page.waitForFunction((x) => document.querySelector('h1')?.textContent.includes(x), s, { timeout: 3000 }).then(() => true, () => false);
      await page.click('nav [data-nav="/live"]');
      check('route: #/live shows the live-room page', (await h1Has('Doors open soon')) && (await page.locator('[data-nav="/live"]').getAttribute('aria-current')) === 'page');
      await page.click('nav [data-nav="/join"]');
      check('route: #/join shows the join page', await h1Has('Pick a handle'));
      await page.click('.brand');
      check('route: brand returns to the wall', await h1Has('main stage') && (await page.locator('#grid').isVisible()));

      await page.focus('.brand'); await page.keyboard.press('Tab');
      const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle + ' ' + getComputedStyle(document.activeElement).outlineWidth);
      check('keyboard: focus ring visible', ring.startsWith('solid') && ring.endsWith('3px'), ring);

      const [popup] = await Promise.all([ctx.waitForEvent('page'), page.click('[data-logo=supabase]')]);
      check('easter egg: supabase wordmark opens @cognoscene on Instagram', popup.url().startsWith('https://instagram.com/cognoscene'), popup.url());
      check('easter egg: wink toast shown', (await page.locator('#toast.on').innerText()).toLowerCase().includes('@cognoscene'));
      await popup.close();
      await page.waitForTimeout(800); // let the keepalive insert finish
      const hi = await page.getAttribute('#say-hi', 'href');
      check('say hi: falls back to Instagram while no email is set', hi.startsWith('https://instagram.com/cognoscene'), hi);
      const aria = await page.getAttribute('[data-logo=supabase]', 'aria-label');
      check('easter egg: aria-label names the real destination', aria.includes('@cognoscene'), aria);
    }
    check(`${label}: no console or page errors`, errors.length === 0, errors.join(' | ').slice(0, 200));
    await ctx.close();
  }
  const bad = await browser.newContext();
  await bad.route(/\/rest\/v1\/arenas/, (r) => r.abort());
  const bp = await bad.newPage();
  await bp.goto(base + '/');
  await bp.waitForSelector('.err', { timeout: 5000 }).catch(() => {});
  check('failure: shows a clear message when the data call fails', (await bp.locator('.err').count()) === 1 && (await bp.locator('.err').innerText()).includes("Couldn't load the wall"));
  await bad.close();
  const rm = await browser.newContext({ reducedMotion: 'reduce' });
  const p = await rm.newPage();
  await p.goto(base + '/');
  check('reduced motion: live dot not animated', (await p.evaluate(() => getComputedStyle(document.querySelector('.live i')).animationName)) === 'none');
  await browser.close();
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();
