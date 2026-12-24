/* ===== PENGATURAN — ubah bagian ini saja ===== */
const CFG = {
  title: "My Digital Scrapbook",   // tulisan di sampul jika foto sampul belum ada
  ratio: 0.72,                      // lebar : tinggi halaman (0.72 ≈ portrait A5)
  count: 16,                        // jumlah halaman isi: images/1.jpg sampai images/16.jpg
  ext: "jpg",                       // format foto halaman isi (jpg / png / webp)
  cover: "images/cover.jpg",        // sampul depan
  back: "images/back.jpg",          // sampul belakang
  strips: 10,                       // potongan per lembar: makin banyak makin halus (berat di HP lama)
  curl: 3.4,                         // derajat lengkung per potongan (0 = kertas kaku)
  wishSpread: 7,                    // spread yang berisi kue interaktif (7 = yang berlabel "Halaman 14–15")
  blow: { pucker: .5, cheek: .5, funnel: .5, hold: 450, flat: .22 }   // kepekaan deteksi tiupan (hold = ms)
};
/* ============================================= */

const P = [CFG.cover, ...Array.from({ length: CFG.count }, (_, i) => `images/${i + 1}.${CFG.ext}`), CFG.back];
const $ = id => document.getElementById(id), book = $('book'), scene = $('scene'), stage = document.querySelector('.stage');
let S, F = 0, M = null, PW, PH, WS, sheets = [], dr = null, SINGLE = false, PG = [], gen = 0, RX = 18, RY = 0, ZM = 1, ROT = false, ob = null;
const N = CFG.strips, ZS = 1.1, RAD = Math.PI / 180;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const max = () => M === 'd' ? S : S - 1;
const ease = t => -(Math.cos(Math.PI * t) - 1) / 2;                       // mulai & berhenti lembut
const div = (c, p) => { const e = document.createElement('div'); e.className = c; (p || book).append(e); return e; };
const tf = (i, a, top) => `translateZ(${(top ? S + 2 : i < F ? i : S - i) * ZS}px) rotateY(${a}deg)`;

/* ---------- memuat foto (jika belum ada → halaman penanda) ---------- */
function svg(i) {
  const cv = i === 0, w = Math.round(1000 * CFG.ratio), bg = cv ? '#3b2219' : '#efe4c9', fg = cv ? '#f1e4c8' : '#6b4636';
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 1000" preserveAspectRatio="none"><defs><pattern id="d" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.6" fill="${cv ? '#6a4636' : '#c9b48c'}"/></pattern></defs><rect width="100%" height="100%" fill="${bg}"/><rect width="100%" height="100%" fill="url(#d)"/><g text-anchor="middle" fill="${fg}" font-family="Georgia,serif"><text x="${w / 2}" y="470" font-size="${cv ? 70 : 150}">${cv ? '✦' : i}</text><text x="${w / 2}" y="550" font-size="34">${cv ? CFG.title : 'taruh foto di'}</text><text x="${w / 2}" y="600" font-size="24" font-family="monospace">${P[i]}</text></g></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(s);
}
const load = i => (i === 2 * CFG.wishSpread - 1 || i === 2 * CFG.wishSpread)
  ? Promise.resolve({ u: PAPER, w: Math.round(1000 * CFG.ratio), h: 1000 })
  : new Promise(r => {
  const im = new Image();
  im.onload = () => r({ u: P[i], w: im.naturalWidth, h: im.naturalHeight });
  im.onerror = () => r({ u: svg(i), w: Math.round(1000 * CFG.ratio), h: 1000 });
  im.src = P[i];
});

/* ---------- membuat lembar ---------- */
function paint(el, i, x) {                       // x = posisi potongan di dalam halaman (px)
  const d = PG[i]; if (!d) return;
  const k = Math.max(PW / d.w, PH / d.h), w = d.w * k, h = d.h * k;   // setara object-fit: cover
  el.style.backgroundImage = `url("${d.u}")`;
  el.style.backgroundSize = `${w}px ${h}px`;
  el.style.backgroundPosition = `${(PW - w) / 2 - x}px ${(PH - h) / 2}px`;
}

