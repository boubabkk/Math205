import './style.css';
import { evalExpr, parseBank, checkAnswer } from './lib/evaluate.js';
import { GEN, fmt, pick } from './lib/generators.js';
import { typeset } from './lib/math.js';
import bankText from './data/bank.txt?raw';
import startsText from './data/starts.txt?raw';
import lecturesHtml from './data/lectures.html?raw';

document.body.insertAdjacentHTML('beforeend', lecturesHtml);

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('m205-' + k)); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('m205-' + k, JSON.stringify(v)); } catch (e) {} } };
const tex = (el) => typeset(el);

/* ---------- tabs ---------- */
const TABS = ['plan', 'lectures', 'formulas', 'exercises', 'labs', 'practice', 'cards', 'grade'];
const showTab = (id) => {
  TABS.forEach((t) => { $(t).hidden = t !== id; const l = document.querySelector('.nav-link[data-view="' + t + '"]'); if (t === id) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current'); });
  if (id === 'labs') drawLab(); if (id === 'practice') renderProblem(); if (id === 'cards') renderCard(); if (id === 'lectures') renderLecture(); if (id === 'exercises') renderEx(); if (id === 'formulas') renderFormulas();
  history.replaceState(null, '', '#' + id + (id === 'lectures' ? '/' + lecId : (id === 'exercises' ? '/' + exSec : '')));
  window.scrollTo(0, 0);
};
document.querySelectorAll('.nav-link').forEach((l) => l.addEventListener('click', () => showTab(l.dataset.view)));

/* ---------- plan (from the course outline) ---------- */
const WEEKS = [
  ['Areas and the definite integral', [['5.1', 'Area and Estimating with Finite Sums', 308, [1, 3, 5, 7, 11, 15, 17]], ['5.2', 'Sigma Notation and Limits of Finite Sums', 316, [1, 3, 5, 7, 9, 17, 23, 25, 35]], ['5.3', 'The Definite Integral', 326, [3, 7, 9, 13, 15, 17, 21, 43, 45, 65, 67]]], ['riemann'], ['basic']],
  ['Antiderivatives and the FTC', [['4.8', 'Antiderivatives', 287, [5, 9, 13, 15, 21, 23, 29, 39, 45, 61]], ['5.4', 'The Fundamental Theorem of Calculus', 339, [3, 7, 11, 13, 23, 29, 39, 43, 47, 51]]], ['ftc'], ['basic']],
  ['Substitution and area between curves', [['5.5', 'Indefinite Integrals and the Substitution Method', 348, [3, 7, 9, 11, 21, 23, 31, 37, 47, 57]], ['5.6', 'Definite Integral Substitutions, Area Between Curves', 355, [1, 5, 7, 11, 17, 25, 29, 37, 39, 41, 65, 69, 73, 75, 77, 79, 85, 97]]], ['between'], ['usub', 'area']],
  ['Basic formulas and integration by parts', [['8.1', 'Using Basic Integration Formulas', 465, [1, 3, 5, 9, 13, 19, 21, 31, 33, 39, 41]], ['8.2', 'Integration by Parts', 471, [1, 3, 5, 9, 11, 13, 17, 23, 25, 27, 31, 33, 35, 43, 45, 55]]], [], ['ibp', 'technique']],
  ['Trigonometric integrals and substitution', [['8.3', 'Trigonometric Integrals', 479, [3, 11, 13, 17, 19, 21, 23, 37, 41, 63]], ['8.4', 'Trigonometric Substitution', 484, [1, 3, 5, 9, 11, 13, 15, 17, 21, 37, 39]]], [], ['trig', 'technique']],
  ['Partial fractions and volumes', [['8.5', 'Integration of Rational Functions by Partial Fractions', 491, [1, 5, 7, 9, 11, 15, 17, 21, 27, 29, 33, 39, 45, 47, 49]], ['6.1', 'Volumes Using Cross-Sections (disk/washer)', 375, [17, 19, 21, 23, 27, 31, 33, 35, 43, 45, 55, 57]]], ['volume'], ['pf', 'vol']],
  ['Improper integrals · midterm review', [['8.8', 'Improper Integrals', 517, [1, 5, 7, 13, 17, 21, 25, 45, 59, 65]]], ['improper'], ['improper', 'mixed1']],
  ['Sequences and infinite series', [['10.1', 'Sequences', 586, [5, 7, 9, 15, 21, 25, 27, 31, 33, 35, 39, 41, 43, 45, 49, 51, 73, 77]], ['10.2', 'Infinite Series', 597, [3, 7, 19, 35, 37, 41, 45, 55, 57, 81]]], ['series'], ['geo']],
  ['Integral and comparison tests', [['10.3', 'The Integral Test', 604, [3, 5, 7, 11, 17, 19, 21, 37, 39, 61]], ['10.4', 'The Comparison Tests', 610, [3, 5, 7, 9, 15, 23, 25, 33, 35, 45]]], ['series'], ['conv']],
  ['Ratio, root and alternating series', [['10.5', 'Absolute Convergence; Ratio and Root Tests', 616, [3, 5, 7, 11, 13, 17, 19, 21, 27, 37]], ['10.6', 'Alternating Series and Conditional Convergence', 622, [3, 5, 7, 9, 11, 19, 21, 31, 33, 39, 41]]], ['series'], ['conv']],
  ['Power, Taylor and Maclaurin series', [['10.7', 'Power Series (omit Multiplication of Series)', 633, [3, 5, 7, 9, 11, 13, 15, 17, 19, 23, 27, 33, 37, 41, 61]], ['10.8', 'Taylor and Maclaurin Series', 640, [3, 5, 7, 9, 13, 15, 23, 29, 35, 37, 39, 41, 43]]], ['taylor'], ['radius']],
  ['Review for the final', [], [], ['mixed2']]
];
let ticks = store.get('ticks', {});
let open = store.get('open', { 0: true });
const weekDone = (w, i) => { const all = w[1].flatMap((s) => s[3].map((p) => s[0] + '-' + p)); return all.length > 0 && all.every((k) => ticks[k]); };
function renderPlan() {
  const done = WEEKS.filter(weekDone).length;
  $('progText2').textContent = done + ' of 11 weeks of problems done';
  $('progBar2').style.width = (done / 11 * 100).toFixed(0) + '%';
  renderProgress();
  $('weeks').innerHTML = WEEKS.map((w, i) => {
    const all = w[1].flatMap((s) => s[3].map((p) => s[0] + '-' + p));
    const n = all.filter((k) => ticks[k]).length;
    const ms = i === 6 ? '<div class="milestone"><b>Midterm after this week:</b> it covers weeks 1–6 and is worth up to 30% (scheme A). Use Practice → "Midterm mix" daily the week before. There is no class during the mid-term break.</div>' : (i === 11 ? '<div class="milestone"><b>Final exam:</b> 3 hours, covers everything, worth 60–80%. Rotate through every Practice topic and the formula cards daily.</div>' : '');
    const body = open[i] ? '<div class="wbody">' + ms + w[1].map((s) => '<div class="sec"><h4>' + s[0] + ' · ' + esc(s[1]) + ' <small>p. ' + s[2] + '</small> ' + (readSet[s[0]] ? '<span class="pill" style="background:#E6F6EF;color:#0B5E41">Lecture read ✓</span>' : '') + '</h4><div class="wlinks" style="margin-bottom:10px"><button class="btn" data-lec="' + s[0] + '">Read lecture ' + s[0] + ' →</button><button class="btn" data-exs="' + s[0] + '">Exercises ' + s[0] + ' (' + exDone(s[0]) + '/' + BANK.filter((p) => p.sec === s[0]).length + ') →</button></div><div class="muted" style="font-size:13px;margin-bottom:6px">Textbook problems (Thomas, p. ' + s[2] + '): tap a number when you have done it</div><div class="probs">' + s[3].map((p) => { const k = s[0] + '-' + p; return '<button class="prob" data-k="' + k + '" aria-pressed="' + !!ticks[k] + '" aria-label="Problem ' + p + ' of section ' + s[0] + '">' + p + '</button>'; }).join('') + '</div></div>').join('')
      + '<div class="wlinks">' + w[2].map((l) => '<button class="btn" data-lab="' + l + '">Open lab: ' + esc(LABS.find((x) => x.id === l).name) + '</button>').join('') + w[3].map((p) => '<button class="btn pri" data-prac="' + p + '">Practise: ' + esc(TOPICS.find((x) => x.id === p).name) + '</button>').join('') + '</div></div>' : '';
    return '<div class="week' + (weekDone(w, i) ? ' done' : '') + '"><button aria-expanded="' + !!open[i] + '" data-week="' + i + '"><span class="wk">' + (weekDone(w, i) ? '✓' : i + 1) + '</span><span class="wtitle"><b>Week ' + (i + 1) + ' · ' + esc(w[0]) + '</b><span>' + (w[1].map((s) => s[0]).join(', ') || 'All chapters') + '</span></span><span class="wcount">' + (all.length ? n + ' / ' + all.length : '') + '</span></button>' + body + '</div>';
  }).join('');
}
$('weeks').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.week) { const i = +b.dataset.week; open[i] = !open[i]; store.set('open', open); renderPlan(); return; }
  if (b.dataset.k) { ticks[b.dataset.k] = !ticks[b.dataset.k]; store.set('ticks', ticks); renderPlan(); return; }
  if (b.dataset.lab) { labId = b.dataset.lab; showTab('labs'); return; }
  if (b.dataset.prac) { topicId = b.dataset.prac; newProblem(); showTab('practice'); return; }
  if (b.dataset.lec) { lecId = b.dataset.lec; showTab('lectures'); return; }
  if (b.dataset.exs) { exSec = b.dataset.exs; showTab('exercises'); }
});
$('expandAll').addEventListener('click', () => { const all = WEEKS.every((_, i) => open[i]); WEEKS.forEach((_, i) => { open[i] = !all; }); store.set('open', open); $('expandAll').textContent = all ? 'Open all weeks' : 'Close all weeks'; renderPlan(); });
$('resetPlan').addEventListener('click', () => { if (Object.keys(ticks).length && !$('resetPlan').dataset.sure) { $('resetPlan').dataset.sure = '1'; $('resetPlan').textContent = 'Click again to clear'; return; } ticks = {}; store.set('ticks', ticks); delete $('resetPlan').dataset.sure; $('resetPlan').textContent = 'Reset ticks'; renderPlan(); });

