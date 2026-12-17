// 受入テスト用に画面を操作して撮る。使い方: NODE_PATH=$(npm root -g) node tools/drive.js <名前> '<セーブJSON または null>' '<操作JSON>'
// actions: [["c",x,y],["w",ms],["s","label"],["scroll",dy]]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const [name, saveJ, actJ] = process.argv.slice(2);
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
  await pg.addInitScript(() => { let x = 12345; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; });
  pg.on('pageerror', e => console.log('ERR', e.message));
  pg.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await pg.goto('http://localhost:8765/');
  await pg.evaluate(() => localStorage.clear());
  const save = JSON.parse(saveJ);
  if (save) await pg.evaluate(s => localStorage.setItem('flutter.save_v1', JSON.stringify(JSON.stringify(s))), save);
  await pg.reload(); await pg.waitForTimeout(4000);
  let n = 0;
  for (const a of JSON.parse(actJ)) {
    if (a[0] === 'c') { await pg.mouse.click(a[1], a[2]); await pg.waitForTimeout(a[3] || 900); }
    else if (a[0] === 'w') await pg.waitForTimeout(a[1]);
    else if (a[0] === 'scroll') { await pg.mouse.move(195, 400); await pg.mouse.wheel(0, a[1]); await pg.waitForTimeout(700); }
    else if (a[0] === 's') { await pg.screenshot({ path: `${OUT}/${name}_${String(n++).padStart(2,'0')}_${a[1]}.png` }); }
  }
  const st = await pg.evaluate(() => localStorage.getItem('flutter.save_v1'));
  if (st) { const j = JSON.parse(JSON.parse(st)); console.log('SAVE', JSON.stringify({tut: j.tut, exA: j.exA, ex: j.ex, ss: j.ss, onb: j.onb})); }
  await b.close();
})();
