import { formatDollars } from '../../engine/money';
import { session } from './estimate';
import { sample } from './sample';

const { draft, form } = sample();
const result = session(draft, () => form).run();
const title = document.querySelector('h1')!;
const amount = document.querySelector('output')!;
const note = document.querySelector('#notice')!;

if (result.status === 'estimate') {
  const { outcome } = result;
  title.textContent = outcome.kind === 'zero' ? 'No refund or balance owing' :
    outcome.kind === 'refund' ? 'Estimated refund' : 'Estimated balance owing';
  amount.textContent = outcome.kind === 'zero' ? '' : formatDollars(outcome.amount);
  note.textContent = result.notice;
} else {
  title.textContent = 'No estimate available';
  note.textContent = result.status === 'error' ? result.message :
    (result.status === 'unsupported' ? result.reasons : result.problems).map(p => p.message).join(' ');
}
