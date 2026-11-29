'use strict';

const $ = (sel) => document.querySelector(sel);
// ---------- Ikon garis (24×24, stroke currentColor) ----------
// Menggantikan emoji dari server.js; dipetakan per id tool, lalu per kategori.
const DOC = 'M6 3h9l4 4v14H6z M15 3v4h4';
const ICON_PATHS = {
  kalkulator: 'M5 3h14v18H5z M8 6h8v3H8z M8 14h3 M9.5 12.5v3 M13 14h3 M8.2 17.2l2.6 2.6 M10.8 17.2l-2.6 2.6 M13 17.6h3 M13 19.4h3',
  grafik: 'M4 3v17h17 M6 17c2.5-9 5-11 7.5-6s4.5 4 6.5-6 M13 20v-2 M4 9h2',
  'audio-convert': 'M4 10v4 M8 7v10 M12 4v16 M16 8v8 M20 10v4',
  'audio-reverse': 'M11 6l-7 6 7 6z M20 6l-7 6 7 6z',
  'audio-trim': 'M8.5 7a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0z M8.5 17a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0z M8 8.5L20 17 M8 15.5L20 7',
  'audio-speed': 'M4 17a8 8 0 1 1 16 0 M12 17l4-5.5 M4 17h2 M18 17h2 M12 9V7',
  'video-to-audio': 'M2.5 6h10v12h-10z M6.5 10l3 2-3 2z M15 12h2.5 M20 9v6 M22.5 10.5v3',
  'video-convert': 'M3 5h18v14H3z M10 9l5 3-5 3z',
  'video-trim': 'M3 5h18v14H3z M9 5v14 M15 5v14 M9 9h6 M9 15h6',
  'video-compress': 'M3 3l6 6 M9 4.5V9H4.5 M21 21l-6-6 M15 19.5V15h4.5 M14 3h7v7 M10 21H3v-7',
  'video-to-gif': 'M4.5 12a7.5 7.5 0 0 1 13.2-4.9 M19.5 12a7.5 7.5 0 0 1-13.2 4.9 M18 3v4.5h-4.5 M6 21v-4.5h4.5',
  'image-convert': 'M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 6 M17.5 9a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0z',
  'pdf-to-word': DOC + ' M9 12h7 M9 15h7 M9 18h4',
  'word-to-pdf': DOC + ' M9 11h7v7H9z',
  'pptx-to-pdf': DOC + ' M9.5 18v-3 M12.5 18v-6 M15.5 18v-4',
  'excel-to-pdf': DOC + ' M9 11h7v7H9z M9 14.5h7 M12.5 11v7',
  'audio-normalize': 'M3 4h18 M3 20h18 M5 10v4 M9 8v8 M13 8v8 M17 8v8 M21 10v4',
  'audio-denoise': 'M3 12c1.5-4 3-4 4.5 0s3 4 4.5 0 3-4 4.5 0 3 4 4.5 0 M4 20L20 4',
  'audio-pitch': 'M9 17V5l10-2v12 M9 17a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0z M19 15a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0z',
  'video-vertical': 'M8 2h8v20H8z M11 19h2 M3 8v8 M21 8v8',
  'video-rotate': 'M4 12a8 8 0 0 1 14-5.3 M18.5 2.5v4.5H14 M8 10h8v9H8z',
  'video-speed': 'M3 5h18v14H3z M7 9l4 3-4 3z M12 9l4 3-4 3z',
  'video-mute': 'M3 6h11v12H3z M14 10.5l6-3.5v10l-6-3.5 M2 3l20 18',
  'video-frame': 'M3 7h4l2-3h6l2 3h4v13H3z M15.5 13.5a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0z',
  'pdf-compress': DOC + ' M9 10l3 3 3-3 M9 19l3-3 3 3',
  'image-to-pdf': DOC + ' M9 11h7v7H9z M9 16.5l2.5-2.5 2 2 1-1 1.5 1.5',
  'kompres-foto': 'M3 6h12v12H3z M3 15l4-4 3 3 2-2 3 3 M18 3v18 M15.5 7.5L18 10l2.5-2.5 M15.5 16.5L18 14l2.5 2.5',
  qr: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M6 6h1v1H6z M17 6h1v1h-1z M6 17h1v1H6z M14 14h3v3h-3z M18 18h3v3h-3z M14 20h1 M20 14v1',
};
const CAT_ICON = {
  Semua: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
  Alat: ICON_PATHS.kalkulator,
  Audio: ICON_PATHS['audio-convert'],
  Video: ICON_PATHS['video-convert'],
  Gambar: ICON_PATHS['image-convert'],
  Dokumen: DOC + ' M9 12h7 M9 15h7 M9 18h4',
};
const svgIcon = (d) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
const iconFor = (t) => svgIcon(ICON_PATHS[t.id] || CAT_ICON[t.category] || CAT_ICON.Semua);

