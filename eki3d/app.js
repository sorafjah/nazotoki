import * as T from './lib/three.module.min.js';
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';

const $ = s => document.querySelector(s), cv = $('#c');
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rd = new T.WebGLRenderer({ canvas: cv, antialias: true });
rd.setPixelRatio(Math.min(devicePixelRatio, 2));
rd.toneMapping = T.NeutralToneMapping; rd.toneMappingExposure = 1;
rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap; rd.shadowMap.autoUpdate = false;
const scene = new T.Scene(); scene.background = new T.Color('#0a1024');
const cam = new T.PerspectiveCamera(70, 1, .05, 60); cam.rotation.order = 'YXZ';
{ const p = new T.PMREMGenerator(rd); scene.environment = p.fromScene(new RoomEnvironment(), .04).texture; }

/* ---------- 音 ---------- */
let ac = null, mute = false;
const tone = (f, at = 0, len = .12, type = 'sine', vol = .13, f2) => {
  if (mute) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume();
    const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
  } catch (e) {}
};
const sTap = () => tone(520, 0, .06, 'triangle'), sNo = () => { tone(170, 0, .09, 'square', .05); tone(150, .1, .1, 'square', .05); };
const sGet = () => [659, 880, 1175].forEach((f, i) => tone(f, i * .08, .25, 'triangle'));
const sOpen = () => { tone(140, 0, .3, 'sawtooth', .06, 70); [523, 659, 784].forEach((f, i) => tone(f, .15 + i * .1, .3, 'triangle')); };

/* ---------- 質感(絵はコードで描く) ---------- */
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);
const tex = (w, h, fn, rx = 1, ry = 1) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
};
const grain = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } };
const floorT = tex(512, 512, (g, w, h) => {
  g.fillStyle = '#4b4740'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 118 + rnd() * 16 + ((x + y) % 2) * 26; g.fillStyle = `rgb(${v},${v - 4},${v - 14})`; g.fillRect(x * 128 + 2, y * 128 + 2, 124, 124); }
  grain(g, w, h, 9000, .1);
}, 3, 3);
const wallT = tex(512, 512, (g, w, h) => { g.fillStyle = '#d8d2c0'; g.fillRect(0, 0, w, h); grain(g, w, h, 12000, .06); }, 3, 2);
const woodT = (c1, c2) => tex(512, 256, (g, w, h) => {
  g.fillStyle = c1; g.fillRect(0, 0, w, h); g.strokeStyle = c2;
  for (let i = 0; i < 60; i++) { g.globalAlpha = .1 + rnd() * .3; g.lineWidth = .5 + rnd() * 2; const y = rnd() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rnd() * 14 - 7, w * .6, y + rnd() * 14 - 7, w, y); g.stroke(); }
  g.globalAlpha = 1;
});
const plankT = tex(512, 512, (g, w, h) => {
  for (let i = 0; i < 4; i++) { const v = rnd() * 14; g.fillStyle = `rgb(${92 + v},${60 + v},${38 + v})`; g.fillRect(i * 128, 0, 126, h); g.fillStyle = '#2a190e'; g.fillRect(i * 128 + 125, 0, 3, h); }
  g.strokeStyle = '#3a2414'; for (let i = 0; i < 90; i++) { g.globalAlpha = .25; const x = rnd() * w; g.beginPath(); g.moveTo(x, rnd() * h); g.lineTo(x + rnd() * 6 - 3, rnd() * h); g.stroke(); } g.globalAlpha = 1;
}, 5, 1);
const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .65, envMapIntensity: .35, ...o });
const mWood = M('#fff', { map: woodT('#8a5a34', '#4a2c16'), roughness: .5 }), mDark = M('#23283a', { roughness: .4, metalness: .5 }), mSteel = M('#aab4c4', { roughness: .3, metalness: .85, envMapIntensity: .8 }), mBrass = M('#c9973c', { roughness: .28, metalness: .95, envMapIntensity: .9 }), mBlack = M('#14181c', { roughness: .4 });

/* ---------- 部品 ---------- */
const mesh = (geo, mat, p, x = 0, y = 0, z = 0, sh = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = sh; p.add(m); return m; };
const box = (p, w, h, d, mat, x, y, z, r = 0) => mesh(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d), mat, p, x, y, z);
const cyl = (p, r1, r2, h, mat, x, y, z, seg = 24) => mesh(new T.CylinderGeometry(r1, r2, h, seg), mat, p, x, y, z);
const grp = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
const act = (o, name, f) => { o.userData.act = { name, f }; return o; };
const objs = {}; const reg = (n, o) => (objs[n] = o);
const HALF = 3.9;
const wall = deg => { const a = deg * Math.PI / 180, g = grp(scene, Math.sin(a) * HALF, 0, -Math.cos(a) * HALF); g.rotation.y = -a; return g; };
const front = wall(0), right = wall(90), backW = wall(180), left = wall(270);

/* ---------- うごき ---------- */
const anims = new Set();
const tween = (ms, f) => new Promise(ok => { const a = { t: 0, ms: reduce ? 1 : ms, f, ok }; anims.add(a); });
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const jiggle = o => { if (o.userData.jig) return; o.userData.jig = 1; const x = o.position.x; tween(320, t => { o.position.x = x + Math.sin(t * 20) * .012 * (1 - t); }).then(() => { o.position.x = x; o.userData.jig = 0; }); };
let shN = 3; const shadow = () => { shN = 3; };

