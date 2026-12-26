import { expect, test } from 'vitest';
import { boxLabel } from '../labels';
import { keys } from '../forms';

// Independently check the complete set rendered, including the entries that stop.
// RC4120(E) Rev. 25, steps 6a and 6b. No personal or registration identifiers.
const labels = `10 Province of employment
14 Employment income
16 CPP contributions
16A Second CPP contributions
17 QPP contributions
17A Second QPP contributions
18 EI premiums
20 Registered pension plan contributions
22 Income tax deducted
24 EI insurable earnings
26 CPP/QPP pensionable earnings
28 Exempt
29 Employment code
30 Board and lodging
31 Special work site
32 Travel in a prescribed zone
33 Medical travel assistance
34 Personal use of your employer’s vehicle
36 Interest-free or low-interest loans
38 Security option benefits
39 Security option deduction · 110(1)(d)
40 Other taxable allowances and benefits
41 Security option deduction · 110(1)(d.1)
42 Employment commissions
43 Canadian Armed Forces and police deduction
44 Union dues
45 Dental benefits offered by employer
46 Charitable donations
52 Pension adjustment
55 PPIP premiums
56 PPIP insurable earnings
66 Eligible retiring allowances
67 Non-eligible retiring allowances
69 Indian Act exemption · non-eligible retiring allowances
71 Indian Act exemption · employment income
74 Past service through 1989 · while contributing
75 Past service through 1989 · while not contributing
77 Workers’ compensation repaid to employer
78 Fishing · gross income
79 Fishing · net partnership amount
80 Fishing · shareperson amount
81 Agency workers · gross income
82 Taxi and other passenger drivers · gross income
83 Barbers and hairdressers · gross income
85 Employee-paid private health plan premiums
86 Security options election
87 Emergency services volunteer exemption
88 Indian Act exemption · self-employment income
90 Security option benefits
91 Security option deduction · 110(1)(d)
92 Security option deduction · 110(1)(d.1)
94 Indian Act exemption · pension plan contributions
95 Indian Act exemption · union dues`.split('\n');

test('each T4 box and code has its reviewed RC4120 label', () => {
  const rendered = new Set(keys.filter(key => key !== 'hasOtherBoxesOrCodes').map(key => key.split('.')[0]!));
  expect([...rendered].sort()).toEqual(labels.map(line => 'box' + line.split(' ')[0]).sort());
  for (const line of labels) {
    const [number, ...words] = line.split(' ');
    const box = /^(10|14|16A?|17A?|18|20|22|24|26|28|29|44|45|46|52|55|56)$/.test(number!);
    expect(boxLabel('box' + number)).toBe((box ? 'Box ' : 'Code ') + number + ' · ' + words.join(' '));
  }
});
