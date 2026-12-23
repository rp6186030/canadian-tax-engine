// One return while it is being worked out. The form code asks for every printed line it can add.
// A line comes from amounts entered on slips (FED_LINES), from its own calculation (ADDED_LINES),
// or is left blank. finish() stops the return if anything entered or registered was never used, so
// a new slip or claim can never be dropped without notice.
import { FED_LINES, type FedLine } from './federal/fed-lines';
import { show, worksheet, type LineAmount } from './federal/worksheet';
import type { Feed } from './input/section';
import { add } from './money';
import { lineKey, type FormId, type LineRef, type ResultLine } from './result';

// Writes its own lines, ending with the line that was asked for. Null leaves the line blank.
export type LineCalculation = (draft: Draft) => LineAmount | null;
// Named like "T1 33200" or "SK428 73".
export type AddedLines = Readonly<Record<string, LineCalculation>>;

export type Draft = {
  readonly taxYear: number;
  readonly lines: ResultLine[]; // in the order they were worked out
  // A line worked out earlier. find gives null when it is blank; get stops.
  readonly find: (form: FormId, line: string, part?: string) => LineAmount | null;
  readonly get: (form: FormId, line: string, part?: string) => LineAmount;
  // The amounts entered for a line, for a calculation that needs them one by one.
  readonly fed: (line: FedLine) => readonly Feed[];
  // Works the line out now and writes it down. Null when it stays blank.
  readonly ask: (form: FormId, line: string) => LineAmount | null;
  readonly askEach: (form: FormId, lines: readonly string[]) => readonly LineAmount[];
  readonly finish: () => void;
};

const isFedLine = (line: string): line is FedLine => Object.hasOwn(FED_LINES, line);

export function createDraft(taxYear: number, feeds: readonly Feed[] = [], added: AddedLines = {}): Draft {
  const lines: ResultLine[] = [];
  const asked = new Set<string>();
  const used = new Set<string>();

  const find = (form: FormId, line: string, part?: string): LineAmount | null => {
    const ref: LineRef = part === undefined ? { form, line } : { form, part, line };
    const found = lines.find(candidate => lineKey(candidate.ref) === lineKey(ref));
    if (found === undefined) return null;
    if (found.value.kind !== 'money') throw new Error(`${form} line ${line} is a count, not money.`);
    return { ref: found.ref, amount: found.value.amount };
  };
  const fed = (line: FedLine): readonly Feed[] => {
    used.add(line);
    return feeds.filter(feed => feed.line === line);
  };
  const sumOfFeeds = (line: FedLine): LineAmount | null => {
    const entries = fed(line);
    if (entries.length === 0) return null;
    return worksheet(taxYear, 'T1', undefined, lines).money(line, FED_LINES[line], add(...entries.map(entry => entry.amount)),
      `Sum of slips: ${entries.map(entry => show(entry.amount)).join(' + ')}`, entries.map(({ input }) => ({ input })));
  };

  const draft: Draft = {
    taxYear, lines, find, fed,
    get: (form, line, part) => {
      const found = find(form, line, part);
      if (found === null) throw new Error(`${form} line ${line} is needed but has not been worked out.`);
      return found;
    },
    ask: (form, line) => {
      const name = `${form} ${line}`;
      if (asked.has(name)) throw new Error(`${name} was asked for twice.`);
      asked.add(name);
      const calculate = Object.hasOwn(added, name) ? added[name] : undefined;
      if (calculate === undefined) return form === 'T1' && isFedLine(line) ? sumOfFeeds(line) : null;
      const answer = calculate(draft);
      const written = find(form, line);
      if (answer === null ? written !== null : written === null || answer.amount !== written.amount || lineKey(answer.ref) !== lineKey(written.ref)) {
        throw new Error(`${name}: the calculation must write this line down and return it, or leave it blank.`);
      }
      return answer;
    },
    askEach: (form, wanted) => wanted.flatMap(line => draft.ask(form, line) ?? []),
    finish: () => {
      const unused = [
        ...Object.keys(added).filter(name => !asked.has(name)),
        ...feeds.filter(feed => !used.has(feed.line)).map(feed => `T1 ${feed.line} (${feed.input})`),
      ];
      if (unused.length > 0) throw new Error(`Cannot finish: never used in the return: ${unused.join(', ')}.`);
    },
  };
  return draft;
}
