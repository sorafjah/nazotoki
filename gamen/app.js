(() => {
'use strict';
const $ = s => document.querySelector(s);
const main = $('#main'), title = $('#title'), KEY = 'nazotoki-gamen-v1';
const T1 = 'この画面には、まだ何かある', T2 = 'この画面には、もう何もない';
const COL = [0, 1, 2, 3].map(i => `var(--c${i})`);

/* ---------- 図 ---------- */
const tx = (x, y, s, t, a = 'middle') => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a}">${t}</text>`;
const fig1 = () => {
  let s = '';
  [['わに', 'にわ'], ['いか', 'かい'], ['なす', 'すな']].forEach(([a, b], i) => { s += tx(84, 58 + i * 58, 32, a) + tx(276, 58 + i * 58, 32, b); });
  return `<svg viewBox="0 0 360 200" role="img" aria-label="左に、わに、いか、なす。右に、にわ、かい、すな。まんなかに、かくれた物が立っている。">${s}
  <rect x="156" y="12" width="48" height="176" rx="24" fill="#fff" stroke="var(--ink)" stroke-width="3" stroke-dasharray="7 6"/>${tx(180, 111, 30, '？')}</svg>`;
};
const pad = (x, y, k, d) => {
  let s = '';
  for (let i = 0; i < 12; i++) {
    const kx = x + (i % 3) * 19, ky = y + (i / 3 | 0) * 16, on = i === k;
    s += `<rect x="${kx}" y="${ky}" width="17" height="14" rx="3" fill="${on ? 'var(--ink)' : '#fff'}" stroke="var(--ink)" stroke-width="1.2"/>`;
  }
  const cx = x + (k % 3) * 19 + 8.5, cy = y + (k / 3 | 0) * 16 + 7;
  if (!d) return s + `<circle cx="${cx}" cy="${cy}" r="3.4" fill="#fff"/>`;
  const v = { l: [-1, 0], u: [0, -1], r: [1, 0], d: [0, 1] }[d], ex = cx + v[0] * 25, ey = cy + v[1] * 23, px = -v[1], py = v[0];
  return s + `<path d="M${cx} ${cy}L${ex} ${ey}" stroke="#fff" stroke-width="8"/><path d="M${cx} ${cy}L${ex} ${ey}" stroke="var(--c1)" stroke-width="4"/>
  <path d="M${ex + v[0] * 8} ${ey + v[1] * 8}L${ex + px * 7} ${ey + py * 7}L${ex - px * 7} ${ey - py * 7}Z" fill="var(--c1)"/>`;
};
const fig2 = () => `<svg viewBox="0 0 360 292" role="img" aria-label="たて4、よこ3にならんだボタンの図。1行目は、いちばん下のまんなかを押す、2段目のまんなかから左へ、で「わに」。2行目は、左上から左へ、2段目のまんなかから上へ、で「いぬ」。問題は、1段目の右を押す、1段目のまんなかから上へ、3段目の右を押す。">
${pad(28, 14, 10)}${pad(120, 14, 4, 'l')}${tx(268, 55, 26, '＝ わに', 'start')}
${pad(28, 108, 0, 'l')}${pad(120, 108, 4, 'u')}${tx(268, 149, 26, '＝ いぬ', 'start')}
<path d="M10 192H350" stroke="var(--ink)" stroke-width="2"/>
${pad(28, 220, 2)}${pad(120, 220, 1, 'u')}${pad(212, 220, 8)}${tx(286, 261, 26, '＝ ？', 'start')}</svg>`;
const clock = (x, y, h, t) => {
  let s = `<circle cx="${x}" cy="${y}" r="44" fill="#fff" stroke="var(--ink)" stroke-width="3"/>`;
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += `<path d="M${x + Math.sin(a) * 36} ${y - Math.cos(a) * 36}L${x + Math.sin(a) * 40} ${y - Math.cos(a) * 40}" stroke="var(--ink)" stroke-width="2"/>`; }
  const a = h * Math.PI / 6;
  return s + `<path d="M${x} ${y}V${y - 33}" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round"/><path d="M${x} ${y}L${x + Math.sin(a) * 21} ${y - Math.cos(a) * 21}" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/>` + tx(x, y + 76, 25, t);
};
const fig3 = () => `<svg viewBox="0 0 360 270" role="img" aria-label="時計が4つ。3時は、うさぎ。6時は、うま。10時は、いぬ。12時は、はてな。">${clock(96, 50, 3, 'うさぎ')}${clock(264, 50, 6, 'うま')}${clock(96, 186, 10, 'いぬ')}${clock(264, 186, 12, '？')}</svg>`;
const cross = (x, y, [l, t, r, b]) => {
  const bx = (X, Y, k) => `<rect x="${X - 21}" y="${Y - 21}" width="42" height="42" fill="#fff" stroke="var(--ink)" stroke-width="2"/>` + tx(X, Y + 10, 28, k);
  const ar = (X, Y, a) => `<path d="M-6 -6L5 0L-6 6Z" fill="var(--ink)" transform="translate(${X} ${Y}) rotate(${a})"/>`;
  return bx(x - 58, y, l) + bx(x, y - 58, t) + bx(x + 58, y, r) + bx(x, y + 58, b) +
    `<rect x="${x - 21}" y="${y - 21}" width="42" height="42" fill="var(--ink)"/>` + ar(x - 29, y, 0) + ar(x + 29, y, 0) + ar(x, y - 29, 90) + ar(x, y + 29, 90);
};
const fig4 = () => `<svg viewBox="0 0 392 232" role="img" aria-label="漢字のパズルが2つ。1つ目は、相と歌のうしろ、首と帳の前に入る字。2つ目は、表と白のうしろ、幣と袋の前に入る字。">${cross(90, 88, ['相', '歌', '首', '帳'])}${cross(302, 88, ['表', '白', '幣', '袋'])}${tx(196, 98, 28, '＋')}${tx(196, 214, 25, '＝ ？')}</svg>`;

