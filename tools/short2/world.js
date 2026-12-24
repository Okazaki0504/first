// 「湾岸タワマンの買い方」の世界。カメラは1回も切り替わらず、主人公を追い続ける
import { THREE, Actor, box, sign, cyl, tree, mat, canvasTex, rng, clamp, ease, lerp, voxel, voxelImg, loadImg } from './kit.js';
import { dress, gear, slash, aim } from './body.js';
const rows = await (await fetch('/v3/timing.json')).json(), at = c => { const r = rows.find(r => r.cap.startsWith(c)); if (!r) throw new Error('台本にない: ' + c); return r.t0; }, END = rows.at(-1).t1 + 1.1;
await document.fonts.load('40px MP'); await document.fonts.load('40px Dot');
const W = +(new URLSearchParams(location.search).get('w') || 1080), H = Math.round(W * 16 / 9), ss = +(new URLSearchParams(location.search).get('ss') || 1);
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(ss); R.setSize(W, H); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; document.body.append(R.domElement);
const S = new THREE.Scene(), G = new THREE.Group(); S.add(G);
// 空
S.background = canvasTex(1024, 1024, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#3f78c0'); q.addColorStop(.62, '#a9cdeb'); q.addColorStop(1, '#e8f0f2'); g.fillStyle = q; g.fillRect(0, 0, w, h); const r = rng(21); for (let i = 0; i < 9; i++) { const x = r() * w, y = h * (.12 + r() * .5), s = 40 + r() * 80; for (let k = 0; k < 26; k++) { const a = g.createRadialGradient(0, 0, 0, 0, 0, s * .7); a.addColorStop(0, 'rgba(255,255,255,.22)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.translate(x + (r() - .5) * s * 3.6, y + (r() - .5) * s * .8); g.fillStyle = a; g.fillRect(-s, -s, 2 * s, 2 * s); g.restore(); } } });
S.fog = new THREE.Fog(0xbdd6ea, 26, 90);
S.add(new THREE.HemisphereLight(0xdfeeff, 0x8a6a4a, 1.25));
const sun = new THREE.DirectionalLight(0xfff0d8, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 10, bottom: -9, near: 1, far: 50 }); S.add(sun, sun.target);
const lamps = [], pool = Array.from({ length: 5 }, () => { const l = new THREE.PointLight(0xffffff, 0, 8, 1.6); S.add(l); return l; });
const lamp = (x, y, z, c, i, d = 7) => { const l = { p: new THREE.Vector3(x, y, z), color: c, intensity: i, d }; lamps.push(l); return l; };
function light(x, y) { const n = lamps.filter(l => l.intensity > .01).map(l => [Math.hypot(l.p.x - x, (l.p.y - y) * .9), l]).sort((a, b) => a[0] - b[0]); pool.forEach((q, i) => { const e = n[i]; if (!e) { q.intensity = 0; return; } const [r, l] = e; q.position.copy(l.p); q.color.set(l.color); q.distance = l.d; q.intensity = l.intensity * clamp((9.5 - r) / 2); }); }
const txt = (g, s, x, y, px, c, f = 'MP', al = 'center') => { g.font = `${px}px ${f}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); };

// ───── 地面（断面）。z=0 が切り口
const D = 6;
const soil = (x0, x1, y0, y1) => box(G, x1 - x0, y1 - y0, D, 'soil', (x0 + x1) / 2, y0, -D / 2, 4);
for (const a of [[-30, 2.2, -20, -.12], [2.2, 3.2, -20, -3.36], [3.2, 4.1, -5.4, -3.36], [6.2, 6.9, -5.4, -3.36], [6.9, 14.3, -5.4, -.12], [3.2, 18, -20, -11.31], [18, 70, -20, -.12]]) soil(...a);
box(G, 32.2, .12, D, 'asphalt', -13.9, -.12, -D / 2, 3); box(G, 3.1, .12, D, 'asphalt', 12.75, -.12, -D / 2, 3); box(G, 52, .12, D, 'asphalt', 44, -.12, -D / 2, 3);
box(G, 120, .1, 60, 'grass', 0, -.2, -D - 30, 4);
const rr = rng(77); for (let i = 0; i < 60; i++) { const w = 3 + rr() * 5, h = 5 + rr() * 24, x = -62 + i * 2.8 + rr() * 2; const b = box(G, w, h, 4, 'bldg', x, 0, -26 - rr() * 20, 7); b.castShadow = false; }

// ───── タワマン（1〜8階の断面）
const TX = -8.6, TW = 7.6, FH = 3.2;
for (let f = 0; f < 9; f++) {
  const y = f * FH; box(G, TW, .28, D, 'concrete', TX, y - .28 + (f ? 0 : .28), -D / 2); if (f === 8) break;
  box(G, TW, FH, .2, f ? 'plaster' : 'marble', TX, y, -D + .1);
  for (const s of [-1, 1]) box(G, .22, FH, D, 'concrete', TX + s * (TW / 2 - .11), y, -D / 2);
  sign(G, 4.6, 1.9, TX + (f % 2 ? .9 : -.6), y + .75, -D + .22, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5a9bdc'); q.addColorStop(.6, '#d6ecfa'); q.addColorStop(.61, '#2f7fb0'); q.addColorStop(1, '#8fd0e8'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f4f4'; for (const x of [0, .33, .66, .985]) g.fillRect(x * w, 0, w * .015, h); }, { glow: true, res: 120 });
  lamp(TX, y + 2.7, -2.2, 0xffe2b0, 9, 8); cyl(G, .28, .34, .14, 0xfff3d0, TX, y + FH - .44, -2.2, { emissive: 0xffe0a0, emissiveIntensity: 1.2 });
  if (f) { // 部屋：ソファ・テーブル・ワイン・植木
    const m = f % 2 ? 1 : -1, c = [0x8c3f3a, 0x2f5a5a, 0x6a5a8c, 0xb08a4a][f % 4];
    box(G, TW - .44, .04, D - .2, f % 2 ? 'wood' : 'marble', TX, y, -D / 2, 1.6);
    box(G, 2.1, .42, .9, c, TX - m * 1.2, y + .04, -2.6); box(G, 2.1, .55, .22, c, TX - m * 1.2, y + .44, -2.98); box(G, .24, .66, .9, c, TX - m * 1.2 - 1.05, y + .04, -2.6); box(G, .24, .66, .9, c, TX - m * 1.2 + 1.05, y + .04, -2.6);
    box(G, 1.1, .06, .6, 0x3a2a20, TX - m * 1.2, y + .42, -1.35); box(G, .8, .38, .3, 0x2a1e18, TX - m * 1.2, y + .04, -1.35); cyl(G, .045, .05, .26, 0x4a1020, TX - m * 1.0, y + .48, -1.35);
    cyl(G, .2, .15, .4, 0xf0f0f0, TX + m * 2.9, y + .04, -2.4); tree(G, TX + m * 2.9, -2.4, .5, y + .35);
    sign(G, 1.0, .75, TX + m * 3.0, y + 1.5, -D + .24, (g, w, h) => { g.fillStyle = '#d8b04a'; g.fillRect(0, 0, w, h); g.fillStyle = ['#24406a', '#7a2e3a', '#2e5a3a'][f % 3]; g.fillRect(14, 14, w - 28, h - 28); g.fillStyle = '#f0d890'; g.beginPath(); g.arc(w / 2, h / 2, h * .22, 0, 7); g.fill(); }, { res: 200 });
  }
}
// 1階ロビーと「販売中」の看板
box(G, 2.2, 1.05, .7, 0x3a2f2a, TX - .8, 0, -3.4); box(G, 2.3, .07, .8, 'marble', TX - .8, 1.05, -3.4);
const price = sign(G, 1.75, 2.5, -3.2, .55, -2.1, (g, w, h) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3202c'; g.fillRect(0, 0, w, h * .24); txt(g, '販売中', w / 2, h * .125, w * .24, '#fff'); txt(g, '都心のマンション', w / 2, h * .34, w * .11, '#222'); txt(g, '2億円', w / 2, h * .55, w * .33, '#b3202c'); txt(g, '（税込）', w / 2, h * .73, w * .10, '#444'); txt(g, '即入居OK', w / 2, h * .88, w * .14, '#24406a'); });
box(G, 1.87, 2.62, .06, 0x5a4a3a, -3.2, .49, -2.15); for (const s of [-1, 1]) box(G, .08, .6, .08, 0x5a4a3a, -3.2 + s * .7, 0, -2.15);
tree(G, -1.6, -4.4, 1.15); tree(G, -4.1, -4.9, 1.0);
cyl(G, .05, .07, 4.2, 0x444a52, -.7, 0, -4.6); box(G, .7, .1, .16, 0x444a52, -.45, 4.15, -4.6);

// ───── 会社（1階の断面）と床下の自分の部屋
const OX0 = .6, OX1 = 11.2, OH = 3.3, OM = (OX0 + OX1) / 2, OW = OX1 - OX0, HX0 = 3.55, HX1 = 4.65;
box(G, HX0 - OX0, .2, D, 'carpet', (OX0 + HX0) / 2, -.1, -D / 2, 1.2); box(G, OX1 - HX1, .2, D, 'carpet', (OX1 + HX1) / 2, -.1, -D / 2, 1.2); box(G, HX1 - HX0, .2, D - 2.3, 'carpet', (HX0 + HX1) / 2, -.1, -D + (D - 2.3) / 2, 1.2);
box(G, OW, OH, .2, 'plaster', OM, .1, -D + .1, 3); box(G, OW + .3, .35, D, 'concrete', OM, OH + .1, -D / 2); box(G, .2, OH, D, 'concrete', OX1, .1, -D / 2);
box(G, .2, OH - 2.35, D, 'concrete', OX0, 2.45, -D / 2); box(G, .2, 2.4, D - 3.2, 'concrete', OX0, .1, -D + (D - 3.2) / 2);
for (let i = 0; i < 2; i++) { box(G, OW + .3, OH, .2, 'plaster', OM, OH * (i + 1) + .45, -D + .1, 3); box(G, OW + .3, .3, D, 'concrete', OM, OH * (i + 2) + .45, -D / 2); for (const x of [OX0, OX1]) box(G, .2, OH, D, 'concrete', x, OH * (i + 1) + .45, -D / 2); for (let k = 0; k < 4; k++) { box(G, 1.3, .06, .7, 0xcfc6b4, 2 + k * 2.4, OH * (i + 1) + 1.15, -2.6); box(G, .06, .7, .6, 0x8a8a8a, 1.5 + k * 2.4, OH * (i + 1) + .45, -2.6); box(G, .06, .7, .6, 0x8a8a8a, 2.5 + k * 2.4, OH * (i + 1) + .45, -2.6); box(G, .7, .42, .04, 0x20242c, 2 + k * 2.4, OH * (i + 1) + 1.3, -2.7); } lamp(4, OH * (i + 1) + 3, -2, 0xfff4e0, 6, 9); }
for (const x of [2.4, 5.6, 8.6]) { box(G, 1.6, .07, .3, 0xffffff, x, OH - .02, -2.2, 1, { emissive: 0xffffff, emissiveIntensity: 1.3 }); lamp(x, OH - .5, -2.0, 0xfff2dc, 7, 7); }
sign(G, 2.0, 1.2, 1.95, 1.35, -D + .22, (g, w, h) => { g.fillStyle = '#7fb4e0'; g.fillRect(0, 0, w, h); g.fillStyle = '#dcebf5'; for (let y = 0; y < h; y += 18) g.fillRect(0, y, w, 9); }, { glow: true, res: 120 });
for (let k = 0; k < 2; k++) { box(G, .75, 1.7, .45, 0x8d959c, 5.45 + k * .8, .1, -5.4); for (let j = 0; j < 4; j++) box(G, .62, .05, .02, 0x5a6268, 5.45 + k * .8, .4 + j * .4, -5.16); }
// 上司の机と、壁の「タワマン貯金」
const BX = 8.9; box(G, 1.0, .07, 1.7, 0x6a4226, BX - .95, .78, -2.5); box(G, .9, .7, .08, 0x523018, BX - .95, .1, -1.72); box(G, .9, .7, .08, 0x523018, BX - .95, .1, -3.28);
box(G, .06, .4, .62, 0x20242c, BX - 1.18, 1.0, -2.9); box(G, .16, .16, .1, 0x20242c, BX - 1.18, .85, -2.9); cyl(G, .05, .045, .11, 0xffffff, BX - .7, .85, -2.0); box(G, .3, .1, .22, 0xe8e4d8, BX - .85, .85, -2.35);
cyl(G, .28, .28, .06, 0x222222, BX, .12, -2.5); cyl(G, .04, .04, .36, 0x555555, BX, .16, -2.5); box(G, .5, .1, .5, 0x2a2a30, BX, .47, -2.5); box(G, .1, .8, .5, 0x2a2a30, BX + .3, .55, -2.5);
const chart = sign(G, 2.35, 1.95, BX - .35, 1.42, -D + .24, (g, w, h) => { g.fillStyle = '#fffdf2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6a4226'; g.lineWidth = 22; g.strokeRect(0, 0, w, h); txt(g, '部長の夢', w * .5, h * .14, h * .12, '#444'); txt(g, 'タワマン貯金', w * .5, h * .30, h * .165, '#24406a'); g.fillStyle = '#dcd6c4'; g.fillRect(w * .10, h * .45, w * .80, h * .14); g.fillStyle = '#d23b3b'; g.fillRect(w * .10, h * .45, w * .024, h * .14); txt(g, 'あと1億9,400万円', w * .5, h * .74, h * .118, '#d23b3b'); txt(g, '（22年目）', w * .5, h * .89, h * .09, '#666'); });
// 床下の部屋
const RY = -3.2, RX0 = 2.3, RX1 = 6.8, RM = (RX0 + RX1) / 2;
box(G, 1.8, .16, D, 'tatami', 3.2, RY - .16, -D / 2, 1.8); box(G, .6, .16, D, 'tatami', 6.5, RY - .16, -D / 2, 1.8); box(G, RX1 - RX0, 2.95, .2, 'stain', RM, RY, -D + 1.6, 3); for (const x of [RX0 - .02, RX1 + .02]) box(G, .16, 3.0, D, 'wood', x, RY, -D / 2);
box(G, HX0 - RX0, .14, D, 'wood', (RX0 + HX0) / 2, -.26, -D / 2); box(G, RX1 - HX1, .14, D, 'wood', (RX1 + HX1) / 2, -.26, -D / 2);
const bulb = lamp(4.75, -.85, -1.5, 0xffc98a, 12, 7); cyl(G, .01, .01, .45, 0x222222, 3.1, -.75, -1.9); cyl(G, .07, .07, .14, 0xfff0c0, 3.1, -.88, -1.9, { emissive: 0xffd890, emissiveIntensity: 2 });
for (const s of [-1, 1]) box(G, .06, 4.3, .06, 'wood', 4.1 + s * .23, RY, -1.42, 1); for (let i = 0; i < 14; i++) box(G, .46, .045, .045, 'wood', 4.1, RY + .2 + i * .3, -1.42, 1);
box(G, 1.05, .05, .62, 0x7a4a28, 5.75, RY + .34, -1.35); for (const a of [-1, 1]) for (const b of [-1, 1]) box(G, .05, .34, .05, 0x5a341a, 5.75 + a * .45, RY, -1.35 + b * .25);
box(G, .6, .22, 1.6, 0xd8dce6, 2.75, RY, -2.3); box(G, .6, .1, .4, 0xffffff, 2.75, RY + .2, -2.9); cyl(G, .1, .08, .13, 0xe04030, 5.4, RY + .39, -1.4); cyl(G, .1, .08, .13, 0xe04030, 6.55, RY, -2.6); cyl(G, .1, .08, .13, 0xf0f0f0, 6.35, RY, -2.9);
box(G, .46, .31, .46, 0xb98a54, 4.84, RY, -1.38); box(G, .47, .02, .1, 0xd9b27a, 4.84, RY + .302, -1.38);
// 壁の大きな画面（検索の結果）
const scr = sign(G, 2.15, 1.75, 5.62, RY + .98, -2.6, (g, w, h) => { g.fillStyle = '#101418'; g.fillRect(0, 0, w, h); }, { glow: true, res: 420 });
box(G, 2.27, 1.87, .1, 0x14161a, 5.62, RY + .92, -2.67); const sl = lamp(5.6, RY + 1.5, -1.9, 0xa8c8ff, 0, 5);
const Q = '年収の高い資格', T = { room: 6.517, type: 7.9, search: 9.6 }; let lastKey = '';
const STAMP = at('経営コンサルタントの') + 1.05;
function screen(t) {
  const n = Math.floor(clamp((t - T.type) / 1.15) * Q.length + .001), k = clamp((t - T.search) / .35), key = n + '|' + k.toFixed(2) + (n < Q.length ? Math.floor(t * 4) % 2 : 0) + '|' + clamp((t - STAMP) / .3).toFixed(2) + (t > STAMP - .7); if (key === lastKey) return; lastKey = key;
  scr.redraw((g, w, h) => {
    g.fillStyle = '#f3f6fb'; g.fillRect(0, 0, w, h); g.fillStyle = '#d5dbe6'; g.fillRect(0, 0, w, h * .07); ['#ff6058', '#ffbd2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(24 + i * 30, h * .035, 9, 0, 7); g.fill(); });
    g.fillStyle = '#fff'; g.strokeStyle = '#4a7bd0'; g.lineWidth = 6; g.beginPath(); g.roundRect(w * .05, h * .12, w * .9, h * .16, 50); g.fill(); g.stroke(); txt(g, Q.slice(0, n) + (n < Q.length && Math.floor(t * 4) % 2 ? '|' : ''), w * .10, h * .205, h * .095, '#222', 'MP', 'left');
    if (t > T.search - .25) { g.save(); g.globalAlpha = clamp((t - T.search + .25) / .2); g.fillStyle = '#1c2a52'; const s = .92 + .08 * ease(k); g.translate(w / 2, h * .63); g.scale(s, s); g.beginPath(); g.roundRect(-w * .45, -h * .28, w * .9, h * .56, 26); g.fill(); g.strokeStyle = '#f5c44e'; g.lineWidth = 9; g.stroke(); txt(g, t > STAMP - .7 ? '経営コンサルタントの' : '見つかりました', 0, -h * .165, h * .075, '#aab2d7'); txt(g, '中小企業', 0, -h * .015, h * .155, '#fff'); txt(g, '診断士', 0, h * .165, h * .185, '#f5c44e'); const q = (t - STAMP) / .16; if (q > 0) { const z = 1 + 1.6 * (1 - ease(q)); g.translate(w * .26, h * .13); g.rotate(-.2); g.scale(z, z); g.globalAlpha = clamp(q * 2); g.fillStyle = '#fff'; g.strokeStyle = '#d02020'; g.lineWidth = 10; g.beginPath(); g.roundRect(-w * .2, -h * .1, w * .4, h * .2, 14); g.fill(); g.stroke(); txt(g, '国家資格', 0, 4, h * .11, '#d02020'); } g.restore(); }
  });
}

// ───── アプリの実画面（撮影した画像）
const IM = Object.fromEntries(await Promise.all(Object.entries({ question: '/cap/question.png', answered: '/cap/answered.png', tower: '/cap/tower.png', world: '/cap/world.png', dungeon: '/cap/dungeon.png', home: '/cap/home.png', sheet: '/raw/raw_sheet.png', hint: '/raw/raw_b_hint.png', log: '/raw/raw_log.png', icon: '/docs/app_icon_1024.png', shin: '/game/shin1.png' }).map(async ([k, v]) => [k, await loadImg(v)])));
const cts = await (await fetch('/cap/crit.json')).json(), crit = await Promise.all(cts.slice(0, 34).map((_, i) => loadImg(`/cap/crit_${String(i).padStart(3, '0')}.png`)));
const critAt = s => crit[Math.max(0, cts.slice(0, 34).findLastIndex(v => v / 6000 <= Math.max(0, s) + 1e-6))];
/** アプリの画面を映す板。draw(画像, 上端, 下端) は 990 幅を基準にした切り出し */
function panel(w, h, x, y, z, ry = 0) {
  const res = 330, m = sign(G, w, h, x, y, z, (g, a, b) => { g.fillStyle = '#0b1026'; g.fillRect(0, 0, a, b); }, { glow: true, res }); m.rotation.y = ry;
  const fr = new THREE.Mesh(new THREE.BoxGeometry(w + .16, h + .16, .1), mat(0xeee8d4)); fr.position.set(x, y + h / 2, z - .056); fr.rotation.y = ry; fr.castShadow = true; G.add(fr); let key = '';
  m.show = (img, top, k, tap) => { if (key === k) return; key = k; m.redraw((g, a, b) => { const q = img.width / 990; g.drawImage(img, 0, top * q, img.width, b / a * img.width, 0, 0, a, b); if (tap) { const u = a / 990; g.fillStyle = `rgba(255,255,255,${.5 * (1 - tap[2])})`; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; g.beginPath(); g.arc(tap[0] * u, (tap[1] - top) * u, 18 + 60 * tap[2], 0, 7); g.fill(); g.stroke(); } }); }; return m;
}
const T0 = { books: at('でも1次'), bury: at('参考書'), rpg: at('そこで勉強'), battle: at('問題に'), hit: at('魔物に') + .55, is1: at('これが一問'), zukan: at('出会った'), card: at('自動で'), forget: at('でも覚えた'), rev: at('なので間違'), again: at('忘れたころ'), is2: at('これが復習'), equip: at('学んだ'), pass: at('1次も2次'), consul: at('経営コンサルタントに'), goal: at('おめでとう'), buy: at('購入'), promo: at('実際に') };
const CY = -11, FALL = T0.rpg - .28;

// ───── 参考書：7科目が降ってきて、さらに山になる
const SUBJ = [['経済学', '#2f6fb5'], ['財務・会計', '#c23a3a'], ['企業経営理論', '#2f8a56'], ['運営管理', '#c77a1e'], ['経営法務', '#6a4aa8'], ['経営情報', '#1f8f9c'], ['中小企業政策', '#8a5a34']];
const btex = SUBJ.map(([n, c]) => ['side', 'top'].map(k => canvasTex(k === 'top' ? 360 : 460, k === 'top' ? 480 : 110, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.92)'; if (k === 'top') { g.fillRect(28, 60, w - 56, 150); txt(g, n, w / 2, 135, n.length > 5 ? 46 : 58, c); txt(g, '参考書', w / 2, 330, 64, '#fff'); } else txt(g, n, w / 2, h / 2 + 4, 58, '#fff'); })));
const books = [], br = rng(41), fallAt = (t, t0, y0, y1) => Math.max(y1, y0 - 9.8 * .9 * Math.max(0, t - t0) ** 2);
for (let i = 0; i < 44; i++) {
  const b7 = i < 7, k = i % 7, pg = mat(0xf3ecd8), sd = new THREE.MeshStandardMaterial({ map: btex[k][0], roughness: .6 }), tp = new THREE.MeshStandardMaterial({ map: btex[k][1], roughness: .6 }), w = b7 ? .82 : .5 + br() * .16, th = b7 ? .2 : .12 + br() * .06, d = b7 ? .95 : .66;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, th, d), [pg, pg, tp, mat(new THREE.Color(SUBJ[k][1]).getHex()), sd, sd]); m.castShadow = m.receiveShadow = true; G.add(m);
  let x, y, z, ry, rz = 0; if (b7) { x = 5.86 + (br() - .5) * .14; y = RY + .40 + .1 + i * .2; z = -1.35; ry = (br() - .5) * .3; } else { const q = i - 7, ring = q % 12, lay = Math.floor(q / 12); x = 4.86 + Math.cos(ring * 2.4) * (.62 - lay * .13); z = -1.25 + Math.sin(ring * 2.4) * .5; y = RY + .09 + lay * .34 + (ring % 4) * .10; ry = br() * 3; rz = (br() - .5) * .5; }
  books.push({ m, x, y, z, ry, rz, t0: b7 ? T0.books + .15 + i * .26 : T0.bury + .02 + (i - 7) * .035, sp: (br() - .5) * 5, lx: 4.4 + (br() - .5) * 2.6, lz: -1.2 - br() * 2.2, ld: br() * .25 });
}
const trap = new THREE.Group(); trap.position.set(4.1, RY, -D / 2); box(trap, 2.1, .16, D, 'tatami', 1.05, -.16, 0, 1.8); G.add(trap);

// ───── RPGの地下世界（x 3.2〜14.3）
box(G, 11.1, 5.6, .2, 0x20255c, 8.75, CY, -D + .1);
const mural = sign(G, 11.1, 5.6, 8.75, CY, -D + .22, (g, w, h) => { const P = 10, r = rng(8), px = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(Math.round(x) * P, Math.round(y) * P, a * P, b * P); }, W = w / P, H = h / P; for (let y = 0; y < H; y++) px(0, y, W, 1, `rgb(${32 + y * .55},${38 + y * .6},${96 + y * .7})`); for (let i = 0; i < 130; i++) px(r() * W, r() * H * .6, 1, 1, r() < .3 ? '#f5c44e' : '#dfe6ff'); px(W * .80, 7, 7, 7, '#f7efc8'); for (let l = 0; l < 2; l++) for (let x = 0; x < W; x++) { const a = H * (.62 + l * .13) - Math.abs(((x * (l ? 1.0 : .7) + l * 17) % 34) - 17) * (l ? .8 : 1.15); px(x, a, 1, H - a, l ? '#2d4a6a' : '#3a4486'); if (!l && ((x * .7) % 34) > 12 && ((x * .7) % 34) < 22) px(x, a, 1, 2, '#e8eefc'); } const cx = W * .47; for (const [dx, hh, ww] of [[-9, 13, 5], [9, 13, 5], [0, 20, 8], [-4, 10, 14]]) { px(cx + dx - ww / 2, H * .80 - hh, ww, hh, '#8a93c2'); for (let k = 0; k < ww; k += 2) px(cx + dx - ww / 2 + k, H * .80 - hh - 1, 1, 1, '#8a93c2'); px(cx + dx, H * .80 - hh + 3, 1, 2, '#f5c44e'); } px(0, H * .80, W, H * .2, '#2f6a3c'); for (let i = 0; i < 300; i++) px(r() * W, H * .80 + r() * H * .2, 1, 1, r() < .5 ? '#3f8a4a' : '#255532'); }, { res: 100, glow: true });
for (let x = 0; x < 23; x++) for (let z = 0; z < 12; z++) { const k = (x * 7 + z * 13) % 5; if (3.2 + x * .5 < 14.4) { const b = box(G, .5, .3, .5, [0x4f9a48, 0x458c42, 0x5aa650, 0x3f843e, 0x52a04c][k], 3.45 + x * .5, CY - .3, -.24 - z * .5); b.castShadow = false; } }
for (let i = 0; i < 22; i++) box(G, .5, .3 + (i * 7 % 3) * .25, .5, [0x6a5848, 0x5c4c40][i % 2], 3.45 + i * .5, CY + 5.6 - .5, -.25 - (i % 3) * .5); // 天井の岩
const TREE = ['..222..', '.22222.', '2232222', '2222322', '.22222.', '...4...', '...4...'], TP = { 2: 0x3f8f45, 3: 0x62b65a, 4: 0x7a5230 };
for (const [x, z, s] of [[3.9, -4.6, .3], [6.4, -5.0, .25], [11.2, -4.9, .28], [13.7, -4.2, .26]]) { const v = voxel(TREE, TP, s, 2); v.position.set(x, CY, z); G.add(v); }
lamp(5.2, CY + 3.2, -1.2, 0xfff0d0, 10, 9); lamp(8.8, CY + 3.6, -.3, 0xe8ecff, 9, 10); lamp(12.6, CY + 3.2, -1.0, 0xffe6b8, 10, 9);
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.75, .95, 5.4, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); beam.position.set(5.2, CY + 2.7, -1.5); G.add(beam);

// 魔物（アプリのドット絵を立体に）
const MON = { slime: ['....1111....', '..11222211..', '.1222222221.', '122322223221', '122332233221', '122222222221', '122244442221', '122222222221', '.1222222221.', '..11111111..'], bat: ['1..........1', '21........12', '221.1111.122', '222122221222', '.2222222222.', '..23322332..', '..22222222..', '...244442...', '....2222....', '....1..1....'], ghost: ['...111111...', '..12222221..', '.1222222221.', '.1233223321.', '.1222222221.', '.1222442221.', '.1222222221.', '.1222222221.', '.1212212121.', '..1.1..1.1..'] };
const mon = (k, c, s) => { const v = voxel(MON[k], { 1: 0x10142e, 4: 0x10142e, 2: new THREE.Color(c).lerp(new THREE.Color(c).offsetHSL(0, .1, -.22), .8).getHex(), 3: 0xe8e8f0 }, s, 2.4); G.add(v); return v; };
const bat = mon('bat', 0x5ec8f2, .145), bpan = panel(2.2, 2.95, 8.6, CY + 1.95, -3.3), HX = 7.55, MX = 9.4;
const label = (s, c, w, h, px, sc = '#1a1030') => { const m = sign(G, w, h, 0, 0, 0, (g, a, b) => { g.clearRect(0, 0, a, b); g.font = `${px}px Dot`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px * .22; g.strokeStyle = sc; g.strokeText(s, a / 2, b / 2); g.fillStyle = c; g.fillText(s, a / 2, b / 2); }, { glow: true, res: 200 }); m.material.transparent = true; m.material.depthTest = false; m.renderOrder = 9; return m; };
const critL = label('会心の一撃！', '#ffd75e', 2.4, .5, 74);
const mkSparks = (n, c) => { const o = [], r = rng(n * 7 + 3); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.085, .085, .085), new THREE.MeshBasicMaterial({ color: c[i % c.length] })), a = r() * 6.28, b = (r() - .3) * 2.4, v = 1.4 + r() * 3.2; G.add(m); o.push([m, Math.cos(a) * v, 1.2 + b * 1.6, Math.sin(a) * v * .5]); } return (x, y, z, k, life = .8) => o.forEach(([m, a, b, c], i) => { m.visible = k > 0 && k < life; if (m.visible) { m.position.set(x + a * k, y + b * k - 4.2 * k * k, z + c * k); m.rotation.set(k * 9 + i, k * 7, 0); m.scale.setScalar(1.3 * (1 - k / life)); } }); };
const spark1 = mkSparks(44, [0xffffff, 0xffd75e, 0x5ec8f2]), spark2 = mkSparks(26, [0xffffff, 0xffd75e]);

// 用語の図鑑と、忘却の谷
const ZX = 12.55; box(G, 1.5, .8, .8, 'wood', ZX + .1, CY, -2.6, 1.2); box(G, 1.75, .1, 1.0, 'wood', ZX + .1, CY + .8, -2.55, 1.2);
for (const s of [-1, 1]) { const b = box(G, .72, .1, .9, 0xfaf3dc, ZX + .1 + s * .37, CY + .95, -2.5); b.rotation.z = s * .16; const c = box(G, .76, .05, .96, 0x8a2f2f, ZX + .1 + s * .38, CY + .9, -2.5); c.rotation.z = s * .16; }
const zpan = panel(2.5, 1.75, ZX + .1, CY + 2.35, -3.6);
const TERMS = ['損益分岐点', '限界利益', 'SWOT分析', '固定費', '規模の経済', '流動比率', 'PPM', '需要曲線'], cards = TERMS.map((s, i) => { const m = sign(G, .98, .4, 0, 0, 0, (g, w, h) => { g.fillStyle = '#1c2a5a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f5c44e'; g.lineWidth = 8; g.strokeRect(5, 5, w - 10, h - 10); txt(g, s, w / 2, h / 2 + 3, s.length > 5 ? 40 : 48, '#fff', 'Dot'); }, { glow: true, res: 260 }); m.material.transparent = true; m.material.side = THREE.DoubleSide; return m; });
sign(G, 1.0, .62, 10.62, CY + 1.0, -2.4, (g, w, h) => { g.fillStyle = '#8a5a30'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a2c12'; g.lineWidth = 12; g.strokeRect(0, 0, w, h); txt(g, 'この先', w / 2, h * .27, 44, '#f6e6c4', 'Dot'); txt(g, '忘却の谷', w / 2, h * .66, 82, '#fff', 'Dot'); }); box(G, .1, 1.0, .08, 0x5a3818, 10.62, CY, -2.45);

// ───── 復習の塔（x 14.3〜18、地下から地上へ）
const VX = 16.15, VL = 3.7, vy = i => CY + i * VL, VTOP = vy(4);
for (let i = 0; i < 5; i++) {
  const y = vy(i); if (i) { box(G, 2.0, .22, D - 1, 'concrete', 15.3, y - .22, -D / 2 - .5, 1.4); box(G, .75, .22, D - 1, 'concrete', 17.63, y - .22, -D / 2 - .5, 1.4); box(G, .95, .22, D - 3, 'concrete', 16.78, y - .22, -D / 2 - 1.5, 1.4); } else box(G, 3.7, .2, D, 'concrete', VX, y - .2, -D / 2, 1.4);
  if (i < 4) { box(G, 3.7, VL, .2, 0x5d5a78, VX, y, -D + 1.1); for (let a = 0; a < 5; a++) for (let b = 0; b < 8; b++) box(G, .68, .4, .06, [0x716d92, 0x67638a, 0x7a769c][(a * 3 + b) % 3], 14.72 + a * .74 + (b % 2 ? .12 : -.12), y + .06 + b * .455, -D + 1.24).castShadow = false; box(G, .24, VL, D - 1, 0x4c4966, 17.95, y, -D / 2 - .5); if (i) box(G, .24, VL, D - 1, 0x4c4966, 14.4, y, -D / 2 - .5); else box(G, .24, VL - 2.6, D - 1, 0x4c4966, 14.4, y + 2.6, -D / 2 - .5);
    lamp(15.6, y + 2.6, -1.4, 0xffc890, 13, 7); for (const x of [14.75, 17.6]) { cyl(G, .05, .035, .3, 0x5a3818, x, y + 2.0, -4.6); const f = new THREE.Mesh(new THREE.ConeGeometry(.09, .26, 8), new THREE.MeshBasicMaterial({ color: 0xffb040 })); f.position.set(x, y + 2.42, -4.6); G.add(f); } }
  if (i < 4) { for (const s of [-1, 1]) box(G, .06, VL + .5, .06, 'wood', 16.78 + s * .22, y, -1.55, 1); for (let k = 0; k < 13; k++) box(G, .44, .045, .045, 'wood', 16.78, y + .2 + k * .3, -1.55, 1); }
}
for (let k = 0; k < 6; k++) if (k % 2 === 0) box(G, .5, .55, .4, 0x716d92, 14.55 + k * .68, VTOP, -4.7); box(G, .06, 2.0, .06, 0x5a3818, 17.7, VTOP, -4.2); sign(G, 1.0, .6, 17.2, VTOP + 1.35, -4.2, (g, w, h) => { g.fillStyle = '#b3202c'; g.fillRect(0, 0, w, h); txt(g, '復習の塔', w / 2, h / 2, 84, '#fff', 'Dot'); });
const tpan = [0, 1, 2].map(i => panel(1.75, 1.5, 15.55, vy(i) + 1.95, -4.55)), ghosts = [[0, 0xffd15e, '1日後'], [1, 0xb48cff, '3日後'], [2, 0xff6b6b, '7日後']].map(([i, c, s]) => ({ i, m: mon(['ghost', 'slime', 'ghost'][i], c, .1), l: label(s, '#fff', 1.3, .42, 66) })), sparkG = [0, 1, 2].map(i => mkSparks(18 + i, [0xffffff, ghosts[i].i === 0 ? 0xffd15e : i === 1 ? 0xb48cff : 0xff6b6b]));
const epan = panel(1.95, 2.35, 15.0, VTOP + .95, -4.3), up = label('装備がレベルアップ！', '#ffd75e', 2.2, .34, 42);

// ───── 合格発表（x 20〜24.5）
box(G, 3.0, 2.1, .12, 0xf4f1e6, 22.3, .75, -3.2); for (const s of [-1, 1]) box(G, .12, 3.0, .12, 0x6a4a2a, 22.3 + s * 1.5, 0, -3.2); box(G, 3.4, .14, .5, 0x6a4a2a, 22.3, 3.0, -3.2);
sign(G, 2.9, 2.0, 22.3, .8, -3.12, (g, w, h) => { g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3202c'; g.fillRect(0, 0, w, h * .24); txt(g, '合格発表', w / 2, h * .125, h * .17, '#fff'); ['1086', '1091', '1100', '1103', '1118', '1124'].forEach((n, i) => { const x = w * (.2 + (i % 3) * .3), y = h * (.42 + Math.floor(i / 3) * .2); if (n === '1100') { g.fillStyle = '#ffe27a'; g.fillRect(x - w * .13, y - h * .08, w * .26, h * .16); } txt(g, n, x, y, h * .12, n === '1100' ? '#b3202c' : '#333'); }); txt(g, '中小企業診断士試験', w / 2, h * .86, h * .09, '#24406a'); });
const pink = (x, z, s) => { const g0 = new THREE.Group(); tree(g0, 0, 0, s); g0.traverse(o => { if (o.isMesh && o.geometry.type === 'IcosahedronGeometry') o.material.color.setHSL(.95, .6, .78 + .06 * Math.sin(o.position.x * 9)); }); g0.position.set(x, 0, z); G.add(g0); }; pink(20.1, -4.4, 1.5); pink(24.6, -4.6, 1.6); pink(19.0, -5.2, 1.2);
const petals = Array.from({ length: 70 }, (_, i) => { const r = rng(i + 5), m = new THREE.Mesh(new THREE.PlaneGeometry(.08, .06), new THREE.MeshBasicMaterial({ color: [0xffc4d6, 0xffffff, 0xff9fc0, 0xffe07a][i % 4], side: THREE.DoubleSide })); G.add(m); return [m, r(), r(), r(), r()]; });

// ───── 新しい会社：経営相談室（x 26〜33.2）と、タワマン（x 34〜41）
const NX = 29.7; box(G, 7.4, .2, D, 'wood', NX, -.1, -D / 2, 1.6); box(G, 7.4, 3.3, .2, 0xdfe8ee, NX, .1, -D + .1); box(G, 7.6, .35, D, 'concrete', NX, 3.4, -D / 2); box(G, .2, .95, D, 'concrete', 26, 2.45, -D / 2);
for (const x of [27.6, 30.4]) { box(G, 1.6, .07, .3, 0xffffff, x, 3.3, -2.2, 1, { emissive: 0xffffff, emissiveIntensity: 1.3 }); lamp(x, 2.9, -1.7, 0xfff6e6, 9, 8); }
sign(G, 1.9, .5, 27.4, 2.6, -D + .24, (g, w, h) => { g.fillStyle = '#24406a'; g.fillRect(0, 0, w, h); txt(g, '経営相談室', w / 2, h / 2, h * .58, '#fff'); });
box(G, 2.5, 1.65, .07, 0x9aa4ae, 30.1, 1.05, -3.6); sign(G, 2.4, 1.55, 30.1, 1.1, -3.55, (g, w, h) => { g.fillStyle = '#fdfefe'; g.fillRect(0, 0, w, h); txt(g, '部長のタワマン貯金', w / 2, h * .12, h * .115, '#24406a'); txt(g, '改善計画', w / 2, h * .27, h * .13, '#b3202c'); g.strokeStyle = '#555'; g.lineWidth = 6; g.beginPath(); g.moveTo(w * .1, h * .36); g.lineTo(w * .1, h * .9); g.lineTo(w * .92, h * .9); g.stroke(); [.1, .14, .22, .36, .5].forEach((v, i) => { g.fillStyle = ['#9db8d8', '#84a8d2', '#5f90cc', '#3a74bc', '#d23b3b'][i]; g.fillRect(w * (.17 + i * .15), h * (.9 - v), w * .1, h * v); }); g.strokeStyle = '#d23b3b'; g.lineWidth = 12; g.beginPath(); g.moveTo(w * .17, h * .74); g.lineTo(w * .5, h * .64); g.lineTo(w * .88, h * .38); g.stroke(); }); for (const s of [-1, 1]) box(G, .06, 1.05, .06, 0x9aa4ae, 30.1 + s * 1.1, 0, -3.62);
box(G, 1.3, .07, .8, 0x8a5a34, 31.0, .72, -1.7); for (const s of [-.55, .55]) box(G, .07, .62, .7, 0x6a4226, 31.0 + s, .1, -1.6); box(G, .55, .1, .5, 0x3a3a44, 32.0, .45, -1.9); box(G, .1, .8, .5, 0x3a3a44, 32.25, .5, -1.9); cyl(G, .04, .04, .36, 0x555555, 32.0, .1, -1.9);
const LX = 37.6, LW = 7.2, PF = 5, PY = PF * FH;
for (let f = 0; f <= PF + 1; f++) { const y = f * FH + (f > PF ? .5 : 0); if (f) { box(G, LW - 1.5, .28, D, 'concrete', LX + .75, y - .28, -D / 2); box(G, 1.5, .28, D - 3.4, 'concrete', LX - LW / 2 + .75, y - .28, -D + (D - 3.4) / 2); if (f > PF) box(G, 1.5, .28, 3.4, 'concrete', LX - LW / 2 + .75, y - .28, -1.7); } if (f > PF) break; const fh = FH + (f === PF ? .5 : 0);
  box(G, LW, fh, .2, f === PF ? 'marble' : 'plaster', LX, f * FH, -D + .1); box(G, .22, fh, D, 'concrete', LX + LW / 2 - .11, f * FH, -D / 2); if (f) box(G, .22, fh, D, 'concrete', LX - LW / 2 + .11, f * FH, -D / 2); box(G, .1, fh, .1, 0x8a929a, LX - LW / 2 + 1.55, f * FH, -.6);
  lamp(LX + .3, f * FH + 2.7, -1.6, 0xffe4b8, 11, 8.5); if (f && f < PF) { const c = [0x8c3f3a, 0x2f5a5a, 0x6a5a8c, 0xb08a4a][f % 4]; box(G, 2.0, .42, .9, c, LX - .3, f * FH, -2.8); box(G, 2.0, .55, .22, c, LX - .3, f * FH + .4, -3.18); tree(G, LX + 2.8, -2.6, .6, f * FH); } }
box(G, LW - 1.5, .06, D, 'marble', LX + .75, 0, -D / 2);
const sunset = (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#35468f'); q.addColorStop(.35, '#e08a6a'); q.addColorStop(.56, '#ffd08a'); q.addColorStop(.57, '#3a5a8a'); q.addColorStop(1, '#1f3560'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#fff2c0'; g.beginPath(); g.arc(w * .30, h * .47, h * .07, 0, 7); g.fill(); const r = rng(5); for (let i = 0; i < 26; i++) { const x = i / 26 * w, b = h * (.06 + r() * .2); g.fillStyle = '#2a2f58'; g.fillRect(x, h * .57 - b, w / 30, b); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,220,130,.9)'; g.fillRect(x + r() * w / 40, h * .57 - r() * b, 4, 5); } } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,220,160,.35)'; g.fillRect(w * (.2 + r() * .22), h * (.6 + r() * .38), 60 * r() + 10, 3); } g.fillStyle = '#f0ede4'; for (const x of [0, .25, .5, .75, .988]) g.fillRect(x * w, 0, w * .012, h); };
sign(G, 5.4, 2.7, LX + .75, PY + .35, -D + .24, sunset, { glow: true, res: 200 });
box(G, LW - 1.6, .05, D - .3, 'wood', LX + .8, PY, -D / 2, 1.4); box(G, 1.7, .4, .85, 0xf0ebe0, LX + 2.35, PY + .05, -3.2); box(G, 1.7, .55, .22, 0xf0ebe0, LX + 2.35, PY + .4, -3.55); box(G, 2.6, .03, 1.9, 0x9a2f3a, LX + .4, PY + .05, -2.0); cyl(G, .012, .012, .5, 0xc9a04a, LX + .2, PY + 3.0, -2.4); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; cyl(G, .045, .045, .14, 0xfff2c8, LX + .2 + Math.cos(a) * .36, PY + 2.86, -2.4 + Math.sin(a) * .36, { emissive: 0xffe0a0, emissiveIntensity: 1.6 }); } const ringC = new THREE.Mesh(new THREE.TorusGeometry(.36, .025, 8, 30), mat(0xd8b04a)); ringC.rotation.x = Math.PI / 2; ringC.position.set(LX + .2, PY + 2.86, -2.4); G.add(ringC);
const sold = sign(G, 1.05, 1.35, LX - 1.2, PY + .55, -2.9, (g, w, h) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3202c'; g.fillRect(0, 0, w, h * .24); txt(g, '販売中', w / 2, h * .125, w * .22, '#fff'); txt(g, '2億円', w / 2, h * .46, w * .32, '#b3202c'); txt(g, '湾岸・最上階', w / 2, h * .70, w * .125, '#222'); g.save(); g.translate(w / 2, h * .52); g.rotate(-.24); g.strokeStyle = '#d02020'; g.lineWidth = 14; g.fillStyle = 'rgba(255,255,255,.88)'; g.fillRect(-w * .45, -h * .14, w * .9, h * .28); g.strokeRect(-w * .45, -h * .14, w * .9, h * .28); txt(g, '売約済', 0, 4, w * .27, '#d02020'); g.restore(); }); box(G, .06, .6, .06, 0x5a4a3a, LX - 1.2, PY, -2.95);
const lift = new THREE.Group(); box(lift, 1.3, .1, 1.5, 0xb8c0c8, 0, -.1, 0); box(lift, 1.3, 2.4, .06, 0x9aa6b2, 0, 0, -.72); box(lift, 1.3, .1, 1.5, 0xb8c0c8, 0, 2.4, 0); G.add(lift); const EX = LX - LW / 2 + .82;

// 最上階の大きなスマホ（ここへカメラが寄って、アプリの紹介になる）
const PXX = LX + 1.3, PW = 1.62, PH = PW * 16 / 9, PZ = -1.9, PYY = PY + .52; const phone = sign(G, PW, PH, PXX, PYY, PZ, (g, w, h) => { g.fillStyle = '#0d1230'; g.fillRect(0, 0, w, h); }, { glow: true, res: 1080 / PW }); { const b = new THREE.Mesh(new THREE.BoxGeometry(PW + .14, PH + .14, .1), mat(0x15171c, 1, 1, { roughness: .3, metalness: .6 })); b.position.set(PXX, PYY + PH / 2, PZ - .055); b.castShadow = true; G.add(b); box(G, .7, .47, .5, 0xd8b04a, PXX, PY + .03, PZ - .05); }
const conf = Array.from({ length: 110 }, (_, i) => { const r = rng(i * 3 + 1), m = new THREE.Mesh(new THREE.PlaneGeometry(.09, .055), new THREE.MeshBasicMaterial({ color: [0xf5c44e, 0xff6b6b, 0x5ec8f2, 0x7ee08a, 0xffffff][i % 5], side: THREE.DoubleSide })); G.add(m); return [m, r(), r(), r(), r()]; });

// ───── アプリ紹介（スマホの画面いっぱい）
const P = { a: T0.promo, b: at('RPGで勉強'), c: at('1次7'), d: at('全部で'), e: at('広告'), f: at('詳細') };
function promo(t) {
  if (t < T0.goal - 1.5) return; phone.redraw((g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2a3478'); q.addColorStop(1, '#0d1230'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    const pop = x => x <= 0 ? 0 : 1 + .3 * Math.exp(-7 * x) * Math.cos(15 * x), big = (s, y, px, c, k = 1) => { if (k <= 0) return; g.save(); g.translate(w / 2, y); g.scale(k, k); g.lineJoin = 'round'; g.font = `${px}px MP`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = px * .16; g.strokeStyle = '#0a0e26'; g.strokeText(s, 0, 0); g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); };
    const shot = (img, top, bh, y, ww, dx = 0, al = 1) => { const hh = bh * ww / 990, x = (w - ww) / 2 + dx, s = img.width / 990; g.save(); g.globalAlpha = al; g.fillStyle = '#eee8d4'; g.beginPath(); g.roundRect(x - 10, y - 10, ww + 20, hh + 20, 30); g.fill(); g.beginPath(); g.roundRect(x, y, ww, hh, 22); g.clip(); g.drawImage(img, 0, top * s, img.width, bh * s, x, y, ww, hh); g.restore(); return [x, y, ww / 990, top]; };
    const slide = (a, b) => t < a ? 1 : t >= b ? -1 : 0, mv = (a) => (1 - ease((t - a) / .28)) * w;     // 横から入れかわる
    const icon = (y, s) => { g.save(); g.beginPath(); g.roundRect(w / 2 - s / 2, y, s, s, s * .22); g.clip(); g.drawImage(IM.icon, w / 2 - s / 2, y, s, s); g.restore(); };
    const title = () => { icon(330, 420); big('中小企業診断士', 890, 112, '#fff'); big('学習アプリ', 1030, 128, '#f5c44e'); txt(g, 'App Store で配信中', w / 2, 1170, 52, '#c4cbea'); };
    const S1 = d => { g.save(); g.translate(d, 0); const u = t - P.b - .15, ans = 1.05; big(u < ans ? '問題を解いて、戦う。' : '正解で、会心の一撃！', 200, 88, u < ans ? '#fff' : '#f5c44e'); const im = u < ans ? IM.question : critAt((u - ans) * .8), [x, y, k, top] = shot(im, 110, 1330, 290, 880); if (u > ans - .3 && u < ans) { const e = (u - ans + .3) / .3; g.fillStyle = `rgba(255,255,255,${.5 * (1 - e)})`; g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(x + 500 * k, y + (1232 - top) * k, 24 + 90 * e, 0, 7); g.fill(); g.stroke(); } g.restore(); };
    const S2 = d => { g.save(); g.translate(d, 0); const u = clamp((t - P.c) / 2.1); big('1次7科目 ＋ 2次4事例', 200, 84, '#fff'); shot(IM.world, 1990 - 1330 - 560 * ease(u), 1330, 290, 880); g.restore(); };
    const S3 = d => { g.save(); g.translate(d, 0); big('オリジナル問題', 170, 70, '#fff'); big('1,100問', 300, 170, '#f5c44e', pop(t - P.d - .1)); const v = t - P.d; shot(IM.dungeon, 118, 2020, 430, 490, -262); shot(IM.home, 118, 2020, 430, 490, 262); g.restore(); };
    const S4 = d => { g.save(); g.translate(d, 0); big('安心して、続けられる', 190, 88, '#fff'); [['広告なし', '#f5c44e'], ['登録不要', '#7ee08a'], ['オフラインOK', '#5ec8f2']].forEach(([s, c], i) => { const k = pop(t - P.e - .1 - i * .3); if (k <= 0) return; g.save(); g.translate(w / 2, 400 + i * 190); g.scale(k, k); g.fillStyle = '#101638'; g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.roundRect(-380, -78, 760, 156, 30); g.fill(); g.stroke(); txt(g, s, 0, 4, 88, c); g.restore(); }); shot(IM.log, 100, 700, 960, 700); g.restore(); };
    const S5 = d => { g.save(); g.translate(d, 0); icon(170, 300); big('中小企業診断士', 575, 92, '#fff'); big('学習アプリ', 690, 104, '#f5c44e'); g.fillStyle = '#101638'; g.strokeStyle = '#f5c44e'; g.lineWidth = 8; g.beginPath(); g.roundRect(80, 800, w - 160, 400, 34); g.fill(); g.stroke(); const on = Math.floor(t * 2.2) % 2; txt(g, '① チャンネル名をタップ', 130, 905, 66, on ? '#fff' : '#f5c44e', 'MP', 'left'); txt(g, '② プロフィールのリンクへ', 130, 1010, 66, on ? '#f5c44e' : '#fff', 'MP', 'left'); txt(g, 'App Store で「中小企業診断士 学習アプリ」と検索', w / 2, 1125, 36, '#c4cbea');
      const by = 1360 + 18 * Math.sin(t * 8); g.fillStyle = '#f5c44e'; g.beginPath(); g.moveTo(190, by + 90); g.lineTo(120, by + 10); g.lineTo(165, by + 10); g.lineTo(165, by - 90); g.lineTo(215, by - 90); g.lineTo(215, by + 10); g.lineTo(260, by + 10); g.closePath(); g.fill(); txt(g, 'チャンネル名はこの下', 300, 1330, 46, '#f5c44e', 'MP', 'left'); txt(g, '※物語はフィクションです', w - 60, 1420, 34, '#aab2d7', 'MP', 'right'); g.restore(); };
    const seq = [[-1, title], [P.b + .05, S1], [P.c - .05, S2], [P.d - .02, S3], [P.e - .05, S4], [P.f - .08, S5]]; let i = 0; while (i < seq.length - 1 && t >= seq[i + 1][0]) i++; const d = i ? mv(seq[i][0]) : 0; if (d > 1) seq[i - 1][1](d - w); seq[i][1](d);
  });
}

// ───── 人物
const cast = [], add = (o, look, seg, ex, vis) => { const a = new Actor(G, { height: 1.75, bodyType: 'masculine', ...o }, seg, ex, vis); dress(a.rig, look); cast.push(a); return a; };
const E = Math.PI / 2, bow = (rig, k) => { rig.bones.Spine.rotation.x += .55 * k; rig.bones.Chest.rotation.x += .45 * k; rig.bones.Head.rotation.x += .2 * k; }, cheer = (rig, k) => { if (k > 0) for (const s of ['Left', 'Right']) aim(rig, s, 1.35, k, .35); };
const tw = at('そこで上司'), bo = at('でも上司'), rm = at('なので転職'), sr = at('出てきた'), nat = at('経営コンサルタントの'); Object.assign(T, { room: rm, type: rm + 1.38, search: sr - .15 });
const land = FALL + .95, HERO = { tie: 0xd02a2a };
// 会社員の姿（落ちるところまで）
add({ seed: 7 }, HERO, [
  { t: 0, clip: 'idle', x: -1.75, y: 0, z: -1.5, ry: -2.2 },
  { t: tw - .35, clip: 'run', x: -1.75, y: 0, z: -1.5, ry: E, to: { x: 6.75, z: -2.3 }, t1: tw + 1.55 },
  { t: tw + 1.55, clip: 'idle', x: 6.75, y: .1, z: -2.3, ry: E },
  { t: rm - .15, clip: 'run', x: 6.75, y: .1, z: -2.3, ry: -E, to: { x: 4.1, z: -1.15 }, t1: rm + .55 },
  { t: rm + .55, clip: 'climb', x: 4.1, y: .1, z: -1.15, ry: Math.PI, to: { y: RY }, t1: rm + 1.3, rate: 2.2, fade: .1 },
  { t: rm + 1.3, clip: 'run', x: 4.1, y: RY, z: -1.15, ry: E, to: { x: 4.85, z: -1.35 }, t1: rm + 1.55, fade: .12 },
  { t: rm + 1.55, clip: 'sitLow', x: 4.85, y: RY, z: -1.35, ry: E - .25, fade: .25 },
  { t: FALL, clip: 'sitLow', x: 4.85, y: RY, z: -1.35, ry: E - .25, to: { x: 5.2, y: CY, z: -1.5 }, t1: land, fall: 1 },
], (rig, t) => {
  if (t < tw) { const k = 1 - ease((t - tw + .5) / .25); rig.bones.Neck.rotation.x -= .28 * k; rig.bones.Head.rotation.x -= .42 * k; }
  bow(rig, ease((t - tw - 1.6) / .3) * (1 - ease((t - bo) / .3)));
  cheer(rig, ease((t - sr - .1) / .22) * (1 - ease((t - sr - 1.5) / .35)) + ease((t - STAMP - .1) / .2) * (1 - ease((t - T0.books) / .3)));
  if (t > T0.books) { const k = ease((t - T0.books - .1) / .3); rig.bones.Head.rotation.x -= .3 * k * (1 - ease((t - T0.bury) / .4)); const b = ease((t - T0.bury - .1) / .5); if (b > 0) for (const s of ['Left', 'Right']) aim(rig, s, 1.45 + .25 * Math.sin(t * 14 + (s === 'Left' ? 2 : 0)), b, .3); }
}, [0, land]);
// 勇者の姿
const run = (t, x, to, t1, y = CY, z = -1.5) => ({ t, clip: 'run', x, y, z, ry: to > x ? E : -E, to: { x: to }, t1, fade: .12 }), st = (t, x, y = CY, ry = E, z = -1.5) => ({ t, clip: 'idle', x, y, z, ry, fade: .15 });
const TH = T0.hit, cl = []; const c0 = T0.rev + .15, slashes = [T0.rev + .95, T0.again + .75, T0.is2 + .05], clim = [];
{ let y = CY; const go = [[slashes[0] + .32, slashes[1] - .55], [slashes[1] + .32, slashes[2] - .42], [slashes[2] + .32, T0.equip - .1]]; go.forEach(([a, b], i) => clim.push([a, b, vy(i), vy(i + 1)])); }
const C3 = [T0.equip + .02, T0.equip + .55];
const hero = add({ seed: 7 }, { top: 0x3a5aa8, bottom: 0x4a3a2c, boots: 0x4a2c16 }, [
  { t: 0, clip: 'idle', x: 5.2, y: CY, z: -1.5, ry: .5 },
  run(T0.battle - .25, 5.2, HX, T0.battle + .35), st(T0.battle + .35, HX, CY, E - .35),
  run(T0.zukan - .1, HX, 11.45, T0.zukan + .95), st(T0.zukan + .95, 11.45, CY, E - .3),
  run(T0.rev - .15, 11.45, 14.95, T0.rev + .6), st(T0.rev + .6, 14.95, CY, E - .2),
  ...clim.flatMap(([a, b, y0, y1], i) => { const m = a + .16; return [run(a, i ? 15.35 : 14.95, 16.78, m, y0, -1.2), { t: m, clip: 'climb', x: 16.78, y: y0, z: -1.2, ry: Math.PI, to: { y: y1 }, t1: b - .14, rate: 3, fade: .08 }, run(b - .14, 16.78, 15.35, b, y1, -1.2), st(b, 15.35, y1, i < 2 ? -E + 2.75 : -E + 2.3, -1.2)]; }),
  { t: C3[0], clip: 'run', x: 15.35, y: vy(3), z: -1.2, ry: E, to: { x: 16.78 }, t1: C3[0] + .12, fade: .08 }, { t: C3[0] + .12, clip: 'climb', x: 16.78, y: vy(3), z: -1.2, ry: Math.PI, to: { y: VTOP }, t1: C3[1], rate: 3, fade: .08 }, run(C3[1], 16.78, 16.0, C3[1] + .18, VTOP, -1.4), st(C3[1] + .18, 16.0, VTOP, .35, -1.4),
  { t: T0.pass + .1, clip: 'run', x: 16.0, y: VTOP, z: -1.4, ry: E, to: { x: 21.3, y: 0, z: -1.5 }, t1: T0.pass + 1.05, arc: 1.3 },
  { t: T0.pass + 1.05, clip: 'idle', x: 21.3, y: 0, z: -1.5, ry: .4 },
], (rig, t) => {
  if (t < T0.battle - .2) { const k = ease((t - land - .45) / .3) * (1 - ease((t - T0.battle + .5) / .25)); aim(rig, 'Right', 1.4, k, .2); rig.bones.Head.rotation.x -= .12 * k; }
  rig.setLevel(t < C3[1] + .35 ? 0 : t < C3[1] + .85 ? 1 : 2);
  slash(rig, (t - TH + .3) / .85); slashes.forEach(s => slash(rig, (t - s + .2) / .5));
  if (t > TH + .6 && t < T0.zukan) cheer(rig, ease((t - TH - .7) / .2) * (1 - ease((t - T0.is1 - .5) / .3)));
  const f = ease((t - T0.forget - .1) / .3) * (1 - ease((t - T0.rev + .1) / .2)); if (f > 0) { for (const s of ['Left', 'Right']) aim(rig, s, 1.15, f * .55, .5); rig.bones.Head.rotation.y += .4 * Math.sin(t * 9) * f; rig.bones.Head.rotation.x -= .15 * f; }
  const g = ease((t - C3[1] - .2) / .25) * (1 - ease((t - T0.pass - .02) / .15)); if (g > 0) aim(rig, 'Right', 1.45, g, .3);
}, [land, T0.pass + 1.05]); gear(hero.rig);
// 合格後の会社員の姿
const EL = [T0.goal - .55, T0.goal + .75], NS = at('経営コンサルタントに');
add({ seed: 7 }, { top: 0x1f2f55, bottom: 0x1f2f55, tie: 0xf5c44e }, [
  { t: 0, clip: 'idle', x: 21.3, y: 0, z: -1.5, ry: .2 },
  { t: NS - .3, clip: 'run', x: 21.3, y: 0, z: -1.5, ry: E, to: { x: 29.35, z: -2.2 }, t1: NS + .75 },
  { t: NS + .75, clip: 'idle', x: 29.35, y: .1, z: -2.2, ry: E - .45 },
  { t: EL[0] - .5, clip: 'run', x: 29.35, y: .1, z: -2.2, ry: E, to: { x: EX, y: 0, z: -.95 }, t1: EL[0] + .1 },
  { t: EL[0] + .1, clip: 'idle', x: EX, y: 0, z: -.95, ry: .3, to: { y: PY }, t1: EL[1], ease: 1 },
  { t: EL[1], clip: 'run', x: EX, y: PY, z: -.95, ry: E, to: { x: LX - .05, z: -1.5 }, t1: EL[1] + .7 },
  { t: EL[1] + .7, clip: 'idle', x: LX - .05, y: PY + .05, z: -1.5, ry: .15 },
], (rig, t) => {
  cheer(rig, ease((t - T0.pass - 1.35) / .25) * (1 - ease((t - NS + .35) / .2)));
  if (t > NS + .7 && t < EL[0] - .4) aim(rig, 'Right', .5 + .2 * Math.sin(t * 7), ease((t - NS - .8) / .2) * (1 - ease((t - EL[0] + .7) / .2)), .5);
  cheer(rig, ease((t - EL[1] - .8) / .25) * (1 - ease((t - T0.promo + .35) / .3)));
}, [T0.pass + 1.05, 1e9]);
const BOSS = { top: 0x6a6a70, bottom: 0x44444c, hair: 0x77706a, tie: 0x2f6a4a, bald: true, mustache: true, belly: .05, brow: .32, mouth: -1 };
add({ seed: 11, height: 1.7 }, BOSS, [{ t: 0, clip: 'sit', x: BX, y: .1, z: -2.5, ry: -E + .35 }], (rig, t) => { const k = ease((t - bo - .1) / .35), d = ease((t - bo - .6) / .5); rig.bones.Head.rotation.y += .55 * k; rig.bones.Chest.rotation.x += .28 * d; rig.bones.Head.rotation.x += .42 * d; if (t > bo - .7 && t < bo) rig.bones.Head.rotation.y += .22 * Math.sin((t - bo) * 16); }, [0, 12]);
add({ seed: 11, height: 1.7 }, { ...BOSS, mouth: 1, brow: -.2 }, [{ t: 0, clip: 'sit', x: 31.95, y: .1, z: -1.9, ry: -E + .3 }], (rig, t) => { rig.bones.Head.rotation.x += .16 + .16 * Math.sin(t * 9); }, [NS - 2, T0.goal + 1]);
const rich = (seed, look, x, y, z, clip = 'idle', ry = 0, ex) => add({ seed, height: 1.66 + (seed % 5) * .03 }, look, [{ t: 0, clip, x, y: y + .04, z, ry, phase: seed * .37 }], ex);
rich(21, { top: 0x7a1f35, bottom: 0x7a1f35, hair: 0x3a2214, skirt: true, brow: -.1 }, TX + 1.2, FH, -2.0, 'idle', .5); rich(22, { top: 0xe9e3d2, bottom: 0x4a4a52, hair: 0x6a5a4a, tie: 0xb08a2a }, TX + .3, FH, -2.1, 'idle', .9); rich(23, { top: 0x26262c, bottom: 0x26262c, tie: 0xe0c050, hair: 0x9a9a9a }, TX + 1.2, 2 * FH, -2.55, 'sit', .2); rich(24, { top: 0x3a6a5a, bottom: 0xd8d0c0, hair: 0x1a1410, skirt: true }, TX + 2.6, 2 * FH, -1.6, 'idle', -.7); rich(25, { top: 0xffffff, bottom: 0x2a3a5a, hair: 0x4a3020 }, TX - 1.2, 3 * FH, -2.55, 'sit', .1);
rich(31, { top: 0xe8e8ee, bottom: 0x3a3a44, hair: 0x201812 }, 2.0, .06, -3.9, 'type', .4); box(G, 1.4, .06, .7, 0xcfc6b4, 2.2, .82, -3.3); for (const s of [-.6, .6]) box(G, .06, .72, .6, 0x8a8a8a, 2.2 + s, .1, -3.3); box(G, .55, .36, .04, 0x20242c, 2.35, .98, -3.35);
for (const [i, x, c] of [[1, 2.2, 0x3a5a8a], [1, 6.9, 0x8a3a3a], [1, 9.4, 0x3a7a5a]]) rich(40 + x | 0, { top: c, bottom: 0x33333c, hair: 0x2a1c14 }, x, OH * i + .45, -1.6, 'idle', .3 - x * .1);
const clap = (rig, t) => { const k = .5 + .5 * Math.sin(t * 22 + rig.height * 40); for (const [s, d] of [['Left', 1], ['Right', -1]]) aim(rig, s, .5, .95, -.02 + .22 * k); };
rich(61, { top: 0xd8a03a, bottom: 0x3a3a44, hair: 0x2a1c14 }, 20.35, 0, -2.4, 'idle', .9, clap); rich(62, { top: 0x7a4a9a, bottom: 0x2a2a34, hair: 0x4a2c1a, skirt: true }, 23.6, 0, -2.3, 'idle', -.8, clap); rich(63, { top: 0x3a8a6a, bottom: 0x2a2a34, hair: 0x181210 }, 24.2, 0, -1.7, 'idle', -1.0, clap);
rich(71, { top: 0x7a1f35, bottom: 0x7a1f35, hair: 0x3a2214, skirt: true }, LX - .9, FH, -1.7, 'idle', .3); rich(72, { top: 0x2f5a6a, bottom: 0x33333c, hair: 0x555555 }, LX - .5, 2 * FH, -2.75, 'sit', 0); rich(73, { top: 0xe8e0c8, bottom: 0x5a4a3a, hair: 0x2a1c14 }, LX - .8, 3 * FH, -1.6, 'idle', -.4); rich(74, { top: 0x4a3a7a, bottom: 0x26262c, hair: 0x8a8a8a }, LX - .5, 4 * FH, -2.75, 'sit', .2);
const shin = voxelImg(IM.shin, .0165, 5); G.add(shin);

// ───── 小道具の動き
const vis = (o, v) => { o.visible = v; };
function props(t) {
  books.forEach((b, i) => { vis(b.m, t > b.t0 && t < T0.zukan + 1.5); if (!b.m.visible) return; if (t < FALL + b.ld * .5) { const y = fallAt(t, b.t0, RY + 2.75, b.y), k = clamp((y - b.y) / 2.4); b.m.position.set(b.x, y, b.z); b.m.rotation.set(b.sp * k * .4, b.ry + b.sp * k, b.rz + b.sp * k * .3); } else { const y1 = CY + .08 + (i % 5) * .09, y = fallAt(t, FALL + b.ld * .5, b.y, y1), k = clamp((b.y - y) / (b.y - y1)); b.m.position.set(lerp(b.x, b.lx, k), y, lerp(b.z, b.lz, k)); b.m.rotation.set(b.sp * (1 - k) * k * 4, b.ry + b.sp * k, b.rz * (1 - k) + b.sp * k * (1 - k) * 3); } });
  trap.rotation.z = -1.75 * ease((t - FALL + .1) / .2);
  // 変身の光
  const bk = clamp((t - land + .15) / .25) * (1 - ease((t - land - .55) / .5)); beam.material.opacity = .85 * bk; beam.scale.set(.6 + .5 * bk, 1, .6 + .5 * bk); vis(beam, bk > 0);
  // バトル
  const app0 = clamp((t - T0.battle + .55) / .3), bk2 = TH + .02, hitK = t - bk2, fl = hitK > 0 && hitK < .5 && Math.floor(hitK * 22) % 2; vis(bat, app0 > 0 && t < T0.zukan + .3 && !fl); const die = ease((t - T0.is1 - .75) / .4);
  bat.position.set(MX + (hitK > 0 ? .28 * Math.exp(-5 * hitK) * Math.cos(hitK * 40) + .15 : 0), CY + .35 + .16 * Math.sin(t * 5), -1.55); bat.rotation.y = -.45; bat.scale.setScalar(Math.max(.001, app0 * (1 + .12 * Math.exp(-12 * Math.abs(hitK))) * (1 - die)));
  const q0 = T0.battle + 1.18; if (t < TH - .05) bpan.show(IM.question, 118, 'q' + (t > TH - .4 ? Math.floor((t - TH + .4) * 40) : ''), t > TH - .4 ? [500, 1232, clamp((t - TH + .4) / .35)] : null); else { const i = crit.indexOf(critAt((t - TH) * .8)); bpan.show(crit[i], 118, 'c' + i); }
  const ck = t - TH; vis(critL, ck > 0 && ck < 1.9); critL.position.set(8.78, CY + 2.35 + .25 * ease(ck / 1.2), -.4); critL.scale.setScalar(ck > 0 ? .9 + .6 * Math.exp(-9 * ck) : .01); critL.material.opacity = 1 - ease((ck - 1.4) / .4);
  spark1(MX - .15, CY + 1.3, -1.1, ck, 1.0); spark2(5.2, CY + 1.3, -1.2, t - land - .35, .9);
  // 図鑑へ飛びこむ用語 → 忘れて、かすんで消える
  zpan.show(IM.sheet, 818, 's');
  cards.forEach((m, i) => { const a = T0.zukan + .55 + i * .27, k = ease((t - a) / .55), f = clamp((t - T0.forget - .05 - i * .07) / 1.5); if (f > 0) { vis(m, f < 1); const an = i * .785 + f * 1.4; m.position.set(ZX - .75 + Math.cos(an) * (.35 + 1.1 * f), CY + 1.3 + f * 2.4 + (i % 3) * .28, -1.4 + Math.sin(an) * .5); m.rotation.set(0, Math.sin(an) * .5, Math.sin(f * 6 + i) * .35); m.material.opacity = 1 - f * f; m.material.color.setHSL(0, 0, 1 - .45 * f); m.scale.setScalar(1); } else { vis(m, k > 0 && k < 1); m.position.set(lerp(10.0, ZX + .1, k), CY + lerp(1.2 + (i % 3) * .3, 1.05, k) + 1.35 * Math.sin(k * Math.PI), lerp(-1.0, -2.45, k)); m.rotation.set(0, 0, (1 - k) * .3 * (i % 2 ? 1 : -1)); m.scale.setScalar(1.15 - .65 * k ** 4); m.material.opacity = 1; m.material.color.set(0xffffff); } });
  // 復習の塔
  tpan.forEach(p => p.show(IM.tower, 118, 't')); epan.show(IM.home, 672, 'h');
  ghosts.forEach((g, i) => { const s = slashes[i], a = clamp((t - s + (i ? .62 : .75)) / .22), k = t - s - .02, v = a > 0 && k < .28, side = i ? 1 : 1; g.m.visible = v && !(k > 0 && Math.floor(k * 24) % 2); const gx = 16.25, gy = vy(i) + .28 + .1 * Math.sin(t * 7); g.m.position.set(gx + (k > 0 ? k * .8 : 0), gy, -1.75); g.m.rotation.y = -.35; g.m.scale.setScalar(Math.max(.001, a)); vis(g.l, a > 0 && k < .75); g.l.position.set(16.3, vy(i) + 1.72, -.7); g.l.scale.setScalar(Math.max(.01, a)); sparkG[i](gx, vy(i) + .8, -1.4, k, .6); });
  const uk = t - C3[1] - .3; vis(up, uk > 0 && t < T0.pass + .1); up.position.set(15.95, VTOP + 2.35, -.6); up.scale.setScalar(uk > 0 ? 1 + .5 * Math.exp(-9 * uk) : .01);
  // 花びら・紙ふぶき・エレベーター
  petals.forEach(([m, a, b, c, d]) => { const k = (t * (.16 + .1 * b) + a) % 1; vis(m, t > T0.pass && t < T0.goal); m.position.set(19 + 6.5 * c + Math.sin(t * 2 + a * 9) * .3, 4.4 * (1 - k), -3.4 * d); m.rotation.set(t * 3 + a * 9, t * 2 + b * 9, 0); });
  conf.forEach(([m, a, b, c, d]) => { const s = T0.goal + .95 + a * .35, k = t - s; vis(m, k > 0 && t < T0.promo + .6); m.position.set(LX - .3 + (c - .5) * 3.6, PY + 3.5 - (.55 + .5 * b) * Math.max(0, k) * 1.1 + .0, -.4 - 2.2 * d); if (m.position.y < PY + .08) m.position.y = PY + .08; m.rotation.set(k * 5 + a * 9, k * 4 + b * 9, 0); });
  lift.position.set(EX, PY * ease((t - EL[0] - .1) / (EL[1] - EL[0] - .1)), -1.05);
  // シン（主人公の後ろをついていく）
  const h = t < T0.pass + 1.05 ? hero.rig.object : cast[2].rig.object, sv = t > land + .4 && t < T0.promo + .8; vis(shin, sv); if (sv) { const inT = t > c0 + .5 && t < C3[1] + .1, up2 = t > T0.goal - .8 && t < EL[1] + .5, k = t > EL[1] + .4; const tx = h.position.x - (inT ? .5 : .95), ty = h.position.y; shin.position.set(k ? LX - 1.25 + .1 : tx, ty + (inT || up2 ? .95 : .0) + Math.abs(Math.sin(t * 9)) * (inT ? .08 : .13), k ? -1.0 : inT ? -.75 : -1.0); shin.scale.setScalar(ease((t - land - .4) / .25) * (up2 ? .7 : 1)); }
}

// ───── カメラ：[秒, x, 床の高さ, 距離, 見下ろす高さ, 床の位置(画面の上から 0〜1)]
const K = [[0, -4.25, 0, 13.6, .6], [tw - .9, -3.2, 0, 8.4, .4], [tw - .4, -2.4, 0, 6.6, .3], [tw + .5, 1.6, .1, 6.7, .35], [tw + 1.5, 7.35, .1, 6.5, .3], [bo - .25, 7.75, .1, 6.2, .25], [bo + .75, 8.45, .1, 5.7, .15], [rm - .1, 8.1, .1, 5.9, .2], [rm + .55, 4.9, -.7, 6.8, .4], [rm + 1.35, 4.9, RY, 6.4, .35], [sr - .3, 5.15, RY, 5.7, .15], [nat + 1.6, 5.35, RY, 5.3, .1], [T0.books + .9, 5.3, RY, 5.9, .25], [FALL - .1, 5.0, RY, 6.1, .3], [FALL + .5, 5.1, -7.2, 7.2, .3], [land + .1, 5.2, CY, 6.6, .3], [T0.battle - .4, 5.5, CY, 5.9, .2], [T0.battle + .5, 8.55, CY, 7.3, .2], [TH - .1, 8.6, CY, 6.9, .15], [TH + .35, 8.75, CY, 6.6, .1], [T0.is1 + 1.5, 8.7, CY, 7.0, .2], [T0.zukan + 1.0, 12.15, CY, 6.6, .25], [T0.forget + .7, 11.65, CY, 6.6, .2], [T0.rev + .55, 15.7, CY, 5.9, .2], ...clim.flatMap(([a, b, y0, y1]) => [[a + .02, 15.95, y0, 5.7, .15], [b + .05, 15.95, y1, 5.8, .15]]), [C3[1] + .1, 15.95, VTOP, 6.4, .3], [T0.pass, 15.9, VTOP, 6.1, .2], [T0.pass + .75, 20.6, .6, 7.0, .3], [T0.pass + 1.3, 21.9, 0, 6.5, .25], [NS - .35, 22.0, 0, 6.2, .2], [NS + .7, 30.5, .1, 7.0, .3], [EL[0] - .5, 30.7, .1, 6.8, .25], [EL[0] + .15, 35.4, .2, 7.4, .4], [EL[1] - .1, 36.1, PY - .5, 7.8, .4], [EL[1] + .75, LX + .05, PY, 7.0, .35], [T0.buy + .7, LX + .1, PY, 6.2, .2]];
const cam = new THREE.PerspectiveCamera(46, W / H, .1, 200), TAN = Math.tan(23 * Math.PI / 180);
function cr(i, k, j) { const p = q => K[clamp(q, 0, K.length - 1)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2), h = c[0] - b[0], tan = (u, v, w) => { const s1 = (v[j] - u[j]) / Math.max(.001, v[0] - u[0]), s2 = (w[j] - v[j]) / Math.max(.001, w[0] - v[0]); return s1 * s2 <= 0 ? 0 : 2 * s1 * s2 / (s1 + s2); }, m1 = i ? tan(a, b, c) * h : 0, m2 = i < K.length - 2 ? tan(b, c, d) * h : 0, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * b[j] + (k3 - 2 * k2 + k) * m1 + (-2 * k3 + 3 * k2) * c[j] + (k3 - k2) * m2; }
function camera(t) {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const k = clamp((t - K[i][0]) / (K[i + 1][0] - K[i][0])), [x, y, d, u] = [1, 2, 3, 4].map(j => cr(i, k, j));
  // 足もとが画面の77%の高さに来る向き。その下は床の断面だけが少し見える（地面を大きく映さない）
  const cy = y + (.27 + .075 * clamp((d - 7) / 6)) * 2 * TAN * d, pos = new THREE.Vector3(x + .3, cy + u, d - 1.8), look = new THREE.Vector3(x, cy, -1.8); let sh = 0; for (const [s, g] of [[TH, .1], [FALL, .07], [land, .12], ...slashes.map(s => [s, .05])]) if (t > s) sh += g * Math.exp(-9 * (t - s)) * Math.sin((t - s) * 70);
  // 最後はスマホの画面いっぱいまで寄る
  const z = ease((t - T0.promo + .15) / .85); if (z > 0) { const f = new THREE.Vector3(PXX, PYY + PH / 2, PZ + PH / 2 / TAN); pos.lerp(f, z); look.lerp(new THREE.Vector3(PXX, PYY + PH / 2, PZ), z); }
  cam.position.copy(pos); cam.position.y += sh; cam.lookAt(look.x, look.y + sh, look.z); sun.target.position.set(look.x, look.y, -2); sun.position.set(look.x - 5, look.y + 13, 15); return look;
}
// 遠くの物は描かない（速くするため）
const zone = G.children.filter(o => o.isMesh || o.isGroup).filter(o => !cast.some(a => a.rig.object === o)), bs = zone.map(o => { const b = new THREE.Box3().setFromObject(o), s = b.getBoundingSphere(new THREE.Sphere()); return [o, s.center.x, s.center.y, s.radius, s.center.z]; }), dyn = new Set([...books.map(b => b.m), trap, beam, bat, critL, ...cards, up, lift, shin, ...ghosts.flatMap(g => [g.m, g.l]), ...petals.map(p => p[0]), ...conf.map(p => p[0])]);
G.traverse(o => { if (o.isMesh && o.material?.type === 'MeshBasicMaterial' && o.geometry?.type === 'BoxGeometry') dyn.add(o); });
window.draw = t => { cast.forEach(a => a.at(t)); screen(t); sl.intensity = 5 * ease((t - T.type) / .3); const l = camera(t), wide = cam.position.z + 1.8; bs.forEach(([o, x, y, r, z]) => { if (!dyn.has(o)) o.visible = z < -12 || (Math.abs(x - l.x) < r + wide * .45 + 2.5 && Math.abs(y - l.y) < r + wide * .75 + 2.5); }); props(t); if (t > T0.goal - 1) promo(t); light(l.x, l.y); R.render(S, cam); return true; };
window.frame = t => { draw(t); return R.domElement.toDataURL('image/jpeg', .93); }; window.END = END; window.marks = { T0, TH, land, slashes, C3, EL, clim, tw, bo, rm, sr, NS, END, P };
draw(+(new URLSearchParams(location.search).get('t') || 0)); window.ready = true;
