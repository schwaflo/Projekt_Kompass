import { test, gleich, assert } from './harness.js';
import '../strategie/kern.js';
import '../strategie/methoden.js';
import { library, evaluate, recommend, advice } from '../studio/library.js';
import { graphic } from '../studio/graphic.js';
const plan = (brief, values = {}) => ({ brief, facts: [], ideas: [], decisions: [], ...values });
const row = (a, ...values) => ({ a, b: 'Grund', c: 'Test', values });
test('Studio: Verantwortung vor Website, Weg vor allgemeinem Kontakt', () => {
  gleich(recommend(plan('Wer soll die Pflege der Website in Webflow übernehmen?'))[0].id, 'raci');
  gleich(recommend(plan('Besucher finden den Eingang nicht'))[0].id, 'journey');
  gleich(
    recommend(plan('Wir bauen eine Website', { decisions: ['Wer soll die Pflege übernehmen?'] }))[0].id,
    'raci',
  );
});
test('Studio: Kostenwunsch und Ausschluss', () => {
  const p = plan('Monatliche Kosten und Lizenz vergleichen');
  gleich(recommend(p)[0].id, 'kosten');
  p.noCosts = true;
  assert(!recommend(p).some((h) => h.id === 'kosten'));
});
test('Studio: Fehlende Werte sind keine Nullen', () => {
  const list = [row('A', 20, 10), row('B', 0, null)];
  gleich(evaluate('kosten', list).total, null);
  list[1].values[1] = 0;
  gleich(evaluate('kosten', list).total, 140);
  gleich(evaluate('journey', [row('Start', 4), row('Ziel', 1)]).first.a, 'Ziel');
  assert(advice('matrix', [row('A', null, 2)]).includes('fehlen'));
});
test('Studio: Richtige Priorität je Matrix', () => {
  const list = [row('Teuer', 5, 5), row('Einfach', 1, 5)];
  gleich(evaluate('matrix', list).first.a, 'Einfach');
  gleich(evaluate('premortem', list).first.a, 'Teuer');
});
test('Studio: Jede Methode rendert ohne LLM, Nutzereingaben bleiben Text', () => {
  for (const id of Object.keys(library)) {
    const svg = graphic(id, [row('<script>', 2, 4), row('Offen', null, null)], 'Test');
    assert(svg.includes('&lt;script&gt;') && !/<script>|NaN|undefined/.test(svg), id);
    assert(advice(id, []));
  }
});
test('Studio: SVG-Export benennt Projekt und Maßstab auch außerhalb der App', () => {
  const svg = graphic('journey', [row('Start', 1)], 'Museum & Gäste', true);
  assert(svg.includes('Museum &amp; Gäste') && svg.includes('5 = sehr gut'));
});