/* ---------- 問題 ---------- */
const Q = [
  { q: 'まんなかに立っている物は、なに？', fig: fig1, a: 'かがみ', ok: ['鏡'],
    near: { さかさ: 'いいところに気づいています。そうさせる「物」の名前です。', さかさま: 'いいところに気づいています。そうさせる「物」の名前です。', ぎゃく: 'いいところに気づいています。そうさせる「物」の名前です。', みらー: '正体は合っています。日本語で言うと？' },
    h: ['左のことばと、右のことばを、1つずつ見くらべてください。', '右は、左を反対から読んだものです。左右を反対にして見せる物といえば？', '答えは「かがみ」です。'] },
  { q: 'どこかで、毎日さわっています。', fig: fig2, a: 'さくら', ok: ['桜', '櫻'], near: {},
    h: ['ボタンは、たて4つ、よこ3つ。スマホで日本語を打つときの画面です。', '左上から「あ・か・さ」「た・な・は」「ま・や・ら」。点はそのまま押す、矢印はその向きに指をすべらせる(フリック入力)。「あ」を上にすべらせると「う」になります。', '「さ」、「か」を上で「く」、「ら」。答えは「さくら」です。'] },
  { q: '12時の動物は、なに？', fig: fig3, a: 'ねずみ', ok: ['鼠', '子'], near: { ね: '合っています。動物の名前で、3文字にすると？' },
    h: ['1時は「うし」、2時は「とら」、4時は「たつ」です。', '年賀状でおなじみの、十二支の順番です。1時が「うし」なら、その前は？', '十二支のいちばん最初。答えは「ねずみ」です。'] },
  { q: '黒いマスに漢字を1つずつ。', fig: fig4, a: 'てがみ', ok: ['手紙'], near: { て: '左は合っています。右の漢字とつなげてください。', 手: '左は合っています。右の漢字とつなげてください。', かみ: '右は合っています。左の漢字とつなげてください。', 紙: '右は合っています。左の漢字とつなげてください。' },
    h: ['矢印の向きに読むと、どれも2文字の熟語になります。黒いマスには、左と右でちがう漢字が入ります。', '左は「歌□」「□首」、右は「表□」「□袋」から考えると、見つけやすいです。', '左は「手」、右は「紙」。答えは「てがみ」です。'] }
];
const LAST = ['時計は、まだ動いています。この画面で、ほかに動くものはありませんか。',
  '4つの答えで、わくが太い文字だけを、1から順に読んでください。それが、カードへの指示です。',
  '太いわくの文字は「か・さ・ね・て」。4まいのカードを指で動かして、1か所にぴったりかさねてください。出てきた文字のとおりにすると、終わります。'];
