// Records a vertical (1080x1920) Instagram Reel of a real Engage meeting. The panels are the real app,
// scaled 2x inside a tutorial stage. Four more attendees join in the background so numbers are alive.
process.on('unhandledRejection', (e) => console.log('unhandled', e?.message));
import pw from '/opt/node-tools/node_modules/playwright/index.js';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const { chromium } = pw;
const B = process.env.BASE ?? 'http://localhost:3100';
const DIR = new URL('.', import.meta.url).pathname;
const OUT = process.argv[2] ?? `${DIR}/rawR.mp4`;
const FPS = 30;
const SCALE = 2;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ---------- recorder: CDP screencast -> constant frame rate -> ffmpeg ----------
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
let latest = null, emitted = 0, started = 0, pausedAt = 0, pausedTotal = 0, recording = false;
const tick = setInterval(() => {
  if (!recording || !latest) return;
  const target = Math.floor((Date.now() - started - pausedTotal) / (1000 / FPS));
  while (emitted < target) { ff.stdin.write(latest); emitted += 1; }
}, 8);
const pause = () => { recording = false; pausedAt = Date.now(); };
const resume = () => { pausedTotal += Date.now() - pausedAt; recording = true; };
const marks = [];
const mark = (n) => { marks.push({ n, t: +(emitted / FPS).toFixed(2) }); log('mark', n, (emitted / FPS).toFixed(1)); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 } });
await ctx.route(`${B}/__stageR`, (r) => r.fulfill({ contentType: 'text/html', body: fs.readFileSync(`${DIR}/stageR.html`, 'utf8') }));
const page = await ctx.newPage();
await page.goto(`${B}/__stageR`);
await page.waitForTimeout(600);
const cdp = await ctx.newCDPSession(page);
cdp.on('Page.screencastFrame', async (f) => {
  latest = Buffer.from(f.data, 'base64');
  try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch { /* closing */ }
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: 1080, maxHeight: 1920, everyNthFrame: 1 });
await page.evaluate(() => document.body.style.setProperty('--n', '1'));
await sleep(300);

// ---------- helpers ----------
const st = (fn, arg) => page.evaluate(fn, arg);
const cap = (t, s) => st(([t, s]) => cap(t, s), [t, s]);
const host = page.frameLocator('#fh');
const part = page.frameLocator('#fp');

// Position of an element inside a scaled iframe, in page coordinates.
async function pos(loc, fid) {
  const r = await loc.evaluate((el) => { el.scrollIntoView({ block: 'center' }); const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
  await sleep(180);
  const f = await page.evaluate((id) => { const b = document.getElementById(id).getBoundingClientRect(); return { x: b.x, y: b.y }; }, fid);
  return [f.x + (r.x + Math.min(r.w / 2, 90)) * SCALE, f.y + (r.y + r.h / 2) * SCALE];
}
async function tap(loc, fid, { after = 350 } = {}) {
  loc = loc.first();
  const [x, y] = await pos(loc, fid);
  await st(([x, y]) => moveTap(x, y), [x, y]);
  await sleep(420);
  await st(([x, y]) => ripple(x, y), [x, y]);
  await loc.click();
  await sleep(after);
}
async function choose(loc, fid, value) {
  loc = loc.first();
  const [x, y] = await pos(loc, fid);
  await st(([x, y]) => moveTap(x, y), [x, y]);
  await sleep(420);
  await st(([x, y]) => ripple(x, y), [x, y]);
  await loc.selectOption(value);
  await sleep(350);
}
const tool = (v) => choose(host.locator('#feature'), 'fh', v);

async function attendee(code, name) {
  const c = await browser.newContext({ viewport: { width: 430, height: 800 } });
  const p = await c.newPage();
  await p.goto(`${B}/j/${code}?embed=1&name=${encodeURIComponent(name)}`);
  return p;
}
const answer = async (p, idx, delay = 0) => {
  await sleep(delay);
  const b = p.locator(`[data-answer="${idx}"]`).first();
  try { await b.waitFor({ timeout: 15000 }); await b.click(); } catch (e) { log('answer failed', idx, e.message.slice(0, 60)); }
};
async function playColours(p, { delays, miss = [], screen = false }) {
  for (let round = 0; round < delays.length; round += 1) {
    const choices = p.locator('[data-game-choice]:not([disabled])');
    try { await choices.first().waitFor({ timeout: 20000 }); } catch { return; }
    const text = await p.locator('#moment').innerText();
    const want = (text.match(/Tap\s+([A-Z]+)/) ?? [])[1] ?? '';
    await sleep(delays[round]);
    const n = await choices.count();
    let pick = 0;
    for (let i = 0; i < n; i += 1) {
      const label = ((await choices.nth(i).getAttribute('aria-label')) ?? '').toUpperCase();
      if ((label === want) !== miss.includes(round)) { pick = i; break; }
    }
    const b = choices.nth(pick);
    if (screen) await tap(b, 'fp', { after: 150 }); else await b.click().catch(() => {});
    await p.locator('[data-game-choice]:not([disabled])').first().waitFor({ state: 'detached', timeout: 20000 }).catch(() => {});
    await sleep(300);
  }
}

// =====================================================================================
log('meeting');
const m = await (await fetch(`${B}/api/meetings`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ title: 'Weekly team sync', platform: 'meet', expected: 6, agenda: 'Welcome, 5\nUpdates, 20\nWrap up, 5' }),
})).json();
await st(([c, t]) => {
  document.getElementById('fh').src = `/h/${c}?embed=1&tool=ask#t=${t}`;
  document.getElementById('fp').src = `/j/${c}?embed=1&name=${encodeURIComponent('Mei Chen')}`;
}, [m.code, m.hostToken]);
const bg = {};
for (const n of ['Tom Becker', 'Aisha Khan', 'Lena Fischer', 'Arjun Rao']) bg[n] = await attendee(m.code, n);
const bgJoined = Date.now();

