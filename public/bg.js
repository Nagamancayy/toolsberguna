// Latar 3D halaman utama: tumpukan lembar kartu indeks, digambar seperti
// gambar teknik aksonometri (muka kertas datar + garis tinta).
// Satu lembar = satu alat; tab berwarna menandai kategorinya.
// Bereaksi terhadap mouse, scroll, hover kartu (lembar kategori itu ditarik keluar),
// dan status konversi (lembar dipindai satu per satu, lalu tumpukan "melompat" saat selesai).
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.getElementById('bg');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const INK = 0x171614;
const FACE_TOP = 0xf7f4ee;
const FACE_FRONT = 0xdcd7cc;
const FACE_SIDE = 0xcac4b7;
const CAT_COLORS = {
  Audio: 0x2d5bd0,
  Video: 0x1e7f55,
  Gambar: 0xe9b320,
  Dokumen: 0x7a5a3c,
  Alat: 0xff5a1f,
};
const CAT_SLOT = { Dokumen: 0, Audio: 1, Gambar: 2, Video: 3, Alat: 4 };
// Urutan lembar dari bawah ke atas (sesuai jumlah alat per kategori)
// Satu lembar per tool (27): Alat 3, Audio 7, Video 10, Gambar 1, Dokumen 6
const SHEETS = [
  'Alat', 'Dokumen', 'Video', 'Audio', 'Video', 'Dokumen', 'Alat', 'Video', 'Audio', 'Video',
  'Dokumen', 'Audio', 'Video', 'Gambar', 'Video', 'Audio', 'Dokumen', 'Video', 'Alat',
  'Audio', 'Video', 'Dokumen', 'Audio', 'Video', 'Dokumen', 'Audio', 'Video', 'Alat',
];

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
} catch {
  document.documentElement.classList.add('no-webgl');
}
if (renderer) init();

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(23,22,20,0.30)');
  grd.addColorStop(0.55, 'rgba(23,22,20,0.10)');
  grd.addColorStop(1, 'rgba(23,22,20,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function init() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  // Sudut isometrik klasik
  camera.position.set(9, 7.2, 9);
  camera.lookAt(0, 0, 0);

  const root = new THREE.Group();
  scene.add(root);
  const stack = new THREE.Group();
  root.add(stack);

  // ---------- Lembar ----------
  const W = 2.9, H = 0.07, D = 2.05;
  const N = SHEETS.length;
  const PITCH = (0.19 * 15) / N;   // tinggi total tumpukan tetap sama berapa pun jumlah lembarnya
  const sheetGeo = new THREE.BoxGeometry(W, H, D);
  const sheetEdges = new THREE.EdgesGeometry(sheetGeo);
  // Urutan grup BoxGeometry: +x, -x, +y, -y, +z, -z
  const faceMats = [FACE_SIDE, FACE_SIDE, FACE_TOP, FACE_FRONT, FACE_FRONT, FACE_FRONT]
    .map((c) => new THREE.MeshBasicMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  const edgeMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.9 });

  const TW = 0.46, TD = 0.2;
  const tabGeo = new THREE.BoxGeometry(TW, H, TD);
  const tabEdges = new THREE.EdgesGeometry(tabGeo);
  const tabMats = {};
  for (const [k, c] of Object.entries(CAT_COLORS)) {
    tabMats[k] = new THREE.MeshBasicMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  }

  const sheets = SHEETS.map((cat, i) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(sheetGeo, faceMats));
    g.add(new THREE.LineSegments(sheetEdges, edgeMat));
    const tab = new THREE.Group();
    tab.add(new THREE.Mesh(tabGeo, tabMats[cat]));
    tab.add(new THREE.LineSegments(tabEdges, edgeMat));
    tab.position.set(-W / 2 + 0.38 + CAT_SLOT[cat] * 0.54, 0, D / 2 + TD / 2);
    g.add(tab);
    g.userData = { cat, i, pull: 0, seed: Math.random() * Math.PI * 2 };
    stack.add(g);
    return g;
  });

  // ---------- Bayangan kontak di lantai ----------
  const floorY = -((N - 1) / 2) * PITCH - 0.32;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.9, D * 1.9),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = floorY;
  stack.add(shadow);

  // Garis bantu putus-putus di lantai (seperti gambar kerja)
  const m = 0.42;
  const floorFrame = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-W / 2 - m, floorY, -D / 2 - m),
      new THREE.Vector3(W / 2 + m, floorY, -D / 2 - m),
      new THREE.Vector3(W / 2 + m, floorY, D / 2 + m),
      new THREE.Vector3(-W / 2 - m, floorY, D / 2 + m),
    ]),
    new THREE.LineDashedMaterial({ color: INK, dashSize: 0.09, gapSize: 0.07, transparent: true, opacity: 0.45 })
  );
  floorFrame.computeLineDistances();
  stack.add(floorFrame);

  // ---------- Garis ukur dengan tanda per lembar ----------
  const dimX = -W / 2 - 0.55, dimZ = D / 2;
  const dimPos = new Float32Array((N + 1) * 2 * 3);
  const dimGeo = new THREE.BufferGeometry();
  dimGeo.setAttribute('position', new THREE.BufferAttribute(dimPos, 3));
  const dims = new THREE.LineSegments(dimGeo, new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.55 }));
  stack.add(dims);

  // ---------- Tata letak ----------
  const view = { halfW: 1, halfH: 1, cx: 0, cy: 0 };
  let narrow = false;
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    if (w >= 860) {
      view.halfH = w < 1180 ? 5.2 : 4.4;
      view.halfW = view.halfH * aspect;
      view.cx = -(w < 1180 ? 0.56 : 0.46) * view.halfW;
      view.cy = 0.02 * view.halfH;
    } else {
      // Layar sempit: objek di slot atas, tinggi slot diberitahukan ke CSS (--stage-h)
      view.halfW = 3.5;
      view.halfH = view.halfW / aspect;
      const ppu = w / (2 * view.halfW);
      const objH = 4.6 * ppu;
      const centerPx = 56 + 12 + objH / 2;
      view.cx = 0;
      view.cy = -(1 - (2 * centerPx) / h) * view.halfH;
      document.documentElement.style.setProperty('--stage-h', Math.round(56 + 12 + objH) + 'px');
    }
    narrow = w < 860;
    camera.left = view.cx - view.halfW;
    camera.right = view.cx + view.halfW;
    camera.top = view.cy + view.halfH;
    camera.bottom = view.cy - view.halfH;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', (e) => {
    ptr.tx = (e.clientX / window.innerWidth) * 2 - 1;
    ptr.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  let scrollP = 0;
  const onScroll = () => { scrollP = Math.min(1, window.scrollY / window.innerHeight); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Kontrol dari app.js ----------
  // Halaman yang dibuka langsung (mis. #/grafik) sudah minta disembunyikan sebelum modul ini siap.
  let energy = 0, energyT = 0, burst = 0, dim = window.__bgDim || 0, dimT = dim;
  let hoverCat = null;
  window.BG = {
    setEnergy(v) { energyT = v; },
    hover(cat) { hoverCat = cat && CAT_COLORS[cat] ? cat : null; },
    burst() { burst = 1; },
    // 0 = beranda (penuh), 1 = halaman tool/kalkulator (disembunyikan)
    setDim(v) { dimT = v; },
  };

  const clock = new THREE.Clock();
  let t = 0;
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const k = (rate) => (reduce ? 1 : Math.min(1, dt * rate));
    energy += (energyT - energy) * k(2.5);
    burst *= Math.exp(-dt * 3.2);
    dim += (dimT - dim) * k(4);
    t += reduce ? 0 : dt * (1 + energy * 1.6);

    const opacity = Math.max(0, 1 - scrollP * (1 - dim) * (narrow ? 1.6 : 1.25)) * (1 - dim);
    canvas.style.opacity = opacity.toFixed(3);
    if (opacity < 0.01) return; // tidak terlihat: hemat GPU

    ptr.x += (ptr.tx - ptr.x) * k(3);
    ptr.y += (ptr.ty - ptr.y) * k(3);

    // Lembar yang sedang "dipindai" saat konversi berjalan
    const scanIdx = energy > 0.2 && !reduce ? N - 1 - (Math.floor(t * 5) % N) : -1;
    const spread = 1 + burst * 0.9 + energy * 0.25;
    const fan = reduce ? 0.03 : 0.03 + ptr.x * 0.025 + energy * 0.05 * Math.sin(t * 1.7);

    let top = -Infinity, bottom = Infinity;
    for (const s of sheets) {
      const u = s.userData;
      const mid = u.i - (N - 1) / 2;
      const wave = reduce ? 0 : Math.sin(t * 1.3 - u.i * 0.42) * 0.018 * (1 + energy * 3);
      const pullT = (hoverCat === u.cat ? 0.95 : 0) + (u.i === scanIdx ? 0.55 : 0);
      u.pull += (pullT - u.pull) * k(7);
      s.position.set(0, mid * PITCH * spread + wave, u.pull);
      s.rotation.y = mid * fan;
      top = Math.max(top, s.position.y);
      bottom = Math.min(bottom, s.position.y);
    }

    // Garis ukur: batang vertikal + tanda kecil di setiap lembar
    let p = 0;
    const put = (x, y, z) => { dimPos[p++] = x; dimPos[p++] = y; dimPos[p++] = z; };
    put(dimX, bottom, dimZ); put(dimX, top, dimZ);
    for (const s of sheets) {
      put(dimX - 0.07, s.position.y, dimZ); put(dimX + 0.07, s.position.y, dimZ);
    }
    dimGeo.attributes.position.needsUpdate = true;
    dimGeo.computeBoundingSphere();

    stack.rotation.y = -0.18 + ptr.x * 0.22 + (reduce ? 0 : Math.sin(t * 0.18) * 0.1);
    stack.rotation.x = ptr.y * 0.05;
    const s = (1 - scrollP * (1 - dim) * 0.2) * (1 + burst * 0.05);
    root.scale.setScalar(s);
    root.position.y = scrollP * (1 - dim) * 1.6;

    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
