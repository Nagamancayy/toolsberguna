#!/usr/bin/env node
'use strict';

// Toolsberguna — server lokal. Tanpa dependensi npm.
// Butuh: ffmpeg (audio/video/gambar) dan LibreOffice (dokumen).
// Tidak ada batas ukuran file; yang membatasi hanya disk dan RAM.

const http = require('http');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { pipeline } = require('stream/promises');
const { spawn, spawnSync } = require('child_process');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');
const JOB_TTL_MS = 60 * 60 * 1000;      // hasil disimpan 1 jam sejak terakhir disentuh
const SWEEP_EVERY_MS = 5 * 60 * 1000;

// ---------- Deteksi binary ----------
function detectBin(candidates, versionArg) {
  for (const c of candidates) {
    if (c.includes('/') && !fs.existsSync(c)) continue;
    const r = spawnSync(c, [versionArg], { timeout: 20000 });
    if (r.status === 0) return c;
  }
  return null;
}

const BIN = {
  ffmpeg: detectBin(
    [process.env.FFMPEG_BIN, '/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', 'ffmpeg'].filter(Boolean),
    '-version'
  ),
  soffice: detectBin(
    [
      process.env.SOFFICE_BIN,
      '/Applications/LibreOffice.app/Contents/MacOS/soffice',
      '/opt/homebrew/bin/soffice',
      '/usr/local/bin/soffice',
      'soffice',
    ].filter(Boolean),
    '--version'
  ),
};
// Encoder yang tersedia di build ffmpeg ini (misalnya libwebp tidak selalu ada).
const ENCODERS = new Set();
if (BIN.ffmpeg) {
  const r = spawnSync(BIN.ffmpeg, ['-hide_banner', '-encoders'], { encoding: 'utf8', timeout: 20000 });
  for (const line of (r.stdout || '').split('\n')) {
    const m = /^\s*[VAS][.\w]{5}\s+(\S+)/.exec(line);
    if (m) ENCODERS.add(m[1]);
  }
}
const formatUsable = (fmt) => !fmt.needs || ENCODERS.has(fmt.needs);

const FFPROBE = BIN.ffmpeg && fs.existsSync(path.join(path.dirname(BIN.ffmpeg), 'ffprobe'))
  ? path.join(path.dirname(BIN.ffmpeg), 'ffprobe')
  : 'ffprobe';

// ---------- Format keluaran ----------
const AUDIO_EXT = ['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac', '.wma', '.opus', '.aiff'];
const VIDEO_EXT = ['.mp4', '.mov', '.mkv', '.avi', '.webm', '.flv', '.m4v', '.wmv'];
const IMAGE_EXT = ['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.gif', '.tif', '.tiff', '.heic', '.heif'];

const AUDIO_OUT = {
  mp3: { ext: 'mp3', opts: ['-c:a', 'libmp3lame', '-b:a', '192k'], needs: 'libmp3lame' },
  wav: { ext: 'wav', opts: ['-c:a', 'pcm_s16le'] },
  flac: { ext: 'flac', opts: ['-c:a', 'flac'] },
  // OGG berisi Opus (libvorbis tidak selalu ada di build ffmpeg Homebrew)
  ogg: { ext: 'ogg', opts: ['-c:a', 'libopus', '-b:a', '128k'], needs: 'libopus' },
  m4a: { ext: 'm4a', opts: ['-c:a', 'aac', '-b:a', '192k'] },
  aac: { ext: 'aac', opts: ['-c:a', 'aac', '-b:a', '192k', '-f', 'adts'] },
};