/* ---------- lectures ---------- */
let readSet = store.get('read', {});
const LECS = [];
WEEKS.forEach((w, i) => {
  w[1].forEach((sec) => LECS.push({ id: sec[0], sec: sec[0], title: sec[1], week: i + 1, page: sec[2], probs: sec[3], labs: w[2], pracs: w[3] }));
  if (i === 6) LECS.push({ id: 'strat-int', sec: '★', title: 'Strategy: which integration technique?', week: 7, labs: [], pracs: ['technique', 'mixed1'] });
  if (i === 9) LECS.push({ id: 'strat-ser', sec: '★', title: 'Strategy: which series test?', week: 10, labs: [], pracs: ['conv', 'mixed2'] });
});
let lecId = store.get('lec', '5.1');
function renderProgress() {
  const n = LECS.filter((l) => readSet[l.id]).length;
  $('progText').textContent = n + ' of ' + LECS.length + ' lectures read';
  $('progBar').style.width = (n / LECS.length * 100).toFixed(0) + '%';
}
function renderLecture() {
  const i = Math.max(0, LECS.findIndex((l) => l.id === lecId)), L = LECS[i]; lecId = L.id; store.set('lec', lecId);
  let list = '', wk = 0;
  LECS.forEach((l) => { if (l.week !== wk) { wk = l.week; list += '<h4>Week ' + wk + '</h4>'; } list += '<button data-lid="' + l.id + '" aria-current="' + (l.id === L.id) + '"><span class="sn">' + l.sec + '</span><span>' + esc(l.title) + '</span>' + (readSet[l.id] ? '<span class="rd" aria-label="read">✓</span>' : '') + '</button>'; });
  $('lecList').innerHTML = list;
  $('lecPick').innerHTML = LECS.map((l) => '<option value="' + l.id + '"' + (l.id === L.id ? ' selected' : '') + '>Week ' + l.week + ' · ' + l.sec + ' ' + esc(l.title) + (readSet[l.id] ? ' ✓' : '') + '</option>').join('');
  const tpl = document.getElementById('lec-' + L.id);
  const prev = LECS[i - 1], next = LECS[i + 1];
  let foot = '<div class="lec-foot">';
  if (L.probs) foot += '<div><b>Textbook problems</b> <span class="muted">(Thomas, p. ' + L.page + ') · tap to tick</span><div class="probs" style="margin-top:8px">' + L.probs.map((p) => { const k = L.sec + '-' + p; return '<button class="prob" data-k="' + k + '" aria-pressed="' + !!ticks[k] + '" aria-label="Problem ' + p + '">' + p + '</button>'; }).join('') + '</div></div>';
  foot += '<div class="wlinks"><button class="btn readbtn" id="readBtn" aria-pressed="' + !!readSet[L.id] + '">' + (readSet[L.id] ? '✓ Lecture read' : 'Mark lecture as read') + '</button>' + (L.probs ? '<button class="btn pri" data-exs="' + L.sec + '">Exercises for ' + L.sec + ' (' + BANK.filter((p) => p.sec === L.sec).length + ') →</button>' : '') + L.labs.map((l) => '<button class="btn" data-lab="' + l + '">Open lab: ' + esc(LABS.find((x) => x.id === l).name) + '</button>').join('') + L.pracs.map((p) => '<button class="btn pri" data-prac="' + p + '">Practise: ' + esc(TOPICS.find((x) => x.id === p).name) + '</button>').join('') + '</div>';
  foot += '<div class="lec-nav">' + (prev ? '<button class="btn" data-go="' + prev.id + '">← ' + prev.sec + ' ' + esc(prev.title) + '</button>' : '<span></span>') + (next ? '<button class="btn" data-go="' + next.id + '">' + next.sec + ' ' + esc(next.title) + ' →</button>' : '') + '</div></div>';
  const st = STARTS[L.id];
  const startBox = st ? '<div class="start"><div class="start-h">👶 Start here: the simple version</div><div class="start-g"><div><b>Picture this</b><p>' + st.pic + '</p></div><div><b>The idea</b><p>' + st.idea + '</p></div></div><div class="start-w"><b>Words you need</b><ul>' + st.words.map((w) => { const k = w.indexOf(':'); return '<li><span>' + w.slice(0, k) + '</span>' + w.slice(k + 1) + '</li>'; }).join('') + '</ul></div><div class="start-r">⭐ <b>Remember this one thing:</b> ' + st.rem + '</div></div>' : '';
  $('lesson').innerHTML = '<div class="eyebrow">Week ' + L.week + (L.sec !== '★' ? ' · Section ' + L.sec : ' · Exam strategy') + '</div><h2>' + esc(L.title) + '</h2>' + startBox + (tpl ? tpl.innerHTML : '<p>Coming soon.</p>') + foot;
  $('lesson').querySelectorAll('details').forEach((d) => {
    const parts = [...d.children].filter((x) => x.tagName !== 'SUMMARY');
    const w = document.createElement('div'); w.className = 'lsol'; w.dataset.n = '0'; w.dataset.t = String(parts.length);
    w.innerHTML = '<ol class="sol-steps" hidden>' + parts.map((x) => '<li hidden><div class="st-x">' + x.innerHTML + '</div></li>').join('') + '</ol><div class="wlinks" style="margin-top:10px"><button class="btn" data-ls="next">Show the solution step by step</button><button class="btn" data-ls="all" hidden>Show all steps</button><button class="btn" data-ls="hide" hidden>Hide solution</button></div>';
    d.replaceWith(w);
  });
  tex($('lesson'));
  history.replaceState(null, '', '#lectures/' + L.id);
}
const STARTS = {};
startsText.trim().split('\n').forEach((l) => { const [id, pic, idea, words, rem] = l.split(' ~ ').map((x) => x.trim()); STARTS[id] = { pic, idea, words: words.split(' || '), rem }; });
function lsSet(w, n) {
  const t = +w.dataset.t; n = Math.max(0, Math.min(t, n)); w.dataset.n = String(n);
  const lis = w.querySelectorAll('li'); lis.forEach((li, k) => { li.hidden = k >= n; li.classList.toggle('new', k === n - 1); });
  w.querySelector('ol').hidden = n === 0;
  const nb = w.querySelector('[data-ls=next]'); nb.hidden = n >= t; nb.textContent = n === 0 ? 'Show the solution step by step' : 'Next step (' + (n + 1) + ' of ' + t + ')'; nb.classList.toggle('pri', n > 0);
  w.querySelector('[data-ls=all]').hidden = n === 0 || n >= t; w.querySelector('[data-ls=hide]').hidden = n === 0;
}
const goLec = (id) => { lecId = id; renderLecture(); window.scrollTo(0, 0); };
$('lecList').addEventListener('click', (e) => { const b = e.target.closest('[data-lid]'); if (b) goLec(b.dataset.lid); });
$('lecPick').addEventListener('change', (e) => goLec(e.target.value));
$('lesson').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) return goLec(b.dataset.go);
  if (b.dataset.ls) { const w = b.closest('.lsol'); lsSet(w, b.dataset.ls === 'next' ? +w.dataset.n + 1 : b.dataset.ls === 'all' ? +w.dataset.t : 0); return; }
  if (b.id === 'readBtn') { readSet[lecId] = !readSet[lecId]; store.set('read', readSet); renderProgress(); renderLecture(); renderPlan(); return; }
  if (b.dataset.k) { ticks[b.dataset.k] = !ticks[b.dataset.k]; store.set('ticks', ticks); b.setAttribute('aria-pressed', String(!!ticks[b.dataset.k])); renderPlan(); return; }
  if (b.dataset.lab) { labId = b.dataset.lab; showTab('labs'); return; }
  if (b.dataset.exs) { exSec = b.dataset.exs; showTab('exercises'); return; }
  if (b.dataset.prac) { topicId = b.dataset.prac; newProblem(); showTab('practice'); }
});

