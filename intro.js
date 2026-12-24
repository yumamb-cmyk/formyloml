/* ===== PEMBUKA PIXEL ART: amplop + surat ===== */
(() => {
  /* ubah tulisan di sini (baris surat maksimal ±23 huruf) */
const SURAT = [
  'hey Lovee, my person',
  'happy birthday, babee <3',
  'just wanna remind you that',
  'you mean more to me ',
  'than you know.',
  'glad it’s you, always.'
];
  const SAPA = 'psst Windi My Loveee, tap the heart';
  const TOMBOL = 'check out the flipbook i made >>';

  document.head.insertAdjacentHTML('beforeend', '<link href="https://fonts.googleapis.com/css2?family=VT323&display=swap" rel="stylesheet">');
  document.body.insertAdjacentHTML('beforeend', `
  <div id="intro" style="position:fixed;inset:0;z-index:2000;background:#0b0710;transition:opacity .7s">
    <canvas style="width:100%;height:100%;display:block;cursor:pointer;touch-action:none"></canvas>
    <button id="go" style="position:absolute;left:50%;bottom:11%;transform:translate(-50%,12px);opacity:0;visibility:hidden;transition:.5s;white-space:nowrap;border:3px solid #fff;box-shadow:0 0 0 3px #5a1225,5px 5px 0 3px #000;padding:10px 16px;font:20px VT323,monospace;background:#e8486a;color:#fff;cursor:pointer">${TOMBOL}</button>
  </div>`);
  const box = document.getElementById('intro'), c = box.querySelector('canvas'), x = c.getContext('2d'), go = document.getElementById('go');

  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  function sprite(w, h, color) {                 // gambar per piksel agar tepinya tajam
    const s = canvas(w, h), g = s.getContext('2d');
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const col = color(i, j); if (col) { g.fillStyle = col; g.fillRect(i, j, 1, 1); } }
    return s;
  }
  const W = 156, H = 94, EX = 22, EY = 170, LINE = '#2a1420';
  const edge = (i, j) => i < 2 || j < 2 || i > W - 3 || j > H - 3;
  const side = i => 1 - Math.abs(i - (W - 1) / 2) / ((W - 1) / 2);   // 0 di tepi, 1 di tengah

  const back = sprite(W, H, (i, j) => edge(i, j) ? LINE : '#8f5f55');
  const pocket = sprite(W, H, (i, j) => {
    const v = 52 * side(i);
    if (j < v) return null;
    if (j < v + 2 || edge(i, j)) return LINE;
    const low = H - 46 * side(i);
    if (Math.abs(j - low) < 1) return '#a8705f';
    return j > low ? '#c98d73' : '#dba385';
  });
  const flapDown = sprite(W, 56, (i, j) => { const v = 55 * side(i); return j > v ? null : (j > v - 2 || j < 2) ? LINE : '#eab998'; });
  const flapUp = sprite(W, 56, (i, j) => { const v = 55 * side(i), y = 55 - j; return y > v ? null : y > v - 2 ? LINE : '#b57a68'; });
  const HEART = ['.##...##.', '#oo#.#rr#', '#orr#rrr#', '#rrrrrrr#', '.#rrrrr#.', '..#rrr#..', '...#r#...', '....#....'];
  const heart = sprite(10, 8, (i, j) => ({ '#': LINE, r: '#e0314f', o: '#ff9aab' })[HEART[j][i]]);

  const paper = canvas(146, 100), p = paper.getContext('2d');
  const total = SURAT.join('').length;
  let shown = -1;
  function write(n) {                            // gambar ulang surat hanya saat jumlah huruf berubah
    if (n === shown) return; shown = n;
    const t = canvas(146, 100), g = t.getContext('2d');
    g.font = '13px VT323,monospace'; g.textAlign = 'center'; g.fillStyle = '#4a2a3a';
    SURAT.forEach((l, i) => { g.fillText(l.slice(0, Math.max(0, n)), 73, 17 + i * 13); n -= l.length; });
    const d = g.getImageData(0, 0, 146, 100);
    for (let a = 3; a < d.data.length; a += 4) d.data[a] = d.data[a] > 100 ? 255 : 0;   // tanpa tepi buram
    g.putImageData(d, 0, 0);
    p.fillStyle = LINE; p.fillRect(0, 0, 146, 100);
    p.fillStyle = '#fff4dc'; p.fillRect(2, 2, 142, 96);
    p.fillStyle = '#e8486a'; for (let i = 6; i < 140; i += 8) p.fillRect(i, 4, 4, 2);
    p.drawImage(t, 0, 0);
  }

  const R = Math.random;
  const bits = Array.from({ length: 45 }, () => ({ x: R() * 200, y: R() * 356, s: R() < .7 ? 2 : 3, v: 8 + R() * 18, q: R() * 7 }));
  const clamp = v => Math.max(0, Math.min(1, v));
  const smooth = v => v * v * v * (v * (v * 6 - 15) + 10);          // mulai & berhenti sangat lembut
  const ease = (a, b, t) => smooth(clamp((t - a) / (b - a)));
  let start = null, raf = 0, last = 0;

  function frame(ms) {
    const now = ms / 1000, dt = Math.min(.05, now - last); last = now;
    const t = start === null ? 0 : now - start;
    const d = Math.min(devicePixelRatio, 2), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const k = Math.min(w / 200, h / 356);
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#0b0710'; x.fillRect(0, 0, w, h);
    x.setTransform(k, 0, 0, k, (w - 200 * k) / 2, (h - 356 * k) / 2);
    x.imageSmoothingEnabled = false;

    bits.forEach(b => {
      b.y += b.v * dt; if (b.y > 360) { b.y = -4; b.x = R() * 200; }
      x.fillStyle = b.s === 2 ? '#7a2340' : '#b8375a'; x.fillRect(b.x + Math.sin(now + b.q) * 6, b.y, b.s, b.s);
    });

    const open = ease(.15, 1.3, t), up = ease(1.1, 3.8, t);
    const float = Math.sin(now * 1.6) * 2, y = EY + float;
    x.drawImage(back, EX, y);
    if (open > .5) { const f = (open - .5) * 2 * 56; x.drawImage(flapUp, EX, y - f + 1, W, f); }
    write(Math.max(0, Math.min(total, Math.floor((t - 3.6) * 14))));
    if (open > .9) {
      x.save(); x.beginPath(); x.rect(0, 0, 200, y + H - 2); x.clip();
      x.drawImage(paper, 27, y + 4 - 78 * up);
      x.restore();
    }
    x.drawImage(pocket, EX, y);
    if (open < .5) {
      x.drawImage(flapDown, EX, y, W, 56 * (1 - open * 2));
      const s = 3.2 * (1 + .08 * Math.sin(now * 4)) * (1 - open * 2);
      x.drawImage(heart, 100 - 5 * s, y + 52 - 4 * s, 10 * s, 8 * s);
    }
    if (start === null) { x.font = '15px VT323,monospace'; x.textAlign = 'center'; x.fillStyle = '#ffd9e0'; x.fillText(SAPA, 100, 130); }
    if (t > 4.4 + total / 14) { go.style.visibility = 'visible'; go.style.opacity = 1; go.style.transform = 'translate(-50%,0)'; }
    raf = requestAnimationFrame(frame);
  }

  c.onclick = () => { if (start === null) start = performance.now() / 1000; };
  const block = e => e.stopImmediatePropagation();      // tombol panah tidak membalik buku di belakang
  addEventListener('keydown', block, true);
  go.onclick = () => {
    box.style.opacity = 0;
    removeEventListener('keydown', block, true);
    setTimeout(() => { cancelAnimationFrame(raf); box.remove(); }, 700);
  };
  document.fonts.load('13px VT323').catch(() => {}).then(() => { shown = -1; });
  raf = requestAnimationFrame(frame);
})();