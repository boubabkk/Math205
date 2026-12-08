import { describe, it, expect } from 'vitest';
import { evalExpr, checkAnswer } from '../../src/lib/evaluate.js';

describe('evalExpr', () => {
  const cases = [
    ['8/3', 8 / 3], ['e-1', Math.E - 1], ['2e-1', 2 * Math.E - 1], ['pi/2', Math.PI / 2], ['8pi/3', (8 * Math.PI) / 3],
    ['sqrt(2)', Math.SQRT2], ['2sqrt(2)', 2 * Math.SQRT2], ['ln(3)', Math.log(3)], ['2^3', 8], ['-(1/2)', -0.5],
    ['3(2+1)', 9], ['(1+2)(3)', 9], ['e^-6', Math.exp(-6)], ['√2', Math.SQRT2], ['π', Math.PI],
  ];
  it.each(cases)('reads %s', (src, want) => expect(evalExpr(src)).toBeCloseTo(want, 12));

  it('reads functions of x', () => {
    expect(evalExpr('x^3/3', 2)).toBeCloseTo(8 / 3);
    expect(evalExpr('xe^x', 2)).toBeCloseTo(2 * Math.exp(2));
    expect(evalExpr('sin(x)^2', 2)).toBeCloseTo(Math.sin(2) ** 2);
    expect(evalExpr('tan^-1(x)', 2)).toBeCloseTo(Math.atan(2));
    expect(evalExpr('arctan(x)', 2)).toBeCloseTo(Math.atan(2));
    expect(evalExpr('1/2 ln(x^2+1)', 2)).toBeCloseTo(0.5 * Math.log(5));
    expect(evalExpr('ln(abs(x))+C', -2)).toBeCloseTo(Math.log(2));
    expect(evalExpr('sec(x)', 1)).toBeCloseTo(1 / Math.cos(1));
  });

  it('rejects junk instead of guessing', () => {
    for (const bad of ['', 'abc', '1/0+', 'sin x', '((1)', 'x']) expect(Number.isNaN(evalExpr(bad))).toBe(true);
  });
});

describe('checkAnswer', () => {
  const num = { type: 'num', a: '8/3' };
  it('accepts exact and decimal forms of a number', () => {
    expect(checkAnswer(num, '8/3')).toBe('ok');
    expect(checkAnswer(num, '2.6667')).toBe('ok');
    expect(checkAnswer(num, '2.5')).toBe('bad');
    expect(checkAnswer(num, 'two')).toBe('parse');
  });
  it('handles infinity answers', () => {
    const p = { type: 'num', a: 'inf' };
    expect(checkAnswer(p, 'inf')).toBe('ok');
    expect(checkAnswer(p, '∞')).toBe('ok');
    expect(checkAnswer(p, '5')).toBe('bad');
  });
  it('accepts any antiderivative, whatever the constant', () => {
    const p = { type: 'anti', a: '(x-1)e^x', range: [-2, 2] };
    expect(checkAnswer(p, 'xe^x - e^x')).toBe('ok');
    expect(checkAnswer(p, 'xe^x - e^x + 42')).toBe('ok');
    expect(checkAnswer(p, 'xe^x - e^x + C')).toBe('ok');
    expect(checkAnswer(p, 'xe^x')).toBe('bad');
    expect(checkAnswer(p, '5')).toBe('bad');
    expect(checkAnswer(p, 'xe^(')).toBe('parse');
  });
});
