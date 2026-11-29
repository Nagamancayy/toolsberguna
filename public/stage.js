// Panggung visual progres: 3600 titik tinta 3D (Three.js) di atas kertas.
// Setiap tool punya adegan sendiri yang bergerak mengikuti persentase asli:
// gelombang yang dibalik, klip yang dipotong, halaman yang "dicetak", frame yang diputar, dst.
// Warna mengikuti palet Toolsberguna: tinta, biru (unggah), oranye sinyal (bagian yang sudah diproses).
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const host = document.getElementById('stage');
const N = 3600;
const TAU = Math.PI * 2;

// Nilai linear (bukan sRGB) karena atribut warna vertex dibaca linear oleh three.js
const PALETTE = {
  idle: [0.0086, 0.008, 0.007],
  upload: [0.026, 0.105, 0.63],
  process: [0.0086, 0.008, 0.007],
  done: [1.0, 0.102, 0.0137],
  error: [0.445, 0.042, 0.003],
};
const PAPER = [0.76, 0.73, 0.665]; // #e2ded5

// ---------- Bilangan acak tetap per titik ----------
let seed = 20240611;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const rnd = new Float32Array(N), rnd2 = new Float32Array(N), seeds = new Float32Array(N);
for (let i = 0; i < N; i++) { rnd[i] = rand(); rnd2[i] = rand(); seeds[i] = rand() * TAU; }

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- Bentuk-bentuk dasar ----------
// Bola fibonacci + torus (adegan bawaan)
const sphere = new Float32Array(N * 3);
const torus = new Float32Array(N * 3);
{
  const golden = Math.PI * (3 - Math.sqrt(5));
  const COLS = 60, ROWS = N / COLS;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
    sphere.set([Math.cos(th) * r * 1.35, y * 1.35, Math.sin(th) * r * 1.35], i * 3);
    const u = (TAU * (i % COLS)) / COLS, v = (TAU * Math.floor(i / COLS)) / ROWS;
    const ring = 1.15 + 0.42 * Math.cos(v);
    torus.set([ring * Math.cos(u), 0.42 * Math.sin(v), ring * Math.sin(u)], i * 3);
  }
}

// Frame video 16:9 = 80 × 45 titik
const FC = 80, FR = 45;
const fcol = (i) => i % FC;
const frow = (i) => (i / FC) | 0;
function framePt(i, w, h, o) {
  o[0] = (fcol(i) / (FC - 1) - 0.5) * w;
  o[1] = (0.5 - frow(i) / (FR - 1)) * h;
  o[2] = 0;
}

// Gelombang suara berlapis: STR untai, titik berurutan sepanjang x
function waveSlot(i, str) {
  const k = i % str, j = (i / str) | 0, m = N / str;
  return { k, x: -3 + (6 * j) / (m - 1), z: (k / str - 0.5) * 1.3 };
}