const LAST2 = ['出てきた文字を、左から順に、そのまま読んでください。', 'この画面で、いちばん大きな題名はどこにありますか。', 'カードに出た文字は「タイトルヲオセ」。画面のいちばん上の、大きな題名を押してください。'];

/* ---------- 記録 ---------- */
let S = { step: -1, ms: 0, hint: [0, 0, 0, 0, 0, 0], fin: false };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.hint && o.hint.length === 6 && o.step >= -1 && o.step <= 4) S = o; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
let last = performance.now(), ended = false;
const fmt = ms => { const s = ms / 1000 | 0; return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
setInterval(() => {
  const n = performance.now(), d = n - last; last = n;
  if (S.step >= 0 && !ended && !document.hidden) { S.ms += Math.min(d, 1500); $('#clock').textContent = fmt(S.ms); save(); }
}, 500);

/* ---------- 共通 ---------- */
const say = t => { $('#live').textContent = t; };
const setTitle = t => { title.innerHTML = [...t].map(c => `<span>${c}</span>`).join(''); title.setAttribute('aria-label', t); };
const art = i => `<svg class="art" viewBox="0 0 320 194" aria-hidden="true"><path d="${ART[i]}" stroke="${COL[i]}"/></svg>`;
const enter = html => { main.className = ''; main.innerHTML = html; void main.offsetWidth; main.className = 'in'; };
const prog = () => { $('#prog').innerHTML = Q.map((_, i) => `<li class="${i < S.step ? 'on' : ''}" style="--k:${COL[i]}"></li>`).join(''); $('#bar').style.visibility = S.step < 0 ? 'hidden' : ''; $('#clock').textContent = fmt(S.ms); };
const norm = s => s.normalize('NFKC').replace(/[\s。、.,!?]/g, '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
const boxes = a => [0, 1, 2].map(i => `<i>${a[i] || ''}</i>`).join('');

function hints(el, k, list) {
  const draw = () => {
    const n = S.hint[k];
    el.innerHTML = (n ? '<ol>' + list.slice(0, n).map((t, i) => `<li><b>${i < 2 ? 'ヒント' + (i + 1) : 'こたえ'}</b>${t}</li>`).join('') + '</ol>' : '') +
      (n < list.length ? `<button class="plain">${n < 2 ? 'ヒント' + (n + 1) + 'を見る' : 'こたえを見る'}</button>` : '');
    const b = el.querySelector('button');
    if (b) b.onclick = () => { S.hint[k]++; save(); draw(); say(list[S.hint[k] - 1]); };
  };
  draw();
}

/* ---------- はじめ ---------- */
function start() {
  S = { step: -1, ms: 0, hint: [0, 0, 0, 0, 0, 0], fin: false }; ended = false; setTitle(T1); $('#app').classList.remove('over'); prog();
  enter(`<p class="lead">おとな向けの、小さな謎解きです。<br>問題は4つ。数分で終わります。</p>
  <p>答えは、ひらがなでも漢字でもかまいません。<br>行きづまったら、ヒントが3段階あります。</p>
  <p style="margin:28px 0"><button class="big" id="go">はじめる</button></p>`);
  $('#go').onclick = () => { S.step = 0; save(); show(); };
}

/* ---------- 問題の画面 ---------- */
function question() {
  const i = S.step, q = Q[i];
  enter(`<section class="sheet">${art(i)}<span class="reg a"></span><span class="reg b"></span><span class="reg c"></span><span class="reg d"></span>
    <h2>問題 ${i + 1}</h2><p class="q">${q.q}</p><div class="fig">${q.fig()}</div></section>
    <div class="boxes" aria-hidden="true">${boxes('')}</div>
    <form class="ans"><input id="in" type="text" aria-label="答え(3文字)" placeholder="答えを入力" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><button class="big">決定</button></form>
    <p class="msg" role="status"></p><div class="hints"></div>`);
  const inp = $('#in'), bx = $('.boxes'), msg = $('.msg');
  let done = false;
  hints($('.hints'), i, q.h);
  inp.oninput = () => { const v = [...norm(inp.value)]; bx.innerHTML = boxes(v); msg.textContent = ''; };
  $('.ans').onsubmit = e => {
    e.preventDefault(); if (done) return;
    const v = norm(inp.value); if (!v) return;
    if (v === q.a || q.ok.includes(v)) {
      done = true; inp.blur(); inp.disabled = true; bx.innerHTML = boxes(q.a); msg.textContent = '正解です。';
      S.step++; save(); prog(); setTimeout(show, 1100);
    } else {
      msg.textContent = q.near[v] || 'ちがうようです。'; bx.classList.remove('shake'); void bx.offsetWidth; bx.classList.add('shake');
    }
  };
}

/* ---------- 4問のあと ---------- */
function clear() {
  enter(`<p class="result">4問、すべて正解です。</p><p>おつかれさまでした。<br>でも、時計はまだ動いています。</p>
    <div id="stage"><svg id="merged" class="art" viewBox="0 0 320 194" role="img" aria-label="タイトルヲオセ">${ART.map((d, i) => `<path d="${d}" stroke="${COL[i]}"/>`).join('')}</svg></div><div class="hints"></div>`);
  const st = $('#stage'), W = st.clientWidth, gap = 12, w = Math.floor((W - gap) / 2), pos = [], cards = [];
  let h = 0, z = 1, sel = -1, fin = S.fin;
  const hintBox = () => fin ? hints($('.hints'), 5, LAST2) : hints($('.hints'), 4, LAST);
  hintBox();
  Q.forEach((q, i) => {
    const b = document.createElement('button');
    b.className = 'card'; b.style.width = w + 'px'; b.style.setProperty('--k', COL[i]);
    b.setAttribute('aria-label', `カード${i + 1} ${q.a}`); b.innerHTML = art(i) + `<span class="cap">${boxes(q.a)}</span>`;
    st.append(b); cards.push(b); h = b.offsetHeight;
  });
  const H = h * 2 + gap; st.style.height = H + 'px';
  const place = i => { cards[i].style.transform = `translate(${pos[i][0]}px,${pos[i][1]}px)`; };
  const same = (a, b) => pos[a][0] === pos[b][0] && pos[a][1] === pos[b][1];
  const pick = i => { sel = i; cards.forEach((c, j) => { c.classList.toggle('sel', j === i); c.setAttribute('aria-pressed', j === i); }); };
  const arm = () => {
    title.tabIndex = 0; title.setAttribute('role', 'button'); title.onclick = end;
    title.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); end(); } };
  };
  const finish = () => {
    if (ended) return;
    fin = S.fin = true; save(); pick(-1);
    const s = W / w, dx = (W - w) / 2, dy = (H - h) / 2;
    cards.forEach(c => { c.style.transform = `translate(${dx}px,${dy}px) scale(${s})`; c.tabIndex = -1; });
    st.classList.add('fin'); hintBox(); arm();
    say('カードがかさなって、文字が出ました。タイトルヲオセ');
  };
  const check = () => {
    cards.forEach((c, i) => c.classList.toggle('pile', cards.some((_, j) => j !== i && same(i, j))));
    if (cards.some(c => c.classList.contains('pile'))) arm(); // 途中で読めた人のため
    if (!fin && [1, 2, 3].every(j => same(0, j))) setTimeout(finish, 320);
  };
  cards.forEach((c, i) => {
    pos[i] = [(i % 2) * (w + gap), (i >> 1) * (h + gap)]; place(i);
    let d = null;
    const tap = () => { if (fin) return; if (sel < 0) pick(i); else if (sel === i) pick(-1); else { pos[sel] = [...pos[i]]; place(sel); pick(-1); check(); } };
    c.onpointerdown = e => { if (fin || d) return; d = { id: e.pointerId, x: e.clientX, y: e.clientY, p: [...pos[i]], m: false }; try { c.setPointerCapture(e.pointerId); } catch (_) {} };
    c.onpointermove = e => {
      if (!d || e.pointerId !== d.id || fin) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.m && Math.hypot(dx, dy) < 7) return;
      if (!d.m) { d.m = true; pick(-1); c.classList.add('drag'); c.classList.remove('pile'); c.style.zIndex = ++z; }
      pos[i] = [Math.max(0, Math.min(W - w, d.p[0] + dx)), Math.max(0, Math.min(H - h, d.p[1] + dy))]; place(i);
    };
    const up = e => {
      if (!d || e.pointerId !== d.id) return;
      const moved = d.m; d = null; c.classList.remove('drag');
      if (!moved) { if (e.type === 'pointerup') tap(); return; }
      let bj = -1, bd = w * .42;
      cards.forEach((_, j) => { if (j !== i) { const q = Math.hypot(pos[i][0] - pos[j][0], pos[i][1] - pos[j][1]); if (q < bd) { bd = q; bj = j; } } });
      if (bj >= 0) { pos[i] = [...pos[bj]]; place(i); }
      check();
    };
    c.onpointerup = up; c.onpointercancel = up;
    c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } };
    c.onclick = e => { if (e.detail === 0) tap(); };
  });
  if (fin) finish();
}