/* ---------- exercises ---------- */
const BANK = parseBank(bankText);
let exSolved = store.get('exd', {}), exSec = store.get('exsec', '5.1'), exLvl = 0; const exUI = {};
const exDone = (sec) => BANK.filter((p) => p.sec === sec && exSolved[p.id]).length;
const LV = ['', 'Easy', 'Medium', 'Hard'];
function exCard(p, n) {
  const u = exUI[p.id] || (exUI[p.id] = {}), ok = exSolved[p.id];
  let h = '<div class="exc' + (ok ? ' solved' : '') + '" id="ex-' + p.id + '" data-id="' + p.id + '"><div class="exh"><span class="lv lv' + p.lvl + '">' + LV[p.lvl] + '</span><span class="muted" style="font-size:13px">Exercise ' + n + '</span>' + (ok ? '<span class="pill" style="background:#E6F6EF;color:#0B5E41;margin-left:auto">Solved ✓</span>' : '') + '</div><div class="exq">' + p.q + (p.type === 'anti' ? ' <span class="muted" style="font-size:13px">(give an antiderivative; +C optional)</span>' : '') + '</div>';
  if (p.type === 'mc') h += '<div class="opts">' + p.opts.map((o) => { const cls = u.picked == null ? '' : (o === p.correct ? ' ok' : (o === u.picked ? ' no' : '')); return '<button class="opt' + cls + '" data-o="' + esc(o) + '"' + (u.picked != null ? ' disabled' : '') + '>' + esc(o) + '</button>'; }).join('') + '</div>';
  else h += '<form class="answer ex-form"><input aria-label="Your answer" autocomplete="off" spellcheck="false" placeholder="' + (p.type === 'anti' ? 'e.g. x^3/3 - cos(x)' : 'e.g. 8/3, pi/4, ln(2)') + '" value="' + esc(u.last || '') + '"><button class="btn pri" type="submit">Check</button></form>';
  if (u.res) h += '<div class="fb ' + (u.res === 'ok' ? 'ok' : 'no') + '">' + (u.res === 'ok' ? '<b>Correct!</b>' + (p.type !== 'mc' ? ' Answer: <code>' + esc(p.a) + '</code>' : '') : u.res === 'parse' ? '<b>Could not read that.</b> Use x, numbers, + − * / ^, ( ), pi, e and functions with brackets: sin(x), ln(x), sqrt(x), atan(x), abs(x).' : '<b>Not yet.</b> ' + (p.type === 'mc' ? 'The answer is <b>' + esc(p.correct) + '</b>.' : 'Try again, or open the hint.')) + '</div>';
  const nh = u.hint || 0, ns = u.step || 0, H = p.hints.length, S = p.steps.length;
  for (let k = 0; k < nh; k++) h += '<div class="hint"><b>Hint ' + (k + 1) + ' of ' + H + ':</b> ' + p.hints[k] + '</div>';
  if (ns) {
    h += '<div class="sol"><div class="sol-h">Solution, step by step</div><ol class="sol-steps">' + p.steps.slice(0, ns).map((st, k) => '<li' + (k === ns - 1 ? ' class="new"' : '') + '><span class="st-t">' + st[0] + '</span><div class="st-x">' + st[1] + '</div></li>').join('') + '</ol>';
    if (ns >= S && p.type !== 'mc') h += '<p class="muted" style="margin:8px 0 0;font-size:13px">You could type the answer as: <code>' + esc(p.a) + '</code></p>';
    h += '</div>';
  }
  h += '<div class="wlinks">';
  h += nh < H ? '<button class="btn" data-act="hint">' + (nh ? 'Next hint (' + (nh + 1) + ' of ' + H + ')' : '💡 Hint 1 of ' + H) + '</button>' : '<button class="btn" disabled>All ' + H + ' hints shown</button>';
  if (!ns) h += '<button class="btn" data-act="step">Show the solution step by step</button>';
  else if (ns < S) h += '<button class="btn pri" data-act="step">Next step (' + (ns + 1) + ' of ' + S + ')</button><button class="btn" data-act="all">Show all steps</button>';
  if (ns) h += '<button class="btn" data-act="hide">Hide solution</button>';
  h += '</div></div>';
  return h;
}
function renderExList() {
  const secs = LECS.filter((l) => l.probs);
  $('exList').innerHTML = secs.map((l, i) => (i === 0 || secs[i - 1].week !== l.week ? '<h4>Week ' + l.week + '</h4>' : '') + '<button data-xs="' + l.sec + '" aria-current="' + (l.sec === exSec) + '"><span class="sn">' + l.sec + '</span><span>' + esc(l.title) + '</span><span class="rd">' + exDone(l.sec) + '/' + BANK.filter((p) => p.sec === l.sec).length + '</span></button>').join('');
  $('exPick').innerHTML = secs.map((l) => '<option value="' + l.sec + '"' + (l.sec === exSec ? ' selected' : '') + '>Week ' + l.week + ' · ' + l.sec + ' ' + esc(l.title) + ' (' + exDone(l.sec) + '/' + BANK.filter((p) => p.sec === l.sec).length + ')</option>').join('');
  const tot = Object.keys(exSolved).filter((k) => exSolved[k]).length; $('exTotal').textContent = tot + ' of ' + BANK.length + ' solved';
}
function renderEx() {
  if (!LECS.some((l) => l.sec === exSec && l.probs)) exSec = '5.1'; store.set('exsec', exSec);
  const L = LECS.find((l) => l.sec === exSec), all = BANK.filter((p) => p.sec === exSec), list = all.filter((p) => !exLvl || p.lvl === exLvl);
  renderExList();
  $('exHead').innerHTML = '<div class="eyebrow">Week ' + L.week + ' · Section ' + L.sec + '</div><h2>' + esc(L.title) + '</h2><div class="seg" id="exLv">' + ['All', 'Easy', 'Medium', 'Hard'].map((t, i) => '<button data-lv="' + i + '" aria-pressed="' + (i === exLvl) + '">' + t + (i ? ' (' + all.filter((p) => p.lvl === i && exSolved[p.id]).length + '/' + all.filter((p) => p.lvl === i).length + ')' : '') + '</button>').join('') + '</div>';
  $('exCards').innerHTML = list.map((p) => exCard(p, all.indexOf(p) + 1)).join('') + '<div class="wlinks"><button class="btn" data-lec2="' + L.sec + '">← Lecture ' + L.sec + '</button>' + L.pracs.map((p) => '<button class="btn" data-prac2="' + p + '">More random problems: ' + esc(TOPICS.find((x) => x.id === p).name) + '</button>').join('') + '</div>';
  tex($('exMain'));
  history.replaceState(null, '', '#exercises/' + exSec);
}
function redrawCard(id) { const p = BANK.find((x) => x.id === id), all = BANK.filter((x) => x.sec === p.sec), el = document.getElementById('ex-' + id); el.outerHTML = exCard(p, all.indexOf(p) + 1); tex(document.getElementById('ex-' + id)); renderExList(); }
const exMark = (id, ok) => { if (ok && !exSolved[id]) { exSolved[id] = true; store.set('exd', exSolved); } };
$('exList').addEventListener('click', (e) => { const b = e.target.closest('[data-xs]'); if (b) { exSec = b.dataset.xs; renderEx(); window.scrollTo(0, 0); } });
$('exPick').addEventListener('change', (e) => { exSec = e.target.value; renderEx(); });
$('exMain').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.lv) { exLvl = +b.dataset.lv; renderEx(); return; }
  if (b.dataset.lec2) { lecId = b.dataset.lec2; showTab('lectures'); return; }
  if (b.dataset.prac2) { topicId = b.dataset.prac2; newProblem(); showTab('practice'); return; }
  const card = b.closest('.exc'); if (!card) return; const id = card.dataset.id, p = BANK.find((x) => x.id === id), u = exUI[id];
  if (b.dataset.o) { u.picked = b.dataset.o; u.res = u.picked === p.correct ? 'ok' : 'bad'; exMark(id, u.res === 'ok'); redrawCard(id); return; }
  if (b.dataset.act === 'hint') { u.hint = (u.hint || 0) + 1; redrawCard(id); return; }
  if (b.dataset.act === 'step') { u.step = (u.step || 0) + 1; redrawCard(id); return; }
  if (b.dataset.act === 'all') { u.step = p.steps.length; redrawCard(id); return; }
  if (b.dataset.act === 'hide') { u.step = 0; redrawCard(id); }
});
$('exMain').addEventListener('submit', (e) => {
  e.preventDefault(); const card = e.target.closest('.exc'), id = card.dataset.id, p = BANK.find((x) => x.id === id), u = exUI[id];
  u.last = e.target.querySelector('input').value; u.res = checkAnswer(p, u.last); exMark(id, u.res === 'ok'); redrawCard(id);
  const inp = document.getElementById('ex-' + id).querySelector('input'); if (inp && u.res !== 'ok') inp.focus();
});

/* ---------- formula sheet ---------- */
let fsDone = false;
function renderFormulas() {
  if (fsDone) return; fsDone = true;
  $('fsJump').innerHTML = [...document.querySelectorAll('#formulas .fs')].map((x) => '<a href="#' + x.id + '" data-j="' + x.id + '">' + esc(x.querySelector('h3').textContent) + '</a>').join('');
  tex($('formulas'));
}
$('fsJump').addEventListener('click', (e) => { const a = e.target.closest('[data-j]'); if (a) { e.preventDefault(); document.getElementById(a.dataset.j).scrollIntoView({ behavior: 'smooth' }); } });
$('fsPrint').addEventListener('click', () => window.print());
$('fsSearch').addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase();
  document.querySelectorAll('#formulas .fs').forEach((sec) => { const hit = !q || sec.querySelector('h3').textContent.toLowerCase().includes(q) || (sec.dataset.raw || (sec.dataset.raw = sec.textContent.toLowerCase())).includes(q); sec.hidden = !hit; });
});