// Halaman dokumen: kumpulan garis & bidang, diisi titik sebanding panjang/luasnya
function pageLayout(type, cx, out) {
  const parts = [];
  const seg = (x0, y0, x1, y1, th = 0.025) => parts.push({ line: true, x0, y0, x1, y1, th, w: Math.hypot(x1 - x0, y1 - y0) * 14 });
  const box = (x0, y0, x1, y1, dens = 42) => parts.push({ line: false, x0, y0, x1, y1, w: Math.abs((x1 - x0) * (y1 - y0)) * dens });
  const frameOf = (w, h) => {
    const L = cx - w / 2, R = cx + w / 2, T = h / 2, B = -h / 2;
    seg(L, T, R, T, 0.012); seg(L, B, R, B, 0.012); seg(L, B, L, T, 0.012); seg(R, B, R, T, 0.012);
    return { L, R, T, B };
  };
  const text = (L, R, T, B, heading) => {
    let y = T - 0.2, n = 0;
    if (heading) { seg(L + 0.14, y, lerp(L, R, 0.62), y, 0.075); y -= 0.2; }
    while (y > B + 0.18) {
      n++;
      const end = n % 5 === 0 ? lerp(L + 0.14, R - 0.14, 0.35 + 0.3 * rand()) : R - 0.14 - rand() * 0.12;
      seg(L + 0.14, y, end, y, 0.03);
      y -= n % 5 === 0 ? 0.2 : 0.125;
    }
  };
  if (type === 'doc' || type === 'pdf') {
    const f = frameOf(1.45, 2.05);
    text(f.L, f.R, f.T, f.B, type === 'pdf');
    if (type === 'pdf') seg(cx - 0.05, f.B + 0.08, cx + 0.05, f.B + 0.08, 0.02);
  } else if (type === 'slide') {
    const f = frameOf(2.3, 1.3);
    seg(f.L + 0.14, f.T - 0.18, lerp(f.L, f.R, 0.62), f.T - 0.18, 0.09);
    for (let k = 0; k < 3; k++) {
      const y = f.T - 0.48 - k * 0.22;
      box(f.L + 0.16, y - 0.03, f.L + 0.22, y + 0.03, 120);
      seg(f.L + 0.3, y, lerp(f.L, f.R, 0.5 - k * 0.05), y, 0.03);
    }
    box(lerp(f.L, f.R, 0.6), f.B + 0.18, f.R - 0.14, f.T - 0.38, 30);
  } else if (type === 'sheet' || type === 'pdfsheet') {
    const f = type === 'sheet' ? frameOf(2.1, 1.5) : frameOf(1.45, 2.05);
    const L = f.L + 0.1, R = f.R - 0.1, T = f.T - 0.12, B = type === 'sheet' ? f.B + 0.1 : f.T - 1.2;
    box(L, T - 0.14, R, T, 40);
    for (let k = 0; k <= 8; k++) { const y = lerp(T, B, k / 8); seg(L, y, R, y, 0.01); }
    for (let k = 0; k <= 5; k++) { const x = lerp(L, R, k / 5); seg(x, B, x, T, 0.01); }
  } else if (type === 'image' || type === 'pdfimage') {
    if (type === 'image') {
      box(cx - 1.05, -0.75, cx + 1.05, 0.75, 34);
    } else {
      const f = frameOf(1.45, 2.05);
      box(f.L + 0.14, -0.45, f.R - 0.14, 0.62, 34);
      seg(f.L + 0.14, -0.62, f.R - 0.3, -0.62, 0.03);
      seg(f.L + 0.14, -0.78, f.R - 0.6, -0.78, 0.03);
    }
  }
  const total = parts.reduce((s, p) => s + p.w, 0);
  const pts = [];
  let left = N;
  parts.forEach((p, idx) => {
    const n = idx === parts.length - 1 ? left : Math.min(left, Math.round((p.w / total) * N));
    left -= n;
    for (let k = 0; k < n; k++) {
      if (p.line) {
        const t = (k + 0.5) / n, len = Math.hypot(p.x1 - p.x0, p.y1 - p.y0) || 1;
        const nx = -(p.y1 - p.y0) / len, ny = (p.x1 - p.x0) / len, d = (rand() - 0.5) * p.th;
        pts.push([lerp(p.x0, p.x1, t) + nx * d, lerp(p.y0, p.y1, t) + ny * d, (rand() - 0.5) * 0.02]);
      } else {
        pts.push([lerp(p.x0, p.x1, rand()), lerp(p.y0, p.y1, rand()), (rand() - 0.5) * 0.02]);
      }
    }
  });
  // Urutkan dari atas ke bawah supaya baris berpindah ke baris
  pts.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  for (let i = 0; i < N; i++) out.set(pts[i] || [cx, 0, 0], i * 3);
}

