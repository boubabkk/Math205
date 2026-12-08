import { describe, it, expect } from 'vitest';
import { GEN, frac } from '../../src/lib/generators.js';
import { evalExpr } from '../../src/lib/evaluate.js';

describe('practice generators', () => {
  it('reduces fractions', () => {
    expect(frac(6, 8)).toBe('3/4');
    expect(frac(10, 5)).toBe('2');
    expect(frac(-3, 6)).toBe('-1/2');
  });

  it.each(Object.keys(GEN))('%s: 300 random problems all have a matching exact answer', (name) => {
    for (let i = 0; i < 300; i++) {
      const p = GEN[name]();
      expect(p.q).toBeTruthy();
      if (p.mcq) { expect(p.mcq).toContain(p.correct); expect(p.why).toBeTruthy(); continue; }
      const v = p.exact === 'inf' ? Infinity : evalExpr(p.exact);
      if (p.ans === Infinity) expect(v).toBe(Infinity);
      else expect(Math.abs(v - p.ans)).toBeLessThan(1e-9 * Math.max(1, Math.abs(p.ans)));
      expect(p.hints.length).toBeGreaterThan(0);
      expect(p.steps.length).toBeGreaterThan(0);
    }
  });
});