function mkSheet(a, b) {
  const s = div('sheet'), flat = div('flat', s);
  [[a, 'fc'], [b, 'fc bk']].forEach(([pi, c]) => { if (pi !== undefined) paint(div(c, flat), pi, 0); });
  s.st = []; let par = div('strips', s);
  for (let k = 0; k < N; k++) {                  // potongan bersarang: tiap potongan menempel di tepi potongan sebelumnya
    const t = div('st', par); t.style.width = (WS + 1) + 'px'; if (k) t.style.left = WS + 'px';
    [[a, k * WS, 'fc'], [b, PW - (k + 1) * WS - 1, 'fc bk']].forEach(([pi, x, c]) => { if (pi !== undefined) paint(div(c, t), pi, x); });
    s.st.push(t); par = t;
  }
  s.a = 0; return s;
}

/* th = sudut lembar (0 … -180), dir = arah gerak (1 maju, -1 mundur), top = angkat ke paling atas */
function render(i, th, dir, top) {
  const s = sheets[i]; s.a = th; s.style.transform = tf(i, th, top);
  const bend = -dir * CFG.curl * Math.sin(-th / 180 * Math.PI);     // ujung kertas "memimpin", tepi dekat jilid menyusul
  let a = th;
  s.st.forEach((t, k) => {
    if (k) { a += bend; t.style.transform = `rotateY(${bend}deg)`; }
    t.style.setProperty('--sh', ((1 - Math.abs(Math.cos(a * RAD))) * .5).toFixed(3));   // gelap bila menghadap miring
  });
}

function anim(i, to) {
  const s = sheets[i], from = s.a, dir = to < from ? 1 : -1, g = gen, t0 = performance.now();
  const ms = 300 + 650 * Math.abs(to - from) / 180;
  cancelAnimationFrame(s.raf);
  if (from === to) { render(i, to, dir, 0); s.classList.remove('mv'); syncWish(); return; }
  s.classList.add('mv'); render(i, from, dir, 1);
  const tick = now => {
    if (g !== gen) return;
    const t = Math.min(1, (now - t0) / ms);
    if (t < 1) { render(i, from + (to - from) * ease(t), dir, 1); s.raf = requestAnimationFrame(tick); }
    else { render(i, to, dir, 0); s.classList.remove('mv'); syncWish(); }
  };
  s.raf = requestAnimationFrame(tick);
}

/* ---------- membangun buku ---------- */
function build() {
  gen++; leaveWish();
  const old = M, cur = old ? (old === 'd' ? F * 2 : F) : 0;
  M = SINGLE ? 's' : 'd';                                  // default 2 halaman (tombol 📖/📄 untuk ganti)
  $('md').textContent = SINGLE ? '📖' : '📄';
  const R = CFG.ratio, W = innerWidth, H = innerHeight - 100;
  PW = Math.floor(M === 'd' ? Math.min(W * .96 / 2, H * R) : Math.min(W * .94, H * R));
  PH = PW / R; WS = PW / N;
  book.style.transition = 'none';
  book.style.setProperty('--pw', PW + 'px'); book.style.setProperty('--ph', PH + 'px');
  book.className = 'book' + (M === 's' ? ' s' : ''); book.innerHTML = '';
  book.insertAdjacentHTML('afterbegin', '<div class="board" id="bl"></div><div class="board" id="br" style="left:calc(var(--pw) - 9px)"></div>');
  const defs = [];
  if (M === 'd') for (let i = 0; i < P.length; i += 2) defs.push([i, i + 1]);
  else P.forEach((_, i) => defs.push([i]));
  S = defs.length;
  F = cl(M === 'd' ? Math.round(cur / 2) : cur, 0, max());
  sheets = defs.map(([a, b]) => mkSheet(a, b));
  sheets.forEach((s, i) => { s.a = i < F ? -180 : 0; s.style.transform = tf(i, s.a); });
  book.insertAdjacentHTML('beforeend', '<div class="sp" id="sp"></div>');
  $('sp').style.transform = `translateZ(${(S + 3) * ZS}px)`;
  book.insertAdjacentHTML('beforeend', wishHTML());
  const ws = $('ws'); ws.style.transform = `translateZ(${(S + 2.5) * ZS}px)`; ws.style.setProperty('--paper', `url("${PAPER}")`);
  renderWish();
  ui();
  requestAnimationFrame(() => requestAnimationFrame(() => book.style.transition = ''));
}

