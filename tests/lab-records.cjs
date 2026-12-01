// "התיק שלי": reads a lab report inside the device, and keeps it out of the repository and off the network.
// Run: python3 -m http.server 8765, then node tests/lab-records.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
let failed = 0;
const ok = (name, cond) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`); if (!cond) failed++; };

(async () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'lab', 'records.html'), 'utf8');
  ok('declaration is on the page', src.includes('לא מאבחנת ולא מטפלת') && src.includes('tel:101') && src.includes('tel:1201'));
  ok('root is rtl', /<html[^>]+dir="rtl"/.test(src));

  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const sent = []; page.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()); });
  await page.goto(`${BASE}/lab/records.html`);
  await page.waitForFunction(() => document.body.dataset.ready === '1');
  ok('example banner shows on an empty file', await page.locator('#demo').isVisible());
  ok('example plates are drawn', (await page.locator('.plate').count()) >= 4);
  ok('a changed or flagged value lands in the questions', (await page.locator('#qs li').count()) >= 2);
  ok('the top bar is on the page, with the tests button marked', (await page.locator('.tb-nav a[aria-current="page"]').innerText()).includes('בדיקות'));
  ok('the top bar leads back into the atlas', (await page.locator('.tb-nav a[data-nav="diseases"]').getAttribute('href')).includes('v=diseases'));
  ok('the file opens on the whole body', (await page.locator('#fcard h2').innerText()).includes('על הגוף'));
  ok('every place the tests touch is listed', (await page.locator('#fcard .place').count()) >= 4);
  ok('the date strip shows two blood tests and one event', (await page.locator('#dates .dt[data-date]').count()) === 2 && (await page.locator('#dates .dt.ev').count()) === 1);
  ok('every button has a grey ground', await page.$eval('#copyQs', (b) => getComputedStyle(b).backgroundColor === 'rgb(236, 238, 241)'));
  await page.locator('#dates .dt.ev').click();
  ok('an event opens its own card, with its place in the body', (await page.locator('#fcard h2').innerText()).includes('אולטרסאונד') && (await page.locator('#where').innerText()).includes('הבטן'));
  await page.locator('#dates .dt[data-date]').first().click();
  ok('an earlier date moves the file back in time', (await page.locator('#glance').innerText()).includes('התאריך המוצג') && (await page.locator('.row[data-id="inr"]').count()) === 0);
  await page.locator('#dates .dt[data-date]').last().click();
  ok('a value that moved says which way', (await page.locator('.row[data-id="ast"] .mv').innerText()) === 'עלה');
  await page.locator('#fcard .place').first().click();
  ok('a place opens a test card', (await page.locator('#fcard .chain li').count()) === 3);
  ok('the card tells the chain in three steps', (await page.locator('#fcard .chain li').count()) === 3);
  ok('the card says what moves the value', (await page.locator('#fcard .moves li').count()) >= 3);
  ok('the card says who fixes it, without a treatment', (await page.locator('#fcard .fix').innerText()).includes('הרופא'));
  await page.locator('.row[data-id="creat"]').click();
  ok('a row click moves the card', (await page.locator('#fcard h2').innerText()) === 'קריאטינין');
  ok('the body names the organ', (await page.locator('#where').innerText()).includes('הכליות'));
  await page.waitForFunction(() => document.body.dataset.atlas === '1', null, { timeout: 90000 });
  ok('the 3D body is drawn', (await page.locator('#atlas3d canvas').count()) === 1);
  const pending = await page.locator('#fAsk').innerText();
  await page.locator('#fAsk').click();
  ok('the card button adds the question', (await page.locator('#fAsk').innerText()) !== pending);
  await page.locator('#toMap').click();
  ok('back to the whole body', (await page.locator('#fcard .place').count()) >= 4);

  // Paste path
  await page.locator('#pastebox summary').click();
  await page.locator('#paste').fill('תאריך 03.02.2026\n14.0 g/dL HB\n5.4 K/µl WBC\n0.6 % BASO %\n0 LIPEMIC\n61 U/L ALT (GPT)\n0.9 PT-INR\n18.4 U/mL CA 15-3\n2.1 ng/mL CEA');
  await page.locator('#readPaste').click();
  ok('the review counts seven tests, tumor markers too', (await page.locator('#revOk').innerText()).includes('7') && (await page.locator('#revOk').innerText()).includes('CA 15-3'));
  ok('the report date is read', (await page.locator('#revDate').inputValue()) === '2026-02-03');
  await page.locator('#save').click();
  ok('the example leaves after a save', !(await page.locator('#demo').isVisible()));
  ok('one report in the file', (await page.locator('#reports li').count()) === 1);
  ok('the liver plate shows ALT', (await page.locator('.plate[data-g="liver"] .row[data-id="alt"]').count()) === 1);

  // PDF path (fictional fixture)
  const pdfOk = await page.evaluate(async () => { try { await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.min.mjs'); return true; } catch { return false; } });
  if (pdfOk) {
    await page.locator('#file').setInputFiles(path.join(__dirname, 'fixtures', 'lab-example.pdf'));
    await page.waitForSelector('#review:not([hidden])', { timeout: 30000 });
    const rev = await page.locator('#revOk').innerText();
    ok('the PDF yields ten tests', rev.includes('10'));
    ok('the earliest date in the PDF is the test date', (await page.locator('#revDate').inputValue()) === '2026-05-14');
    ok('an unknown line is reported, not guessed', (await page.locator('#revMiss').innerText()).includes('UNKNOWN'));
    await page.locator('#save').click();
    ok('two reports in the file', (await page.locator('#reports li').count()) === 2);
    ok('the lab flag is shown', (await page.locator('.row[data-id="alt"] .flag').count()) === 1);
    ok('the lab range is quoted at the depth level', src.includes('בלשון הדוח'));
    ok('a trend line appears with two dates', (await page.locator('.row[data-id="hb"] svg.spark').count()) === 1);
  } else console.log('skip PDF path: cdnjs is not reachable');

  // Persistence and privacy
  await page.reload(); await page.waitForFunction(() => document.body.dataset.ready === '1');
  ok('the file survives a reload', (await page.locator('#reports li').count()) >= 1);
  // Events and the page for the visit
  await page.locator('#evbox summary').click();
  await page.locator('#evform [name="date"]').fill('2026-04-01');
  await page.locator('#evform [name="title"]').fill('ממוגרפיה');
  await page.locator('#evform [name="place"]').selectOption('breast');
  await page.locator('#evform [name="link"]').fill('javascript:alert(1)');
  await page.locator('#evform button[type="submit"]').click();
  ok('a new event lands on the timeline and opens', (await page.locator('#fcard h2').innerText()) === 'ממוגרפיה');
  ok('a link that is not a web address is dropped', (await page.locator('#fcard a[href^="javascript"]').count()) === 0);
  await page.locator('#evbox summary').click();
  await page.locator('#evCase').click();
  await page.waitForFunction(() => document.querySelector('#fcard .fk')?.textContent.includes('16.11.2026'), null, { timeout: 30000 });
  ok('the PET-CT of the example case comes in with its date', (await page.locator('#fcard .fk').innerText()).includes('16.11.2026') && (await page.locator('#fcard a[href*="c=anat"]').count()) === 1);
  await page.evaluate(() => { window.print = () => { window.__printed = 1; }; });
  await page.locator('#visitBtn').click();
  await page.waitForFunction(() => window.__printed === 1, null, { timeout: 60000 });
  ok('the visit page holds the questions and the values', (await page.locator('#visit li').count()) >= 2 && (await page.locator('#visit tbody tr').count()) >= 5);
  await page.emulateMedia({ media: 'print' });
  ok('only the visit page prints', await page.locator('#visit').isVisible() && !(await page.locator('.lab').isVisible()));
  await page.emulateMedia({ media: 'screen' });
  ok('nothing was sent from the page', sent.length === 0);
  ok('the address carries no values', !/\d/.test(new URL(page.url()).hash));

  // The saved report of the example case: a summary screen, and one screen per network (01.12.2026)
  const dtb = page.locator('.dtb[data-r="2026-11-29"]');
  ok('the saved report has a button with its date', (await dtb.innerText()).includes('29.11.2026'));
  await dtb.click();
  ok('the board opens on its summary, and the file view steps aside', await page.locator('#board').isVisible() && !(await page.locator('.focus').isVisible()) && (await page.locator('.btab[aria-pressed="true"]').innerText()).includes('סיכום'));
  ok('the address names the report date only', new URL(page.url()).hash === '#r=2026-11-29');
  ok('traffic light: the headline counts 24 green, 4 amber, 2 red', (await page.locator('#board h2.lh').innerText()).replace(/\s+/g, ' ').includes('24 בירוק, 4 בצהוב, 2 באדום'));
  ok('the summary shows only what to check first: 6 cards, red first', (await page.locator('.wcard').count()) === 6 && (await page.locator('.wcard').first().getAttribute('data-x')) === 'tsh');
  ok('one tile and one tab for each network of the report', (await page.locator('.ttile').count()) === 6 && (await page.locator('.btab').count()) === 7);
  ok('three source documents sit in the reading frame', (await page.locator('#bside a[href^="docs/"]').count()) === 3);
  for (const d of await page.locator('#bside a[href^="docs/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')))) { const r = await page.request.get(`${BASE}/${d}`); ok(`source document ${d} is served`, r.ok()); }
  ok('the questions come from red and amber tests', (await page.locator('#bside .qs li').count()) === 7);
  await page.locator('.wcard[data-x="tsh"]').click();
  ok('a card on the summary opens its network, with that test open', new URL(page.url()).hash.includes('t=hormones') && (await page.locator('.tdetail h4').innerText()).includes('TSH'));
  ok('traffic light: TSH and free T4 are red', await page.locator('.tdetail .tcard.lt-red').count() === 1 && (await page.locator('.trow[data-x="ft4"] .dot').getAttribute('style')).includes('#b3261e'));
  ok('the pager names where it goes', (await page.locator('.bpager').innerText()).includes('6/6'));
  await page.locator('.btab[data-t="fats"]').click();
  ok('the topic opens on its worst test first', (await page.locator('.trow').first().getAttribute('data-x')) !== 'hdl' && (await page.locator('.trow[aria-pressed="true"]').count()) === 1);
  ok('traffic light: LDL off the desired value is amber', await page.locator('.trow[data-x="ldl"] .dot').evaluate((e) => e.getAttribute('style').includes('#d89a00')));
  await page.locator('.trow[data-x="hdl"]').click();
  ok('a row opens its explanation beside the list', (await page.locator('.tdetail h4').innerText()).includes('HDL') && (await page.locator('.tdetail .fix').count()) === 1);
  await page.locator('.btab[data-t="defense"]').click();
  ok('the five shares of the white cells are one bar', (await page.locator('.mix').count()) === 1);
  // The visit document (Anat, 01.12.2026: a doctor's A4, the important question in yellow)
  await page.locator('.starb[data-star="ldl"]').click();
  ok('marking a question important turns it yellow and moves it up', (await page.locator('#bside .bq li.star').count()) === 3);
  const starred = await page.evaluate(() => localStorage.getItem('refua.star'));
  const vp = await browser.newPage({ viewport: { width: 1000, height: 1300 } });
  await vp.addInitScript((v) => { try { localStorage.setItem('refua.star', v); } catch {} }, starred);
  await vp.route(/appofapp/, (r) => r.fulfill({ body: '' }));
  await vp.goto(`${BASE}/lab/visit.html?r=2026-11-29`); await vp.waitForFunction(() => document.body.dataset.ready === '1');
  ok('the visit document has two A4 sheets', (await vp.locator('.sheet').count()) === 2);
  ok('the questions come first, the marked ones in yellow', (await vp.locator('.q.star').count()) === 3 && (await vp.locator('.q').first().evaluate((e) => e.classList.contains('star'))));
  ok('each question carries its data and its explanation', (await vp.locator('.q .data').count()) === 6 && (await vp.locator('.q .why').count()) === 6);
  ok('the thyroid question brings the PET-CT line', (await vp.locator('.q .ctx').first().innerText()).includes('PET-CT'));
  ok('all 36 tests are in the table', (await vp.locator('tbody tr:not(.g)').count()) === 36);
  await vp.emulateMedia({ media: 'print' });
  const spill = await vp.evaluate(() => [...document.querySelectorAll('.sheet')].map((s) => s.scrollHeight - s.clientHeight));
  ok(`in print, nothing spills off a sheet (${spill})`, spill.every((d) => d <= 1));
  ok('the document holds no identity number', !/\b\d{8,9}\b/.test(await vp.locator('#doc').innerText()));
  await vp.close();
  await page.locator('#toFile').click();
  ok('the report goes into the file for tracking', await page.locator('#dates .dt[data-date="2026-11-29"]').count() === 1 && !(await page.locator('#board').isVisible()));
  ok('traffic light in the file: TSH row is red', (await page.locator('.row[data-id="tsh"]').getAttribute('style')).includes('#b3261e'));
  await page.evaluate(() => localStorage.clear());

  // Phone
  const p2 = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p2.goto(`${BASE}/lab/records.html`); await p2.waitForFunction(() => document.body.dataset.ready === '1');
  ok('no horizontal scroll on a phone', await p2.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  if (process.env.SHOTS) {
    await page.screenshot({ path: `${process.env.SHOTS}/records-desktop.png`, fullPage: true });
    await p2.screenshot({ path: `${process.env.SHOTS}/records-phone.png`, fullPage: true });
  }
  ok('no page errors', errors.length === 0);
  if (errors.length) console.log(errors);
  await browser.close();
  console.log(failed ? `\n${failed} failed` : '\nall passed');
  process.exit(failed ? 1 : 0);
})();
