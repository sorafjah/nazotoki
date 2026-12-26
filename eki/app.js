(() => {
'use strict';
const S = document.getElementById('s'), NS = 'http://www.w3.org/2000/svg';
const h = (tag, at = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (parent) parent.append(e); return e; };
const g = (html, parent, at) => { const e = h('g', at, parent); e.innerHTML = html; return e; };
const R = (x, y, w, ht, fill, rx = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${ht}" rx="${rx}" fill="${fill}" ${extra}/>`;
const C = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const T = (x, y, s, t, fill = '#fff', extra = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${fill}" text-anchor="middle" ${extra}>${t}</text>`;
const INK = '#14181c';
const pt = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(S.getScreenCTM().inverse());

/* ---------- 音 ---------- */
let ac = null, mute = false;
const tone = (f, at = 0, len = .12, type = 'sine', vol = .15) => {
  if (mute) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume();
    const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
    o.type = type; o.frequency.value = f; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
  } catch (e) {}
};
const tap = () => tone(660, 0, .08, 'triangle');
const good = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .1, .25, 'triangle'));
const bad = () => { tone(180, 0, .15, 'square', .07); tone(150, .14, .2, 'square', .07); };

/* ---------- 部品 ---------- */
let scene = 0, layer, ui, items = [], hintFn = () => null, timers = [];
const later = (f, ms) => timers.push(setTimeout(f, ms));
const button = (el, label, fn) => {
  el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); el.setAttribute('aria-label', label);
  el.addEventListener('pointerup', fn);
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
};
const caption = t => {
  ui.querySelector('.cap')?.remove();
  g(R(20, 66, 320, 52, '#fff', 14) + T(180, 100, t.length > 16 ? 17 : 20, t, INK), ui, { class: 'cap fade' });
};
const bag = () => {
  ui.querySelector('.bag')?.remove();
  const b = g(R(20, 560, 320, 68, '#0b1020', 14, 'opacity=".75"'), ui, { class: 'bag' });
  [0, 1, 2].forEach(i => g(R(38 + i * 98, 566, 88, 56, '#222c4a', 10) + (items[i] ? `<g transform="translate(${82 + i * 98} 594)">${ICON[items[i]]}</g>` : ''), b));
};
const ICON = {
  ticket: R(-30, -17, 60, 34, '#ffe9b0', 4) + R(-30, -17, 60, 9, '#2a9d55', 3) + C(-13, 4, 6, INK) + R(2, 0, 20, 8, INK, 2),
  light: R(-26, -8, 30, 16, '#ffd23f', 4) + `<path d="M4-12L20-16V16L4 12Z" fill="#cfd6de"/><path d="M22-12L32-18M23 0H34M22 12L32 18" stroke="#fff6a8" stroke-width="4" stroke-linecap="round"/>`,
  key: C(-16, 0, 13, 'none', 'stroke="#ffd23f" stroke-width="7"') + `<path d="M-3 0H28M18 0V12M28 0V10" stroke="#ffd23f" stroke-width="7" stroke-linecap="round" fill="none"/>`
};
const shake = el => { el.classList.remove('shake'); el.getBoundingClientRect(); el.classList.add('shake'); };
const unglow = () => S.querySelectorAll('.glow').forEach(e => e.classList.remove('glow'));
const next = (ms = 1300) => { unglow(); hintFn = () => null; later(() => go(scene + 1), ms); };

function go(n) {
  timers.forEach(clearTimeout); timers = []; scene = n; S.innerHTML = '';
  h('rect', { x: -2000, y: -2000, width: 4360, height: 4640, fill: '#141c33' }, S);
  layer = h('g', { class: 'fade' }, S); ui = h('g', {}, S); hintFn = () => null;
  items = [[], [], ['ticket'], ['ticket', 'light'], ['ticket', 'light', 'key'], []][n];
  SCENES[n]();
  if (n > 0 && n < 5) {
    bag();
    [1, 2, 3, 4].forEach(i => g(C(132 + i * 19, 36, 6, i <= n ? '#ffd23f' : '#3b466b'), ui));
    const hb = g(C(322, 36, 24, '#ffd23f') + T(322, 46, 28, '？', INK), ui);
    button(hb, 'ヒント', () => { unglow(); tap(); const t = [].concat(hintFn() || []); t.forEach(e => e.classList.add('glow')); later(unglow, 3500); });
    const back = g(C(38, 36, 24, '#3b466b') + `<path d="M50 36A12 12 0 1 1 44 25.6" fill="none" stroke="#fff" stroke-width="4"/><path d="M40 18L50 27L38 31Z" fill="#fff"/>`, ui);
    let armed = false;
    button(back, 'はじめに もどる', () => { if (armed) return go(0); armed = true; caption('もう1回おすと はじめに もどる'); later(() => { armed = false; ui.querySelector('.cap')?.remove(); SAY[scene] && caption(SAY[scene]); }, 2500); });
    caption(SAY[n]);
  }
}
const SAY = ['', 'きっぷを もとの形に しよう', 'あしあとの じゅんに ボタンをおそう', 'ゆびで てらして かぎを さがそう', 'かぎで でんきを つけて きっぷを入れよう'];

