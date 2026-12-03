// YouTubeショート用：指定科目でバトルし、3問目の4択（会心の一撃）の出題画面と演出のコマを撮る
// 使い方（撮影フォルダに seed.json を置き、このファイルをそこへコピーして実行）: node capture.js <科目ID> <チップのx座標>
const { chromium } = require('playwright');
const fs = require('fs');
const DIR = __dirname + '/';
const subj = process.argv[2];
const chipX = Number(process.argv[3]);
const seed = fs.readFileSync(DIR + 'seed.json', 'utf8').trim();
const Q = JSON.parse(fs.readFileSync(`/home/user/first/app/assets/questions/${subj}.json`, 'utf8'));
const OUT = DIR + subj + '/';
fs.mkdirSync(OUT, { recursive: true });

async function labels(p) {
  return p.$$eval('flt-semantics', els => els.map(e => (e.getAttribute('aria-label') || e.textContent || '').trim()));
}
async function clickLabel(p, pred) {
  let best = null;
  for (const el of await p.$$('flt-semantics')) {
    const t = ((await el.getAttribute('aria-label')) || (await el.textContent()) || '').trim();
    if (pred(t)) { const bb = await el.boundingBox(); if (bb && (!best || bb.width * bb.height < best.width * best.height)) best = bb; }
  }
  if (best) await p.mouse.click(best.x + best.width / 2, best.y + best.height / 2);
  return !!best;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3 });
  await p.addInitScript(s => { try { localStorage.setItem('flutter.save_v1', s); } catch (e) {} }, seed);
  await p.goto('http://localhost:8765/?slowfx=1');
  await p.waitForTimeout(8000);
  await p.evaluate(() => { const e = document.querySelector('flt-semantics-placeholder'); if (e) e.click(); });
  await p.waitForTimeout(1500);
  await p.mouse.click(132, 930); await p.waitForTimeout(4000);   // バトルタブ
  await p.mouse.click(chipX, 29); await p.waitForTimeout(4000);  // 科目
  let streak = 0;
  for (let k = 0; k < 15; k++) {
    const texts = await labels(p);
    const q = Q.find(q => texts.some(t => t.includes(q.question.slice(0, 16))));
    if (!q) { console.log('question not found'); break; }
    const final = streak >= 2 && q.type === 'mc4';
    if (final) await p.screenshot({ path: OUT + 'question.png' });
    const ans = q.choices[q.answer];
    const ok = q.type === 'mc4' ? await clickLabel(p, t => t.endsWith('．' + ans)) : await clickLabel(p, t => t === ans);
    if (!ok) { console.log('choice not found', q.id); break; }
    streak++;
    if (final) {
      const t0 = Date.now(); const times = [];
      for (let n = 0; n < 26; n++) { await p.screenshot({ path: OUT + `fx_${String(n).padStart(2, '0')}.png` }); times.push(Date.now() - t0); }
      await p.waitForTimeout(3000);
      await p.screenshot({ path: OUT + 'answered.png' });
      fs.writeFileSync(OUT + 'meta.json', JSON.stringify({ id: q.id, times, q }, null, 1));
      console.log('captured', subj, q.id, 'frames', times.length, 'real ms', times[times.length - 1]);
      break;
    }
    await p.waitForTimeout(4000);
    const chest = (await labels(p)).some(t => t.includes('宝箱'));
    await clickLabel(p, t => t.includes('つぎの問題へ') || t.includes('宝箱'));
    await p.waitForTimeout(chest ? 20000 : 4000);
  }
  await b.close();
})();
