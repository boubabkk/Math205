import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { evalExpr, parseBank, checkAnswer } from '../../src/lib/evaluate.js';

const BANK = parseBank(readFileSync('src/data/bank.txt', 'utf8'));
const SECTIONS = ['5.1', '5.2', '5.3', '4.8', '5.4', '5.5', '5.6', '8.1', '8.2', '8.3', '8.4', '8.5', '6.1', '8.8', '10.1', '10.2', '10.3', '10.4', '10.5', '10.6', '10.7', '10.8'];
const simpson = (f, a, b, n = 20000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return (s * h) / 3; };

describe('exercise bank', () => {
  it('covers every section of the outline with easy, medium and hard problems', () => {
    expect(BANK.length).toBe(262);
    for (const sec of SECTIONS) {
      const ps = BANK.filter((p) => p.sec === sec);
      expect(ps.length, sec).toBeGreaterThanOrEqual(11);
      for (const lvl of [1, 2, 3]) expect(ps.some((p) => p.lvl === lvl), sec + ' level ' + lvl).toBe(true);
    }
  });

  it('gives every problem several hints and named solution steps', () => {
    for (const p of BANK) {
      expect(p.hints.length, p.id).toBeGreaterThanOrEqual(2);
      expect(p.steps.length, p.id).toBeGreaterThanOrEqual(2);
      for (const [title, text] of p.steps) { expect(title.length, p.id).toBeGreaterThan(0); expect(text.length, p.id).toBeGreaterThan(0); }
    }
  });

  it('has balanced math delimiters in every question, hint and step', () => {
    for (const p of BANK) {
      const all = [p.q, ...p.hints, ...p.steps.flat()].join(' ');
      expect((all.match(/\\\(/g) || []).length, p.id).toBe((all.match(/\\\)/g) || []).length);
    }
  });

  it('marks exactly one correct option on multiple-choice problems', () => {
    for (const p of BANK.filter((x) => x.type === 'mc')) expect(p.opts, p.id).toContain(p.correct);
  });

  it('accepts its own stated answer on every typed problem', () => {
    for (const p of BANK.filter((x) => x.type !== 'mc')) expect(checkAnswer(p, p.a), p.id + ' ' + p.a).toBe('ok');
  });

  it('has correct values for every definite integral (checked numerically)', () => {
    const ints = BANK.filter((p) => p.type === 'num' && p.chk && p.chk.startsWith('int '));
    expect(ints.length).toBe(30);
    for (const p of ints) {
      const [f, a, b] = p.chk.slice(4).split(';');
      const v = simpson((x) => evalExpr(f, x), evalExpr(a), evalExpr(b));
      expect(Math.abs(v - evalExpr(p.a)), p.id).toBeLessThan(1e-4 * Math.max(1, Math.abs(v)));
    }
  });

  it('has antiderivatives whose derivative really is the integrand', () => {
    const antis = BANK.filter((p) => p.type === 'anti');
    expect(antis.length).toBe(68);
    for (const p of antis) {
      const [a, b] = p.range;
      for (let k = 0; k <= 8; k++) {
        const x = a + (b - a) * (0.05 + (0.9 * k) / 8), h = 1e-5;
        const d = (evalExpr(p.a, x + h) - evalExpr(p.a, x - h)) / (2 * h), f = evalExpr(p.chk, x);
        expect(Math.abs(d - f), p.id + ' at ' + x).toBeLessThan(1e-4 * Math.max(1, Math.abs(f)));
      }
      expect(checkAnswer(p, '2*(' + p.a + ')'), p.id + ' must reject a wrong answer').toBe('bad');
    }
  });
});