/* ---------- 駅の絵 ---------- */
const stars = () => [[40, 90], [90, 150], [300, 130], [250, 80], [330, 210], [30, 230], [200, 160]].map(([x, y]) => C(x, y, 2, '#fff')).join('');
const station = lit => R(30, 250, 300, 220, '#5a6488') + `<path d="M14 260L180 180L346 260Z" fill="#8c3d4a"/>` +
  R(130, 262, 100, 30, '#fff', 4) + T(180, 284, 20, 'よる駅', INK) +
  [54, 254].map(x => R(x, 320, 52, 62, lit ? '#ffe38a' : '#2a3150', 4)).join('') + R(140, 330, 80, 140, lit ? '#ffe38a' : '#232946', 4) + R(178, 330, 4, 140, '#5a6488') +
  R(-600, 470, 1560, 170, '#2b3350');

const SCENES = [
  /* 0 はじめ */
  () => {
    g(stars() + C(296, 110, 30, '#fff1b8') + C(283, 102, 26, '#141c33') + station(false) + T(180, 70, 30, 'よるの駅から') + T(180, 112, 34, 'だっしゅつ', '#ffd23f'), layer);
    const b = g(R(80, 500, 200, 72, '#ffd23f', 36) + T(180, 547, 30, 'はじめる', INK), layer);
    button(b, 'はじめる', () => { tap(); go(1); });
    const sp = g('', layer);
    const draw = () => { sp.innerHTML = C(36, 600, 22, '#3b466b') + `<path d="M26 594H31L40 586V614L31 606H26Z" fill="#fff"/>` + (mute ? `<path d="M43 594L53 606M53 594L43 606" stroke="#fff" stroke-width="3"/>` : `<path d="M44 592Q52 600 44 608" fill="none" stroke="#fff" stroke-width="3"/>`); };
    draw(); button(sp, 'おとの ある なし', () => { mute = !mute; draw(); tap(); });
  },
  /* 1 きっぷ */
  () => {
    const W = 300, H = 180, X = 30, Y = 148;
    const art = R(0, 0, W, H, '#ffe9b0', 10) + R(0, 0, W, 38, '#2a9d55') + T(150, 28, 24, 'き っ ぷ') +
      R(34, 64, 100, 62, '#e4572e', 12) + R(44, 74, 34, 24, '#fff', 4) + R(90, 74, 34, 24, '#fff', 4) + C(58, 130, 11, INK) + C(110, 130, 11, INK) +
      `<path d="M148 100H196M184 84L202 100L184 116" fill="none" stroke="${INK}" stroke-width="10"/>` + T(250, 112, 34, 'そと', INK) + R(20, 154, 260, 8, '#c9a84f', 4);
    const P = [
      'M0 0H104L92 45L112 90L0 98Z', 'M104 0H212L190 50L204 90L112 90L92 45Z', 'M212 0H300V84L204 90L190 50Z',
      'M0 98L112 90L96 135L110 180H0Z', 'M112 90H204L214 136L194 180H110L96 135Z', 'M204 90L300 84V180H194L214 136Z'];
    g(R(X - 6, Y - 6, W + 12, H + 12, '#0b1020', 14, 'stroke="#8d99c4" stroke-width="3" stroke-dasharray="8 6"') +
      `<g transform="translate(${X} ${Y})" opacity=".22">${art}</g>`, layer);
    const start = [[14, 344], [130, 346], [246, 350], [20, 446], [134, 450], [242, 444]];
    const mid = [[52, 45], [152, 45], [252, 45], [54, 138], [154, 138], [250, 135]];
    const order = [4, 2, 0, 5, 1, 3], pieces = [];
    let left = 6, z = 0;
    order.forEach((k, slot) => {
      const def = h('clipPath', { id: 'c' + k }, layer); h('path', { d: P[k] }, def);
      const el = g(`<g clip-path="url(#c${k})">${art}</g><path d="${P[k]}" fill="none" stroke="#fff" stroke-width="3"/>`, layer);
      const sx = start[slot][0] + 46 - mid[k][0], sy = start[slot][1] + 40 - mid[k][1];
      const p = { el, x: sx, y: sy, done: false }; pieces[k] = p;
      const place = () => el.setAttribute('transform', `translate(${p.x} ${p.y})`); place();
      const fix = () => {
        p.x = X; p.y = Y; p.done = true; place(); el.lastElementChild.setAttribute('stroke', 'none'); el.removeAttribute('tabindex'); el.style.pointerEvents = 'none';
        el.classList.remove('glow'); layer.insertBefore(el, layer.children[1]); tone(880, 0, .15, 'triangle');
        if (!--left) { good(); caption('できた！ きっぷ ゲット'); items = ['ticket']; bag(); next(1800); }
      };
      let d = null;
      el.addEventListener('pointerdown', e => { if (p.done || d) return; const q = pt(e); d = { id: e.pointerId, dx: p.x - q.x, dy: p.y - q.y }; layer.append(el); try { el.setPointerCapture(e.pointerId); } catch (_) {} });
      el.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; const q = pt(e); p.x = q.x + d.dx; p.y = q.y + d.dy; place(); });
      const up = e => { if (!d || e.pointerId !== d.id) return; d = null; if (Math.hypot(p.x - X, p.y - Y) < 36) fix(); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); el.setAttribute('aria-label', `きっぷの かけら ${k + 1}`);
      el.addEventListener('keydown', e => { if (!p.done && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fix(); } });
    });
    hintFn = () => {
      const p = pieces.find(q => !q.done); if (!p) return null;
      const k = pieces.indexOf(p), ghost = h('path', { d: P[k], fill: '#fff36b', 'fill-opacity': '.5', transform: `translate(${X} ${Y})` }, layer);
      ghost.style.pointerEvents = 'none'; later(() => ghost.remove(), 3500);
      return [p.el, ghost];
    };
  },
  /* 2 ロッカー */
  () => {
    const COLS = [['あか', '#e4483b', 'M0-13L12 9H-12Z'], ['あお', '#2f7de1', 'M0-12A12 12 0 1 1-.1-12Z'], ['きいろ', '#f4c20d', 'M-11-11H11V11H-11Z'], ['みどり', '#2a9d55', 'M0-14L4-4L14-4L6 3L9 13L0 7L-9 13L-6 3L-14-4L-4-4Z']];
    const answer = [2, 0, 3, 1];
    const shoe = (x, y, rot, k) => `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="19" ry="28" cy="-4" fill="${COLS[k][1]}"/><ellipse rx="14" ry="11" cy="34" fill="${COLS[k][1]}"/><path d="${COLS[k][2]}" transform="translate(0 -4) rotate(${-rot})" fill="#fff"/></g>`;
    g(R(0, 130, 360, 250, '#434d74') + R(112, 140, 136, 176, '#9aa6b8', 8) + R(122, 150, 116, 156, '#b9c4d3', 4) + C(222, 232, 8, '#5a6488') +
      [168, 184, 200].map(y => R(150, y, 60, 6, '#5a6488', 3)).join('') + R(0, 316, 360, 156, '#2b3350') +
      shoe(48, 424, 65, answer[0]) + shoe(122, 388, 80, answer[1]) + shoe(196, 404, 55, answer[2]) + shoe(246, 362, 8, answer[3]), layer);
    const lamps = g('', layer); let n = 0, open = false;
    const drawLamps = () => { lamps.innerHTML = [0, 1, 2, 3].map(i => C(141 + i * 26, 248, 9, i < n ? COLS[answer[i]][1] : '#fff', 'stroke="#14181c" stroke-width="2"')).join(''); };
    drawLamps();
    const btns = COLS.map((c, k) => {
      const x = 52 + k * 85;
      const b = g(C(x, 510, 37, '#0b1020') + C(x, 506, 34, c[1]) + `<path d="${c[2]}" transform="translate(${x} 506) scale(1.3)" fill="#fff"/>`, layer);
      button(b, c[0], () => {
        if (open) return; unglow();
        if (answer[n] === k) { n++; tone(520 + n * 110, 0, .18, 'triangle'); drawLamps(); }
        else { n = 0; bad(); drawLamps(); shake(b); }
        if (n === 4) {
          open = true; good(); caption('あいた！ かいちゅうでんとう ゲット');
          g(R(122, 150, 116, 156, '#1c2340', 4) + `<g transform="translate(180 232) scale(1.8)">${ICON.light}</g><path d="M122 150L92 168V322L122 306Z" fill="#9aa6b8"/>`, layer, { class: 'fade' });
          items = ['ticket', 'light']; bag(); next(2000);
        }
      });
      return b;
    });
    hintFn = () => btns[answer[n]];
  },
  /* 3 まっくら */
  () => {
    const KEY = { x: 278, y: 452 };
    g(R(0, 130, 360, 420, '#6c7398') + R(0, 430, 360, 120, '#545a78') + R(26, 170, 90, 120, '#dfe6f0', 6) + R(36, 180, 70, 66, '#2f7de1') + C(71, 213, 20, '#fff') +
      R(150, 360, 150, 14, '#8a5a3b', 4) + R(162, 374, 12, 66, '#8a5a3b') + R(276, 374, 12, 66, '#8a5a3b') +
      R(46, 390, 50, 90, '#3d8f7c', 8) + R(52, 402, 38, 8, '#14181c', 3) + `<path d="M230 190q30-30 60 0q-30 30-60 0Z" fill="#e4572e"/><path d="M290 190l20-16v32Z" fill="#e4572e"/>`, layer);
    const coin = g(C(190, 344, 14, '#d9dee6') + C(190, 344, 8, '#aab2c0'), layer);
    const leaf = g(`<path d="M120 500q22-26 46 0q-24 24-46 0ZM120 500H170" fill="#8cc63f" stroke="#5c8a22" stroke-width="3"/>`, layer);
    const key = g(C(KEY.x, KEY.y, 30, 'transparent') + `<g transform="translate(${KEY.x} ${KEY.y}) rotate(18)">${ICON.key}</g>`, layer);
    const def = h('radialGradient', { id: 'hole' }, layer);
    def.innerHTML = '<stop offset=".6" stop-color="#000"/><stop offset="1" stop-color="#fff"/>';
    const mask = h('mask', { id: 'dark', maskUnits: 'userSpaceOnUse', x: 0, y: 130, width: 360, height: 420 }, layer);
    mask.innerHTML = R(0, 130, 360, 420, '#fff');
    const hole = h('circle', { cx: 180, cy: 280, r: 78, fill: 'url(#hole)' }, mask);
    const dark = g(R(0, 130, 360, 420, '#05070f', 0, 'mask="url(#dark)"'), layer);
    let found = false, down = false, pos = { x: 180, y: 280 }, moved = 0, from = null;
    const aim = q => { pos = { x: q.x, y: Math.min(q.y, 520) }; hole.setAttribute('cx', pos.x); hole.setAttribute('cy', pos.y); };
    const hit = (q, x, y) => Math.hypot(q.x - x, q.y - y) < 34;
    const take = () => {
      if (found) return; found = true; good(); dark.remove(); caption('あった！ かぎ ゲット'); key.remove(); items = ['ticket', 'light', 'key']; bag(); next(1800);
    };
    // ゆびの少し上を照らす(指で隠れないように)
    const lift = e => { const q = pt(e); return { x: q.x, y: q.y - (e.pointerType === 'touch' ? 50 : 0) }; };
    // 照らされて見えているかぎは、そのまま さわれば取れる
    const lit = () => Math.hypot(pos.x - KEY.x, pos.y - KEY.y) < 60;
    let told = false;
    const tell = () => { if (!found && !told && lit()) { told = true; tone(988, 0, .15, 'triangle'); caption('かぎが 見えた！ さわって とろう'); } };
    dark.addEventListener('pointerdown', e => {
      const q = pt(e);
      if (lit() && hit(q, KEY.x, KEY.y)) return take();
      down = true; moved = 0; from = q; try { dark.setPointerCapture(e.pointerId); } catch (_) {}
      aim(lift(e)); tell();
    });
    dark.addEventListener('pointermove', e => {
      if (!down && e.pointerType !== 'mouse') return;
      if (from && Math.hypot(pt(e).x - from.x, pt(e).y - from.y) > 8) moved = 1;
      aim(lift(e)); tell();
    });
    dark.addEventListener('pointerup', e => {
      if (!down) return; down = false; const q = pt(e);
      if (!moved && (hit(q, 190, 344) || hit(q, 143, 500))) { bad(); shake(hit(q, 190, 344) ? coin : leaf); }
    });
    dark.addEventListener('pointercancel', () => { down = false; });
    dark.setAttribute('tabindex', '0'); dark.setAttribute('role', 'button'); dark.setAttribute('aria-label', 'くらやみ。かぎを さがす');
    dark.addEventListener('keydown', e => { if (e.key === 'Enter') take(); });
    hintFn = () => { if (!found) { aim(KEY); tell(); } return null; };
  },
  /* 4 かいさつ */
  () => {
    g(R(0, 130, 360, 340, '#434d74') + R(0, 470, 360, 80, '#2b3350') + R(110, 140, 140, 170, '#232946', 6) + R(178, 184, 4, 126, '#8d99c4') + T(180, 170, 24, 'そと') +
      R(30, 330, 78, 160, '#aab2c0', 12) + R(252, 330, 78, 160, '#aab2c0', 12), layer);
    const gate = g(R(108, 390, 70, 20, '#e4483b', 8) + R(182, 390, 70, 20, '#e4483b', 8), layer);
    const lamp = g(C(69, 352, 12, '#55606a'), layer);
    const keyhole = g(R(44, 384, 50, 62, '#5a6488', 8) + C(69, 408, 9, INK) + R(65, 408, 8, 24, INK), layer);
    const slot = g(R(262, 392, 58, 18, INK, 5) + `<path d="M291 370V386M283 379L291 388L299 379" stroke="#14181c" stroke-width="5" fill="none"/>`, layer);
    const tkt = g(R(-44, -26, 88, 52, '#fff', 8, 'opacity=".12"') + `<g transform="scale(1.2)">${ICON.ticket}</g>`, layer);
    const key = g(R(-44, -26, 88, 52, '#fff', 8, 'opacity=".12"') + `<g transform="scale(1.2)">${ICON.key}</g>`, layer);
    items = []; let power = false, done = false;
    const drag = (el, home, target, label, ok) => {
      let p = { ...home }, d = false;
      const place = () => el.setAttribute('transform', `translate(${p.x} ${p.y})`); place();
      const drop = () => { if (ok()) return; bad(); shake(el.firstElementChild.parentNode); p = { ...home }; place(); };
      el.addEventListener('pointerdown', e => { if (done) return; d = true; try { el.setPointerCapture(e.pointerId); } catch (_) {} });
      el.addEventListener('pointermove', e => { if (!d) return; const q = pt(e); p = { x: q.x, y: q.y }; place(); });
      el.addEventListener('pointerup', () => { if (!d) return; d = false; if (Math.hypot(p.x - target.x, p.y - target.y) < 55) drop(); else { p = { ...home }; place(); } });
      el.addEventListener('pointercancel', () => { d = false; p = { ...home }; place(); });
      el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); el.setAttribute('aria-label', label);
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!done) drop(); } });
    };
    drag(tkt, { x: 130, y: 520 }, { x: 291, y: 400 }, 'きっぷ', () => {
      if (!power) { caption('でんきが きえている…'); return false; }
      done = true; unglow(); tkt.remove(); good(); gate.firstElementChild.setAttribute('x', 60); gate.lastElementChild.setAttribute('x', 230); gate.setAttribute('opacity', '.4');
      g(R(110, 140, 140, 170, '#ffe38a', 6), layer, { class: 'fade' }); caption('あいた！'); next(2000); return true;
    });
    drag(key, { x: 232, y: 520 }, { x: 69, y: 414 }, 'かぎ', () => {
      power = true; unglow(); key.remove(); good(); lamp.firstElementChild.setAttribute('fill', '#3ee06f'); lamp.classList.add('glow'); caption('でんきが ついた！'); return true;
    });
    ui.querySelector('.bag')?.remove();
    hintFn = () => done ? null : power ? [tkt, slot] : [key, keyhole];
  },
  /* 5 おわり */
  () => {
    g(R(-2000, -2000, 4360, 2470, '#ffb37a') + C(180, 250, 70, '#fff1b8') + station(true) + T(180, 100, 40, 'だっしゅつ', INK) + T(180, 146, 30, 'せいこう！', INK), layer);
    const train = g(R(0, 500, 300, 80, '#f4f6f8', 18) + R(0, 548, 300, 12, '#2a9d55') + [20, 90, 160, 230].map(x => R(x, 514, 50, 28, '#5a9bd6', 4)).join('') + C(50, 584, 13, INK) + C(250, 584, 13, INK), layer);
    train.style.transform = 'translateX(380px)'; train.style.transition = 'transform 2.5s ease-out';
    later(() => { train.style.transform = 'translateX(30px)'; }, 100);
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, .3 + i * .18, .4, 'triangle'));
    const b = g(R(90, 596, 180, 40, '#fff', 20) + T(180, 623, 20, 'もう1回', INK), layer);
    button(b, 'もう1回', () => { tap(); go(0); });
  }
];
go(0);
document.fonts && document.fonts.ready.then(() => { if (!scene) go(0); });
})();