/* ---------- ほんとうの終わり ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
async function end() {
  if (ended) return; ended = true;
  title.onclick = title.onkeydown = null; title.removeAttribute('role'); title.removeAttribute('tabindex');
  const ms = S.ms, hn = S.hint.reduce((a, b) => a + b, 0);
  try { localStorage.removeItem(KEY); } catch (e) {}
  const sp = [...title.children];
  for (let i = 0; i < sp.length; i++) if (T1[i] !== T2[i]) { sp[i].classList.add('flip'); await wait(230); sp[i].textContent = T2[i]; sp[i].classList.remove('flip'); await wait(130); }
  title.setAttribute('aria-label', T2); say(T2);
  await wait(500); main.classList.add('void'); $('#bar').classList.add('void'); await wait(2600);
  enter(`<p class="result">ほんとうに、おしまいです。</p><p>さいごまで解いてくださって、ありがとうございました。</p>
    <dl><dt>かかった時間</dt><dd>${fmt(ms)}</dd><dt>見たヒント</dt><dd>${hn ? hn + '回' : 'なし'}</dd></dl>
    <div class="row"><button class="plain" id="share">結果を送る</button><button class="plain" id="again">はじめから</button></div><p class="msg" role="status"></p>
    <details><summary>しかけの答え合わせ</summary><p>どの問題でも、答えの1文字目だけ、わくを太くしてありました。順に読むと「か・さ・ね・て」。</p><p>問題のうしろに見えていた線は、かざりではなく、4つに分けた文字でした。4まいそろうと「タイトルヲオセ」と読めます。</p><p>そして題名は、はじめからずっと、答えを言っていました。</p></details>`);
  $('#again').onclick = () => { $('#bar').classList.remove('void'); start(); };
  $('#share').onclick = async () => {
    const url = 'https://sorafjah.github.io/nazotoki/gamen/', text = `謎解き「${T1}」を ${fmt(ms)} で解きました(ヒント${hn ? hn + '回' : 'なし'})`;
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(text + '\n' + url); $('.msg').textContent = 'コピーしました。'; } } catch (e) { if (e.name !== 'AbortError') $('.msg').textContent = '送れませんでした。'; }
  };
}

function show() { prog(); scrollTo(0, 0); S.step < 0 ? start() : S.step < 4 ? question() : clear(); }
let vw = innerWidth;
addEventListener('resize', () => { if (innerWidth !== vw) { vw = innerWidth; if (S.step === 4 && !ended) clear(); } });
setTitle(T1); show();
})();
