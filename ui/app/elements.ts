// Pass text to append(), never to the HTML parser.
type Child = string | Node | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string | boolean> = {}, ...children: Child[]) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value !== false) node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children) if (child) node.append(child);
  return node;
}
export const div = (kind: string, ...kids: Child[]) => el('div', { class: kind }, ...kids);
export const p = (text: string, kind = '') => el('p', { class: kind }, text);
export const btn = (label: string, action: string, kind = 'link') =>
  el('button', { type: 'button', class: kind, 'data-go': action }, label);
export const h1 = (title: string) => el('h1', { tabindex: '-1' }, title);
export const h2 = (title: string) => el('h2', {}, title);
export const row = (label: string, text: string) => div('row', el('span', {}, label), el('strong', {}, text));
export const details = (title: string, ...body: Child[]) => el('details', {}, el('summary', {}, title), ...body);
export const tick = (name: string, label: string, checked: boolean) => el('label', { class: 'check' },
  el('input', { type: 'checkbox', name, id: name, checked }), el('span', {}, label));

export const months = 'January February March April May June July August September October November December'.split(' ');
export function question(name: string, text: string, value?: string, choices?: readonly string[], labels?: Record<string,string>) {
  const [first, ...notes] = text.split('\n');
  const title = first!.split(/(?<=\?) /)[0]!;
  const rest = [first!.slice(title.length).trim(), ...notes].filter(Boolean);
  const help = rest.length ? details('Read the details', ...rest.map(line => p(line))) : undefined;
  if (choices) {
    return div('field', el('label', { for: name }, el('b', {}, title)), help,
      el('select', { name, id: name }, el('option', { value: '' }, 'Choose…'),
        ...choices.map(key => el('option', { value: key, selected: key === value },
          labels?.[key] ?? (name.endsWith('birthMonth') || name === 'cppElection.month' && key !== 'unsure' ? months[Number(key)-1] : key === 'commonLaw' ? 'Common-law' : key[0]!.toUpperCase() + key.slice(1))))));
  }
  return el('fieldset', {}, el('legend', {}, title), help, ...['true', 'false'].map(key =>
    el('label', { class: 'choice' }, el('input', { name, id: name + key, type: 'radio', value: key, checked: value === key }),
      key === 'true' ? 'Yes' : 'No')));
}

export function fullQuestion(path: string, prompt: string, answer?: string, choices?: readonly string[]) {
  const control = question(path, prompt, answer, choices);
  const info = control.querySelector('details');
  if (info) info.replaceWith(...info.querySelectorAll('p'));
  return control;
}

export function field(name: string, label: string, value = '', mode = 'decimal') {
  return div('field', el('label', { for: name }, el('b', {}, label)),
    el('span', { class: 'input' }, mode === 'decimal' && '$',
      el('input', { name, id: name, inputmode: mode, 'data-person': mode === 'text', value })));
}