/* ---------- plotting ---------- */
const W = 640, H = 360, PL = 46, PR = 14, PT = 14, PB = 30;
function plot(svg, o) {
  const X = (x) => PL + (x - o.x0) / (o.x1 - o.x0) * (W - PL - PR), Y = (y) => PT + (o.y1 - y) / (o.y1 - o.y0) * (H - PT - PB);
  const clipY = (y) => Math.max(o.y0 - (o.y1 - o.y0), Math.min(o.y1 + (o.y1 - o.y0), y));
  let s = '';
  const ticks = (a, b) => { const span = b - a, raw = span / 6, p = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 5, 10].map((m) => m * p).find((m) => m >= raw); const out = []; for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) out.push(+v.toFixed(10)); return out; };
  ticks(o.x0, o.x1).forEach((v) => { s += '<line x1="' + X(v) + '" x2="' + X(v) + '" y1="' + PT + '" y2="' + (H - PB) + '" stroke="#E8ECF4"/><text x="' + X(v) + '" y="' + (H - 10) + '" font-size="11" text-anchor="middle" fill="#5B6475">' + (o.xpi ? fmt(v / Math.PI, 2) + 'π' : fmt(v, 2)) + '</text>'; });
  ticks(o.y0, o.y1).forEach((v) => { s += '<line x1="' + PL + '" x2="' + (W - PR) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#E8ECF4"/><text x="' + (PL - 6) + '" y="' + (Y(v) + 4) + '" font-size="11" text-anchor="end" fill="#5B6475">' + fmt(v, 2) + '</text>'; });
  if (o.y0 < 0 && o.y1 > 0) s += '<line x1="' + PL + '" x2="' + (W - PR) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="#8A93A6" stroke-width="1.2"/>';
  if (o.x0 < 0 && o.x1 > 0) s += '<line x1="' + X(0) + '" x2="' + X(0) + '" y1="' + PT + '" y2="' + (H - PB) + '" stroke="#8A93A6" stroke-width="1.2"/>';
  (o.layers || []).forEach((L) => {
    if (L.t === 'band') s += '<rect x="' + X(L.a) + '" y="' + PT + '" width="' + (X(L.b) - X(L.a)) + '" height="' + (H - PT - PB) + '" fill="' + L.c + '" opacity="' + (L.o || 0.12) + '"/>';
    if (L.t === 'area') { const n = 160, pts = []; for (let i = 0; i <= n; i++) { const x = L.a + (L.b - L.a) * i / n; pts.push(X(x) + ',' + Y(clipY(L.f(x)))); } for (let i = n; i >= 0; i--) { const x = L.a + (L.b - L.a) * i / n; pts.push(X(x) + ',' + Y(clipY(L.g ? L.g(x) : 0))); } s += '<polygon points="' + pts.join(' ') + '" fill="' + L.c + '" opacity="' + (L.o || 0.3) + '"/>'; }
    if (L.t === 'rects') L.r.forEach(([a, b, h]) => { const y = Y(Math.max(h, 0)), hh = Math.abs(Y(h) - Y(0)); s += '<rect x="' + X(a) + '" y="' + y + '" width="' + Math.max(0.5, X(b) - X(a)) + '" height="' + hh + '" fill="' + (h >= 0 ? L.c : '#E4572E') + '" fill-opacity="0.28" stroke="' + (h >= 0 ? L.c : '#E4572E') + '" stroke-width="1"/>'; });
    if (L.t === 'trap') L.r.forEach(([a, b, ha, hb]) => { s += '<polygon points="' + X(a) + ',' + Y(0) + ' ' + X(a) + ',' + Y(ha) + ' ' + X(b) + ',' + Y(hb) + ' ' + X(b) + ',' + Y(0) + '" fill="' + L.c + '" fill-opacity="0.28" stroke="' + L.c + '"/>'; });
    if (L.t === 'fn') { let d = '', pen = false; const n = 300; for (let i = 0; i <= n; i++) { const x = (L.a ?? o.x0) + ((L.b ?? o.x1) - (L.a ?? o.x0)) * i / n; const y = L.f(x); if (!isFinite(y) || y > o.y1 + 3 * (o.y1 - o.y0) || y < o.y0 - 3 * (o.y1 - o.y0)) { pen = false; continue; } d += (pen ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(clipY(y)).toFixed(1) + ' '; pen = true; } s += '<path d="' + d + '" fill="none" stroke="' + L.c + '" stroke-width="' + (L.w || 2.5) + '"' + (L.dash ? ' stroke-dasharray="' + L.dash + '"' : '') + '/>'; }
    if (L.t === 'v') s += '<line x1="' + X(L.x) + '" x2="' + X(L.x) + '" y1="' + Y(L.ya ?? o.y0) + '" y2="' + Y(L.yb ?? o.y1) + '" stroke="' + L.c + '" stroke-width="' + (L.w || 2) + '"' + (L.dash ? ' stroke-dasharray="' + L.dash + '"' : '') + '/>';
    if (L.t === 'h') s += '<line x1="' + PL + '" x2="' + (W - PR) + '" y1="' + Y(L.y) + '" y2="' + Y(L.y) + '" stroke="' + L.c + '" stroke-width="1.5" stroke-dasharray="6 5"/>';
    if (L.t === 'pts') L.p.forEach(([x, y]) => { if (isFinite(y)) s += '<circle cx="' + X(x) + '" cy="' + Y(clipY(y)) + '" r="' + (L.r || 3.5) + '" fill="' + L.c + '"/>'; });
    if (L.t === 'ell') s += '<ellipse cx="' + X(L.x) + '" cy="' + Y(0) + '" rx="' + (L.rx || 6) + '" ry="' + Math.abs(Y(L.r) - Y(0)) + '" fill="' + (L.fill || 'none') + '" fill-opacity="' + (L.fo || 0.25) + '" stroke="' + L.c + '" stroke-width="' + (L.w || 1) + '" opacity="' + (L.o || 1) + '"/>';
    if (L.t === 'label') s += '<text x="' + X(L.x) + '" y="' + Y(L.y) + '" font-size="13" font-weight="700" fill="' + L.c + '">' + esc(L.s) + '</text>';
  });
  svg.innerHTML = s;
}
const simpson = (f, a, b, n = 400) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; };

/* ---------- labs ---------- */
const seg = (name, opts, cur) => '<div class="field"><span>' + name + '</span><div class="seg">' + opts.map(([v, l]) => '<button data-set="' + v + '" aria-pressed="' + (v === cur) + '">' + l + '</button>').join('') + '</div></div>';
const range = (id, label, min, max, step, val, show) => '<label class="field">' + label + ' <span class="v" id="' + id + 'V">' + show + '</span><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></label>';
const LS = store.get('labs', {});
const ls = (lab, k, d) => (LS[lab] && LS[lab][k] !== undefined ? LS[lab][k] : d);
const lset = (lab, k, v) => { LS[lab] = LS[lab] || {}; LS[lab][k] = v; store.set('labs', LS); };
const LABS = [
  { id: 'riemann', name: 'Riemann sums', week: 1,
    F: { sq: ['x^2 on [0,2]', (x) => x * x, 0, 2, 8 / 3, '\\(\\int_0^2 x^2\\,dx = \\tfrac{8}{3}\\)'], sin: ['sin x on [0,π]', Math.sin, 0, Math.PI, 2, '\\(\\int_0^\\pi \\sin x\\,dx = 2\\)'], exp: ['eˣ on [0,1]', Math.exp, 0, 1, Math.E - 1, '\\(\\int_0^1 e^x\\,dx = e-1\\)'], inv: ['1/x on [1,3]', (x) => 1 / x, 1, 3, Math.log(3), '\\(\\int_1^3 \\tfrac{1}{x}\\,dx = \\ln 3\\)'] },
    ui() { const f = ls('riemann', 'f', 'sq'), m = ls('riemann', 'm', 'L'); return seg('Function', Object.entries(this.F).map(([k, v]) => [k, v[0]]), f) + seg('Rule', [['L', 'Left'], ['R', 'Right'], ['M', 'Midpoint'], ['T', 'Trapezoid']], m) + range('rn', 'Number of rectangles n', 1, 60, 1, ls('riemann', 'n', 4), ls('riemann', 'n', 4)); },
    onSet(v) { if (this.F[v]) lset('riemann', 'f', v); else lset('riemann', 'm', v); },
    draw(svg, R) {
      const [, f, a, b, exact, fx] = this.F[ls('riemann', 'f', 'sq')]; const m = ls('riemann', 'm', 'L'), n = +$('rn').value; lset('riemann', 'n', n); $('rnV').textContent = n;
      const dx = (b - a) / n; let sum = 0; const rects = [];
      for (let i = 0; i < n; i++) { const x0 = a + i * dx, x1 = x0 + dx; if (m === 'T') { sum += (f(x0) + f(x1)) / 2 * dx; rects.push([x0, x1, f(x0), f(x1)]); } else { const xs = m === 'L' ? x0 : (m === 'R' ? x1 : (x0 + x1) / 2); sum += f(xs) * dx; rects.push([x0, x1, f(xs)]); } }
      const ymax = Math.max(...Array.from({ length: 50 }, (_, i) => f(a + (b - a) * i / 49))) * 1.15;
      plot(svg, { x0: a - (b - a) * 0.05, x1: b + (b - a) * 0.05, y0: 0, y1: ymax, layers: [m === 'T' ? { t: 'trap', r: rects, c: '#2952E3' } : { t: 'rects', r: rects, c: '#2952E3' }, { t: 'fn', f, c: '#0F172A' }] });
      const err = sum - exact;
      R('<div class="reads"><div class="read"><span>Estimate</span><b>' + fmt(sum) + '</b></div><div class="read"><span>Exact</span><b>' + fmt(exact) + '</b></div><div class="read ' + (Math.abs(err) < 0.01 ? 'good' : 'bad') + '"><span>Error</span><b>' + fmt(err) + '</b></div></div><div class="explain formula">' + fx + '</div><div class="explain">Each rectangle has width \\(\\Delta x = \\tfrac{b-a}{n}\\) = ' + fmt(dx, 3) + '. As n grows the error shrinks toward 0: that limit <b>is</b> the definite integral. ' + (m === 'M' || m === 'T' ? 'Midpoint and trapezoid rules are far more accurate than left/right for the same n.' : 'Try Midpoint with the same n and compare the error.') + '</div>');
    } },
  { id: 'ftc', name: 'Fundamental Theorem', week: 2,
    ui() { return range('fx', 'Upper limit x', 0, 4, 0.02, ls('ftc', 'x', 1.5), ls('ftc', 'x', 1.5)); },
    draw(svg, R) {
      const f = (t) => t * t - 3 * t + 1.5, A = (x) => x * x * x / 3 - 1.5 * x * x + 1.5 * x, x = +$('fx').value; lset('ftc', 'x', x); $('fxV').textContent = x.toFixed(2);
      plot(svg, { x0: -0.2, x1: 4.2, y0: -2.2, y1: 6, layers: [{ t: 'area', f: (t) => Math.max(f(t), 0), a: 0, b: x, c: '#0F8A5F' }, { t: 'area', f: (t) => Math.min(f(t), 0), a: 0, b: x, c: '#E4572E' }, { t: 'fn', f, c: '#0F172A', a: -0.2, b: 4.2 }, { t: 'fn', f: A, c: '#2952E3', dash: '7 5', a: 0, b: 4.2 }, { t: 'v', x, c: '#2952E3', w: 1.5, dash: '3 4' }, { t: 'pts', p: [[x, f(x)]], c: '#0F172A', r: 5 }, { t: 'pts', p: [[x, A(x)]], c: '#2952E3', r: 5 }, { t: 'label', x: 3.3, y: 5.2, s: 'A(x)', c: '#2952E3' }, { t: 'label', x: 3.65, y: 2.6, s: 'f(t)', c: '#0F172A' }] });
      R('<div class="reads"><div class="read"><span>A(x) = area so far</span><b>' + fmt(A(x), 3) + '</b></div><div class="read"><span>f(x) = slope of A</span><b>' + fmt(f(x), 3) + '</b></div></div><div class="explain formula">\\(A(x)=\\int_0^x (t^2-3t+1.5)\\,dt \\quad\\Rightarrow\\quad A\'(x)=f(x)\\)</div><div class="explain">Green area counts positive, coral negative. Where f is above the axis, A (dashed blue) climbs; where f is below, A falls; where f = 0, A has a peak or valley. That is FTC part 1. Part 2: \\(\\int_a^b f = F(b)-F(a)\\) for any antiderivative F.</div>');
    } },
  { id: 'between', name: 'Area between curves', week: 3,
    P: { a: ['y = x and y = x²', (x) => x, (x) => x * x, 0, 1, 1 / 6, '\\(\\int_0^1 (x - x^2)\\,dx = \\tfrac16\\)'], b: ['y = √x and y = x²', Math.sqrt, (x) => x * x, 0, 1, 1 / 3, '\\(\\int_0^1 (\\sqrt{x} - x^2)\\,dx = \\tfrac13\\)'], c: ['y = 2 − x² and y = x', (x) => 2 - x * x, (x) => x, -2, 1, 4.5, '\\(\\int_{-2}^{1} (2 - x^2 - x)\\,dx = \\tfrac92\\)'] },
    ui() { return seg('Curves', Object.entries(this.P).map(([k, v]) => [k, v[0]]), ls('between', 'p', 'a')) + range('bx', 'Slide a vertical strip', 0, 1, 0.01, ls('between', 's', 0.5), ''); },
    onSet(v) { lset('between', 'p', v); },
    draw(svg, R) {
      const [, top, bot, a, b, exact, fx] = this.P[ls('between', 'p', 'a')]; const s = +$('bx').value; lset('between', 's', s); const x = a + (b - a) * s; $('bxV').textContent = 'x = ' + x.toFixed(2);
      plot(svg, { x0: a - 0.3, x1: b + 0.3, y0: Math.min(-0.2, bot(a), bot(b)) - 0.2, y1: Math.max(top(a), top(b), top((a + b) / 2), 1) + 0.3, layers: [{ t: 'area', f: top, g: bot, a, b, c: '#2952E3', o: 0.22 }, { t: 'fn', f: top, c: '#2952E3', a: a - 0.3, b: b + 0.3 }, { t: 'fn', f: bot, c: '#E4572E', a: a - 0.3, b: b + 0.3 }, { t: 'v', x, ya: bot(x), yb: top(x), c: '#0F172A', w: 5 }] });
      R('<div class="reads"><div class="read"><span>Strip height top − bottom</span><b>' + fmt(top(x) - bot(x), 3) + '</b></div><div class="read"><span>Area (exact)</span><b>' + fmt(exact) + '</b></div><div class="read good"><span>Numeric check</span><b>' + fmt(simpson((t) => top(t) - bot(t), a, b)) + '</b></div></div><div class="explain formula">' + fx + '</div><div class="explain">Area = integral of (top − bottom). Find the limits by solving top = bottom, then make sure you subtract in the right order: the strip height must be positive everywhere between the limits.</div>');
    } },
  { id: 'volume', name: 'Volumes: disk and washer', week: 6,
    P: { disk: ['Disk: y = √x, 0 ≤ x ≤ 4', Math.sqrt, () => 0, 0, 4, 8 * Math.PI, '\\(V=\\pi\\int_0^4 (\\sqrt x)^2dx = 8\\pi\\)'], washer: ['Washer: between √x and x², 0 ≤ x ≤ 1', Math.sqrt, (x) => x * x, 0, 1, 3 * Math.PI / 10, '\\(V=\\pi\\int_0^1 \\left[(\\sqrt x)^2-(x^2)^2\\right]dx = \\tfrac{3\\pi}{10}\\)'] },
    ui() { return seg('Region (rotated about the x-axis)', Object.entries(this.P).map(([k, v]) => [k, v[0]]), ls('volume', 'p', 'disk')) + range('vx', 'Cross-section at', 0, 1, 0.01, ls('volume', 's', 0.5), ''); },
    onSet(v) { lset('volume', 'p', v); },
    draw(svg, R) {
      const [, Rf, rf, a, b, exact, fx] = this.P[ls('volume', 'p', 'disk')]; const s = +$('vx').value; lset('volume', 's', s); const x = a + (b - a) * Math.max(0.01, s); $('vxV').textContent = 'x = ' + x.toFixed(2);
      const ym = Rf(b) * 1.25 + 0.1, layers = [];
      for (let i = 1; i <= 16; i++) { const xi = a + (b - a) * i / 16; layers.push({ t: 'ell', x: xi, r: Rf(xi), c: '#2952E3', o: 0.35, rx: 5 }); }
      layers.push({ t: 'area', f: Rf, g: rf, a, b, c: '#2952E3', o: 0.25 }, { t: 'area', f: (t) => -rf(t), g: (t) => -Rf(t), a, b, c: '#2952E3', o: 0.1 }, { t: 'fn', f: Rf, c: '#2952E3', a, b }, { t: 'fn', f: (t) => -Rf(t), c: '#2952E3', a, b, dash: '5 4', w: 1.5 });
      if (rf(b)) layers.push({ t: 'fn', f: rf, c: '#E4572E', a, b }, { t: 'fn', f: (t) => -rf(t), c: '#E4572E', a, b, dash: '5 4', w: 1.5 });
      layers.push({ t: 'ell', x, r: Rf(x), c: '#0F172A', fill: '#2952E3', fo: 0.45, rx: 14, w: 2 });
      if (rf(x)) layers.push({ t: 'ell', x, r: rf(x), c: '#E4572E', fill: '#FFFFFF', fo: 1, rx: 8, w: 2 });
      plot(svg, { x0: a - 0.15 * (b - a), x1: b + 0.15 * (b - a), y0: -ym, y1: ym, layers });
      const area = Math.PI * (Rf(x) ** 2 - rf(x) ** 2);
      R('<div class="reads"><div class="read"><span>Outer R(x)</span><b>' + fmt(Rf(x), 3) + '</b></div><div class="read"><span>Inner r(x)</span><b>' + fmt(rf(x), 3) + '</b></div><div class="read"><span>Slice area π(R²−r²)</span><b>' + fmt(area, 3) + '</b></div><div class="read good"><span>Volume</span><b>' + fmt(exact) + '</b></div></div><div class="explain formula">' + fx + '</div><div class="explain">Every slice perpendicular to the axis is a disk (or a disk with a hole: a washer). Volume = add up slice areas: \\(V=\\int_a^b \\pi\\left[R(x)^2-r(x)^2\\right]dx\\). Common mistake: \\((R-r)^2\\) instead of \\(R^2-r^2\\).</div>');
    } },
  { id: 'improper', name: 'Improper integrals', week: 7,
    ui() { return range('ip', 'Power p in 1/xᵖ', 0.5, 3, 0.05, ls('improper', 'p', 2), ls('improper', 'p', 2)) + range('ib', 'Upper limit b (log scale)', 0, 3, 0.01, ls('improper', 'b', 1), ''); },
    draw(svg, R) {
      const p = +$('ip').value, bl = +$('ib').value, b = Math.pow(10, bl); lset('improper', 'p', p); lset('improper', 'b', bl); $('ipV').textContent = p.toFixed(2); $('ibV').textContent = 'b = ' + fmt(b, 1);
      const I = Math.abs(p - 1) < 1e-9 ? Math.log(b) : (Math.pow(b, 1 - p) - 1) / (1 - p);
      const f = (x) => Math.pow(x, -p);
      plot(svg, { x0: 0.5, x1: Math.min(Math.max(6, b * 1.05), 30), y0: 0, y1: 1.6, layers: [{ t: 'area', f, a: 1, b: Math.min(b, 30), c: '#2952E3', o: 0.25 }, { t: 'fn', f, c: '#0F172A', a: 0.55 }, { t: 'v', x: 1, c: '#5B6475', w: 1, dash: '4 4' }] });
      const conv = p > 1;
      R('<div class="reads"><div class="read"><span>∫ from 1 to b</span><b>' + fmt(I, 4) + '</b></div><div class="read ' + (conv ? 'good' : 'bad') + '"><span>As b → ∞</span><b>' + (conv ? '→ ' + fmt(1 / (p - 1), 4) : 'diverges') + '</b></div></div><div class="explain formula">\\(\\int_1^\\infty \\frac{dx}{x^p} = \\lim_{b\\to\\infty}\\int_1^b \\frac{dx}{x^p} = \\begin{cases}\\frac{1}{p-1} & p>1\\\\ \\infty & p\\le 1\\end{cases}\\)</div><div class="explain">Push b toward 1000: for p > 1 the value levels off (converges); for p ≤ 1 it keeps growing, even though the curve goes to 0. This "p-test" comes back in week 9 as the integral test for series.</div>');
    } },
  { id: 'series', name: 'Series and partial sums', week: 8,
    S: { geo: 'Geometric Σ rⁿ', p: 'p-series Σ 1/nᵖ', harm: 'Harmonic Σ 1/n', alt: 'Alternating Σ (−1)ⁿ⁺¹/n', ratio: 'Σ n / 2ⁿ' },
    ui() { const k = ls('series', 'k', 'geo'); return seg('Series', Object.entries(this.S), k) + (k === 'geo' ? range('sr', 'Ratio r', -1.2, 1.2, 0.01, ls('series', 'r', 0.5), ls('series', 'r', 0.5)) : '') + (k === 'p' ? range('sp', 'Power p', 0.5, 3, 0.05, ls('series', 'pp', 2), ls('series', 'pp', 2)) : '') + range('sn', 'Terms shown N', 5, 60, 1, ls('series', 'n', 30), ls('series', 'n', 30)); },
    onSet(v) { lset('series', 'k', v); },
    draw(svg, R) {
      const k = ls('series', 'k', 'geo'), N = +$('sn').value; lset('series', 'n', N); $('snV').textContent = N;
      let term, limit = null, verdict, why, latex;
      if (k === 'geo') { const r = +$('sr').value; lset('series', 'r', r); $('srV').textContent = r.toFixed(2); term = (n) => Math.pow(r, n - 1); latex = '\\(\\sum_{n=1}^{\\infty} r^{n-1}\\)'; if (Math.abs(r) < 1) { limit = 1 / (1 - r); verdict = 'converges to ' + fmt(limit); why = '|r| < 1, so the sum is 1/(1 − r).'; } else { verdict = 'diverges'; why = '|r| ≥ 1: the terms do not go to 0 (nth-term test).'; } }
      if (k === 'p') { const p = +$('sp').value; lset('series', 'pp', p); $('spV').textContent = p.toFixed(2); term = (n) => Math.pow(n, -p); latex = '\\(\\sum_{n=1}^{\\infty} \\frac{1}{n^p}\\)'; verdict = p > 1 ? 'converges' : 'diverges'; why = p > 1 ? 'p > 1 (integral test, like the improper integrals lab).' : 'p ≤ 1: compare with ∫ 1/xᵖ, which diverges.'; if (Math.abs(p - 2) < 0.001) limit = Math.PI * Math.PI / 6; }
      if (k === 'harm') { term = (n) => 1 / n; latex = '\\(\\sum_{n=1}^{\\infty} \\frac1n\\)'; verdict = 'diverges (slowly!)'; why = 'Terms → 0, but that is not enough. Integral test: ∫ 1/x diverges.'; }
      if (k === 'alt') { term = (n) => (n % 2 ? 1 : -1) / n; latex = '\\(\\sum_{n=1}^{\\infty} \\frac{(-1)^{n+1}}{n}\\)'; limit = Math.log(2); verdict = 'converges to ln 2 (conditionally)'; why = 'Alternating series test: terms decrease to 0. Not absolutely convergent (the harmonic series diverges).'; }
      if (k === 'ratio') { term = (n) => n / Math.pow(2, n); latex = '\\(\\sum_{n=1}^{\\infty} \\frac{n}{2^n}\\)'; limit = 2; verdict = 'converges to 2'; why = 'Ratio test: a(n+1)/a(n) → 1/2 < 1.'; }
      const S = []; let s = 0; for (let n = 1; n <= N; n++) { s += term(n); S.push([n, s]); }
      const ys = S.map((q) => q[1]).concat(limit == null ? [] : [limit]); let y0 = Math.min(0, ...ys), y1 = Math.max(...ys); if (y1 - y0 < 1) y1 = y0 + 1; const pad = (y1 - y0) * 0.1;
      plot(svg, { x0: 0, x1: N + 1, y0: Math.max(y0 - pad, -50), y1: Math.min(y1 + pad, 50), layers: (limit != null ? [{ t: 'h', y: limit, c: '#0F8A5F' }] : []).concat([{ t: 'pts', p: S.map(([n]) => [n, term(n)]), c: '#E4572E', r: 2.5 }, { t: 'pts', p: S, c: '#2952E3', r: 3.5 }]) });
      R('<div class="reads"><div class="read"><span>Partial sum S_' + N + '</span><b>' + fmt(s, 4) + '</b></div><div class="read ' + (verdict.startsWith('conv') ? 'good' : 'bad') + '"><span>Series</span><b style="font-size:15px">' + verdict + '</b></div></div><div class="explain formula">' + latex + '</div><div class="explain"><b>Why:</b> ' + why + ' Blue dots are the partial sums \\(S_N\\); coral dots are the terms. A series converges when the blue dots settle on a number' + (limit != null ? ' (green line).' : '.') + '</div>');
    } },
  { id: 'taylor', name: 'Taylor polynomials', week: 11,
    F: { exp: ['eˣ', Math.exp, (k) => 1 / fac(k), Infinity, 'e^x=\\sum_{k=0}^{\\infty}\\frac{x^k}{k!}'], sin: ['sin x', Math.sin, (k) => (k % 2 ? (((k - 1) / 2) % 2 ? -1 : 1) / fac(k) : 0), Infinity, '\\sin x=\\sum_{k=0}^{\\infty}\\frac{(-1)^k x^{2k+1}}{(2k+1)!}'], cos: ['cos x', Math.cos, (k) => (k % 2 ? 0 : ((k / 2) % 2 ? -1 : 1) / fac(k)), Infinity, '\\cos x=\\sum_{k=0}^{\\infty}\\frac{(-1)^k x^{2k}}{(2k)!}'], ln: ['ln(1+x)', (x) => (x > -1 ? Math.log(1 + x) : NaN), (k) => (k === 0 ? 0 : (k % 2 ? 1 : -1) / k), 1, '\\ln(1+x)=\\sum_{k=1}^{\\infty}\\frac{(-1)^{k+1}x^k}{k},\\ -1<x\\le 1'], geo: ['1/(1−x)', (x) => 1 / (1 - x), () => 1, 1, '\\frac{1}{1-x}=\\sum_{k=0}^{\\infty}x^k,\\ |x|<1'] },
    ui() { return seg('Function (centre 0)', Object.entries(this.F).map(([k, v]) => [k, v[0]]), ls('taylor', 'f', 'sin')) + range('tn', 'Degree n', 0, 20, 1, ls('taylor', 'n', 3), ls('taylor', 'n', 3)) + range('tx', 'Evaluate at x', -3, 3, 0.05, ls('taylor', 'x', 1), ls('taylor', 'x', 1)); },
    onSet(v) { lset('taylor', 'f', v); },
    draw(svg, R) {
      const [, f, c, Rad, latex] = this.F[ls('taylor', 'f', 'sin')]; const n = +$('tn').value, x = +$('tx').value; lset('taylor', 'n', n); lset('taylor', 'x', x); $('tnV').textContent = n; $('txV').textContent = x.toFixed(2);
      const T = (t) => { let s = 0; for (let k = 0; k <= n; k++) s += c(k) * Math.pow(t, k); return s; };
      const layers = []; if (isFinite(Rad)) layers.push({ t: 'band', a: -Rad, b: Rad, c: '#0F8A5F', o: 0.1 });
      layers.push({ t: 'fn', f, c: '#0F172A', w: 3 }, { t: 'fn', f: T, c: '#E4572E', w: 2.5 }, { t: 'v', x, c: '#5B6475', w: 1, dash: '4 4' }, { t: 'pts', p: [[x, f(x)]], c: '#0F172A', r: 5 }, { t: 'pts', p: [[x, T(x)]], c: '#E4572E', r: 5 });
      plot(svg, { x0: -4, x1: 4, y0: -3, y1: 4, layers });
      const err = f(x) - T(x);
      R('<div class="reads"><div class="read"><span>f(x)</span><b>' + (isFinite(f(x)) ? fmt(f(x), 5) : 'undefined') + '</b></div><div class="read"><span>Tₙ(x)</span><b>' + fmt(T(x), 5) + '</b></div><div class="read ' + (Math.abs(err) < 0.001 ? 'good' : 'bad') + '"><span>Error</span><b>' + (isFinite(err) ? fmt(err, 5) : '—') + '</b></div><div class="read"><span>Radius of convergence</span><b>' + (isFinite(Rad) ? Rad : '∞') + '</b></div></div><div class="explain formula">\\(' + latex + '\\)</div><div class="explain">The coral curve is the degree-' + n + ' Taylor polynomial. Raise n: it hugs the black curve over a wider range. ' + (isFinite(Rad) ? 'Outside the green band (|x| > ' + Rad + ') adding terms makes it <b>worse</b>: the series diverges there.' : 'This series converges for every x, so any x can be reached with enough terms.') + '</div>');
    } }
];
function fac(k) { let r = 1; for (let i = 2; i <= k; i++) r *= i; return r; }
let labId = store.get('lab', 'riemann');
function drawLab() {
  const L = LABS.find((l) => l.id === labId) || LABS[0]; store.set('lab', L.id);
  $('labNav').innerHTML = LABS.map((l) => '<button data-l="' + l.id + '" aria-pressed="' + (l.id === L.id) + '">Wk ' + l.week + ' · ' + esc(l.name) + '</button>').join('');
  $('labArea').innerHTML = '<div class="lab"><div class="graph"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(L.name) + ' graph" id="lsvg"></svg></div><div class="ctrl"><h3>' + esc(L.name) + '</h3>' + L.ui() + '<div id="lread" style="display:flex;flex-direction:column;gap:10px"></div></div></div>';
  let lastTex = '';
  let texTimer = 0;
  const R = (h) => {
    const box = $('lread'), key = h.replace(/<b>[^<]*<\/b>/g, '');
    if (key === lastTex && box.querySelector('.reads')) {
      // Only the numbers changed: swap the readouts and keep the already-typeset math.
      const tmp = document.createElement('div'); tmp.innerHTML = h;
      box.querySelector('.reads').replaceWith(tmp.querySelector('.reads'));
      return;
    }
    box.innerHTML = h; lastTex = key;
    clearTimeout(texTimer);
    texTimer = setTimeout(() => box.querySelectorAll('.formula,.explain').forEach((el) => tex(el)), 120);
  };
  const redraw = () => L.draw($('lsvg'), R);
  $('labArea').querySelectorAll('input[type=range]').forEach((r) => r.addEventListener('input', redraw));
  $('labArea').querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => { L.onSet(b.dataset.set); drawLab(); }));
  redraw();
}
$('labNav').addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (b) { labId = b.dataset.l; drawLab(); } });

