// 使い方: node render.js <URL> <出力フォルダ> <幅> <秒の並び(カンマ区切り) または 開始-終了@fps>  （連番 f_00000.jpg）
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [url, out, w, spec, part = '0/1'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  let ts; const m = spec.match(/^([\d.]+)-([\d.]+)@(\d+)$/); if (m) { ts = []; for (let i = Math.round(m[1] * m[3]); i < Math.round(m[2] * m[3]); i++) ts.push([i, i / m[3]]); } else ts = spec.split(',').map((t, i) => [i, +t]);
  const [pi, pn] = part.split('/').map(Number); ts = ts.filter((_, i) => i % pn === pi);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 300 } });
  p.on('pageerror', e => { console.log('ERR', e.message); process.exit(1); }); p.on('console', m => { if (m.type() === 'error') console.log(m.text()); });
  await p.goto(`${url}?w=${w}`); await p.waitForFunction('window.ready', null, { timeout: 50000 }); const t0 = Date.now();
  for (const [i, t] of ts) fs.writeFileSync(`${out}/f_${String(i).padStart(5, '0')}.jpg`, Buffer.from((await p.evaluate(t => frame(t), t)).split(',')[1], 'base64'));
  console.log(ts.length, 'frames', ((Date.now() - t0) / ts.length / 1000).toFixed(2), 's/frame'); await b.close();
})();