const CATS = [
  { id: 'Semua' },
  { id: 'Alat' },
  { id: 'Audio' },
  { id: 'Video' },
  { id: 'Gambar' },
  { id: 'Dokumen' },
];
// Tool yang berjalan sepenuhnya di browser (tanpa server)
const CLIENT_TOOLS = [
  {
    id: 'kalkulator', name: 'Kalkulator Pintar', category: 'Alat', icon: '🧮', route: '#/kalkulator', view: 'calc',
    desc: 'Selesaikan soal matematika lengkap dengan langkah dan grafik, seperti Photomath',
    accept: [], formats: [], params: [], available: true, features: ['Langkah', 'Grafik', 'Persamaan', 'Pecahan'],
    open: () => window.Calc?.open(),
  },
  {
    id: 'grafik', name: 'Kalkulator Grafik', category: 'Alat', icon: '📈', route: '#/grafik', view: 'graph',
    desc: 'Gambar grafik fungsi, lingkaran, pertidaksamaan, dan kurva kutub. Pakai slider untuk melihat perubahannya',
    accept: [], formats: [], params: [], available: true, features: ['Slider', 'Titik potong', 'Pertidaksamaan', 'PNG'],
    open: () => window.GraphTool?.open(),
  },
  {
    id: 'kompres-foto', name: 'Kompres Foto ke Ukuran', category: 'Alat', icon: '🗜️', route: '#/kompres-foto', view: 'photo',
    desc: 'Kecilkan foto sampai di bawah batas upload formulir (100 KB, 200 KB, 1 MB…) langsung di browser',
    accept: ['.jpg', '.jpeg', '.png', '.webp', '.bmp'], formats: [], params: [], available: true,
    features: ['≤100 KB', '≤200 KB', '≤1 MB', 'Tanpa upload'],
    open: (f) => window.PhotoTool?.open(f),
  },
  {
    id: 'qr', name: 'Buat QR Code', category: 'Alat', icon: '🔳', route: '#/qr', view: 'qr',
    desc: 'QR untuk link, teks, nomor WhatsApp, atau WiFi. Unduh PNG atau SVG',
    accept: [], formats: [], params: [], available: true, features: ['Link', 'WhatsApp', 'WiFi', 'PNG/SVG'],
    open: () => window.QRTool?.open(),
  },
];
const FEATURED = new Set(['kalkulator', 'grafik', 'kompres-foto', 'video-vertical']);
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BASE_TITLE = 'Toolsberguna';
// Teks tombol proses sesuai pekerjaannya, bukan selalu "Konversi"
const ACTION_LABELS = {
  'audio-reverse': 'Balik audio', 'audio-trim': 'Potong audio', 'audio-speed': 'Ubah kecepatan',
  'audio-normalize': 'Ratakan volume', 'audio-denoise': 'Bersihkan noise', 'audio-pitch': 'Ubah nada',
  'video-to-audio': 'Ambil audionya', 'video-trim': 'Potong video', 'video-compress': 'Kompres video',
  'video-to-gif': 'Buat GIF', 'video-vertical': 'Jadikan vertikal', 'video-rotate': 'Putar video',
  'video-speed': 'Ubah kecepatan', 'video-mute': 'Hapus suaranya', 'video-frame': 'Ambil fotonya',
  'pdf-compress': 'Kompres PDF', 'image-to-pdf': 'Jadikan PDF', 'pdf-to-word': 'Jadikan Word',
  'word-to-pdf': 'Jadikan PDF', 'pptx-to-pdf': 'Jadikan PDF', 'excel-to-pdf': 'Jadikan PDF',
};
const SEARCH_SUGGEST = ['mp3', 'mp4', 'pdf', 'potong', 'kompres', 'foto'];
const RECENT_KEY = 'toolsberguna-recent';
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const MOD_KEY = isMac ? '⌘' : 'Ctrl';
const finePointer = matchMedia('(pointer: fine)').matches;
const narrow = () => matchMedia('(max-width: 900px)').matches;

let tools = [];
let titleBase = BASE_TITLE; // judul tab tanpa progres
let current = null;        // tool yang sedang dibuka di halaman tool
let file = null;           // file asli yang dipilih
let inUrl = null;          // blob URL file asli
let inHandle = null;       // pratinjau file asli
let outHandle = null;      // pratinjau hasil
let events = null;         // EventSource aktif
let startedAt = 0;
let running = false;
let activeCat = 'Semua';
let pendingFile = null;    // file yang dibawa saat pindah ke halaman tool
let homeScroll = 0;
let pendingScrollTools = false;

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

// ---------- Util ----------
const extOf = (name) => '.' + name.split('.').pop().toLowerCase();
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function fmtSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1073741824) return (bytes / 1048576).toFixed(1) + ' MB';
  return (bytes / 1073741824).toFixed(2) + ' GB';
}

// 83.5 -> "1:23.5"
function fmtClock(s) {
  s = Math.max(0, Math.round(s * 10) / 10);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s - h * 3600 - m * 60;
  const secStr = (sec < 10 ? '0' : '') + (Number.isInteger(sec) ? String(sec) : sec.toFixed(1));
  return h ? `${h}:${String(m).padStart(2, '0')}:${secStr}` : `${m}:${secStr}`;
}

// "1:23.5" atau "83.5" -> 83.5 ; kosong -> null ; salah -> NaN
function parseClock(str) {
  const t = String(str).trim().replace(',', '.');
  if (!t) return null;
  const parts = t.split(':');
  if (parts.length > 3 || parts.some((p) => p === '' || isNaN(Number(p)))) return NaN;
  return parts.reduce((acc, p) => acc * 60 + Number(p), 0);
}

function tickClock() {
  $('#clock').textContent = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

let toastTimer = 0;
function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 3400);
}

// ---------- Router ----------
function parseRoute() {
  const h = location.hash;
  const m = /^#\/tool\/([\w-]+)$/.exec(h);
  if (m) return { view: 'tool', id: m[1] };
  const ct = CLIENT_TOOLS.find((t) => t.route === h);
  if (ct) return { view: ct.view, client: ct };
  return { view: 'home' };
}

function route() {
  if (!tools.length) return;
  const r = parseRoute();
  if (r.view === 'tool') {
    const t = tools.find((x) => x.id === r.id);
    if (!t || t.route) { location.replace(t?.route || '#/'); return; }
    return showTool(t);
  }
  if (r.client) return showClient(r.client);
  showHome();
}

const VIEWS = ['home', 'tool', ...new Set(CLIENT_TOOLS.map((t) => t.view))];

function setView(name) {
  const prev = document.body.dataset.view;
  if (prev === 'home' && name !== 'home') homeScroll = window.scrollY;
  document.body.dataset.view = name;
  for (const v of VIEWS) $('#view-' + v).hidden = v !== name;
  window.__bgDim = name === 'home' ? 0 : 1; // dibaca bg.js bila modulnya baru selesai dimuat
  window.BG?.setDim(window.__bgDim);
  if (prev === name) return;
  if (name === 'home') {
    requestAnimationFrame(() => {
      if (pendingScrollTools) { pendingScrollTools = false; scrollToTools(); }
      else window.scrollTo(0, homeScroll);
    });
  } else {
    window.scrollTo(0, 0);
  }
}

function setTitle(t) { titleBase = t; document.title = t; }

function showHome() {
  leaveTool();
  setView('home');
  setTitle(BASE_TITLE);
  renderRecent();
  window.BG?.hover(null);
  if (pendingScrollTools) { pendingScrollTools = false; scrollToTools(); }
}

// Tool yang berjalan di browser: halaman sendiri, file (jika ada) diteruskan ke modulnya
function showClient(t) {
  leaveTool();
  setView(t.view);
  setTitle(`${t.name} · ${BASE_TITLE}`);
  remember(t.id);
  window.BG?.hover(t.category);
  const f = pendingFile;
  pendingFile = null;
  t.open(f);
}

function showTool(t) {
  if (document.body.dataset.view === 'tool' && current?.id === t.id) {
    if (pendingFile) { setFile(pendingFile); pendingFile = null; }
    return;
  }
  leaveTool();
  setView('tool');
  openTool(t);
}

