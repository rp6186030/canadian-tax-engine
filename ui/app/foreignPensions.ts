// The question reader can see incomplete rows. Only the controls it returns
// reach the ordinary entry reader, which validates everything again.
import { Reader } from '../../engine/input/reader';
import { FOREIGN_PENSION_QUESTIONS as q, foreignPensions } from '../../engine/input/sections/foreignPensions';
import { pensionTaxPrompts } from '../../engine/input/sections/foreignPensionTax';
import { subject, type Control, type Draft } from './answers';
import { dollars } from './entries';
import { wording } from './questions';

export const foreign = 'foreignPensions';
export const foreignRow = (i: number) => foreign + '.' + i + '.';
export const foreignKeys = ['country','kind','amount','taxPaid','meetsConditions'] as const;
export const conditionalMoney = (path: string) => /^foreignPensions\.\d+\.(exemptAmount|eligibleTax)$/.test(path);
export const foreignTick = (path: string) => /^foreignPensions\.\d+\.(meetsConditions|taxConditions)$/.test(path);

// Keep the survivor example and blank-tax explanation outside the
// labels. The first pension bullet contains two separate statements.
export function pensionPoints(prompt: string) {
  const points = prompt.split('\n- ').slice(1);
  if (prompt !== q.meetsConditions) return points.map(text => ({ text, note:'' }));
  const [regular,excluded,...survivor] = points[0]!.split(/(?<=\.) /);
  const [paid,...empty] = points[1]!.split(/(?<=\.) /);
  return [{ text:regular!,note:'' },{ text:excluded!,note:survivor.join(' ') },
    { text:paid!,note:empty.join(' ') }, ...points.slice(2).map(text => ({text,note:''}))];
}

function checklist(path: string, prompt: string) {
  return { path, prompt, statements:pensionPoints(prompt).map(point => point.text) };
}

// An absent, unticked or outdated confirmation cannot bring another
// pension or an investment into a country's credit questions.
function confirmed(d: Draft, path: string, prompt: string) {
  const { statements } = checklist(path,prompt);
  return d.subjects[path] === subject(d,path) && statements.length > 0 &&
    statements.every(text => d.ticks[path]?.[text] === true);
}

export function foreignControls(d: Draft): Control[] {
  const controls: Control[] = [{ path: foreign }];
  for (let i = 0; i < (d.counts[foreign] ?? 0); i++) {
    const at = foreignRow(i);
    for (const key of foreignKeys) controls.push(key === 'meetsConditions'
      ? checklist(at + key, q[key]) : {path: at + key, prompt: q[key]});
  }
  return controls;
}

export function foreignFollowUps(d: Draft, investments: Record<string,unknown>, asked: ReadonlySet<string>) {
  const rows = [];
  const indexes: number[] = [];
  for (let i = 0; i < (d.counts[foreign] ?? 0); i++) {
    const at = foreignRow(i);
    const v = (key: string) => d.values[at + key];
    if (!confirmed(d,at + 'meetsConditions',q.meetsConditions)) continue;
    const money = (key: string) => dollars(v(key) ?? '') ?? null;
    const answer = (key: string) => v(key) === 'true' ? true : v(key) === 'false' ? false : null;
    const row = { country:v('country'), kind:v('kind'), amount:money('amount'), taxPaid:money('taxPaid'),
      meetsConditions:true, longTerm:answer('longTerm'), exemptAmount:money('exemptAmount'),
      sourceExempt:answer('sourceExempt'), eligibleTax:money('eligibleTax') };
    const p = foreignPensions.read(new Reader(),[row],foreign,false)?.[0];
    if (!p) continue;
    const tax = pensionTaxPrompts(p);
    rows.push({ ...row, eligibleTax: tax.eligibleTax ? row.eligibleTax : null, taxConditions: !!tax.taxConditions && confirmed(d,at + 'taxConditions',tax.taxConditions) });
    indexes.push(i);
  }
  const { prompts } = wording({ ...investments, foreignPensions:rows }, [], undefined, {});
  const result: Control[] = [];
  for (const [name,prompt] of Object.entries(prompts)) {
    const [,index,key] = name.split('.');
    if (name.endsWith('.treatyExempt') && !asked.has(name)) result.push({ path:name, prompt });
    if (!name.startsWith(foreign + '.') || key === 'taxPaid' || key === 'meetsConditions') continue;
    const path = foreignRow(indexes[Number(index)]!) + key;
    result.push(key === 'taxConditions' ? checklist(path,prompt) : { path, prompt, nullable:true });
  }
  return result.map(control => ({ ...control, page:foreign as typeof foreign }));
}

export function earlierAmounts(d: Draft, controls: readonly {path:string}[]) {
  const active = new Set(controls.map(c => c.path));
  return Object.keys(d.values).filter(path => conditionalMoney(path) && !active.has(path) &&
    d.values[path] && d.values[path] !== 'unsure');
}

export function earlierCause(d: Draft, current: readonly {path:string}[], path: string) {
  const at = path.slice(0,path.lastIndexOf('.') + 1);
  const has = (key: string) => current.some(c => c.path === at + key);
  if (has('longTerm')) return at + 'kind';
  if (has('sourceExempt')) return at + 'sourceExempt';
  if (has('exemptAmount')) return at + (d.values[at + 'taxPaid'] && /[1-9]/.test(d.values[at + 'taxPaid']!) ? 'exemptAmount' : 'taxPaid');
  if (!d.values[at + 'country'] || !d.values[at + 'kind'] || !d.values[at + 'amount']) return at + 'country';
  return at + 'meetsConditions-0';
}