const VIDEO_OUT = {
  mp4: { ext: 'mp4', opts: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart'] },
  mov: { ext: 'mov', opts: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-c:a', 'aac'] },
  mkv: { ext: 'mkv', opts: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-c:a', 'aac'] },
  webm: { ext: 'webm', opts: ['-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-row-mt', '1', '-c:a', 'libopus'], needs: 'libvpx-vp9' },
};

const IMAGE_OUT = {
  png: { ext: 'png', opts: ['-frames:v', '1'] },
  jpg: { ext: 'jpg', opts: ['-frames:v', '1', '-q:v', '2'] },
  webp: { ext: 'webp', opts: ['-frames:v', '1', '-q:v', '80'], needs: 'libwebp' },
  bmp: { ext: 'bmp', opts: ['-frames:v', '1'] },
  gif: { ext: 'gif', opts: [] },
};

// ---------- Parameter tool ----------
// type 'time'  : detik (angka >= 0); optional = boleh kosong
// type 'select': nilai harus salah satu dari options [[value, label], ...]
const P_START = { id: 'start', label: 'Mulai', type: 'time', default: 0 };
const P_END = { id: 'end', label: 'Selesai', type: 'time', optional: true };

// ---------- Daftar tool ----------
// engine     : 'ffmpeg' | 'soffice'
// ffmpegPre  : opsi setelah -i (misalnya -vn atau filter tetap)
// build(p)   : opsi tambahan dari parameter -> { input: [...sebelum -i], output: [...] }
// trim       : pakai parameter start/end untuk memotong
// speedParam : nama parameter kecepatan (untuk menghitung progres)
const TOOLS = [
  { id: 'audio-convert', name: 'Konversi Audio', desc: 'MP3, WAV, FLAC, OGG, M4A, AAC', category: 'Audio', icon: '🎵', engine: 'ffmpeg', accept: AUDIO_EXT, formats: AUDIO_OUT, defaultFormat: 'mp3', ffmpegPre: ['-vn'] },
  { id: 'audio-reverse', name: 'Reverse Audio', desc: 'Putar audio dari belakang ke depan', category: 'Audio', icon: '🔁', engine: 'ffmpeg', accept: AUDIO_EXT, formats: AUDIO_OUT, defaultFormat: 'mp3', ffmpegPre: ['-vn', '-af', 'areverse'], suffix: '-reverse' },
  { id: 'audio-trim', name: 'Potong Audio', desc: 'Ambil bagian tertentu dari lagu atau rekaman', category: 'Audio', icon: '✂️', engine: 'ffmpeg', accept: AUDIO_EXT, formats: AUDIO_OUT, defaultFormat: 'mp3', ffmpegPre: ['-vn'], params: [P_START, P_END], trim: true, suffix: '-potongan' },
  {
    id: 'audio-speed', name: 'Kecepatan Audio', desc: 'Percepat atau perlambat tanpa mengubah nada', category: 'Audio', icon: '⏩', engine: 'ffmpeg', accept: AUDIO_EXT, formats: AUDIO_OUT, defaultFormat: 'mp3',
    params: [{ id: 'speed', label: 'Kecepatan', type: 'select', default: '1.5', options: [['0.5', '0.5× (lebih lambat)'], ['0.75', '0.75×'], ['1.25', '1.25×'], ['1.5', '1.5×'], ['2', '2× (lebih cepat)']] }],
    build: (p) => ({ output: ['-vn', '-filter:a', `atempo=${p.speed}`] }),
    speedParam: 'speed',
  },
  {
    id: 'audio-normalize', name: 'Normalisasi Volume', desc: 'Keraskan rekaman yang terlalu pelan dan ratakan volumenya', category: 'Audio', icon: '🔊', engine: 'ffmpeg',
    accept: AUDIO_EXT, formats: AUDIO_OUT, defaultFormat: 'mp3', ffmpegPre: ['-vn'], suffix: '-normal',
    params: [{ id: 'target', label: 'Target kekerasan', type: 'select', default: '-14', options: [['-19', 'Podcast / suara (−19 LUFS)'], ['-16', 'Normal (−16 LUFS)'], ['-14', 'Keras, standar YouTube/Spotify (−14 LUFS)']] }],
    // aresample wajib: tanpa itu loudnorm menghasilkan 192 kHz
    build: (p) => ({ output: ['-af', `loudnorm=I=${p.target}:TP=-1.5:LRA=11,aresample=48000`] }),
  },
  {
    id: 'audio-denoise', name: 'Hapus Noise', desc: 'Kurangi desis dan dengung pada rekaman HP atau laptop', category: 'Audio', icon: '🎙️', engine: 'ffmpeg',
    accept: AUDIO_EXT, formats: AUDIO_OUT, defaultFormat: 'mp3', ffmpegPre: ['-vn'], suffix: '-bersih',
    params: [{ id: 'strength', label: 'Kekuatan', type: 'select', default: '20', options: [['10', 'Ringan'], ['20', 'Sedang'], ['30', 'Kuat (suara bisa terdengar sedikit "robot")']] }],
    build: (p) => ({ output: ['-af', `highpass=f=80,afftdn=nr=${p.strength}:nf=-40:tn=1`] }),
  },
  {
    id: 'audio-pitch', name: 'Ubah Nada', desc: 'Naikkan atau turunkan nada tanpa mengubah tempo', category: 'Audio', icon: '🎼', engine: 'ffmpeg',
    accept: AUDIO_EXT, formats: AUDIO_OUT, defaultFormat: 'mp3', suffix: '-nada',
    params: [{ id: 'semi', label: 'Geser nada', type: 'select', default: '2', options: [['-4', '−4 semiton (lebih rendah)'], ['-2', '−2 semiton'], ['-1', '−1 semiton'], ['1', '+1 semiton'], ['2', '+2 semiton'], ['4', '+4 semiton (lebih tinggi)']] }],
    build: (p) => {
      const r = 2 ** (Number(p.semi) / 12);
      return { output: ['-vn', '-af', `aresample=48000,asetrate=48000*${r.toFixed(6)},aresample=48000,atempo=${(1 / r).toFixed(6)}`] };
    },
  },
  { id: 'video-to-audio', name: 'Video ke Audio', desc: 'Ambil audio dari MP4, MOV, MKV, dll', category: 'Video', icon: '🎧', engine: 'ffmpeg', accept: VIDEO_EXT, formats: AUDIO_OUT, defaultFormat: 'mp3', ffmpegPre: ['-vn'] },
  { id: 'video-convert', name: 'Konversi Video', desc: 'MP4, MOV, MKV, WebM', category: 'Video', icon: '🎬', engine: 'ffmpeg', accept: VIDEO_EXT, formats: VIDEO_OUT, defaultFormat: 'mp4' },
  { id: 'video-trim', name: 'Potong Video', desc: 'Ambil potongan klip dari video', category: 'Video', icon: '✂️', engine: 'ffmpeg', accept: VIDEO_EXT, formats: VIDEO_OUT, defaultFormat: 'mp4', params: [P_START, P_END], trim: true, suffix: '-potongan' },
  {
    id: 'video-compress', name: 'Kompres Video', desc: 'Perkecil ukuran file video', category: 'Video', icon: '🗜️', engine: 'ffmpeg', accept: VIDEO_EXT, suffix: '-kompres',
    formats: { mp4: { ext: 'mp4', opts: [] } }, defaultFormat: 'mp4',
    params: [
      { id: 'level', label: 'Tingkat kompresi', type: 'select', default: '30', options: [['26', 'Ringan (kualitas tinggi)'], ['30', 'Sedang'], ['34', 'Kuat (file paling kecil)']] },
      { id: 'height', label: 'Resolusi', type: 'select', default: '0', options: [['0', 'Asli'], ['1080', '1080p'], ['720', '720p'], ['480', '480p']] },
    ],
    build: (p) => ({
      output: [
        ...(p.height !== '0' ? ['-vf', `scale=-2:'min(${p.height},ih)'`] : []),
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', p.level,
        '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart',
      ],
    }),
  },
  {
    id: 'video-to-gif', name: 'Video ke GIF', desc: 'Ubah potongan video jadi GIF animasi', category: 'Video', icon: '🎞️', engine: 'ffmpeg', accept: VIDEO_EXT,
    formats: { gif: { ext: 'gif', opts: [] } }, defaultFormat: 'gif', trim: true,
    params: [
      P_START, P_END,
      { id: 'fps', label: 'Frame per detik', type: 'select', default: '12', options: [['8', '8 fps (file kecil)'], ['12', '12 fps'], ['20', '20 fps (halus)']] },
      { id: 'width', label: 'Lebar', type: 'select', default: '480', options: [['320', '320 px'], ['480', '480 px'], ['640', '640 px'], ['800', '800 px']] },
    ],
    build: (p) => ({
      output: ['-an', '-vf', `fps=${p.fps},scale=${p.width}:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`, '-loop', '0'],
    }),
  },
  {
    id: 'video-vertical', name: 'Ubah ke Vertikal', desc: 'Video landscape jadi 9:16 untuk TikTok, Reels, dan Shorts', category: 'Video', icon: '📱', engine: 'ffmpeg',
    accept: VIDEO_EXT, formats: VIDEO_OUT, defaultFormat: 'mp4', suffix: '-vertikal',
    params: [
      { id: 'ratio', label: 'Rasio', type: 'select', default: '9:16', options: [['9:16', '9:16 (TikTok/Reels/Shorts)'], ['1:1', '1:1 (kotak)'], ['4:5', '4:5 (feed Instagram)']] },
      { id: 'mode', label: 'Cara mengisi', type: 'select', default: 'blur', options: [['blur', 'Latar blur (video tetap utuh)'], ['crop', 'Potong bagian tengah']] },
    ],
    build: (p) => {
      const [w, h] = p.ratio.split(':').map(Number);
      const W = 1080, H = Math.round((1080 * h) / w);
      if (p.mode === 'crop') {
        return { output: ['-vf', `crop='min(iw,ih*${w}/${h})':'min(ih,iw*${h}/${w})',scale=-2:'trunc(min(${H},ih)/2)*2',setsar=1`] };
      }
      return {
        output: [
          '-filter_complex',
          `[0:v]split[a][b];[a]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=20:2[bg];` +
          `[b]scale=${W}:${H}:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1,format=yuv420p[v]`,
          '-map', '[v]', '-map', '0:a?',
        ],
      };
    },
  },
  {
    id: 'video-rotate', name: 'Putar / Balik Video', desc: 'Betulkan video HP yang miring atau terbalik', category: 'Video', icon: '🔄', engine: 'ffmpeg',
    accept: VIDEO_EXT, formats: VIDEO_OUT, defaultFormat: 'mp4', suffix: '-putar',
    params: [{ id: 'rot', label: 'Arah', type: 'select', default: 'cw', options: [['cw', 'Putar 90° searah jarum jam'], ['ccw', 'Putar 90° berlawanan arah'], ['180', 'Putar 180°'], ['h', 'Cermin horizontal'], ['v', 'Balik vertikal']] }],
    build: (p) => ({ output: ['-vf', { cw: 'transpose=1', ccw: 'transpose=2', 180: 'hflip,vflip', h: 'hflip', v: 'vflip' }[p.rot]] }),
  },
  {
    id: 'video-speed', name: 'Kecepatan Video', desc: 'Buat timelapse atau slow motion, suara ikut menyesuaikan', category: 'Video', icon: '⏩', engine: 'ffmpeg',
    accept: VIDEO_EXT, formats: VIDEO_OUT, defaultFormat: 'mp4', suffix: '-kecepatan', speedParam: 'speed',
    params: [{ id: 'speed', label: 'Kecepatan', type: 'select', default: '2', options: [['0.5', '0.5× (lambat)'], ['0.75', '0.75×'], ['1.25', '1.25×'], ['1.5', '1.5×'], ['2', '2×'], ['4', '4× (timelapse)']] }],
    build: (p) => ({ output: ['-filter:v', `setpts=PTS/${p.speed}`, '-filter:a', `atempo=${p.speed}`] }),
  },
  {
    id: 'video-mute', name: 'Hapus Suara Video', desc: 'Buang trek audio tanpa encode ulang, sangat cepat', category: 'Video', icon: '🔇', engine: 'ffmpeg',
    accept: ['.mp4', '.mov', '.m4v', '.mkv'], suffix: '-tanpa-suara',
    formats: { mp4: { ext: 'mp4', opts: ['-an', '-c:v', 'copy', '-movflags', '+faststart'] } }, defaultFormat: 'mp4',
  },
  {
    id: 'video-frame', name: 'Ambil Foto dari Video', desc: 'Simpan satu adegan sebagai foto berkualitas penuh', category: 'Video', icon: '📸', engine: 'ffmpeg',
    accept: VIDEO_EXT, suffix: '-foto', estimate: true, frameAt: 'at',
    formats: { jpg: { ext: 'jpg', opts: ['-frames:v', '1', '-q:v', '2'] }, png: { ext: 'png', opts: ['-frames:v', '1'] } }, defaultFormat: 'jpg',
    params: [{ id: 'at', label: 'Posisi', type: 'time', default: 0 }],
    build: (p) => ({ input: ['-ss', String(p.at)] }),
  },
  {
    id: 'image-convert', name: 'Konversi Gambar', desc: 'Ubah format dan ukuran gambar', category: 'Gambar', icon: '🖼️', engine: 'ffmpeg', accept: IMAGE_EXT, formats: IMAGE_OUT, defaultFormat: 'png',
    params: [{ id: 'width', label: 'Lebar maksimal', type: 'select', default: '0', options: [['0', 'Ukuran asli'], ['1920', '1920 px'], ['1280', '1280 px'], ['800', '800 px'], ['400', '400 px']] }],
    build: (p) => ({ output: p.width !== '0' ? ['-vf', `scale='min(${p.width},iw)':-2`] : [] }),
  },
  {
    id: 'pdf-to-word', name: 'PDF ke Word', desc: 'PDF berbasis teks ke .docx (tanpa OCR)', category: 'Dokumen', icon: '📝', engine: 'soffice', accept: ['.pdf'],
    formats: { docx: { ext: 'docx', infilter: 'writer_pdf_import', convertTo: 'docx:MS Word 2007 XML' } }, defaultFormat: 'docx',
  },
  {
    id: 'word-to-pdf', name: 'Word ke PDF', desc: 'DOC, DOCX, ODT, RTF, TXT ke PDF', category: 'Dokumen', icon: '📄', engine: 'soffice', accept: ['.docx', '.doc', '.odt', '.rtf', '.txt'],
    formats: { pdf: { ext: 'pdf', convertTo: 'pdf' } }, defaultFormat: 'pdf',
  },
  {
    id: 'pptx-to-pdf', name: 'PPTX ke PDF', desc: 'PowerPoint PPTX, PPT, ODP ke PDF', category: 'Dokumen', icon: '📊', engine: 'soffice', accept: ['.pptx', '.ppt', '.odp'],
    formats: { pdf: { ext: 'pdf', convertTo: 'pdf' } }, defaultFormat: 'pdf',
  },
  {
    id: 'excel-to-pdf', name: 'Excel ke PDF', desc: 'XLSX, XLS, ODS, CSV ke PDF', category: 'Dokumen', icon: '📈', engine: 'soffice', accept: ['.xlsx', '.xls', '.ods', '.csv'],
    formats: { pdf: { ext: 'pdf', convertTo: 'pdf' } }, defaultFormat: 'pdf',
  },
  {
    id: 'pdf-compress', name: 'Kompres PDF', desc: 'Perkecil PDF hasil scan agar muat di batas upload formulir', category: 'Dokumen', icon: '🗜️', engine: 'soffice',
    accept: ['.pdf'], suffix: '-kompres',
    formats: { pdf: { ext: 'pdf', infilter: 'draw_pdf_import' } }, defaultFormat: 'pdf',
    params: [{ id: 'level', label: 'Tingkat kompresi', type: 'select', default: 'med', options: [['low', 'Ringan (300 dpi, kualitas tinggi)'], ['med', 'Sedang (150 dpi)'], ['high', 'Kuat (96 dpi, file paling kecil)']] }],
    convertTo: (p) => {
      const [dpi, q] = { low: [300, 85], med: [150, 60], high: [96, 40] }[p.level];
      return 'pdf:draw_pdf_Export:' + JSON.stringify({
        ReduceImageResolution: { type: 'boolean', value: 'true' },
        MaxImageResolution: { type: 'long', value: String(dpi) },
        Quality: { type: 'long', value: String(q) },
        UseLosslessCompression: { type: 'boolean', value: 'false' },
      });
    },
  },
  {
    id: 'image-to-pdf', name: 'Gambar ke PDF', desc: 'Jadikan foto JPG atau PNG satu halaman PDF A4', category: 'Dokumen', icon: '🖼️', engine: 'soffice',
    accept: ['.jpg', '.jpeg', '.png'], formats: { pdf: { ext: 'pdf', convertTo: 'pdf' } }, defaultFormat: 'pdf',
  },
];

const MIME = {
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.flac': 'audio/flac', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.aac': 'audio/aac',
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.mkv': 'video/x-matroska', '.webm': 'video/webm',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.bmp': 'image/bmp', '.gif': 'image/gif',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

const STATIC_MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};

// ---------- Helper ----------
function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function fail(status, publicMessage) {
  const e = new Error(publicMessage);
  e.status = status;
  e.publicMessage = publicMessage;
  return e;
}

// Jalankan proses; onLine dipanggil untuk tiap baris stdout (dipakai untuk progres ffmpeg).
function runProcess(bin, args, onLine) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    let buf = '';
    child.stdout.on('data', (d) => {
      if (!onLine) return;
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) { onLine(buf.slice(0, i).trim()); buf = buf.slice(i + 1); }
    });
    child.stderr.on('data', (d) => {
      stderr += d;
      if (stderr.length > 20000) stderr = stderr.slice(-20000);
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve(stderr);
      else reject(new Error(`exit ${code}: ${stderr.slice(-800)}`));
    });
  });
}