function goTool(t, f) {
  pendingFile = f || null;
  const target = t.route || `#/tool/${t.id}`;
  if (location.hash === target) route();
  else location.hash = target;
}

function goHomeTools() {
  if (document.body.dataset.view === 'home') { scrollToTools(); return; }
  pendingScrollTools = true;
  location.hash = '#/';
}

// ---------- Beranda: kartu tool ----------
const extLabel = (e) => e.replace(/^\./, '').toUpperCase();
const reEsc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Sorot semua kata pencarian di dalam teks (aman dari HTML)
function markAll(text, words) {
  const str = String(text);
  if (!words.length) return esc(str);
  const re = new RegExp(`(${words.map(reEsc).join('|')})`, 'gi');
  return str.split(re).map((part, i) => (i % 2 ? `<mark>${esc(part)}</mark>` : esc(part))).join('');
}

// Baris format masuk → hasil; format yang dicari selalu ditampilkan lebih dulu
function fmtList(list, words, max = 3) {
  const hit = (f) => words.some((w) => f.toLowerCase() === w);
  const sorted = [...list].sort((a, b) => hit(b) - hit(a));
  const shown = sorted.slice(0, max).map((f) => (hit(f) ? `<mark>${esc(f)}</mark>` : esc(f)));
  return shown.join(', ') + (list.length > max ? ` <span class="io-more">+${list.length - max}</span>` : '');
}
function chipsHTML(t, words) {
  if (t.features) {
    return `<span class="chips-label">Fitur</span>${t.features.map((f) => `<i>${markAll(f, words)}</i>`).join('')}`;
  }
  const ins = [...new Set(t.accept.map(extLabel))].filter((e) => !(e === 'JPEG' && t.accept.includes('.jpg')) && e !== 'TIFF' && e !== 'HEIF');
  const outs = t.formats.map((f) => f.toUpperCase());
  return `<span class="chips-label">Format</span><span class="io">${fmtList(ins, words)} <b aria-label="menjadi">→</b> ${fmtList(outs, words)}</span>`;
}

function searchWords() {
  return $('#search').value.trim().toLowerCase().split(/\s+/).filter(Boolean).map((w) => w.replace(/^\./, '')).filter(Boolean);
}
function haystack(t) {
  return [t.name, t.desc, t.category, ACTION_LABELS[t.id] || '', ...(t.features || []),
    ...t.accept, ...t.accept.map(extLabel), ...t.formats].join(' ').toLowerCase();
}
// Skor sederhana: cocok di nama > cocok format persis > cocok di deskripsi
function scoreTool(t, words) {
  const name = t.name.toLowerCase();
  const fmts = [...t.accept.map(extLabel), ...t.formats].map((f) => f.toLowerCase());
  let sc = 0;
  for (const w of words) {
    if (name.startsWith(w) || name.includes(' ' + w)) sc += 4;
    else if (name.includes(w)) sc += 3;
    if (fmts.includes(w)) sc += 2;
  }
  return sc + (t.available ? 1 : 0);
}

const cardTool = new Map(); // elemen kartu -> data tool
let topResult = null;

function renderGrid() {
  const grid = $('#grid');
  grid.innerHTML = '';
  cardTool.clear();
  tools.forEach((t, i) => {
    const featured = FEATURED.has(t.id);
    const card = document.createElement('button');
    card.className = 'card' + (featured ? ' feature' : '');
    card.dataset.cat = t.category;
    card.dataset.search = haystack(t);
    card.style.setProperty('--i', i);
    card.disabled = !t.available;
    card.innerHTML = `
      <span class="spot"></span>
      <span class="card-top">
        <span class="idx">${String(i + 1).padStart(2, '0')}</span>
        <span class="card-cat">${t.category}</span>
        ${featured ? `<span class="badge">${t.route ? 'Baru' : 'Populer'}</span>` : ''}
        <span class="glyph" aria-hidden="true">${iconFor(t)}</span>
      </span>
      ${featured ? `<span class="ghost-glyph" aria-hidden="true">${iconFor(t)}</span>` : ''}
      <span class="card-body">
        <span class="card-title">${esc(t.name)}</span>
        <span class="card-desc">${t.available ? esc(t.desc) : 'Perlu ' + esc(t.missing) + ' terpasang'}</span>
      </span>
      <span class="chips">${chipsHTML(t, [])}</span>
      <span class="go">Buka <b aria-hidden="true">→</b></span>`;
    card.addEventListener('click', () => goTool(t));
    card.addEventListener('focus', () => window.BG?.hover(t.category));
    card.addEventListener('blur', () => window.BG?.hover(null));
    if (canHover) bindTilt(card);
    cardTool.set(card, t);
    grid.appendChild(card);
  });
  observeReveal();
  applyFilter();
}

function bindTilt(el) {
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', `${x * 100}%`);
    el.style.setProperty('--my', `${y * 100}%`);
    if (!reduceMotion && !el.disabled) {
      el.style.setProperty('--rx', `${(0.5 - y) * 8}deg`);
      el.style.setProperty('--ry', `${(x - 0.5) * 10}deg`);
    }
  });
  el.addEventListener('pointerenter', () => { if (!el.disabled) window.BG?.hover(el.dataset.cat); });
  el.addEventListener('pointerleave', () => {
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    window.BG?.hover(null);
  });
}

function observeReveal() {
  const cards = document.querySelectorAll('.card');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    cards.forEach((c) => c.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }
  }, { threshold: 0.12 });
  cards.forEach((c) => io.observe(c));
}

function applyFilter() {
  const words = searchWords();
  const ranked = [];
  for (const [c, t] of cardTool) {
    const ok = (activeCat === 'Semua' || t.category === activeCat) && words.every((w) => c.dataset.search.includes(w));
    c.classList.toggle('hide', !ok);
    // Isi teks ulang dengan sorotan kata yang dicari
    c.querySelector('.card-title').innerHTML = markAll(t.name, words);
    if (t.available) c.querySelector('.card-desc').innerHTML = markAll(t.desc, words);
    c.querySelector('.chips').innerHTML = chipsHTML(t, words);
    if (ok) ranked.push({ c, t, sc: words.length ? scoreTool(t, words) : 0 });
  }
  // Saat mencari, hasil paling cocok naik ke atas (tanpa membangun ulang kartu)
  ranked.sort((a, b) => b.sc - a.sc);
  for (const [c] of cardTool) c.style.order = '';
  if (words.length) ranked.forEach((r, i) => { r.c.style.order = i; });
  // Jeda animasi muncul dihitung dari urutan yang terlihat, supaya hasil saring tidak menunggu lama
  ranked.forEach((r, i) => r.c.style.setProperty('--i', Math.min(i, 12)));
  topResult = ranked.find((r) => r.t.available)?.t || null;

  const n = ranked.length;
  const q = $('#search').value.trim();
  $('#tools-count').textContent = `${n} dari ${tools.length} alat${activeCat !== 'Semua' ? ' · ' + activeCat : ''}${q ? ` · cocok dengan “${q}”` : ''}${q && topResult ? ' · Enter membuka yang teratas' : ''}`;
  renderEmpty(n, q);
  renderRecent();
  document.querySelectorAll('.dock-item').forEach((d) => d.classList.toggle('active', d.dataset.cat === activeCat));
}

