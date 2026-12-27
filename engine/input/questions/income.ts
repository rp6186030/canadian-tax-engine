// Yes means unsupported. When an item is built, remove its question here in the same pull request.
// Income on T1 lines 10130 to 14700 (5000-R E (25) page 3), other than the T4 boxes in sections/t4.ts.
import { T5008_LIMIT } from '../capital-slips';
import { supportCutoffMonth } from '../sections/supportPayments';
import type { Question } from '../reason';

const earlierT4a = "Ignore T4A fees or commissions you reported in an earlier year because you count income when you earn it, if you left them out of this year's income.";

export const INCOME_QUESTIONS = {
  selfEmployment: {
    code: 'SELF_EMPLOYMENT', cra: 'T1 lines 13499 to 14300; T2125; T2042; T1163; Schedules 8 and 13; T691',
    lines: ['T1 14299', 'T1 14300', 'T1 31217', 'T1 42120', 'SK428 58305'],
    ask: [
      'Does any of this apply to your self-employment in 2025? Answer yes if any item applies or you are unsure. Leave out investments entered on T5013 slips when counting businesses. Still answer yes for an agreement for EI special benefits.',
      '- You had fishing income or losses, more than one farm, a farm and a separate business, or two or more other businesses.',
      '- You ran the business through a corporation, partnership or joint venture, or co-owned it, including with your spouse or common-law partner. This can apply without a written agreement or a T5013 slip. Help alone does not make someone a co-owner.',
      '- You left out income you must report or costs you want to claim on Form T2125, T2042 or T1163.',
      '- Your business was still running at the end of 2025, but its business year did not end on December 31, 2025, or you filed Form T1139 with your 2024 return.',
      '- You deducted a reserve last year.',
      '- You used the GST/HST quick method or a tax shelter.',
      '- Your business claimed carrying charges on certified film property covered by Form T691.',
      '- You want to claim depreciation (CCA) on your home workspace, leasehold improvements, goodwill, farm quota, a building or anything outside Classes 8, 10, 10.1, 12, 50 and 54. These cover most furniture, tools, computers, phones, software and ordinary cars, vans and pickups. Do not count anything you entered under farm depreciation. If you leave out the claim, answer no.',
      "- You want to claim depreciation (CCA) on equipment you owned before using it in the business, bought from a relative, a connected business or anyone else you did not deal with at arm's length, or bought before 2025 but first had ready to use in 2025. If you leave this claim out, answer no.",
      '- You want to claim lease costs for a vehicle outside the passenger vehicle group. You can leave out the lease claim and still enter separate running costs.',
      '- You want to claim costs for more than one business vehicle. Count only vehicles that need their own chart. Leave out trucks if you claim only farm depreciation on them. You can leave out the extra claims.',
      '- You want to claim interest on a passenger vehicle bought before 2001. You can leave out the interest claim.',
      '- You sold, traded in or gave away a business vehicle, equipment, building, quota or other capital property, received proceeds for it, or started using it personally instead. Leave out sales and trade-ins entered under rental sales, farm land sales, farm depreciation or business equipment depreciation. Count other disposals even if you claim no CCA. You may have to add past CCA back to income (recapture). Ordinary sales of crops or livestock, payments for repairs fully spent in time and changes in kilometres do not count. Leave out a home you entered in the home and land section if its rental or business use was minor, you made no structural changes for that use and nobody claimed CCA on it.',
      '- You threw out or lost business property, or it was stolen or destroyed, you got nothing for it, its class still had a balance, and you own nothing else in that class. You may be able to deduct that balance (terminal loss). Leave out scrapped items reported under farm or business equipment depreciation. If you still own something else in the class, or the class had no balance, answer no.',
      '- In 2025 you started using something you already owned in the business, and it was worth more at that time than you paid for it. If it was worth the same or less, such as an older laptop or your own car, answer no and leave out CCA on it.',
      '- You flipped a property or ran a short-term rental.',
      '- Your business had a permanent establishment outside Saskatchewan, such as an office, shop or other fixed place of business. Customers or online sales elsewhere do not count by themselves.',
      '- You had an agreement for optional EI special benefits in 2025 (Schedule 13).',
      '- Any T4A box 028 was for work or services you provided on your own account.',
    ].join('\n'),
    message: 'BrightTax covers one Saskatchewan sole owner using Form T2125, T2042 or T1163. If you sold or traded in equipment, check whether you can enter it under business equipment depreciation or farm depreciation. Leave sales you enter there out of this question. Any exceptions that still apply need a separate calculation.',
  },
  employmentIncomeNotOnT4: {
    // CRA line 10400 (tips and occasional earnings), checked 2026-12-23. Also refuse a
    // missing T4 for line 10100: an empty list must not silently omit employment income.
    // RC4120(E) Rev. 25, Step 1: report pay in the year paid, regardless of when work
    // was performed (December 2024 work paid in January 2025 belongs to 2025). Checked 2026-12-23.
    // https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4120/employers-guide-filing-t4-slip-summary.html
    // https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-10400-other-employment-income.html
    // CRA line 10100, "Emergency services volunteers", checked 2026-12-23.
    code: 'EMPLOYMENT_INCOME_NOT_ON_T4', cra: 'T1 lines 10100, 10105 and 10400',
    lines: [],
    ask: [
      'Is any regular pay or emergency volunteer pay from 2025 missing from your T4 entries? Answer yes if unsure.',
      '- Include ordinary wages paid in cash and pay for which a T4 has not arrived.',
      '- Include pay for work as a volunteer ambulance technician, volunteer firefighter, search and rescue volunteer or other emergency worker if it is not on a T4 you entered.',
      '- Answer yes if you left taxable volunteer pay in box 87. It is taxable if the same employer also paid you as an employee for the same or similar duties. The T4 help explains how to move it to box 14.',
      '- Include pay received in 2025 for work you did earlier.',
      '- Leave out pay you received in 2026 and tips or occasional earnings that belong in the other employment income section.',
    ].join('\n'),
    message: 'Check your T4 entries for missing pay. If your box 87 pay is taxable, move it to box 14 as the T4 help explains. If a T4 is missing or unclear, ask your employer.',
  },
  wageLossReplacement: {
    code: 'WAGE_LOSS_REPLACEMENT', cra: 'T1 lines 10130 and 10400',
    lines: [],
    ask: [
      'Does either statement apply to your wage-loss replacement payments? Answer no if you had none. Answer yes if unsure.',
      '- You received taxable payments from a wage-loss replacement plan in 2025 outside your entered T4 slips.',
      '- You received payments from more than one plan, or you left out payments or contributions in the wage-loss section.',
    ].join('\n'),
    message: 'Check the wage-loss section. BrightTax covers one plan with payments included in box 14 of your T4 slips.',
  },
  otherLine10400Income: {
    code: 'OTHER_LINE_10400_INCOME', cra: 'T1 line 10400',
    lines: [],
    ask: [
      'Did you receive any of these in 2025? Answer yes if any apply or you are unsure.',
      '- Did you receive a research grant to report after eligible expenses?',
      '- Did you receive a clergy housing allowance or an amount for eligible utilities that is not on a T4 you entered?',
      '- Did you receive foreign employment income?',
      '- Did you receive a GST/HST or QST rebate for previously deducted employment expenses or dues? Include rebates for professional dues and capital cost allowance.',
      '- Did you receive royalties for a work or an invention?',
      '- Did you receive payments from a supplementary unemployment benefit plan?',
      '- Did you receive taxable group term life insurance, medical premium benefits or other taxable premiums to report separately from T4 pay?',
      '- Did you receive Wage Earner Protection Program payments?',
      '- Did you receive a bankruptcy settlement, taxable veterans’ benefits or employee profit-sharing plan income to report on line 10400?',
    ].join('\n'),
    message: 'These other sources of employment income need rules that BrightTax does not cover yet.',
  },
  oldAgeSecurity: {
    code: 'OLD_AGE_SECURITY', cra: 'T1 lines 11300, 14600 and 43700', lines: [],
    ask: [
      'Does any of this apply to your Old Age Security (OAS) pension, Guaranteed Income Supplement or Allowance? Answer yes if you are unsure.',
      'Enter Quebec income tax deducted in T4A(OAS) box 23 separately from box 22. Both count on line 43700.',
      '- You have an OAS benefit, supplement, repayment or tax deduction you could not enter, including a missing slip.',
      '- You received a payment for an earlier year.',
    ].join('\n'),
    message: 'Missing OAS details and payments for earlier years need a separate review.',
  },
  cppBenefits: {
    code: 'CPP_BENEFITS', cra: 'T1 lines 11400 and 11410', lines: [],
    ask: [
      'Does any of this apply to your Canada Pension Plan (CPP) or Quebec Pension Plan (QPP) benefits? Answer yes if you are unsure.',
      '- You received QPP benefits.',
      '- You received a child benefit in T4A(P) box 17 or a death benefit in box 18.',
      '- You received a payment for an earlier year.',
      '- You have a CPP benefit, repayment or tax deduction you could not enter, including a missing slip.',
    ].join('\n'),
    message: 'QPP benefits, child or death benefits, payments for earlier years and missing CPP details are not covered.',
  },
  pensionIncome: {
    code: 'PENSION_INCOME', cra: 'T1 lines 11500, 12900, 13000 and 31400', lines: [],
    ask: [
      'Does any of this apply to your private pensions, lump sums, RRIF payments or annuities? Answer yes if you are unsure.',
      'Leave out OAS, federal supplements and CPP benefits. BrightTax checks those separately.',
      '- You received income from a U.S. IRA or 401(k), converted an IRA to a Roth IRA or received a payment from a retirement compensation arrangement (T4A-RCA).',
      '- For your 2025 return, you transferred a payment included in your income to an RRSP, RRIF, pooled registered pension plan (PRPP), annuity or registered disability savings plan (RDSP).',
      '- You received a payment because someone other than your spouse or common-law partner died. Leave out regular foreign survivor pensions entered here.',
      '- You want to deduct past-service pension contributions on your 2025 return.',
      '- You have a negative amount or a pension, lump sum, annuity, RRIF payment, slip or tax deduction you could not enter. Leave out a T4RIF with amounts only in box 35 or 37.',
    ].join('\n'),
    message: 'U.S. IRAs and 401(k) plans, retirement compensation arrangements, transfers, death payments, past-service contributions and other unentered pension details need a separate review.',
  },
  rrifExceptions: {
    code: 'RRIF_EXCEPTIONS', cra: 'T4RIF, page 2 and Form T2205', lines: [],
    ask: [
      'Do any of these exceptions apply to a T4RIF or a spousal RRIF? Answer yes if you are unsure.',
      'Leave out box 35, a direct transfer after a marriage or common-law relationship ended. Leave out the annuity purchase in box 37 and do not claim a deduction for it.',
      '- There is an amount in box 18, 20 or 36, or a date in box 30.',
      'Mark a spousal RRIF separately. Boxes 26 and 32 alone do not count here. Never enter a SIN or account number.',
      '- Box 22 shows a deduction in brackets.',
    ].join('\n'),
    message: 'These RRIF details need a separate review for death, deregistration or deductions.',
  },
  universalChildCareBenefit: {
    code: 'UCCB', cra: 'T1 lines 11700, 11701 and 21300',
    lines: ['T1 11700', 'T1 11701', 'T1 21300'],
    ask: 'Did you receive or repay the universal child care benefit (an RC62 slip)?',
    message: 'The universal child care benefit is not covered yet.',
  },
  benefitsOutsideSlips: {
    code: 'BENEFITS_OUTSIDE_SLIPS', cra: 'T1 lines 11900, 11905, 14400, 14500 and 23200',
    lines: [],
    ask: [
      'Did you receive any of these benefits in 2025 that you have not entered, or repay any of them without already entering the repayment? Answer yes if you are unsure. Leave out repayments of salary or wages you already entered under T4 code 77, including repayments related to workers’ compensation. Still enter the full workers’ compensation amount from T5007 box 10.',
      '- Employment insurance or other T4E benefits, including maternity and parental benefits.',
      '- Provincial parental insurance benefits.',
      "- Workers' compensation benefits.",
      '- Social assistance payments or provincial or territorial supplements.',
    ].join('\n'),
    message: 'Benefits or repayments outside the entered T4E and T5007 slips are not covered yet.',
  },
  // 5000-D1 E (25) page 1; T1206 E (25) pages 1-2; CRA line 12000 page, checked 2026-12-23.
  // See docs/dividends-2025.md for source links and the conservative split-income restriction.
  dividends: {
    code: 'DIVIDENDS', cra: 'T1 lines 12000, 12010 and 40425',
    lines: [],
    ask: 'Did you receive dividends on a T4PS slip or capital gains dividends outside T5 box 18, T3 box 21 and T5013 box 151? Answer yes if either applies or you are unsure.',
    message: 'These dividends need rules that are not covered yet. Enter capital gains dividends from T5 box 18 on the slip.',
  },
  dividendType: {
    code: 'DIVIDEND_TYPE', cra: 'T1 lines 12000, 12010 and 40425', lines: [],
    ask: 'Leave out T3 and T5013 slips, T5 box 18 and foreign dividends entered as foreign income for this question. Did you receive dividends from a corporation that is not a taxable Canadian corporation? Are you unsure whether any dividend you received is eligible or other than eligible? Answer yes if either applies.',
    message: 'The dividend type or the corporation needs to be checked before these dividends can be calculated. Ask the payer.',
  },
  familyDividendTransfers: {
    code: 'FAMILY_DIVIDEND_TRANSFERS', cra: 'T1 lines 12000 and 12010', lines: [],
    ask: 'Apart from investments covered by the joint investment question, did any dividends come from money or property lent or given between you and a family member? Check both directions. Include transfers through a trust and anything bought with the money. Answer yes if unsure.',
    message: 'Dividends from money or property lent or given within a family may belong on another return. That allocation is not covered yet.',
  },
  relatedBusinessDividends: {
    code: 'RELATED_BUSINESS_DIVIDENDS', cra: 'Form T1206; T1 line 40424', lines: [],
    ask: 'Did any dividends come directly or indirectly from a business involving a relative? Answer yes only for shares that are neither listed on a designated stock exchange nor shares of a mutual fund corporation. Listed shares are shares traded on such a stock exchange.',
    message: 'Dividends from a related business may be split income. The exceptions need a check that is not covered yet.',
  },
  sharedDividends: {
    code: 'SHARED_DIVIDENDS', cra: 'T1 lines 12000, 12100, 12700 and 13000; T5 box 23 and T3 box 18', lines: [],
    ask: [
      'Does any of this apply to your investments outside registered plans? Answer yes if any point applies or you are unsure.',
      '- For a joint investment, you cannot work out what share to report.',
      '- You entered a joint investment without marking it as joint, entered more or less than your share or left out a share you must report. Check income and sales even if you had no slip or the joint code was missing.',
      '- You entered an amount from an investment you held for someone else, or an estate or trust was a co-owner. If your name is on an account only to help its owner and none of the money is yours, leave its income out, check that the owner reports it and answer no for this point. A fund that issued your T3 does not count as a co-owner just for issuing the slip.',
      '- You owned private company shares jointly, even if you got them through employee options.',
      '- You have dividends to share with someone else outside the joint amounts entered here.',
      'Answer no if none apply. For joint interest, generally report your share based on how much you contributed. If only one person funded the account, do not split the interest.',
    ].join('\n'),
    message: 'Mark each joint investment and enter your share only. BrightTax cannot divide unknown shares or cover other shared dividends, joint private company shares or investments held for someone else, an estate or a trust.',
  },
  // T4015 E (25), chapter 4, page 9: credit-union and mortgage-investment-corporation
  // dividends in box 13 and other dividends in box 14 are not grossed up. Issue #55 still
  // excludes every dividend for minors, while ordinary interest remains supported.
  minorT5Dividends: {
    code: 'MINOR_T5_DIVIDENDS', cra: 'T5 boxes 13 and 14; Form T1206', lines: [],
    ask: 'Were you under 18 at the end of 2025, and did any amount in box 13 or box 14 of a T5 include dividends? Count dividends from a credit union or a mortgage investment corporation. Do not count ordinary interest. Answer no if you were 18 or older, or if these boxes contain no dividends.',
    message: 'Dividends in T5 boxes 13 or 14 for someone under 18 at the end of 2025 are not covered yet. Ordinary interest can still be entered.',
  },
  otherInvestmentIncome: {
    code: 'OTHER_INVESTMENT_INCOME', cra: '5000-D1 Line 12100 worksheet, rows 3, 8 and 10',
    lines: [],
    ask: [
      'Did any of these apply in 2025? Answer yes if any apply or you are unsure. Ignore investments inside registered plans.',
      '- You received a T4PS slip, royalties or investment income outside the T3, T5013, interest, dividend and Schedule 3 amounts entered here.',
      '- You had foreign employment, business or rental income, or income from a controlled foreign affiliate or foreign trust.',
      '- You had other foreign income to report besides the T3 amounts, foreign interest, dividends, pensions, support payments and Schedule 3 amounts entered here.',
      '- You already reported an amount you are entering on an earlier return. ' + earlierT4a,
    ].join('\n'),
    message: 'Check for unsupported slips, foreign income outside the entries covered here or income reported in an earlier year. BrightTax cannot include these amounts. ' + earlierT4a,
  },
  // Form T1206 (2025) page 1: dividends on unlisted shares, and interest on a debt of a private
  // company, partnership or trust, can be split income at any age. T4015 (2025): T5 boxes 13 and 14
  // can hold dividends. Deposits, government debt and publicly traded debt are excluded.
  interestFromPrivateDebtor: {
    code: 'INTEREST_SPLIT_INCOME', cra: 'Form T1206; T1 line 40424',
    lines: [],
    ask: 'Was any amount you enter from a T5 slip or without a slip (interest, a dividend or other income) paid by a private company, a partnership or a trust (not a mutual fund)? Do not count bank or credit union deposits, government debt or publicly traded debt. If you were 18 or older at the end of 2025, answer yes only if a relative of yours is involved in that business or owns part of it.',
    message: 'Income that may be split income (Form T1206) is not covered yet.',
  },
  // canada.ca "Loans and transfers of property" and "Line 12100".
  familyTransferInterest: {
    code: 'FAMILY_TRANSFER_INTEREST', cra: 'T1 line 12100',
    lines: [],
    ask: [
      'Does either point apply to interest you have not already checked in the joint investment question? Include joint Canadian interest if you skipped that question. Answer yes if unsure.',
      '- A relative under 18 at the end of 2025 earned interest on money or property you lent or gave them.',
      '- You were under 18 at the end of 2025 and earned interest on money or property a relative lent or gave you.',
      'Include transfers through a trust and anything bought with the money. Leave out interest on Canada child benefit payments deposited in the child’s name. Answer no if neither applies.',
    ].join('\n'),
    message: 'Interest from money lent or given within a family may belong on another person\'s return, which is not covered yet.',
  },
  limitedPartnership: {
    code: 'LIMITED_PARTNERSHIP', cra: 'T1 lines 12200 and 25100',
    lines: ['T1 25100'],
    ask: 'Did you leave out a T5013 or any partnership amount you must report for 2025? Do you want to deduct a limited partnership loss from an earlier year on line 25100? Answer yes if either applies or you are unsure. Leave out losses you are keeping for later.',
    message: 'Check for a missing T5013 or partnership amount. BrightTax cannot deduct earlier limited partnership losses on line 25100 yet.',
  },
  rdspIncome: {
    code: 'RDSP_INCOME', cra: 'T1 line 12500',
    lines: [],
    ask: [
      'Does any of this apply to your 2025 return? Answer yes if you are unsure. Answer no if none apply.',
      '- You are the beneficiary of a registered disability savings plan (RDSP) and are missing a T4A for taxable income from it.',
      '- You received a T4A in your own name for an RDSP payment made after the beneficiary died.',
      '- You are the beneficiary and the RDSP lost its registration in 2025. Answer no for this point if the holder chose to close the plan.',
      '- In 2025, money from the RRSP, RRIF or pension plan of a parent or grandparent who died was rolled into your RDSP. Leave out a rollover from a registered education savings plan (RESP).',
      '- You want to include an RDSP T4A for another year on this return.',
      'RDSP income belongs on the beneficiary’s return, even if you hold the plan or the slip was sent to you. If you are the beneficiary, enter box 131 from each 2025 T4A, including a payment when the plan was closed. Enter any RDSP income you repaid separately.',
    ].join('\n'),
    message: 'BrightTax needs the taxable amount on your 2025 T4A. It cannot handle a T4A in your own name for an RDSP payment made after the beneficiary died, a plan that lost its registration, retirement savings rolled into your RDSP or a T4A for another year.',
  },
  rentalExceptions: {
    code: 'RENTAL_EXCEPTIONS', cra: 'Forms T776 and T691; Guide T4036',
    lines: [],
    ask: [
      'Did any of these apply to your rentals in 2025? Answer yes if you are unsure. Leave out rentals fully reported on the T5013 slips you entered.',
      '- You rented through a trust or a partnership, even without a T5013 slip. A partnership can exist if you run a business together for profit, even without a written agreement.',
      '  Answer no for simply owning a rental together as an investment, including with your spouse or common-law partner.',
      '- An owner was added or removed, or anyone’s ownership percentage changed in 2025. Answer no if you, or you and your co-owners together, bought the whole property in 2025 and have kept the same shares since. Also answer no if the whole property was sold in 2025, everyone’s share stayed the same until the sale and you entered your share under rental sales, farm land sales or in the home and land section.',
      '- You agreed to split the net rent differently from your shares of ownership, or someone is on title but may not be a real owner, such as a parent added only to get the mortgage.',
      '- A gift, transfer or loan means the person who provided the property or money must report someone else’s rental income or loss. This can happen between spouses or common-law partners, or with a related child, niece or nephew who was under 18 at the end of 2025. A gift to any other adult usually does not count. An interest-free or low-interest loan between adult relatives can count, so check it.',
      '  Answer no for this point if each owner paid for their own share. That can be with their own savings or bank loan, a joint mortgage they both pay, or a joint account where each put in enough to cover their share. If you paid for some or all of your spouse or common-law partner’s share, or they paid for some or all of yours, including mortgage principal, check who must report the rent. Answer yes if unsure.',
      '- You rented property outside Canada or used a tax shelter.',
      '- You had a short-term rental. This includes residential property rented or offered for rent for less than 90 consecutive days.',
      '- Did you start renting a home you used to live in, move into a former rental, or otherwise change its use in 2025? Include changes affecting only part of a home. For a small rental use of your own home, answer no for this point if you made no structural changes to rent it out and you claim no CCA on the building. An actual change of use may have to be reported even with no CCA claim.',
      '- Did you sell, trade in or give away rental property, or receive compensation you must report as proceeds on Form T776, such as for destroyed or stolen property? Leave out sales entered under rental sales or farm land sales. Count other disposals even if you claim no CCA. Leave out a home you entered in the home and land section if its rental or business use was minor, you made no structural changes for that use and nobody claimed CCA on it.',
      '- Leave out sales entered under rental sales or farm land sales. For anything else, do you have to add past CCA back to income or deduct a terminal loss? Check this if you no longer own anything in a class that still has a balance.',
      '- You want to claim motor vehicle expenses for your rentals. Answer no for costs you leave out.',
      '- You rented part of your home and have yet to split shared costs between rental and personal use.',
      '- You had to account for GST/HST on your rental operations.',
    ].join('\n'),
    message: 'BrightTax cannot cover these rental situations yet. Check the rental questions and Guide T4036 before using an estimate.',
  },
  capitalGains: {
    code: 'CAPITAL_GAINS', cra: 'Schedule 3; T1 line 12700; SK428 line 61499',
    lines: ['SK428 61499'],
    ask: [
      'Did any of these apply in 2025? Answer yes if any apply or you are unsure.',
      '- Leave out anything you bought, sold or held inside a registered account, such as a TFSA or RRSP.',
      '- For all the points below, leave out sales entered under rental sales, farm land sales or in the home and land section. Also leave out sales, trade-ins and scrapped items reported under farm depreciation or business equipment depreciation.',
      '- You disposed of a home, cottage, land, other real estate, a right to buy a home, flipped property or depreciable property. Include a fully exempt sale you have not entered.',
      '- You sold personal-use property, such as a car or furniture, for more than $1,000 and made a gain. Count a gain only if the price exceeded your adjusted cost base plus selling expenses. Use $1,000 if your adjusted cost base was lower.',
      '- You had a gain or loss on listed personal property, such as art, jewellery, coins or stamps.',
      '- You disposed of qualified small business corporation shares, qualified farm or fishing property or private company shares. Leave out a loss you entered in the business investment loss section. Also leave out private company shares you got through employee options if you know they were not qualified small business corporation shares and you entered the sale on Schedule 3.',
      '- You traded options or made short sales. Leave out employee option benefits entered on a T4 or Form T1212 and ordinary sales of the shares or units entered on Schedule 3.',
      '- Your net gain or net loss on foreign currency itself was more than CAN$200 for the year.',
      '- You sold a Treasury bill (T-bill) or a stripped bond, or one matured.',
      '- You had a foreclosure, a conditional sale repossession, a reserve or a deferral. Leave out benefits entered on Form T1212.',
      '- You had a business investment loss that you did not enter in the business investment loss section.',
      '- You donated securities.',
      '- You gave or sold an investment to a family member, or sold one you received from a family member.',
      '- You had gains or losses on a T4PS slip or a negative amount in T5008 box 21.',
      '- You want to claim a capital loss from another year. Leave out net capital losses covered by the separate line 25300 section. Non-capital losses go in the line 25200 section.',
      '- You disposed of a partnership interest, had gains from a graduated rate estate, or had gains that a tax treaty exempts from Canadian tax (deducted on line 25600).',
      '- You want to claim the Saskatchewan farm and small business capital gains tax credit. Count this even for a sale you entered under farm land sales or farm depreciation.',
      '- You have another 2025 disposition, gain or loss to report that you did not enter here. Apart from sales entered under rental sales, farm land sales or in the home and land section and items reported under farm depreciation or business equipment depreciation or business investment losses, only publicly traded shares, mutual fund units, the private company shares described above, ordinary bonds, crypto-assets, T3 box 21, T5 box 18 and T5013 box 151 amounts are covered.',
    ].join('\n'),
    message: 'BrightTax cannot calculate the Saskatchewan credit on Form T1237 or cover dispositions, gains or losses outside the supported Schedule 3 entries. Check your T5008 if you have one. ' + T5008_LIMIT,
  },
  capitalGainsSplitIncome: {
    code: 'CAPITAL_GAINS_SPLIT_INCOME', cra: 'Form T1206, pages 1, 2 and 6', lines: [],
    ask: [
      'Did you have a gain on shares not listed on a designated stock exchange, a partnership or trust interest, or debt such as a private loan? Answer no if you had no gains.',
      '- Answer no if your only gains were on shares listed on a designated stock exchange, mutual funds, publicly traded bonds or crypto-assets.',
      '- Leave out mutual funds, publicly listed or traded debt, government debt with fully exempt interest, and bank or credit union deposits.',
      '- If you were 18 or older at the end of 2025, count only gains that came directly or indirectly from a business a relative owns or is involved in.',
      '- If you were under 18 at the end of 2025, answer no if neither parent was a Canadian tax resident at any time in 2025.',
      '- Other minors should count these gains even without a family business. Include shares sold directly or indirectly to someone you did not deal with at arm’s length, including through a trust.',
      '- Answer yes if any such gain remains or you are unsure.',
    ].join('\n'),
    message: 'A gain that may be split income needs Form T1206 checked before an estimate can be shown.',
  },
  supportReceived: {
    code: 'SUPPORT_RECEIVED', cra: 'T1 lines 12799 and 12800',
    lines: [],
    ask: [
      'Did any of these happen in 2025? Answer yes if unsure. Answer no if none apply.',
      `- You received child support under an order or agreement made before ${supportCutoffMonth}. Answer no if you know it is not taxable. Child support under a later one is not taxable.`,
      '- You left out other support that may be taxable. Money under only a verbal agreement is not taxable.',
      '- You received a court-ordered refund of support you deducted this year or earlier.',
      '- Money meant only for you under the order or agreement went to someone else, such as your landlord, or had to be spent a certain way. Ignore child support and payments through a support enforcement office.',
      '- Only if more than one person paid you, did one pay less than the child support they owed while another paid more than theirs? Count zero if no child support was due.',
    ].join('\n'),
    message: 'Ask the CRA how to report these payments. Do not leave out taxable income. A court-ordered reimbursement of support you deducted can also be taxable.',
  },
  rrspWithdrawals: {
    code: 'RRSP_INCOME', cra: 'T1 line 12900',
    lines: [],
    ask: 'Did you have any RRSP income or T4RSP slip you have not entered here? Leave out a T4RSP with amounts only in box 35 or 37. Leave out HBP and LLP repayment shortfalls entered separately. Answer yes if you are unsure.',
    message: 'BrightTax cannot include RRSP income or slips missing from your entries.',
  },
  scholarships: {
    code: 'SCHOLARSHIPS', cra: 'T1 line 13010', lines: [],
    ask: [
      'Did you receive any of these awards? Answer yes if you are unsure.',
      '- A scholarship, fellowship or bursary missing from T4A box 105.',
      '- A prize, research grant, artist’s project grant or box 105 award for employment or business.',
      '- A postdoctoral fellowship in box 105. BrightTax would apply a scholarship exemption to it.',
      '- An award for attending elementary or secondary school. Do not count an award from your high school for college or university.',
      '- A part-time award if you qualified for the disability tax credit or could not enrol full time because of an impairment.',
    ].join('\n'),
    message: 'BrightTax cannot handle these awards yet. An award for attending elementary or secondary school may not be taxable. The part-time cost limit may not apply if you qualify for the disability tax credit or an impairment prevents full-time study.',
  },
  otherIncome: {
    code: 'OTHER_INCOME', cra: 'T1 line 13000', lines: [],
    ask: [
      'Did you have any other income that you have not entered here? Answer yes if you are unsure.',
      '- Include RESP accumulated income payments (T4A box 040) and death benefits.',
      '- Leave out support entered under support payments, retiring allowances entered in T4 boxes 66 and 67 and other income entered in T4A box 028 or T3 box 26.',
      '- Leave out AgriInvest Fund 2 withdrawals entered separately. Include any AGR-1 amount in box 15.',
      '- Include any other income or slip that these questions do not cover.',
    ].join('\n'),
    message: 'That other income is not covered yet. For an AGR-1 amount in box 15, ask the CRA how to report the debt settlement.',
  },
  indianActExemptIncome: {
    code: 'INDIAN_ACT_EXEMPT_INCOME', cra: 'Form T90',
    lines: [],
    ask: 'Do you have income that is exempt under the Indian Act?',
    message: 'Income exempt under the Indian Act is not covered yet.',
  },
} as const satisfies Readonly<Record<string, Question>>;
