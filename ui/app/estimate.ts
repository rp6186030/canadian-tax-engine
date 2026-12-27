import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn, previewSocialAssistance } from '../../engine/return';
import { allocateAssistance, assistanceWarnings } from '../../engine/federal/social-assistance';
import { checkComparisonEntries } from '../../engine/input/check-input';
import { parseDollars } from '../../engine/money';
import { pageFor, type Draft, type Form, type Page } from './answers';
import { invalidate, toEntries, unfinished, type Ready } from './entries';
import { familyBox, claimant } from './family';
import { fieldAt } from './fields';
import { assistanceBox } from './assistance';
import { dollars } from './dollars';

export function locate(field: string, draft: Draft, form: Form = [],code?: string) {
  const path = assistanceBox(familyBox(field.replace(/\[(\d+)\]/g, '.$1'),draft,code),draft);
  if (path === claimant || path === 'benefits.hasChildren') return {page:pageFor(path,draft.selected),box:path};
  if (path === 'tuition.livedInSaskatchewanAtEndOf2024')
    return {page:'about', box:'questions.livedOutsideSaskatchewanAtEndOf2024'};
  if (path === 'pick') return { page: 'pick', box: 'pickedAll' };
  if (['about', 'year', 'scope'].includes(path)) return { page: path, box: path };
  const page = pageFor(path, draft.selected);
  if (page === 'review') return { page, box: 'review' };
  if (path === 'scholarships') return { page, box: 'scholarships.fullTimeExempt' };
  if (path === 'cppElection') return { page, box: 'cppElection.receivedRetirementPensionAllYear' };
  const control = form.find(c => c.path === path) ?? form.find(c => c.path.startsWith(path + '.'));
  if (control) return { page: control.page ?? page, box: control.path };
  if (fieldAt(path) || path === 'taxYear') return { page, box: path };
  return { page, box: page };
}

// calculateReturn accepts unknown. Restrict the only call in the app to complete entries.
const rates = () => ({ federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) });
function calculate(ready: Ready) {
  return calculateReturn(ready.entries, rates());
}

export function previewAssistance(entries: Ready['entries'], finalIncome?: string) {
  const files = rates();
  const figure = previewSocialAssistance(entries,files);
  const amount = dollars(finalIncome ?? '');
  if (figure.status !== 'allocation' || !amount || amount.startsWith('-')) return { figure };
  const checked = checkComparisonEntries(entries);
  if (checked.status !== 'supported' || !checked.input.partner) return { figure };
  const input = {...checked.input, partner:{...checked.input.partner, netIncome:parseDollars(amount)}};
  return { figure, note:assistanceWarnings(input,allocateAssistance(input,files))[0]?.message };
}

const failure = { status: 'error', message: 'We could not work out an estimate. Your entries are kept. Try again.' } as const;

export function estimate(draft: Draft, form: Form = []) {
  try {
    const ready = toEntries(draft, form);
    const { leftOut } = ready;
    const link = <T extends { field: string }>(item: T) => ({ ...item, ...locate(item.field, draft, form) });
    if (ready.kind === 'invalid') return { status: 'invalid', problems: ready.problems.map(link), leftOut } as const;
    const result = calculate(ready);
    switch (result.status) {
      case 'invalid': return { status: result.status, problems: result.problems.map(link), leftOut } as const;
      case 'unsupported': return { status: result.status, reasons: result.reasons.map(link), leftOut } as const;
      case 'estimate': {
        const { result: ledger, ...summary } = result;
        return { ...summary, lines: ledger.lines, leftOut };
      }
    }
  } catch {
    return failure;
  }
}

export type ScreenResult = ReturnType<typeof estimate>;

// Use one edit path for names, selection, repeated rows and answers. Rebuild
// every topic so that a later edit can reopen an earlier step.
export function session(draft: Draft, form: Form = []) {
  let result: ScreenResult | undefined;
  return {
    get result() { return result; },
    run() {
      result = undefined;
      try { result = estimate(draft, form); } catch { result = failure; }
      return result;
    },
    edit(page: Page, change: (draft: Draft) => void) {
      result = undefined;
      delete draft.finished[page];
      const selected = [...draft.selected];
      const before = { ...draft.values };
      try {
        change(draft);
        if (JSON.stringify(selected) !== JSON.stringify(draft.selected)) {
          delete draft.values.pickedAll;
          delete draft.finished.pick;
          for (const id of selected) if (!draft.selected.includes(id)) delete draft.finished[id];
        }
        for (const path of Object.keys(draft.ticks)) {
          if (draft.values[path] !== undefined && draft.values[path] !== before[path]) {
            delete draft.ticks[path];
            delete draft.subjects[path];
          }
        }
        invalidate(draft, form);
        for (const topic of unfinished(draft, form)) delete draft.finished[topic];
      } catch { result = failure; }
    },
  };
}