function ui() {
  const x = M === 'd' ? (F === 0 ? -PW / 2 : F === S ? PW / 2 : 0) : 0;
  book.style.transform = `translateX(${x}px)`;
  const full = M === 'd' && F > 0 && F < S;                // sampul keras mengikuti buku terbuka / tertutup
  $('bl').style.opacity = (M === 's' || F > 0) ? 1 : 0;      // alas kiri hanya ada jika sudah ada halaman di kiri
  $('br').style.opacity = (M === 'd' && F < S) ? 1 : 0;      // alas kanan hilang saat buku sudah di halaman akhir
  $('sp').style.display = full ? 'block' : 'none';
  const m = max(); $('pg').style.width = (m ? F / m * 100 : 0) + '%';
  $('lb').textContent = M === 'd'
    ? (F === 0 ? 'Sampul' : F === S ? 'Halaman akhir' : `Halaman ${F * 2}–${F * 2 + 1}`)
    : `Halaman ${F + 1} / ${P.length}`;
  $('pv').disabled = F === 0; $('nx').disabled = F === m;
  syncWish();
}

function step(d) {
  const n = F + d; if (n < 0 || n > max()) return;
  const k = d > 0 ? F : F - 1; F = n; anim(k, d > 0 ? -180 : 0); ui(); $('hint').classList.add('off');
}

/* ---------- geser (drag) & ketuk (tap) ---------- */
book.onpointerdown = e => {
  if (ROT) { ob = { x: e.clientX, y: e.clientY, rx: RX, ry: RY }; book.setPointerCapture(e.pointerId); return; }   // mode putar
  if (e.target.closest('.wish button, .pol')) return;      // tombol & bingkai kamera tidak memicu balik halaman
  dr = { x: e.clientX, t: Date.now(), d: 0, k: -1, p: 0, la: 0, dm: 1 }; book.setPointerCapture(e.pointerId);
};
book.onpointermove = e => {
  if (!dr) return;
  const dx = e.clientX - dr.x;
  if (!dr.d && Math.abs(dx) > 8) {
    const d = dx < 0 ? 1 : -1, n = F + d;
    if (n < 0 || n > max()) { dr = null; return; }
    dr.d = d; dr.k = d > 0 ? F : F - 1; dr.dm = d; dr.la = d > 0 ? 0 : -180;
    const s = sheets[dr.k]; cancelAnimationFrame(s.raf); s.classList.add('mv'); syncWish();
  }
  if (dr && dr.d) {
    const p = cl(Math.abs(dx) / (PW * 1.1), 0, 1); dr.p = p;
    const a = dr.d > 0 ? -180 * p : -180 + 180 * p;
    if (a !== dr.la) dr.dm = a < dr.la ? 1 : -1;
    dr.la = a; render(dr.k, a, dr.dm, 1);
  }
};
book.onpointerup = e => {
  if (!dr) return;
  const x = dr; dr = null;
  const dt = Math.max(1, Date.now() - x.t), dx = e.clientX - x.x;
  if (x.d) {
    const commit = x.p > .3 || (Math.abs(dx) / dt > .5 && Math.abs(dx) > 25);
    if (commit) F += x.d;
    anim(x.k, commit ? (x.d > 0 ? -180 : 0) : (x.d > 0 ? 0 : -180));
    ui(); $('hint').classList.add('off');
  } else if (Math.abs(dx) < 8 && dt < 500) {
    let fwd;
    if (M === 'd') fwd = F === 0 ? true : F === S ? false : e.clientX > innerWidth / 2;
    else fwd = e.clientX > innerWidth * .35;
    step(fwd ? 1 : -1);
  }
};
book.onpointercancel = () => { if (dr && dr.d) anim(dr.k, dr.d > 0 ? 0 : -180); dr = null; };

