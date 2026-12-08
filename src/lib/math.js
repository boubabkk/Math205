// Loads MathJax (self-hosted copy in /mathjax) once and typesets elements on request.
// Typesetting runs one batch at a time, and elements that have left the page are skipped
// (MathJax measures the page to size formulas, so detached elements come out broken).
let ready = null;
let chain = Promise.resolve();
const queue = new Set();

function load() {
  if (ready) return ready;
  window.MathJax = { tex: { inlineMath: [['\\(', '\\)']] }, svg: { fontCache: 'global' }, startup: { typeset: false } };
  ready = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = import.meta.env.BASE_URL + 'mathjax/tex-svg.js';
    s.async = true;
    s.id = 'mjx';
    s.onload = () => window.MathJax.startup.promise.then(resolve);
    s.onerror = () => resolve();
    document.head.appendChild(s);
  });
  return ready;
}

function flush() {
  chain = chain.then(async () => {
    const els = [...queue].filter((el) => el.isConnected);
    queue.clear();
    if (!els.length || !(window.MathJax && window.MathJax.typesetPromise)) return;
    try { await window.MathJax.typesetPromise(els); } catch (e) { /* keep going */ }
  });
}

export function typeset(el) {
  if (!el) return;
  queue.add(el);
  load().then(flush);
}