// ---------- Adegan ----------
// pos(i, p, t, o) menulis posisi ke o[0..2] dan alpha ke o[3]; mengembalikan 0..1 (seberapa "sudah diproses").
const A = new Float32Array(N * 3), B = new Float32Array(N * 3);
const perm = new Uint16Array(N);
const tmp = [0, 0, 0, 1];
let opts = {};
let travel = 0;

const SCENES = {
  orb: {
    halfW: 1.9, spin: true,
    pos(i, p, t, o) {
      const i3 = i * 3, l = 1 + Math.sin(t * 1.7) * 0.02;
      o[0] = lerp(sphere[i3], torus[i3] * l, p);
      o[1] = lerp(sphere[i3 + 1], torus[i3 + 1], p);
      o[2] = lerp(sphere[i3 + 2], torus[i3 + 2] * l, p);
      return rnd[i] < p ? 1 : 0;
    },
  },

  // Konversi audio: gelombang kotak kasar menjadi gelombang halus, disapu dari kiri
  wave: {
    pos(i, p, t, o) {
      const { k, x, z } = waveSlot(i, 18);
      const s = Math.sin(x * 2.4 - t * 3 + k * 0.3);
      const sq = Math.tanh(5 * s) * 0.85;
      const e = 0.35 + 0.65 * Math.exp((-x * x) / 5);
      const sweep = -3 + 6.4 * p;
      const lit = x < sweep;
      o[0] = x; o[1] = (lit ? s : sq) * 0.62 * e; o[2] = z;
      return lit ? 1 : 0;
    },
  },

  // Reverse: selubung suara (keras di awal, pudar di akhir) dibalik, gelombang mengalir ke kiri
  reverse: {
    pos(i, p, t, o) {
      const { k, x, z } = waveSlot(i, 16);
      const fwd = Math.exp(-(x + 3) * 0.42), back = Math.exp(-(3 - x) * 0.42);
      const lit = x > 3 - 6.4 * p;
      const env = (lit ? back : fwd) * 0.95 + 0.06;
      o[0] = x; o[1] = Math.sin(x * 3 + t * 3.2 + k * 0.3) * 0.75 * env; o[2] = z;
      return lit ? 1 : 0;
    },
  },

  // Ubah nada: pegas heliks yang lilitannya merapat/merenggang
  pitch: {
    pos(i, p, t, o) {
      const { k, x } = waveSlot(i, 8);
      const semi = Number(opts.semi) || 2;
      const lit = x < -3 + 6.4 * p;
      const f = 2.2 * Math.pow(2, (lit ? semi : 0) / 5);
      const a = x * f - t * 2 + (k / 8) * TAU;
      const r = 0.55 + 0.05 * Math.sin(k);
      o[0] = x; o[1] = Math.cos(a) * r; o[2] = Math.sin(a) * r;
      return lit ? 1 : 0;
    },
  },

  // Potong audio: bagian luar terlepas dan jatuh, bagian tengah tetap
  trim: {
    pos(i, p, t, o) {
      const { k, x, z } = waveSlot(i, 14);
      const y = Math.sin(x * 2.6 - t * 1.2 + k * 0.4) * 0.6 * (0.5 + 0.5 * Math.abs(Math.sin(x * 0.9 + k)));
      const inside = Math.abs(x) < 1.1;
      if (inside) {
        o[0] = x; o[1] = y; o[2] = z; o[3] = 1;
        return x < -1.1 + 2.3 * p ? 1 : 0;
      }
      const q = smooth(p * 1.3);
      o[0] = x + Math.sign(x) * q * 1.1;
      o[1] = y - q * q * (1.2 + rnd[i] * 1.8);
      o[2] = z - q * 0.8;
      o[3] = 1 - q * 0.9;
      return 0;
    },
  },

  // Kecepatan: terowongan titik yang melaju makin cepat (atau melambat)
  speed: {
    halfW: 2.4, still: true,
    tick(dt, p) {
      const s = Number(opts.speed) || 1.5;
      travel += dt * lerp(1.2, 1.2 * s * (s >= 1 ? 2 : 1), p);
    },
    pos(i, p, t, o) {
      const a = seeds[i] + travel * 0.08, R = 1.05 + 0.55 * rnd2[i] * rnd2[i];
      const z = ((rnd[i] * 8 + travel) % 8) - 6.2;
      o[0] = Math.cos(a) * R; o[1] = Math.sin(a) * R; o[2] = z;
      o[3] = clamp01((z + 6.2) / 2) * clamp01((2.2 - z) / 1.2);
      return rnd[i] < p ? 1 : 0;
    },
  },

  // Normalisasi: equalizer yang naik-turun liar lalu rata di satu tinggi
  // Hapus suara: equalizer yang mengempis jadi garis datar
  eq: {
    pos(i, p, t, o) {
      const BARS = 36, b = i % BARS, j = (i / BARS) | 0, f = (j / (N / BARS - 1)) * 2 - 1;
      const dyn = 0.12 + 0.95 * Math.abs(Math.sin(t * 2.3 + b * 0.7) * Math.sin(t * 1.1 + b * 1.9));
      const lit = (b + 0.5) / BARS < p;
      const h = opts.mode === 'mute' ? (lit ? 0.015 : dyn) : lit ? 0.72 + 0.03 * Math.sin(t * 4 + b) : dyn;
      o[0] = -3 + (6 * (b + 0.5)) / BARS + (rnd[i] - 0.5) * 0.07;
      o[1] = f * h;
      o[2] = (rnd2[i] - 0.5) * 0.16;
      return lit ? 1 : 0;
    },
  },

  // Hapus noise: awan desis yang berangsur-angsur mengendap jadi gelombang bersih
  denoise: {
    pos(i, p, t, o) {
      const { k, x, z } = waveSlot(i, 12);
      const q = smooth((p * 1.15 - rnd[i]) * 6 + 0.5);
      const wy = Math.sin(x * 2 - t * 2 + k * 0.35) * 0.55;
      const ny = Math.sin(t * 11 + seeds[i] * 7) * (0.4 + rnd2[i] * 0.9);
      o[0] = x + (1 - q) * Math.sin(t * 9 + seeds[i]) * 0.08;
      o[1] = lerp(ny, wy, q);
      o[2] = lerp((rnd2[i] - 0.5) * 2, z, q);
      return q;
    },
  },

  // Video ke audio: piksel frame terlepas satu per satu dan berubah jadi gelombang
  extract: {
    pos(i, p, t, o) {
      framePt(i, 2.9, 1.63, o);
      const fx = o[0] - 0.6, fy = o[1], fz = Math.sin(t * 2 + fcol(i) * 0.2 + frow(i) * 0.3) * 0.04;
      const c = fcol(i) / (FC - 1), k = frow(i) % 15;
      const q = smooth((p * 1.2 - (c * 0.75 + rnd[i] * 0.25)) * 5);
      const wx = (c - 0.5) * 5.6;
      const wy = Math.sin(wx * 2.4 - t * 3 + k * 0.3) * 0.5 * (0.4 + 0.6 * Math.exp(-wx * wx / 6));
      o[0] = lerp(fx, wx, q);
      o[1] = lerp(fy, wy, q) + Math.sin(q * Math.PI) * 0.5;
      o[2] = lerp(fz, (k / 15 - 0.5) * 1.2, q);
      return q;
    },
  },

  // Konversi video: garis pindai mengode ulang frame dari kiri ke kanan
  vconvert: {
    pos(i, p, t, o) {
      framePt(i, 3.2, 1.8, o);
      const sx = -1.75 + 3.5 * p;
      const d = o[0] - sx;
      o[2] = Math.exp(-(d * 4) * (d * 4)) * 0.45 + Math.sin(t * 2 + fcol(i) * 0.25 + frow(i) * 0.35) * 0.03;
      if (d < 0) o[1] += Math.sin(t * 3 + o[0] * 2) * 0.015;
      return d < 0 ? 1 : 0;
    },
  },

  // Ubah ke vertikal: bingkai melebar berubah jadi tegak sesuai rasio
  vertical: {
    pos(i, p, t, o) {
      const [rw, rh] = { '9:16': [1.15, 2.05], '1:1': [1.85, 1.85], '4:5': [1.6, 2.0] }[opts.ratio] || [1.15, 2.05];
      const q = smooth(p);
      framePt(i, lerp(3.2, rw, q), lerp(1.8, rh, q), o);
      if (opts.mode !== 'crop') {
        // latar blur: tepi atas/bawah bergetar lembut
        const edge = Math.abs(frow(i) / (FR - 1) - 0.5) > 0.32;
        if (edge) o[2] = Math.sin(t * 3 + seeds[i]) * 0.08 * q;
      }
      return rnd[i] < p ? 1 : 0;
    },
  },

  // Putar / balik: frame bertanda huruf "F" diputar atau dicerminkan
  rotate: {
    pos(i, p, t, o) {
      framePt(i, 3.0, 1.69, o);
      const x = o[0] / 0.85, y = o[1] / 0.8;
      const glyph = (x > -0.5 && x < -0.25 && y > -0.75 && y < 0.75)
        || (x > -0.5 && x < 0.55 && y > 0.5 && y < 0.75)
        || (x > -0.5 && x < 0.3 && y > -0.05 && y < 0.18);
      const border = fcol(i) === 0 || fcol(i) === FC - 1 || frow(i) === 0 || frow(i) === FR - 1;
      o[2] = glyph ? 0.22 : 0;
      o[3] = glyph || border ? 1 : 0.28;
      const q = smooth(p);
      const r = opts.rot || 'cw';
      const [x0, y0, z0] = o;
      if (r === 'h') {
        const a = q * Math.PI;
        o[0] = x0 * Math.cos(a) + z0 * Math.sin(a); o[2] = -x0 * Math.sin(a) + z0 * Math.cos(a);
      } else if (r === 'v') {
        const a = q * Math.PI;
        o[1] = y0 * Math.cos(a) - z0 * Math.sin(a); o[2] = y0 * Math.sin(a) + z0 * Math.cos(a);
      } else {
        const a = q * (r === 'ccw' ? Math.PI / 2 : r === '180' ? Math.PI : -Math.PI / 2);
        o[0] = x0 * Math.cos(a) - y0 * Math.sin(a); o[1] = x0 * Math.sin(a) + y0 * Math.cos(a);
      }
      return glyph ? q : rnd[i] < p ? 1 : 0;
    },
  },

  // Potong video: pita film; frame di luar potongan lepas dan jatuh
  filmtrim: {
    halfW: 3.2,
    pos(i, p, t, o) {
      const FRAMES = 7, per = N / FRAMES, f = (i / per) | 0, j = i % per;
      const cols = 30, rows = per / cols;
      const cx = (f - 3) * 0.95;
      o[0] = cx + ((j % cols) / (cols - 1) - 0.5) * 0.8;
      o[1] = (0.5 - ((j / cols) | 0) / (rows - 1)) * 0.6;
      o[2] = 0;
      if (Math.abs(f - 3) <= 1) { o[3] = 1; return rnd[i] < p * 1.1 ? 1 : 0; }
      const q = smooth(p * 1.3);
      o[0] += Math.sign(f - 3) * q * 0.9;
      o[1] -= q * q * (1.4 + Math.abs(f - 3) * 0.3);
      o[2] -= q * 0.6;
      o[3] = 1 - q * 0.9;
      return 0;
    },
  },

  // Kompres: piksel berkumpul menjadi blok-blok kasar dan bidangnya menyusut
  compress: {
    pos(i, p, t, o) {
      const i3 = i * 3;
      o[0] = A[i3]; o[1] = A[i3 + 1]; o[2] = A[i3 + 2];
      const level = { 26: 0.16, 30: 0.24, 34: 0.32, low: 0.12, med: 0.2, high: 0.3 }[opts.level] || 0.22;
      const q = smooth(p);
      const blk = 0.02 + level * q;
      const s = 1 - 0.28 * q;
      o[0] = (Math.round(o[0] / blk) * blk + (rnd[i] - 0.5) * 0.02) * s;
      o[1] = (Math.round(o[1] / blk) * blk + (rnd2[i] - 0.5) * 0.02) * s;
      o[2] = Math.sin(t * 1.5 + seeds[i]) * 0.03 * (1 - q);
      return rnd[i] < p ? 1 : 0;
    },
  },

  // Video ke GIF: frame-frame kecil berputar sebagai korsel tanpa ujung
  gif: {
    halfW: 2.4, spin: true,
    pos(i, p, t, o) {
      const K = 8, per = N / K, f = (i / per) | 0, j = i % per;
      const cols = 25, rows = per / cols;
      const lx = ((j % cols) / (cols - 1) - 0.5) * 0.95;
      const ly = (0.5 - ((j / cols) | 0) / (rows - 1)) * 0.68;
      const a = (f / K) * TAU;
      const R = 1.75;
      o[0] = Math.sin(a) * R + Math.cos(a) * lx;
      o[1] = ly + Math.sin(t * 2 + f) * 0.04;
      o[2] = Math.cos(a) * R - Math.sin(a) * lx;
      return (f + 0.5) / K < p ? 1 : 0;
    },
  },

  // Ambil foto: pita film bergulir melambat, satu frame maju ke depan
  snapshot: {
    halfW: 3.0,
    pos(i, p, t, o) {
      const K = 5, per = N / K, f = (i / per) | 0, j = i % per;
      const cols = 36, rows = per / cols;
      const q = smooth(p);
      const scroll = ((t * 0.7) % 1.15) * (1 - q);
      const pick = f === 2;
      const sc = pick ? 1 + q * 0.6 : 1;
      o[0] = (f - 2) * 1.15 - scroll + ((j % cols) / (cols - 1) - 0.5) * 1.0 * sc;
      o[1] = (0.5 - ((j / cols) | 0) / (rows - 1)) * 0.56 * sc;
      o[2] = pick ? q * 0.9 : -q * 0.4;
      if (pick) o[0] += scroll;
      o[3] = pick ? 1 : 1 - q * 0.75;
      return pick && rnd[i] < p * 1.1 ? 1 : 0;
    },
  },

  // Konversi gambar: piksel saling bertukar tempat lewat lengkungan lalu tersusun lagi
  pixels: {
    pos(i, p, t, o) {
      const g = 60, w = 2.3;
      const sx = ((i % g) / (g - 1) - 0.5) * w, sy = (0.5 - ((i / g) | 0) / (g - 1)) * w * 0.66;
      const tj = perm[i];
      const s = opts.width && opts.width !== '0' ? Math.max(0.55, Math.min(1, Number(opts.width) / 1920)) : 1;
      const tx = ((tj % g) / (g - 1) - 0.5) * w * s, ty = (0.5 - ((tj / g) | 0) / (g - 1)) * w * 0.66 * s;
      const q = smooth((p * 1.25 - rnd[i]) * 5);
      o[0] = lerp(sx, tx, q);
      o[1] = lerp(sy, ty, q);
      o[2] = Math.sin(q * Math.PI) * (0.6 + rnd2[i] * 0.6);
      return q;
    },
  },

  // Dokumen: baris demi baris berpindah dari halaman asal ke halaman hasil
  docs: {
    halfW: 2.6,
    pos(i, p, t, o) {
      const i3 = i * 3, ord = i / N;
      const q = smooth((p * 1.15 - ord * 0.95) * 6);
      o[0] = lerp(A[i3], B[i3], q);
      o[1] = lerp(A[i3 + 1], B[i3 + 1], q) + Math.sin(q * Math.PI) * 0.35;
      o[2] = lerp(A[i3 + 2], B[i3 + 2], q) + Math.sin(q * Math.PI) * 0.7;
      return q;
    },
  },
};

