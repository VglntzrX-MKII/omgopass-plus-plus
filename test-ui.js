// Browser checks. Needs Playwright: npm i --no-save playwright && npx playwright install chromium
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const url = 'file://' + __dirname + '/index.html';

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort()); // no outside network in tests
  await page.goto(url);
  const password = () => page.textContent('#password');
  const status = text => page.waitForFunction(t => document.getElementById('status').textContent.includes(t), text);

  assert.equal((await password()).length, 20, 'opens on Strong Login');
  await page.click('#copy');
  await status('Copied');
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await password());
  for (const [preset, shape] of [['memorable', /^[A-Z]/], ['passphrase', /^[a-z]+( [a-z]+){3}$/], ['unambiguous', /^.{16}$/],
    ['pin', /^\d{6}$/], ['apikey', /^[A-Za-z0-9]{32}$/], ['strong', /^.{20}$/]]) {
    await page.click(`[data-preset=${preset}]`);
    assert.match(await password(), shape, preset);
  }

  await page.click('summary');
  await page.fill('#length', '40');
  assert.equal((await password()).length, 40);
  // every length control: slider and number box stay in step
  for (const [mode, box, value] of [['random', 'length', 40], ['pronounceable', 'syllables', 7], ['advanced', 'advLength', 200]]) {
    await page.click(`[value=${mode}]`);
    await page.locator(`#${box}Range`).fill(String(value));
    assert.equal(await page.inputValue(`#${box}`), String(value), `${box} box follows slider`);
    const made = await password();
    assert.equal(box === 'syllables' ? made.split(/[-=~+]/).length : made.length, value, `${box} applied`);
    await page.fill(`#${box}`, '5');
    assert.equal(await page.inputValue(`#${box}Range`), '5', `${box} slider follows box`);
  }
  await page.fill('#pattern', 'x');
  assert.ok(await page.isDisabled('#advLengthRange'), 'slider off while a pattern is set');
  await page.fill('#pattern', 'ID_\\d{4}');
  assert.match(await password(), /^ID_\d{4}$/);
  await page.fill('#pattern', 'a{0}');
  assert.match(await password(), /empty password/);
  assert.ok(await page.isDisabled('#copy'));
  await page.fill('#pattern', 'ok\\d');
  await page.reload();
  await page.click('summary');
  await page.click('[value=advanced]');
  assert.equal(await page.inputValue('#pattern'), 'ok\\d', 'remembered');
  assert.ok(!(await page.evaluate(() => JSON.stringify(localStorage))).includes(await password()), 'password not stored');
  await page.click('#reset');
  assert.equal(await page.inputValue('#pattern'), '');

  await page.setViewportSize({ width: 320, height: 700 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, 'no sideways scroll');

  // Windows high contrast: buttons need an edge, and the selected preset must stand out.
  await page.emulateMedia({ forcedColors: 'active' });
  await page.click('[data-preset=pin]');
  const edge = selector => page.$eval(selector, e => parseFloat(getComputedStyle(e).borderTopWidth));
  assert.ok(await edge('[data-preset=strong]') > 0, 'button edge');
  assert.ok(await edge('[data-preset=pin]') > await edge('[data-preset=strong]'), 'selected preset');

  // execCommand fallback, then the message when even that fails
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); });
  await page.click('#copy');
  await status('Copied');
  await page.evaluate(() => { document.execCommand = () => false; });
  await page.click('#copy');
  await status('Could not copy');

  assert.deepEqual(errors, []);
  console.log('ui tests passed');
  await browser.close();
})().catch(error => { console.error(error.message); process.exit(1); });
