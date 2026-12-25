// T4FHSA (25), both pages. Box 18 stays in fhsa.contributions2025.
import { ZERO, type Cents } from '../../money';
import type { Reader } from '../reader';
import { reasonAt, type Feed } from '../section';

const boxes = ['box20', 'box22', 'box24', 'box26', 'box28', 'box30', 'box32', 'box34', 'box36', 'box38'] as const;
type Slip = Readonly<Record<typeof boxes[number], Cents | null>>;
export type Withdrawals = {
  readonly slips: readonly Slip[];
  readonly firstQualifyingIn2024: boolean;
  readonly priorTaxableWithdrawal: boolean;
  readonly contributionsAfterFirstQualifying: Cents;
  readonly sameAddress: boolean | null;
};

export function readWithdrawals(reader: Reader, raw: unknown, path: string, priorOpening: boolean,
  needsSteps: boolean, contributions2025: Cents, checkPriorRoom: boolean): Withdrawals | null | undefined {
  if (raw === null || raw === undefined) return null;
  const obj = reader.object(raw, path, ['slips', 'firstQualifyingIn2024', 'priorTaxableWithdrawal',
    'contributionsAfterFirstQualifying', 'sameAddress']);
  if (!obj) return undefined;
  const list = reader.get(obj, 'slips');
  if (!Array.isArray(list)) return reader.fail(`${path}.slips`, 'Enter your 2025 T4FHSA slips. Use an empty list for earlier withdrawals only.');
  const slips: Slip[] = [];
  let total = 0n;
  for (let i = 0; i < list.length; i++) {
    const field = `${path}.slips[${i}]`;
    const item = reader.object(Object.hasOwn(list, i) ? list[i] : undefined, field, boxes);
    if (!item) continue;
    const slip = Object.fromEntries(boxes.map(box => [box, box === 'box28' && Object.hasOwn(item, box)
      ? reader.money(item, box, field, true) : reader.optionalMoney(item, box, field)])) as Slip;
    slips.push(slip);
    total += BigInt(slip.box20 ?? ZERO);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) return reader.fail(`${field}.box20`, 'The total qualifying withdrawals are too large. Check box 20 on each slip.');
  }
  const flag = (key: string, required: boolean) => required || Object.hasOwn(obj, key) ? reader.boolean(obj, key, path) : undefined;
  const firstQualifyingIn2024 = flag('firstQualifyingIn2024', priorOpening && needsSteps) ?? false;
  const priorTaxableWithdrawal = flag('priorTaxableWithdrawal', priorOpening && checkPriorRoom) ?? false;
  const sameAddress = flag('sameAddress', total > 0n) ?? null;
  const after = 'contributionsAfterFirstQualifying';
  const qualifying = firstQualifyingIn2024 || total > 0n;
  const contributionsAfterFirstQualifying = qualifying && contributions2025
    ? reader.requiredMoney(obj, after, path) ?? ZERO
    : reader.optionalMoney(obj, after, path) ?? ZERO;
  if (!priorOpening && (firstQualifyingIn2024 || priorTaxableWithdrawal)) {
    reader.fail(path, 'You cannot have an earlier withdrawal if you opened your first FHSA in 2025.');
  }
  if (!qualifying && contributionsAfterFirstQualifying) reader.fail(`${path}.${after}`, 'Check the first qualifying withdrawal and box 20 before entering later contributions.');
  if (!total && sameAddress) reader.fail(`${path}.sameAddress`, 'Only tick box 68965 for a qualifying withdrawal made in 2025.');
  return { slips, firstQualifyingIn2024, priorTaxableWithdrawal, sameAddress, contributionsAfterFirstQualifying };
}

export function withdrawalReasons(slips: readonly Slip[], path: string) {
  return slips.flatMap((slip, i) => (['box24', 'box32', 'box34', 'box36', 'box38'] as const).flatMap(box =>
    slip[box] ? [reasonAt(`${path}.withdrawals.slips[${i}].${box}`, {
      code: 'T4FHSA_OTHER', cra: 'T4FHSA, page 2',
      message: 'BrightTax cannot handle FHSA beneficiary payments, RRSP transfers, designated transfers or designated withdrawals.',
    })] : []));
}

// Beneficiary amounts (including a beneficiary’s box 26) stop at questions.fhsaActivity.
// A bracketed box 28 is a possible deduction, never negative income.
export function withdrawalFeeds(slips: readonly Slip[], path: string): Feed[] {
  const feeds = [['box22', '12905'], ['box26', '12905'], ['box28', '12906'], ['box30', '43700']] as const;
  return slips.flatMap((slip, i) => feeds.flatMap(([box, line]) => {
    const amount = slip[box];
    return amount === null || amount < ZERO ? [] : [{ line, amount, input: `${path}.withdrawals.slips[${i}].${box}` }];
  }));
}