function renderEmpty(n, q) {
  const empty = $('#empty');
  empty.hidden = n > 0;
  if (n) { empty.innerHTML = ''; return; }
  const words = searchWords();
  const elsewhere = activeCat !== 'Semua' && tools.some((t) => words.every((w) => haystack(t).includes(w)));
  empty.innerHTML = `<b>Tidak ada alat ${activeCat !== 'Semua' ? `${esc(activeCat)} ` : ''}untuk “${esc(q)}”.</b>
    <span>${elsewhere ? 'Ada yang cocok di kategori lain.' : 'Coba nama format file atau kata kerja, misalnya:'}</span>
    <div class="chip-row"></div>`;
  const row = empty.querySelector('.chip-row');
  const add = (label, fn, cls = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + cls;
    b.textContent = label;
    b.addEventListener('click', fn);
    row.appendChild(b);
  };
  if (elsewhere) add('Cari di semua kategori', () => { activeCat = 'Semua'; applyFilter(); }, ' chip-strong');
  for (const w of SEARCH_SUGGEST) add(w, () => { $('#search').value = w; activeCat = 'Semua'; applyFilter(); $('#search').focus(); });
  add('Kosongkan pencarian', () => { $('#search').value = ''; applyFilter(); $('#search').focus(); }, ' chip-quiet');
}

// ---------- Terakhir dipakai ----------
function readRecent() {
  try {
    const ids = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(ids) ? ids.filter((id) => tools.some((t) => t.id === id)) : [];
  } catch { return []; }
}
function remember(id) {
  const list = [id, ...readRecent().filter((x) => x !== id)].slice(0, 6);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch { /* abaikan */ }
}
function renderRecent() {
  const list = readRecent().map((id) => tools.find((t) => t.id === id)).filter((t) => t?.available);
  $('#recent').hidden = !list.length || !!$('#search').value.trim();
  $('#hero-recent').hidden = !list.length;
  fillRecent($('#recent-list'), list);
  fillRecent($('#hero-recent-list'), list.slice(0, 3)); // di hero cukup 3, biar tetap ringkas
}
function fillRecent(row, list) {
  row.innerHTML = '';
  for (const t of list) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip recent-chip';
    b.dataset.cat = t.category;
    b.innerHTML = `<span class="glyph" aria-hidden="true">${iconFor(t)}</span>${esc(t.name)}`;
    b.addEventListener('click', () => goTool(t));
    row.appendChild(b);
  }
}

function scrollToTools() {
  $('#tools').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
}

// ---------- Dock ----------
function renderDock() {
  const dock = $('#dock');
  dock.innerHTML = '';
  for (const c of CATS) {
    const count = c.id === 'Semua' ? tools.length : tools.filter((t) => t.category === c.id).length;
    if (!count) continue;
    const b = document.createElement('button');
    b.className = 'dock-item';
    b.dataset.cat = c.id;
    b.setAttribute('aria-label', `${c.id} (${count} tool)`);
    b.innerHTML = `<span class="dock-ico" aria-hidden="true">${svgIcon(CAT_ICON[c.id])}</span><span class="dock-label">${c.id} <small>${count}</small></span>`;
    b.addEventListener('click', () => { activeCat = c.id; applyFilter(); goHomeTools(); });
    dock.appendChild(b);
  }
  if (canHover && !reduceMotion && window.innerWidth > 560) {
    dock.addEventListener('pointermove', (e) => {
      dock.querySelectorAll('.dock-item').forEach((it) => {
        const r = it.getBoundingClientRect();
        const d = Math.abs(e.clientX - (r.left + r.width / 2));
        it.style.setProperty('--s', (1 + 0.55 * Math.max(0, 1 - d / 140)).toFixed(3));
      });
    });
    dock.addEventListener('pointerleave', () => {
      dock.querySelectorAll('.dock-item').forEach((it) => it.style.setProperty('--s', '1'));
    });
  }
}

// ---------- Seret file ke mana saja ----------
let dragDepth = 0;
const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');

function bindGlobalDrop() {
  window.addEventListener('dragenter', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    if (!$('#picker').hidden || running) return;
    dragDepth++;
    $('#dz-sub').textContent = document.body.dataset.view === 'tool' && current
      ? `Untuk ${current.name}, atau kami carikan tool lain yang cocok`
      : 'Kami pilihkan tool yang cocok';
    $('#dropzone').hidden = false;
  });
  window.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
  window.addEventListener('dragleave', (e) => {
    if (!hasFiles(e)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) $('#dropzone').hidden = true;
  });
  window.addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth = 0;
    $('#dropzone').hidden = true;
    if (!$('#picker').hidden || running) return;
    const f = e.dataTransfer.files[0];
    if (f) routeIncoming(f);
  });
}

// File yang masuk lewat seret atau tempel: pakai alat yang sedang dibuka bila cocok, kalau tidak carikan
function routeIncoming(f) {
  const view = document.body.dataset.view;
  const here = CLIENT_TOOLS.find((t) => t.view === view);
  if (view === 'tool' && current?.accept.includes(extOf(f.name))) setFile(f);
  else if (here?.accept.includes(extOf(f.name))) here.open(f);
  else routeFile(f);
}

function routeFile(f) {
  const ext = extOf(f.name);
  const matches = tools.filter((t) => t.available && t.accept.includes(ext));
  if (!matches.length) return toast(`Belum ada tool untuk file ${ext}.`);
  if (matches.length === 1) return goTool(matches[0], f);
  showPicker(f, matches);
}

