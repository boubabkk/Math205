import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const lectures = readFileSync('src/data/lectures.html', 'utf8');
const starts = readFileSync('src/data/starts.txt', 'utf8').trim().split('\n').map((l) => l.split(' ~ '));
const html = readFileSync('index.html', 'utf8');
const IDS = ['5.1', '5.2', '5.3', '4.8', '5.4', '5.5', '5.6', '8.1', '8.2', '8.3', '8.4', '8.5', '6.1', '8.8', 'strat-int', '10.1', '10.2', '10.3', '10.4', '10.5', '10.6', 'strat-ser', '10.7', '10.8'];

describe('course content', () => {
  it('has a lecture for every section and both strategy lessons', () => {
    for (const id of IDS) expect(lectures, id).toContain('<template id="lec-' + id + '">');
  });
  it('has a complete "Start here" box for every lecture', () => {
    const map = Object.fromEntries(starts.map((s) => [s[0].trim(), s]));
    for (const id of IDS) { expect(map[id], id).toBeTruthy(); expect(map[id].length, id).toBe(5); }
  });
  it('has balanced math delimiters in lectures and the formula sheet', () => {
    for (const text of [lectures, html]) {
      expect((text.match(/\\\(/g) || []).length).toBe((text.match(/\\\)/g) || []).length);
      expect((text.match(/\\\[/g) || []).length).toBe((text.match(/\\\]/g) || []).length);
    }
  });
  it('has worked examples with solutions in every section lecture', () => {
    for (const id of IDS.filter((x) => !x.startsWith('strat'))) {
      const body = lectures.split('<template id="lec-' + id + '">')[1].split('</template>')[0];
      expect((body.match(/<details>/g) || []).length, id).toBeGreaterThanOrEqual(2);
    }
  });
  it('has the formula sheet sections', () => {
    expect((html.match(/class="fs[ "]/g) || []).length).toBe(17);
  });
});
