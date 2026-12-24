/* ===== FITUR ZOOM: tombol − / +, roda mouse, cubit 2 jari, geser saat diperbesar =====
   Muat SETELAH script.js */
(() => {
  const MIN = .6, MAX = 3;
  let PX = 0, PY = 0, pan = null, pinch = null, lock = false;
  const pts = new Map();

  function clampPan() {
    const k = Math.max(0, ZM - 1) / 2;
    PX = cl(PX, -innerWidth * k, innerWidth * k);
    PY = cl(PY, -innerHeight * k, innerHeight * k);
  }

  /* menggantikan view() milik script.js agar posisi geser ikut dipakai */
  view = function (smooth) {
    clampPan();
    scene.style.transition = smooth ? 'transform .3s ease' : 'none';
    scene.style.transform = `translate(${PX}px,${PY}px) rotateX(${RX}deg) rotateY(${RY}deg) scale(${ZM})`;
    const on = RX > 1 || Math.abs(RY) > 1;
    $('fl').classList.toggle('on', !on); $('d3').classList.toggle('on', on);
    $('zv').textContent = Math.round(ZM * 100) + '%';
    stage.style.cursor = ZM > 1.01 ? 'grab' : '';
  };

  /* zoom ke arah titik (x, y) di layar */
  function zoomTo(z, x, y, smooth) {
    const r = stage.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (x === undefined) { x = cx; y = cy; }
    z = cl(z, MIN, MAX);
    const k = z / ZM;
    PX = x - cx - (x - cx - PX) * k;
    PY = y - cy - (y - cy - PY) * k;
    ZM = z; view(smooth);
  }

  $('zi').onclick = () => zoomTo(ZM * 1.25, undefined, undefined, true);
  $('zo').onclick = () => zoomTo(ZM / 1.25, undefined, undefined, true);
  $('zv').onclick = () => { ZM = 1; PX = PY = 0; view(true); };
  addEventListener('keydown', e => {
    if (e.key === '+' || e.key === '=') $('zi').click();
    if (e.key === '-') $('zo').click();
    if (e.key === '0') $('zv').click();
  });

  addEventListener('wheel', e => {
    if (!stage.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    zoomTo(ZM * (e.deltaY < 0 ? 1.08 : .92), e.clientX, e.clientY);
  }, { capture: true, passive: false });

  stage.style.touchAction = book.style.touchAction = 'none';

  const two = () => {
    const [a, b] = [...pts.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };

  /* dipasang di window (fase capture) supaya bisa mencegah halaman ikut terbalik */
  addEventListener('pointerdown', e => {
    if (!stage.contains(e.target) || e.target.closest('.wish button, .pol')) return;
    if (e.isPrimary) { pts.clear(); pinch = pan = null; lock = false; }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {                                   // mulai cubit: batalkan balik halaman / putar
      if (dr && dr.d) anim(dr.k, dr.d > 0 ? 0 : -180);
      dr = null; ob = null; pan = null; pinch = two(); lock = true;
      e.stopPropagation();
    } else if (ZM > 1.01 && !ROT) {                         // sedang diperbesar: geser, bukan balik halaman
      pan = { id: e.pointerId, x: e.clientX - PX, y: e.clientY - PY };
      e.stopPropagation();
    }
  }, true);

  addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size >= 2) {
      const n = two();
      PX += n.x - pinch.x; PY += n.y - pinch.y;
      zoomTo(ZM * n.d / pinch.d, n.x, n.y);
      pinch = n; e.stopPropagation();
    } else if (pan && pan.id === e.pointerId) {
      PX = e.clientX - pan.x; PY = e.clientY - pan.y; view(false); e.stopPropagation();
    } else if (lock) e.stopPropagation();
  }, true);

  const up = e => {
    if (!pts.delete(e.pointerId)) return;
    if (lock || (pan && pan.id === e.pointerId)) e.stopPropagation();
    if (pts.size < 2) pinch = null;
    if (pan && pan.id === e.pointerId) pan = null;
    if (!pts.size) lock = false;
  };
  addEventListener('pointerup', up, true);
  addEventListener('pointercancel', up, true);

  view(false);
})();