/* ===== BUNGA DI AKHIR FLIPBOOK — muat SETELAH script.js ===== */
(() => {
  const FILE = 'rose.html';   // nama file bunga
  const JEDA = 1800;          // jeda (ms) setelah halaman terakhir, sebelum bunga muncul

  const btn = 'position:fixed;z-index:1001;border:0;border-radius:24px;padding:10px 18px;font:600 15px sans-serif;cursor:pointer;background:#fff3e6;color:#5a2a35;';
  document.body.insertAdjacentHTML('beforeend', `
    <button id="fwOpen" hidden style="${btn}left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom,0px))">🌹 See Flowerr?</button>
    <div id="fwBox" hidden style="position:fixed;inset:0;z-index:1000;background:#000">
      <iframe id="fwFrame" title="Bunga" style="width:100%;height:100%;border:0"></iframe>
      <button id="fwClose" style="${btn}right:14px;top:calc(14px + env(safe-area-inset-top,0px))">✕ Kembali ke buku</button>
    </div>`);

  let timer = 0, wasEnd = false;

  function open() {
    clearTimeout(timer);
    $('fwFrame').src = FILE;            // dimuat ulang tiap dibuka, animasi mulai dari awal
    $('fwBox').hidden = false;
  }
  function close() {
    clearTimeout(timer);
    $('fwBox').hidden = true;
    $('fwFrame').src = 'about:blank';   // hentikan animasi
  }
  function check() {
    const end = F === max();
    $('fwOpen').hidden = !end;
    if (end && !wasEnd) timer = setTimeout(open, JEDA);
    if (!end) close();
    wasEnd = end;
  }

  const oldUi = ui;
  ui = function () { oldUi(); check(); };

  $('fwOpen').onclick = open;
  $('fwClose').onclick = close;
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();