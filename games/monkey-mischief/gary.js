/* Gary's voice: letters to sounds, sounds to little recorded bits, bits to talking. No page code in here. */
const Gary = (() => {
  let D, WORDS, LTS, U, FRM, SZ, OFF;
  const VOW = new Set('aa ae ah ao aw ax ay eh er ey ih iy ow oy uh uw'.split(' '));
  const FUNC = new Set('the a an of to and in is it you that he was for on are with as his they at be this have from or had by but not what all were we when your can there which she do how their if will about them these so some her would him into has my than been who its our me i am us did shall should could may might must no nor'.split(' '));
  const ONSET = new Set('p t k b d g f v th dh s z sh hh ch jh m n l r w y|p l|p r|t r|t w|k l|k r|k w|b l|b r|d r|g l|g r|f l|f r|th r|sh r|s p|s t|s k|s m|s n|s l|s w|p y|k y|b y|f y|m y|hh y|v y|s p r|s p l|s t r|s k r|s k w'.split('|').flatMap((x, i) => i ? [x] : x.split(' ')));
  const LETTER = { a: 'ey1', b: 'b iy1', c: 's iy1', d: 'd iy1', e: 'iy1', f: 'eh1 f', g: 'jh iy1', h: 'ey1 ch', i: 'ay1', j: 'jh ey1', k: 'k ey1', l: 'eh1 l', m: 'eh1 m', n: 'eh1 n', o: 'ow1', p: 'p iy1', q: 'k y uw1', r: 'aa1 r', s: 'eh1 s', t: 't iy1', u: 'y uw1', v: 'v iy1', w: 'd ah1 b ax0 l y uw0', x: 'eh1 k s', y: 'w ay1', z: 'z iy1' };

  function load(json, voice, lts, words, fr, sz) {
    D = json; U = voice; FRM = new Uint16Array(fr.buffer, 0, fr.byteLength >> 1); SZ = new Uint16Array(sz.buffer, 0, sz.byteLength >> 1); OFF = new Uint32Array(SZ.length + 1); for (let i = 0; i < SZ.length; i++) OFF[i + 1] = OFF[i] + SZ[i]; LTS = new DataView(lts.buffer, lts.byteOffset, lts.byteLength);
    const dec = {}; [...D.code].forEach((c, i) => dec[c] = D.base[i]); WORDS = new Map();
    for (const l of words.split('\n')) { const k = l.indexOf(' '); WORDS.set(l.slice(0, k), l.slice(k + 1)); }
    WORDS.dec = dec;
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
  /* ---- tune: when each buzz of his throat happens ---- */
  function marks(S) {
    const P = []; let t = 0; for (const x of S) { x.t = t; if (x.f) P.push([t + x.n * .12, x.f[0]], [t + x.n * .5, x.f[1]], [t + x.n * .88, x.f[2]]); t += x.n; }
    const N = t, T = []; let k = 0, p = 0; while (p < N * 80) { const at = p / 80; while (k < P.length - 1 && P[k + 1][0] <= at) k++; const a = P[k], b = P[k + 1], f = !a ? 92 : Math.exp(!b || at <= a[0] ? a[1] : a[1] + (b[1] - a[1]) * (at - a[0]) / (b[0] - a[0])); p += 16000 / f; T.push(Math.round(p)); }
    return T;
  }
  /* ---- join up the recorded bits (each is half of one sound and half of the next) ---- */
  const ULAW = new Float32Array(256); for (let u = 0; u < 256; u++) { const v = ~u & 255, e = v >> 4 & 7, m = v & 15, s = [0, 132, 396, 924, 1980, 4092, 8316, 16764][e] + (m << (e + 3)); ULAW[u] = v & 128 ? -s : s; }
  function bits(S) {
    const out = []; let e0 = S[0].n * 80; /* the end of the first sound */
    for (let i = 0; i < S.length - 1; i++) { const a = S[i].p, b = S[i + 1].p, d = D.di[a + '-' + b], l = d || D.di[a + '-pau'] || D.di['pau-pau'], r = d || D.di['pau-' + b] || D.di['pau-pau'], e1 = e0 + S[i + 1].n * 80; out.push({ s: l[0], e: l[0] + l[1], end: e0 }, { s: r[0] + r[1], e: r[0] + r[1] + r[2], end: (e0 + e1) / 2 }); e0 = e1; }
    return out;
  }
  function voice(T, B) {
    const N = T[T.length - 1] + 400, y = new Float32Array(N + 16), c = new Float32Array(16); let o = 0, prev = 0, us = 0;
    for (const u of B) {
      let size = 0; for (let i = u.s; i < u.e; i++) size += SZ[i]; const m = size / Math.max(1, u.end - us); let x = 0;
      while (o < T.length && T[o] <= u.end) {
        let f = u.s, acc = 0; while (f < u.e - 1 && Math.abs(x - acc) > Math.abs(x - (acc + SZ[f]))) { acc += SZ[f]; f++; }
        const n = T[o] - prev, z = SZ[f], r = OFF[f], sh = Math.trunc((z - n) / 2); for (let k = 0; k < 16; k++) c[k] = FRM[f * 16 + k] / 65535 * D.rg + D.mn;
        for (let i = 0; i < n; i++) { const q = i + sh; let v = q >= 0 && q < z ? ULAW[U[r + q]] : 0; const at = prev + i + 16; for (let k = 0; k < 16; k++) v += c[k] * y[at - 1 - k]; y[at] = v; }
        x += n * m; prev = T[o]; o++;
      }
      us = u.end;
    }
    return y.subarray(16, 16 + prev);
  }
  /* ---- the film's sound desk ---- */
  function biquad(x, sr, type, f, q = .7071) { const w = 2 * Math.PI * f / sr, C = Math.cos(w), al = Math.sin(w) / (2 * q); let b0, b1, b2; if (type === 'lp') { b0 = b2 = (1 - C) / 2; b1 = 1 - C; } else if (type === 'hp') { b0 = b2 = (1 + C) / 2; b1 = -1 - C; } else { b0 = al; b1 = 0; b2 = -al; } const a0 = 1 + al, a1 = -2 * C, a2 = 1 - al, y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
  function resample(x, step) { const n = Math.floor(x.length / step), y = new Float32Array(n), W = 16, cut = Math.min(1, 1 / step); for (let i = 0; i < n; i++) { const p = i * step, k0 = Math.floor(p); let s = 0; for (let k = k0 - W + 1; k <= k0 + W; k++) { if (k < 0 || k >= x.length) continue; const d = p - k, a = Math.PI * d * cut; s += x[k] * (Math.abs(d) < 1e-7 ? cut : Math.sin(a) / (Math.PI * d)) * (.5 + .5 * Math.cos(Math.PI * d / W)); } y[i] = s; } return y; }
  const SR = 44100, KIND = { flock: [[1.36, 0, 1], [1.5, .035, .55], [1.2, .07, .6], [1.72, .11, .4], [1.04, .05, .5]] };
  /* text in, finished sound out: {pcm, sr, mouth} */
  /* Mr. Loam: a very big, slow, low voice, with a lower one hiding behind it, in a big empty factory */
  function loam(ps) { const a = one(ps, .8, 1.22), b = one(ps, .66, 1.22), n = a.length + SR, x = new Float32Array(n); for (let i = 0; i < a.length; i++) x[i] = a[i]; for (let i = 0; i < b.length && i + 500 < n; i++) x[i + 500] += b[i] * .32; const d = biquad(x, SR, 'lp', 1500), y = x.slice(); for (const [t, g] of [[.083, .2], [.157, .15], [.241, .11], [.367, .07]]) { const o = Math.round(t * SR); for (let i = o; i < n; i++) y[i] += d[i - o] * g; } return y; }
  function one(ps, p, slow = 1) { const S = plan(ps); for (const x of S) x.n = Math.max(4, Math.round(x.n * p * slow)); let x = resample(voice(marks(S), bits(S)), 16000 * p / SR); x = biquad(x, SR, 'hp', 90); const a = biquad(x, SR, 'bp', 3870, 1.1); for (let i = 0; i < x.length; i++) x[i] += .35 * a[i]; return x; }
  function say(text, kind = 'gary') {
    const ps = phrases(text.replace(/\bok\b/gi, 'okay').replace(/\blol\b/gi, 'lawl').replace(/\bcoo\b/gi, 'coo')); if (!ps.length) return null;
    let x; if (kind === 'gary') x = one(ps, 1.36); else if (kind === 'loam') x = loam(ps); else { const L = KIND.flock.map(([p, d, g]) => [one(ps, p), Math.round(d * SR), g]), n = Math.max(...L.map(l => l[0].length + l[1])); x = new Float32Array(n); for (const [q, d, g] of L) for (let i = 0; i < q.length; i++) x[i + d] += q[i] * g; }
    let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); let s = 0, n = 0; for (const v of x) if (Math.abs(v) > .05 * m) { s += v * v; n++; } const g = .17 / Math.sqrt(s / Math.max(1, n)) * 1.25; for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * g) / 1.1;
    let i0 = 0, i1 = x.length - 1; while (i0 < i1 && Math.abs(x[i0]) < .02) i0++; while (i1 > i0 && Math.abs(x[i1]) < .02) i1--; x = x.slice(Math.max(0, i0 - 1300), Math.min(x.length, i1 + 5300));
    const f = 440; for (let i = 0; i < f; i++) { x[i] *= i / f; x[x.length - 1 - i] *= i / f; }
    const mouth = []; for (let i = 0; i < x.length; i += 735) { let e = 0; for (let k = i; k < Math.min(x.length, i + 735); k++) e += Math.abs(x[k]); mouth.push(Math.min(1, e / 735 * 6.3)); } return { pcm: x, sr: SR, mouth };
  }
  function wav(r) { const n = r.pcm.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), t = (o, s) => { for (let i = 0; i < 4; i++) v.setUint8(o + i, s.charCodeAt(i)); }; t(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); t(8, 'WAVE'); t(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, r.sr, true); v.setUint32(28, r.sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n * 2, true); for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, r.pcm[i])) * 32000, true); return b; }
  return { load, say, wav, _: { phrases, plan, marks, bits, voice } };
})();
if (typeof module !== 'undefined') module.exports = Gary;
/* Opens voice.json and gets Gary ready. */
Gary.open = async url => {
  const r = await fetch(url); if (!r.ok) throw new Error('voice ' + r.status); const v = await r.json(), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  Gary.load(v.info, un(v.sounds), un(v.rules), v.words, un(v.frames), un(v.sizes));
};
/* When this file runs as a worker, it answers {id, text, kind} with the sound. */
if (typeof importScripts === 'function') {
  let ready; onmessage = async e => { const m = e.data; try { if (m.open) { ready = Gary.open(m.open); await ready; return postMessage({ ready: 1 }); } await ready; const r = Gary.say(m.text, m.kind); postMessage({ id: m.id, r }, r ? [r.pcm.buffer] : []); } catch (x) { postMessage({ id: m.id, error: String(x && x.message || x) }); } };
}