$('nx').onclick = () => step(1);
$('pv').onclick = () => step(-1);
$('md').onclick = () => { SINGLE = !SINGLE; build(); };
addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
let rt, lw = innerWidth, lh = innerHeight;
addEventListener('resize', () => {
  clearTimeout(rt);
  rt = setTimeout(() => { if (innerWidth === lw && Math.abs(innerHeight - lh) < 150) return; lw = innerWidth; lh = innerHeight; build(); }, 200);   // abaikan getaran bilah alamat di HP
});

/* ---------- tampilan 3D: tombol Flat / 3D + putar buku dengan menggeser latar ---------- */
function view(anim) {
  scene.style.transition = anim ? 'transform .6s cubic-bezier(.45,.05,.25,1)' : 'none';
  scene.style.transform = `rotateX(${RX}deg) rotateY(${RY}deg) scale(${ZM})`;
  const on = RX > 1 || Math.abs(RY) > 1;
  $('fl').classList.toggle('on', !on); $('d3').classList.toggle('on', on);
}
$('fl').onclick = () => { RX = RY = 0; view(true); };
$('d3').onclick = () => { RX = 18; RY = 0; view(true); };
$('rt').onclick = () => { ROT = !ROT; $('rt').classList.toggle('on', ROT); };     // mode putar: geser di mana saja untuk memutar buku
stage.addEventListener('wheel', e => { ZM = cl(ZM * (e.deltaY < 0 ? 1.08 : .92), .6, 2.2); view(false); }, { passive: true });
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('#book')) return;
  ob = { x: e.clientX, y: e.clientY, rx: RX, ry: RY }; stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', e => {
  if (!ob) return;
  RX = cl(ob.rx + (e.clientY - ob.y) * .3, -15, 80); RY = cl(ob.ry + (e.clientX - ob.x) * .3, -80, 80); view(false);
});
stage.addEventListener('pointerup', () => ob = null);
stage.addEventListener('pointercancel', () => ob = null);
stage.addEventListener('dblclick', e => { if (!e.target.closest('#book')) { RX = 18; RY = 0; ZM = 1; view(true); } });