const TOOL_SCENES = {
  'audio-convert': ['wave'],
  'audio-reverse': ['reverse'],
  'audio-trim': ['trim'],
  'audio-speed': ['speed'],
  'audio-normalize': ['eq', { mode: 'normalize' }],
  'audio-denoise': ['denoise'],
  'audio-pitch': ['pitch'],
  'video-to-audio': ['extract'],
  'video-convert': ['vconvert'],
  'video-trim': ['filmtrim'],
  'video-compress': ['compress', { base: 'frame' }],
  'video-to-gif': ['gif'],
  'video-vertical': ['vertical'],
  'video-rotate': ['rotate'],
  'video-speed': ['speed'],
  'video-mute': ['eq', { mode: 'mute' }],
  'video-frame': ['snapshot'],
  'image-convert': ['pixels'],
  'pdf-to-word': ['docs', { from: 'pdf', to: 'doc' }],
  'word-to-pdf': ['docs', { from: 'doc', to: 'pdf' }],
  'pptx-to-pdf': ['docs', { from: 'slide', to: 'slide' }],
  'excel-to-pdf': ['docs', { from: 'sheet', to: 'pdfsheet' }],
  'image-to-pdf': ['docs', { from: 'image', to: 'pdfimage' }],
  'pdf-compress': ['compress', { base: 'page' }],
};

