import type { Control, Draft } from './answers';
import { controls } from './entries';
import { btn, details, div, el, field, fullQuestion, h1, h2, p, row, tick } from './elements';
import { conditionalMoney, earlierAmounts, earlierCause, foreign, foreignKeys, pensionPoints } from './foreignPensions';
import { pensionSteps, prefixes } from './pensions';

const extras = ['longTerm','exemptAmount','sourceExempt','eligibleTax','taxConditions'];
const names: Record<string,string> = {
  country:'Country',kind:'Pension type',amount:'Gross pension',taxPaid:'Foreign tax paid',
  meetsConditions:'Pension conditions',longTerm:'U.S. Social Security history',exemptAmount:'Tax-free in Canada',
  sourceExempt:'Exempt in the paying country',eligibleTax:'Tax that counts for the credit',taxConditions:'Tax conditions',
};
const kinds = { socialSecurity:'Social security',other:'Other pension' };
const slipName = (path: string) => {
  const [id,i] = path.split('.');
  return (id === 't3Slips' ? 'T3' : 'T5') + ' ' + (Number(i) + 1) + ' · Treaty exemption';
};

function render(d: Draft, c: Control) {
  const path = c.path;
  const key = path.split('.')[2]!;
  const value = d.values[path];
  const prompt = c.prompt!;
  if (c.statements) return el('fieldset', { id:path, tabindex:'-1' },
    el('legend', {}, prompt.split('\n')[0]!),
    p('Tick every statement you can confirm. When you continue, an unticked statement means No.'),
    ...pensionPoints(prompt).flatMap(({text,note},i) => [
      tick(path + '-' + i,text,!!d.ticks[path]?.[text]), note && p(note)]));
  if (key === 'kind') return el('fieldset', {},el('legend',{},prompt),
    p('Choose Social security for U.S. Social Security. Choose Other pension for all other pensions, including the UK State Pension.'),
    ...Object.entries(kinds).map(([k,text]) =>
    el('label',{class:'choice'},el('input',{type:'radio',name:path,value:k,checked:value === k}),text)));
  if (key === 'treatyExempt') return fullQuestion(path,slipName(path) + ' · ' + prompt,value);
  if (key === 'longTerm' || key === 'sourceExempt') {
    const choice = fullQuestion(path,prompt,value);
    choice.append(el('label',{class:'choice'},el('input',{type:'radio',name:path,value:'unsure',checked:value === 'unsure'}),'Unsure'));
    if (key === 'sourceExempt' && /[1-9]/.test(d.values[path.replace('sourceExempt','taxPaid')] ?? ''))
      choice.querySelector('legend')!.after(p('If the treaty exempts this pension in the paying country, choose Yes even if tax was taken off. Ask that country’s tax authority about a refund.'));
    return choice;
  }
  const help = prompt.split('\n');
  const first = key === 'eligibleTax' ? help.pop()! : help.shift()!;
  const [label,rest] = first.split(/(?<=\?) (.*)/);
  if (rest) help.unshift(rest);
  const box = field(path,label!,value === 'unsure' ? '' : value,key === 'country' ? 'text' : 'decimal');
  const input = box.querySelector('input')!;
  if (key === 'country') help.push('Use GBR for the United Kingdom.');
  const records = (line: string) => /^(Start with your foreign tax assessment|If your assessment|If that country's tax year)/.test(line);
  const example = (line: string) => line.startsWith('For example,');
  const notes = key !== 'eligibleTax' ? help.map(line => p(line)) : [
    ...help.filter(line => !records(line) && !example(line)).map(line => p(line)),
    details('Which tax records to use', ...help.filter(records).map(line => p(line))),
    details('Treaty limit example', ...help.filter(example).map(line => p(line))),
  ];
  box.querySelector('.input')!.before(...notes);
  if (conditionalMoney(path)) {
    const unsure = value === 'unsure';
    if (unsure) { input.readOnly = true; input.placeholder = 'Unsure'; }
    const change = btn(unsure ? 'Enter an amount instead' : 'Unsure','unsure:' + path);
    change.disabled = !unsure && !!value;
    box.append(change,el('small',{},'Clear the amount first if you want to choose Unsure.'));
  }
  return box;
}

const visible = (d: Draft) => controls(d).filter(c => c.page === foreign && c.path !== foreign).map(({page,...c}) => c);
function earlier(d: Draft, path: string, current: Control[]) {
  const label = names[path.split('.')[2]!]!;
  return div('notice', p(label + ' · ' + d.values[path] + '. Your current answers no longer ask for this amount.'),
    btn('Clear earlier amount','clear-amount:' + path,'outline'), btn('Go back and change my answer','focus:' + earlierCause(d,current,path)));
}

function update(d: Draft, root: ParentNode, current: Control[]) {
  const byPath = new Map(current.map(c => [c.path,c]));
  const old = earlierAmounts(d,current);
  for (const slot of root.querySelectorAll<HTMLElement>('[data-prompt]')) {
    const path = slot.dataset.prompt!;
    const control = byPath.get(path);
    const stale = old.includes(path);
    const key = JSON.stringify([control?.prompt,stale && [d.values[path],earlierCause(d,current,path)],conditionalMoney(path) && d.values[path] === 'unsure']);
    if (slot.dataset.key !== key) {
      slot.dataset.key = key;
      slot.replaceChildren(...control ? [render(d,control)] : stale ? [earlier(d,path,current)] : []);
    }
    if (control && conditionalMoney(path)) slot.querySelector('button')!.disabled = !!d.values[path] && d.values[path] !== 'unsure';
  }
  const investments = root.querySelector<HTMLElement>('#pension-investments')!;
  const treaty = current.filter(c => c.path.endsWith('.treatyExempt'));
  // Keep a pending click on the same question when focus leaves a money field.
  const key = JSON.stringify(treaty.map(c => [c.path,c.prompt]));
  if (key !== investments.dataset.key) {
    investments.dataset.key = key;
    investments.replaceChildren(...treaty.length ? [h2('Investments from the same country'),...treaty.map(c => render(d,c))] : []);
  }
}

export function foreignPage(d: Draft) {
  const current = visible(d);
  const body = div('pensions', h1(pensionSteps.foreignPensions), p('Have your foreign pension statements and tax records handy.','lead'),
    p('Enter one pension at a time. Use Canadian dollars.'),
    ...prefixes(d,foreign).map((at,i) => el('section',{id:'row-' + i}, h2('Pension ' + (i+1)),
      ...foreignKeys.map(key => render(d,current.find(c => c.path === at + key)!)),
      ...extras.map(key => el('div',{'data-prompt':at + key})),
      btn('Remove pension ' + (i+1),'remove:' + i))),
    btn('+ Add pension','add','outline'),el('div',{id:'pension-investments'}));
  update(d,body,current);
  return [body];
}

export function updateForeign(d: Draft) {
  update(d,document,visible(d));
}

export function foreignReview(d: Draft) {
  const current = visible(d);
  const value = (c: Control) => {
    if (c.statements) {
      const ticks = d.ticks[c.path] ?? {};
      if (c.statements.some(s => !Object.hasOwn(ticks,s))) return 'Blank';
      return c.statements.every(s => ticks[s]) ? 'Yes' : 'No';
    }
    const answer = d.values[c.path];
    if (!answer) return 'Blank';
    if (c.path.endsWith('.kind')) return kinds[answer as keyof typeof kinds];
    return answer === 'true' ? 'Yes' : answer === 'false' ? 'No' : answer === 'unsure' ? 'Unsure' : answer;
  };
  return [...prefixes(d,foreign).flatMap((at,i) => [h2('Pension ' + (i+1)),
    ...current.filter(c => c.path.startsWith(at)).map(c => row(names[c.path.split('.')[2]!]!,value(c)))]),
    ...current.filter(c => c.path.endsWith('.treatyExempt')).map(c => row(slipName(c.path),value(c)))];
}
