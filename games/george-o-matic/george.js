/* George's voice: letters to sounds, sounds to frames, frames to noise. No page code in here. */
const George = (() => {
  let D, WORDS, LTS, U, half = {};
  const VOW = new Set('aa ae ah ao aw ax ay eh er ey ih iy ow oy uh uw'.split(' '));
  const FUNC = new Set('the a an of to and in is it you that he was for on are with as his they at be this have from or had by but not what all were we when your can there which she do how their if will about them these so some her would him into has my than been who its our me i am us did shall should could may might must no nor'.split(' '));
  const ONSET = new Set('p t k b d g f v th dh s z sh hh ch jh m n l r w y|p l|p r|t r|t w|k l|k r|k w|b l|b r|d r|g l|g r|f l|f r|th r|sh r|s p|s t|s k|s m|s n|s l|s w|p y|k y|b y|f y|m y|hh y|v y|s p r|s p l|s t r|s k r|s k w'.split('|').flatMap((x, i) => i ? [x] : x.split(' ')));
  const LETTER = { a: 'ey1', b: 'b iy1', c: 's iy1', d: 'd iy1', e: 'iy1', f: 'eh1 f', g: 'jh iy1', h: 'ey1 ch', i: 'ay1', j: 'jh ey1', k: 'k ey1', l: 'eh1 l', m: 'eh1 m', n: 'eh1 n', o: 'ow1', p: 'p iy1', q: 'k y uw1', r: 'aa1 r', s: 'eh1 s', t: 't iy1', u: 'y uw1', v: 'v iy1', w: 'd ah1 b ax0 l y uw0', x: 'eh1 k s', y: 'w ay1', z: 'z iy1' };

  function load(json, voice, lts, words) {
    D = json; U = voice; LTS = new DataView(lts.buffer, lts.byteOffset, lts.byteLength);
    const dec = {}; [...D.code].forEach((c, i) => dec[c] = D.base[i]); WORDS = new Map();
    for (const l of words.split('\n')) { const k = l.indexOf(' '); WORDS.set(l.slice(0, k), l.slice(k + 1)); }
    WORDS.dec = dec; half = {};
    for (const k in D.units) { const [a, b] = k.split(' '); (half['L' + a] = half['L' + a] || []).push(k); (half['R' + b] = half['R' + b] || []).push(k); }
  }
  /* spelling to sounds, by rule, for any word at all */
  function rules(w) {
    const n = D.cw, pad = '0'.repeat(n - 1), b = pad + '#' + w + '#' + pad, out = [];
    for (let p = n; p < n + w.length; p++) {
      const fv = b.slice(p - n, p) + b.slice(p + 1, p + 1 + n) + '0'; let s = D.ltsIdx[b.charCodeAt(p) - 97]; if (s === undefined) continue;
      for (;;) { const o = s * 6, f = LTS.getUint8(o), v = LTS.getUint8(o + 1); if (f === 255) { const ph = D.ltsPh[v]; if (ph !== 'epsilon') out.push(...ph.split('-')); break; } s = LTS.getUint16(o + (fv.charCodeAt(f) === v ? 2 : 4), true); }
    }
    return out;
  }
  function wordSounds(w) {
    if (WORDS.has(w)) return (WORDS.get(w).match(/[A-Za-z][12]?/g) || []).map(x => WORDS.dec[x[0]] + (VOW.has(WORDS.dec[x[0]]) ? x[1] || '0' : ''));
    if (w.endsWith("'s")) { const r = wordSounds(w.slice(0, -2)); return [...r, /^(p|t|k|f|th)$/.test(r[r.length - 1]) ? 's' : 'z']; }
    return rules(w.replace(/[^a-z]/g, ''));
  }
  const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  function num(n) {
    if (n < 20) return ONES[n]; if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
    if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + num(n % 100) : '');
    for (const [v, s] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]) if (n >= v) return num(Math.floor(n / v)) + ' ' + s + (n % v ? ' ' + num(n % v) : '');
  }
  const numText = s => { const [a, b] = s.replace(/,/g, '').split('.'); return (a.length > 15 ? [...a].map(d => ONES[d]).join(' ') : num(+a || 0)) + (b ? ' point ' + [...b].map(d => ONES[d]).join(' ') : ''); };
  /* text to a list of {w:[words], end} */
  function phrases(text) {
    let t = ' ' + text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[\u2013\u2014]/g, ', ') + ' ';
    t = t.replace(/\$\s?(\d[\d,]*(?:\.\d+)?)/g, (_, n) => ' ' + numText(n) + (/^1$/.test(n) ? ' dollar ' : ' dollars ')).replace(/%/g, ' percent ').replace(/&/g, ' and ').replace(/\+/g, ' plus ').replace(/=/g, ' equals ').replace(/@/g, ' at ')
      .replace(/(\d+)(st|nd|rd|th)\b/gi, (_, n) => { const w = num(+n).split(' '), l = w.pop(), o = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' }; return ' ' + [...w, o[l] || (l.endsWith('y') ? l.slice(0, -1) + 'ieth' : l + 'th')].join(' ') + ' '; })
      .replace(/(\d{1,2}):(\d\d)/g, (_, h, m) => ' ' + num(+h) + ' ' + (+m ? (m[0] === '0' ? 'oh ' : '') + num(+m) : "o'clock") + ' ').replace(/\d[\d,]*(?:\.\d+)?/g, n => ' ' + numText(n) + ' ')
      .replace(/\b(mr|mrs|ms|dr|st)\./gi, (_, a) => ({ mr: 'mister', mrs: 'missis', ms: 'miz', dr: 'doctor', st: 'saint' })[a.toLowerCase()]);
    const out = []; let w = [];
    for (const m of t.matchAll(/([A-Za-z](?:[A-Za-z']*[A-Za-z])?)|([.!?;:\n]+)|([,()])/g)) {
      if (m[1]) { const x = m[1]; if (/^(UFO|USA|FBI|CIA|AI|UK|ID|VIP|IQ|EU|OMG|IRL|AFK)$/.test(x) || /^[A-Z]{2,5}$/.test(x) && !/[AEIOUY]/.test(x)) for (const c of x.toLowerCase()) w.push({ s: LETTER[c].split(' '), c: 1 }); else { const l = x.toLowerCase(); if (x.length === 1 && !'ai'.includes(l)) w.push({ s: LETTER[l].split(' '), c: 1 }); else w.push({ s: null, t: l, c: FUNC.has(l) ? 0 : 1 }); } }
      else if (w.length) { out.push({ w, end: m[2] ? (m[2].includes('?') ? '?' : '.') : ',' }); w = []; }
      if (w.length > 14) { out.push({ w, end: ',' }); w = []; }
    }
    if (w.length) out.push({ w, end: '.' });
    for (const p of out) { p.w.forEach(x => { if (!x.s) x.s = wordSounds(x.t); }); p.w = p.w.filter(x => x.s.length); p.w.forEach((x, i) => { if (x.t === 'the' && p.w[i + 1] && VOW.has(p.w[i + 1].s[0].replace(/\d/, ''))) x.s = ['dh', 'iy0']; }); }
    return out.filter(p => p.w.length);
  }
  /* sounds with timing and tune */
  function plan(ps) {
    const S = [{ p: 'pau', n: 24, pau: 1 }];
    ps.forEach((ph, pi) => {
      const L = [];
      for (const w of ph.w) {
        const s = w.s.map(x => ({ p: x.replace(/\d/, ''), st: /[12]$/.test(x) ? 1 : 0, c: w.c, syl: -1 })), v = s.map((x, i) => VOW.has(x.p) ? i : -1).filter(i => i >= 0);
        v.forEach((vi, k) => { let a = k ? v[k - 1] + 1 : 0; if (k) while (a < vi && !ONSET.has(s.slice(a, vi).map(x => x.p).join(' '))) a++; const z = k < v.length - 1 ? vi : s.length - 1; for (let i = a; i <= z; i++) s[i].syl = k; });
        for (let i = s.length - 1; i >= 0; i--) if (s[i].syl < 0) s[i].syl = i ? s[i - 1] ? s[i - 1].syl : 0 : 0;
        for (let i = 1; i < s.length; i++) if (s[i].syl < 0) s[i].syl = s[i - 1].syl;
        for (const x of s) { x.ss = s.some(y => y.syl === x.syl && y.st) ? 1 : 0; x.word = w; } L.push(...s);
      }
      const lastW = ph.w[ph.w.length - 1], lastS = L[L.length - 1].syl;
      L.forEach((x, i) => {
        const a = L[i - 1], b = L[i + 1], cons = y => y && !VOW.has(y.p) ? 1 : 0, f = [1, x.ss, x.c, x.ss * x.c, x.word === lastW && x.syl === lastS ? 1 : 0, b ? 0 : 1, a ? 0 : 1, cons(a), cons(b)];
        x.d = Math.exp(D.dur[x.p].reduce((s, w, k) => s + w * f[k], 0));
      });
      const V = L.filter(x => VOW.has(x.p)), n = V.length, q = ph.end === '?';
      V.forEach((x, j) => { const st = k => V[k] && V[k].ss && V[k].c ? 1 : 0, r = n > 1 ? j / (n - 1) : .5, e = j === n - 1 ? 1 : 0, last = q && pi === ps.length - 1 || q ? 1 : 0, f = [1, x.ss, st(j), st(j - 1), st(j + 1), r, r * r, j ? 0 : 1, e, e * st(j), j === n - 2 ? 1 : 0, 1 / n, last * e, last * r, st(j) * r]; x.f = [0, 1, 2].map(k => f.reduce((s, v, i) => s + v * D.f0[i][k], 0)); if (q && e) { x.f[1] += .12; x.f[2] += .3; } });
      for (const x of L) x.n = Math.max(4, Math.round(x.d / .005)); S.push(...L); S.push({ p: 'pau', pau: 1, n: ph.end === ',' ? 34 : pi < ps.length - 1 ? 62 : 30 });
    });
    return S;
  }
  const FR = 31, fr = (r, i, o, at) => { const b = (r[0] + i) * FR; for (let k = 0; k < 25; k++) o[at + k] = D.lo[k] + U[b + k] / 255 * (D.hi[k] - D.lo[k]); for (let k = 0; k < 5; k++) o[at + 25 + k] = U[b + 25 + k] / 31; o[at + 30] = U[b + 30]; };
  function unitsFor(a, b) { const u = D.units[a + ' ' + b]; if (u) return u.map(r => ({ L: r, R: r })); const l = half['L' + a], r = half['R' + b]; return [{ L: D.units[l[0]][0], R: D.units[r[0]][0] }]; }
  function dist(A, i, B, j) { let s = 0; const a = (A[0] + i) * FR, b = (B[0] + j) * FR; for (let k = 0; k < 25; k++) { const d = (U[a + k] - U[b + k]) / 255 * (D.hi[k] - D.lo[k]); s += d * d * (k ? 1 : .3); } return s; }
  function frames(S) {
    const J = []; for (let i = 0; i < S.length - 1; i++) J.push(unitsFor(S[i].p, S[i + 1].p));
    const C = J.map(u => u.map(() => [0, 0])); // best path through the choices
    for (let i = 0; i < J.length; i++) J[i].forEach((u, j) => { const own = .15 * Math.abs(Math.log((u.L[2]) / Math.max(2, S[i].n / 2))) + .15 * Math.abs(Math.log((u.R[1] - u.R[2]) / Math.max(2, S[i + 1].n / 2))); let b = 1e9, w = 0; if (i) J[i - 1].forEach((v, k) => { const c = C[i - 1][k][0] + dist(v.R, v.R[1] - 1, u.L, 0); if (c < b) { b = c; w = k; } }); else b = 0; C[i][j] = [b + own, w]; });
    const pick = []; let j = 0; C[C.length - 1].forEach((c, k) => { if (c[0] < C[C.length - 1][j][0]) j = k; }); for (let i = J.length - 1; i >= 0; i--) { pick[i] = J[i][j]; j = C[i][j][1]; }
    const N = S.reduce((s, x) => s + x.n, 0), F = new Float32Array(N * FR), A = new Float32Array(FR), B = new Float32Array(FR); let t = 0;
    const copy = (r, a, z, n, at) => { for (let i = 0; i < n; i++) { const x = n > 1 ? a + (z - a) * i / (n - 1) : (a + z) / 2, k = Math.min(z, Math.floor(x)), f = x - k; fr(r, k, A, 0); fr(r, Math.min(z, k + 1), B, 0); for (let c = 0; c < FR; c++) F[(at + i) * FR + c] = c === 30 ? (f < .5 ? A[c] : B[c]) : A[c] + (B[c] - A[c]) * f; } };
    S.forEach((x, i) => { x.t = t; const h = x.n >> 1; if (i) copy(pick[i - 1].R, pick[i - 1].R[2], pick[i - 1].R[1] - 1, i < S.length - 1 ? h : x.n, t); if (i < S.length - 1) copy(pick[i].L, 0, pick[i].L[2] - 1, i ? x.n - h : x.n, i ? t + h : t);
      if (i && i < S.length - 1) { const m = t + h, w = Math.min(h, x.n - h, 7); for (let c = 0; c < 30; c++) { const d = (F[m * FR + c] - F[(m - 1) * FR + c]) / 2; for (let k = 0; k < w; k++) { const g = d * (1 - (k + .5) / w); F[(m + k) * FR + c] -= g; F[(m - 1 - k) * FR + c] += g; } } } t += x.n; });
    /* the tune: three points for each vowel, joined up */
    const P = []; for (const x of S) if (x.f) P.push([x.t + x.n * .1, x.f[0]], [x.t + x.n * .5, x.f[1]], [x.t + x.n * .92, x.f[2]]); const f0 = new Float32Array(N); let k = 0;
    if (P.length) for (let i = 0; i < N; i++) { while (k < P.length - 1 && P[k + 1][0] <= i) k++; const a = P[k], b = P[k + 1]; f0[i] = Math.exp(!b || i <= a[0] ? a[1] : a[1] + (b[1] - a[1]) * (i - a[0]) / (b[0] - a[0])); } else f0.fill(125);
    for (let q = 0; q < 2; q++) for (let i = 2; i < N - 2; i++) f0[i] = (f0[i - 2] + f0[i - 1] + f0[i] + f0[i + 1] + f0[i + 2]) / 5;
    return { F, f0, N };
  }
  /* ---- frames to sound ---- */
  const NF = 1024, BINS = NF / 2 + 1; let CT, ST, BAND, cosT, sinT, rev;
  function init() { if (CT) return; CT = new Float32Array(BINS * 25); ST = new Float32Array(BINS * 25); BAND = new Uint8Array(BINS); for (let b = 0; b < BINS; b++) { const w = Math.PI * b / (BINS - 1), be = w + 2 * Math.atan(.42 * Math.sin(w) / (1 - .42 * Math.cos(w))); for (let m = 0; m < 25; m++) { CT[b * 25 + m] = Math.cos(m * be); ST[b * 25 + m] = -Math.sin(m * be); } const hz = b / (BINS - 1) * 8000; BAND[b] = hz < 1000 ? 0 : hz < 2000 ? 1 : hz < 4000 ? 2 : hz < 6000 ? 3 : 4; } cosT = new Float64Array(NF / 2); sinT = new Float64Array(NF / 2); for (let i = 0; i < NF / 2; i++) { cosT[i] = Math.cos(2 * Math.PI * i / NF); sinT[i] = Math.sin(2 * Math.PI * i / NF); } rev = new Uint16Array(NF); for (let i = 0; i < NF; i++) { let r = 0; for (let b = 0; b < 10; b++) if (i >> b & 1) r |= 1 << (9 - b); rev[i] = r; } }
  function fft(re, im, inv) { for (let i = 0; i < NF; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let s = 2; s <= NF; s <<= 1) { const h = s >> 1, q = NF / s; for (let i = 0; i < NF; i += s) for (let j = 0, k = 0; j < h; j++, k += q) { const c = cosT[k], d = inv ? sinT[k] : -sinT[k], a = i + j, b = a + h, x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } } if (inv) for (let i = 0; i < NF; i++) { re[i] /= NF; im[i] /= NF; } }
  function voice(F, f0, N) {
    init(); const HOP = 80, len = N * HOP + NF, y = new Float32Array(len), re = new Float64Array(NF), im = new Float64Array(NF), Hr = new Float64Array(BINS), Hi = new Float64Array(BINS), c = new Float64Array(30); let seed = 7; const rnd = () => { let s = 0; for (let i = 0; i < 6; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; s += seed / 4294967296; } return (s - 3) * 1.41; };
    const spec = x => { const i = Math.max(0, Math.min(N - 1, Math.floor(x))), j = Math.min(N - 1, i + 1), f = Math.min(1, Math.max(0, x - i)); for (let k = 0; k < 30; k++) c[k] = F[i * FR + k] * (1 - f) + F[j * FR + k] * f; for (let b = 0; b < BINS; b++) { let r = 0, s = 0; const o = b * 25; for (let m = 0; m < 25; m++) { r += c[m] * CT[o + m]; s += c[m] * ST[o + m]; } const g = Math.exp(r); Hr[b] = g * Math.cos(s); Hi[b] = g * Math.sin(s); } return i; };
    const add = at => { for (let b = 1; b < BINS - 1; b++) { re[NF - b] = re[b]; im[NF - b] = -im[b]; } im[0] = im[NF / 2] = 0; fft(re, im, 1); for (let i = 0; i < NF && at + i < len; i++) if (at + i >= 0) y[at + i] += re[i]; };
    let p = 0; while (p < N * HOP) { const i = Math.min(N - 1, Math.floor(p / HOP)); if (F[i * FR + 30] < .5) { p += 8; continue; } const T = 16000 / f0[i]; spec(p / HOP); const g = Math.sqrt(T), fr_ = p - Math.floor(p); for (let b = 0; b < BINS; b++) { const s = c[25 + BAND[b]] * g, a = -2 * Math.PI * b * fr_ / NF, u = Math.cos(a), v = Math.sin(a); re[b] = s * (Hr[b] * u - Hi[b] * v); im[b] = s * (Hr[b] * v + Hi[b] * u); } add(Math.floor(p)); p += T; }
    const ns = new Float32Array(N * HOP + 2 * HOP); for (let i = 0; i < ns.length; i++) ns[i] = rnd();
    const xr = new Float64Array(NF), xi = new Float64Array(NF); for (let i = 0; i < N; i++) { xr.fill(0); xi.fill(0); for (let k = 0; k < 2 * HOP; k++) xr[k] = ns[i * HOP + k] * (.5 - .5 * Math.cos(Math.PI * (k + .5) / HOP)); fft(xr, xi, 0); spec(i); const v = F[i * FR + 30] >= .5; for (let b = 0; b < BINS; b++) { const s = v ? .5 * (1 - c[25 + BAND[b]]) : .8; re[b] = s * (xr[b] * Hr[b] - xi[b] * Hi[b]); im[b] = s * (xr[b] * Hi[b] + xi[b] * Hr[b]); } add(i * HOP - HOP); }
    return y.subarray(0, N * HOP);
  }
  /* ---- the film's sound desk ---- */
  function biquad(x, sr, type, f, q = .7071) { const w = 2 * Math.PI * f / sr, C = Math.cos(w), al = Math.sin(w) / (2 * q); let b0, b1, b2; if (type === 'lp') { b0 = b2 = (1 - C) / 2; b1 = 1 - C; } else if (type === 'hp') { b0 = b2 = (1 + C) / 2; b1 = -1 - C; } else { b0 = al; b1 = 0; b2 = -al; } const a0 = 1 + al, a1 = -2 * C, a2 = 1 - al, y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
  function resample(x, step) { const n = Math.floor(x.length / step), y = new Float32Array(n), W = 16, cut = Math.min(1, 1 / step); for (let i = 0; i < n; i++) { const p = i * step, k0 = Math.floor(p); let s = 0; for (let k = k0 - W + 1; k <= k0 + W; k++) { if (k < 0 || k >= x.length) continue; const d = p - k, a = Math.PI * d * cut; s += x[k] * (Math.abs(d) < 1e-7 ? cut : Math.sin(a) / (Math.PI * d)) * (.5 + .5 * Math.cos(Math.PI * d / W)); } y[i] = s; } return y; }
  const SR = 44100, KIND = { george: { p: 1.10, sp: 1 }, big: { p: .66, sp: .92 } };
  /* text in, finished sound out: {pcm, sr, mouth} */
  function say(text, kind = 'george') {
    const K = KIND[kind], ps = phrases(text.replace(/\bok\b/gi, 'okay').replace(/\blol\b/gi, 'lawl')); if (!ps.length) return null; const S = plan(ps); for (const x of S) x.n = Math.max(4, Math.round(x.n * K.p / K.sp));
    const { F, f0, N } = frames(S); let x = resample(voice(F, f0, N), 16000 * K.p / SR); x = biquad(x, SR, 'hp', 90);
    if (kind === 'big') { const lo = biquad(x, SR, 'lp', 220), d = Math.round(.018 * SR), y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) x[i] += lo[i]; for (let i = 0; i < x.length; i++) y[i] = x[i] + (i >= d ? .4 * x[i - d] : 0); x = y; } else { const a = biquad(x, SR, 'bp', 3870, 1.1); for (let i = 0; i < x.length; i++) x[i] += .35 * a[i]; }
    let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); let s = 0, n = 0; for (const v of x) if (Math.abs(v) > .05 * m) { s += v * v; n++; } const g = .17 / Math.sqrt(s / Math.max(1, n)) * (kind === 'big' ? 1.5 : 1.25); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * g) / 1.1;
    let i0 = 0, i1 = x.length - 1; while (i0 < i1 && Math.abs(x[i0]) < .02) i0++; while (i1 > i0 && Math.abs(x[i1]) < .02) i1--; x = x.slice(Math.max(0, i0 - 1300), Math.min(x.length, i1 + 5300));
    const f = 440; for (let i = 0; i < f; i++) { x[i] *= i / f; x[x.length - 1 - i] *= i / f; }
    const mouth = []; for (let i = 0; i < x.length; i += 735) { let e = 0; for (let k = i; k < Math.min(x.length, i + 735); k++) e += Math.abs(x[k]); mouth.push(Math.min(1, e / 735 * 6.3)); } return { pcm: x, sr: SR, mouth };
  }
  function wav(r) { const n = r.pcm.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), t = (o, s) => { for (let i = 0; i < 4; i++) v.setUint8(o + i, s.charCodeAt(i)); }; t(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); t(8, 'WAVE'); t(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, r.sr, true); v.setUint32(28, r.sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n * 2, true); for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, r.pcm[i])) * 32000, true); return b; }
  return { load, say, wav, _: { phrases, plan, frames, voice, rules, wordSounds } };
})();
if (typeof module !== 'undefined') module.exports = George;
/* Opens voice.json and gets George ready. */
George.open = async url => {
  const r = await fetch(url); if (!r.ok) throw new Error('voice ' + r.status); const v = await r.json(), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  George.load(v.info, un(v.sounds), un(v.rules), v.words);
};
/* When this file runs as a worker, it answers {id, text, kind} with the sound. */
if (typeof importScripts === 'function') {
  let ready; onmessage = async e => { const m = e.data; try { if (m.open) { ready = George.open(m.open); await ready; return postMessage({ ready: 1 }); } await ready; const r = George.say(m.text, m.kind); postMessage({ id: m.id, r }, r ? [r.pcm.buffer] : []); } catch (x) { postMessage({ id: m.id, error: String(x && x.message || x) }); } };
}
