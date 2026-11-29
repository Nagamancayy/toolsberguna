'use strict';
// Tool yang berjalan sepenuhnya di browser (file tidak dikirim ke server):
//   - Kompres Foto ke Ukuran Target  -> window.PhotoTool
//   - Buat QR Code                    -> window.QRTool

(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(2) + ' MB';
  }

  const scripts = {};
  function loadScript(src) {
    if (!scripts[src]) {
      scripts[src] = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = () => { delete scripts[src]; reject(new Error('Gagal memuat ' + src)); };
        document.head.appendChild(s);
      });
    }
    return scripts[src];
  }

  function saveBlob(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function showMsg(sel, text, kind = '') {
    const m = $(sel);
    m.textContent = text;
    m.className = 'msg ' + kind;
    m.hidden = false;
  }

  function metaRow(sel, parts, extraHtml = '') {
    const el = $(sel);
    el.innerHTML = parts.map((p, i) => `<span${i === 0 ? ' class="meta-name"' : ''}>${esc(p)}</span>`).join('') + extraHtml;
    el.hidden = false;
  }

  // =====================================================================
  // Kompres Foto ke Ukuran Target
  // =====================================================================
  const TARGETS = [['100', '100 KB'], ['200', '200 KB'], ['500', '500 KB'], ['1024', '1 MB'], ['2048', '2 MB'], ['custom', 'Kustom']];
  const ph = { built: false, busy: false, file: null, bitmap: null, inUrl: null, outUrl: null, target: '200' };

  function canEncode(type) {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    return c.toDataURL(type).startsWith('data:' + type);
  }

  function buildPhoto() {
    const seg = $('#ph-targets');
    for (const [v, label] of TARGETS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.dataset.v = v;
      b.textContent = label;
      b.addEventListener('click', () => selectTarget(v));
      seg.appendChild(b);
    }
    selectTarget(ph.target);

    const types = [['image/jpeg', 'JPG (paling diterima formulir)']];
    if (canEncode('image/webp')) types.push(['image/webp', 'WEBP (lebih kecil)']);
    for (const [v, l] of types) $('#ph-type').add(new Option(l, v));

    const input = $('#ph-file');
    const drop = $('#ph-drop');
    drop.addEventListener('click', (e) => { e.preventDefault(); input.click(); });
    drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.add('over')));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('over')));
    input.addEventListener('change', () => { const f = input.files[0]; input.value = ''; if (f) setPhoto(f); });
    $('#ph-change').addEventListener('click', () => input.click());
    $('#ph-go').addEventListener('click', runCompress);
    $('#ph-range').addEventListener('input', (e) => $('#ph-compare').style.setProperty('--pos', e.target.value + '%'));
    ph.built = true;
  }

  function selectTarget(v) {
    ph.target = v;
    for (const b of document.querySelectorAll('#ph-targets button')) b.setAttribute('aria-checked', String(b.dataset.v === v));
    $('#ph-custom-wrap').hidden = v !== 'custom';
  }

  function resetPhotoOut() {
    $('#ph-empty').hidden = false;
    $('#ph-out').hidden = true;
    if (ph.outUrl) { URL.revokeObjectURL(ph.outUrl); ph.outUrl = null; }
  }

  async function setPhoto(f) {
    const ok = /\.(jpe?g|png|webp|bmp)$/i.test(f.name) || /^image\/(jpeg|png|webp|bmp)$/.test(f.type);
    if (!ok) return showMsg('#ph-msg', 'Format foto belum didukung. Gunakan JPG, PNG, WEBP, atau BMP.', 'error');
    resetPhotoOut();
    $('#ph-msg').hidden = true;
    let bmp;
    try {
      bmp = await createImageBitmap(f, { imageOrientation: 'from-image' });
    } catch {
      return showMsg('#ph-msg', 'Foto ini tidak bisa dibaca oleh browser.', 'error');
    }
    ph.bitmap?.close?.();
    ph.bitmap = bmp;
    if (ph.inUrl) URL.revokeObjectURL(ph.inUrl);
    ph.file = f;
    ph.inUrl = URL.createObjectURL(f);
    $('#ph-drop').hidden = true;
    $('#ph-in').hidden = false;
    $('#ph-in-img').src = ph.inUrl;
    $('#ph-change').hidden = false;
    metaRow('#ph-in-meta', [f.name, fmtSize(f.size), `${bmp.width}×${bmp.height}`]);
    $('#ph-go').disabled = false;
  }

  // Cari kualitas tertinggi yang masih di bawah target; jika kualitas terendah
  // pun masih terlalu besar, perkecil dimensi lalu ulangi.
  async function compressTo(bmp, { target, type, maxDim }) {
    const w0 = bmp.width, h0 = bmp.height;
    const long = Math.max(w0, h0);
    let scale = maxDim && long > maxDim ? maxDim / long : 1;
    let smallest = null;
    for (let round = 0; round < 12; round++) {
      const w = Math.max(1, Math.round(w0 * scale));
      const h = Math.max(1, Math.round(h0 * scale));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      g.fillStyle = '#ffffff';            // latar putih untuk PNG transparan
      g.fillRect(0, 0, w, h);
      g.imageSmoothingQuality = 'high';
      g.drawImage(bmp, 0, 0, w, h);
      const enc = (q) => new Promise((r) => c.toBlob(r, type, q));

      const top = await enc(0.92);
      if (top.size <= target) return { blob: top, q: 0.92, w, h };
      let lo = 0.35, hi = 0.92;
      const low = await enc(lo);
      if (!smallest || low.size < smallest.size) smallest = low;
      if (low.size <= target) {
        let best = { blob: low, q: lo };
        for (let i = 0; i < 7; i++) {
          const q = (lo + hi) / 2;
          const b = await enc(q);
          if (b.size <= target) { best = { blob: b, q }; lo = q; } else hi = q;
        }
        return { ...best, w, h };
      }
      if (w <= 48 || h <= 48) break;
      scale *= Math.max(0.5, Math.min(0.9, Math.sqrt(target / low.size) * 0.95));
    }
    throw new Error(`Target terlalu kecil untuk foto ini. Hasil terkecil yang bisa dicapai ${fmtSize(smallest.size)}. Coba target yang lebih besar.`);
  }

  async function runCompress() {
    if (!ph.bitmap || ph.busy) return;
    const kb = ph.target === 'custom' ? Number($('#ph-custom').value) : Number(ph.target);
    if (!Number.isFinite(kb) || kb < 10) return showMsg('#ph-msg', 'Isi ukuran kustom minimal 10 KB.', 'error');
    const target = kb * 1024;
    const type = $('#ph-type').value;
    const maxDim = Number($('#ph-maxdim').value);
    const go = $('#ph-go');
    ph.busy = true;
    go.disabled = true;
    go.textContent = 'Mengompres…';
    $('#ph-msg').hidden = true;
    try {
      const res = await compressTo(ph.bitmap, { target, type, maxDim });
      showPhotoResult(res, target, type, kb);
    } catch (e) {
      showMsg('#ph-msg', e.message || 'Gagal mengompres foto.', 'error');
    } finally {
      ph.busy = false;
      go.disabled = false;
      go.textContent = 'Kompres foto';
    }
  }

  function showPhotoResult(res, target, type, kb) {
    if (ph.outUrl) URL.revokeObjectURL(ph.outUrl);
    ph.outUrl = URL.createObjectURL(res.blob);
    $('#ph-empty').hidden = true;
    $('#ph-out').hidden = false;
    $('#ph-after').src = ph.outUrl;
    $('#ph-before').src = ph.inUrl;
    $('#ph-range').value = 50;
    $('#ph-compare').style.setProperty('--pos', '50%');

    const ext = type === 'image/webp' ? 'webp' : 'jpg';
    const label = kb >= 1024 && kb % 1024 === 0 ? `${kb / 1024}mb` : `${Math.round(kb)}kb`;
    const name = ph.file.name.replace(/\.[^.]+$/, '') + `-${label}.${ext}`;
    const pct = Math.round((res.blob.size / ph.file.size - 1) * 100);
    metaRow('#ph-out-meta', [name, fmtSize(res.blob.size), `${res.w}×${res.h}`, `kualitas ${Math.round(res.q * 100)}%`],
      `<span class="cmp ${pct <= 0 ? 'down' : 'up'}">${pct <= 0 ? '▼' : '▲'} ${Math.abs(pct)}% dari asli</span>`);
    const dl = $('#ph-download');
    dl.href = ph.outUrl;
    dl.download = name;
    dl.textContent = `Unduh ${name}`;
    showMsg('#ph-msg', `Berhasil: ${fmtSize(res.blob.size)}, di bawah batas ${fmtSize(target)}.`, 'ok');
  }

  window.PhotoTool = {
    open(f) {
      if (!ph.built) buildPhoto();
      if (f) setPhoto(f);
    },
  };

  // =====================================================================
  // Buat QR Code
  // =====================================================================
  const QR_LIB = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
  const KINDS = [['text', 'Teks / Link'], ['wa', 'WhatsApp'], ['wifi', 'WiFi']];
  const QUIET = 4;   // zona kosong standar di sekeliling QR
  const qr = { built: false, kind: 'text', n: 0, dark: null, text: '' };
  let qrTimer = 0;

  function buildQR() {
    const seg = $('#qr-kinds');
    for (const [k, label] of KINDS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.dataset.k = k;
      b.textContent = label;
      b.addEventListener('click', () => setKind(k));
      seg.appendChild(b);
    }
    for (const id of ['qr-text', 'qr-wa-num', 'qr-wa-msg', 'qr-ssid', 'qr-pass', 'qr-sec', 'qr-ecc', 'qr-fg', 'qr-bg']) {
      $('#' + id).addEventListener('input', scheduleQR);
      $('#' + id).addEventListener('change', scheduleQR);
    }
    $('#qr-png').addEventListener('click', downloadPNG);
    $('#qr-svg-dl').addEventListener('click', () => {
      if (!qr.dark) return;
      saveBlob(new Blob([svgMarkup()], { type: 'image/svg+xml' }), 'qr-code.svg');
    });
    qr.built = true;
  }

  function setKind(k) {
    qr.kind = k;
    for (const b of document.querySelectorAll('#qr-kinds button')) b.setAttribute('aria-selected', String(b.dataset.k === k));
    for (const f of document.querySelectorAll('.qr-form')) f.hidden = f.dataset.kind !== k;
    renderQR();
  }

  // 0812… -> 62812…
  function waNumber(raw) {
    let d = raw.replace(/\D/g, '');
    if (d.startsWith('0')) d = '62' + d.slice(1);
    else if (d.startsWith('8')) d = '62' + d;
    return d;
  }

  const wifiEsc = (s) => s.replace(/([\\;,:"])/g, '\\$1');

  function payload() {
    if (qr.kind === 'text') return $('#qr-text').value;
    if (qr.kind === 'wa') {
      const n = waNumber($('#qr-wa-num').value);
      if (!n) return '';
      const m = $('#qr-wa-msg').value.trim();
      return `https://wa.me/${n}` + (m ? `?text=${encodeURIComponent(m)}` : '');
    }
    const ssid = $('#qr-ssid').value;
    if (!ssid) return '';
    const sec = $('#qr-sec').value;
    return `WIFI:T:${sec};S:${wifiEsc(ssid)};` + (sec === 'nopass' ? '' : `P:${wifiEsc($('#qr-pass').value)};`) + ';';
  }

  function scheduleQR() {
    clearTimeout(qrTimer);
    qrTimer = setTimeout(renderQR, 120);
  }

  function luminance(hex) {
    const v = parseInt(hex.slice(1), 16);
    const ch = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => {
      x /= 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  async function renderQR() {
    const text = payload();
    qr.text = text;
    $('#qr-msg').hidden = true;
    if (!text.trim()) {
      qr.dark = null;
      $('#qr-out').hidden = true;
      $('#qr-empty').hidden = false;
      return;
    }
    try {
      await loadScript(QR_LIB);
    } catch {
      return showMsg('#qr-msg', 'Pustaka QR gagal dimuat. Perlu internet saat pertama kali dipakai.', 'error');
    }
    const lib = window.qrcode;
    if (lib.stringToBytesFuncs && lib.stringToBytesFuncs['UTF-8']) lib.stringToBytes = lib.stringToBytesFuncs['UTF-8'];
    let code;
    try {
      code = lib(0, $('#qr-ecc').value);
      code.addData(text, 'Byte');
      code.make();
    } catch {
      return showMsg('#qr-msg', 'Isinya terlalu panjang untuk satu QR. Persingkat teks atau turunkan "Ketahanan rusak".', 'error');
    }
    if (text !== qr.text) return;   // sudah ada ketikan yang lebih baru
    const n = code.getModuleCount();
    const dark = new Uint8Array(n * n);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) dark[r * n + c] = code.isDark(r, c) ? 1 : 0;
    qr.n = n;
    qr.dark = dark;

    $('#qr-svg').innerHTML = svgMarkup();
    $('#qr-payload').textContent = text;
    $('#qr-empty').hidden = true;
    $('#qr-out').hidden = false;

    const fg = $('#qr-fg').value, bg = $('#qr-bg').value;
    const lf = luminance(fg), lb = luminance(bg);
    if (lf >= lb) showMsg('#qr-msg', 'QR terang di atas latar gelap sering tidak terbaca oleh kamera. Sebaiknya pakai warna QR yang lebih gelap dari latarnya.', 'error');
    else if ((lb + 0.05) / (lf + 0.05) < 3) showMsg('#qr-msg', 'Kontras warnanya rendah. QR mungkin susah dipindai.', 'error');
  }

  function svgMarkup() {
    const { n, dark } = qr;
    const total = n + QUIET * 2;
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) if (dark[r * n + c]) d += `M${c + QUIET} ${r + QUIET}h1v1h-1z`;
    }
    const fg = $('#qr-fg').value, bg = $('#qr-bg').value;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
  }

  function downloadPNG() {
    if (!qr.dark) return;
    const size = Number($('#qr-size').value);
    const { n, dark } = qr;
    const total = n + QUIET * 2;
    const cell = Math.max(1, Math.floor(size / total));
    const off = Math.floor((size - cell * total) / 2) + QUIET * cell;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.fillStyle = $('#qr-bg').value;
    g.fillRect(0, 0, size, size);
    g.fillStyle = $('#qr-fg').value;
    for (let r = 0; r < n; r++) {
      for (let col = 0; col < n; col++) if (dark[r * n + col]) g.fillRect(off + col * cell, off + r * cell, cell, cell);
    }
    c.toBlob((b) => saveBlob(b, `qr-code-${size}px.png`), 'image/png');
  }

  window.QRTool = {
    open() {
      if (!qr.built) buildQR();
      setKind(qr.kind);
    },
  };
})();
