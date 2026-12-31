// Clicks through every section in a real browser.  Usage: node tests/e2e.js [page]
const { chromium } = require('playwright'), a = require('assert'), path = require('path');
const url = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '../index.html'));
const errs = [];
const open = async (b, at = '2027-01-06T18:42:00-05:00') => { const c = await b.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'America/New_York' }), p = await c.newPage(); p.setDefaultTimeout(6000); await p.emulateMedia({ reducedMotion: 'reduce' }); await p.clock.install({ time: new Date(at) }); p.on('pageerror', e => errs.push(e.message)); await p.goto(url); return p; };
const enter = async (p, mode = 'eg') => { await p.fill('[name=name]', 'Ada'); await p.selectOption('[name=mode]', mode); await p.click('#dlg .mint'); };
const st = p => p.evaluate(() => JSON.parse(localStorage.planner2027)), go = (p, h) => p.click(`#nav a[href="#${h}"]`), t = (p, q) => p.textContent(q);
const T = {
  async today(p) {
    await enter(p); a.match(await t(p, 'h1'), /Good evening, Ada/);
    await p.fill('#say', 'gym at 8, dentist friday 9:30am, drank 16 oz'); await p.click('.quick .white'); a.match(await t(p, '.tasks'), /Gym/); a.equal(await t(p, '.water .num'), '56');
    a.ok((await st(p)).tasks.some(x => x.title === 'Dentist' && x.date === '2027-01-08' && x.time === '09:30'));
    await p.click('#toast [data-a=undo]'); a.equal(await t(p, '.water .num'), '40'); a.doesNotMatch(await t(p, '.tasks'), /Gym/);
    await p.click('.tasks .row:last-child .tick'); a.match(await t(p, '.tasks header'), /3 of 3/);
    await p.click('.pill:last-child'); a.match(await t(p, '.supp header'), /4 of 4 · 9 days/);
    await p.click('[aria-label="Add 10 pages"]'); a.match(await t(p, '.read'), /152 of 254/);
    await p.click('[aria-label="Add 24 oz"]'); a.equal(await t(p, '.water .num'), '64'); await p.click('[data-a=unwater]'); a.equal(await t(p, '.water .num'), '40');
    await p.click('.habs .row:nth-child(4) .tick'); a.match(await t(p, '.habs .row:nth-child(4)'), /22/);
    await p.click('.strip button:nth-child(3)'); a.match(await t(p, 'h1'), /Friday/); a.ok(await p.isDisabled('.pill')); await p.click('.date .link');
    await p.hover('.tasks'); await p.click('[data-a=addTask]'); await p.click('#dlg .mint'); a.match(await t(p, '.err'), /Fill in/); await p.fill('[name=title]', '<b>x</b>'); await p.selectOption('[name=rep]', 'day'); await p.click('#dlg .mint');
    a.equal(await p.locator('.tasks b').count(), 0); await p.reload(); a.match(await t(p, '.tasks'), /<b>x<\/b>/); a.match(await t(p, '.read'), /152/);
  },
  async week(p) {
    await enter(p); await go(p, 'week'); await p.dragAndDrop('.col.on .ev:has-text("Dinner")', '.col:last-child'); a.match(await t(p, '.col:last-child'), /Dinner with Dad/);
    await p.click('[aria-label="Next week"]'); a.match(await t(p, 'h1'), /January 10 to 16/); await p.click('[data-a=tab][data-v=month]'); await p.click('.months button:nth-child(7)'); a.match(await t(p, 'h1'), /July 2027/); a.equal(await p.locator('.days button').count(), 35);
    await p.click('.days button:has-text("15")'); a.match(await t(p, '.date'), /July 15/);
  },
  async goals_habits(p) {
    await enter(p); await go(p, 'goals'); await p.click('.goal:first-child [data-a=goalStep]'); a.match(await t(p, '.goal'), /10 of 24/); await p.click('[data-a=addGoal]'); await p.fill('[name=title]', 'Swim'); await p.fill('[name=target]', '10'); await p.click('#dlg .mint'); a.equal(await p.locator('.flag').count(), 5);
    await go(p, 'habits'); await p.click('[data-a=addHabit]'); await p.fill('[name=name]', 'Floss'); await p.click('#dlg .mint'); const row = p.locator('.hrow').last(); await row.locator('.cell').nth(5).click(); await row.locator('.cell').nth(4).click(); a.equal(await row.locator('.st').textContent(), '2'); a.ok(await row.locator('.cell').nth(6).isDisabled());
  },
  async workout(p) {
    await enter(p); await p.click('.gym [data-a=start]'); await p.locator('.set').nth(0).click(); a.match(await t(p, '#rest'), /Rest 1:/); await p.click('[data-v=back]'); await p.click('[data-a=finish]'); a.match(await t(p, '#rest'), /Finished/); await go(p, 'today'); a.match(await t(p, '.gym'), /1 of 14 sets done/);
    await go(p, 'workout'); await p.click('[data-a=addWorkout]'); await p.fill('[name=name]', 'Swim'); await p.fill('[name=ex]', 'Laps'); await p.click('#dlg .mint'); a.match(await t(p, '.err'), /sets and reps/); await p.fill('[name=ex]', 'Laps 4x10\nKick, 3 x 5 @ 20 lb'); await p.click('#dlg .mint'); await p.selectOption('#plan4', { label: 'Swim' }); a.equal((await st(p)).workouts.at(-1).ex[1].weight, 20);
  },
  async focus(p) {
    await enter(p); await p.click('[aria-label="25 minutes"]'); await p.click('.ring'); await p.clock.runFor(61e3); a.match(await t(p, '.ring em'), /2[34]:/); await p.click('.ring'); a.match(await t(p, '.ring'), /Paused/); await p.click('.ring'); await p.clock.fastForward(25 * 6e4); await p.clock.runFor(1000); await go(p, 'focus'); a.match(await t(p, '.focpage'), /25 min/);
  },
  async journal_settings(p) {
    await enter(p, 'new'); a.match(await t(p, '.tasks'), /Nothing planned/); await go(p, 'journal'); await p.click('.moods button:last-child'); await p.type('#jtext', 'hello "world"'); await p.click('[aria-label="Previous day"]'); a.equal(await p.inputValue('#jtext'), ''); await p.click('.past li button'); a.equal(await p.inputValue('#jtext'), 'hello "world"');
    await go(p, 'options'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=backup]')]), f = await d.path(); await p.selectOption('#set-unit', 'ml'); a.equal(await p.inputValue('#set-goal'), '1900'); await p.click('[data-a=wipe]'); await p.click('#dlg .mint'); a.deepEqual((await st(p)).journal, {});
    await p.setInputFiles('#restore', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') }); await p.waitForSelector('text=not a planner backup'); await p.setInputFiles('#restore', { name: 'b.json', mimeType: 'application/json', buffer: require('fs').readFileSync(f) }); await p.waitForSelector('text=Backup restored'); a.equal((await st(p)).set.unit, 'oz');
  },
  async midnight(p) { await enter(p); await p.clock.fastForward(6 * 36e5); await p.clock.runFor(1000); a.match(await t(p, '.date'), /Thursday, January 7/); a.match(await t(p, '.tasks'), /Bring 1 unfinished/); },
};
(async () => { const b = await chromium.launch(); let bad = 0; await Promise.all(Object.entries(T).map(async ([n, f]) => { try { await f(await open(b)); console.log('ok  ', n); } catch (e) { bad++; console.log('FAIL', n, e.message.split('\n').slice(0, 6).join(' | ')); } })); console.log(errs.length ? 'page errors: ' + errs.join('; ') : 'no page errors'); await b.close(); process.exit(bad || errs.length ? 1 : 0); })();
