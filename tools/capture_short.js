// 宣伝ショート用：事例IVの準備運動で2問正解し、「CVP分析」の c4-027 で会心の一撃 → 次も正解して撃破、までを連続コマで撮る。
// 使い方: tools/serve.sh のあと  NODE_PATH=$(npm root -g) node tools/capture_short.js <出力フォルダ>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../app/assets');
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const TARGET = 'c4-027';
const Q = JSON.parse(fs.readFileSync(`${A}/questions/c4.json`));
const src = fs.readFileSync(path.join(__dirname, 'cap.js'), 'utf8');
// 途中まで進めたセーブは cap.js と同じものを使う
const save = new Function('require', '__dirname', 'process', src.split('(async () => {')[0] + '; return save;')(require, __dirname, { env: { OUT } });
const d = n => { const x = new Date(Date.now() - n * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
// 出題は「未習熟が先」。準備運動（経営分析）は4択だけ、CVP分析は TARGET だけを未習熟にして、出る問題を決める
for (const q of Q) {
  const open = q.id === TARGET || (q.topic === '経営分析' && q.type === 'mc4');
  if (open) { delete save.md[q.id]; delete save.stats[q.id]; }
  else if (['CVP分析', '経営分析'].includes(q.topic)) { save.stats[q.id] = [3, 3]; save.md[q.id] = [d(9), d(4)]; }
}

const labels = p => p.$$eval('flt-semantics', els => els.map(e => (e.getAttribute('aria-label') || e.textContent || '').trim()));
async function click(p, pred) {
  let best = null;
  for (const el of await p.$$('flt-semantics')) {
    const t = ((await el.getAttribute('aria-label')) || (await el.textContent()) || '').trim();
    if (pred(t)) { const bb = await el.boundingBox(); if (bb && (!best || bb.width * bb.height < best.width * best.height)) best = bb; }
  }
  if (best) await p.mouse.click(best.x + best.width / 2, best.y + best.height / 2);
  return best;
}
module.exports = { save, labels, click, Q, TARGET, OUT, chromium };
if (require.main === module) (async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 2.25 }); // 990×2151
  await p.goto('http://localhost:8765/?slowfx=0');
  await p.evaluate(s => { localStorage.clear(); localStorage.setItem('flutter.save_v1', JSON.stringify(JSON.stringify(s))); }, save);
  await p.goto('http://localhost:8765/?slowfx=1'); await p.waitForTimeout(5000);
  await p.evaluate(() => { const e = document.querySelector('flt-semantics-placeholder'); if (e) e.click(); });
  await p.waitForTimeout(1000);
  const shot = n => p.screenshot({ path: `${OUT}/${n}.png` });
  const burst = async (name, ms) => { // 連続コマ（slowfx=1 で演出は6倍ゆっくり）
    const t0 = Date.now(), ts = [];
    while (Date.now() - t0 < ms) { ts.push(Date.now() - t0); await shot(`${name}_${String(ts.length - 1).padStart(3, '0')}`); }
    fs.writeFileSync(`${OUT}/${name}.json`, JSON.stringify(ts)); console.log(name, ts.length, 'frames');
  };
  const current = async topic => { const ls = await labels(p); return Q.find(q => q.topic === topic && q.type === 'mc4' && q.choices.every(c => ls.some(t => t.endsWith('．' + c)))); };
  const answer = async topic => { const q = await current(topic); console.log(topic, q && q.id); if (!q) { await shot('error'); process.exit(1); } await click(p, t => t.endsWith('．' + q.choices[q.answer])); };
  const next = () => click(p, t => t.includes('つぎの問題へ') || t.includes('宝箱'));
  await p.mouse.click(165, 927); await p.waitForTimeout(4000);
  await shot('world');
  await click(p, t => t.startsWith('財宝の塔')); await p.waitForTimeout(4000);
  await p.mouse.click(220, 748); await p.waitForTimeout(4000);       // 1番「経営分析」
  await answer('経営分析'); await p.waitForTimeout(5000); await next(); await p.waitForTimeout(3000);
  await answer('経営分析'); await p.waitForTimeout(5000);
  await p.mouse.click(28, 28); await p.waitForTimeout(4000);         // 左上の「戻る」
  await shot('dungeon');
  await p.mouse.click(324, 661); await burst('enter', 5000);         // 2番「CVP分析」
  if ((await current('CVP分析') || {}).id !== TARGET) { await shot('error'); console.log('別の問題が出た'); process.exit(1); }
  await shot('question');
  await answer('CVP分析'); await burst('crit', 9000);
  await shot('answered');
  await next(); await p.waitForTimeout(3000);
  await b.close();
})();
