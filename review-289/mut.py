import subprocess,shutil,sys
S='/private/tmp/claude-501/s289';part=int(sys.argv[1]);d=f'{S}/m{part}';shutil.copytree(S+'/new',d,symlinks=True,ignore=shutil.ignore_patterns('.vc*'),dirs_exist_ok=True)
G='engine/input/sections/capitalGains.ts';P='engine/input/capital-slips.ts';N='engine/input/sections/netCapitalLosses.ts';F='engine/federal/capital-gains.ts';D='engine/input/dividend-totals.ts';I='engine/federal/investment-loss.ts';J='data/2025/federal.json'
M=[(G," || d.superficialLoss === 'fullRegistered'",""),(G,"return deniedLoss(d) ? 0n : BigInt","return BigInt"),(G,"dispositionResult(sale) >= 0n","dispositionResult(sale) > 0n"),(G,"superficialLoss && superficialLoss !== 'none' && dispositionResult(sale)","superficialLoss && dispositionResult(sale)"),
(G,"if (d.superficialLoss === 'partial') return","if (false) return"),(G,"d.superficialLoss === 'unsure' || d.replacementConfirmed === false","d.superficialLoss === 'unsure'"),(G,"d.superficialLoss === 'unsure' || d.replacementConfirmed === false","d.replacementConfirmed === false"),
(P,"requiredMoney(slip, 'box34', path, true)","requiredMoney(slip, 'box34', path)"),(P,"s.hasOtherAmounts ? [","false ? ["),
(N,"- 1;","- 0;"),(N,"- 1;","- 2;"),(N,"row.year < firstYear","row.year <= firstYear"),(N,"row.year < birthYear || ",""),(N,"|| !row.craConfirmed",""),(N,"if (seen.has(year))","if (false)"),(N,"!Array.isArray(list) || !list.length","!Array.isArray(list)"),
(D,"!!input.t4psSlips?.length || ",""),(D,"!!input.capitalGains?.dispositions.some(d => d.superficialLoss) ||",""),(D,"sum + BigInt(x.box34)","sum"),(D,"sum + dispositionResult(sale)","sum + BigInt(sale.proceeds) - BigInt(sale.adjustedCostBase) - BigInt(sale.outlaysAndExpenses)"),
(I,"dispositionResult(d) !== 0n","true"),(I,"\n    && !input.t4psSlips?.some(s => s.box34)",""),(J,'"2004-03-23"','"2005-03-23"')]
for i,(f,a,b) in enumerate(M):
  if i%2!=part: continue
  p=f'{d}/{f}';o=open(p).read()
  if o.count(a)!=1: print(i+1,'NOT UNIQUE',o.count(a),a);continue
  open(p,'w').write(o.replace(a,b))
  r=subprocess.run(['npx','vitest','run','--maxWorkers=1','tests/engine/capital-gains-gaps.test.ts','tests/data/capital-gains-gaps-2025.test.ts','tests/engine/capital-gains.test.ts','tests/engine/other-year-losses.test.ts','tests/engine/business-investment-loss.test.ts'],cwd=d,capture_output=True,text=True);l=[x.strip() for x in r.stdout.splitlines() if 'Tests ' in x];print(i+1,'NOTICED' if r.returncode else 'SURVIVED',a[:70].strip(),l,flush=True);open(p,'w').write(o)