/* ---------- practice ---------- */
const TOPICS = [
  { id: 'basic', name: 'Definite integrals (FTC)', g: ['basic'] }, { id: 'usub', name: 'Substitution', g: ['usub'] }, { id: 'area', name: 'Area between curves', g: ['area'] }, { id: 'ibp', name: 'Integration by parts', g: ['ibp'] }, { id: 'trig', name: 'Trigonometric integrals', g: ['trig'] },
  { id: 'pf', name: 'Partial fractions', g: ['pf'] }, { id: 'vol', name: 'Volumes (disk)', g: ['vol'] }, { id: 'improper', name: 'Improper integrals', g: ['improper'] }, { id: 'technique', name: 'Choose the technique', g: ['technique'] },
  { id: 'mixed1', name: 'Midterm mix (weeks 1–7)', g: ['basic', 'usub', 'area', 'ibp', 'trig', 'pf', 'vol', 'improper', 'technique'] },
  { id: 'geo', name: 'Geometric series', g: ['geo'] }, { id: 'conv', name: 'Converge or diverge?', g: ['conv'] }, { id: 'radius', name: 'Radius of convergence', g: ['radius'] },
  { id: 'mixed2', name: 'Final exam mix (everything)', g: ['basic', 'usub', 'area', 'ibp', 'trig', 'pf', 'vol', 'improper', 'technique', 'geo', 'conv', 'radius'] }
];
let topicId = store.get('topic', 'basic'), prob = null, pstate = {};
let mastery = store.get('mastery', {});
function newProblem() { const t = TOPICS.find((x) => x.id === topicId) || TOPICS[0]; const g = pick(t.g); prob = Object.assign({ gen: g }, GEN[g]()); pstate = { hints: 0, result: null, picked: null, show: false, tries: 0 }; store.set('topic', t.id); }
function record(ok) { const m = mastery[topicId] || { right: 0, total: 0, streak: 0 }; m.total++; if (ok) { m.right++; m.streak++; } else m.streak = 0; mastery[topicId] = m; store.set('mastery', mastery); }
function renderTopics() { $('topics').innerHTML = TOPICS.map((t) => { const m = mastery[t.id]; return '<button data-t="' + t.id + '" aria-pressed="' + (t.id === topicId) + '"><span>' + esc(t.name) + '</span><span class="mastery">' + (m ? m.right + '/' + m.total : '–') + '</span></button>'; }).join(''); }
function renderProblem() {
  if (!prob) newProblem(); renderTopics();
  const t = TOPICS.find((x) => x.id === topicId), m = mastery[topicId] || { right: 0, total: 0, streak: 0 };
  let h = '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center"><h3>' + esc(t.name) + '</h3><div class="stats"><span class="pill">Correct ' + m.right + ' / ' + m.total + '</span><span class="pill">Streak ' + m.streak + '</span></div></div>';
  h += '<div class="q" id="qbox">' + prob.q + '</div>';
  if (prob.mcq) {
    h += '<div class="opts">' + prob.mcq.map((o) => { const cls = pstate.picked == null ? '' : (o === prob.correct ? ' ok' : (o === pstate.picked ? ' no' : '')); return '<button class="opt' + cls + '" data-o="' + esc(o) + '"' + (pstate.picked != null ? ' disabled' : '') + '>' + esc(o) + '</button>'; }).join('') + '</div>';
    if (pstate.picked != null) h += '<div class="fb ' + (pstate.picked === prob.correct ? 'ok' : 'no') + '" id="fbx"><b>' + (pstate.picked === prob.correct ? 'Correct.' : 'Not quite: ' + esc(prob.correct) + '.') + '</b> ' + prob.why + '</div>';
  } else {
    h += '<form class="answer" id="ansForm"><label for="ans" class="muted" style="flex:1 1 100%;font-size:13px;font-weight:600">Your answer</label><input id="ans" autocomplete="off" inputmode="text" placeholder="e.g. 8/3 or 2.667" value="' + esc(pstate.last || '') + '"><button class="btn pri" type="submit">Check</button></form>';
    if (pstate.result) h += '<div class="fb ' + (pstate.result === 'ok' ? 'ok' : 'no') + '" id="fbx" aria-live="polite">' + (pstate.result === 'ok' ? '<b>Correct!</b> Exact answer: <code>' + esc(prob.exact) + '</code>' : (pstate.result === 'bad' ? '<b>Not yet.</b> Try again, take a hint, or see the solution.' : '<b>Could not read that.</b> Use numbers, + − * / ^, ( ), pi, e, ln(), sqrt().')) + '</div>';
    for (let i = 0; i < pstate.hints; i++) h += '<div class="hint" id="h' + i + '"><b>Hint ' + (i + 1) + ':</b> ' + prob.hints[i] + '</div>';
    if (pstate.show) h += '<div class="explain" id="sol"><b>Solution</b><ol class="steps">' + prob.steps.map((s) => '<li>' + s + '</li>').join('') + '</ol></div>';
    h += '<div style="display:flex;flex-wrap:wrap;gap:8px"><button class="btn" id="hintBtn"' + (pstate.hints >= prob.hints.length ? ' disabled' : '') + '>Hint ' + Math.min(pstate.hints + 1, prob.hints.length) + ' of ' + prob.hints.length + '</button><button class="btn" id="solBtn"' + (pstate.show ? ' disabled' : '') + '>Show solution</button></div>';
  }
  h += '<div style="display:flex;justify-content:flex-end"><button class="btn pri" id="nextBtn">Next problem →</button></div>';
  $('probCard').innerHTML = h;
  tex($('probCard'));
}
$('topics').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { topicId = b.dataset.t; newProblem(); renderProblem(); } });
$('probCard').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.o) { if (pstate.picked != null) return; pstate.picked = b.dataset.o; record(b.dataset.o === prob.correct); renderProblem(); }
  if (b.id === 'hintBtn') { pstate.hints++; renderProblem(); }
  if (b.id === 'solBtn') { pstate.show = true; if (pstate.result !== 'ok' && !pstate.counted) { record(false); pstate.counted = true; } renderProblem(); }
  if (b.id === 'nextBtn') { newProblem(); renderProblem(); const a = $('ans'); if (a) a.focus(); }
});
$('probCard').addEventListener('submit', (e) => {
  e.preventDefault(); const raw = $('ans').value; pstate.last = raw;
  const v = /^\s*(inf|infinity|∞)\s*$/i.test(raw) ? Infinity : evalExpr(raw);
  if (Number.isNaN(v)) { pstate.result = 'parse'; renderProblem(); return; }
  const ok = prob.ans === Infinity ? v === Infinity : Math.abs(v - prob.ans) <= 1e-3 * Math.max(1, Math.abs(prob.ans));
  pstate.result = ok ? 'ok' : 'bad';
  if (!pstate.counted) { record(ok); pstate.counted = true; }
  renderProblem();
});

