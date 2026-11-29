'use strict';
// Kalkulator Pintar ala Photomath: jawaban, langkah penyelesaian, dan grafik.
// Mesin: math.js (parsing, evaluasi, turunan, rationalize). Tampilan rumus: KaTeX.

(function () {
  const $ = (s) => document.querySelector(s);
  const LIBS = {
    math: 'https://cdn.jsdelivr.net/npm/mathjs@12.4.2/lib/browser/math.js',
    katex: 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js',
    katexCss: 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css',
  };
  const HISTORY_KEY = 'toolsberguna-calc-history';
  const EXAMPLES = [
    '2x + 5 = 13',
    'x^2 - 5x + 6 = 0',
    '(3 + 4) × 2^3 - 10 ÷ 4',
    '3/4 + 5/6',
    'x^2 + 2x + 5 = 0',
    '√144 + 3^2',
    'sin(x) = 0.5',
    'x^3 - 6x^2 + 11x - 6',
  ];
  const KEYS = [
    ['7', '8', '9', '÷', '(', ')'],
    ['4', '5', '6', '×', 'x', '^'],
    ['1', '2', '3', '−', '√', 'π'],
    ['0', '.', '=', '+', 'x²', '|x|'],
    ['sin', 'cos', 'tan', 'log', 'ln', '⌫'],
  ];
  const INSERT = {
    '÷': '÷', '×': '×', '−': '-', '√': '√(', 'π': 'π', 'x²': '^2', '|x|': 'abs(',
    sin: 'sin(', cos: 'cos(', tan: 'tan(', log: 'log(', ln: 'ln(',
  };
  const coarse = matchMedia('(pointer: coarse)').matches;

  let ready = null;
  let built = false;
  let plot = null;
  let debounce = 0;

  // ---------- Pemuatan pustaka ----------
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error('Gagal memuat ' + src));
      document.head.appendChild(s);
    });
  }
  function loadLibs() {
    if (!ready) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = LIBS.katexCss;
      document.head.appendChild(l);
      ready = Promise.all([loadScript(LIBS.math), loadScript(LIBS.katex)]);
    }
    return ready;
  }

  // ---------- Util angka & TeX ----------
  const TEXOPT = { parenthesis: 'auto', implicit: 'hide' };
  const tex = (n) => n.toTex(TEXOPT);
  const clean = (v) => (Math.abs(v) < 1e-12 ? 0 : Number(v.toPrecision(12)));
  const approx = (v) => String(Number(clean(v).toFixed(6)));

  function fracOf(v) {
    if (!Number.isFinite(v) || Number.isInteger(v)) return null;
    try {
      const f = math.fraction(v);
      const n = Number(f.n), d = Number(f.d), s = Number(f.s);
      if (d > 1 && d <= 1000 && Math.abs((s * n) / d - v) < 1e-9) return { s, n, d };
    } catch { /* bukan pecahan sederhana */ }
    return null;
  }

  function numTex(v) {
    if (v && typeof v === 'object' && 're' in v) return complexTex(v.re, v.im);
    if (typeof v !== 'number') return String(v);
    v = clean(v);
    if (Number.isInteger(v)) return String(v);
    const f = fracOf(v);
    if (f) return (f.s < 0 ? '-' : '') + `\\frac{${f.n}}{${f.d}}`;
    return approx(v);
  }

  function complexTex(re, im) {
    re = clean(re); im = clean(im);
    if (im === 0) return numTex(re);
    const imAbs = Math.abs(im) === 1 ? '' : numTex(Math.abs(im));
    const imPart = `${imAbs}i`;
    if (re === 0) return (im < 0 ? '-' : '') + imPart;
    return `${numTex(re)} ${im < 0 ? '-' : '+'} ${imPart}`;
  }

  const isRational = (v) => Number.isInteger(clean(v)) || !!fracOf(v);

  function polyTex(c, v) {
    let out = '';
    for (let k = c.length - 1; k >= 0; k--) {
      const a = clean(c[k]);
      if (a === 0) continue;
      const abs = Math.abs(a);
      const coef = k > 0 && abs === 1 ? '' : numTex(abs);
      const pow = k === 0 ? '' : k === 1 ? v : `${v}^{${k}}`;
      const term = coef + pow;
      out += out ? ` ${a < 0 ? '-' : '+'} ${term}` : (a < 0 ? '-' : '') + term;
    }
    return out || '0';
  }

  // ---------- Parsing input ----------
  function prep(s) {
    return s
      .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/:/g, '/')
      .replace(/π/g, 'pi').replace(/²/g, '^2').replace(/³/g, '^3')
      .replace(/√\s*\(/g, 'sqrt(').replace(/√\s*([\d.]+|[a-zA-Z]\w*)/g, 'sqrt($1)')
      .replace(/(\d),(\d)/g, '$1.$2')
      .replace(/\blog\(/g, 'log10(').replace(/\bln\(/g, 'log(');
  }

  const CONSTS = new Set(['pi', 'e', 'i', 'PI', 'E', 'tau', 'phi', 'Infinity']);

  function parseInput(raw) {
    const s = prep(raw.trim());
    if (!s) return null;
    const parts = s.split('=');
    if (parts.length > 2) throw new Error('Gunakan paling banyak satu tanda "=".');
    if (parts.length === 2 && (!parts[0].trim() || !parts[1].trim())) throw new Error('Lengkapi kedua ruas persamaan.');
    let lhs, rhs;
    try {
      lhs = math.parse(parts[0]);
      rhs = parts.length === 2 ? math.parse(parts[1]) : null;
    } catch (e) {
      const m = String(e.message);
      if (/end of expression/i.test(m)) throw new Error('Soal belum lengkap, sepertinya ada yang terpotong di akhir.');
      if (/Parenthesis \) expected/i.test(m)) throw new Error('Ada kurung buka "(" yang belum ditutup.');
      if (/Value expected|Unexpected operator/i.test(m)) throw new Error('Ada operator yang tidak pada tempatnya.');
      throw new Error('Ada penulisan yang belum dikenali. Periksa lagi simbol dan tanda kurungnya.');
    }
    const vars = new Set();
    for (const n of [lhs, rhs]) {
      if (!n) continue;
      n.traverse((c, path, parent) => {
        if (!c.isSymbolNode) return;
        if (parent && parent.isFunctionNode && path === 'fn') return;
        if (!CONSTS.has(c.name)) vars.add(c.name);
      });
    }
    return { lhs, rhs, vars: [...vars] };
  }

  // ---------- Langkah hitung aritmetika ----------
  function isNegOf(n, test) { return n.isOperatorNode && n.fn === 'unaryMinus' && test(n.args[0]); }
  function gcd(a, b) { return b ? gcd(b, a % b) : Math.abs(a); }
  function isFracNode(n) {
    if (!(n.isOperatorNode && n.fn === 'divide')) return false;
    const [a, b] = n.args;
    if (!a.isConstantNode || !b.isConstantNode) return false;
    const x = Number(a.value), y = Number(b.value);
    return Number.isInteger(x) && Number.isInteger(y) && y > 1 && gcd(x, y) === 1;
  }
  function isSimpleNum(n) { return n.isConstantNode || isFracNode(n); }
  function isNumLike(n) {
    return isSimpleNum(n) || isNegOf(n, isSimpleNum) ||
      (n.isSymbolNode && CONSTS.has(n.name)) ||
      (n.isParenthesisNode && isNumLike(n.content));
  }

  function mkNum(v) {
    v = clean(v);
    const abs = Math.abs(v);
    let node;
    const f = fracOf(abs);
    if (Number.isInteger(abs)) node = new math.ConstantNode(abs);
    else if (f) node = new math.OperatorNode('/', 'divide', [new math.ConstantNode(f.n), new math.ConstantNode(f.d)]);
    else node = new math.ConstantNode(Number(abs.toPrecision(10)));
    return v < 0 ? new math.OperatorNode('-', 'unaryMinus', [node]) : node;
  }

  const OP_TEXT = {
    add: 'Jumlahkan', subtract: 'Kurangkan', multiply: 'Kalikan', divide: 'Bagi', pow: 'Hitung pangkat',
    mod: 'Hitung sisa bagi', unaryMinus: 'Negasikan', factorial: 'Hitung faktorial',
  };
  const FN_TEXT = {
    sqrt: 'Hitung akar kuadrat', sin: 'Hitung sinus', cos: 'Hitung kosinus', tan: 'Hitung tangen',
    log: 'Hitung logaritma natural', log10: 'Hitung logaritma basis 10', abs: 'Hitung nilai mutlak',
    exp: 'Hitung eksponen', cbrt: 'Hitung akar pangkat tiga',
  };

  function solveArithmetic(node) {
    const steps = [{ text: 'Soal', tex: tex(node) }];
    let cur = node;
    for (let guard = 0; guard < 60; guard++) {
      let changed = false;
      let desc = '';
      const next = cur.transform((n) => {
        if (changed) return n;
        const isOp = n.isOperatorNode && !isNumLike(n);
        if ((isOp || n.isFunctionNode) && n.args.every(isNumLike)) {
          let val;
          try { val = n.evaluate(); } catch { return n; }
          if (typeof val !== 'number' || !Number.isFinite(val)) return n;
          changed = true;
          const args = n.args.map((a) => tex(a));
          if (n.isOperatorNode) {
            desc = `${OP_TEXT[n.fn] || 'Hitung'}: $${args.join(n.fn === 'pow' ? '^' : ` ${n.op === '*' ? '\\times' : n.op} `)}$`;
            if (n.fn === 'unaryMinus') desc = `Negasikan $${args[0]}$`;
          } else {
            desc = `${FN_TEXT[n.name] || 'Hitung ' + n.name}: $${tex(n)}$`;
          }
          desc += ` $= ${numTex(val)}$`;
          return mkNum(val);
        }
        return n;
      });
      if (!changed) break;
      cur = next;
      steps.push({ text: desc, tex: tex(cur) });
    }
    const val = node.evaluate();
    if (typeof val === 'number' && !Number.isFinite(val)) {
      steps.push({ text: 'Ada pembagian dengan nol atau hasilnya tak hingga', tex: `${tex(node)} \\;\\text{tidak terdefinisi}` });
      return { title: 'Hasil perhitungan', answer: '\\text{Tidak terdefinisi}', alt: 'Bilangan tidak bisa dibagi dengan nol.', steps };
    }
    const alt = typeof val === 'number' && !Number.isInteger(clean(val)) ? `≈ ${approx(val)}` : '';
    if (steps.length === 1) steps.push({ text: 'Nilai', tex: `${tex(node)} = ${numTex(val)}` });
    return { title: 'Hasil perhitungan', answer: numTex(val), alt, steps };
  }

  // ---------- Akar numerik ----------
  function findRoots(f, a = -50, b = 50, N = 4000) {
    const roots = [];
    const push = (r) => {
      // Rapikan ke angka "bulat" terdekat (6 desimal) jika itu sama baiknya sebagai akar
      const snap = Math.round(r * 1e6) / 1e6;
      if (Math.abs(f(snap)) <= Math.abs(f(r)) * 1.0001 + 1e-12) r = snap;
      r = clean(Math.round(r * 1e9) / 1e9);
      if (!roots.some((x) => Math.abs(x - r) < 1e-6)) roots.push(r);
    };
    const h = (b - a) / N;
    let xp = NaN, yp = NaN;
    let x0 = a, y0 = f(x0);
    for (let i = 1; i <= N && roots.length < 400; i++) {
      const x1 = a + i * h, y1 = f(x1);
      // Akar singgung (grafik menyentuh sumbu tanpa memotong): |f| minimum lokal yang mendekati 0
      if (Number.isFinite(yp) && Number.isFinite(y0) && Number.isFinite(y1) &&
          yp * y0 > 0 && y0 * y1 > 0 && Math.abs(y0) < Math.abs(yp) && Math.abs(y0) <= Math.abs(y1)) {
        let lo = xp, hi = x1;
        for (let k = 0; k < 80; k++) {
          const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
          if (Math.abs(f(m1)) < Math.abs(f(m2))) hi = m2; else lo = m1;
        }
        const r = (lo + hi) / 2;
        if (Math.abs(f(r)) < 1e-9) push(r);
      }
      xp = x0; yp = y0;
      if (Number.isFinite(y0) && Number.isFinite(y1)) {
        if (Math.abs(y0) < 1e-12) push(x0);
        else if (y0 * y1 < 0) {
          let lo = x0, hi = x1, flo = y0;
          for (let k = 0; k < 100; k++) {
            const mid = (lo + hi) / 2, fm = f(mid);
            if (!Number.isFinite(fm)) break;
            if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; }
          }
          const r = (lo + hi) / 2;
          if (Math.abs(f(r)) < 1e-6) push(r);
        }
      }
      x0 = x1; y0 = y1;
    }
    return roots.sort((p, q) => p - q);
  }

  // Ambil akar yang paling dekat ke nol (berguna untuk fungsi periodik seperti sin)
  const nearest = (roots, n = 8) => [...roots].sort((p, q) => Math.abs(p) - Math.abs(q)).slice(0, n).sort((p, q) => p - q);

  function polyCoeffs(node) {
    try {
      const r = math.rationalize(node, {}, true);
      if (r.denominator || r.variables.length !== 1 || !r.coefficients) return null;
      const c = r.coefficients.map((x) => clean(Number(x)));
      while (c.length > 1 && c[c.length - 1] === 0) c.pop();
      return c;
    } catch { return null; }
  }

  // a(x - r1)(x - r2)... jika semua akar rasional dan jumlahnya = derajat
  function factorTex(c, roots, v) {
    const deg = c.length - 1;
    if (deg < 2 || roots.length !== deg || !roots.every(isRational)) return null;
    const a = c[deg];
    const lead = a === 1 ? '' : a === -1 ? '-' : numTex(a);
    return lead + roots.map((r) => (r === 0 ? v : `\\left(${v} ${r < 0 ? '+' : '-'} ${numTex(Math.abs(r))}\\right)`)).join('');
  }

  const evalAt = (node, v) => (x) => {
    try { const r = node.evaluate({ [v]: x }); return typeof r === 'number' ? r : NaN; } catch { return NaN; }
  };

  // ---------- Persamaan ----------
  function solveEquation(lhs, rhs, v) {
    const steps = [{ text: 'Soal', tex: `${tex(lhs)} = ${tex(rhs)}` }];
    const rhsZero = rhs.isConstantNode && Number(rhs.value) === 0;
    const diff = rhsZero ? lhs : new math.OperatorNode('-', 'subtract', [lhs, new math.ParenthesisNode(rhs)]);
    if (!rhsZero) steps.push({ text: 'Pindahkan semua suku ke ruas kiri', tex: `${tex(diff)} = 0` });

    const fl = evalAt(lhs, v), fr = evalAt(rhs, v);
    const fd = (x) => fl(x) - fr(x);
    const graph = { fns: [{ f: fl, label: 'ruas kiri' }, { f: fr, label: 'ruas kanan' }], points: [] };

    const poly = polyCoeffs(diff);

    if (poly) {
      steps.push({ text: 'Sederhanakan', tex: `${polyTex(poly, v)} = 0` });
      const deg = poly.length - 1;

      if (deg === 0) {
        const ok = poly[0] === 0;
        steps.push({ text: ok ? 'Kedua ruas selalu sama' : 'Kedua ruas tidak pernah sama', tex: ok ? '0 = 0' : `${numTex(poly[0])} \\neq 0` });
        return { title: 'Penyelesaian', answer: ok ? `\\text{Semua nilai } ${v} \\text{ memenuhi}` : '\\text{Tidak ada penyelesaian}', alt: '', steps, graph };
      }

      if (deg === 1) {
        const [b, a] = poly;
        const x = -b / a;
        if (b !== 0) steps.push({ text: `${b > 0 ? 'Kurangi' : 'Tambahkan'} kedua ruas dengan $${numTex(Math.abs(b))}$`, tex: `${polyTex([0, a], v)} = ${numTex(-b)}` });
        if (a !== 1) steps.push({ text: `Bagi kedua ruas dengan $${numTex(a)}$`, tex: `${v} = \\frac{${numTex(-b)}}{${numTex(a)}}` });
        steps.push({ text: 'Hasil', tex: `${v} = ${numTex(x)}` });
        graph.points.push({ x, y: fl(x) });
        return { title: 'Penyelesaian', answer: `${v} = ${numTex(x)}`, alt: isRational(x) && !Number.isInteger(clean(x)) ? `≈ ${approx(x)}` : '', steps, graph };
      }

      if (deg === 2) {
        const [c, b, a] = poly;
        steps.push({ text: 'Bentuk umum $ax^2 + bx + c = 0$', tex: `a = ${numTex(a)},\\quad b = ${numTex(b)},\\quad c = ${numTex(c)}` });
        const D = clean(b * b - 4 * a * c);
        steps.push({ text: 'Hitung diskriminan', tex: `D = b^2 - 4ac = (${numTex(b)})^2 - 4 \\cdot (${numTex(a)}) \\cdot (${numTex(c)}) = ${numTex(D)}` });
        steps.push({
          text: D > 0 ? 'Karena $D > 0$, ada dua akar real berbeda. Pakai rumus ABC:' : D === 0 ? 'Karena $D = 0$, ada satu akar kembar. Pakai rumus ABC:' : 'Karena $D < 0$, akarnya bilangan kompleks. Pakai rumus ABC:',
          tex: `${v} = \\frac{-b \\pm \\sqrt{D}}{2a}`,
        });
        steps.push({ text: 'Substitusi nilai', tex: `${v} = \\frac{${numTex(-b)} \\pm \\sqrt{${numTex(D)}}}{${numTex(2 * a)}}` });

        if (D >= 0) {
          const s = Math.sqrt(D);
          const x1 = clean((-b + s) / (2 * a)), x2 = clean((-b - s) / (2 * a));
          const exact = isRational(x1) && isRational(x2);
          const eq = exact ? '=' : '\\approx';
          if (D === 0) {
            steps.push({ text: 'Hasil', tex: `${v} = ${numTex(x1)}` });
            if (exact) steps.push({ text: 'Bentuk faktor', tex: `${a === 1 ? '' : numTex(a)}\\left(${v} ${x1 < 0 ? '+' : '-'} ${numTex(Math.abs(x1))}\\right)^2 = 0` });
            graph.points.push({ x: x1, y: fl(x1) });
            return { title: 'Penyelesaian', answer: `${v} ${eq} ${numTex(x1)}`, alt: '', steps, graph };
          }
          steps.push({ text: 'Hitung kedua akar', tex: `${v}_1 ${eq} ${numTex(x1)},\\quad ${v}_2 ${eq} ${numTex(x2)}` });
          if (exact) {
            const fac = (r) => `\\left(${v} ${r < 0 ? '+' : '-'} ${numTex(Math.abs(r))}\\right)`;
            steps.push({ text: 'Bentuk faktor', tex: `${a === 1 ? '' : numTex(a)}${fac(x1)}${fac(x2)} = 0` });
          }
          graph.points.push({ x: x1, y: fl(x1) }, { x: x2, y: fl(x2) });
          return {
            title: 'Penyelesaian', answer: `${v}_1 ${eq} ${numTex(x1)},\\quad ${v}_2 ${eq} ${numTex(x2)}`,
            alt: exact ? '' : b === 0 ? `Bentuk eksak: ${v} = ±√${approx(-c / a)}` : `Bentuk eksak: ${v} = (${approx(-b)} ± √${approx(D)}) / ${approx(2 * a)}`, steps, graph,
          };
        }
        const re = -b / (2 * a), im = Math.sqrt(-D) / (2 * Math.abs(a));
        steps.push({ text: 'Karena $\\sqrt{-1} = i$', tex: `${v} = ${complexTex(re, im)} \\quad\\text{atau}\\quad ${v} = ${complexTex(re, -im)}` });
        return { title: 'Penyelesaian (kompleks)', answer: `${v} = ${numTex(re)} \\pm ${numTex(im)}i`, alt: 'Grafik tidak memotong sumbu, jadi tidak ada akar real.', steps, graph };
      }

      // Derajat 3 ke atas: akar real dicari secara numerik
      const lead = Math.abs(poly[deg]);
      const R = 1 + Math.max(...poly.slice(0, -1).map((c) => Math.abs(c) / lead));
      const roots = findRoots(fd, -R - 1, R + 1, 20000);
      steps.push({ text: `Persamaan berderajat ${deg}. Akar real dicari dengan metode numerik (bagi dua) pada rentang $[-${approx(R + 1)}, ${approx(R + 1)}]$`, tex: `f(${v}) = ${polyTex(poly, v)}` });
      const fac = factorTex(poly, roots, v);
      if (fac) steps.push({ text: 'Bentuk faktor', tex: `${fac} = 0` });
      return finishNumeric(roots, v, fl, steps, graph);
    }

    const roots = findRoots(fd);
    steps.push({ text: 'Bukan persamaan polinomial, jadi akar dicari secara numerik pada rentang $[-50, 50]$', tex: `f(${v}) = ${tex(diff)}` });
    return finishNumeric(roots, v, fl, steps, graph);
  }

  function finishNumeric(roots, v, fl, steps, graph) {
    if (!roots.length) {
      steps.push({ text: 'Tidak ditemukan akar real pada rentang itu', tex: '\\varnothing' });
      return { title: 'Penyelesaian', answer: '\\text{Tidak ada akar real ditemukan}', alt: '', steps, graph };
    }
    const shown = nearest(roots, 6);
    const list = shown.length === 1
      ? `${v} ${isRational(shown[0]) ? '=' : '\\approx'} ${numTex(shown[0])}`
      : shown.map((r, i) => `${v}_{${i + 1}} ${isRational(r) ? '=' : '\\approx'} ${numTex(r)}`).join(',\\quad ');
    steps.push({
      text: roots.length > shown.length
        ? `Ditemukan ${roots.length} akar real. Ditampilkan ${shown.length} yang paling dekat ke nol`
        : `Ditemukan ${roots.length} akar real`,
      tex: list,
    });
    graph.points.push(...shown.map((x) => ({ x, y: fl(x) })));
    return { title: 'Penyelesaian', answer: list, alt: roots.length > shown.length ? `dan ${roots.length - shown.length} akar lainnya pada rentang yang diperiksa` : '', steps, graph };
  }

  // ---------- Fungsi (ada variabel, tanpa "=") ----------
  function analyzeFunction(node, v) {
    const f = evalAt(node, v);
    const original = tex(node);
    const steps = [{ text: 'Fungsi', tex: `f(${v}) = ${original}` }];
    const poly = polyCoeffs(node);
    let shownTex = original;
    if (poly) {
      const pt = polyTex(poly, v);
      if (pt.replace(/\s/g, '') !== original.replace(/\s/g, '')) steps.push({ text: 'Bentuk baku polinomial', tex: `f(${v}) = ${pt}` });
      shownTex = pt;
    } else {
      try {
        const st = tex(math.simplify(node));
        if (st.length < original.length) { steps.push({ text: 'Bentuk sederhana', tex: `f(${v}) = ${st}` }); shownTex = st; }
      } catch { /* biarkan */ }
    }
    try {
      const dNode = math.derivative(node, v);
      const dPoly = polyCoeffs(dNode);
      steps.push({ text: 'Turunan pertama', tex: `f'(${v}) = ${dPoly ? polyTex(dPoly, v) : tex(math.simplify(dNode))}` });
    } catch { /* tidak bisa diturunkan */ }

    let roots;
    if (poly && poly.length > 1) {
      const lead = Math.abs(poly[poly.length - 1]) || 1;
      const R = 1 + Math.max(0, ...poly.slice(0, -1).map((c) => Math.abs(c) / lead));
      roots = findRoots(f, -R - 1, R + 1, 20000);
    } else {
      roots = findRoots(f);
    }
    const shown = nearest(roots, 6);
    const fac = poly ? factorTex(poly, roots, v) : null;
    if (fac) steps.push({ text: 'Bentuk faktor', tex: `f(${v}) = ${fac}` });
    steps.push(shown.length
      ? { text: `Titik potong dengan sumbu ${v} (saat $f(${v}) = 0$)`, tex: shown.map((r) => `${v} ${isRational(r) ? '=' : '\\approx'} ${numTex(r)}`).join(',\\quad ') }
      : { text: `Tidak memotong sumbu ${v} pada rentang yang diperiksa`, tex: '\\varnothing' });
    const y0 = f(0);
    if (Number.isFinite(y0)) steps.push({ text: 'Titik potong dengan sumbu y', tex: `f(0) = ${numTex(y0)}` });
    return {
      title: 'Analisis fungsi', answer: `f(${v}) = ${fac || shownTex}`, alt: 'Lihat langkah untuk turunan dan akar, serta grafiknya di bawah.',
      steps, graph: { fns: [{ f, label: `f(${v})` }], points: shown.map((x) => ({ x, y: 0 })) },
    };
  }

  function checkEquality(lhs, rhs) {
    const a = lhs.evaluate(), b = rhs.evaluate();
    const same = typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : math.equal(a, b);
    return {
      title: 'Pemeriksaan', answer: same ? '\\text{Benar}' : '\\text{Salah}', alt: '',
      steps: [
        { text: 'Hitung ruas kiri', tex: `${tex(lhs)} = ${numTex(a)}` },
        { text: 'Hitung ruas kanan', tex: `${tex(rhs)} = ${numTex(b)}` },
        { text: same ? 'Kedua ruas sama' : 'Kedua ruas berbeda', tex: same ? `${numTex(a)} = ${numTex(b)}` : `${numTex(a)} \\neq ${numTex(b)}` },
      ],
    };
  }

  function solve(raw) {
    const p = parseInput(raw);
    if (!p) return null;
    if (p.vars.length > 1) throw new Error(`Saat ini hanya mendukung satu variabel. Ditemukan: ${p.vars.join(', ')}.`);
    const v = p.vars[0];
    if (!p.rhs) return v ? analyzeFunction(p.lhs, v) : solveArithmetic(p.lhs);
    return v ? solveEquation(p.lhs, p.rhs, v) : checkEquality(p.lhs, p.rhs);
  }

  // ---------- Grafik ----------
  class Plot {
    constructor(canvas) {
      this.c = canvas;
      this.g = canvas.getContext('2d');
      this.ox = 0; this.oy = 0; this.scale = 40;
      this.fns = []; this.points = [];
      new ResizeObserver(() => this.draw()).observe(canvas);
      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const r = canvas.getBoundingClientRect();
        const mx = e.clientX - r.left, my = e.clientY - r.top;
        const [wx, wy] = this.toWorld(mx, my);
        this.scale = Math.min(4000, Math.max(1, this.scale * Math.exp(-e.deltaY * 0.0015)));
        this.ox = wx - (mx - r.width / 2) / this.scale;
        this.oy = wy + (my - r.height / 2) / this.scale;
        this.draw();
      }, { passive: false });
      let drag = null;
      canvas.addEventListener('pointerdown', (e) => {
        drag = { x: e.clientX, y: e.clientY, ox: this.ox, oy: this.oy };
        canvas.setPointerCapture(e.pointerId);
        canvas.classList.add('dragging');
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!drag) return;
        this.ox = drag.ox - (e.clientX - drag.x) / this.scale;
        this.oy = drag.oy + (e.clientY - drag.y) / this.scale;
        this.draw();
      });
      const end = () => { drag = null; canvas.classList.remove('dragging'); };
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
    }
    toWorld(px, py) {
      return [this.ox + (px - this.c.clientWidth / 2) / this.scale, this.oy - (py - this.c.clientHeight / 2) / this.scale];
    }
    toPx(x, y) {
      return [this.c.clientWidth / 2 + (x - this.ox) * this.scale, this.c.clientHeight / 2 - (y - this.oy) * this.scale];
    }
    set(fns, points) {
      this.fns = fns;
      this.points = points || [];
      const w = this.c.clientWidth || 600, h = this.c.clientHeight || 320;
      this.ox = 0; this.oy = 0; this.scale = 40;
      if (this.points.length) {
        const xs = this.points.map((p) => p.x);
        const lo = Math.min(...xs, -1), hi = Math.max(...xs, 1);
        this.ox = (lo + hi) / 2;
        this.scale = Math.max(2, Math.min(200, w / ((hi - lo) * 1.6 + 2)));
        const ys = this.points.map((p) => p.y).filter(Number.isFinite);
        if (ys.length) this.oy = (Math.min(...ys) + Math.max(...ys)) / 2;
      } else {
        const y = fns[0]?.f(0);
        if (Number.isFinite(y) && Math.abs(y) * this.scale > h / 2.5) this.oy = y;
      }
      this.draw();
    }
    draw() {
      const c = this.c, w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
        c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      }
      const g = this.g;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);

      const raw = 80 / this.scale;
      const p10 = Math.pow(10, Math.floor(Math.log10(raw)));
      const step = [1, 2, 5, 10].map((m) => m * p10).find((s) => s >= raw);
      const [xMin, yMax] = this.toWorld(0, 0);
      const [xMax, yMin] = this.toWorld(w, h);
      const [ax, ay] = this.toPx(0, 0);
      const fmt = (n) => String(Number(n.toPrecision(6)));

      g.font = '11px "IBM Plex Mono", ui-monospace, monospace';
      g.lineWidth = 1;
      for (let k = Math.ceil(xMin / step); k * step <= xMax; k++) {
        const x = k * step, [px] = this.toPx(x, 0);
        g.strokeStyle = 'rgba(23,22,20,0.08)';
        g.beginPath(); g.moveTo(px, 0); g.lineTo(px, h); g.stroke();
        if (k !== 0) {
          g.fillStyle = 'rgba(23,22,20,0.62)';
          g.fillText(fmt(x), px + 3, Math.min(h - 4, Math.max(12, ay + 13)));
        }
      }
      for (let k = Math.ceil(yMin / step); k * step <= yMax; k++) {
        const y = k * step, [, py] = this.toPx(0, y);
        g.strokeStyle = 'rgba(23,22,20,0.08)';
        g.beginPath(); g.moveTo(0, py); g.lineTo(w, py); g.stroke();
        if (k !== 0) {
          g.fillStyle = 'rgba(23,22,20,0.62)';
          g.fillText(fmt(y), Math.min(w - 30, Math.max(4, ax + 5)), py - 3);
        }
      }
      g.strokeStyle = '#171614';
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(0, ay); g.lineTo(w, ay); g.moveTo(ax, 0); g.lineTo(ax, h); g.stroke();

      const COLORS = ['#171614', '#2d5bd0'];
      this.fns.forEach((fn, i) => {
        const color = COLORS[i % COLORS.length];
        g.beginPath();
        let pen = false, prev = 0;
        for (let px = 0; px <= w; px++) {
          const [x] = this.toWorld(px, 0);
          const y = fn.f(x);
          if (!Number.isFinite(y)) { pen = false; continue; }
          let [, py] = this.toPx(x, y);
          py = Math.max(-1e5, Math.min(1e5, py));
          if (pen && Math.abs(py - prev) > h * 2) pen = false;
          if (!pen) { g.moveTo(px, py); pen = true; } else g.lineTo(px, py);
          prev = py;
        }
        g.strokeStyle = color;
        g.lineWidth = 2;
        g.stroke();
        g.fillStyle = color;
        g.fillRect(12, 10 + i * 16, 10, 2);
        g.fillText(fn.label, 28, 15 + i * 16);
      });

      for (const p of this.points) {
        if (!Number.isFinite(p.y)) continue;
        const [px, py] = this.toPx(p.x, p.y);
        g.beginPath();
        g.arc(px, py, 5.5, 0, Math.PI * 2);
        g.fillStyle = '#ff5a1f';
        g.fill();
        g.strokeStyle = '#171614';
        g.lineWidth = 1.5;
        g.stroke();
        g.fillStyle = '#171614';
        g.fillText(`(${fmt(p.x)}, ${fmt(p.y)})`, px + 9, py - 9);
      }
    }
  }

  // ---------- Tampilan ----------
  function renderTex(target, t, display = true) {
    try { katex.render(t, target, { throwOnError: false, displayMode: display }); } catch { target.textContent = t; }
  }

  // Teks penjelasan boleh berisi $...$ untuk rumus inline
  function renderMixed(target, text) {
    target.innerHTML = '';
    text.split(/(\$[^$]+\$)/).forEach((part) => {
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
        const span = document.createElement('span');
        renderTex(span, part.slice(1, -1), false);
        target.appendChild(span);
      } else if (part) {
        target.appendChild(document.createTextNode(part));
      }
    });
  }

  function showResult(res, raw) {
    const ans = $('#calc-answer');
    ans.className = 'answer has-result';
    ans.innerHTML = `<p class="kicker"></p><div class="ans-tex"></div><p class="ans-alt"></p>`;
    ans.querySelector('.kicker').textContent = res.title;
    renderTex(ans.querySelector('.ans-tex'), res.answer);
    ans.querySelector('.ans-alt').textContent = res.alt || '';

    const steps = $('#calc-steps');
    steps.innerHTML = '';
    if (res.steps?.length) {
      const head = document.createElement('div');
      head.className = 'steps-head';
      head.innerHTML = `<h3>Langkah penyelesaian</h3><span class="muted">${res.steps.length} langkah</span>`;
      steps.appendChild(head);
      res.steps.forEach((s, i) => {
        const item = document.createElement('div');
        item.className = 'step';
        item.style.setProperty('--i', i);
        item.innerHTML = `<span class="step-num">${i + 1}</span><div class="step-body"><p class="step-text"></p><div class="step-tex"></div></div>`;
        renderMixed(item.querySelector('.step-text'), s.text);
        renderTex(item.querySelector('.step-tex'), s.tex);
        steps.appendChild(item);
      });
    }

    const gw = $('#graph-wrap');
    if (res.graph) {
      gw.hidden = false;
      if (!plot) plot = new Plot($('#graph'));
      requestAnimationFrame(() => plot.set(res.graph.fns, res.graph.points));
    } else {
      gw.hidden = true;
    }
    addHistory(raw);
  }

  function showError(msg) {
    const ans = $('#calc-answer');
    ans.className = 'answer is-error';
    ans.innerHTML = '<p class="kicker">Soal belum bisa dibaca</p><p class="ans-err"></p><p class="ans-alt">Contoh penulisan: 2x + 5 = 13, x^2 - 4 = 0, sqrt(16) + 3</p>';
    ans.querySelector('.ans-err').textContent = msg;
    $('#calc-steps').innerHTML = '';
    $('#graph-wrap').hidden = true;
  }

  function runSolve() {
    const raw = $('#calc-input').value;
    if (!raw.trim()) return;
    try {
      const res = solve(raw);
      if (res) showResult(res, raw.trim());
    } catch (e) {
      showError(e.message || String(e));
    }
  }

  function livePreview() {
    const raw = $('#calc-input').value;
    const target = $('#calc-tex');
    if (!raw.trim()) { target.innerHTML = '<span class="placeholder">Ketik atau tekan tombol untuk menulis soal</span>'; return; }
    try {
      const p = parseInput(raw);
      renderTex(target, p.rhs ? `${tex(p.lhs)} = ${tex(p.rhs)}` : tex(p.lhs));
      target.classList.remove('invalid');
    } catch {
      target.classList.add('invalid');
    }
  }

  // ---------- Riwayat (disimpan di browser ini saja) ----------
  function readHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch { return []; }
  }
  function addHistory(raw) {
    const list = [raw, ...readHistory().filter((x) => x !== raw)].slice(0, 10);
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list)); } catch { /* abaikan */ }
    renderHistory();
  }
  function renderHistory() {
    const list = readHistory();
    const box = $('#calc-history');
    box.innerHTML = list.length ? '<h3>Riwayat</h3>' : '';
    const wrap = document.createElement('div');
    wrap.className = 'chip-row';
    for (const item of list) {
      const b = document.createElement('button');
      b.className = 'chip';
      b.textContent = item;
      b.addEventListener('click', () => { setInput(item); runSolve(); });
      wrap.appendChild(b);
    }
    box.appendChild(wrap);
  }

  // ---------- Input & keypad ----------
  function setInput(text) {
    const inp = $('#calc-input');
    inp.value = text;
    livePreview();
  }

  function insert(text) {
    const inp = $('#calc-input');
    const s = inp.selectionStart ?? inp.value.length;
    const e = inp.selectionEnd ?? s;
    inp.value = inp.value.slice(0, s) + text + inp.value.slice(e);
    const pos = s + text.length;
    if (!coarse) inp.focus();
    inp.setSelectionRange(pos, pos);
    livePreview();
  }

  function backspace() {
    const inp = $('#calc-input');
    const s = inp.selectionStart ?? inp.value.length;
    const e = inp.selectionEnd ?? s;
    if (s !== e) { inp.value = inp.value.slice(0, s) + inp.value.slice(e); inp.setSelectionRange(s, s); }
    else if (s > 0) { inp.value = inp.value.slice(0, s - 1) + inp.value.slice(s); inp.setSelectionRange(s - 1, s - 1); }
    if (!coarse) inp.focus();
    livePreview();
  }

  function build() {
    const pad = $('#keypad');
    for (const row of KEYS) {
      for (const k of row) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = k;
        b.className = 'key ' + (/^[0-9.]$/.test(k) ? 'num' : /^[a-z]{2,}|x²|\|x\||√$/.test(k) ? 'fn' : 'op');
        if (k === '⌫') { b.classList.add('danger'); b.setAttribute('aria-label', 'Hapus satu karakter'); }
        b.addEventListener('click', () => (k === '⌫' ? backspace() : insert(INSERT[k] ?? k)));
        pad.appendChild(b);
      }
    }
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'key op danger';
    clear.textContent = 'C';
    clear.setAttribute('aria-label', 'Hapus semua');
    clear.addEventListener('click', () => { setInput(''); if (!coarse) $('#calc-input').focus(); });
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'key solve';
    go.textContent = 'Selesaikan';
    go.addEventListener('click', runSolve);
    pad.append(clear, go);

    const ex = $('#calc-examples');
    for (const e of EXAMPLES) {
      const b = document.createElement('button');
      b.className = 'chip';
      b.textContent = e;
      b.addEventListener('click', () => { setInput(e); runSolve(); });
      ex.appendChild(b);
    }

    const inp = $('#calc-input');
    inp.addEventListener('input', () => { clearTimeout(debounce); debounce = setTimeout(livePreview, 120); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runSolve(); } });
    renderHistory();
    built = true;
  }

  async function open() {
    if (!built) build();
    const status = $('#calc-status');
    try {
      status.hidden = false;
      status.textContent = 'Menyiapkan mesin matematika…';
      await loadLibs();
      status.hidden = true;
      livePreview();
      if (!coarse) $('#calc-input').focus();
    } catch {
      status.textContent = 'Mesin matematika gagal dimuat. Kalkulator butuh internet untuk memuat math.js dan KaTeX pertama kali.';
    }
  }

  window.Calc = { open, solve: (raw) => { return ready.then(() => solve(raw)); } };
})();