function capture(bin, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve(out.trim()) : reject(new Error('probe gagal'))));
  });
}

// ---------- Validasi parameter ----------
function readParams(tool, url) {
  const out = {};
  for (const p of tool.params || []) {
    const raw = url.searchParams.get(p.id);
    if (p.type === 'select') {
      const v = raw ?? p.default;
      if (!p.options.some(([val]) => val === v)) throw fail(400, `Nilai "${p.label}" tidak valid.`);
      out[p.id] = v;
    } else if (p.type === 'time') {
      if (raw === null || raw.trim() === '') {
        out[p.id] = p.optional ? null : p.default;
        continue;
      }
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0 || n > 1e7) throw fail(400, `"${p.label}" harus berupa detik (angka 0 atau lebih).`);
      out[p.id] = n;
    }
  }
  if (out.start != null && out.end != null && out.end <= out.start) {
    throw fail(400, 'Waktu selesai harus lebih besar dari waktu mulai.');
  }
  return out;
}

// ---------- Job & progres ----------
const jobs = new Map();

function snapshot(job) {
  return {
    status: job.status,        // uploading | processing | done | error
    stage: job.stage,
    percent: Math.round(job.percent * 10) / 10,
    real: job.real,            // true = progres dari engine, false = estimasi
    error: job.error || null,
    detail: job.detail || null,
    outName: job.outName || null,
    outSize: job.outSize || null,
    inSize: job.inSize || null,
  };
}

