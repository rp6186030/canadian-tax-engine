'use strict';
// This is a local draft of the screen state, never an engine input.
const draftKey = 'brighttax.2025.draft';
const draftVersion = 1;
let saveHere = true,
  draftWarning = '',
  saved = false,
  progress = {},
  yearChoices = {},
  suggestions = [];
function readDraft() {
  try {
    const raw = localStorage.getItem(draftKey);
    saved = !!raw;
    if (!raw) return false;
    const draft = JSON.parse(raw);
    const record = (obj, check) =>
      obj &&
      obj.constructor === Object &&
      Object.entries(obj).every(([key, v]) => /^[a-zA-Z0-9_.-]+$/.test(key) && !key.includes('__') && check(v));
    const number = (n) => Number.isSafeInteger(n) && n >= 0 && n < 10000;
    const text = (t) => typeof t === 'string';
    if (
      draft.version !== draftVersion ||
      !record(draft.values, text) ||
      !record(draft.displayNames, text) ||
      !record(draft.counts, number) ||
      !record(draft.childrenShown, number) ||
      !record(draft.progress, (v) => ['Done', 'In progress'].includes(v)) ||
      !record(draft.yearChoices, (v) => typeof v === 'boolean') ||
      ![draft.selected, draft.suggestions].every(
        (list) => Array.isArray(list) && list.every((id) => entries.includes(id)),
      ) ||
      !number(draft.currentPart) ||
      !['about', 'year', 'pick', ...draft.selected, 'scope', 'review'].includes(draft.page)
    )
      throw new Error('old draft');
    ({
      values,
      displayNames,
      counts,
      childrenShown,
      progress,
      yearChoices,
      suggestions,
      page,
      currentPart,
      editing,
    } = draft);
    selected = new Set(draft.selected);
    saveHere = true;
    return true;
  } catch (error) {
    draftWarning = saved
      ? 'This saved copy does not fit this version. Clear it to start again.'
      : 'Saving is unavailable in this browser. Keep this tab open.';
    saveHere = false;
    return false;
  }
}
function storeDraft() {
  if (sample || !saveHere || ['0', 'samples', 'result', 'nextSteps'].includes(page)) return;
  try {
    localStorage.setItem(
      draftKey,
      JSON.stringify({
        version: draftVersion,
        values,
        displayNames,
        counts,
        childrenShown,
        progress,
        yearChoices,
        suggestions,
        selected: [...selected],
        page,
        currentPart,
        editing,
      }),
    );
    saved = true;
    draftWarning = '';
  } catch {
    saveHere = false;
    draftWarning = 'Your answers could not be saved. Keep this tab open.';
    draw();
  }
}
function forgetDraft() {
  try {
    localStorage.removeItem(draftKey);
    saved = false;
    draftWarning = '';
    return true;
  } catch {
    draftWarning = 'This browser could not remove saved answers. Clear its site data before leaving.';
    draw();
    return false;
  }
}
function clearPrompt() {
  return `<div class="screen clear">${draftWarning ? '<p role="alert">' + draftWarning + '</p>' : ''}
    ${btn('Clear my answers', 'clear')}
    <div class="notice" hidden><p>Remove all your answers and names from this browser, including any saved copy?</p>
    ${btn('Keep my answers', 'keep', 'outline')} ${btn('Clear everything', 'erase', 'primary')}</div></div>`;
}
function saveOption() {
  return sample
    ? '<p>Sample names and answers are invented. Samples are never saved.</p>'
    : '<div class="notice">' +
        tick('saveHere', 'Save my answers on this device', 'save', saveHere) +
        '<small>Untick this on a shared computer. This browser keeps your names and answers when you leave. Unticking removes the saved copy.</small></div>';
}
