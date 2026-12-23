// 宣伝ショート用：拠点と「復習の塔」の画面を撮る。使い方は capture_short.js と同じ
const { save, labels, click, chromium, OUT } = require('./capture_short.js');
(async () => {
  save.rev = ['c4-027', 'fin-066', 'eco-089', 'mgt-022', 'ops-035'].map((q, i) => ({ q, s: i % 3, d: new Date(Date.now() - 864e5).toISOString().slice(0, 10) + 'T00:00:00.000' }));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 2.25 });
  await p.goto('http://localhost:8765/?slowfx=0');
  await p.evaluate(s => { localStorage.clear(); localStorage.setItem('flutter.save_v1', JSON.stringify(JSON.stringify(s))); }, save);
  await p.reload(); await p.waitForTimeout(4000);
  await p.evaluate(() => { const e = document.querySelector('flt-semantics-placeholder'); if (e) e.click(); }); await p.waitForTimeout(800);
  await p.screenshot({ path: OUT + '/home.png' });
  for (let i = 0; i < 8; i++) { await p.mouse.move(220, 450); await p.mouse.wheel(0, 400); await p.waitForTimeout(400); }
  await p.screenshot({ path: OUT + '/home_tower.png' });
  console.log(await click(p, t => t.includes('のぼる') && t.length < 20)); await p.waitForTimeout(2500);
  await p.screenshot({ path: OUT + '/tower.png' }); await b.close();
})();
