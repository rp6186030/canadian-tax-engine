// One return while it is being worked out. The form code asks for every printed line it can add.
// A line comes from amounts entered on slips (FED_LINES), from its own calculation (ADDED_LINES),
// or is left blank. The draft stops the return when an entered amount does not reach its line, when a
// calculation is never used, writes a line that is not its own, or reads a line too early. It cannot
// tell whether the arithmetic inside a calculation is right: that is for the tests and the reviewer.
import { FED_LINES, type FedLine } from './federal/fed-lines';
import { show, worksheet, type LineAmount } from './federal/worksheet';
import type { Feed } from './input/section';
import { add, ZERO } from './money';
import { lineKey, type FormId, type LineRef, type ResultLine } from './result';
import { SUPPORTING_LINES } from './supporting-lines';

// Writes its own lines, ending with the line that was asked for. Null leaves the line blank.
export type LineCalculation = (draft: Draft) => LineAmount | null;
// Named like "T1 33200" or "SK428 73".
export type AddedLines = Readonly<Record<string, LineCalculation>>;
// The two forms whose lines are asked for. Other forms and worksheets belong to one calculation.
export type MainForm = 'T1' | 'SK428';

export type Draft = {
  readonly taxYear: number;
  readonly lines: ResultLine[]; // in the order they were worked out
  // A line on any form that must have been worked out earlier. Stops if it is missing.
  readonly get: (form: FormId, line: string, part?: string) => LineAmount;
  // A line that may be blank. Null means it was asked for and is blank. Stops if it has not been reached.
  readonly find: (form: MainForm, line: string) => LineAmount | null;
  // The amounts entered for a line, for a calculation that needs them one by one.
  readonly fed: (line: FedLine) => readonly Feed[];
  // Works the line out now and writes it down. Null when it stays blank. Only for the form code.
  readonly ask: (form: MainForm, line: string) => LineAmount | null;
  readonly askEach: (form: MainForm, lines: readonly string[]) => readonly LineAmount[];
  readonly finish: () => void;
};

const isFedLine = (line: string): line is FedLine => Object.hasOwn(FED_LINES, line);
// "T1 12100" for a line printed on a main form, null for a worksheet or another form.
const mainLine = ({ form, part, line }: LineRef): string | null =>
  ((form === 'T1' || form === 'SK428') && part === undefined ? `${form} ${line}` : null);

export function createDraft(taxYear: number, feeds: readonly Feed[] = [], added: AddedLines = {}): Draft {
  const lines: ResultLine[] = [];
  const asked = new Set<string>();
  const reached = new Set<string>(); // asked for and settled, blank or not
  const readForOwnLine = new Set<FedLine>();
  let running: string | null = null; // the line whose calculation is running

  const written = (ref: LineRef): LineAmount | null => {
    const found = lines.find(candidate => lineKey(candidate.ref) === lineKey(ref));
    if (found === undefined) return null;
    if (found.value.kind !== 'money') throw new Error(`${ref.form} line ${ref.line} is a count, not money.`);
    return { ref: found.ref, amount: found.value.amount };
  };
  const fed = (line: FedLine): readonly Feed[] => {
    if (running === `T1 ${line}`) readForOwnLine.add(line);
    return feeds.filter(feed => feed.line === line);
  };
  const sumOfFeeds = (line: FedLine): LineAmount | null => {
    readForOwnLine.add(line);
    const entries = fed(line);
    if (entries.length === 0) return null;
    return worksheet(taxYear, 'T1', undefined, lines).money(line, FED_LINES[line], add(...entries.map(entry => entry.amount)),
      `Sum of slips: ${entries.map(entry => show(entry.amount)).join(' + ')}`, entries.map(({ input }) => ({ input })));
  };
  const run = (name: string, ref: LineRef, calculate: LineCalculation): LineAmount | null => {
    const before = lines.length;
    running = name;
    let answer: LineAmount | null;
    try {
      answer = calculate(draft);
    } finally {
      running = null;
    }
    const own = written(ref);
    if (answer === null ? own !== null : own === null || answer.amount !== own.amount || lineKey(answer.ref) !== lineKey(own.ref)) {
      throw new Error(`${name}: the calculation must write this line down and return it, or leave it blank.`);
    }
    for (const other of lines.slice(before).map(line => mainLine(line.ref))) {
      if (other === null || other === name) continue;
      if (SUPPORTING_LINES[other] !== name) throw new Error(`${name}: the calculation wrote ${other}, which is not part of it.`);
      if (answer === null) throw new Error(`${name} is blank, but its calculation wrote ${other}.`);
    }
    return answer;
  };

  const draft: Draft = {
    taxYear, lines, fed,
    get: (form, line, part) => {
      const found = written(part === undefined ? { form, line } : { form, part, line });
      if (found === null) throw new Error(`${form} line ${line} is needed but has not been worked out.`);
      return found;
    },
    find: (form, line) => {
      const found = written({ form, line });
      const name = `${form} ${line}`;
      if (found === null && !reached.has(name) && !reached.has(SUPPORTING_LINES[name] ?? '')) {
        throw new Error(`${name} was read before it was reached, so it cannot be taken as blank.`);
      }
      return found;
    },
    ask: (form, line) => {
      const name = `${form} ${line}`;
      if (running !== null) throw new Error(`${running}: a calculation cannot ask for ${name}. Only the form code asks.`);
      if (asked.has(name)) throw new Error(`${name} was asked for twice.`);
      asked.add(name);
      const ref: LineRef = { form, line };
      if (written(ref) !== null) throw new Error(`${name} was written before its form asked for it.`);
      const calculate = Object.hasOwn(added, name) ? added[name] : undefined;
      let answer: LineAmount | null = null;
      if (calculate !== undefined) answer = run(name, ref, calculate);
      else if (form === 'T1' && isFedLine(line)) answer = sumOfFeeds(line);
      reached.add(name);
      return answer;
    },
    askEach: (form, wanted) => wanted.flatMap(line => draft.ask(form, line) ?? []),
    finish: () => {
      // An amount above zero must be read by its own line's calculation, and that line must not be blank.
      const lost = (feed: Feed): boolean => !readForOwnLine.has(feed.line)
        || (feed.amount !== ZERO && written({ form: 'T1', line: feed.line }) === null);
      const unused = [
        ...Object.keys(added).filter(name => !asked.has(name)),
        ...feeds.filter(lost).map(feed => `T1 ${feed.line} (${feed.input})`),
      ];
      if (unused.length > 0) throw new Error(`Cannot finish: never used in the return: ${unused.join(', ')}.`);
    },
  };
  return draft;
}
