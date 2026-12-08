// Copies MathJax's tex-svg bundle into public/ so the site serves it itself (no CDN needed).
import { cpSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const src = dirname(require.resolve('mathjax/es5/tex-svg.js'));
mkdirSync('public/mathjax', { recursive: true });
cpSync(join(src, 'tex-svg.js'), 'public/mathjax/tex-svg.js');
console.log('MathJax copied to public/mathjax');