function showPicker(f, matches) {
  $('#picker-desc').textContent = `${f.name} (${fmtSize(f.size)}) bisa diproses dengan:`;
  const list = $('#picker-list');
  list.innerHTML = '';
  for (const t of matches) {
    const b = document.createElement('button');
    b.className = 'pick-item';
    b.dataset.cat = t.category;
    b.innerHTML = `<span class="glyph" aria-hidden="true">${iconFor(t)}</span><span><b>${t.name}</b><small>${t.desc}</small></span><span class="arrow" aria-hidden="true">→</span>`;
    b.addEventListener('click', () => { closePicker(); goTool(t, f); });
    list.appendChild(b);
  }
  $('#picker').hidden = false;
  list.querySelector('button')?.focus();
}

function closePicker() { $('#picker').hidden = true; }

// ---------- Halaman tool ----------
function openTool(t) {
  current = t;
  $('#view-tool').dataset.cat = t.category;
  $('#tp-icon').innerHTML = iconFor(t);
  $('#tp-cat').textContent = t.category;
  $('#tp-name').textContent = t.name;
  $('#tp-desc').textContent = t.desc;
  setTitle(`${t.name} · ${BASE_TITLE}`);
  $('#go-label').textContent = ACTION_LABELS[t.id] || 'Konversi';
  remember(t.id);
  $('#drop-accept').textContent = 'Diterima: ' + t.accept.join(', ');
  $('#file').accept = t.accept.join(',');

  const fmt = $('#fmt');
  fmt.innerHTML = '';
  for (const f of t.formats) fmt.add(new Option(f.toUpperCase(), f, false, f === t.defaultFormat));
  $('#fmt-wrap').hidden = t.formats.length < 2;
  renderParams(t);

  resetIn();
  resetOut();
  window.BG?.hover(t.category);
  if (pendingFile) { setFile(pendingFile); pendingFile = null; }
}

function leaveTool() {
  if (!current) return;
  closeEvents();
  resetOut();
  resetIn();
  running = false;
  current = null;
  window.BG?.setEnergy(0);
}

function renderParams(t) {
  const box = $('#params');
  box.innerHTML = '';
  for (const p of t.params || []) {
    const wrap = document.createElement('label');
    wrap.className = 'field' + (p.type === 'time' ? ' field-time' : '');
    const span = document.createElement('span');
    span.textContent = p.label + (p.type === 'time' ? ' (menit:detik)' : '');
    wrap.appendChild(span);
    if (p.type === 'select') {
      const s = document.createElement('select');
      s.dataset.param = p.id;
      for (const o of p.options) s.add(new Option(o.label, o.value, false, o.value === p.default));
      wrap.appendChild(s);
    } else {
      const row = document.createElement('div');
      row.className = 'time-row';
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.inputMode = 'decimal';
      inp.dataset.param = p.id;
      inp.dataset.type = 'time';
      inp.dataset.label = p.label;
      inp.placeholder = p.optional ? 'sampai akhir' : '0:00';
      inp.value = p.optional ? '' : fmtClock(p.default || 0);
      inp.addEventListener('input', syncRegion);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mini';
      b.textContent = 'Dari pemutar';
      b.title = 'Isi dengan posisi pemutar saat ini';
      b.addEventListener('click', (e) => {
        e.preventDefault();
        const pl = inHandle?.player;
        if (!pl) return toast('Pilih file dulu, putar sampai posisi yang diinginkan, lalu tekan tombol ini.');
        inp.value = fmtClock(pl.media.currentTime);
        syncRegion();
      });
      row.append(inp, b);
      wrap.appendChild(row);
    }
    box.appendChild(wrap);
  }
  const none = t.formats.length < 2 && !(t.params || []).length;
  box.classList.toggle('empty-note', none);
  if (none) box.innerHTML = '<p class="muted">Tidak ada pengaturan tambahan. Pilih file, lalu tekan tombol di bawah.</p>';
}

function collectParams() {
  const q = {};
  for (const el of document.querySelectorAll('#params [data-param]')) {
    if (el.dataset.type === 'time') {
      const v = parseClock(el.value);
      if (Number.isNaN(v)) throw new Error(`Format waktu "${el.dataset.label}" tidak valid. Contoh: 1:30 atau 90.`);
      q[el.dataset.param] = v == null ? '' : String(v);
    } else {
      q[el.dataset.param] = el.value;
    }
  }
  if (q.start !== undefined && q.end) {
    if (Number(q.end) <= Number(q.start || 0)) throw new Error('Waktu selesai harus lebih besar dari waktu mulai.');
    const d = inHandle?.player?.media.duration;
    if (Number.isFinite(d) && Number(q.start) >= d) throw new Error('Waktu mulai melewati durasi file.');
  }
  return q;
}

function syncRegion() {
  const pl = inHandle?.player;
  if (!pl || !current?.params?.some((p) => p.id === 'start')) return;
  const s = parseClock($('#params [data-param="start"]')?.value ?? '');
  const e = parseClock($('#params [data-param="end"]')?.value ?? '');
  if (Number.isNaN(s) || Number.isNaN(e)) return;
  pl.setRegion(s || 0, e);
}

// Baris info file: nama, ukuran, durasi, resolusi, perbandingan ukuran
const metaStore = {};
function updateMeta(sel, name, size, extra) {
  const prev = metaStore[sel]?.name === name ? metaStore[sel] : {};
  const m = (metaStore[sel] = { ...prev, name, size, ...(extra || {}) });
  const parts = [`<span class="meta-name" title="${esc(name)}">${esc(name)}</span>`, `<span>${fmtSize(size)}</span>`];
  if (m.duration && Number.isFinite(m.duration)) parts.push(`<span>${window.Preview.fmtTime(m.duration)}</span>`);
  if (m.width && m.height) parts.push(`<span>${m.width}×${m.height}</span>`);
  if (m.compare) parts.push(m.compare);
  const el = $(sel);
  el.innerHTML = parts.join('');
  el.hidden = false;
}

function resetIn() {
  inHandle?.destroy();
  inHandle = null;
  if (inUrl) { URL.revokeObjectURL(inUrl); inUrl = null; }
  file = null;
  $('#file').value = '';
  $('#drop').hidden = false;
  $('#in-preview').hidden = true;
  $('#in-preview').innerHTML = '';
  $('#in-meta').hidden = true;
  $('#change-file').hidden = true;
  $('#go').disabled = true;
  $('#go-hint').textContent = 'Pilih file dulu untuk mulai';
  $('#msg').hidden = true;
}

function resetOut() {
  closeEvents();
  outHandle?.destroy();
  outHandle = null;
  startedAt = 0;
  $('#out-empty').hidden = false;
  $('#progress').hidden = true;
  $('#out-preview').hidden = true;
  $('#out-preview').innerHTML = '';
  $('#out-meta').hidden = true;
  $('#out-actions').hidden = true;
  $('#download').hidden = false;
  $('#next-steps').hidden = true;
  $('#next-steps').innerHTML = '';
  if (current) document.title = titleBase;
  window.Stage?.show(false);
}