/* ---------- formula cards ---------- */
const CARDS = [
  ['Riemann sum', '\\(\\sum_{i=1}^{n} f(c_i)\\,\\Delta x,\\quad \\Delta x=\\frac{b-a}{n}\\)'], ['Definite integral as a limit', '\\(\\int_a^b f(x)\\,dx=\\lim_{n\\to\\infty}\\sum_{i=1}^n f(c_i)\\Delta x\\)'], ['FTC part 1', '\\(\\frac{d}{dx}\\int_a^x f(t)\\,dt=f(x)\\)'], ['FTC part 2', '\\(\\int_a^b f(x)\\,dx=F(b)-F(a)\\)'],
  ['Sum of first n squares', '\\(\\sum_{i=1}^n i^2=\\frac{n(n+1)(2n+1)}{6}\\)'], ['Substitution (definite)', '\\(\\int_a^b f(g(x))g\'(x)dx=\\int_{g(a)}^{g(b)} f(u)\\,du\\)'], ['Area between curves', '\\(A=\\int_a^b\\left[f(x)-g(x)\\right]dx,\\ f\\ge g\\)'], ['Integration by parts', '\\(\\int u\\,dv=uv-\\int v\\,du\\)'],
  ['\\(\\sin^2x\\) and \\(\\cos^2x\\)', '\\(\\sin^2x=\\frac{1-\\cos2x}{2},\\ \\cos^2x=\\frac{1+\\cos2x}{2}\\)'], ['Trig substitution: \\(\\sqrt{a^2-x^2}\\)', '\\(x=a\\sin\\theta\\)'], ['Trig substitution: \\(\\sqrt{a^2+x^2}\\)', '\\(x=a\\tan\\theta\\)'], ['Trig substitution: \\(\\sqrt{x^2-a^2}\\)', '\\(x=a\\sec\\theta\\)'],
  ['\\(\\int \\sec x\\,dx\\)', '\\(\\ln|\\sec x+\\tan x|+C\\)'], ['\\(\\int \\frac{dx}{a^2+x^2}\\)', '\\(\\frac1a\\tan^{-1}\\frac xa+C\\)'], ['Washer method (about x-axis)', '\\(V=\\pi\\int_a^b\\left[R(x)^2-r(x)^2\\right]dx\\)'], ['p-integral', '\\(\\int_1^\\infty\\frac{dx}{x^p}\\) converges iff \\(p>1\\)'],
  ['Geometric series', '\\(\\sum_{n=0}^\\infty ar^n=\\frac{a}{1-r},\\ |r|<1\\)'], ['nth-term test', 'If \\(a_n\\not\\to0\\), then \\(\\sum a_n\\) diverges (the converse is false!)'], ['p-series', '\\(\\sum\\frac1{n^p}\\) converges iff \\(p>1\\)'], ['Ratio test', '\\(\\rho=\\lim\\left|\\frac{a_{n+1}}{a_n}\\right|\\): \\(\\rho<1\\) converges, \\(\\rho>1\\) diverges, \\(\\rho=1\\) no conclusion'],
  ['Alternating series test', '\\(b_n\\) decreasing and \\(b_n\\to0\\) \\(\\Rightarrow\\sum(-1)^{n}b_n\\) converges'], ['Taylor series at a', '\\(\\sum_{k=0}^\\infty\\frac{f^{(k)}(a)}{k!}(x-a)^k\\)'], ['Maclaurin: \\(e^x\\)', '\\(\\sum_{k=0}^\\infty\\frac{x^k}{k!}\\), all x'], ['Maclaurin: \\(\\sin x\\)', '\\(x-\\frac{x^3}{3!}+\\frac{x^5}{5!}-\\cdots\\), all x']
];
let deck = store.get('deck', CARDS.map((_, i) => i)), flip = false, known = store.get('known', {});
function renderCard() {
  const i = deck[0], c = CARDS[i];
  $('fc').className = 'fc' + (flip ? ' back' : '');
  $('fc').innerHTML = flip ? '<small>Answer</small><div style="font-size:20px">' + c[1] + '</div>' : '<small>Card · tap to flip</small><div style="font-size:22px;font-weight:600">' + c[0] + '</div>';
  $('fcStat').textContent = Object.keys(known).length + ' of ' + CARDS.length + ' marked "Got it" at least once';
  $('deck').innerHTML = CARDS.map((x, k) => '<button data-c="' + k + '" aria-pressed="' + (k === i) + '"><span>' + x[0] + '</span><span>' + (known[k] ? '✓' : '') + '</span></button>').join('');
  tex($('fc')); tex($('deck'));
}
const flipCard = () => { flip = !flip; renderCard(); };
$('fc').addEventListener('click', flipCard);
$('fc').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipCard(); } });
$('fcAgain').addEventListener('click', () => { const i = deck.shift(); deck.splice(Math.min(3, deck.length), 0, i); flip = false; store.set('deck', deck); renderCard(); });
$('fcGood').addEventListener('click', () => { const i = deck.shift(); deck.push(i); known[i] = true; store.set('known', known); flip = false; store.set('deck', deck); renderCard(); });
$('deck').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { const k = +b.dataset.c; deck = [k].concat(deck.filter((x) => x !== k)); flip = false; store.set('deck', deck); renderCard(); } });