function emit(job) {
  job.updatedAt = Date.now();
  const data = `data: ${JSON.stringify(snapshot(job))}\n\n`;
  for (const res of job.listeners) res.write(data);
}

function setProgress(job, pct, real) {
  if (real !== undefined) job.real = real;
  const next = Math.min(99.9, Math.max(job.percent, pct));
  if (next - job.percent < 0.05) return;
  job.percent = next;
  emit(job);
}

function endListeners(job) {
  for (const res of job.listeners) res.end();
  job.listeners.clear();
}

function cleanupJob(job) {
  jobs.delete(job.id);
  fsp.rm(job.workdir, { recursive: true, force: true }).catch(() => {});
  endListeners(job);
}

setInterval(() => {
  const now = Date.now();
  for (const job of jobs.values()) {
    if (job.status === 'processing' || job.status === 'uploading') continue;
    if (now - job.updatedAt > JOB_TTL_MS) cleanupJob(job);
  }
}, SWEEP_EVERY_MS).unref();

// ---------- Engine ----------
async function convertWithFfmpeg(job, tool, fmt, inPath, workdir) {
  const outPath = path.join(workdir, 'output.' + fmt.ext);
  const p = job.params;

  // Durasi untuk progres nyata (0 = tidak diketahui, misalnya gambar)
  let duration = 0;
  try {
    const d = await capture(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', inPath]);
    duration = Number(d) || 0;
  } catch { /* biarkan 0 */ }
  if (tool.frameAt && duration > 0 && p[tool.frameAt] >= duration) {
    throw fail(400, `Posisi melewati durasi video (${duration.toFixed(1)} detik).`);
  }
  // Tool yang durasi hasilnya tidak sebanding dengan input memakai progres estimasi
  if (tool.estimate) duration = 0;

  const inputOpts = [];
  const outputOpts = [];
  if (tool.trim) {
    if (p.start > 0) inputOpts.push('-ss', String(p.start));
    if (p.end != null) outputOpts.push('-t', String(p.end - p.start));
    if (duration > 0 && p.start >= duration) throw fail(400, 'Waktu mulai melewati durasi file.');
    if (duration > 0) duration = Math.min(duration, p.end ?? duration) - (p.start || 0);
  }
  if (tool.speedParam && duration > 0) duration /= Number(p[tool.speedParam]);
  const built = tool.build ? tool.build(p) : {};
  inputOpts.push(...(built.input || []));
  outputOpts.push(...(built.output || []));

  if (duration > 0) setProgress(job, 0, true);

  const args = ['-hide_banner', '-loglevel', 'error', '-nostats', '-progress', 'pipe:1', '-y',
    ...inputOpts, '-i', inPath, ...(tool.ffmpegPre || []), ...outputOpts, ...fmt.opts, outPath];

  await runProcess(BIN.ffmpeg, args, (line) => {
    const m = /^out_time_us=(-?\d+)/.exec(line);
    if (m && duration > 0) setProgress(job, (Number(m[1]) / 1e6 / duration) * 100, true);
  });
  return outPath;
}

async function convertWithSoffice(job, tool, fmt, inPath, workdir) {
  // Profil terpisah per job agar tidak bentrok saat dipakai bersamaan.
  const profile = path.join(os.tmpdir(), 'toolsberguna-lo-' + crypto.randomUUID());
  // Hasil ditulis ke subfolder: jika ekstensi sama (PDF -> PDF), LibreOffice gagal diam-diam
  // saat menimpa file input dan tetap keluar dengan kode 0.
  const outDir = path.join(workdir, 'out');
  await fsp.mkdir(outDir, { recursive: true });
  const args = ['--headless', '--norestore', '--nolockcheck', `-env:UserInstallation=file://${profile}`];
  if (fmt.infilter) args.push(`--infilter=${fmt.infilter}`);
  const convertTo = tool.convertTo ? tool.convertTo(job.params) : fmt.convertTo;
  args.push('--convert-to', convertTo, '--outdir', outDir, inPath);
  try {
    await runProcess(BIN.soffice, args);
  } finally {
    await fsp.rm(profile, { recursive: true, force: true }).catch(() => {});
  }
  // LibreOffice menamai hasil sesuai nama input: input.<ext baru>
  return path.join(outDir, 'input.' + fmt.ext);
}

const ENGINES = { ffmpeg: convertWithFfmpeg, soffice: convertWithSoffice };

// LibreOffice tidak melaporkan progres. Kita tampilkan estimasi yang melambat
// mendekati 95% sampai proses benar-benar selesai.
const EST_SECONDS = { ffmpeg: 4, soffice: 9 };

async function processJob(job, tool, fmt, inPath, base) {
  const ticker = setInterval(() => {
    if (job.real) return;
    const t = (Date.now() - job.startedAt) / 1000;
    setProgress(job, 95 * (1 - Math.exp(-t / EST_SECONDS[tool.engine])), false);
  }, 200);
  try {
    job.stage = 'process';
    const outPath = await ENGINES[tool.engine](job, tool, fmt, inPath, job.workdir);
    if (!fs.existsSync(outPath)) throw fail(500, 'Konversi gagal: file hasil tidak terbentuk.');
    job.outPath = outPath;
    job.outName = path.basename(base, path.extname(base)) + (tool.suffix || '') + '.' + fmt.ext;
    job.outMime = MIME['.' + fmt.ext] || 'application/octet-stream';
    job.outSize = (await fsp.stat(outPath)).size;
    job.status = 'done';
    job.stage = 'done';
    job.percent = 100;
    job.real = true;
    emit(job);
    endListeners(job);
  } catch (err) {
    console.error(`[${tool.id}]`, err.message);
    job.status = 'error';
    job.stage = 'error';
    job.error = err.publicMessage || 'Konversi gagal.';
    job.detail = err.publicMessage ? null : String(err.message).slice(-800);
    emit(job);
    endListeners(job);
  } finally {
    clearInterval(ticker);
  }
}

// ---------- Upload ----------
async function saveBody(req, dest) {
  await pipeline(req, fs.createWriteStream(dest));
  const { size } = await fsp.stat(dest);
  if (size === 0) throw fail(400, 'File kosong.');
  return size;
}

// ---------- Handler: buat job ----------
async function handleCreateJob(req, res, url) {
  const tool = TOOLS.find((t) => t.id === url.searchParams.get('tool'));
  if (!tool) { req.resume(); return sendJson(res, 404, { error: 'Tool tidak ditemukan.' }); }

  if (!BIN[tool.engine]) {
    req.resume();
    const name = tool.engine === 'ffmpeg' ? 'FFmpeg' : 'LibreOffice';
    return sendJson(res, 503, { error: `${name} belum terpasang di server ini.` });
  }

  const fmtKey = url.searchParams.get('format') || tool.defaultFormat;
  const fmt = Object.hasOwn(tool.formats, fmtKey) ? tool.formats[fmtKey] : null;
  if (!fmt) { req.resume(); return sendJson(res, 400, { error: 'Format output tidak didukung.' }); }
  if (!formatUsable(fmt)) {
    req.resume();
    return sendJson(res, 400, { error: `Format ${fmtKey.toUpperCase()} tidak didukung oleh ffmpeg di komputer ini.` });
  }

  let params;
  try { params = readParams(tool, url); } catch (err) {
    req.resume();
    return sendJson(res, err.status || 400, { error: err.publicMessage || 'Parameter tidak valid.' });
  }

  let original = 'file';
  try { original = decodeURIComponent(req.headers['x-filename'] || 'file'); } catch { /* pakai default */ }
  const base = path.basename(original).replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').slice(0, 150) || 'file';
  const ext = path.extname(base).toLowerCase();
  if (!tool.accept.includes(ext)) {
    req.resume();
    return sendJson(res, 415, { error: `File ${ext || '(tanpa ekstensi)'} tidak didukung. Yang diterima: ${tool.accept.join(', ')}` });
  }

  const workdir = await fsp.mkdtemp(path.join(os.tmpdir(), 'toolsberguna-'));
  const job = {
    id: crypto.randomUUID(), status: 'uploading', stage: 'upload', percent: 0, real: false, params,
    listeners: new Set(), workdir, createdAt: Date.now(), startedAt: Date.now(), updatedAt: Date.now(),
  };
  jobs.set(job.id, job);

  try {
    job.inSize = await saveBody(req, path.join(workdir, 'input' + ext));
  } catch (err) {
    job.status = 'error';
    job.error = err.publicMessage || 'Upload gagal.';
    cleanupJob(job);
    if (!res.headersSent) sendJson(res, err.status || 400, { error: job.error });
    return;
  }

  job.status = 'processing';
  job.startedAt = Date.now();
  job.stage = 'process';
  processJob(job, tool, fmt, path.join(workdir, 'input' + ext), base);
  sendJson(res, 202, { id: job.id });
}

// ---------- Handler: event progres (SSE) ----------
function handleEvents(req, res, id) {
  const job = jobs.get(id);
  if (!job) return sendJson(res, 404, { error: 'Job tidak ditemukan.' });
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.write(`data: ${JSON.stringify(snapshot(job))}\n\n`);
  if (job.status === 'done' || job.status === 'error') return res.end();
  job.listeners.add(res);
  const ka = setInterval(() => res.write(': ping\n\n'), 15000);
  req.on('close', () => { clearInterval(ka); job.listeners.delete(res); });
}

// ---------- Handler: unduh / pratinjau hasil (mendukung Range untuk seek media) ----------
function handleDownload(req, res, id, url) {
  const job = jobs.get(id);
  if (!job) return sendJson(res, 404, { error: 'Hasil sudah dihapus. Konversi ulang file-nya.' });
  if (job.status !== 'done') return sendJson(res, 409, { error: 'Konversi belum selesai.' });
  job.updatedAt = Date.now();

  const inline = url.searchParams.get('inline') === '1';
  const size = job.outSize;
  const headers = {
    'Content-Type': job.outMime,
    'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(job.outName)}`,
    'Cache-Control': 'no-store',
    'Accept-Ranges': 'bytes',
  };

  let start = 0, end = size - 1, status = 200;
  const range = req.headers.range;
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (m && (m[1] !== '' || m[2] !== '')) {
      if (m[1] === '') { start = Math.max(0, size - Number(m[2])); }
      else { start = Number(m[1]); if (m[2] !== '') end = Math.min(Number(m[2]), size - 1); }
    } else { start = size; }
    if (start >= size || start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` });
      return res.end();
    }
    status = 206;
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  headers['Content-Length'] = end - start + 1;
  res.writeHead(status, headers);
  if (req.method === 'HEAD') return res.end();
  const stream = fs.createReadStream(job.outPath, { start, end });
  stream.on('error', () => res.destroy());
  stream.pipe(res);
}

// ---------- Static & daftar tool ----------
function publicTool(t) {
  return {
    id: t.id, name: t.name, desc: t.desc, category: t.category, icon: t.icon,
    accept: t.accept,
    formats: Object.keys(t.formats).filter((k) => formatUsable(t.formats[k])),
    defaultFormat: t.defaultFormat,
    params: (t.params || []).map((p) => ({
      id: p.id, label: p.label, type: p.type, default: p.default ?? null, optional: !!p.optional,
      options: p.options ? p.options.map(([value, label]) => ({ value, label })) : undefined,
    })),
    available: !!BIN[t.engine], missing: BIN[t.engine] ? null : (t.engine === 'ffmpeg' ? 'FFmpeg' : 'LibreOffice'),
  };
}

async function serveStatic(res, pathname) {
  let rel;
  try { rel = pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1)); } catch {
    res.writeHead(400); return res.end('Bad request');
  }
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  try {
    const data = await fsp.readFile(file);
    res.writeHead(200, { 'Content-Type': STATIC_MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${HOST}:${PORT}`);
    if (req.method === 'GET' && url.pathname === '/api/tools') {
      return sendJson(res, 200, { tools: TOOLS.map(publicTool), ffmpeg: !!BIN.ffmpeg, soffice: !!BIN.soffice });
    }
    if (req.method === 'POST' && url.pathname === '/api/jobs') return await handleCreateJob(req, res, url);
    const m = /^\/api\/jobs\/([0-9a-f-]{36})\/(events|download)$/.exec(url.pathname);
    if (m && (req.method === 'GET' || req.method === 'HEAD')) {
      return m[2] === 'events' ? handleEvents(req, res, m[1]) : handleDownload(req, res, m[1], url);
    }
    if (req.method === 'GET') return serveStatic(res, url.pathname);
    res.writeHead(405); res.end();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) sendJson(res, 500, { error: 'Terjadi kesalahan di server.' });
  }
});

// Tidak ada batas waktu request: file besar boleh butuh lama untuk diunggah/diproses.
server.requestTimeout = 0;
server.timeout = 0;

server.listen(PORT, HOST, () => {
  console.log(`Toolsberguna berjalan di http://${HOST}:${PORT}`);
  console.log(`  FFmpeg     : ${BIN.ffmpeg || 'TIDAK DITEMUKAN (brew install ffmpeg)'}`);
  console.log(`  LibreOffice: ${BIN.soffice || 'TIDAK DITEMUKAN (brew install --cask libreoffice)'}`);
});
