// モック（mock/v2*.js）のドット絵と物語データを、アプリ用の PNG と JSON に書き出す
// 使い方: node content/export_game.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), MOCK = path.join(ROOT, 'mock'), OUT = path.join(ROOT, 'app/assets/game');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.route('**/*', async r => {
    const u = new URL(r.request().url()); const f = path.join(MOCK, path.basename(u.pathname));
    if (!u.protocol.startsWith('http') || !fs.existsSync(f)) return r.continue();
    let s = fs.readFileSync(f, 'utf8');
    const expose = { 'v2_phase3.js': 'window.__P3={BOSS,STORY,TOWN_TALK,PLACE,residentSvg,PEOPLE};', 'v2_world.js': 'window.__W={landmark,tiles,NODES};' }[path.basename(f)];
    if (expose) s = s.replace(/\}\s*$/, expose + '\n}');
    r.fulfill({ body: s, contentType: (f.endsWith('.html') ? 'text/html' : 'application/javascript') + '; charset=utf-8' });
  });
  await pg.goto('http://mock.local/v2.html'); await pg.waitForFunction(() => window.__P3 && window.__W && window.bossSvg);
  const res = await pg.evaluate(() => {
    const png = (svgBody, W, H, ox = 0, oy = 0) => { // rect だけを canvas に塗る（座標は整数）
      const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${svgBody}</svg>`, 'image/svg+xml');
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      doc.querySelectorAll('rect').forEach(e => { const f = e.getAttribute('fill'); if (!f || f === 'none') return; x.fillStyle = f;
        const rx = +e.getAttribute('x') - ox, ry = +e.getAttribute('y') - oy, w = +e.getAttribute('width'), h = +e.getAttribute('height');
        x.fillRect(Math.round(rx), Math.round(ry), Math.round(w) || 1, Math.round(h) || 1); });
      return c.toDataURL('image/png').split(',')[1];
    };
    const inner = s => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
    const out = { png: {}, data: {} };
    for (let s = 0; s < 4; s++) out.png[`shin${s}`] = png(inner(window.shinSvg(1, s)), 64, 46);
    for (const id of Object.keys(window.__P3.BOSS)) out.png[`boss_${id}`] = png(inner(window.bossSvg(id, 1)), 48, 48);
    for (const who of Object.keys(window.__P3.PEOPLE)) out.png[`res_${({'長老':'elder','子ども':'kid','商人':'merchant','大工':'carpenter','町長':'mayor','パン屋':'baker'})[who]}`] = png(inner(window.__P3.residentSvg(1, who)), 16, 20);
    const W = window.__W, T = 12, N = W.NODES;
    let marks = '';
    for (const id of Object.keys(N)) { const [tx, ty] = N[id]; marks += W.landmark(id, tx * T + T / 2, ty * T + T, false, false, false); }
    out.png.world = png(W.tiles() + marks, 360, 984);
    const P3 = window.__P3;
    out.data = { boss: P3.BOSS, story: P3.STORY, town: P3.TOWN_TALK, place: P3.PLACE, nodes: N };
    return out;
  });
  for (const [k, v] of Object.entries(res.png)) fs.writeFileSync(path.join(OUT, `${k}.png`), Buffer.from(v, 'base64'));
  fs.writeFileSync(path.join(OUT, 'game_data.json'), JSON.stringify(res.data));
  console.log('書き出し:', Object.keys(res.png).length, '枚');
  await b.close();
})();