function setFile(f) {
  if (!f || !current || running) return;
  const ext = extOf(f.name);
  if (!current.accept.includes(ext)) {
    showMsg(`File ${ext} tidak didukung untuk ${current.name}. Yang diterima: ${current.accept.join(', ')}`, 'error');
    return;
  }
  resetIn();
  resetOut();
  file = f;
  inUrl = URL.createObjectURL(f);
  $('#drop').hidden = true;
  $('#change-file').hidden = false;
  const pv = $('#in-preview');
  pv.hidden = false;
  inHandle = window.Preview.render(pv, {
    name: f.name, size: f.size, src: inUrl, file: f,
    onMeta: (m) => { updateMeta('#in-meta', f.name, f.size, m); syncRegion(); },
  });
  updateMeta('#in-meta', f.name, f.size);
  $('#go').disabled = false;
  $('#go-hint').innerHTML = finePointer ? `atau tekan <kbd>${MOD_KEY}</kbd> + <kbd>Enter</kbd>` : 'Siap diproses';
  syncRegion();
}

function showMsg(text, kind = '') {
  const m = $('#msg');
  m.textContent = text;
  m.className = 'msg ' + kind;
  m.hidden = false;
}

// ---------- Angka persentase yang meluncur halus ----------
const pctEl = () => $('#pct');
let shownPct = 0, targetPct = 0, pctRaf = 0;

function setPctTarget(v) {
  targetPct = v;
  if (!pctRaf) pctRaf = requestAnimationFrame(tweenPct);
}

function tweenPct() {
  const diff = targetPct - shownPct;
  shownPct += diff * 0.12;
  if (Math.abs(diff) < 0.05) shownPct = targetPct;
  pctEl().firstChild.nodeValue = shownPct.toFixed(1);
  pctRaf = shownPct !== targetPct ? requestAnimationFrame(tweenPct) : 0;
}

function glitchPct() {
  const el = pctEl();
  el.classList.remove('glitch');
  void el.offsetWidth;
  el.classList.add('glitch');
}

function resetPct() {
  shownPct = targetPct = 0;
  pctEl().firstChild.nodeValue = '0.0';
}

// ---------- Tampilan tahap ----------
const LABELS = {
  upload: 'Menyedot file ke mesin',
  process: [
    [25, 'Membaca struktur data'],
    [55, 'Mengubah bentuk data'],
    [85, 'Menyusun ulang'],
    [101, 'Menulis hasil akhir'],
  ],
  done: 'Hasil sudah jadi',
  error: 'Ada yang gagal',
};

// Label tahap per tool, mengikuti apa yang sebenarnya dikerjakan (batas 25 / 55 / 85 / 100 %)
const AUDIO_OUT_LABEL = 'Menulis file audio';
const STEP_LABELS = {
  'audio-convert': ['Membaca gelombang suara', 'Mengurai sampel audio', 'Mengemas ke format baru', AUDIO_OUT_LABEL],
  'audio-reverse': ['Membaca gelombang suara', 'Membalik urutan sampel', 'Menyusun dari belakang', AUDIO_OUT_LABEL],
  'audio-trim': ['Mencari titik potong', 'Memotong bagian luar', 'Merapikan ujung potongan', 'Menulis potongan audio'],
  'audio-speed': ['Membaca tempo', 'Mengubah kecepatan', 'Menjaga nada tetap sama', AUDIO_OUT_LABEL],
  'audio-normalize': ['Mengukur kekerasan suara', 'Menghitung penguatan', 'Meratakan volume', AUDIO_OUT_LABEL],
  'audio-denoise': ['Mendengarkan noise latar', 'Memisahkan suara dari desis', 'Membersihkan rekaman', AUDIO_OUT_LABEL],
  'audio-pitch': ['Membaca nada', 'Menggeser frekuensi', 'Menjaga tempo tetap sama', AUDIO_OUT_LABEL],
  'video-to-audio': ['Membuka video', 'Memisahkan trek suara', 'Mengemas audio', AUDIO_OUT_LABEL],
  'video-convert': ['Membuka video', 'Mengode ulang frame', 'Menyatukan gambar & suara', 'Menulis file video'],
  'video-trim': ['Mencari titik potong', 'Memotong klip', 'Merapikan ujung klip', 'Menulis potongan video'],
  'video-compress': ['Menganalisis frame', 'Memadatkan gambar', 'Menekan ukuran file', 'Menulis video kecil'],
  'video-to-gif': ['Mengambil frame', 'Menyusun palet warna', 'Merangkai animasi', 'Menulis GIF'],
  'video-vertical': ['Membuka video', 'Mengatur bingkai tegak', 'Mengisi latar', 'Menulis video vertikal'],
  'video-rotate': ['Membuka video', 'Memutar setiap frame', 'Merapikan orientasi', 'Menulis video'],
  'video-speed': ['Membaca tempo', 'Mengubah kecepatan frame', 'Menyesuaikan suara', 'Menulis file video'],
  'video-mute': ['Membuka video', 'Membuang trek suara', 'Menyalin gambar apa adanya', 'Menulis video senyap'],
  'video-frame': ['Membuka video', 'Mencari adegan', 'Membekukan frame', 'Menyimpan foto'],
  'image-convert': ['Membaca piksel', 'Menyusun ulang piksel', 'Mengatur ukuran', 'Menulis gambar'],
  'pdf-to-word': ['Membaca halaman PDF', 'Mengambil teks & tata letak', 'Menyusun paragraf Word', 'Menulis .docx'],
  'word-to-pdf': ['Membuka dokumen', 'Menata halaman', 'Mencetak ke PDF', 'Menulis PDF'],
  'pptx-to-pdf': ['Membuka presentasi', 'Menata tiap slide', 'Mencetak ke PDF', 'Menulis PDF'],
  'excel-to-pdf': ['Membuka lembar kerja', 'Mengatur kolom & halaman', 'Mencetak ke PDF', 'Menulis PDF'],
  'pdf-compress': ['Membaca halaman PDF', 'Mengecilkan resolusi gambar', 'Memadatkan isi', 'Menulis PDF kecil'],
  'image-to-pdf': ['Membaca gambar', 'Menempatkan di halaman', 'Mencetak ke PDF', 'Menulis PDF'],
};

let lastStage = '';
let stageTool = '';

