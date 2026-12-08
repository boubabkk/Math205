// @vitest-environment jsdom
// Runs the real app module in a simulated browser and drives it like a user would.
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';

const tick = () => new Promise((r) => setTimeout(r, 0));
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));

beforeAll(async () => {
  const html = readFileSync('index.html', 'utf8');
  document.body.innerHTML = html.split('<body>')[1].split('<script type="module"')[0];
  window.scrollTo = () => {};
  localStorage.clear();
  await import('../../src/main.js');
  await tick();
});

describe('app (integration)', () => {
  it('opens on the 12-week plan', () => {
    expect($('#plan').hidden).toBe(false);
    expect($$('.week').length).toBe(12);
  });

  it('switches views from the side menu', () => {
    for (const v of ['lectures', 'formulas', 'exercises', 'labs', 'practice', 'cards', 'grade', 'plan']) {
      click($(`.nav-link[data-view="${v}"]`));
      expect($('#' + v).hidden, v).toBe(false);
      expect($(`.nav-link[data-view="${v}"]`).getAttribute('aria-current')).toBe('page');
    }
  });

  it('ticks a textbook problem and remembers it', () => {
    click($('#t-plan') || $('.nav-link[data-view="plan"]'));
    const b = $('.prob'); click(b);
    expect($('.prob').getAttribute('aria-pressed')).toBe('true');
    expect(JSON.parse(localStorage.getItem('m205-ticks'))[b.dataset.k]).toBe(true);
  });

  it('shows a lecture with its Start-here box and reveals the example one step at a time', () => {
    location.hash = '#lectures/8.2'; window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect($('#lesson h2').textContent).toBe('Integration by Parts');
    expect($('#lesson .start')).toBeTruthy();
    const w = $('#lesson .lsol'); const total = +w.dataset.t;
    click(w.querySelector('[data-ls=next]'));
    expect(w.querySelectorAll('li:not([hidden])').length).toBe(1);
    click(w.querySelector('[data-ls=all]'));
    expect(w.querySelectorAll('li:not([hidden])').length).toBe(total);
    click($('#readBtn'));
    expect($('#progText').textContent).toBe('1 of 24 lectures read');
  });

  it('checks exercise answers, gives hints one by one, and saves progress', () => {
    location.hash = '#exercises/5.2'; window.dispatchEvent(new HashChangeEvent('hashchange'));
    const card = () => $('.exc');
    expect($$('.exc').length).toBe(12);
    card().querySelector('input').value = '14';
    card().querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(card().querySelector('.fb.no')).toBeTruthy();
    click(card().querySelector('[data-act=hint]'));
    click(card().querySelector('[data-act=hint]'));
    expect(card().querySelectorAll('.hint').length).toBe(2);
    click(card().querySelector('[data-act=step]'));
    expect(card().querySelectorAll('.sol-steps li').length).toBe(1);
    card().querySelector('input').value = '15';
    card().querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(card().querySelector('.fb.ok')).toBeTruthy();
    expect(Object.keys(JSON.parse(localStorage.getItem('m205-exd'))).length).toBe(1);
    expect($('#exTotal').textContent).toBe('1 of 262 solved');
  });

  it('filters exercises by level', () => {
    click($('#exLv [data-lv="3"]'));
    expect($$('.exc .lv3').length).toBe($$('.exc').length);
  });

  it('computes both grading schemes and the final mark needed', () => {
    click($('.nav-link[data-view="grade"]'));
    const set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input')); };
    set('#gA', 90); set('#gM', 50); set('#gF', 90); set('#gT', 85);
    expect($('#gradeA').textContent).toBe('78.0%');
    expect($('#gradeB').textContent).toBe('86.0%');
    expect($('#need').textContent).toContain('88.8%');
  });

  it('updates a lab readout when a slider moves', () => {
    click($('.nav-link[data-view="labs"]'));
    click($('[data-l="riemann"]'));
    const before = $('#lread .read b').textContent;
    const r = $('#rn'); r.value = '60'; r.dispatchEvent(new Event('input'));
    expect($('#lread .read b').textContent).not.toBe(before);
  });
});
