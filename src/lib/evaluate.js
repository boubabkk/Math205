// Safe math-expression evaluator, exercise-bank parser and answer checker.
// Pure functions: no DOM, so they run in unit tests too.
export function evalExpr(src, xv) {
  let s = String(src).toLowerCase().replace(/\s+/g, '').replace(/π/g, 'pi').replace(/√(\d*\.?\d+|pi|e|x)/g, 'sqrt($1)').replace(/√/g, 'sqrt').replace(/θ/g, 'x').replace(/arcsin/g, 'asin').replace(/arccos/g, 'acos').replace(/arctan/g, 'atan').replace(/tan\^-1/g, 'atan').replace(/sin\^-1/g, 'asin').replace(/[\[{]/g, '(').replace(/[\]}]/g, ')');
  s = s.replace(/\+c$/, '');
  if (!s) return NaN;
  const tok = s.match(/\d*\.?\d+|asin|acos|atan|sqrt|sin|cos|tan|sec|csc|cot|exp|abs|ln|log|pi|e|x|[-+*/^()]/g);
  if (!tok || tok.join('') !== s) return NaN;
  const FNS = /^(asin|acos|atan|sqrt|sin|cos|tan|sec|csc|cot|exp|abs|ln|log)$/;
  const isVal = (t) => /^[\d.]/.test(t) || t === 'pi' || t === 'e' || t === 'x';
  for (let k = tok.length - 1; k > 0; k--) {
    const L = tok[k - 1], R = tok[k];
    if ((isVal(L) || L === ')') && (isVal(R) || R === '(' || FNS.test(R))) tok.splice(k, 0, '*');
  }
  let i = 0;
  const peek = () => tok[i], next = () => tok[i++];
  const FN = { ln: Math.log, log: Math.log10, sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, sec: (v) => 1 / Math.cos(v), csc: (v) => 1 / Math.sin(v), cot: (v) => 1 / Math.tan(v), exp: Math.exp, abs: Math.abs, asin: Math.asin, acos: Math.acos, atan: Math.atan };
  function prim() { const t = next(); if (t === undefined) throw 0; if (t === '(') { const v = add(); if (next() !== ')') throw 0; return v; } if (t === '-') return -pow(); if (t === '+') return pow(); if (t === 'pi') return Math.PI; if (t === 'e') return Math.E; if (t === 'x') { if (xv === undefined) throw 0; return xv; } if (FN[t]) { if (next() !== '(') throw 0; const v = add(); if (next() !== ')') throw 0; const r = FN[t](v); return peek() === '^' ? (next(), Math.pow(r, pow())) : r; } const v = parseFloat(t); if (isNaN(v)) throw 0; return v; }
  function pow() { const b = prim(); if (peek() === '^') { next(); return Math.pow(b, pow()); } return b; }
  function mul() { let v = pow(); while (peek() === '*' || peek() === '/') { const o = next(); const r = pow(); v = o === '*' ? v * r : v / r; } return v; }
  function add() { let v = mul(); while (peek() === '+' || peek() === '-') { const o = next(); const r = mul(); v = o === '+' ? v + r : v - r; } return v; }
  try { const v = add(); return i === tok.length ? v : NaN; } catch (e) { return NaN; }
}
export function parseBank(txt) {
  return txt.trim().split('\n').map((line, n) => {
    const f = line.split(' ~ ').map((x) => x.trim());
    const [sec, lvl, type, q, a, h, sol, chk] = f;
    const o = { id: sec + '-' + n, sec, lvl: +lvl, type: type.split(' ')[0], q, a, chk, hints: h.split(' || '), steps: sol.split(' || ').map((x) => { const k = x.indexOf('::'); return [x.slice(0, k).trim(), x.slice(k + 2).trim()]; }) };
    if (o.type === 'anti') o.range = type.split(' ')[1].split(',').map(Number);
    if (o.type === 'mc') { o.opts = a.split(';').map((x) => x.replace(/^\*/, '')); o.correct = a.split(';').find((x) => x.startsWith('*')).slice(1); }
    return o;
  });
}
export function checkAnswer(p, raw) {
  if (p.type === 'num') {
    if (p.a === 'inf') return /^\s*(inf|infinity|∞)\s*$/i.test(raw) ? 'ok' : (isNaN(evalExpr(raw)) ? 'parse' : 'bad');
    const v = evalExpr(raw), t = evalExpr(p.a); if (isNaN(v)) return 'parse';
    return Math.abs(v - t) <= 1e-3 * Math.max(1, Math.abs(t)) ? 'ok' : 'bad';
  }
  if (p.type === 'anti') {
    const [a, b] = p.range, xs = [0, 1, 2, 3, 4, 5].map((k) => a + (b - a) * (0.07 + 0.86 * k / 5));
    if (!/x|θ/i.test(raw)) return isNaN(evalExpr(raw)) ? 'parse' : 'bad';
    const U = xs.map((x) => evalExpr(raw, x)), A = xs.map((x) => evalExpr(p.a, x));
    if (U.some((v) => isNaN(v))) return 'parse';
    for (let k = 1; k < xs.length; k++) { const du = U[k] - U[0], da = A[k] - A[0]; if (!isFinite(du) || Math.abs(du - da) > 1e-4 * Math.max(1, Math.abs(da))) return 'bad'; }
    return 'ok';
  }
}