/* ---------- grade calculator ---------- */
const gIds = ['gA', 'gM', 'gF', 'gT'];
const gSaved = store.get('grade', null); if (gSaved) gIds.forEach((id) => { if (gSaved[id] !== undefined) $(id).value = gSaved[id]; });
function calcGrade() {
  const v = {}; gIds.forEach((id) => { v[id] = Math.max(0, Math.min(100, parseFloat($(id).value) || 0)); }); store.set('grade', v);
  const A = 0.1 * v.gA + 0.3 * v.gM + 0.6 * v.gF, B = 0.1 * v.gA + 0.1 * v.gM + 0.8 * v.gF;
  $('gradeA').textContent = A.toFixed(1) + '%'; $('gradeB').textContent = B.toFixed(1) + '%';
  $('schA').classList.toggle('win', A >= B); $('schB').classList.toggle('win', B > A);
  const needA = (v.gT - 0.1 * v.gA - 0.3 * v.gM) / 0.6, needB = (v.gT - 0.1 * v.gA - 0.1 * v.gM) / 0.8, need = Math.max(0, Math.min(needA, needB));
  $('need').innerHTML = need > 100 ? 'With these assignment and midterm marks, <b>' + v.gT + '%</b> is out of reach even with 100% on the final. Aim for <b>' + Math.min(100, (0.1 * v.gA + Math.max(0.3 * v.gM + 60, 0.1 * v.gM + 80))).toFixed(1) + '%</b> maximum.' : 'To reach <b>' + v.gT + '%</b> you need at least <b>' + need.toFixed(1) + '%</b> on the final (using scheme ' + (needA <= needB ? 'A' : 'B') + ').';
}
gIds.forEach((id) => $(id).addEventListener('input', calcGrade));

/* ---------- start ---------- */
renderPlan(); calcGrade();
const route = () => { const [start, sub] = location.hash.slice(1).split('/'); if (start === 'lectures' && sub) lecId = sub; if (start === 'exercises' && sub) exSec = sub; if (TABS.includes(start) || !start) showTab(TABS.includes(start) ? start : 'plan'); };
window.addEventListener('hashchange', route); route();