function setStage(stage, pct, real) {
  const tag = $('#stage-tag');
  let text;
  if (stage === 'upload') text = LABELS.upload;
  else if (stage === 'process') {
    const steps = STEP_LABELS[stageTool];
    const k = LABELS.process.findIndex(([lim]) => pct < lim);
    text = steps ? steps[k] : LABELS.process[k][1];
  }
  else if (stage === 'done') text = LABELS.done;
  else text = LABELS.error;
  $('#stage-label').textContent = text;
  // Progres juga tampil di judul tab, berguna saat file besar diproses sambil membuka tab lain
  if (current) {
    if (stage === 'upload') document.title = `↑ ${Math.floor(pct)}% · ${current.name}`;
    else if (stage === 'process') document.title = `${Math.floor(pct)}% · ${current.name}`;
    else if (stage === 'done') document.title = `✓ Selesai · ${current.name}`;
    else document.title = `✕ Gagal · ${current.name}`;
  }

  if (stage === 'upload') { tag.textContent = 'unggah'; tag.className = 'tag real'; }
  else if (stage === 'process') {
    tag.textContent = real ? 'progres asli' : 'estimasi';
    tag.className = 'tag ' + (real ? 'real' : 'est');
  } else { tag.textContent = ''; tag.className = 'tag'; }

  if (stage !== lastStage) glitchPct();
  lastStage = stage;
  window.Stage?.set(stage, pct);
}

setInterval(() => {
  if (!startedAt) return;
  $('#elapsed').textContent = `${((Date.now() - startedAt) / 1000).toFixed(1)} dtk`;
}, 100);

// ---------- Alur konversi ----------
function uploadFile(tool, query) {
  return new Promise((resolve, reject) => {
    const qs = new URLSearchParams({ tool: tool.id, ...query });
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/jobs?${qs}`);
    xhr.setRequestHeader('X-Filename', encodeURIComponent(file.name));
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable) return;
      const p = (e.loaded / e.total) * 100;
      setPctTarget(p);
      setStage('upload', p);
    };
    xhr.onload = () => {
      let body = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* abaikan */ }
      if (xhr.status === 202 && body.id) resolve(body.id);
      else reject(new Error(body.error || `Gagal (HTTP ${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error('Koneksi ke server terputus.'));
    xhr.send(file);
  });
}

function watchJob(id) {
  return new Promise((resolve, reject) => {
    events = new EventSource(`/api/jobs/${id}/events`);
    events.onmessage = (msg) => {
      const s = JSON.parse(msg.data);
      if (s.status === 'processing' || s.status === 'uploading') {
        setStage('process', s.percent, s.real);
        setPctTarget(s.percent);
      } else if (s.status === 'done') {
        closeEvents();
        setPctTarget(100);
        setStage('done', 100);
        resolve(s);
      } else if (s.status === 'error') {
        closeEvents();
        reject(new Error((s.error || 'Konversi gagal.') + (s.detail ? '\n\n' + s.detail : '')));
      }
    };
  });
}

function closeEvents() {
  if (events) { events.close(); events = null; }
}

async function convert() {
  if (!file || !current || running) return;
  let query;
  try {
    query = { format: $('#fmt').value, ...collectParams() };
  } catch (err) {
    showMsg(err.message, 'error');
    return;
  }

  const tool = current;
  running = true;
  $('#msg').hidden = true;
  $('#go').disabled = true;
  $('#change-file').disabled = true;
  inHandle?.player?.media.pause();
  resetOut();
  $('#out-empty').hidden = true;
  $('#progress').hidden = false;
  resetPct();
  lastStage = '';
  startedAt = Date.now();
  stageTool = tool.id;
  window.Stage?.setTool(tool.id, query);
  window.Stage?.show(true);
  window.BG?.setEnergy(1);
  setStage('upload', 0);
  if (narrow()) $('#panel-out').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });

  try {
    const id = await uploadFile(tool, query);
    setStage('process', 0, false);
    const job = await watchJob(id);
    if (current !== tool) return;
    window.BG?.burst();
    startedAt = 0;
    await new Promise((r) => setTimeout(r, 900));
    if (current !== tool) return;
    showResult(id, job);
  } catch (err) {
    if (current !== tool) return;
    setStage('error', shownPct);
    showMsg(err.message || 'Konversi gagal.', 'error');
    $('#out-actions').hidden = false;
    $('#download').hidden = true;
    // Di HP pesan error ada di panel atas; bawa ke sana supaya terbaca
    if (narrow()) $('#msg').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
  } finally {
    running = false;
    startedAt = 0;
    window.BG?.setEnergy(0);
    if (current === tool) {
      $('#go').disabled = !file;
      $('#change-file').disabled = false;
    }
  }
}

function showResult(id, job) {
  $('#progress').hidden = true;
  window.Stage?.show(false);
  const src = `/api/jobs/${id}/download?inline=1`;
  const inSize = job.inSize || file?.size || 0;
  let compare = '';
  if (inSize) {
    const pct = Math.round((job.outSize / inSize - 1) * 100);
    // Membesar hanya peringatan untuk alat yang tujuannya mengecilkan; selain itu wajar (mis. MP3 → WAV).
    const shrinks = /compress/.test(current?.id || '');
    const cls = pct <= 0 ? 'down' : shrinks ? 'up' : 'grow';
    compare = `<span class="cmp ${cls}">${pct <= 0 ? '▼' : '▲'} ${Math.abs(pct)}% dari file asli</span>`;
  }
  const pv = $('#out-preview');
  pv.hidden = false;
  outHandle = window.Preview.render(pv, {
    name: job.outName, size: job.outSize, src,
    onMeta: (m) => updateMeta('#out-meta', job.outName, job.outSize, { ...m, compare }),
  });
  updateMeta('#out-meta', job.outName, job.outSize, { compare });
  const link = $('#download');
  link.href = `/api/jobs/${id}/download`;
  link.download = job.outName;
  link.textContent = `↓ Unduh ${job.outName}`;
  link.hidden = false;
  $('#out-actions').hidden = false;
  renderNextSteps(id, job);
  // Di HP panel hasil ada di bawah: gulir ke sana supaya hasil dan tombol unduh langsung terlihat
  if (narrow()) $('#panel-out').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}