/* =====================================================================
   FITUR: Interactive Birthday Cake — spread berlabel "Halaman 14–15"
   Api lilin HANYA menyala jika tiupan benar-benar terdeteksi:
   (1) bibir mengerucut / pipi menggembung lewat MediaPipe Face Landmarker, atau
   (2) suara tiupan lewat mikrofon.
   ===================================================================== */
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const W = { st: 'idle', msg: '', lit: false, photo: false, mode: 'cam', mic: false, face: false, id: 0, m: { f: 0, m: 0 }, cs: null, ms: null, ac: null, raf: 0, mraf: 0, pg: '', auto: false, fs: '' };
const PAPER = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(1000 * CFG.ratio)} 1000" preserveAspectRatio="none"><defs><pattern id="d" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.6" fill="#c9b48c"/></pattern></defs><rect width="100%" height="100%" fill="#efe4c9"/><rect width="100%" height="100%" fill="url(#d)"/></svg>`);

function cakeSVG() {
  const sw = ([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="11" fill="#fffdf6" stroke="#e3d1b1" stroke-width="1.6"/><path d="M${x - 4} ${y - 8}q4-9 8 0z" fill="#fffdf6" stroke="#e3d1b1" stroke-width="1.4"/>`;
  const front = [[62, 178], [88, 194], [120, 200], [150, 202], [180, 200], [212, 194], [238, 178]].map(sw).join('');
  const back = [[78, 160], [112, 152], [150, 148], [188, 152], [222, 160]].map(sw).join('');
  const candle = (x, c) => `<g transform="translate(${x} 0)"><circle class="glow" cx="0" cy="76" r="46" fill="url(#gl)"/><rect x="-7" y="96" width="14" height="68" rx="3" fill="url(#cs)" stroke="#d98a9a" stroke-width="1.6"/><path d="M0 96v-9" stroke="#3a2a22" stroke-width="2.6" stroke-linecap="round"/><g class="flame ${c}"><path d="M0 52C9 64 11 77 0 88C-11 77 -9 64 0 52Z" fill="url(#fm)"/><path d="M0 69C4 75 4 81 0 85C-4 81 -4 75 0 69Z" fill="#fff8dc"/></g></g>`;
  const berry = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0-8C-12-11-15 4 0 15C15 4 12-11 0-8Z" fill="#e0455a" stroke="#b92d44" stroke-width="1.6"/><path d="M-7-8L0-15L7-8L0-5Z" fill="#6b9a52"/><circle cx="-4" cy="2" r="1.1" fill="#fbd6a8"/><circle cx="4" cy="3" r="1.1" fill="#fbd6a8"/><circle cx="0" cy="8" r="1.1" fill="#fbd6a8"/></g>`;
  return `<svg class="cake" viewBox="0 36 300 270" aria-hidden="true"><defs>
<pattern id="gk" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)"><rect width="24" height="24" fill="#fbe4e8"/><rect width="12" height="24" fill="#f5c2cc" opacity=".75"/><rect width="24" height="12" fill="#f5c2cc" opacity=".75"/></pattern>
<pattern id="cs" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="10" height="10" fill="#fff"/><rect width="5" height="10" fill="#ee8fa3"/></pattern>
<radialGradient id="gl"><stop offset="0" stop-color="#ffd27a" stop-opacity=".95"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
<linearGradient id="fm" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff9a3c"/><stop offset=".6" stop-color="#ffd24a"/><stop offset="1" stop-color="#fff6c8"/></linearGradient></defs>
<polygon points="34,236 266,228 296,298 16,302" fill="url(#gk)" opacity=".9"/>
<ellipse cx="150" cy="264" rx="124" ry="28" fill="#d8d3d9" stroke="#b7b0b9"/><ellipse cx="150" cy="260" rx="108" ry="22" fill="#ece8ec"/>
<path d="M58 172v62c0 20 42 32 92 32s92-12 92-32v-62z" fill="#fbf1da" stroke="#cdb08a" stroke-width="2"/>
<path d="M58 196Q150 240 242 196V224Q150 268 58 224Z" fill="#ef8fa2" stroke="#d96f87" stroke-width="2"/>
<ellipse cx="150" cy="172" rx="92" ry="26" fill="#fffaf0" stroke="#cdb08a" stroke-width="2"/>${back}${candle(128, '')}${candle(172, 'f2')}${berry(100, 166)}${berry(200, 166)}${berry(150, 152)}${front}
<g transform="rotate(-3 150 183)"><rect x="104" y="164" width="92" height="38" rx="6" fill="#5a3326" stroke="#3b2118" stroke-width="1.6"/><text x="150" y="181" text-anchor="middle" font-family="Caveat,cursive" font-size="20" font-weight="700" fill="#f3e6cf">Happy</text><text x="150" y="199" text-anchor="middle" font-family="Caveat,cursive" font-size="20" font-weight="700" fill="#f3e6cf">Birthday ♡</text></g>
<path d="M150 224C118 196 96 214 108 238C118 250 140 236 150 224Z M150 224C182 196 204 214 192 238C182 250 160 236 150 224Z" fill="#ef8fa2" stroke="#d96f87" stroke-width="2"/>
<path d="M146 236L130 270L146 262ZM154 236L170 270L154 262Z" fill="#ef8fa2" stroke="#d96f87" stroke-width="2"/><ellipse cx="150" cy="227" rx="11" ry="12" fill="#e57b94" stroke="#d96f87" stroke-width="2"/></svg>`;
}