/* ---------- 部屋 ---------- */
const mWall = M('#fff', { map: wallT, roughness: .95 }), mPlank = M('#fff', { map: plankT, roughness: .55 });
{
  const f = mesh(new T.PlaneGeometry(8, 8), M('#fff', { map: floorT, roughness: .38, envMapIntensity: .5 }), scene); f.rotation.x = -Math.PI / 2; f.castShadow = false;
  const c = mesh(new T.PlaneGeometry(8, 8), M('#b9b3a3', { roughness: 1 }), scene, 0, 4, 0); c.rotation.x = Math.PI / 2; c.castShadow = false;
  [-2.6, 0, 2.6].forEach(x => box(scene, .2, .22, 8, mWood, x, 3.9, 0));
  const panel = (g, w, h, x, y) => { const m = mesh(new T.BoxGeometry(w, h, .1), mWall, g, x, y, -.06); m.castShadow = false; };
  [right, backW, left].forEach(g => { panel(g, 8, 4, 0, 2); box(g, 8, 1.1, .04, mPlank, 0, .55, .01); box(g, 8, .07, .09, mWood, 0, 1.12, .03); });
  [-2.65, 2.65].forEach(x => { panel(front, 2.7, 4, x, 2); box(front, 2.7, 1.1, .04, mPlank, x, .55, .01); box(front, 2.7, .07, .09, mWood, x, 1.12, .03); });
  panel(front, 2.6, 1.4, 0, 3.3);
  [-1.34, 1.34].forEach(x => box(front, .12, 2.7, .2, mWood, x, 1.35, .03)); box(front, 2.8, .14, .2, mWood, 0, 2.67, .03);
}
/* 外(夜明けのホームと電車) */
const outside = grp(front, 0, 0, -.2); outside.visible = false;
{
  const sky = mesh(new T.PlaneGeometry(110, 30), new T.MeshBasicMaterial({ map: tex(16, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#6fa8dc'); l.addColorStop(.55, '#ffd9a0'); l.addColorStop(.75, '#ff9e6b'); l.addColorStop(1, '#c86b5a'); g.fillStyle = l; g.fillRect(0, 0, w, h); }), toneMapped: false }), outside, 0, 7, -13, false);
  sky.receiveShadow = false;
  mesh(new T.CircleGeometry(1.1, 40), new T.MeshBasicMaterial({ color: '#fff4cf', toneMapped: false }), outside, 8.2, 3.1, -12.9, false);
  box(outside, 60, .1, 12, M('#7d6a5c', { roughness: 1 }), 0, -.75, -9); [-4.7, -6.1].forEach(z => box(outside, 60, .1, .08, mSteel, 0, -.62, z));
  for (let i = 0; i < 30; i++) box(outside, .3, .06, 2.4, mWood, -15 + i, -.68, -5.4);
  [[-7, 3.6], [0, 2.4], [7.5, 3.2], [13, 4]].forEach(([x, q]) => { const m = mesh(new T.SphereGeometry(q, 32, 16), M('#6b7f86', { roughness: 1 }), outside, x, -1.4, -12, false); m.scale.set(1.8, 1, .2); });
  box(outside, 24, .1, 4, M('#b7ae9c'), 0, -.06, -2); box(outside, 24, .02, .28, M('#f4c20d'), 0, 0, -3.2);
  const tr = reg('train', grp(outside, -16, 0, -5.4)), cream = M('#fff1d2', { roughness: .35 }), red = M('#d8483a', { roughness: .35 }), glass = M('#ffe9a8', { emissive: '#ffcf70', emissiveIntensity: .7 });
  box(tr, 9, 1.4, 1.8, cream, 0, 2.05, 0, .16); box(tr, 9.02, .9, 1.82, red, 0, 1, 0, .1); box(tr, 8.6, .16, 1.5, M('#8b93a3'), 0, 2.82, 0, .06);
  box(tr, 8.6, .5, 1.5, mDark, 0, .25, 0, .05); [-3.4, -2.4, 2.4, 3.4].forEach(x => { cyl(tr, .38, .38, .14, mSteel, x, -.2, .72, 28).rotation.x = Math.PI / 2; });
  box(tr, .04, .8, 1.3, M('#3a4a63', { roughness: .15 }), 4.5, 2.2, 0, .015); [-.55, .55].forEach(z => { mesh(new T.SphereGeometry(.13, 16, 12), M('#fff', { emissive: '#fff3c0', emissiveIntensity: 1.5 }), tr, 4.5, 1.25, z); });
  for (let i = 0; i < 6; i++) box(tr, .95, .68, .04, glass, -3.6 + i * 1.44, 2.1, .91, .02);
}
const shutter = reg('shutter', grp(front, 0, 0, -.16));
{
  const slat = M('#8b95a8', { metalness: .6, roughness: .45 });
  for (let i = 0; i < 18; i++) box(shutter, 2.7, .143, .05, slat, 0, .075 + i * .15, i % 2 ? .012 : 0, .02);
  box(shutter, .5, .06, .08, mDark, 0, .3, .05);
}
/* 改札 */
const gate = reg('gate', grp(front, 0, 0, 1)); const flaps = [];
const lampM = M('#400', { emissive: '#ff3020', emissiveIntensity: .1 });
let gateSlot;
{
  [-.75, .75].forEach(x => { box(gate, .3, 1, .9, mSteel, x, .5, 0, .05); box(gate, .32, .06, .92, mDark, x, 1.01, 0, .02); });
  [-1, 1].forEach(s => { const h = grp(gate, s * .6, .72, .1); box(h, .56, .34, .05, M('#e0523f', { roughness: .4 }), -s * .29, 0, 0, .03); flaps.push([h, s]); });
  gateSlot = act(reg('gateSlot', grp(gate, .75, 1.04, .2)), 'gateSlot', useGate);
  box(gateSlot, .22, .03, .34, M('#e9edf2'), 0, .005, 0, .012); box(gateSlot, .14, .012, .03, mBlack, 0, .025, .06); mesh(new T.ConeGeometry(.035, .06, 3), M('#2a9d55'), gateSlot, 0, .025, .125).rotation.set(-Math.PI / 2, 0, 0);
  mesh(new T.SphereGeometry(.045, 20, 14), lampM, gate, .75, 1.07, -.25);
}
/* ---------- しかけ1 ランプとロッカー ---------- */
const SHAPES = ['#e4483b', '#2f7de1', '#f4c20d', '#2a9d55'];
const shapeGeo = [new T.ConeGeometry(.5, .9, 32), new T.SphereGeometry(.5, 32, 20), new T.BoxGeometry(.8, .8, .8), new T.TorusGeometry(.36, .16, 16, 36)];
// ならび順(左から)と ひもの長さ。ロッカーは長さの順がちがう
const LAMP = [{ s: 2, l: 1.0 }, { s: 0, l: .4 }, { s: 3, l: 1.3 }, { s: 1, l: .7 }];
const lampG = reg('lamps', grp(scene, 0, 3.85, -1.9)), shadeM = [];
LAMP.forEach((q, i) => {
  const x = -1.05 + i * .7; cyl(lampG, .012, .012, q.l, mBlack, x, -q.l / 2, 0, 8); cyl(lampG, .06, .06, .04, mBrass, x, 0, 0);
  const m = M(SHAPES[q.s], { emissive: SHAPES[q.s], emissiveIntensity: .75, roughness: .4 }); shadeM.push(m);
  const s = mesh(shapeGeo[q.s], m, lampG, x, -q.l - .12, 0); s.scale.setScalar(.32); s.castShadow = false;
});
const locker = reg('locker', grp(right, -1.65, 0, .3));
const door = grp(locker, -.42, 0, .27); let lockOpen = false;
const LOCKLEN = [.3, .1, .4, .2], lock = [1, 1, 1, 1], lockAns = LOCKLEN.map(l => LAMP.find(q => Math.abs(q.l - l * 3 - .1) < .01).s), lockS = [];
{
  const body = M('#4f6f8f', { roughness: .45, metalness: .35 }), inner = M('#26364a');
  [-.45, .45, 1.35].forEach(x => box(locker, .04, 2.1, .52, body, x, 1.05, 0));
  box(locker, 1.8, .05, .54, body, .45, 2.1, 0); box(locker, 1.8, .06, .54, body, .45, .03, 0); box(locker, 1.8, 2.1, .03, inner, .45, 1.05, -.25);
  box(locker, .86, 2, .04, body, .9, 1.05, .25, .015); box(locker, .05, .2, .05, mSteel, .58, 1.05, .29, .015);
  box(door, .86, 2, .04, body, .43, 1.05, 0, .015); box(door, .05, .2, .05, mSteel, .1, .7, .04, .015);
  [1.85, 1.91, 1.79].forEach(y => { box(door, .4, .02, .01, inner, .43, y, .022); box(locker, .4, .02, .01, inner, .9, y, .272); });
  const pl = grp(door, .45, 1.28, .03); box(pl, .74, .72, .03, M('#e8e3d4', { roughness: .8 }), 0, 0, 0, .02); box(pl, .66, .025, .02, mWood, 0, .31, .022);
  LOCKLEN.forEach((l, i) => {
    const x = -.255 + i * .17; box(pl, .008, l, .008, mBlack, x, .31 - l / 2, .022);
    const g = act(grp(pl, x, .31 - l - .065, .045), 'lock' + i, () => turnLock(i)); reg('lock' + i, g);
    const hit = box(g, .165, .19, .02, new T.MeshBasicMaterial({ visible: false }), 0, 0, 0); hit.castShadow = false;
    lockS.push(g); drawLock(i);
  });
  box(locker, .82, .04, .46, inner, 0, .95, 0);
}
function drawLock(i) {
  const g = lockS[i]; if (g.children[1]) { g.remove(g.children[1]); }
  const m = mesh(shapeGeo[lock[i]], M(SHAPES[lock[i]], { roughness: .35 }), g, 0, 0, .02); m.scale.set(.125, .125, .06);
}
const driver = act(reg('driver', grp(locker, 0, 1.02, .05)), 'driver', () => take('driver', driver));
{ const h = mesh(new T.CapsuleGeometry(.04, .16, 6, 16), M('#e4483b', { roughness: .3 }), driver, -.12, .04, 0); h.rotation.z = Math.PI / 2; const s = cyl(driver, .013, .013, .26, mSteel, .12, .04, 0); s.rotation.z = Math.PI / 2; }
driver.visible = false;
function turnLock(i) {
  if (lockOpen) return; lock[i] = (lock[i] + 1) % 4; drawLock(i); tone(440 + lock[i] * 80, 0, .07, 'triangle');
  if (lock.every((s, k) => s === lockAns[k])) {
    lockOpen = true; driver.visible = true; sOpen(); tween(1100, t => { door.rotation.y = -ease(t) * 1.9; shadow(); }).then(() => aim(VIEW.lockIn));
  }
}
/* ---------- しかけ2 ベンチの下 ---------- */
const bench = reg('bench', grp(backW, 0, 0, .75)); const fuses = {};
const mkFuse = p => { const g = grp(p); const b = cyl(g, .04, .04, .16, M('#cfe6ff', { transparent: true, opacity: .55, roughness: .1 }), 0, 0, 0); b.rotation.z = Math.PI / 2; [-.1, .1].forEach(x => { cyl(g, .045, .045, .06, mBrass, x, 0, 0).rotation.z = Math.PI / 2; }); const w = cyl(g, .005, .005, .2, mBrass, 0, 0, 0, 6); w.rotation.z = Math.PI / 2; return g; };
{
  for (let i = 0; i < 4; i++) box(bench, 2.4, .05, .12, mWood, 0, .48, -.2 + i * .135, .015);
  for (let i = 0; i < 3; i++) box(bench, 2.4, .12, .04, mWood, 0, .68 + i * .16, -.3 - i * .025, .015);
  [-1, 1].forEach(x => { box(bench, .06, .46, .06, mDark, x, .23, -.2); box(bench, .06, .46, .06, mDark, x, .23, .2); box(bench, .06, .06, .5, mDark, x, .44, 0); box(bench, .06, .7, .05, mDark, x, .75, -.33); });
  const f = act(reg('fuse', mkFuse(bench)), 'fuse', () => take('fuse', f)); f.position.set(.62, .4, -.1); fuses.found = f;
  box(f, .05, .012, .16, M('#e9dfb8'), 0, .045, 0);
  const hit = mesh(new T.SphereGeometry(.13), new T.MeshBasicMaterial({ visible: false }), f); hit.castShadow = false;
}
/* ---------- しかけ3 配電ばん ---------- */
const panel = reg('panel', grp(left, 1.5, 1.6, .08)); const cover = act(reg('cover', grp(panel, 0, 0, .14)), 'cover', useCover);
const CW = 4, CH = 3, TS = .2;
// 0上 1右 2下 3左 の つながり
const BASE = { I: [1, 3], L: [0, 1] };
const GRID = [['L', 1], ['L', 3], ['L', 2], ['L', 1], ['I', 0], ['I', 0], ['I', 1], ['L', 3], ['L', 2], ['L', 1], ['L', 0], ['I', 1]];
const tiles = []; let coverOff = false, fuseIn = false, power = false;
const mWireOff = M('#5b6273', { roughness: .5 }), mWireOn = M('#ffd23f', { emissive: '#ffb000', emissiveIntensity: 1.3 });
const plugG = grp(panel, -.52, .2, .045), bulbM = M('#eef', { transparent: true, opacity: .85, roughness: .15, emissive: '#ffcc55', emissiveIntensity: 0 });
{
  box(panel, 1.36, .92, .14, M('#59657a', { metalness: .4, roughness: .5 }), 0, 0, 0, .02); box(panel, 1.26, .82, .02, M('#1b2233'), 0, 0, .07);
  const tileM = M('#323c55', { roughness: .6 });
  GRID.forEach(([k, r], i) => {
    const g = act(grp(panel, -.3 + (i % CW) * TS, .2 - (i / CW | 0) * TS, .09), 'tile' + i, () => turnTile(i)); reg('tile' + i, g);
    box(g, .188, .188, .03, tileM, 0, 0, 0, .012); const w = [];
    BASE[k].forEach(d => { const a = -d * Math.PI / 2, s = box(g, .036, .11, .02, mWireOff, -Math.sin(a) * .045, Math.cos(a) * .045, .02); s.rotation.z = a; w.push(s); });
    tiles.push({ g, k, r, w, rot: -r * Math.PI / 2 }); g.rotation.z = -r * Math.PI / 2;
  });
  act(reg('plug', plugG), 'plug', usePlug); box(plugG, .2, .15, .03, M('#e8e3d4'), 0, 0, .015, .01); [-.065, .065].forEach(x => box(plugG, .03, .09, .05, mBrass, x, 0, .045));
  fuses.hole = box(plugG, .09, .03, .01, mBlack, 0, 0, .035);
  const b = grp(panel, .52, -.2, .07); mesh(new T.SphereGeometry(.045, 24, 16), bulbM, b, 0, 0, .0); cyl(b, .035, .035, .05, mBrass, 0, 0, 0).rotation.x = Math.PI / 2;
  box(cover, 1.34, .9, .04, M('#7a879c', { metalness: .5, roughness: .42 }), 0, 0, 0, .02);
  mesh(new T.ShapeGeometry(new T.Shape([[.03, .16], [-.09, -.02], [-.015, -.02], [-.04, -.17], [.09, .03], [.01, .03]].map(p => new T.Vector2(p[0], p[1])))), M('#ffd23f', { side: T.DoubleSide }), cover, 0, 0, .023, false);
  [[-.58, .36], [.58, .36], [-.58, -.36], [.58, -.36]].forEach(([x, y]) => { const s = grp(cover, x, y, .025); cyl(s, .036, .036, .02, mSteel, 0, 0, 0).rotation.x = Math.PI / 2; box(s, .056, .01, .006, mBlack, 0, 0, .011); box(s, .01, .056, .006, mBlack, 0, 0, .011); });
}
const conns = t => BASE[t.k].map(d => (d + t.r) % 4);
function flow() {
  const on = new Set(); let lit = false;
  if (fuseIn) {
    const st = conns(tiles[0]).includes(3) ? [0] : [];
    while (st.length) {
      const i = st.pop(); if (on.has(i)) continue; on.add(i); const x = i % CW, y = i / CW | 0;
      for (const d of conns(tiles[i])) {
        const nx = x + [0, 1, 0, -1][d], ny = y + [-1, 0, 1, 0][d];
        if (i === CW * CH - 1 && d === 1) lit = true;
        if (nx < 0 || ny < 0 || nx >= CW || ny >= CH) continue;
        const j = ny * CW + nx; if (conns(tiles[j]).includes((d + 2) % 4)) st.push(j);
      }
    }
  }
  tiles.forEach((t, i) => t.w.forEach(w => { w.material = on.has(i) ? mWireOn : mWireOff; }));
  return lit;
}
function turnTile(i) {
  if (power) return; const t = tiles[i]; t.r = (t.r + 1) % 4; const a = t.rot; t.rot -= Math.PI / 2; const b = t.rot;
  tone(300, 0, .05, 'square', .05); tween(140, k => { t.g.rotation.z = a + (b - a) * k; });
  if (flow()) powerOn();
}
/* ---------- しかけ4 つみ木と きっぷ売り場 ---------- */
const CUBES = [[0, 0, 0], [0, 1, 0], [0, 2, 0], [1, 2, 0], [0, 0, 1], [2, 0, 1], [2, 1, 1], [1, 0, 2]]; // x, 高さ, 奥→手前
const PLAN = Array(9).fill(0); CUBES.forEach(([x, , z]) => { PLAN[z * 3 + x] = 1; });
const ped = reg('ped', grp(left, -1.5, 0, .85)), statue = grp(ped, 0, 1.05, 0);
{
  box(ped, .8, .9, .8, mWood, 0, .45, 0, .03); cyl(ped, .4, .42, .08, mBrass, 0, .94, 0, 48);
  box(statue, .62, .05, .62, M('#f2eee2', { roughness: .5 }), 0, 0, 0, .02); box(statue, .62, .056, .06, M('#e4483b'), 0, 0, .3, .02);
  const m = M('#39a7a0', { roughness: .4 }); CUBES.forEach(([x, y, z]) => box(statue, .172, .172, .172, m, (x - 1) * .175, .115 + y * .175, (z - 1) * .175, .012));
  statue.rotation.set(.12, 2.5, 0); statue.rotation.order = 'XYZ';
}
const vend = reg('vend', grp(right, 1.55, 0, .35)), keys = [], keyOn = Array(9).fill(false); let bought = false;
const mScreen = M('#0c1118', { emissive: '#1d4b7a', emissiveIntensity: 0, roughness: .25 }), mKeyOff = M('#28303f', { emissive: '#3b6ea5', emissiveIntensity: 0 }), mKeyOn = M('#39a7a0', { emissive: '#39d0c4', emissiveIntensity: .9 }), mSign = M('#fff', { emissive: '#fff', emissiveIntensity: 0 });
{
  box(vend, 1.3, 2.1, .7, M('#2a9d55', { roughness: .4 }), 0, 1.05, 0, .06); box(vend, 1.1, 1, .04, mSteel, 0, 1.42, .345, .03); box(vend, .98, .88, .03, mScreen, 0, 1.42, .36, .02);
  mSign.map = mSign.emissiveMap = tex(256, 256, (g, w, h) => { // 上から見た形、という絵
    g.fillStyle = '#0c1a2c'; g.fillRect(0, 0, w, h); const q = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
    q([[128, 134], [198, 168], [128, 202], [58, 168]], '#fff'); q([[58, 168], [128, 202], [128, 246], [58, 212]], '#1f6d68'); q([[198, 168], [128, 202], [128, 246], [198, 212]], '#2b8b85');
    g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.moveTo(72, 40); g.quadraticCurveTo(128, -8, 184, 40); g.quadraticCurveTo(128, 88, 72, 40); g.stroke(); g.beginPath(); g.arc(128, 40, 15, 0, 7); g.fill();
    q([[128, 128], [108, 100], [148, 100]], '#ffd23f'); g.fillStyle = '#ffd23f'; g.fillRect(122, 74, 12, 30);
  });
  mesh(new T.PlaneGeometry(.3, .3), mSign, vend, -.31, 1.42, .378, false);
  for (let i = 0; i < 9; i++) { const g = act(grp(vend, -.02 + (i % 3) * .19, 1.63 - (i / 3 | 0) * .19, .385), 'key' + i, () => pressKey(i)); reg('key' + i, g); keys.push(box(g, .17, .17, .03, mKeyOff, 0, 0, 0, .015)); }
  box(vend, .56, .03, .02, M('#e4483b', { emissive: '#e4483b', emissiveIntensity: .25 }), .17, 1.115, .385);
  box(vend, .5, .16, .05, mBlack, 0, .66, .345, .02); box(vend, .9, .16, .02, M('#fff1d2'), 0, 1.99, .345, .01);
}
const ticket = act(reg('ticket', grp(vend, 0, .66, .4)), 'ticket', () => take('ticket', ticket)); ticket.visible = false;
box(ticket, .3, .015, .17, M('#ffe9b0'), 0, 0, .02); box(ticket, .3, .017, .04, M('#2a9d55'), 0, 0, -.045);
function pressKey(i) {
  if (!power) { sNo(); jiggle(keys[i]); return; } if (bought) return;
  keyOn[i] = !keyOn[i]; keys[i].material = keyOn[i] ? mKeyOn : mKeyOff; tone(keyOn[i] ? 760 : 560, 0, .07, 'triangle');
  if (keyOn.every((k, j) => +k === PLAN[j])) { bought = true; sOpen(); ticket.visible = true; ticket.position.z = .25; tween(900, t => { ticket.position.z = .25 + .2 * ease(t); }); later(() => aim(VIEW.vendOut), 500); }
}
/* ---------- かざり ---------- */
{ // 時計(ほんとうの時刻)
  const c = grp(backW, 0, 2.65, .06); const r = cyl(c, .42, .42, .08, mWood, 0, 0, 0, 48); r.rotation.x = Math.PI / 2; const f = mesh(new T.CircleGeometry(.36, 48), M('#f6f1e2', { emissive: '#f6f1e2', emissiveIntensity: .08 }), c, 0, 0, .042);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, m = box(c, .015, i % 3 ? .04 : .07, .006, mBlack, Math.sin(a) * .31, Math.cos(a) * .31, .046); m.rotation.z = -a; }
  const hand = (l, w) => { const g = grp(c, 0, 0, .052); box(g, w, l, .008, mBlack, 0, l / 2 - .03, 0); return g; }; const hh = hand(.22, .025), mm = hand(.31, .015);
  c.userData.tick = () => { const d = new Date(); mm.rotation.z = -(d.getMinutes()) * Math.PI / 30; hh.rotation.z = -(d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6; }; c.userData.tick(); setInterval(c.userData.tick, 20000);
}
{ // 窓と月
  const w = grp(left, 0, 2.35, .02); box(w, 1.1, 1.2, .08, mWood, 0, 0, 0, .02);
  const v = mesh(new T.PlaneGeometry(.96, 1.06), new T.MeshBasicMaterial({ map: tex(256, 280, (g, W, H) => { const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#0b1538'); l.addColorStop(1, '#2c4a80'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * W, rnd() * H * .7, 1.6, 1.6); g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(178, 80, 28, 0, 7); g.fill(); g.fillStyle = '#0d1a30'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, 210); g.lineTo(60, 170); g.lineTo(120, 220); g.lineTo(190, 185); g.lineTo(W, 230); g.lineTo(W, H); g.fill(); }) }), w, 0, 0, .045, false);
  box(w, .04, 1.1, .03, mWood, 0, 0, .06); box(w, 1, .04, .03, mWood, 0, .02, .06);
}
{ // ポスター
  const poster = (x, fn) => { const p = grp(backW, x, 2.2, .02); box(p, 1.0, 1.3, .04, mWood, 0, 0, 0, .01); mesh(new T.PlaneGeometry(.9, 1.2), M('#fff', { map: tex(360, 480, fn), roughness: .7 }), p, 0, 0, .023, false); };
  poster(-1.7, (g, w, h) => { g.fillStyle = '#f7c77a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e4572e'; g.beginPath(); g.arc(250, 130, 60, 0, 7); g.fill(); g.fillStyle = '#3d6b7d'; g.beginPath(); g.moveTo(0, 330); g.lineTo(130, 150); g.lineTo(260, 330); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(98, 195); g.lineTo(130, 150); g.lineTo(163, 196); g.lineTo(130, 212); g.fill(); g.fillStyle = '#2a5a50'; g.fillRect(0, 325, w, 155); g.fillStyle = '#fff1d2'; g.fillRect(70, 345, 230, 60); g.fillStyle = '#d8483a'; g.fillRect(70, 380, 230, 30); });
  poster(1.7, (g, w, h) => { g.fillStyle = '#bfe3ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f7da1'; g.fillRect(0, 260, w, 220); g.strokeStyle = '#fff'; g.lineWidth = 6; for (let i = 0; i < 4; i++) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, 300 + i * 45 + Math.sin(x / 28 + i) * 8); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(180, 90); g.lineTo(180, 235); g.lineTo(90, 235); g.fill(); g.fillStyle = '#e4483b'; g.beginPath(); g.moveTo(80, 245); g.lineTo(285, 245); g.lineTo(250, 290); g.lineTo(115, 290); g.fill(); });
  const pot = grp(front, -2.6, 0, .6); cyl(pot, .24, .18, .4, M('#b5643c'), 0, .2, 0); for (let i = 0; i < 11; i++) { const l = mesh(new T.SphereGeometry(.12, 10, 8), M('#3f8f4a'), pot, 0, .75, 0); const a = i * 2.4; l.scale.set(.5, 2.6, .18); l.rotation.set(Math.cos(a) * .5, a, Math.sin(a) * .5); l.position.set(Math.sin(a) * .14, .72 + (i % 3) * .08, Math.cos(a) * .14); }
  const bin = grp(front, 2.6, 0, .6); cyl(bin, .24, .2, .7, mSteel, 0, .35, 0); cyl(bin, .255, .255, .06, mDark, 0, .72, 0);
}
/* ---------- あかり ---------- */
scene.environmentIntensity = .28;
const hemi = new T.HemisphereLight('#9db7ff', '#3a3040', .42), moon = new T.DirectionalLight('#9fbcff', .7), spot = new T.SpotLight('#b9ccff', 8, 12, 1.25, .9, 1.4), warm = new T.PointLight('#ffd9a0', 0, 12, 1.4), dawn = new T.DirectionalLight('#ffc890', 0);
scene.add(hemi, moon, spot, spot.target, warm, dawn, dawn.target); moon.position.set(-4, 5, 1); spot.position.set(.6, 3.75, .8); spot.target.position.set(.2, 0, 0); warm.position.set(0, 3.2, .6);
dawn.position.set(2, 4, -10); dawn.target.position.set(0, 0, 2);
spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.0006; spot.shadow.normalBias = .03; spot.shadow.radius = 5; spot.shadow.camera.near = .3;
function powerOn() {
  power = true; sOpen(); tone(60, 0, 1, 'sawtooth', .05, 120);
  tween(1300, t => { const k = t < .5 ? (Math.sin(t * 60) > 0 ? .7 : .15) : 1; bulbM.emissiveIntensity = 3 * k; warm.intensity = 22 * k; spot.intensity = 8 + 14 * k; scene.environmentIntensity = .28 + .22 * k; spot.color.set(k > .5 ? '#ffe6bd' : '#b9ccff'); hemi.intensity = .42 + .7 * k; mScreen.emissiveIntensity = .8 * k; mKeyOff.emissiveIntensity = .35 * k; mSign.emissiveIntensity = .9 * k; lampM.emissiveIntensity = 2.4 * k; }).then(() => later(() => aim(null), 500));
}

/* ---------- もちもの ---------- */
const ICON = {
  driver: '<svg viewBox="0 0 56 56"><g transform="rotate(-45 28 28)"><rect x="4" y="20" width="24" height="16" rx="7" fill="#e4483b"/><path d="M28 25H50L53 28L50 31H28Z" fill="#cfd6e0"/></g></svg>',
  fuse: '<svg viewBox="0 0 56 56"><rect x="14" y="19" width="28" height="18" fill="#cfe6ff"/><path d="M14 28H42" stroke="#c9973c" stroke-width="3"/><rect x="5" y="17" width="13" height="22" rx="3" fill="#e0ab48"/><rect x="38" y="17" width="13" height="22" rx="3" fill="#e0ab48"/></svg>',
  ticket: '<svg viewBox="0 0 56 56"><rect x="4" y="14" width="48" height="28" rx="3" fill="#ffe9b0"/><rect x="4" y="14" width="48" height="8" rx="3" fill="#2a9d55"/><circle cx="16" cy="32" r="5" fill="#14181c"/><rect x="26" y="29" width="20" height="6" fill="#14181c"/></svg>'
};
const NAME = { driver: 'ドライバー', fuse: 'ヒューズ', ticket: 'きっぷ' };
let bag = [], sel = null;
const slots = [...document.querySelectorAll('.slot')];
const drawBag = () => slots.forEach((b, i) => { const k = bag[i]; b.innerHTML = k ? ICON[k] : ''; b.classList.toggle('sel', !!k && sel === k); b.setAttribute('aria-label', k ? NAME[k] : 'から'); b.setAttribute('aria-pressed', !!k && sel === k); });
slots.forEach((b, i) => { b.onclick = () => { if (!bag[i]) return; sel = sel === bag[i] ? null : bag[i]; sTap(); drawBag(); }; });
function take(k, o) { if (bag.includes(k) || busy) return; o.visible = false; bag.push(k); sGet(); drawBag(); shadow(); later(() => { if (view) aim(null); }, 600); }
const spend = k => { bag = bag.filter(x => x !== k); sel = null; drawBag(); };
function useCover() {
  if (coverOff) return; if (sel !== 'driver') { sNo(); jiggle(cover); return; }
  coverOff = true; spend('driver'); [0, .15, .3, .45].forEach(t => tone(220, t, .1, 'sawtooth', .05, 330));
  tween(1000, t => { const e = ease(t); cover.position.set(0, -1.05 * e, .14 + .2 * Math.sin(Math.min(1, e * 1.4) * Math.PI / 2)); cover.rotation.x = -.18 * e; shadow(); });
}
function usePlug() {
  if (fuseIn) return; if (sel !== 'fuse') { sNo(); jiggle(plugG); return; }
  fuseIn = true; spend('fuse'); const f = mkFuse(plugG); f.position.z = .06; f.scale.setScalar(.75); sOpen(); if (flow()) powerOn();
}
function useGate() {
  if (won) return; if (sel !== 'ticket' || !power) { sNo(); jiggle(gateSlot); return; }
  spend('ticket'); win();
}

/* ---------- 見る場所 ---------- */
// n: 見る向き(部品から見たカメラの方向), w/h: 画面に入れる大きさ
const VIEW = {
  lock: { o: locker, c: [0, 1.28, .3], n: [0, 0, 1], w: 1, h: 1, tap: ['lock0', 'lock1', 'lock2', 'lock3', 'driver'] },
  lockIn: { o: locker, c: [0, 1.05, .05], n: [.1, .25, 1], w: .9, h: .8, tap: ['driver'] },
  bench: { o: bench, c: [.35, .4, 0], n: [-.12, -.22, 1], w: 1.7, h: .8, max: 1.5, tap: ['fuse'] },
  panel: { o: panel, c: [0, 0, .1], n: [0, 0, 1], w: 1.45, h: 1.05, tap: ['cover', 'plug', ...tiles.map((_, i) => 'tile' + i)] },
  ped: { o: ped, c: [0, 1.32, 0], n: [0, .28, 1], w: 1.15, h: 1.1, orbit: true, tap: [] },
  vend: { o: vend, c: [0, 1.42, .38], n: [0, 0, 1], w: 1.12, h: 1, tap: keys.map((_, i) => 'key' + i) },
  vendOut: { o: vend, c: [0, .7, .4], n: [0, .5, 1], w: .9, h: .7, tap: ['ticket'] },
  gate: { o: gate, c: [.4, 1, .2], n: [0, .9, 1], w: 1.2, h: .9, tap: ['gateSlot'] },
  lamps: { o: lampG, c: [0, -.85, 0], n: [0, -.32, 1], w: 2.6, h: 1.7, tap: [] }
};
const ZOOM = [[locker, () => lockOpen ? VIEW.lockIn : VIEW.lock], [bench, () => VIEW.bench], [panel, () => VIEW.panel], [ped, () => VIEW.ped], [vend, () => bought ? VIEW.vendOut : VIEW.vend], [gate, () => VIEW.gate], [lampG, () => VIEW.lamps]];
mesh(new T.BoxGeometry(1.8, 1.1, .6), new T.MeshBasicMaterial({ visible: false }), gate, 0, .55, -.1, false);
const lampHit = mesh(new T.BoxGeometry(2.7, 1.9, .6), new T.MeshBasicMaterial({ visible: false }), lampG, 0, -.8, 0, false);
let yaw = -.5, pit = -.04, vy = 0, view = null, busy = false, playing = false, won = false;
const HOME = new T.Vector3(0, 1.6, .6), cur = { p: HOME.clone(), q: new T.Quaternion() }, tmpE = new T.Euler(0, 0, 0, 'YXZ');
const homeQ = () => new T.Quaternion().setFromEuler(tmpE.set(pit, -yaw, 0));
function poseOf(v) {
  scene.updateMatrixWorld(); const t = v.o.localToWorld(new T.Vector3(...v.c)), n = new T.Vector3(...v.n).normalize().transformDirection(v.o.matrixWorld);
  const k = Math.tan(cam.fov * Math.PI / 360), vh = innerHeight, usable = Math.max(.55, 1 - 190 / vh); // 上下のボタンの分
  let d = Math.max(v.h / 2 / k / usable, v.w / 2 / k / cam.aspect); if (v.max) d = Math.min(d, v.max); d = Math.min(d, 4.2);
  const p = t.clone().addScaledVector(n, d); p.y = Math.max(.12, Math.min(3.8, p.y));
  const m = new T.Matrix4().lookAt(p, t, new T.Vector3(0, 1, 0)); return { p, q: new T.Quaternion().setFromRotationMatrix(m) };
}
function aim(v) {
  if (won && v) return; busy = true; view = v; vy = 0; const a = { p: cam.position.clone(), q: cam.quaternion.clone() }, b = v ? poseOf(v) : { p: HOME, q: homeQ() };
  $('#back').hidden = !v;
  return tween(650, t => { const e = ease(t); cam.position.lerpVectors(a.p, b.p, e); cam.quaternion.slerpQuaternions(a.q, b.q, e); }).then(() => { busy = false; });
}
const face = o => { const p = o.getWorldPosition(new T.Vector3()).sub(HOME); let y = Math.atan2(p.x, -p.z); while (y - yaw > Math.PI) y -= 2 * Math.PI; while (y - yaw < -Math.PI) y += 2 * Math.PI; yaw = y; pit = Math.max(-.5, Math.min(.5, Math.atan2(p.y - .3 - HOME.y, Math.hypot(p.x, p.z)) * .6)); };
$('#back').onclick = () => { sTap(); if (view && !busy) aim(null); };

/* ---------- ヒント ---------- */
let hintN = 0, hintKey = '', level = 0, msgT = 0;
const say = (t, ms = 4500) => { $('#msg').textContent = t; $('#msg').classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => $('#msg').classList.remove('on'), ms); };
const stage = () => {
  if (!lockOpen) return ['lock', [[lampG, '天じょうに、何か ぶらさがっている'], [locker, 'ひもの長さを、ランプと くらべてみよう'], [locker, null]]];
  if (!bag.includes('driver') && !coverOff) return ['drv', [[locker, 'ロッカーの中を 見よう']]];
  if (!coverOff) return ['cover', [[panel, 'ネジで とまった ふたがある'], [panel, 'ドライバーを えらんでから、ふたを さわる']]];
  if (!fuseIn && !bag.includes('fuse')) return ['fuse', [[panel, '左上に、はめるものが 足りない'], [bench, 'すわる所の、うらがわは？'], [bench, 'ベンチを さわって、下の 右のほうを 見よう']]];
  if (!fuseIn) return ['plug', [[panel, 'ヒューズを えらんで、左上の 金具に はめる']]];
  if (!power) return ['wire', [[panel, 'さわると 線が まわる。左上から 右下の 電球まで つなごう'], [panel, '左上から 下へ、つぎに 上へ、また 下へ。のぼりおりする 道になる'], [panel, null]]];
  if (!bought) return ['vend', [[vend, '「目」の絵は、どこから 見ている？'], [ped, 'つみ木は、ゆびで まわせる。赤い線も 手がかり'], [vend, null]]];
  if (!bag.includes('ticket')) return ['tk', [[vend, 'きっぷが 出ている']]];
  return ['gate', [[gate, 'きっぷを えらんで、改札に 入れる']]];
};
$('#hint').onclick = () => {
  if (busy || won) return; const [k, L] = stage(); if (k !== hintKey) { hintKey = k; level = 0; }
  const i = Math.min(level, L.length - 1), [o, t] = L[i]; hintN++; level++; sTap();
  let text = t;
  if (k === 'lock' && i === 2) text = 'こたえ：左から ' + lockAns.map(s => ['赤', '青', '黄', '緑'][s]).join('・');
  if (k === 'wire' && i === 2) { solveWires(); text = '1か所だけ のこして つないだよ。右下を まわそう'; }
  if (k === 'vend' && i === 2) { text = '真上から 見た形を 光らせたよ。あと1つ'; keyOn.forEach((_, j) => { keyOn[j] = !!PLAN[j] && j !== 7; keys[j].material = keyOn[j] ? mKeyOn : mKeyOff; }); }
  say(text, 6000); face(o); const v = ZOOM.find(z => z[0] === o)[1](); aim(i || k === 'wire' ? v : null);
};
function solveWires() {
  WAY.forEach(([i, a, b]) => { const t = tiles[i]; for (let r = 0; r < 4; r++) { t.r = r; const c = conns(t); if (c.includes(a) && c.includes(b)) break; } if (i === 11) t.r = (t.r + 1) % 4; t.rot = -t.r * Math.PI / 2; t.g.rotation.z = t.rot; }); flow();
}
// 左上から右下までの道: [ますの番号, 入口, 出口]
const WAY = [[0, 3, 2], [4, 0, 2], [8, 0, 1], [9, 3, 0], [5, 2, 0], [1, 2, 1], [2, 3, 2], [6, 0, 2], [10, 0, 1], [11, 3, 1]];

/* ---------- 指 ---------- */
const ray = new T.Raycaster(), v2 = new T.Vector2(); let d = null;
const hits = (x, y) => { v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(v2, cam); return ray.intersectObjects(scene.children, true).filter(h => { for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; }); };
function tapAt(x, y) {
  if (busy || !playing || won) return;
  const hs = hits(x, y);
  if (view) {
    for (const h of hs) for (let o = h.object; o; o = o.parent) { const a = o.userData.act; if (a && view.tap.includes(a.name)) { if (view === VIEW.panel && !coverOff && a.name !== 'cover') continue; if (a.name.startsWith('tile') && !coverOff) continue; a.f(); return; } }
    return;
  }
  const first = hs[0]; if (!first) return;
  for (let o = first.object; o; o = o.parent) { const z = ZOOM.find(q => q[0] === o); if (z) { sTap(); face(o); aim(z[1]()); return; } }
}
cv.addEventListener('pointerdown', e => { if (d) return; d = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, m: false }; vy = 0; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
cv.addEventListener('pointermove', e => {
  if (!d || e.pointerId !== d.id) return; if (!d.m && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 9) return; d.m = true;
  const dx = e.clientX - d.lx, dy = e.clientY - d.ly; d.lx = e.clientX; d.ly = e.clientY; if (busy || !playing || won) return;
  const s = 3.2 / Math.max(420, Math.min(innerWidth, 900));
  if (view?.orbit) { statue.rotation.y += dx * .011; statue.rotation.x = Math.max(-.1, Math.min(.62, statue.rotation.x + dy * .006)); }
  else if (!view) { yaw -= dx * s; vy = -dx * s; pit = Math.max(-.75, Math.min(.75, pit + dy * s)); }
});
const up = e => { if (!d || e.pointerId !== d.id) return; const m = d.m, x = e.clientX, y = e.clientY; d = null; if (!m && e.type === 'pointerup') tapAt(x, y); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
addEventListener('keydown', e => {
  if (!playing || won) return; if (e.key === 'Escape' && view && !busy) aim(null);
  if (!view && !busy) { if (e.key === 'ArrowLeft') yaw -= .15; if (e.key === 'ArrowRight') yaw += .15; if (e.key === 'ArrowUp') pit = Math.min(.75, pit + .1); if (e.key === 'ArrowDown') pit = Math.max(-.75, pit - .1); }
});

/* ---------- おわり ---------- */
const timers = []; function later(f, ms) { timers.push(setTimeout(f, ms)); }
let ms = 0;
async function win() {
  won = true; $('#hint').hidden = $('#bottom').hidden = true; $('#msg').classList.remove('on'); sOpen(); lampM.color.set('#052'); lampM.emissive.set('#30ff70');
  tween(600, t => flaps.forEach(([h, s]) => { h.rotation.y = s * ease(t) * 1.5; }));
  yaw = 0; pit = -.02; aim(null); outside.visible = true; tone(70, .4, 2.6, 'sawtooth', .04, 110);
  await tween(2800, t => { const e = ease(t); shutter.position.y = 2.75 * e; dawn.intensity = 2.4 * e; objs.train.position.x = -16 + 14.6 * (1 - Math.pow(1 - t, 3)); shadow(); });
  shutter.visible = false; [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .16, .5, 'triangle'));
  const a = cam.position.clone(), b = new T.Vector3(-.2, 1.65, -4.5), q0 = cam.quaternion.clone(), q1 = new T.Quaternion().setFromEuler(tmpE.set(.05, -.5, 0));
  await tween(3800, t => { const e = ease(t); cam.position.lerpVectors(a, b, e); cam.quaternion.slerpQuaternions(q0, q1, Math.max(0, e * 1.6 - .6)); });
  $('#res').textContent = `${ms / 60000 | 0}分${(ms / 1000 | 0) % 60}秒　ヒント ${hintN}回`; $('#end').hidden = false;
}
$('#again').onclick = () => location.reload();
const drawSnd = () => { $('#snd').innerHTML = `<svg viewBox="0 0 28 28"><path d="M4 10H9L16 4V24L9 18H4Z" fill="#fff"/>${mute ? '<path d="M19 10L26 18M26 10L19 18" stroke="#fff" stroke-width="3"/>' : '<path d="M20 9Q25 14 20 19" fill="none" stroke="#fff" stroke-width="3"/>'}</svg>`; };
drawSnd(); $('#snd').onclick = () => { mute = !mute; drawSnd(); sTap(); };
$('#go').onclick = () => { sTap(); $('#start').hidden = true; $('#hint').hidden = $('#bottom').hidden = false; playing = true; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); const y0 = yaw, p0 = pit; tween(1400, t => { yaw = y0 * (1 - ease(t)); pit = p0 * (1 - ease(t)); }); };

/* ---------- まいフレーム ---------- */
function resize() {
  const w = innerWidth, h = innerHeight; rd.setSize(w, h, false); cam.aspect = w / h;
  cam.fov = Math.min(78, Math.max(52, 2 * Math.atan(Math.tan(27 * Math.PI / 180) / cam.aspect) * 180 / Math.PI)); cam.updateProjectionMatrix();
  if (view && !busy) { const p = poseOf(view); cam.position.copy(p.p); cam.quaternion.copy(p.q); }
}
addEventListener('resize', resize); resize(); cam.position.copy(HOME); drawBag();
let last = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  for (const a of [...anims]) { a.t += dt * 1000; const k = Math.min(1, a.t / a.ms); a.f(k); if (k === 1) { anims.delete(a); a.ok(); } }
  if (playing && !won && !document.hidden) ms += dt * 1000;
  if (!playing) yaw += dt * .06;
  if (!view && !busy && !won) { if (!d && Math.abs(vy) > .0003) { yaw += vy; vy *= Math.pow(.02, dt); } cam.quaternion.copy(homeQ()); }
  if (shN > 0) { shN--; rd.shadowMap.needsUpdate = true; }
  rd.render(scene, cam);
}
let stop = false; const loop = t => { if (!stop) frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
window.__G = {
  at(n) { const o = objs[n], p = new T.Box3().setFromObject(o).getCenter(new T.Vector3()); if (/^(lock\d|tile|key\d|cover|plug)/.test(n)) o.getWorldPosition(p); p.project(cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, p.z]; },
  look(n) { face(objs[n]); }, setYaw(y, p = 0) { yaw = y; pit = p; }, st: () => ({ busy: busy || anims.size > 0, view: Object.keys(VIEW).find(k => VIEW[k] === view), bag, lockOpen, coverOff, fuseIn, power, bought, won, lock, lockAns, WAY, tiles: tiles.map(t => conns(t)), PLAN, end: !$('#end').hidden })
};
