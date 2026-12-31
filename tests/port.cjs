const { chromium } = require('playwright-core'),
  { pathToFileURL } = require('url'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    const p = await b.newPage({ hasTouch: true, reducedMotion: 'reduce', acceptDownloads: true });
    let errors = [];
    p.on('pageerror', (e) => {
      console.log(e);
      errors.push(e.message);
    });
    p.setDefaultTimeout(4500);
    const tap = (id) => p.locator('#' + id).tap();
    const shot = async (name, width = 390, height = 844) => {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(170);
      await p.waitForFunction(() => document.getElementById('play').textContent.length > 1);
      assert(
        await p.evaluate(() => {
          const r = document.getElementById('play').getBoundingClientRect();
          return r.bottom <= innerHeight && r.right <= innerWidth;
        }),
      );
    };
    await p.goto(pathToFileURL(require('path').join(__dirname, '../index.html')).href, {
      timeout: 30000,
    });
    await p.waitForFunction(() => document.getElementById('play').textContent.length > 1);
    await p.evaluate(() => document.fonts.ready);
    await shot('desk', 1366, 768);
    await shot('land', 740, 360);
    await shot('small', 320, 568);
    await shot('mobile');
    await tap('gift');
    await tap('collect');
    await tap('close');
    await tap('play');
    async function marker() {
      const [x, y] = await p.evaluate(() => {
        let b = sea.getBoundingClientRect(),
          v = target();
        return [b.x + (v.x / 540) * b.width, b.y + (v.y / 720) * b.height];
      });
      await p.touchscreen.tap(x, y);
      await p.waitForFunction(() => !anim);
    }
    await marker();
    await tap('pause');
    await tap('home');
    await p.reload();
    await tap('play');
    assert(await p.evaluate(() => !!first));
    await marker();
    await p.waitForSelector('#next');
    await shot('pay');
    await tap('home');
    await tap('jobs');
    await p.locator('[data-task="first"]').tap();
    await tap('close');
    assert.equal(await p.evaluate(() => port.balance), 200);
    await tap('yard');
    await p.locator('[data-hull="1"]').tap();
    await shot('shop');
    await tap('buy');
    await tap('close');
    await p.reload();
    assert.deepEqual(await p.evaluate(() => [port.balance, port.ship, log.unlocked]), [100, 1, 2]);
    await tap('gift');
    assert(await p.locator('#collect').isDisabled());
    await tap('close');
    await tap('settings');
    let download = p.waitForEvent('download');
    await tap('export');
    let file = await (await download).path();
    await p.locator('#file').setInputFiles(file);
    await tap('restore');
    await p.waitForLoadState('load');
    await p.waitForSelector('#flagship img');
    assert.equal(await p.evaluate(() => port.ship), 1);
    await tap('modes');
    await tap('voyage');
    await tap('back');
    await tap('pause');
    await tap('home');
    await tap('modes');
    await tap('daily');
    await tap('back');
    await tap('pause');
    await tap('home');
    await p.reload();
    await tap('play');
    assert.deepEqual(await p.evaluate(() => [g.mode, log.sails.voyage.g.mode, log.story.stage]), [
      'daily',
      'voyage',
      2,
    ]);
    await tap('pause');
    await tap('home');
    await p.evaluate(() => {
      const old = {
        campaign: true,
        medals: Object.fromEntries(Array.from({ length: 15 }, (_, i) => [i + 1, 3])),
        run: W.story(15),
        unlocked: 15,
      };
      localStorage.setItem(key, JSON.stringify(old));
    });
    await p.reload();
    await shot('full');
    assert.equal(await p.evaluate(() => port.balance), 1465);

    await p.evaluate(() => {
      port.bounty = { day: date(), stage: 1, done: false, paid: false };
      saveLog();
    });
    await tap('jobs');
    await tap('bounty');
    await marker();
    await marker();
    await tap('home');
    await tap('jobs');
    await tap('bounty');
    assert(await p.locator('#bounty').isDisabled());
    await tap('close');
    await p.reload();
    assert.equal(await p.evaluate(() => port.balance), 1535);
    await p.keyboard.press('Enter');
    await p.waitForSelector('#sea');
    assert.deepEqual(errors, []);
    console.log(
      'Home, gifts, half-turn restore, claim, shop, backup, independent slots, migration passed',
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