function wishHTML() {
  const fx = [[12, 22], [80, 18], [22, 52], [70, 48], [45, 12], [88, 60], [8, 66]].map(([x, y], i) => `<span class="spk" style="--x:${x}%;--y:${y}%;--d:${i * .25}s">${i % 2 ? '✦' : '✧'}</span>`).join('')
    + [30, 42, 55, 65, 36, 60].map((x, i) => `<span class="hrt" style="--x:${x}%;--d:${i * .35}s">♡</span>`).join('');
  return `<div class="wish" id="ws" data-st="idle">
<div class="wp wl"><div class="warm"></div><div class="wt">A Wish for You ♡ ♡</div>${cakeSVG()}<div class="fx">${fx}</div>
<p class="wres" data-s="done">	May life always be kind to you. ♡ ♡</p>
<button class="wbtn" data-act="cam" data-s="idle">📷 Blow the Candles</button>
<button class="wbtn" data-act="again" data-s="done">↻ Ulangi</button></div>
<div class="wp wr"><div class="pol"><i class="tape"></i><div class="vf"><video id="wv" playsinline muted autoplay></video><canvas id="wc" width="480" height="480"></canvas><div class="wave"><b></b><b></b><b></b><b></b><b></b></div><div class="ph2">✦</div><i class="cn a"></i><i class="cn b"></i><i class="cn c"></i><i class="cn d"></i></div></div>
<div class="mt" data-s="live"><b id="wm"></b></div>
<p class="wins" data-s="ask live">Close your eyes, make a wish, and blow the candles!</p>
<p class="wst" data-s="ask live err"></p>
<p class="widle" data-s="idle">Ambil foto saat meniup lilin!</p>
<p class="widle" data-s="done" id="wcap"></p>
<div class="wrow"><button data-act="mic" data-s="live err">🎤 Suara tiupan</button><button data-act="retry" data-s="err">📷 Coba lagi</button><button data-act="close" data-s="ask live err">✕ Tutup kamera</button></div></div></div>`;
}

function renderWish() {
  const w = $('ws'); if (!w) return;
  w.dataset.st = W.st; w.classList.toggle('lit', W.lit); w.classList.toggle('mic', W.mode === 'mic'); w.classList.toggle('photo', W.photo);
  w.querySelectorAll('[data-s]').forEach(e => { e.hidden = !e.dataset.s.split(' ').includes(W.st); });
  w.querySelector('.wst').textContent = W.msg || '';
  $('wcap').textContent = W.photo ? 'Foto saat meniup lilin ♡' : 'Doamu sudah terkirim ♡';
  const mb = w.querySelector('[data-act=mic]'); mb.textContent = W.mic ? '🎤 Mikrofon aktif' : '🎤 Suara tiupan'; mb.classList.toggle('on', W.mic);
}
const meter = () => { const m = $('wm'); if (m) m.style.width = Math.min(1, Math.max(W.m.f, W.m.m)) * 100 + '%'; };

/* spread kue sedang terlihat & tidak ada lembar yang bergerak? */
function wishOn() {
  const k = CFG.wishSpread;
  return !sheets.some(s => s.classList.contains('mv')) && (M === 'd' ? F === k : (F === 2 * k - 1 || F === 2 * k));
}
function syncWish() {
  const w = $('ws'); if (!w) return;
  const on = wishOn(), pg = M === 'd' ? '' : (F === 2 * CFG.wishSpread - 1 ? 'l' : 'r');
  if (on && pg !== W.pg && (W.st === 'ask' || W.st === 'live')) closeCam();      // pindah halaman → kamera berhenti
  W.pg = on ? pg : '';
  w.dataset.pg = pg; w.classList.toggle('show', on);
  if (!on && (W.st !== 'idle' || W.lit)) leaveWish();                           // keluar dari spread → kamera berhenti & reset
  if (on && W.auto && pg === 'r') { W.auto = false; openCam(); }
}