let scene = SCENES.orb;
let sceneName = 'orb';

function prepare(name) {
  if (name === 'compress') {
    if (opts.base === 'page') pageLayout('pdf', 0, A);
    else for (let i = 0; i < N; i++) { framePt(i, 3.2, 1.8, tmp); A.set([tmp[0], tmp[1], 0], i * 3); }
  } else if (name === 'docs') {
    const wideFrom = opts.from === 'slide' || opts.from === 'sheet' || opts.from === 'image';
    pageLayout(opts.from, wideFrom ? -1.45 : -1.15, A);
    pageLayout(opts.to, opts.to === 'slide' ? 1.45 : 1.25, B);
  } else if (name === 'pixels') {
    for (let i = 0; i < N; i++) perm[i] = i;
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  }
}

// ---------- Three.js ----------
const cur = Float32Array.from(sphere);
const colors = new Float32Array(N * 3);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(cur, 3));
geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
const material = new THREE.PointsMaterial({ size: 0.045, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false });
const points = new THREE.Points(geometry, material);
const group = new THREE.Group();
group.add(points);

let renderer = null, scene3 = null, camera = null;
let state = 'idle', pct = 0, ps = 0;
let rgb = [...PALETTE.idle];
let doneAt = -10, clock = 0, rafId = 0, running = false;
let blend = 1; // 0 → 1 setelah ganti adegan: titik meluncur halus ke bentuk baru
let fit = 1;
let viewHalfW = 3;

