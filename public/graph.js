'use strict';
// Kalkulator Grafik: tulis persamaan, grafiknya langsung tergambar.
// Ekspresi diurai math.js, lalu diterjemahkan menjadi fungsi JavaScript biasa
// supaya puluhan ribu titik per bingkai tetap ringan saat digeser dan di-zoom.

(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const MATH_URL = 'https://cdn.jsdelivr.net/npm/mathjs@12.4.2/lib/browser/math.js';
  const STORE = 'toolsberguna-grafik';
  const COLORS = ['#2d5bd0', '#e8590c', '#1e7f55', '#7048e8', '#c2255c', '#7a5a3c', '#0b7285', '#171614'];
  const BG = '#faf9f5';
  const INK = '#171614';
  const VARS = { x: 'x', y: 'y', t: 't', theta: 'th' };
  const RESERVED = new Set(['x', 'y', 't', 'theta', 'r', 'e', 'pi', 'tau', 'Infinity']);
  const CONST_JS = { pi: 'Math.PI', e: 'Math.E', tau: '(2*Math.PI)', Infinity: 'Infinity' };
  const FN1 = {
    sin: 'Math.sin', cos: 'Math.cos', tan: 'Math.tan', sec: 'M.sec', csc: 'M.csc', cot: 'M.cot',
    asin: 'Math.asin', acos: 'Math.acos', atan: 'Math.atan', arcsin: 'Math.asin', arccos: 'Math.acos', arctan: 'Math.atan',
    sinh: 'Math.sinh', cosh: 'Math.cosh', tanh: 'Math.tanh',
    sqrt: 'Math.sqrt', cbrt: 'Math.cbrt', abs: 'Math.abs', exp: 'Math.exp',
    log: 'Math.log', log10: 'Math.log10', log2: 'Math.log2',
    floor: 'Math.floor', ceil: 'Math.ceil', round: 'Math.round', sign: 'Math.sign',
  };
  const FNN = { min: 'Math.min', max: 'Math.max', atan2: 'Math.atan2', hypot: 'Math.hypot', mod: 'M.mod', nthRoot: 'M.nroot', pow: 'M.pow' };
  const RESERVED_MSG = {
    x: 'x tidak bisa dipakai di sini.',
    y: 'y tidak bisa dipakai di sini.',
    t: 't hanya untuk kurva parametrik, tulis sebagai (x(t), y(t)).',
    theta: 'θ hanya untuk grafik kutub, tulis r = …(θ).',
    r: 'r hanya untuk grafik kutub, tulis r = …(θ).',
  };
  const KEYS = [
    ['x', 'x'], ['y', 'y'], ['x²', '^2'], ['aᵇ', '^'], ['√', '√('], ['π', 'π'], ['θ', 'θ'],
    ['(', '('], [')', ')'], [',', ', '], ['≤', '≤'], ['≥', '≥'],
    ['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['|x|', 'abs('], ['ln', 'ln('], ['log', 'log('],
  ];
  const EXAMPLES = [
    { label: 'Parabola + slider', rows: ['y = a(x - b)^2 + c', 'a = 1', 'b = 0', 'c = -3'] },
    { label: 'Titik potong', rows: ['y = x^2 - 3', 'y = x + 1'] },
    { label: 'Gelombang', rows: ['y = a sin(bx)', 'a = 2', 'b = 1', 'y = cos(x)'] },
    { label: 'Lingkaran', rows: ['(x - h)^2 + (y - k)^2 = 9', 'h = 1', 'k = 2', '(h, k)'] },
    { label: 'Pertidaksamaan', rows: ['y > x^2 - 4', 'y ≤ 2 - x/2'] },
    { label: 'Kurva kutub', rows: ['r = 4cos(nθ)', 'n = 3'] },
    { label: 'Parametrik', rows: ['(4cos(3t), 4sin(2t))'] },
    { label: 'Fungsi sendiri', rows: ['f(x) = x^3 - 3x', 'y = f(x - h) + 1', 'h = 2'] },
  ];

  // ---------- Fungsi bantu yang dipanggil dari kode hasil terjemahan ----------
  const M = {
    // Pangkat pecahan dengan penyebut ganjil tetap real untuk bilangan negatif: (-8)^(1/3) = -2
    pow(a, b) {
      if (a >= 0 || Number.isInteger(b)) return Math.pow(a, b);
      for (let q = 3; q <= 15; q += 2) {
        const p = Math.round(b * q);
        if (Math.abs(b * q - p) < 1e-9) return (p % 2 ? -1 : 1) * Math.pow(-a, b);
      }
      return NaN;
    },
    sec: (x) => 1 / Math.cos(x),
    csc: (x) => 1 / Math.sin(x),
    cot: (x) => 1 / Math.tan(x),
    mod: (a, b) => ((a % b) + b) % b,
    nroot: (x, n) => M.pow(x, 1 / n),
    logb: (x, b) => Math.log(x) / Math.log(b),
    fact(n) {
      if (n < 0 || !Number.isInteger(n)) return NaN;
      if (n > 170) return Infinity;
      let r = 1;
      for (let i = 2; i <= n; i++) r *= i;
      return r;
    },
  };
  const P = Object.create(null); // nilai parameter (slider)
  const F = Object.create(null); // fungsi buatan pengguna

  // ---------- Pemuatan math.js ----------
  let mathReady = null;
  function loadMath() {
    if (window.math?.parse) return Promise.resolve();
    if (!mathReady) {
      mathReady = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = MATH_URL;
        s.onload = resolve;
        s.onerror = () => { mathReady = null; s.remove(); reject(new Error('load')); };
        document.head.appendChild(s);
      });
    }
    return mathReady;
  }

  // ---------- Format angka ----------
  function fmt(v, d = 4) {
    if (!Number.isFinite(v)) return Number.isNaN(v) ? 'tak terdefinisi' : v > 0 ? '∞' : '−∞';
    const a = Math.abs(v);
    if (a >= 1e7 || (a < 1e-4 && a > 0)) return v.toExponential(3).replace('e+', 'e').replace('-', '−');
    const r = Number(v.toFixed(d));
    return String(Object.is(r, -0) ? 0 : r).replace('-', '−');
  }
  const pt = (x, y) => `(${fmt(x)}, ${fmt(y)})`;
  function plainNum(v, range) {
    const d = Math.max(0, Math.min(6, 2 - Math.floor(Math.log10(range || 1))));
    const r = Number(v.toFixed(d));
    return String(Object.is(r, -0) ? 0 : r);
  }

  // ---------- Pengurai ----------
  function prep(s) {
    return s
      .replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-')
      .replace(/θ/g, 'theta').replace(/π/g, 'pi').replace(/²/g, '^2').replace(/³/g, '^3')
      .replace(/≤/g, '<=').replace(/≥/g, '>=')
      .replace(/\|([^|]+)\|/g, 'abs($1)')
      .replace(/√\s*\(/g, 'sqrt(').replace(/√\s*([\d.]+|[a-zA-Z]\w*)/g, 'sqrt($1)')
      .replace(/\blog\s*\(/g, 'log10(').replace(/\bln\s*\(/g, 'log(');
  }

  // Pisahkan ruas kiri/kanan pada tanda relasi di luar kurung
  function splitRelation(s) {
    let depth = 0, found = null;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '(' || c === '[') depth++;
      else if (c === ')' || c === ']') depth--;
      else if (depth === 0 && (c === '<' || c === '>' || c === '=')) {
        let op = c;
        if (c !== '=' && s[i + 1] === '=') op += '=';
        if (found) throw new Error('Gunakan satu tanda =, <, atau > saja per baris.');
        found = { op, i };
        i += op.length - 1;
      }
    }
    if (!found) return { lhs: s, op: null, rhs: null };
    return { lhs: s.slice(0, found.i), op: found.op, rhs: s.slice(found.i + found.op.length) };
  }

  function splitTop(s, sep) {
    const out = [];
    let depth = 0, last = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '(' || c === '[') depth++;
      else if (c === ')' || c === ']') depth--;
      else if (c === sep && depth === 0) { out.push(s.slice(last, i)); last = i + 1; }
    }
    out.push(s.slice(last));
    return out;
  }

  // "(a, b)" yang kurung luarnya benar-benar sepasang
  function unwrapPair(g) {
    g = g.trim();
    if (!g.startsWith('(') || !g.endsWith(')')) return null;
    let depth = 0;
    for (let i = 0; i < g.length; i++) {
      if (g[i] === '(') depth++;
      else if (g[i] === ')') { depth--; if (depth === 0 && i < g.length - 1) return null; }
    }
    const parts = splitTop(g.slice(1, -1), ',');
    return parts.length === 2 ? parts : null;
  }

  function parseSide(s, side) {
    if (!s || !s.trim()) throw new Error(side ? `Ruas ${side} masih kosong.` : 'Ekspresi belum lengkap.');
    try {
      return math.parse(s);
    } catch (e) {
      const m = String(e.message);
      if (/end of expression/i.test(m)) throw new Error('Belum lengkap, sepertinya ada yang terpotong di akhir.');
      if (/Parenthesis \) expected/i.test(m)) throw new Error('Ada kurung buka "(" yang belum ditutup.');
      if (/Unexpected .*\)/i.test(m)) throw new Error('Ada kurung tutup ")" yang berlebih.');
      if (/Value expected|Unexpected operator/i.test(m)) throw new Error('Ada operator yang tidak pada tempatnya.');
      throw new Error('Ada penulisan yang belum dikenali. Periksa simbol dan tanda kurungnya.');
    }
  }

  // Terjemahkan pohon math.js menjadi sumber JavaScript
  function compile(node, vars, ctx) {
    const st = { uses: new Set(), usesP: new Set(), missing: new Set(), reserved: new Set() };
    const known = (n) => n in vars || ctx.params.has(n) || n in CONST_JS;
    const tokens = [...Object.keys(vars), ...ctx.params, ...Object.keys(CONST_JS)].sort((a, b) => b.length - a.length);

    function splitName(name) {
      const out = [];
      let i = 0;
      while (i < name.length) {
        const tk = tokens.find((k) => name.startsWith(k, i));
        if (!tk) return null;
        out.push(tk);
        i += tk.length;
      }
      return out.length > 1 ? out : null;
    }
    function missing(name) {
      const fn = Object.keys(FN1).find((f) => name.startsWith(f) && name.length > f.length);
      if (fn) throw new Error(`Tulis ${fn}(${name.slice(fn.length)}) dengan tanda kurung.`);
      if (RESERVED.has(name)) { st.reserved.add(name); return; }
      if (/^[a-zA-Z]{2,3}$/.test(name)) {
        // "mx" → m belum punya nilai, x sudah dikenal
        for (const ch of name) {
          if (known(ch)) continue;
          if (RESERVED.has(ch)) st.reserved.add(ch); else st.missing.add(ch);
        }
        return;
      }
      st.missing.add(name);
    }
    function sym(name) {
      if (name in vars) { st.uses.add(name); return vars[name]; }
      if (ctx.params.has(name)) { st.usesP.add(name); return `P[${JSON.stringify(name)}]`; }
      if (name in CONST_JS) return CONST_JS[name];
      const parts = splitName(name);
      if (parts) return '(' + parts.map(sym).join('*') + ')';
      missing(name);
      return 'NaN';
    }
    function isValueName(name) {
      return name in vars || ctx.params.has(name) || name in CONST_JS || !!splitName(name);
    }
    function isImplicitCall(n) {
      if (n.type !== 'FunctionNode' || n.args.length !== 1 || !n.fn.name) return false;
      const name = n.fn.name;
      return !ctx.funcs.has(name) && !(name in FN1) && !(name in FNN) && isValueName(name);
    }
    function walk(n) {
      switch (n.type) {
        case 'ConstantNode': {
          const v = Number(n.value);
          if (Number.isNaN(v)) throw new Error('Ada nilai yang bukan angka.');
          return `(${v})`;
        }
        case 'ParenthesisNode': return walk(n.content);
        case 'SymbolNode': return sym(n.name);
        case 'OperatorNode': {
          // a(x - b)^2 diurai math.js sebagai (a(x - b))^2; maksud penulis a·(x - b)^2
          if ((n.fn === 'pow' || n.fn === 'factorial') && isImplicitCall(n.args[0])) {
            const call = n.args[0];
            const inner = n.fn === 'pow' ? `M.pow(${walk(call.args[0])},${walk(n.args[1])})` : `M.fact(${walk(call.args[0])})`;
            return `(${sym(call.fn.name)}*${inner})`;
          }
          const a = n.args.map(walk);
          switch (n.fn) {
            case 'add': return `(${a[0]}+${a[1]})`;
            case 'subtract': return `(${a[0]}-${a[1]})`;
            case 'multiply': case 'dotMultiply': return `(${a[0]}*${a[1]})`;
            case 'divide': case 'dotDivide': return `(${a[0]}/${a[1]})`;
            case 'pow': case 'dotPow': return `M.pow(${a[0]},${a[1]})`;
            case 'unaryMinus': return `(-${a[0]})`;
            case 'unaryPlus': return a[0];
            case 'mod': return `M.mod(${a[0]},${a[1]})`;
            case 'factorial': return `M.fact(${a[0]})`;
          }
          throw new Error(`Operator "${n.op}" belum didukung.`);
        }
        case 'FunctionNode': {
          const name = n.fn.name;
          const args = n.args;
          if (ctx.funcs.has(name)) {
            const want = ctx.funcs.get(name);
            if (args.length !== want) throw new Error(`${name} butuh ${want} nilai, bukan ${args.length}.`);
            return `F[${JSON.stringify(name)}](${args.map(walk).join(',')})`;
          }
          if (name === 'log' && args.length === 2) return `M.logb(${walk(args[0])},${walk(args[1])})`;
          if (name in FN1) {
            if (args.length !== 1) throw new Error(`${name}(…) butuh tepat satu nilai di dalam kurung.`);
            return `${FN1[name]}(${walk(args[0])})`;
          }
          if (name in FNN) return `${FNN[name]}(${args.map(walk).join(',')})`;
          // a(x + 1) berarti a dikali (x + 1)
          if (args.length === 1 && isValueName(name)) return `(${sym(name)}*${walk(args[0])})`;
          if (args.length === 1 && /^[a-zA-Z]{1,3}$/.test(name)) { missing(name); return `(NaN*${walk(args[0])})`; }
          throw new Error(`Fungsi "${name}" belum dikenal.`);
        }
        case 'AssignmentNode': case 'FunctionAssignmentNode':
          throw new Error('Gunakan satu tanda = saja per baris.');
        default:
          throw new Error('Bentuk ini belum didukung kalkulator grafik.');
      }
    }

    const src = walk(node);
    if (st.missing.size || st.reserved.size) {
      const miss = [...st.missing];
      const e = new Error(miss.length
        ? `Belum ada nilai untuk ${miss.join(', ')}.`
        : RESERVED_MSG[[...st.reserved][0]] || `${[...st.reserved].join(', ')} tidak bisa dipakai di sini.`);
      e.missing = miss;
      throw e;
    }
    return { src, uses: st.uses, usesP: st.usesP };
  }

  function mk(src, args) {
    // eslint-disable-next-line no-new-func
    return new Function('M', 'P', 'F', `"use strict";return function(${args}){return ${src};};`)(M, P, F);
  }

  const isNumLiteral = (n) => n.type === 'ConstantNode'
    || (n.type === 'OperatorNode' && (n.fn === 'unaryMinus' || n.fn === 'unaryPlus') && n.args[0].type === 'ConstantNode');
  const isSym = (n, name) => n.type === 'SymbolNode' && n.name === name;
  const only = (set, allowed) => [...set].every((u) => allowed.includes(u));

  // ---------- Analisis semua baris ----------
  let paramOrder = [];

  function analyze() {
    for (const k of Object.keys(P)) delete P[k];
    for (const k of Object.keys(F)) delete F[k];
    paramOrder = [];
    const items = rows.map((row, i) => ({ row, i, kind: 'empty', color: row.color }));
    const params = new Set(), funcs = new Map(), sliders = new Set();

    // 1) definisi parameter (a = 2) dan fungsi (f(x) = …)
    for (const it of items) {
      const raw = it.row.text.trim();
      if (!raw) continue;
      try {
        it.s = prep(raw);
        it.rel = splitRelation(it.s);
        if (it.rel.op !== '=') continue;
        const L = parseSide(it.rel.lhs, 'kiri');
        if (L.type === 'SymbolNode' && !RESERVED.has(L.name)) {
          if (params.has(L.name) || funcs.has(L.name)) throw new Error(`${L.name} sudah dipakai di baris lain.`);
          it.kind = 'param';
          it.name = L.name;
          it.node = parseSide(it.rel.rhs, 'kanan');
          params.add(L.name);
        } else if (L.type === 'FunctionNode' && L.args.length && L.args.every((a) => a.type === 'SymbolNode')
          && !(L.fn.name in FN1) && !(L.fn.name in FNN) && !RESERVED.has(L.fn.name)) {
          if (params.has(L.fn.name) || funcs.has(L.fn.name)) throw new Error(`${L.fn.name} sudah dipakai di baris lain.`);
          it.kind = 'func';
          it.name = L.fn.name;
          it.args = L.args.map((a) => a.name);
          it.node = parseSide(it.rel.rhs, 'kanan');
          funcs.set(it.name, it.args.length);
        }
      } catch (e) {
        it.kind = 'error';
        it.err = e.message;
      }
    }
    const ctx = { params, funcs, sliders };

    // 2) fungsi buatan pengguna
    for (const it of items) {
      if (it.kind !== 'func') continue;
      try {
        const vars = Object.fromEntries(it.args.map((a, k) => [a, 'a' + k]));
        const c = compile(it.node, vars, ctx);
        const fn = mk(c.src, it.args.map((_, k) => 'a' + k).join(','));
        F[it.name] = fn;
        if (it.args.length === 1) it.plot = { type: 'fx', f: fn };
      } catch (e) {
        F[it.name] = () => NaN;
        Object.assign(it, { kind: 'error', err: e.message, missing: e.missing });
      }
    }

    // 3) parameter, dihitung berurutan sesuai ketergantungannya
    const pend = [];
    for (const it of items) {
      if (it.kind !== 'param') continue;
      try {
        const c = compile(it.node, {}, ctx);
        it.usesP = c.usesP;
        it.fn = mk(c.src, '');
        it.slider = isNumLiteral(it.node);
        if (it.slider) sliders.add(it.name);
        pend.push(it);
      } catch (e) {
        P[it.name] = NaN;
        Object.assign(it, { kind: 'error', err: /x tidak|y tidak/.test(e.message) ? `${it.name} tidak boleh bergantung pada x atau y.` : e.message, missing: e.missing });
      }
    }
    let left = pend;
    for (let pass = 0; left.length && pass <= pend.length; pass++) {
      left = left.filter((it) => {
        if (![...it.usesP].every((n) => n in P)) return true;
        try { P[it.name] = it.fn(); } catch { P[it.name] = NaN; }
        it.value = P[it.name];
        paramOrder.push(it);
        return false;
      });
    }
    for (const it of left) {
      P[it.name] = NaN;
      Object.assign(it, { kind: 'error', err: 'Parameter ini saling bergantung dengan parameter lain.' });
    }
    for (const it of paramOrder) {
      if (!it.slider) continue;
      const r = it.row;
      if (it.value > r.max) r.max = Math.ceil(it.value);
      if (it.value < r.min) r.min = Math.floor(it.value);
    }

    // 4) semua baris lain: kurva, titik, nilai
    for (const it of items) {
      if (it.kind !== 'empty' || !it.s) continue;
      try { classify(it, ctx); } catch (e) { Object.assign(it, { kind: 'error', err: e.message, missing: e.missing }); }
    }
    return items;
  }

  function classify(it, ctx) {
    const { lhs, op, rhs } = it.rel;
    const ALL = 'x,y,t,th';

    if (!op) {
      const s = it.s.trim();
      const groups = splitTop(s, ',');
      const pairs = groups.map(unwrapPair);
      if (pairs.every(Boolean)) {
        const nodes = pairs.map(([a, b]) => [parseSide(a), parseSide(b)]);
        const cs = nodes.map(([a, b]) => [compile(a, VARS, ctx), compile(b, VARS, ctx)]);
        const uses = new Set(cs.flatMap(([a, b]) => [...a.uses, ...b.uses]));
        if (!only(uses, ['t'])) throw new Error('Koordinat titik hanya boleh berisi angka, parameter, atau t (kurva parametrik).');
        if (uses.has('t')) {
          if (cs.length > 1) throw new Error('Kurva parametrik cukup satu pasangan (x(t), y(t)).');
          const gx = mk(cs[0][0].src, ALL), gy = mk(cs[0][1].src, ALL);
          it.kind = 'parametric';
          it.plot = { type: 'param', fx: (t) => gx(0, 0, t, 0), fy: (t) => gy(0, 0, t, 0) };
          it.range = paramRange(it.row);
          return;
        }
        it.kind = 'points';
        it.plot = {
          type: 'points',
          pts: cs.map(([a, b], k) => ({
            fx: mk(a.src, ''), fy: mk(b.src, ''),
            dx: dragName(nodes[k][0], ctx), dy: dragName(nodes[k][1], ctx),
          })),
        };
        return;
      }
      if (groups.length > 1) throw new Error('Untuk titik, tulis seperti (1, 2) atau (1, 2), (3, 4).');
      const c = compile(parseSide(s), VARS, ctx);
      if (!c.uses.size) {
        it.kind = 'value';
        it.fn = mk(c.src, '');
        return;
      }
      if (c.uses.has('y')) throw new Error('Ada y tapi belum ada tanda =. Contoh: x^2 + y^2 = 9');
      if (c.uses.has('t')) throw new Error(RESERVED_MSG.t);
      if (c.uses.has('theta')) throw new Error(RESERVED_MSG.theta);
      const g = mk(c.src, ALL);
      it.kind = 'curve';
      it.plot = { type: 'fx', f: (x) => g(x, 0, 0, 0) };
      return;
    }

    const L = parseSide(lhs, 'kiri'), R = parseSide(rhs, 'kanan');

    // r = f(θ): grafik kutub
    if (op === '=' && (isSym(L, 'r') || isSym(R, 'r'))) {
      const side = isSym(L, 'r') ? R : L;
      const c = compile(side, { theta: 'th' }, ctx);
      const g = mk(c.src, ALL);
      it.kind = 'curve';
      it.plot = { type: 'polar', f: (th) => g(0, 0, 0, th) };
      return;
    }

    const cl = compile(L, VARS, ctx), cr = compile(R, VARS, ctx);
    const uses = new Set([...cl.uses, ...cr.uses]);
    if (uses.has('t')) throw new Error(RESERVED_MSG.t);
    if (uses.has('theta')) throw new Error(RESERVED_MSG.theta);
    if (!uses.size) throw new Error('Tidak ada x atau y. Untuk menghitung, tulis tanpa tanda = atau buat parameter seperti a = 5.');

    // Bentuk eksplisit y = f(x) atau x = g(y) digambar lebih tajam daripada kontur
    let explicit = null;
    if (isSym(L, 'y') && !cr.uses.has('y')) explicit = { type: 'fx', c: cr, flip: false };
    else if (isSym(R, 'y') && !cl.uses.has('y')) explicit = { type: 'fx', c: cl, flip: true };
    else if (isSym(L, 'x') && !cr.uses.has('x')) explicit = { type: 'fy', c: cr, flip: false };
    else if (isSym(R, 'x') && !cl.uses.has('x')) explicit = { type: 'fy', c: cl, flip: true };
    let boundary = null;
    if (explicit) {
      const g = mk(explicit.c.src, ALL);
      boundary = explicit.type === 'fx'
        ? { type: 'fx', f: (x) => g(x, 0, 0, 0) }
        : { type: 'fy', f: (y) => g(0, y, 0, 0) };
    }

    const gF = mk(`(${cl.src})-(${cr.src})`, ALL);
    const Fxy = (x, y) => gF(x, y, 0, 0);
    if (op === '=') {
      it.kind = 'curve';
      it.plot = boundary || { type: 'implicit', F: Fxy };
      return;
    }
    it.kind = 'region';
    it.plot = { type: 'region', F: Fxy, op, strict: op.length === 1, boundary };
  }

  function dragName(node, ctx) {
    return node.type === 'SymbolNode' && ctx.sliders.has(node.name) ? node.name : null;
  }

  function evalConst(s, fallback) {
    try {
      const c = compile(parseSide(prep(String(s))), {}, { params: new Set(Object.keys(P)), funcs: new Map() });
      const v = mk(c.src, '')();
      return Number.isFinite(v) ? v : fallback;
    } catch {
      return fallback;
    }
  }
  function paramRange(row) {
    const lo = evalConst(row.tmin, 0), hi = evalConst(row.tmax, 2 * Math.PI);
    return hi > lo ? [lo, hi] : [0, 2 * Math.PI];
  }

  // ---------- Pencari titik penting ----------
  function bisect(f, a, b) {
    let fa = f(a);
    for (let k = 0; k < 60; k++) {
      const m = (a + b) / 2, fm = f(m);
      if (fm === 0) return m;
      if ((fa < 0) === (fm < 0)) { a = m; fa = fm; } else b = m;
    }
    return (a + b) / 2;
  }
  function golden(f, a, b, max) {
    const g = (Math.sqrt(5) - 1) / 2;
    const s = max ? -1 : 1;
    let c = b - g * (b - a), d = a + g * (b - a);
    for (let k = 0; k < 60; k++) {
      if (s * f(c) < s * f(d)) b = d; else a = c;
      c = b - g * (b - a);
      d = a + g * (b - a);
    }
    return (a + b) / 2;
  }

  // ---------- Kanvas grafik ----------
  class Graph {
    constructor(canvas, hooks) {
      this.c = canvas;
      this.g = canvas.getContext('2d');
      this.hooks = hooks;
      this.cx = 0; this.cy = 0; this.scale = 0;
      this.items = []; this.sel = -1;
      this.pois = []; this.hoverables = [];
      this.hover = null; this.pin = null; this.trace = null;
      this.fine = true; this.fineTimer = 0; this.raf = 0;
      this.ptrs = new Map(); this.mode = null;
      new ResizeObserver(() => this.request()).observe(canvas);
      this.bind();
    }
    get w() { return this.c.clientWidth; }
    get h() { return this.c.clientHeight; }
    toPx(x, y) { return [this.w / 2 + (x - this.cx) * this.scale, this.h / 2 - (y - this.cy) * this.scale]; }
    toWorld(px, py) { return [this.cx + (px - this.w / 2) / this.scale, this.cy - (py - this.h / 2) / this.scale]; }
    home() { this.cx = 0; this.cy = 0; this.scale = Math.max(4, this.w / 20); this.request(); }
    zoomAt(px, py, k) {
      const [wx, wy] = this.toWorld(px, py);
      this.scale = Math.min(1e8, Math.max(1e-4, this.scale * k));
      this.cx = wx - (px - this.w / 2) / this.scale;
      this.cy = wy + (py - this.h / 2) / this.scale;
      this.request(true);
    }
    set(items, sel) {
      this.items = items;
      if (sel !== this.sel) { this.pin = null; this.trace = null; }
      this.sel = sel;
      if (this.trace && !items.some((it) => it.i === this.trace.i && it.plot?.type === 'fx')) this.trace = null;
      this.request();
    }
    request(interactive) {
      if (interactive) {
        this.fine = false;
        clearTimeout(this.fineTimer);
        this.fineTimer = setTimeout(() => { this.fine = true; this.request(); }, 160);
      }
      if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(); });
    }
    gridStep() {
      const raw = 100 / this.scale;
      const p10 = Math.pow(10, Math.floor(Math.log10(raw)));
      const mult = [1, 2, 5, 10].find((m) => m * p10 >= raw);
      return { step: mult * p10, minor: (mult * p10) / (mult === 2 ? 4 : 5) };
    }

    // ----- interaksi -----
    local(e) {
      const r = this.c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    bind() {
      const c = this.c;
      c.addEventListener('wheel', (e) => {
        e.preventDefault();
        const p = this.local(e);
        this.zoomAt(p.x, p.y, Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015)));
      }, { passive: false });
      c.addEventListener('pointerdown', (e) => this.down(e));
      c.addEventListener('pointermove', (e) => this.move(e));
      c.addEventListener('pointerup', (e) => this.up(e));
      c.addEventListener('pointercancel', (e) => this.up(e));
      c.addEventListener('pointerleave', () => {
        if (!this.ptrs.size && this.hover) { this.hover = null; this.request(); }
      });
    }
    nearest(p, radius) {
      let best = null, bd = radius;
      for (const h of this.hoverables) {
        const d = Math.hypot(h.px - p.x, h.py - p.y);
        if (d < bd) { bd = d; best = h; }
      }
      return best;
    }
    hitCurve(p, radius) {
      const [wx] = this.toWorld(p.x, p.y);
      let best = null, bd = radius;
      for (const it of this.items) {
        if (it.row.hidden || it.plot?.type !== 'fx') continue;
        let y;
        try { y = it.plot.f(wx); } catch { continue; }
        if (!Number.isFinite(y)) continue;
        const d = Math.abs(this.toPx(wx, y)[1] - p.y);
        if (d < bd) { bd = d; best = it; }
      }
      return best;
    }
    traceAt(it, px) {
      let [x] = this.toWorld(px, 0);
      for (const q of this.pois) {
        if (q.i === it.i && Math.abs(q.px - px) < 9) { x = q.x; break; }
      }
      let y = NaN;
      try { y = it.plot.f(x); } catch { /* biarkan NaN */ }
      return { i: it.i, it, x, y };
    }
    down(e) {
      if (e.button > 0) return;
      const p = this.local(e);
      this.c.setPointerCapture(e.pointerId);
      this.ptrs.set(e.pointerId, p);
      if (this.ptrs.size === 2) {
        const [a, b] = [...this.ptrs.values()];
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const [wx, wy] = this.toWorld(mid.x, mid.y);
        this.mode = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, s0: this.scale, wx, wy };
        return;
      }
      if (this.ptrs.size > 2) return;
      const touch = e.pointerType !== 'mouse';
      const start = { x: p.x, y: p.y, cx: this.cx, cy: this.cy, moved: false };
      const hit = this.nearest(p, touch ? 22 : 12);
      if (hit?.drag) { this.mode = { type: 'drag', hit, ...start }; this.c.classList.add('dragging'); return; }
      if (hit) { this.mode = { type: 'pan', poi: hit, ...start }; return; }
      const curve = this.hitCurve(p, touch ? 18 : 10);
      if (curve) {
        this.mode = { type: 'trace', ...start };
        this.pin = null;
        if (curve.i !== this.sel) this.hooks.select(curve.i);
        this.trace = this.traceAt(curve, p.x);
        this.request();
        return;
      }
      this.mode = { type: 'pan', ...start };
    }
    move(e) {
      const p = this.local(e);
      if (!this.ptrs.has(e.pointerId)) {
        if (e.pointerType !== 'mouse') return;
        const hv = this.nearest(p, 12);
        const onCurve = !hv && this.hitCurve(p, 10);
        this.c.style.cursor = hv?.drag ? 'move' : hv || onCurve ? 'pointer' : '';
        if (hv !== this.hover) { this.hover = hv; this.request(); }
        return;
      }
      this.ptrs.set(e.pointerId, p);
      const m = this.mode;
      if (!m) return;
      if (m.type === 'pinch') {
        if (this.ptrs.size < 2) return;
        const [a, b] = [...this.ptrs.values()];
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        this.scale = Math.min(1e8, Math.max(1e-4, m.s0 * Math.hypot(a.x - b.x, a.y - b.y) / m.d0));
        this.cx = m.wx - (mid.x - this.w / 2) / this.scale;
        this.cy = m.wy + (mid.y - this.h / 2) / this.scale;
        this.request(true);
        return;
      }
      if (!m.moved && Math.hypot(p.x - m.x, p.y - m.y) > 4) m.moved = true;
      if (m.type === 'pan') {
        if (!m.moved) return;
        this.c.classList.add('dragging');
        this.cx = m.cx - (p.x - m.x) / this.scale;
        this.cy = m.cy + (p.y - m.y) / this.scale;
        this.request(true);
      } else if (m.type === 'trace') {
        const it = this.items.find((x) => x.i === this.trace?.i);
        if (it) { this.trace = this.traceAt(it, p.x); this.request(); }
      } else if (m.type === 'drag') {
        const [wx, wy] = this.toWorld(p.x, p.y);
        const q = this.gridStep().minor / 5;
        const snap = (v) => Number((Math.round(v / q) * q).toPrecision(10));
        if (m.hit.drag.dx) this.hooks.param(m.hit.drag.dx, snap(wx));
        if (m.hit.drag.dy) this.hooks.param(m.hit.drag.dy, snap(wy));
      }
    }
    up(e) {
      if (!this.ptrs.has(e.pointerId)) return;
      this.ptrs.delete(e.pointerId);
      const m = this.mode;
      if (!this.ptrs.size) { this.mode = null; this.c.classList.remove('dragging'); }
      if (!m || m.type === 'pinch' || this.ptrs.size) return;
      if (m.type === 'pan' && !m.moved) {
        if (m.poi) {
          this.pin = this.pin && this.pin.x === m.poi.x && this.pin.y === m.poi.y ? null : m.poi;
          this.trace = null;
        } else {
          this.pin = null;
          this.trace = null;
          if (this.sel !== -1) this.hooks.select(-1);
        }
        this.request();
      }
    }

    // ----- gambar -----
    draw() {
      const c = this.c, w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      if (!this.scale) this.scale = Math.max(4, w / 20);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      const g = this.g;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = BG;
      g.fillRect(0, 0, w, h);
      this.hoverables = [];
      this.pois = [];

      const { step, minor } = this.gridStep();
      this.lines(minor, 'rgba(23,22,20,0.055)');
      this.lines(step, 'rgba(23,22,20,0.14)');

      const vis = this.items.filter((it) => it.plot && !it.row.hidden);
      for (const it of vis) if (it.plot.type === 'region') this.safe(() => this.shade(it));
      this.axes(step);

      g.lineJoin = 'round';
      g.lineCap = 'round';
      for (const it of vis) {
        const sel = it.i === this.sel;
        g.strokeStyle = it.color;
        g.lineWidth = sel ? 3.5 : 2.5;
        g.setLineDash([]);
        const p = it.plot;
        this.safe(() => {
          if (p.type === 'fx') this.plotFx(p.f);
          else if (p.type === 'fy') this.plotFy(p.f);
          else if (p.type === 'polar') this.plotPolar(p.f);
          else if (p.type === 'param') this.plotParam(p.fx, p.fy, it.range);
          else if (p.type === 'implicit') this.contour(p.F);
          else if (p.type === 'region') {
            if (p.strict) g.setLineDash([8, 6]);
            if (p.boundary?.type === 'fx') this.plotFx(p.boundary.f);
            else if (p.boundary?.type === 'fy') this.plotFy(p.boundary.f);
            else this.contour(p.F);
            g.setLineDash([]);
          }
        });
      }

      const selIt = vis.find((it) => it.i === this.sel && it.plot.type === 'fx');
      if (selIt) this.safe(() => this.findPois(selIt, vis));
      for (const q of this.pois) {
        g.beginPath();
        g.arc(q.px, q.py, 4.5, 0, Math.PI * 2);
        g.fillStyle = BG;
        g.fill();
        g.lineWidth = 2;
        g.strokeStyle = '#5f5b53';
        g.stroke();
        this.hoverables.push(q);
      }

      const ptsItems = vis.filter((it) => it.plot.type === 'points');
      const total = ptsItems.reduce((n, it) => n + it.plot.pts.length, 0);
      for (const it of ptsItems) {
        for (const q of it.plot.pts) {
          let x, y;
          try { x = q.fx(); y = q.fy(); } catch { continue; }
          if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
          const [px, py] = this.toPx(x, y);
          const drag = q.dx || q.dy ? { dx: q.dx, dy: q.dy } : null;
          if (drag) {
            g.beginPath();
            g.arc(px, py, 11, 0, Math.PI * 2);
            g.fillStyle = it.color + '2e';
            g.fill();
          }
          g.beginPath();
          g.arc(px, py, 5.5, 0, Math.PI * 2);
          g.fillStyle = it.color;
          g.fill();
          g.lineWidth = 2;
          g.strokeStyle = BG;
          g.stroke();
          const h0 = { px, py, x, y, label: pt(x, y), drag, i: it.i };
          this.hoverables.push(h0);
          if (total <= 12 && px > -20 && px < w + 20 && py > -20 && py < h + 20) this.label(px, py, pt(x, y), it.color, true);
        }
      }

      if (this.trace && Number.isFinite(this.trace.y)) {
        const t = this.trace;
        const [px, py] = this.toPx(t.x, t.y);
        g.beginPath();
        g.arc(px, py, 6, 0, Math.PI * 2);
        g.fillStyle = t.it.color;
        g.fill();
        g.lineWidth = 2;
        g.strokeStyle = BG;
        g.stroke();
        const q = this.pois.find((p) => Math.abs(p.x - t.x) < 1e-9 && Math.abs(p.y - t.y) < 1e-9);
        this.label(px, py, (q ? q.kind + '  ' : '') + pt(t.x, t.y), t.it.color);
      }
      for (const q of [this.pin, this.hover]) {
        if (!q || q === this.trace) continue;
        const [px, py] = this.toPx(q.x, q.y);
        if (q.kind) this.label(px, py, `${q.kind}  ${pt(q.x, q.y)}`, '#45423c');
        else if (total > 12) this.label(px, py, q.label, INK);
      }
    }
    safe(fn) { try { fn(); } catch { /* baris yang gagal dievaluasi dilewati */ } }

    lines(step, color) {
      const g = this.g, w = this.w, h = this.h;
      const [x0, y1] = this.toWorld(0, 0), [x1, y0] = this.toWorld(w, h);
      if ((x1 - x0) / step > w / 3) return;
      g.strokeStyle = color;
      g.lineWidth = 1;
      g.beginPath();
      for (let k = Math.ceil(x0 / step); k * step <= x1; k++) {
        const px = Math.round(this.toPx(k * step, 0)[0]) + 0.5;
        g.moveTo(px, 0); g.lineTo(px, h);
      }
      for (let k = Math.ceil(y0 / step); k * step <= y1; k++) {
        const py = Math.round(this.toPx(0, k * step)[1]) + 0.5;
        g.moveTo(0, py); g.lineTo(w, py);
      }
      g.stroke();
    }
    axes(step) {
      const g = this.g, w = this.w, h = this.h;
      const [ax, ay] = this.toPx(0, 0);
      g.strokeStyle = INK;
      g.lineWidth = 1.4;
      g.beginPath();
      if (ay >= 0 && ay <= h) { g.moveTo(0, Math.round(ay) + 0.5); g.lineTo(w, Math.round(ay) + 0.5); }
      if (ax >= 0 && ax <= w) { g.moveTo(Math.round(ax) + 0.5, 0); g.lineTo(Math.round(ax) + 0.5, h); }
      g.stroke();

      const [x0, y1] = this.toWorld(0, 0), [x1, y0] = this.toWorld(w, h);
      const lab = (v) => String(Number((v).toPrecision(10))).replace('-', '−');
      g.font = '500 11.5px "IBM Plex Mono", ui-monospace, monospace';
      g.lineWidth = 4;
      g.strokeStyle = BG;
      g.fillStyle = 'rgba(23,22,20,0.72)';
      g.textAlign = 'center';
      g.textBaseline = 'top';
      const ly = Math.min(h - 16, Math.max(4, ay + 5));
      for (let k = Math.ceil(x0 / step); k * step <= x1; k++) {
        if (k === 0) continue;
        const [px] = this.toPx(k * step, 0);
        const s = lab(k * step);
        const half = g.measureText(s).width / 2;
        if (px - half < 2 || px + half > w - 2) continue;
        g.strokeText(s, px, ly);
        g.fillText(s, px, ly);
      }
      g.textBaseline = 'middle';
      let lx = ax - 7, align = 'right';
      if (lx < 34) { lx = Math.max(ax + 7, 5); align = 'left'; }
      if (lx > w - 5) { lx = w - 5; align = 'right'; }
      g.textAlign = align;
      for (let k = Math.ceil(y0 / step); k * step <= y1; k++) {
        if (k === 0) continue;
        const [, py] = this.toPx(0, k * step);
        if (py < 8 || py > h - 8) continue;
        const s = lab(k * step);
        g.strokeText(s, lx, py);
        g.fillText(s, lx, py);
      }
      if (ax > 0 && ax < w && ay > 0 && ay < h) {
        g.textAlign = 'right';
        g.textBaseline = 'top';
        g.strokeText('0', ax - 6, ay + 5);
        g.fillText('0', ax - 6, ay + 5);
      }
    }

    plotFx(f) {
      const g = this.g, w = this.w, h = this.h;
      const [x0] = this.toWorld(0, 0);
      const dx = 1 / this.scale;
      const lim = h * 4;
      g.beginPath();
      let pen = false, prev = 0;
      for (let i = -1; i <= w + 1; i++) {
        const x = x0 + i * dx;
        const y = f(x);
        if (!Number.isFinite(y)) { pen = false; continue; }
        let py = this.toPx(x, y)[1];
        if (pen && Math.abs(py - prev) > h / 3) {
          // Lompatan besar: cek titik tengah untuk membedakan kurva curam dari asimtot
          const ym = f(x - dx / 2);
          const pm = Number.isFinite(ym) ? this.toPx(0, ym)[1] : NaN;
          if (!Number.isFinite(pm) || (pm - prev) * (py - pm) < 0) pen = false;
        }
        const pc = Math.max(-lim, Math.min(h + lim, py));
        if (pen) g.lineTo(i, pc); else g.moveTo(i, pc);
        pen = true;
        prev = py;
      }
      g.stroke();
    }
    plotFy(f) {
      const g = this.g, w = this.w, h = this.h;
      const [, y0] = this.toWorld(0, 0);
      const dy = 1 / this.scale;
      const lim = w * 4;
      g.beginPath();
      let pen = false, prev = 0;
      for (let j = -1; j <= h + 1; j++) {
        const y = y0 - j * dy;
        const x = f(y);
        if (!Number.isFinite(x)) { pen = false; continue; }
        const px = this.toPx(x, 0)[0];
        if (pen && Math.abs(px - prev) > w / 3) {
          const xm = f(y + dy / 2);
          const pm = Number.isFinite(xm) ? this.toPx(xm, 0)[0] : NaN;
          if (!Number.isFinite(pm) || (pm - prev) * (px - pm) < 0) pen = false;
        }
        const pc = Math.max(-lim, Math.min(w + lim, px));
        if (pen) g.lineTo(pc, j); else g.moveTo(pc, j);
        pen = true;
        prev = px;
      }
      g.stroke();
    }
    path(fx, fy, a, b, n) {
      const g = this.g, w = this.w, h = this.h;
      const lim = Math.max(w, h) * 4;
      const jump = Math.max(w, h) / 2;
      g.beginPath();
      let pen = false, qx = 0, qy = 0;
      for (let k = 0; k <= n; k++) {
        const t = a + ((b - a) * k) / n;
        const x = fx(t), y = fy(t);
        if (!Number.isFinite(x) || !Number.isFinite(y)) { pen = false; continue; }
        const [px, py] = this.toPx(x, y);
        if (pen && Math.hypot(px - qx, py - qy) > jump) pen = false;
        const cx = Math.max(-lim, Math.min(w + lim, px)), cy = Math.max(-lim, Math.min(h + lim, py));
        if (pen) g.lineTo(cx, cy); else g.moveTo(cx, cy);
        pen = true;
        qx = px; qy = py;
      }
      g.stroke();
    }
    plotPolar(f) {
      // Kurva periodik cukup satu putaran; spiral dan sejenisnya diberi 6 putaran
      const T = 2 * Math.PI;
      let periodic = true;
      for (let k = 0; k < 12 && periodic; k++) {
        const th = 0.37 + k * 0.51, a = f(th), b = f(th + T);
        if (Number.isFinite(a) !== Number.isFinite(b) || (Number.isFinite(a) && Math.abs(a - b) > 1e-7 * (1 + Math.abs(a)))) periodic = false;
      }
      const end = periodic ? T : 6 * T;
      const n = periodic ? 2400 : 9000;
      this.path((th) => f(th) * Math.cos(th), (th) => f(th) * Math.sin(th), 0, end, n);
    }
    plotParam(fx, fy, range) {
      const [a, b] = range || [0, 2 * Math.PI];
      this.path(fx, fy, a, b, 3000);
    }
    grid(F, cs) {
      const w = this.w, h = this.h;
      const cols = Math.ceil(w / cs) + 1, rowsN = Math.ceil(h / cs) + 1;
      const [x0, yTop] = this.toWorld(0, 0);
      const d = cs / this.scale;
      const V = new Float64Array(cols * rowsN);
      for (let j = 0; j < rowsN; j++) {
        const y = yTop - j * d;
        for (let i = 0; i < cols; i++) V[j * cols + i] = F(x0 + i * d, y);
      }
      return { V, cols, rowsN, x0, yTop, d };
    }
    contour(F) {
      const g = this.g;
      const cs = this.fine ? 3 : 7;
      const { V, cols, rowsN, x0, yTop, d } = this.grid(F, cs);
      g.beginPath();
      const seg = (p, q) => { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); };
      for (let j = 0; j < rowsN - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const a = V[j * cols + i], b = V[j * cols + i + 1];
          const c = V[(j + 1) * cols + i + 1], e = V[(j + 1) * cols + i];
          if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c) || !Number.isFinite(e)) continue;
          const idx = (a > 0 ? 8 : 0) | (b > 0 ? 4 : 0) | (c > 0 ? 2 : 0) | (e > 0 ? 1 : 0);
          if (idx === 0 || idx === 15) continue;
          const X = i * cs, Y = j * cs;
          const m = F(x0 + (i + 0.5) * d, yTop - (j + 0.5) * d);
          // Tolak sel yang berisi kutub (misal 1/x), bukan perpotongan sungguhan
          if (!Number.isFinite(m) || Math.abs(m) > 2 * (Math.abs(a) + Math.abs(b) + Math.abs(c) + Math.abs(e))) continue;
          const T = [X + cs * (a / (a - b)), Y];
          const R = [X + cs, Y + cs * (b / (b - c))];
          const B = [X + cs * (e / (e - c)), Y + cs];
          const Lf = [X, Y + cs * (a / (a - e))];
          switch (idx) {
            case 1: case 14: seg(Lf, B); break;
            case 2: case 13: seg(B, R); break;
            case 3: case 12: seg(Lf, R); break;
            case 4: case 11: seg(T, R); break;
            case 6: case 9: seg(T, B); break;
            case 7: case 8: seg(Lf, T); break;
            case 5: if (m > 0) { seg(Lf, T); seg(R, B); } else { seg(T, R); seg(Lf, B); } break;
            case 10: if (m > 0) { seg(T, R); seg(Lf, B); } else { seg(Lf, T); seg(R, B); } break;
          }
        }
      }
      g.stroke();
    }
    shade(it) {
      const { F, op } = it.plot;
      const cs = this.fine ? 2 : 6;
      const w = this.w, h = this.h;
      const cols = Math.ceil(w / cs), rowsN = Math.ceil(h / cs);
      const off = this.off || (this.off = document.createElement('canvas'));
      off.width = cols;
      off.height = rowsN;
      const og = off.getContext('2d');
      const img = og.createImageData(cols, rowsN);
      const [r, gg, b] = hexRgb(it.color);
      const [x0, yTop] = this.toWorld(0, 0);
      const d = cs / this.scale;
      const test = op === '>' ? (v) => v > 0 : op === '>=' ? (v) => v >= 0 : op === '<' ? (v) => v < 0 : (v) => v <= 0;
      for (let j = 0; j < rowsN; j++) {
        const y = yTop - (j + 0.5) * d;
        for (let i = 0; i < cols; i++) {
          if (!test(F(x0 + (i + 0.5) * d, y))) continue;
          const o = (j * cols + i) * 4;
          img.data[o] = r; img.data[o + 1] = gg; img.data[o + 2] = b; img.data[o + 3] = 58;
        }
      }
      og.putImageData(img, 0, 0);
      const g = this.g;
      g.imageSmoothingEnabled = true;
      g.drawImage(off, 0, 0, cols * cs, rowsN * cs);
    }
    findPois(it, vis) {
      const f = it.plot.f, w = this.w, h = this.h;
      const [x0] = this.toWorld(0, 0);
      const dx = 1 / this.scale;
      const N = Math.ceil(w);
      const ys = new Float64Array(N + 1);
      for (let k = 0; k <= N; k++) ys[k] = f(x0 + k * dx);
      const tol = (v) => 1e-7 * (1 + Math.abs(v));
      const out = [];
      const add = (x, y, kind) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        const [px, py] = this.toPx(x, y);
        if (px < -4 || px > w + 4 || py < -4 || py > h + 4) return;
        if (out.some((q) => Math.abs(q.px - px) < 3 && Math.abs(q.py - py) < 3)) return;
        x = Math.abs(x) < 1e-10 ? 0 : x;
        y = Math.abs(y) < 1e-10 ? 0 : y;
        out.push({ x, y, px, py, kind, i: it.i });
      };
      const jumpy = (a, b) => Math.abs(b - a) * this.scale > h / 2;
      // akar
      for (let k = 0; k < N; k++) {
        const a = ys[k], b = ys[k + 1];
        if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
        if (a === 0) { add(x0 + k * dx, 0, 'Akar'); continue; }
        if ((a < 0) !== (b < 0) && b !== 0 && !jumpy(a, b)) {
          const r = bisect(f, x0 + k * dx, x0 + (k + 1) * dx);
          if (Math.abs(f(r)) < 1e-6 * (1 + Math.abs(a) + Math.abs(b))) add(r, 0, 'Akar');
        }
      }
      // maksimum & minimum lokal
      for (let k = 1; k < N; k++) {
        const a = ys[k - 1], b = ys[k], c = ys[k + 1];
        if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) continue;
        const d0 = b - a, d1 = c - b;
        if (d0 === 0 && d1 === 0) continue;
        if ((d0 > 0 && d1 <= 0) || (d0 < 0 && d1 >= 0)) {
          if (jumpy(a, b) || jumpy(b, c)) continue;
          const max = d0 > 0;
          const xm = golden(f, x0 + (k - 1) * dx, x0 + (k + 1) * dx, max);
          add(xm, f(xm), max ? 'Maksimum' : 'Minimum');
          k++;
        }
      }
      // potong sumbu y
      if (x0 <= 0 && x0 + N * dx >= 0) add(0, f(0), 'Potong sumbu y');
      // titik potong dengan kurva y = … lain
      for (const o of vis) {
        if (o === it || o.plot.type !== 'fx') continue;
        const g2 = o.plot.f;
        const diff = (x) => f(x) - g2(x);
        let prev = diff(x0);
        for (let k = 1; k <= N; k++) {
          const x = x0 + k * dx;
          const cur = diff(x);
          if (Number.isFinite(prev) && Number.isFinite(cur)) {
            if (prev === 0) add(x - dx, f(x - dx), 'Titik potong');
            else if ((prev < 0) !== (cur < 0) && cur !== 0 && !jumpy(prev, cur)) {
              const r = bisect(diff, x - dx, x);
              if (Math.abs(diff(r)) < tol(f(r)) * 10) add(r, f(r), 'Titik potong');
            }
          }
          prev = cur;
        }
      }
      this.pois = out.slice(0, 80);
    }
    label(px, py, text, color, small) {
      const g = this.g, w = this.w, h = this.h;
      g.font = `${small ? 500 : 600} ${small ? 11.5 : 12.5}px "IBM Plex Mono", ui-monospace, monospace`;
      const tw = g.measureText(text).width;
      const bw = tw + 14, bh = small ? 21 : 24;
      let x = px + 10, y = py - bh - 8;
      if (x + bw > w - 4) x = px - bw - 10;
      if (y < 4) y = py + 10;
      x = Math.max(4, x);
      y = Math.min(h - bh - 4, y);
      g.fillStyle = small ? 'rgba(250,249,245,0.92)' : '#faf9f5';
      g.strokeStyle = color;
      g.lineWidth = small ? 1 : 1.5;
      g.beginPath();
      g.roundRect ? g.roundRect(x, y, bw, bh, 3) : g.rect(x, y, bw, bh);
      g.fill();
      g.stroke();
      g.fillStyle = INK;
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(text, x + 7, y + bh / 2 + 0.5);
    }
  }

  function hexRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // ---------- Status & baris ekspresi ----------
  let rows = [];
  let items = [];
  let graph = null;
  let built = false;
  let sel = -1;
  let lastInput = null;
  let uid = 0;
  let saveTimer = 0;
  let errTimer = 0;
  let anim = 0;

  function nextColor() {
    const used = new Set(rows.map((r) => r.color));
    return COLORS.find((c) => !used.has(c)) || COLORS[rows.length % COLORS.length];
  }
  function newRow(text = '', extra = {}) {
    return { id: ++uid, text, color: nextColor(), hidden: false, min: -10, max: 10, tmin: '0', tmax: '2π', playing: false, ...extra };
  }
  function loadRows() {
    rows = [];
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (Array.isArray(saved) && saved.length) {
        for (const r of saved) {
          if (typeof r?.text !== 'string') continue;
          const row = newRow(r.text);
          if (COLORS.includes(r.color)) row.color = r.color;
          row.hidden = !!r.hidden;
          if (Number.isFinite(r.min)) row.min = r.min;
          if (Number.isFinite(r.max)) row.max = r.max;
          if (typeof r.tmin === 'string') row.tmin = r.tmin;
          if (typeof r.tmax === 'string') row.tmax = r.tmax;
          rows.push(row);
        }
      }
    } catch { /* penyimpanan browser tidak tersedia */ }
    if (!rows.length) for (const t of EXAMPLES[0].rows) rows.push(newRow(t));
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STORE, JSON.stringify(rows.map(({ text, color, hidden, min, max, tmin, tmax }) => ({ text, color, hidden, min, max, tmin, tmax }))));
      } catch { /* abaikan */ }
    }, 300);
  }

  function refresh() {
    items = analyze();
    if (sel >= rows.length) sel = -1;
    renderExtras();
    graph.set(items, sel);
    save();
  }

  function rowEl(id) { return $(`#gx-list [data-id="${id}"]`); }

  function renderList(focusId) {
    const list = $('#gx-list');
    list.innerHTML = '';
    rows.forEach((row) => {
      const li = document.createElement('li');
      li.className = 'gx-row';
      li.dataset.id = row.id;
      li.style.setProperty('--c', row.color);
      li.innerHTML = `
        <button type="button" class="gx-swatch" aria-pressed="${!row.hidden}" title="Tampilkan / sembunyikan"><span></span></button>
        <div class="gx-main">
          <input class="gx-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Ekspresi" placeholder="ketik persamaan, misal y = 2x + 1">
          <div class="gx-extra"></div>
        </div>
        <button type="button" class="gx-del" aria-label="Hapus baris"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
      const inp = $('.gx-input', li);
      inp.value = row.text;
      li.classList.toggle('is-hidden', row.hidden);
      li.classList.toggle('is-sel', rows.indexOf(row) === sel);
      inp.addEventListener('input', () => {
        row.text = inp.value;
        row.typing = Date.now();
        clearTimeout(errTimer);
        errTimer = setTimeout(renderExtras, 700);
        refresh();
      });
      inp.addEventListener('focus', () => { lastInput = inp; select(rows.indexOf(row)); });
      inp.addEventListener('keydown', (e) => onKey(e, row, inp));
      $('.gx-swatch', li).addEventListener('click', () => {
        row.hidden = !row.hidden;
        li.classList.toggle('is-hidden', row.hidden);
        $('.gx-swatch', li).setAttribute('aria-pressed', String(!row.hidden));
        refresh();
      });
      $('.gx-del', li).addEventListener('click', () => removeRow(row));
      list.appendChild(li);
      row.sig = null;
    });
    renderExtras();
    if (focusId) {
      const el = rowEl(focusId);
      if (el) $('.gx-input', el).focus();
    }
  }

  function onKey(e, row, inp) {
    const i = rows.indexOf(row);
    if (e.key === 'Enter') {
      e.preventDefault();
      const r = newRow('');
      rows.splice(i + 1, 0, r);
      renderList(r.id);
      refresh();
    } else if (e.key === 'Backspace' && !inp.value && rows.length > 1) {
      e.preventDefault();
      const prev = rows[Math.max(0, i - 1)] === row ? rows[1] : rows[Math.max(0, i - 1)];
      rows.splice(i, 1);
      renderList(prev.id);
      refresh();
    } else if (e.key === 'ArrowUp' && i > 0) {
      e.preventDefault();
      $('.gx-input', rowEl(rows[i - 1].id)).focus();
    } else if (e.key === 'ArrowDown' && i < rows.length - 1) {
      e.preventDefault();
      $('.gx-input', rowEl(rows[i + 1].id)).focus();
    }
  }

  function removeRow(row) {
    const i = rows.indexOf(row);
    rows.splice(i, 1);
    if (!rows.length) rows.push(newRow(''));
    if (sel === i) sel = -1; else if (sel > i) sel--;
    renderList();
    refresh();
  }

  function addRow(text = '', focus = true) {
    // pakai baris kosong terakhir jika ada
    const last = rows[rows.length - 1];
    let r;
    if (last && !last.text.trim()) { r = last; r.text = text; } else { r = newRow(text); rows.push(r); }
    renderList(focus ? r.id : null);
    refresh();
    return r;
  }

  function select(i) {
    if (sel === i) return;
    sel = i;
    for (const li of document.querySelectorAll('#gx-list .gx-row')) li.classList.toggle('is-sel', rows[sel]?.id === Number(li.dataset.id));
    graph.set(items, sel);
  }

  // Bagian bawah tiap baris: slider, nilai, pesan salah, rentang t
  function renderExtras() {
    for (const it of items) {
      const li = rowEl(it.row.id);
      if (!li) continue;
      const box = $('.gx-extra', li);
      const typing = Date.now() - (it.row.typing || 0) < 650;
      let sig;
      if (it.kind === 'param' && it.slider) sig = 'slider:' + it.name;
      else if (it.kind === 'param') sig = 'pval';
      else if (it.kind === 'value') sig = 'value';
      else if (it.kind === 'parametric') sig = 'trange';
      else if (it.kind === 'error' && !typing) sig = 'err:' + it.err + (it.missing || []).join();
      else if (it.kind === 'error') sig = it.row.sig?.startsWith('err:') ? it.row.sig : 'none';
      else sig = 'none';
      li.classList.toggle('has-err', sig.startsWith('err:'));
      li.dataset.kind = it.kind;
      if (sig !== it.row.sig) {
        it.row.sig = sig;
        box.innerHTML = '';
        if (sig.startsWith('slider:')) buildSlider(box, it);
        else if (sig === 'pval' || sig === 'value') box.innerHTML = '<span class="gx-val"></span>';
        else if (sig === 'trange') buildRange(box, it.row);
        else if (sig.startsWith('err:')) {
          const p = document.createElement('p');
          p.className = 'gx-err';
          p.textContent = it.err;
          box.appendChild(p);
          const miss = (it.missing || []).filter((m) => /^[a-zA-Z]\w{0,5}$/.test(m) && !RESERVED.has(m));
          if (miss.length) {
            const wrap = document.createElement('div');
            wrap.className = 'gx-suggest';
            wrap.innerHTML = '<span>Buat slider:</span>';
            for (const m of miss) {
              const b = document.createElement('button');
              b.type = 'button';
              b.className = 'chip';
              b.textContent = m;
              b.addEventListener('click', () => {
                const i = rows.indexOf(it.row);
                rows.splice(i + 1, 0, newRow(`${m} = 1`));
                renderList();
                refresh();
              });
              wrap.appendChild(b);
            }
            if (miss.length > 1) {
              const all = document.createElement('button');
              all.type = 'button';
              all.className = 'chip';
              all.textContent = 'semua';
              all.addEventListener('click', () => {
                const i = rows.indexOf(it.row);
                rows.splice(i + 1, 0, ...miss.map((m) => newRow(`${m} = 1`)));
                renderList();
                refresh();
              });
              wrap.appendChild(all);
            }
            box.appendChild(wrap);
          }
        }
      }
      // nilai yang berubah tiap ketikan
      if (sig === 'pval' || sig === 'value') {
        let v = NaN;
        try { v = sig === 'pval' ? it.value : it.fn(); } catch { /* NaN */ }
        $('.gx-val', box).textContent = '= ' + fmt(v, 6);
      } else if (sig.startsWith('slider:')) syncSlider(box, it.row, it.value);
    }
  }

  function buildSlider(box, it) {
    const row = it.row;
    box.innerHTML = `
      <div class="gx-slider">
        <button type="button" class="gx-play" aria-label="Putar animasi ${it.name}"></button>
        <input class="gx-lim" data-k="min" inputmode="decimal" aria-label="Batas bawah ${it.name}">
        <input type="range" class="gx-range" step="any" aria-label="Nilai ${it.name}">
        <input class="gx-lim" data-k="max" inputmode="decimal" aria-label="Batas atas ${it.name}">
      </div>`;
    const range = $('.gx-range', box);
    range.addEventListener('input', () => setParam(it.name, Number(range.value)));
    for (const lim of box.querySelectorAll('.gx-lim')) {
      lim.addEventListener('change', () => {
        const v = Number(lim.value.replace(',', '.'));
        if (!Number.isFinite(v)) { syncSlider(box, row, P[it.name]); return; }
        row[lim.dataset.k] = v;
        if (row.max <= row.min) { if (lim.dataset.k === 'min') row.max = v + 1; else row.min = v - 1; }
        syncSlider(box, row, P[it.name]);
        save();
      });
    }
    const play = $('.gx-play', box);
    play.addEventListener('click', () => {
      row.playing = !row.playing;
      row.dir = row.dir || 1;
      syncSlider(box, row, P[it.name]);
      if (row.playing) startAnim();
    });
  }
  function syncSlider(box, row, v) {
    const range = $('.gx-range', box);
    if (!range) return;
    range.min = row.min;
    range.max = row.max;
    if (document.activeElement !== range) range.value = v;
    for (const lim of box.querySelectorAll('.gx-lim')) if (document.activeElement !== lim) lim.value = row[lim.dataset.k];
    const play = $('.gx-play', box);
    play.classList.toggle('on', !!row.playing);
    play.setAttribute('aria-pressed', String(!!row.playing));
  }
  function buildRange(box, row) {
    box.innerHTML = `
      <div class="gx-trange">
        <input class="gx-lim" data-k="tmin" aria-label="t dari">
        <span>≤ t ≤</span>
        <input class="gx-lim" data-k="tmax" aria-label="t sampai">
      </div>`;
    for (const lim of box.querySelectorAll('.gx-lim')) {
      lim.value = row[lim.dataset.k];
      lim.addEventListener('input', () => { row[lim.dataset.k] = lim.value; refresh(); });
    }
  }

  // Ubah nilai parameter dari slider/titik seret tanpa mengurai ulang semua baris
  function setParam(name, v) {
    const it = paramOrder.find((p) => p.name === name);
    if (!it || !Number.isFinite(v)) return;
    const row = it.row;
    const range = row.max - row.min;
    const txt = plainNum(v, range);
    row.text = `${name} = ${txt}`;
    const li = rowEl(row.id);
    if (li) $('.gx-input', li).value = row.text;
    if (v > row.max) row.max = Math.ceil(v);
    if (v < row.min) row.min = Math.floor(v);
    P[name] = Number(txt);
    it.value = P[name];
    for (const p of paramOrder) {
      if (p.slider) continue;
      try { P[p.name] = p.fn(); } catch { P[p.name] = NaN; }
      p.value = P[p.name];
    }
    for (const x of items) if (x.kind === 'parametric') x.range = paramRange(x.row);
    renderExtras();
    graph.request();
    save();
  }

  function startAnim() {
    if (anim) return;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(64, now - last);
      last = now;
      const on = document.body.dataset.view === 'graph' ? paramOrder.filter((p) => p.slider && p.row.playing) : [];
      if (!on.length) { anim = 0; return; }
      for (const p of on) {
        const r = p.row;
        let v = P[p.name] + (r.dir || 1) * ((r.max - r.min) * dt) / 5000;
        if (v >= r.max) { v = r.max; r.dir = -1; }
        if (v <= r.min) { v = r.min; r.dir = 1; }
        setParam(p.name, v);
        // simpan presisi penuh supaya animasi halus walau teks dibulatkan
        P[p.name] = v;
        p.value = v;
      }
      anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  function insert(text) {
    const inp = lastInput && document.body.contains(lastInput) ? lastInput : $('#gx-list .gx-input');
    if (!inp) return;
    const s = inp.selectionStart ?? inp.value.length, e = inp.selectionEnd ?? s;
    inp.setRangeText(text, s, e, 'end');
    inp.dispatchEvent(new Event('input'));
    inp.focus();
  }

  function loadExample(ex) {
    for (const r of rows) r.playing = false;
    rows = [];
    for (const t of ex.rows) rows.push(newRow(t));
    rows.push(newRow(''));
    sel = -1;
    renderList();
    refresh();
    graph.home();
  }

  function exportPng() {
    graph.fine = true;
    graph.draw();
    graph.c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = 'grafik.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  }

  function build() {
    graph = new Graph($('#gx-canvas'), {
      select: (i) => {
        select(i);
        // fokus pindah ke baris tanpa memunculkan keyboard di HP
        const li = i >= 0 && rowEl(rows[i].id);
        if (li) li.scrollIntoView({ block: 'nearest' });
      },
      param: setParam,
    });
    const keys = $('#gx-keys');
    for (const [label, text] of KEYS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gx-key';
      b.textContent = label;
      b.addEventListener('pointerdown', (e) => e.preventDefault());
      b.addEventListener('click', () => insert(text));
      keys.appendChild(b);
    }
    const exb = $('#gx-examples');
    for (const ex of EXAMPLES) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = ex.label;
      b.addEventListener('click', () => loadExample(ex));
      exb.appendChild(b);
    }
    $('#gx-add').addEventListener('click', () => addRow(''));
    $('#gx-clear').addEventListener('click', () => {
      for (const r of rows) r.playing = false;
      rows = [];
      rows.push(newRow(''));
      sel = -1;
      renderList(rows[0].id);
      refresh();
    });
    const stage = () => [graph.w / 2, graph.h / 2];
    $('#gx-in').addEventListener('click', () => graph.zoomAt(...stage(), 1.5));
    $('#gx-out').addEventListener('click', () => graph.zoomAt(...stage(), 1 / 1.5));
    $('#gx-home').addEventListener('click', () => graph.home());
    $('#gx-png').addEventListener('click', exportPng);
    built = true;
  }

  let loaded = false;
  async function open() {
    const status = $('#gx-status');
    if (!built) build();
    try {
      if (!window.math?.parse) { status.hidden = false; status.textContent = 'Menyiapkan mesin matematika…'; }
      await loadMath();
      status.hidden = true;
      if (!loaded) {
        loaded = true;
        loadRows();
        renderList();
        refresh();
      } else {
        graph.request();
        if (paramOrder.some((p) => p.row.playing)) startAnim();
      }
    } catch {
      status.hidden = false;
      status.textContent = 'Mesin matematika gagal dimuat. Kalkulator grafik butuh internet untuk memuat math.js pertama kali.';
    }
  }

  window.GraphTool = { open };
})();
