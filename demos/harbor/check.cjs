// node demos/harbor/check.cjs [path/to/index.html]
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('../../.workbuddy/v5/node_modules/playwright');

const entry = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, 'index.html')));
const executablePath = process.env.CHROME_PATH || process.env.CHROME_BIN ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';

async function check(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(request.url() + ' ' + request.failure().errorText));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.setDefaultTimeout(3500);
  const find = s => page.locator(s);
  const tap = s => find(s).tap();
  const basket = j => '[data-basket="' + j + '"]';
  const boat = i => '[data-boat="' + i + '"] .cg-label';
  const load = async (j, i) => { await tap(basket(j)); await tap(boat(i)); };
  const dock = () => find('.cg-dock [data-basket]').count();
  async function chapter(name) {
    await find('#stage .' + name).waitFor();
    assert.ok(await find('#controls').isVisible());
    assert.ok(await page.evaluate(() => {
      const r = document.querySelector('#island').getBoundingClientRect();
      return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
    }), name + ' controls must fit on screen');
  }
  async function finish(count) {
    await find('#next').waitFor();
    assert.equal(await find('nav .cleared').count(), count);
    assert.ok(await find('#controls').isHidden());
    if (count === 3) assert.match(await find('#next').innerText(), /换一组/);
    await tap('#next');
  }
  // A real touchscreen swipe exercises pointer capture and hit testing.
  async function drag(from, to) {
    const cdp = await page.context().newCDPSession(page);
    const center = r => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
    const a = center(await find(from).boundingBox()), b = center(await find(to).boundingBox());
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [a]});
    for (let k = 1; k <= 5; k++) {
      const point = {x: a.x + (b.x - a.x) * k / 5, y: a.y + (b.y - a.y) * k / 5};
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [point]});
    }
    // Set the basket down deliberately. A fast fling suppresses the next tap in Chrome.
    await page.waitForTimeout(220);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await cdp.detach();
  }
  async function followHints(selector) {
    for (let step = 0; step < 16; step++) {
      if (await find('#next').isVisible()) return;
      await tap('#hint');
      // The last move may still be playing the victory animation.
      if (!await find(selector).count()) return find('#next').waitFor();
      await tap(selector);
      if (selector === '.cg-prompt') await tap('.cg-goal .cg-label');
    }
    assert.fail('Hint loop did not finish: ' + selector);
  }

  try {
    await page.goto(entry.href);
    await chapter('canal');
    const tile = '[data-canal="11"]';
    const orientation = () => find(tile).getAttribute('aria-label');
    const start = await orientation();
    await tap('#hint');
    assert.ok(await find(tile + '.canal-tip').isVisible());
    await tap(tile);
    const turned = await orientation();
    assert.notEqual(turned, start);
    await tap('[data-hop="1"]');
    await chapter('cargo');
    await tap('[data-hop="0"]');
    assert.equal(await orientation(), turned, 'Preserve the canal on navigation');
    await tap('#undo');
    assert.equal(await orientation(), start);
    await tap(tile);
    await tap('#reset');
    assert.equal(await orientation(), start);
    for (const j of [11, 12, 7, 3, 18]) await tap('[data-canal="' + j + '"]');
    await finish(1);

    await chapter('cargo');
    await drag(basket(0), boat(0));
    assert.equal(await dock(), 5);
    await tap('#undo');
    assert.equal(await dock(), 6);
    await load(0, 0);
    await load(1, 0);
    await load(3, 0);
    assert.equal(await dock(), 4, 'Reject a 13/12 load');
    assert.equal(await find(boat(0) + ' b').innerText(), '8');
    await tap(basket(0));
    assert.equal(await dock(), 5);
    await tap('#reset');
    assert.equal(await dock(), 6);
    for (const j of [0, 1, 4]) await load(j, 0);
    for (const j of [2, 3, 5]) await load(j, 1);
    await finish(2);

    await chapter('beacon');
    for (const j of [1, 2, 4, 5]) await tap('[data-mirror="' + j + '"]');
    await finish(3);
    console.log('PASS 1: touch, drag, undo, reset, navigation, overload, all three chapters');

    for (const [width, height] of [[800, 1200], [1200, 800], [390, 844]]) {
      await page.setViewportSize({width, height});
      assert.equal(await find('nav .cleared').count(), 0);
      await chapter('canal');
      await followHints('.canal-tip');
      await finish(1);
      await chapter('cargo');
      assert.equal(await dock(), 6);
      await followHints('.cg-prompt');
      await finish(2);
      await chapter('beacon');
      await followHints('.bc-tip');
      await finish(3);
      console.log('PASS hints and replay at ' + width + 'x' + height);
    }
    assert.deepEqual(errors, []);
  } catch (error) {
    console.error('Stage:', await find('body').getAttribute('data-chapter'), 'Browser errors:', errors);
    throw error;
  }
}

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    const page = await browser.newPage({viewport: {width: 1200, height: 800}, isMobile: true, hasTouch: true});
    await check(page);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