/* ---------- kamera & mikrofon ---------- */
function stopAll() {
  W.id++; cancelAnimationFrame(W.raf); cancelAnimationFrame(W.mraf);
  [W.cs, W.ms].forEach(s => s && s.getTracks().forEach(t => t.stop())); W.cs = W.ms = null;
  if (W.ac) { W.ac.close().catch(() => {}); W.ac = null; }
  const v = $('wv'); if (v) v.srcObject = null;
  W.face = false; W.mic = false; W.m = { f: 0, m: 0 }; W.fs = ''; meter();
}
function leaveWish() { stopAll(); W.st = 'idle'; W.msg = ''; W.lit = false; W.photo = false; W.mode = 'cam'; W.auto = false; renderWish(); }
function closeCam() { stopAll(); W.st = 'idle'; W.msg = ''; W.mode = 'cam'; renderWish(); }
function againWish() { stopAll(); W.st = 'idle'; W.msg = ''; W.lit = false; W.photo = false; W.mode = 'cam'; renderWish(); }
function fail(msg) { stopAll(); W.st = 'err'; W.msg = msg; renderWish(); }

let FL = null;
async function loadFace() {
  if (FL) return FL;
  const { FaceLandmarker, FilesetResolver } = await import(`${MP}/vision_bundle.mjs`);
  const fs = await FilesetResolver.forVisionTasks(`${MP}/wasm`);
  const mk = d => FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true });
  try { FL = await mk('GPU'); } catch { FL = await mk('CPU'); }
  return FL;
}

async function openCam() {
  stopAll(); const id = W.id;
  W.lit = false; W.photo = false; W.mode = 'cam'; W.st = 'ask'; W.msg = 'Meminta izin kamera…'; renderWish();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return fail('Kamera tidak tersedia di browser ini. Buka lewat HTTPS atau localhost, atau pakai suara tiupan (mikrofon).');
  let cs;
  try { cs = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } }, audio: false }); }
  catch (e) {
    if (id !== W.id) return;
    return fail(e.name === 'NotAllowedError' || e.name === 'SecurityError'
      ? 'Izin kamera ditolak. Izinkan kamera di pengaturan browser, atau pakai suara tiupan (mikrofon).'
      : 'Kamera tidak bisa dibuka. Kamu bisa pakai suara tiupan (mikrofon) sebagai gantinya.');
  }
  if (id !== W.id) { cs.getTracks().forEach(t => t.stop()); return; }       // pengguna sudah menutup / pindah halaman
  W.cs = cs; const v = $('wv'); v.srcObject = cs; try { await v.play(); } catch {}
  W.st = 'live'; W.msg = 'Memuat pendeteksi wajah…'; renderWish();
  try { await loadFace(); }
  catch { if (id === W.id) { W.msg = 'Pendeteksi wajah gagal dimuat (butuh internet). Tekan “Suara tiupan” untuk memakai mikrofon.'; renderWish(); } return; }
  if (id !== W.id) return;
  W.face = true; W.msg = 'Hadapkan wajah ke kamera ♡'; renderWish(); faceLoop(id);
}

function faceLoop(id) {
  const v = $('wv'), B = CFG.blow; let hold = 0, last = performance.now(), lt = -1;
  const tick = () => {
    if (id !== W.id) return;
    if (v.readyState >= 2 && v.currentTime !== lt) {
      lt = v.currentTime; const now = performance.now(), dt = now - last; last = now;
      const bs = FL.detectForVideo(v, now).faceBlendshapes;
      const cat = bs && bs[0] && bs[0].categories;
      let fs = 'no';
      if (cat) {
        fs = 'ok'; const g = n => { const c = cat.find(x => x.categoryName === n); return c ? c.score : 0; };
        const pu = g('mouthPucker'), ch = g('cheekPuff'), fu = g('mouthFunnel');
        hold = (pu > B.pucker || ch > B.cheek || (fu > B.funnel && pu > .3)) ? hold + dt : Math.max(0, hold - dt * 2);
      } else hold = 0;
      if (fs !== W.fs) { W.fs = fs; W.msg = fs === 'ok' ? 'Kerucutkan bibir dan tiup ♡' : 'Wajahmu belum terlihat — hadapkan ke kamera'; renderWish(); }
      W.m.f = hold / B.hold; meter();
      if (hold >= B.hold) return blown();
    }
    W.raf = requestAnimationFrame(tick);
  };
  W.raf = requestAnimationFrame(tick);
}