try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);
  scene3 = new THREE.Scene();
  scene3.add(group);
  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 5.2;
  resize();
  new ResizeObserver(resize).observe(host);
} catch (e) {
  host.textContent = 'WebGL tidak tersedia di browser ini.';
}

function resize() {
  if (!renderer) return;
  const w = host.clientWidth || 320, h = host.clientHeight || 240;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  viewHalfW = Math.tan((22.5 * Math.PI) / 180) * camera.position.z * camera.aspect;
}

function frame(now) {
  rafId = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
  frame.last = now;
  clock += dt;

  const pTarget = state === 'process' ? pct / 100 : state === 'done' ? 1 : state === 'upload' || state === 'idle' ? 0 : ps;
  ps += (pTarget - ps) * Math.min(1, dt * 2.5);
  const c = PALETTE[state];
  for (let k = 0; k < 3; k++) rgb[k] += (c[k] - rgb[k]) * Math.min(1, dt * 3);
  blend = Math.min(1, blend + dt * 1.2);
  const follow = blend < 1 ? Math.min(1, dt * 5) : 1;

  scene.tick?.(dt, ps);
  const pos = geometry.attributes.position.array;
  const col = geometry.attributes.color.array;
  const err = state === 'error';
  const up = state === 'upload';
  for (let i = 0; i < N; i++) {
    const i3 = i * 3, s = seeds[i];
    tmp[3] = 1;
    const litV = scene.pos(i, ps, clock, tmp);
    let x = tmp[0], y = tmp[1], z = tmp[2];
    if (err) {
      // Gagal: titik berhamburan
      x += Math.sin(clock * 3 + s) * 0.18; y += Math.cos(clock * 2.6 + s * 1.3) * 0.18 - 0.25; z += Math.sin(clock * 2 + s) * 0.18;
    } else if (up) {
      y += Math.sin(clock * 4 + s) * 0.02;
    }
    pos[i3] += (x - pos[i3]) * follow;
    pos[i3 + 1] += (y - pos[i3 + 1]) * follow;
    pos[i3 + 2] += (z - pos[i3 + 2]) * follow;

    const fade = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s + clock * 1.5))) * tmp[3];
    const lit = state === 'process' ? litV : 0;
    const r = lerp(rgb[0], PALETTE.done[0], lit), g = lerp(rgb[1], PALETTE.done[1], lit), b = lerp(rgb[2], PALETTE.done[2], lit);
    col[i3] = r * fade + PAPER[0] * (1 - fade);
    col[i3 + 1] = g * fade + PAPER[1] * (1 - fade);
    col[i3 + 2] = b * fade + PAPER[2] * (1 - fade);
  }
  geometry.attributes.position.needsUpdate = true;
  geometry.attributes.color.needsUpdate = true;

  if (scene.spin) {
    const spin = up ? 0.9 : state === 'process' ? 0.35 + pct * 0.012 : state === 'done' ? 0.3 : 0.15;
    group.rotation.y += dt * spin;
    group.rotation.x = Math.sin(clock * 0.4) * (sceneName === 'gif' ? 0.12 : 0.35);
  } else if (scene.still) {
    group.rotation.set(0, 0, 0);
  } else {
    // Adegan datar cukup bergoyang sedikit supaya tetap terbaca
    group.rotation.y = Math.sin(clock * 0.35) * 0.32;
    group.rotation.x = -0.12 + Math.sin(clock * 0.27) * 0.12;
  }
  const want = Math.min(1, (viewHalfW * 0.94) / (scene.halfW || 3.1));
  fit += (want - fit) * Math.min(1, dt * 4);
  const burst = state === 'done' ? Math.exp(-(clock - doneAt) * 2.4) * 0.14 : 0;
  group.scale.setScalar(fit * (1 + burst));

  if (renderer) renderer.render(scene3, camera);
}

window.Stage = {
  // state: idle | upload | process | done | error ; p: 0..100
  set(next, p = 0) {
    if (next !== state && next === 'done') doneAt = clock;
    state = next;
    pct = p;
  },
  // Pilih adegan sesuai tool yang dijalankan; params = pengaturan tool (speed, rot, ratio, …)
  setTool(id, params = {}) {
    const [name, extra] = TOOL_SCENES[id] || ['orb'];
    opts = { ...params, ...(extra || {}) };
    sceneName = name;
    scene = SCENES[name];
    travel = 0;
    ps = 0;
    blend = 0;
    prepare(name);
    group.rotation.set(0, 0, 0);
  },
  show(on) {
    if (!renderer) return;
    if (on && !running) { running = true; frame.last = 0; rafId = requestAnimationFrame(frame); }
    if (!on && running) { running = false; cancelAnimationFrame(rafId); }
  },
};