await sleep(2200);
started = Date.now(); recording = true;

// ---- hook ----
mark('hook1');
await sleep(1550);
await cap('The room: <span class="g dots"><span>●</span><span>●</span><span>●</span></span>', 'Cameras off. Nobody speaks first.');
mark('hook2');
await sleep(1700);
await cap('Fix the silence <span class="g">in one tap.</span>', 'Engage, inside Google Meet™');
mark('hook3');
await sleep(1500);

// ---- beat 1: ask the room ----
await st(() => { show('host', 'HOST VIEW'); });
await cap('Pick a question.', 'Ready-made, or write your own.');
mark('b1');
await sleep(700);
await choose(host.locator('#f-library'), 'fh', { label: 'Is the pace of this meeting right?' });
await sleep(300);
await cap('Tap <span class="g">Launch.</span>', 'It fills every panel at once.');
await tap(host.locator('#f-submit'), 'fh', { after: 500 });
mark('b1launch');
await st(() => show('part', 'PARTICIPANT VIEW'));
await cap('Everyone answers <span class="g">in one tap.</span>', 'No account. Back to the call straight after.');
await sleep(700);
answer(bg['Tom Becker'], 1, 500); answer(bg['Aisha Khan'], 1, 1100);
await tap(part.locator('[data-answer="1"]'), 'fp', { after: 700 });
mark('b1answered');
await st(() => show('host', 'HOST VIEW'));
await cap('Results appear <span class="g">live.</span>', 'Answers are never tied to names.');
await sleep(500);
await host.locator('#moment-card').evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {});
await sleep(2300);
mark('b1results');

// ---- beat 2: one-minute game ----
await host.getByRole('button', { name: 'Close and show results' }).first().click().catch(() => log('no close button'));
await sleep(400);
await tool('games');
await cap('Energy dipping? <span class="g">Play a game.</span>', 'One minute. Everyone at once.');
await tap(host.locator('[data-game-kind="colors"]'), 'fh', { after: 250 });
await choose(host.locator('#game-rounds'), 'fh', '3');
await choose(host.locator('#game-seconds'), 'fh', '5');
await tap(host.locator('#game-start'), 'fh', { after: 300 });
mark('b2start');
await st(() => show('part', 'PARTICIPANT VIEW'));
await cap('Scores stay <span class="g">private.</span>', 'Nobody is ranked.');
const fMei = await (await page.locator('#fp').elementHandle()).contentFrame();
const bgGames = [
  playColours(bg['Tom Becker'], { delays: [500, 900, 600] }),
  playColours(bg['Aisha Khan'], { delays: [900, 700, 1100], miss: [1] }),
];
await playColours(fMei, { delays: [250, 250], screen: true });
mark('b2played');
await sleep(600);
await Promise.allSettled(bgGames);

// ---- wait until the quiet list has real data (paused out of the video) ----
await st(() => show('host', 'HOST VIEW'));
pause();
log('waiting for quiet threshold', Math.round((Date.now() - bgJoined) / 1000), 's since join');
await tool('people');
await host.locator('#quiet-after').selectOption('3');
await sleep(Math.max(0, 190_000 - (Date.now() - bgJoined)));
resume();

// ---- beat 3: who has gone quiet ----
await cap('See when the room <span class="g">goes quiet.</span>', 'Only the host sees this. Everyone is told before they join.');
mark('b3');
await sleep(500);
await host.locator('[data-person]').first().evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {});
await sleep(1200);
const [px, py] = await pos(host.locator('[data-person]').first(), 'fh');
await st(([x, y]) => moveTap(x, y), [px, py]);
await sleep(2800);
await st(() => hideTap());
mark('b3end');

// ---- end card ----
await st(() => { showStage(false); hideChip(); endCard(true); });
mark('end');
await sleep(4200);
mark('done');

recording = false;
clearInterval(tick);
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
await browser.close();
fs.writeFileSync(`${DIR}/marksR.json`, JSON.stringify(marks, null, 1));
log('done', emitted, 'frames', (emitted / FPS).toFixed(1), 's');