// Alat lain yang bisa langsung membaca file hasil: hasil dioper tanpa unduh-unggah ulang
function renderNextSteps(id, job) {
  const box = $('#next-steps');
  const ext = extOf(job.outName);
  const next = tools.filter((t) => t.available && t.id !== current?.id && t.accept.includes(ext));
  box.innerHTML = '';
  if (!next.length) { box.hidden = true; return; }
  box.innerHTML = `<h3 class="settings-title"><span class="step-dot">04</span> Lanjut olah hasil ini</h3>
    <p class="next-note">File ${esc(extLabel(ext))} hasilnya langsung dibawa ke alat berikut, tanpa perlu diunduh dulu.</p>
    <div class="chip-row"></div>`;
  const row = box.querySelector('.chip-row');
  for (const t of next.slice(0, 8)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip recent-chip';
    b.dataset.cat = t.category;
    b.innerHTML = `<span class="glyph" aria-hidden="true">${iconFor(t)}</span>${esc(t.name)}`;
    b.addEventListener('click', async () => {
      b.disabled = true;
      b.setAttribute('aria-busy', 'true');
      try {
        const res = await fetch(`/api/jobs/${id}/download`);
        if (!res.ok) throw new Error();
        const blob = await res.blob();
        goTool(t, new File([blob], job.outName, { type: blob.type }));
      } catch {
        b.disabled = false;
        b.removeAttribute('aria-busy');
        toast('Hasil sudah tidak tersedia di server. Unduh lalu pilih ulang filenya.');
      }
    });
    row.appendChild(b);
  }
  box.hidden = false;
}

// ---------- Angka statistik di hero ----------
function countUp(el, to, suffix = '') {
  if (reduceMotion) { el.textContent = to + suffix; return; }
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / 1400);
    el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suffix;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- Event ----------
function bindEvents() {
  window.addEventListener('hashchange', route);

  const search = $('#search');
  search.addEventListener('input', () => {
    applyFilter();
    if (!search.value) return;
    if (document.body.dataset.view !== 'home') goHomeTools();
    else if (window.scrollY < $('#tools').offsetTop - 200) scrollToTools();
  });
  search.addEventListener('keydown', (e) => {
    // Enter membuka hasil teratas, Esc mengosongkan
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      if (!search.value.trim()) return;
      if (topResult) { search.blur(); goTool(topResult); } else toast('Tidak ada alat yang cocok. Coba kata lain.');
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (search.value) { search.value = ''; applyFilter(); } else search.blur();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#picker').hidden) { closePicker(); return; }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if (e.key === '/' && !typing && $('#picker').hidden && !e.metaKey && !e.ctrlKey) { e.preventDefault(); search.focus(); search.select(); }
    // Ctrl/⌘ + Enter = jalankan proses di halaman alat
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && $('#picker').hidden) {
      const view = document.body.dataset.view;
      const btn = view === 'tool' ? $('#go') : view === 'photo' ? $('#ph-go') : null;
      if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
    }
  });

  // Tempel file (misal screenshot atau file yang disalin dari Finder) dengan Ctrl/⌘ + V
  window.addEventListener('paste', (e) => {
    const f = e.clipboardData?.files?.[0];
    if (!f || running || !$('#picker').hidden) return;
    e.preventDefault();
    const ext = (f.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace('svg+xml', 'svg');
    const named = f.name && f.name !== 'image.png' ? f : new File([f], `tempel-${Date.now()}.${ext}`, { type: f.type });
    routeIncoming(named);
  });

  $('#picker-close').addEventListener('click', closePicker);
  $('#picker').addEventListener('click', (e) => { if (e.target.id === 'picker') closePicker(); });

  $('#quick-pick').addEventListener('click', () => $('#quick-file').click());
  $('#quick-file').addEventListener('change', (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f) routeFile(f);
  });

  const drop = $('#drop');
  const input = $('#file');
  drop.addEventListener('click', (e) => { e.preventDefault(); input.click(); });
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  input.addEventListener('change', () => { const f = input.files[0]; if (f) setFile(f); });
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.add('over')));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('over')));
  $('#change-file').addEventListener('click', () => input.click());

  $('#go').addEventListener('click', convert);
  $('#again').addEventListener('click', () => { resetOut(); resetIn(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

  bindGlobalDrop();
}

// ---------- Dock minggir saat tombol penting ada di bawahnya ----------
// Dock melayang di bawah layar. Kalau tombol proses, unduh, atau papan kalkulator masuk ke
// pita bawah layar, dock turun keluar layar dulu supaya tidak menutupinya.
const DOCK_GUARD = ['#go', '#out-actions', '#next-steps', '#ph-go', '#ph-out .out-actions', '#qr-out .out-actions', '#keypad'];
function bindDockAway() {
  if (!('IntersectionObserver' in window)) return;
  const seen = new Set();
  let io = null;
  const update = () => document.body.classList.toggle('dock-away', seen.size > 0);
  const build = () => {
    io?.disconnect();
    seen.clear();
    const band = $('#dock').offsetHeight + 28;
    io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (en.isIntersecting) seen.add(en.target); else seen.delete(en.target);
      }
      update();
    }, { rootMargin: `-${Math.max(0, window.innerHeight - band)}px 0px 0px 0px` });
    DOCK_GUARD.forEach((sel) => document.querySelectorAll(sel).forEach((el) => io.observe(el)));
    update();
  };
  build();
  let t = 0;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 150); });
}

// ---------- Init ----------
async function init() {
  bindEvents();
  document.querySelectorAll('.mod-key').forEach((k) => { k.textContent = MOD_KEY; });
  // Di layar sentuh tidak ada seret-lepas atau tempel file; arahkan ke tombol pilih file
  if (!finePointer) $('.drop-tip').textContent = 'Atau ketuk “Pilih file” di atas. Kami cocokkan dengan alat yang bisa membacanya.';
  tickClock();
  setInterval(tickClock, 15000);

  try {
    const res = await fetch('/api/tools');
    const data = await res.json();
    tools = [...CLIENT_TOOLS, ...data.tools];
    renderGrid();
    renderDock();
    countUp($('#stat-tools'), tools.filter((t) => t.available).length);
    countUp($('#stat-local'), 100, '%');

    const missing = [];
    if (!data.ffmpeg) missing.push('FFmpeg');
    if (!data.soffice) missing.push('LibreOffice');
    if (missing.length) {
      $('#eyebrow').classList.add('warn');
      $('#status').textContent = `Belum terpasang: ${missing.join(' & ')}`;
    } else {
      $('#status').textContent = 'Server lokal aktif · ffmpeg & LibreOffice siap';
    }
  } catch {
    tools = [...CLIENT_TOOLS];
    renderGrid();
    renderDock();
    $('#eyebrow').classList.add('warn');
    $('#status').textContent = 'Server tidak terhubung. Jalankan: node server.js';
  }
  bindDockAway();
  route();
}

init();