async function micStart() {
  const id = W.id;
  if (W.st !== 'live') { W.st = 'live'; W.mode = 'mic'; }
  W.msg = 'Meminta izin mikrofon…'; renderWish();
  let ms;
  try { ms = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
  catch {
    if (id !== W.id) return;
    if (W.cs) { W.msg = 'Izin mikrofon ditolak — pakai deteksi wajah saja.'; return renderWish(); }
    return fail('Izin mikrofon ditolak atau mikrofon tidak tersedia.');
  }
  if (id !== W.id) { ms.getTracks().forEach(t => t.stop()); return; }
  W.ms = ms; const ac = W.ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
  const an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(ms).connect(an);
  const td = new Float32Array(an.fftSize), fd = new Float32Array(an.frequencyBinCount);
  let base = 0, n = 0, hold = 0, t0 = performance.now(), last = t0;
  W.mic = true; W.msg = 'Mendengarkan… tiup ke arah mikrofon ♡'; renderWish();
  const tick = now => {
    if (id !== W.id) return;
    const dt = now - last; last = now;
    an.getFloatTimeDomainData(td); let s = 0; for (const x of td) s += x * x; const rms = Math.sqrt(s / td.length);
    if (now - t0 < 700) { base += rms; n++; hold = 0; }                        // kalibrasi suara latar
    else {
      an.getFloatFrequencyData(fd); let lg = 0, am = 0; const K = 90;
      for (let k = 1; k <= K; k++) { const p = Math.pow(10, Math.max(fd[k], -140) / 10); lg += Math.log(p + 1e-14); am += p; }
      const flat = Math.exp(lg / K) / (am / K + 1e-14), thr = cl(base / n * 3.5, .04, .3);   // tiupan = keras & seperti derau (bukan suara bicara)
      hold = (rms > thr && flat > CFG.blow.flat) ? hold + dt : Math.max(0, hold - dt * 2);
    }
    W.m.m = hold / CFG.blow.hold; meter();
    if (hold >= CFG.blow.hold) return blown();
    W.mraf = requestAnimationFrame(tick);
  };
  W.mraf = requestAnimationFrame(tick);
}
function micToggle() {
  if (!W.mic) return micStart();
  if (W.mode === 'mic') return closeCam();
  cancelAnimationFrame(W.mraf); if (W.ms) W.ms.getTracks().forEach(t => t.stop()); W.ms = null;
  if (W.ac) { W.ac.close().catch(() => {}); W.ac = null; }
  W.mic = false; W.m.m = 0; meter(); W.msg = 'Mikrofon dimatikan.'; renderWish();
}

/* dipanggil HANYA setelah tiupan benar-benar terdeteksi */
function blown() {
  const v = $('wv'); W.photo = false;
  if (W.cs && v && v.videoWidth) {                       // foto saat meniup (hanya di perangkat ini, tidak dikirim ke mana pun)
    const c = $('wc'), x = c.getContext('2d'), s = Math.min(v.videoWidth, v.videoHeight);
    x.save(); x.translate(480, 0); x.scale(-1, 1); x.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, 480, 480); x.restore();
    W.photo = true;
  }
  stopAll(); W.st = 'done'; W.lit = true; W.msg = ''; renderWish();
  const k = 2 * CFG.wishSpread;
  if (M === 's' && F === k) setTimeout(() => { if (W.st === 'done' && M === 's' && F === k) step(-1); }, 1800);   // mode 1 halaman: kembali ke halaman kue
}

book.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'cam' && M === 's' && F === 2 * CFG.wishSpread - 1) { W.auto = true; step(1); return; }   // mode 1 halaman: kamera ada di halaman berikutnya
  ({ cam: openCam, retry: openCam, mic: micToggle, close: closeCam, again: againWish })[a]();
});

/* ---------- mulai: muat semua foto dulu, lalu bangun buku ---------- */
view(false);
Promise.all(P.map((_, i) => load(i))).then(d => { PG = d; build(); });