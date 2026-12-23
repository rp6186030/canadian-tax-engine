// Printed lines that no total adds by themselves. Each one belongs to the line on the right, so only
// the calculation of that line may write it. Any other claim line must be asked for by its form.
// 5000-R E (25) pages 3 to 8 and 5008-C E (25) pages 1 to 3, checked 2026-12-22.
export const SUPPORTING_LINES: Readonly<Record<string, string>> = {
  // Step 2: parts of the next line, and gross amounts beside the net amount
  'T1 11410': 'T1 11400', 'T1 11701': 'T1 11700', 'T1 11905': 'T1 11900', 'T1 12010': 'T1 12000',
  'T1 12599': 'T1 12600', 'T1 12799': 'T1 12800',
  'T1 13499': 'T1 13500', 'T1 13699': 'T1 13700', 'T1 13899': 'T1 13900', 'T1 14099': 'T1 14100', 'T1 14299': 'T1 14300',
  // Step 3
  'T1 21699': 'T1 21700', 'T1 21999': 'T1 22000',
  // Step 5: number of children, medical expenses, contributions
  'T1 30499': 'T1 30500',
  'T1 33099': 'T1 33200', 'T1 108': 'T1 33200', 'T1 109': 'T1 33200', 'T1 110': 'T1 33200', 'T1 33199': 'T1 33200',
  'T1 40900': 'T1 41000', 'T1 41300': 'T1 41400',
  // Step 6
  'T1 46800': 'T1 46900',
  // Form SK428
  'SK428 11': 'SK428 58120', 'SK428 12': 'SK428 58120', 'SK428 14': 'SK428 58160', 'SK428 15': 'SK428 58160',
  'SK428 58209': 'SK428 58210',
  'SK428 58689': 'SK428 58769', 'SK428 44': 'SK428 58769', 'SK428 46': 'SK428 58769', 'SK428 47': 'SK428 58769',
  'SK428 48': 'SK428 58769', 'SK428 58729': 'SK428 58769',
  'SK428 54': 'SK428 58969', 'SK428 55': 'SK428 58969',
  'SK428 63554': 'SK428 73', 'SK428 75': 'SK428 63557', 'SK428 76': 'SK428 63557',
};
