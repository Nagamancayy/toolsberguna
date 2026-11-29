'use strict';
// Pratinjau file + media player buatan sendiri (audio dengan waveform, video).
// Dipakai untuk file asli (dari komputer) maupun file hasil (dari server).

(function () {
  const AUDIO = ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac', 'opus', 'wma', 'aiff'];
  const VIDEO = ['mp4', 'mov', 'mkv', 'webm', 'avi', 'flv', 'm4v', 'wmv'];
  const IMAGE = ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'tif', 'tiff'];
  const WAVEFORM_MAX_BYTES = 150 * 1024 * 1024;
  const DOCX_LIBS = [
    'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
    'https://cdn.jsdelivr.net/npm/docx-preview@0.3.0/dist/docx-preview.min.js',
  ];

  const extOf = (name) => name.split('.').pop().toLowerCase();

  function kindOf(name) {
    const e = extOf(name);
    if (AUDIO.includes(e)) return 'audio';
    if (VIDEO.includes(e)) return 'video';
    if (IMAGE.includes(e)) return 'image';
    if (e === 'pdf') return 'pdf';
    if (e === 'docx') return 'docx';
    if (e === 'txt' || e === 'csv') return 'text';
    return 'other';
  }

  function fmtTime(s) {
    if (!Number.isFinite(s) || s < 0) s = 0;
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(sec).padStart(2, '0');
  }

  // Ikon kontrol (SVG, tidak bergantung pada emoji sistem)
  const SVG = (d, fill) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" ${fill ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"'}><path d="${d}"/></svg>`;
  const IC = {
    play: SVG('M7 4.5v15l12.5-7.5z', true),
    pause: SVG('M6.5 4.5h4v15h-4z M13.5 4.5h4v15h-4z', true),
    vol: SVG('M4 9h4l5-4v14l-5-4H4z M16 9.5a3.5 3.5 0 0 1 0 5 M18.5 7a7 7 0 0 1 0 10'),
    mute: SVG('M4 9h4l5-4v14l-5-4H4z M16.5 9.5l5 5 M21.5 9.5l-5 5'),
    fs: SVG('M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5'),
  };

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  const scripts = {};
  function loadScript(src) {
    if (!scripts[src]) {
      scripts[src] = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = () => reject(new Error('Gagal memuat ' + src));
        document.head.appendChild(s);
      });
    }
    return scripts[src];
  }

  // ---------- Media player ----------
  class MediaPlayer {
    constructor(host, { src, kind, getBuffer, size, onMeta }) {
      this.kind = kind;
      this.region = null;
      this.peaks = null;
      this.onMeta = onMeta;
      this.root = el('div', `player is-${kind}`);
      this.root.tabIndex = 0;

      const screen = el('div', 'pl-screen');
      if (kind === 'video') {
        this.media = el('video');
        this.media.playsInline = true;
        this.media.preload = 'metadata';
        screen.appendChild(this.media);
        this.big = el('button', 'pl-big', IC.play);
        this.big.setAttribute('aria-label', 'Putar');
        screen.appendChild(this.big);
      } else {
        this.media = el('audio');
        this.media.preload = 'metadata';
        this.canvas = el('canvas', 'pl-wave');
        this.waveNote = el('div', 'pl-wave-note', 'Membaca gelombang suara…');
        screen.append(this.canvas, this.waveNote, this.media);
      }
      this.media.src = src;

      const bar = el('div', 'pl-bar');
      this.playBtn = el('button', 'pl-btn pl-play', IC.play);
      this.playBtn.setAttribute('aria-label', 'Putar');
      this.timeEl = el('span', 'pl-time', '0:00');
      this.seek = el('div', 'pl-seek');
      this.seek.innerHTML = '<div class="pl-buf"></div><div class="pl-mark" hidden></div><div class="pl-fill"></div><div class="pl-thumb"></div>';
      this.seek.setAttribute('role', 'slider');
      this.seek.setAttribute('aria-label', 'Posisi');
      this.durEl = el('span', 'pl-time', '0:00');
      this.muteBtn = el('button', 'pl-btn pl-mute', IC.vol);
      this.muteBtn.setAttribute('aria-label', 'Bisukan');
      this.vol = el('input', 'pl-vol');
      Object.assign(this.vol, { type: 'range', min: 0, max: 1, step: 0.01, value: 1 });
      this.vol.setAttribute('aria-label', 'Volume');
      this.rateBtn = el('button', 'pl-btn pl-rate', '1×');
      this.rateBtn.setAttribute('aria-label', 'Kecepatan putar');
      bar.append(this.playBtn, this.timeEl, this.seek, this.durEl, this.muteBtn, this.vol, this.rateBtn);
      if (kind === 'video') {
        this.fsBtn = el('button', 'pl-btn pl-fs', IC.fs);
        this.fsBtn.setAttribute('aria-label', 'Layar penuh');
        bar.appendChild(this.fsBtn);
      }

      this.root.append(screen, bar);
      host.appendChild(this.root);
      this.bind();

      if (kind === 'audio') {
        this.resizeObs = new ResizeObserver(() => this.drawWave());
        this.resizeObs.observe(this.canvas);
        if (size > WAVEFORM_MAX_BYTES) {
          this.waveNote.textContent = 'File terlalu besar untuk menggambar gelombang suara, tapi tetap bisa diputar.';
          this.drawWave();
        } else {
          this.loadPeaks(getBuffer);
        }
      }
    }

    bind() {
      const m = this.media;
      const toggle = () => (m.paused ? m.play().catch(() => {}) : m.pause());
      this.playBtn.addEventListener('click', toggle);
      this.big?.addEventListener('click', toggle);
      if (this.kind === 'video') m.addEventListener('click', toggle);

      m.addEventListener('play', () => { this.root.classList.add('playing'); this.playBtn.innerHTML = IC.pause; this.loop(); });
      m.addEventListener('pause', () => { this.root.classList.remove('playing'); this.playBtn.innerHTML = IC.play; });
      m.addEventListener('ended', () => { this.root.classList.remove('playing'); this.playBtn.innerHTML = IC.play; });
      m.addEventListener('loadedmetadata', () => {
        this.durEl.textContent = fmtTime(m.duration);
        this.update();
        this.onMeta?.({ duration: m.duration, width: m.videoWidth || 0, height: m.videoHeight || 0 });
      });
      m.addEventListener('timeupdate', () => this.update());
      m.addEventListener('progress', () => this.update());
      m.addEventListener('error', () => this.showError());

      // Seek dengan klik/geser di bar
      const seekTo = (e, target) => {
        const r = target.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        if (Number.isFinite(m.duration)) m.currentTime = p * m.duration;
        this.update();
      };
      for (const target of [this.seek, this.canvas].filter(Boolean)) {
        let dragging = false;
        target.addEventListener('pointerdown', (e) => { dragging = true; target.setPointerCapture(e.pointerId); seekTo(e, target); });
        target.addEventListener('pointermove', (e) => { if (dragging) seekTo(e, target); });
        target.addEventListener('pointerup', () => { dragging = false; });
        target.addEventListener('pointercancel', () => { dragging = false; });
      }

      this.muteBtn.addEventListener('click', () => {
        m.muted = !m.muted;
        this.muteBtn.innerHTML = m.muted ? IC.mute : IC.vol;
      });
      this.vol.addEventListener('input', () => {
        m.volume = Number(this.vol.value);
        m.muted = m.volume === 0;
        this.muteBtn.innerHTML = m.muted ? IC.mute : IC.vol;
      });
      const rates = [1, 1.25, 1.5, 2, 0.5, 0.75];
      this.rateBtn.addEventListener('click', () => {
        const next = rates[(rates.indexOf(m.playbackRate) + 1) % rates.length];
        m.playbackRate = next;
        this.rateBtn.textContent = next + '×';
      });
      this.fsBtn?.addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else this.root.requestFullscreen?.().catch(() => {});
      });

      this.root.addEventListener('keydown', (e) => {
        if (e.target !== this.root) return;
        if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle(); }
        if (e.key === 'ArrowRight') { m.currentTime = Math.min(m.duration || 0, m.currentTime + 5); }
        if (e.key === 'ArrowLeft') { m.currentTime = Math.max(0, m.currentTime - 5); }
      });
    }

    loop() {
      if (this.media.paused) return;
      this.update();
      requestAnimationFrame(() => this.loop());
    }

    update() {
      const m = this.media;
      const d = m.duration;
      const p = Number.isFinite(d) && d > 0 ? m.currentTime / d : 0;
      this.timeEl.textContent = fmtTime(m.currentTime);
      this.seek.querySelector('.pl-fill').style.width = p * 100 + '%';
      this.seek.querySelector('.pl-thumb').style.left = p * 100 + '%';
      this.seek.setAttribute('aria-valuenow', Math.round(p * 100));
      if (m.buffered.length && Number.isFinite(d) && d > 0) {
        this.seek.querySelector('.pl-buf').style.width = (m.buffered.end(m.buffered.length - 1) / d) * 100 + '%';
      }
      if (this.kind === 'audio') this.drawWave();
    }

    async loadPeaks(getBuffer) {
      try {
        const buf = await getBuffer();
        const Ctx = window.AudioContext || window.webkitAudioContext;
        const ctx = new Ctx();
        const audio = await ctx.decodeAudioData(buf);
        ctx.close();
        const data = audio.getChannelData(0);
        const N = 240;
        const block = Math.floor(data.length / N) || 1;
        const peaks = new Float32Array(N);
        for (let i = 0; i < N; i++) {
          let max = 0;
          const startIdx = i * block;
          for (let j = 0; j < block; j += 16) {
            const v = Math.abs(data[startIdx + j] || 0);
            if (v > max) max = v;
          }
          peaks[i] = max;
        }
        const top = Math.max(...peaks) || 1;
        this.peaks = peaks.map((v) => v / top);
        this.waveNote.hidden = true;
      } catch {
        this.waveNote.textContent = 'Gelombang suara tidak bisa dibaca dari format ini.';
      }
      this.drawWave();
    }

    drawWave() {
      const c = this.canvas;
      if (!c) return;
      const w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      const g = c.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const m = this.media;
      const d = m.duration;
      const p = Number.isFinite(d) && d > 0 ? m.currentTime / d : 0;

      // Wilayah potong (oranye sinyal)
      if (this.region && Number.isFinite(d) && d > 0) {
        const x0 = (this.region.start / d) * w, x1 = (Math.min(this.region.end ?? d, d) / d) * w;
        g.fillStyle = 'rgba(255,90,31,0.14)';
        g.fillRect(x0, 0, x1 - x0, h);
        g.fillStyle = '#ff5a1f';
        g.fillRect(x0, 0, 2, h);
        g.fillRect(x1 - 2, 0, 2, h);
      }

      // Garis tengah tipis, seperti kertas grafik
      g.fillStyle = 'rgba(23,22,20,0.12)';
      g.fillRect(0, Math.round(h / 2), w, 1);

      const peaks = this.peaks || new Float32Array(120).fill(0.06);
      const n = peaks.length;
      const gap = 1;
      const bw = Math.max(1, w / n - gap);
      for (let i = 0; i < n; i++) {
        const x = i * (w / n);
        const amp = Math.max(0.03, peaks[i]) * (h * 0.44);
        g.fillStyle = x / w <= p ? '#171614' : 'rgba(23,22,20,0.22)';
        g.fillRect(x, h / 2 - amp, bw, amp * 2);
      }
      // Garis posisi
      g.fillStyle = '#ff5a1f';
      g.fillRect(p * w - 1, 2, 2, h - 4);
    }

    setRegion(start, end) {
      this.region = start == null ? null : { start, end };
      const mark = this.seek.querySelector('.pl-mark');
      const d = this.media.duration;
      if (!this.region || !Number.isFinite(d) || d <= 0) { mark.hidden = true; this.drawWave(); return; }
      const e = Math.min(end ?? d, d);
      mark.hidden = false;
      mark.style.left = (start / d) * 100 + '%';
      mark.style.width = Math.max(0, (e - start) / d) * 100 + '%';
      this.drawWave();
    }

    showError() {
      const note = el('div', 'pv-note', 'Browser tidak bisa memutar format ini. Hasil konversinya nanti bisa diputar di sini.');
      this.root.querySelector('.pl-screen').replaceChildren(note);
      this.root.querySelector('.pl-bar').hidden = true;
    }

    destroy() {
      this.media.pause();
      this.media.removeAttribute('src');
      this.media.load();
      this.resizeObs?.disconnect();
    }
  }

  // ---------- Pratinjau per jenis file ----------
  // opts: { name, size, src, file?, onMeta? }
  function render(host, opts) {
    host.innerHTML = '';
    const kind = kindOf(opts.name);
    const getBuffer = () => (opts.file ? opts.file.arrayBuffer() : fetch(opts.src).then((r) => r.arrayBuffer()));
    const getBlob = () => (opts.file ? Promise.resolve(opts.file) : fetch(opts.src).then((r) => r.blob()));
    const handle = { kind, player: null, destroy() {} };

    if (kind === 'audio' || kind === 'video') {
      const player = new MediaPlayer(host, { src: opts.src, kind, getBuffer, size: opts.size, onMeta: opts.onMeta });
      handle.player = player;
      handle.destroy = () => player.destroy();
      return handle;
    }

    if (kind === 'image') {
      const box = el('div', 'pv-image');
      const img = el('img');
      img.alt = 'Pratinjau ' + opts.name;
      img.onload = () => opts.onMeta?.({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => box.replaceChildren(el('div', 'pv-note', 'Browser tidak bisa menampilkan gambar ini (misalnya TIFF). Hasil konversinya bisa dipratinjau.'));
      img.src = opts.src;
      box.appendChild(img);
      host.appendChild(box);
      return handle;
    }

    if (kind === 'pdf') {
      const frame = el('iframe', 'pv-pdf');
      frame.title = 'Pratinjau ' + opts.name;
      frame.src = opts.src + '#view=FitH';
      host.appendChild(frame);
      return handle;
    }

    if (kind === 'docx') {
      const box = el('div', 'pv-doc', '<div class="pv-loading">Menyiapkan pratinjau dokumen…</div>');
      host.appendChild(box);
      (async () => {
        try {
          for (const s of DOCX_LIBS) await loadScript(s);
          const blob = await getBlob();
          box.innerHTML = '';
          await window.docx.renderAsync(blob, box, null, { inWrapper: true, ignoreLastRenderedPageBreak: true });
        } catch {
          box.innerHTML = '<div class="pv-note">Pratinjau dokumen tidak bisa dimuat (butuh internet untuk pustaka pratinjau). File tetap bisa diunduh.</div>';
        }
      })();
      return handle;
    }

    if (kind === 'text') {
      const pre = el('pre', 'pv-text', 'Memuat…');
      host.appendChild(pre);
      getBlob().then((b) => b.slice(0, 200 * 1024).text()).then((t) => {
        pre.textContent = t + (opts.size > 200 * 1024 ? '\n\n… (dipotong, hanya 200 KB pertama yang ditampilkan)' : '');
      }).catch(() => { pre.textContent = 'Tidak bisa membaca teks.'; });
      return handle;
    }

    host.appendChild(el('div', 'pv-other',
      `<div class="pv-big">.${extOf(opts.name)}</div><b>Pratinjau belum tersedia untuk .${extOf(opts.name)}</b><span>Setelah dikonversi, hasilnya bisa dipratinjau di panel Hasil.</span>`));
    return handle;
  }

  window.Preview = { render, kindOf, fmtTime };
})();
