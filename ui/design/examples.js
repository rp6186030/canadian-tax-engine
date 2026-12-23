// Static copies from engine/input/scope.ts and tests/returns (14, 04, 11).
const scope = {
  "ADULT_AGE": 18,
  "AGE_REASON": {
    "code": "AGE_65_OR_OLDER",
    "cra": "T1 line 30100; SK428 lines 58080 and 58220",
    "message": "The age credits for people 65 or older are not covered yet, so the return would be incomplete."
  },
  "BOX55_REASON": {
    "code": "QUEBEC_PPIP",
    "cra": "T2204 line 4; T1 line 31200",
    "message": "Quebec parental insurance (PPIP) premiums are not covered yet."
  },
  "DEPENDANTS_REASON": {
    "code": "DEPENDANTS",
    "cra": "Schedule 5; T1 lines 30400 to 30500",
    "message": "Returns with dependants are not covered yet."
  },
  "INFO_BOXES": [
    "box30",
    "box31",
    "box32",
    "box33",
    "box34",
    "box36",
    "box38",
    "box40",
    "box56",
    "box86",
    "box90"
  ],
  "MARITAL_REASON": {
    "code": "NOT_SINGLE",
    "cra": "T1 page 1; Schedule 5",
    "message": "Only the marital status \"single\" is covered."
  },
  "NEGATIVE_LIMIT_REASON": {
    "code": "NEGATIVE_RRSP_LIMIT",
    "cra": "Schedule 7 line 11",
    "message": "A negative RRSP deduction limit needs a manual review."
  },
  "NORTHERN_BOXES": [
    "box32",
    "box33"
  ],
  "OTHER_BOX_QUESTION": "Does this slip show any box or code with something in it that you have not entered here? Ignore your SIN (box 12), the pension plan registration number (box 50) and the employer's account number (box 54).",
  "OTHER_BOX_REASON": {
    "code": "T4_OTHER_BOX",
    "cra": "T4 slip",
    "message": "This slip has a box or code that was not entered and may not be covered yet."
  },
  "OUTSIDE_CANADA_REASON": {
    "code": "EMPLOYMENT_OUTSIDE_CANADA",
    "cra": "T4 box 10",
    "message": "Employment outside a Canadian province or territory is not covered yet."
  },
  "OUT_OF_SCOPE_BOXES": {
    "box17": {
      "code": "QUEBEC_QPP",
      "cra": "Form RC381",
      "message": "Quebec Pension Plan contributions are not covered yet."
    },
    "box17A": {
      "code": "QUEBEC_QPP",
      "cra": "Form RC381",
      "message": "Quebec Pension Plan contributions are not covered yet."
    },
    "box39": {
      "code": "SECURITY_OPTIONS",
      "cra": "T1 line 24900",
      "message": "Security options deductions are not covered yet."
    },
    "box41": {
      "code": "SECURITY_OPTIONS",
      "cra": "T1 line 24900",
      "message": "Security options deductions are not covered yet."
    },
    "box42": {
      "code": "COMMISSIONS",
      "cra": "T1 lines 10120 and 22900",
      "message": "Employment commissions are not covered yet."
    },
    "box43": {
      "code": "FORCES_POLICE_DEDUCTION",
      "cra": "T1 line 24400",
      "message": "The Canadian Armed Forces and police deduction is not covered yet."
    },
    "box46": {
      "code": "DONATIONS",
      "cra": "Schedule 9; T1 line 34900",
      "message": "Charitable donations are not covered yet."
    },
    "box66": {
      "code": "RETIRING_ALLOWANCE",
      "cra": "T1 line 13000",
      "message": "Retiring allowances are not covered yet."
    },
    "box67": {
      "code": "RETIRING_ALLOWANCE",
      "cra": "T1 line 13000",
      "message": "Retiring allowances are not covered yet."
    },
    "box69": {
      "code": "INDIAN_ACT_EXEMPT_INCOME",
      "cra": "Form T90",
      "message": "Income exempt under the Indian Act is not covered yet."
    },
    "box71": {
      "code": "INDIAN_ACT_EXEMPT_INCOME",
      "cra": "Form T90",
      "message": "Income exempt under the Indian Act is not covered yet."
    },
    "box74": {
      "code": "PAST_SERVICE_PENSION",
      "cra": "T1 line 20700",
      "message": "Past service pension contributions for 1989 or earlier are not covered yet."
    },
    "box75": {
      "code": "PAST_SERVICE_PENSION",
      "cra": "T1 line 20700",
      "message": "Past service pension contributions for 1989 or earlier are not covered yet."
    },
    "box77": {
      "code": "WORKERS_COMPENSATION_REPAID",
      "cra": "T1 line 22900",
      "message": "Workers' compensation repaid to an employer is not covered yet."
    },
    "box78": {
      "code": "SELF_EMPLOYMENT_SLIP_INCOME",
      "cra": "Forms T2121 and T2125",
      "message": "Fishing, agency, taxi and barber income is not covered yet."
    },
    "box79": {
      "code": "SELF_EMPLOYMENT_SLIP_INCOME",
      "cra": "Forms T2121 and T2125",
      "message": "Fishing, agency, taxi and barber income is not covered yet."
    },
    "box80": {
      "code": "SELF_EMPLOYMENT_SLIP_INCOME",
      "cra": "Forms T2121 and T2125",
      "message": "Fishing, agency, taxi and barber income is not covered yet."
    },
    "box81": {
      "code": "SELF_EMPLOYMENT_SLIP_INCOME",
      "cra": "Forms T2121 and T2125",
      "message": "Fishing, agency, taxi and barber income is not covered yet."
    },
    "box82": {
      "code": "SELF_EMPLOYMENT_SLIP_INCOME",
      "cra": "Forms T2121 and T2125",
      "message": "Fishing, agency, taxi and barber income is not covered yet."
    },
    "box83": {
      "code": "SELF_EMPLOYMENT_SLIP_INCOME",
      "cra": "Forms T2121 and T2125",
      "message": "Fishing, agency, taxi and barber income is not covered yet."
    },
    "box85": {
      "code": "MEDICAL_PREMIUMS",
      "cra": "T1 lines 33099 and 33199",
      "message": "Medical expenses, including health plan premiums, are not covered yet."
    },
    "box87": {
      "code": "EMERGENCY_VOLUNTEER",
      "cra": "T1 lines 10105, 31220 and 31240",
      "message": "Emergency services volunteer amounts are not covered yet."
    },
    "box88": {
      "code": "INDIAN_ACT_EXEMPT_INCOME",
      "cra": "Form T90",
      "message": "Income exempt under the Indian Act is not covered yet."
    },
    "box91": {
      "code": "SECURITY_OPTIONS",
      "cra": "T1 line 24900",
      "message": "Security options deductions are not covered yet."
    },
    "box92": {
      "code": "SECURITY_OPTIONS",
      "cra": "T1 line 24900",
      "message": "Security options deductions are not covered yet."
    },
    "box94": {
      "code": "INDIAN_ACT_EXEMPT_INCOME",
      "cra": "Form T90",
      "message": "Income exempt under the Indian Act is not covered yet."
    },
    "box95": {
      "code": "INDIAN_ACT_EXEMPT_INCOME",
      "cra": "Form T90",
      "message": "Income exempt under the Indian Act is not covered yet."
    }
  },
  "QUEBEC_PROVINCE_REASON": {
    "code": "QUEBEC_EMPLOYMENT",
    "cra": "Form RC381",
    "message": "Employment in Quebec is not covered yet."
  },
  "QUESTIONS": {
    "fhsaActivity": {
      "code": "FHSA_ACTIVITY",
      "cra": "Schedule 15; T1 lines 20805, 12905 and 12906",
      "ask": "For 2025, did you open your first FHSA, contribute to an FHSA, transfer money from an RRSP to an FHSA, make any withdrawal or transfer out of an FHSA, become a successor holder of one, get a T4FHSA slip or any amount from an FHSA, or do you want to claim an FHSA deduction?",
      "message": "First home savings account (FHSA) activity is not covered yet."
    },
    "advancedCwbPayments": {
      "code": "ADVANCED_CWB_PAYMENTS",
      "cra": "T1 line 41500; Schedule 6",
      "ask": "Did you receive advance payments of the Canada workers benefit for 2025 (an RC210 slip)?",
      "message": "Advance Canada workers benefit payments must be reported, which is not covered yet."
    },
    "tuitionAmounts": {
      "code": "TUITION",
      "cra": "Schedule 11 lines 32000, 32001 and 32300; T1 line 45350; Schedule SK(S11); SK428 line 58560",
      "ask": "Answer yes even if you do not want to claim anything. Were tuition fees for your own studies paid for 2025, at a school in or outside Canada (you may have a T2202, TL11A or TL11C certificate or a receipt)? Or do you have unused tuition, education or textbook amounts from earlier years? To check, look for unused federal or Saskatchewan amounts on your 2024 notice of assessment or reassessment.",
      "message": "Tuition, and unused tuition amounts from earlier years, are not covered yet."
    },
    "selfEmployment": {
      "code": "SELF_EMPLOYMENT",
      "cra": "T1 lines 13499 to 14300; Schedule 8 Parts 4 and 5",
      "ask": "Did you have any self-employment, business, commission, farming or fishing income?",
      "message": "Self-employment income is not covered yet."
    },
    "employmentIncomeNotOnT4": {
      "code": "EMPLOYMENT_INCOME_NOT_ON_T4",
      "cra": "T1 line 10400",
      "ask": "Did you have employment income, such as tips, that is not on a T4?",
      "message": "Employment income that is not on a T4 is not covered yet."
    },
    "otherIncome": {
      "code": "OTHER_INCOME",
      "cra": "T1 lines 11300 to 13010 and 14400 to 14600",
      "ask": "Did you have any other income, such as CPP, OAS, EI or other benefits, pensions, interest, dividends, rent, capital gains, RRSP withdrawals, scholarships, support, workers' compensation or social assistance?",
      "message": "Income other than T4 employment income is not covered yet."
    },
    "indianActExemptIncome": {
      "code": "INDIAN_ACT_EXEMPT_INCOME",
      "cra": "Form T90",
      "ask": "Do you have income that is exempt under the Indian Act?",
      "message": "Income exempt under the Indian Act is not covered yet."
    },
    "foreignPropertyReporting": {
      "code": "FOREIGN_PROPERTY",
      "cra": "T1 line 26600; Form T1135",
      "ask": "Did you own specified foreign property that you must report on Form T1135?",
      "message": "Foreign property reporting is not covered yet."
    },
    "taxInstalments": {
      "code": "TAX_INSTALMENTS",
      "cra": "T1 line 47600",
      "ask": "Did you pay any 2025 tax by instalments?",
      "message": "Tax paid by instalments is not covered yet, so the balance would be wrong."
    },
    "otherDeductions": {
      "code": "OTHER_DEDUCTIONS",
      "cra": "T1 line 20700 (not in T4 box 20); T1 lines 20806 to 25600 (other than RRSP, dues and CPP)",
      "ask": "Do you want to claim any other deduction, such as pension plan contributions that are not in box 20 of a T4, child care, moving, disability supports, support paid, interest or carrying charges, employment expenses, northern residents or losses from other years?",
      "message": "That deduction is not covered yet."
    },
    "otherFederalCredits": {
      "code": "OTHER_FEDERAL_CREDITS",
      "cra": "T1 lines 30100 to 34900 (other than 30800, 31200 and 31260), 40425 to 41500 and 45200 to 47555",
      "ask": "Do you want to claim any other federal credit or benefit, such as tuition transferred to you by a child or grandchild, training, student loan interest, medical, donations, disability, home buyers, home accessibility or renovation, adoption, volunteer firefighter or search and rescue, political contributions, labour-sponsored funds, Canada workers benefit, teacher supplies or a GST/HST rebate?",
      "message": "That federal credit is not covered yet."
    },
    "saskatchewanCredits": {
      "code": "SASKATCHEWAN_CREDITS",
      "cra": "SK428; Forms SK479, RC360 and T1279",
      "ask": "Do you want to claim any other Saskatchewan credit, such as home renovation, fertility treatment, first-time home buyer, graduate retention, volunteer emergency services, political contributions, labour-sponsored funds or mineral exploration?",
      "message": "That Saskatchewan credit is not covered yet."
    },
    "cppDisabilityPension": {
      "code": "CPP_QPP_DISABILITY",
      "cra": "Schedule 8 Part 2, condition (b)",
      "ask": "Did you receive a CPP or QPP disability pension in any month of 2025?",
      "message": "A CPP or QPP disability pension changes your CPP months, which is not covered yet."
    },
    "cpt30ElectionOrRevocation": {
      "code": "CPT30_ELECTION",
      "cra": "Schedule 8 Part 2, conditions (c), (d) and (e); Form CPT30",
      "ask": "Did you elect to stop CPP contributions or revoke that election in 2025, or is an earlier election still in effect?",
      "message": "Elections to stop or restart CPP contributions are not covered yet."
    },
    "cpt20Election": {
      "code": "CPT20_ELECTION",
      "cra": "Schedule 8 lines 50373 and 50399; Form CPT20",
      "ask": "Are you electing to pay additional CPP contributions on Form CPT20?",
      "message": "Paying additional CPP contributions is not covered yet."
    },
    "diedIn2025": {
      "code": "DEATH_IN_YEAR",
      "cra": "Schedule 8 Part 2, condition (h)",
      "ask": "Is this return for a person who died in 2025?",
      "message": "A return for a person who died in the year is not covered."
    },
    "hbpOrLlpActivity": {
      "code": "HBP_OR_LLP",
      "cra": "Schedule 7 lines 24600 and 24620; T1 line 12900",
      "ask": "For 2025, must you repay the Home Buyers' Plan or Lifelong Learning Plan, are you designating a repayment, or did you withdraw under either plan?",
      "message": "Home Buyers' Plan and Lifelong Learning Plan repayments and withdrawals are not covered yet."
    },
    "rrspTransfer": {
      "code": "RRSP_TRANSFER",
      "cra": "Schedule 7 line 24640",
      "ask": "Did you transfer any income, such as a retiring allowance or pension payment, to an RRSP, PRPP or SPP?",
      "message": "Transfers to an RRSP, PRPP or SPP are not covered yet."
    },
    "employerPrpp": {
      "code": "EMPLOYER_PRPP",
      "cra": "T1 line 20810; Schedule 7 line 12",
      "ask": "Did your employer contribute to a pooled registered pension plan (PRPP) for you?",
      "message": "Employer PRPP contributions are not covered yet."
    },
    "duesOutsideT4": {
      "code": "DUES_OUTSIDE_T4",
      "cra": "T1 line 21200",
      "ask": "Did you pay union dues or professional fees that are not in box 44 of a T4?",
      "message": "Only the dues in T4 box 44 are covered. Other dues and professional fees are not covered yet."
    }
  },
  "RESIDENCY_REASON": {
    "code": "NOT_SASKATCHEWAN_ALL_YEAR",
    "cra": "T1 page 1; SK428",
    "message": "Only people who lived in Saskatchewan for all of 2025 are covered."
  },
  "TAX_YEAR_REASON": {
    "code": "TAX_YEAR_NOT_COVERED",
    "cra": "T1 2025 (5000-R E (25))",
    "message": "Only the 2025 tax year is covered."
  },
  "TURNED_18_IN_DECEMBER_CPP_REASON": {
    "code": "TURNED_18_IN_DECEMBER_WITH_CPP",
    "cra": "Schedule 8 Part 2, condition (a); T4 boxes 16 and 16A",
    "message": "CPP contributions for someone who turned 18 in December 2025 are waiting on a BrightTax project decision, so no number is shown yet. This is not a CRA rule excluding them."
  },
  "UNDER_18_CPP_REASON": {
    "code": "UNDER_18_WITH_CPP",
    "cra": "Schedule 8 Part 2; T4 boxes 16 and 16A",
    "message": "CPP contributions for someone under 18 for all of 2025 are not covered."
  },
  "UNSUPPORTED_FROM_AGE": 65
};
const examples = [
  {
    "description": "Chosen smaller RRSP deduction leaves contributions carried forward",
    "input": {
      "birthYear": 1990,
      "birthMonth": 6,
      "t4Slips": [
        {
          "box10": "SK",
          "box14": "72000.29",
          "box16": "4034.10",
          "box16A": "28.01",
          "box18": "1077.48",
          "box22": "14000.00",
          "box24": "72000.29",
          "box26": "72000.29"
        }
      ],
      "rrsp": {
        "unusedContributions": "1000.17",
        "contributionsMar4ToDec31of2025": "4000.33",
        "contributionsJan1ToMar2of2026": "999.51",
        "deductionLimit": "10000.00",
        "amountToDeduct": "2000.13"
      }
    },
    "lines": [
      {
        "form": "S8",
        "part": "Part 2",
        "line": "A",
        "count": 12,
        "working": "S8 Part 2: none of conditions (a) to (h) applies; enter 12."
      },
      {
        "form": "S8",
        "line": "B",
        "amount": "71300.00",
        "working": "S8 page 3 monthly proration table, 12-month row, column B; printed amount.",
        "part": "Part 2"
      },
      {
        "form": "S8",
        "line": "C",
        "amount": "9900.00",
        "working": "S8 page 3 monthly proration table, 12-month row, column C; printed amount.",
        "part": "Part 2"
      },
      {
        "form": "S8",
        "line": "D",
        "amount": "81200.00",
        "working": "S8 page 3 monthly proration table, 12-month row, column D; printed amount.",
        "part": "Part 2"
      },
      {
        "form": "S8",
        "line": "E",
        "amount": "3500.00",
        "working": "S8 page 3 monthly proration table, 12-month row, column E; printed amount.",
        "part": "Part 2"
      },
      {
        "form": "S8",
        "line": "1",
        "amount": "72000.29",
        "working": "S8 row 1: min(72000.29, 81200.00); blank box 26 uses box 14, printed zero stays zero; cap each slip at 81200.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "2",
        "amount": "72000.29",
        "working": "Lower of Part 2 D (81200.00) and row 1 (72000.29).",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "3",
        "amount": "71300.00",
        "working": "Copy Part 2 B.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "4",
        "amount": "700.29",
        "working": "Row 2 minus row 3, floor zero: max(0.00, 72000.29 - 71300.00).",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "5",
        "amount": "71300.00",
        "working": "Row 2 minus row 4, non-negative here: 72000.29 - 700.29.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "6",
        "amount": "3500.00",
        "working": "Copy Part 2 E.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "7",
        "amount": "67800.00",
        "working": "Row 5 minus row 6, floor zero: max(0.00, 71300.00 - 3500.00); maximum 67800.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "8",
        "amount": "4034.10",
        "working": "Sum T4 box 16: 4034.10.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "9",
        "amount": "3356.10",
        "working": "Row 8 4034.10 x 83.1933% (S8 page 4 row 9); nearest cent, half up.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "10",
        "amount": "678.00",
        "working": "Row 8 minus row 9: 4034.10 - 3356.10.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "11",
        "amount": "3356.10",
        "working": "Row 7 67800.00 x 4.95% (S8 page 4 row 11), maximum 3356.10; nearest cent, half up.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "12",
        "amount": "678.00",
        "working": "Row 7 67800.00 x 1% (S8 page 4 row 12), maximum 678.00; nearest cent, half up.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "13",
        "amount": "4034.10",
        "working": "Row 11 plus row 12: 3356.10 + 678.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "14",
        "amount": "3356.10",
        "working": "Copy row 9.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "15",
        "amount": "3356.10",
        "working": "Copy row 11.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "16",
        "amount": "0.00",
        "working": "Row 14 minus row 15; preserve sign: 3356.10 - 3356.10.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "17",
        "amount": "678.00",
        "working": "Copy row 10.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "18",
        "amount": "678.00",
        "working": "Copy row 12.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "19",
        "amount": "0.00",
        "working": "Row 17 minus row 18; preserve sign: 678.00 - 678.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "20",
        "amount": "0.00",
        "working": "Row 16 plus row 19; preserve sign: 0.00 + 0.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "21",
        "amount": "28.01",
        "working": "Sum T4 box 16A: 28.01.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "22",
        "amount": "28.01",
        "working": "Row 4 700.29 x 4% (S8 page 4 row 22), maximum 396.00; nearest cent, half up.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "23",
        "amount": "0.00",
        "working": "Row 21 minus row 22; preserve sign: 28.01 - 28.01.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "24",
        "amount": "0.00",
        "working": "Row 20 plus row 23; preserve sign: 0.00 + 0.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "30",
        "amount": "3356.10",
        "working": "Row 16 is zero or positive; copy row 15 to rows 30 and 36; skip rows 31-35.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "36",
        "amount": "3356.10",
        "working": "Copy row 15 under row 30 instruction; enter T1 30800 and SK428 58240.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "37",
        "amount": "678.00",
        "working": "Row 19 zero or positive; copy row 18 to rows 37 and 43; skip rows 38-42.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "43",
        "amount": "678.00",
        "working": "Copy row 18 under row 37 instruction.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "44",
        "amount": "28.01",
        "working": "Row 23 zero or positive; copy row 22 to rows 44 and 47; skip rows 45-46.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "47",
        "amount": "28.01",
        "working": "Copy row 22 under row 44 instruction.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "48",
        "amount": "706.01",
        "working": "Row 43 plus row 47; enter T1 22215: 678.00 + 28.01.",
        "part": "Part 3b"
      },
      {
        "form": "T2204",
        "line": "1",
        "amount": "72000.29",
        "working": "T2204 row 1: sum box 24, or box 14 when blank: 72000.29. Printed zero is zero; no self-employment."
      },
      {
        "form": "T2204",
        "line": "2",
        "amount": "0.00",
        "working": "No self-employment or other eligible earnings."
      },
      {
        "form": "T2204",
        "line": "3",
        "amount": "65700.00",
        "working": "Rows 1 + 2 = 72000.29 + 0.00; maximum 65700.00."
      },
      {
        "form": "T2204",
        "line": "4",
        "amount": "1077.48",
        "working": "Sum box 18: 1077.48. No box 55."
      },
      {
        "form": "T2204",
        "line": "5",
        "amount": "0.00",
        "working": "No Schedule 13 premiums payable."
      },
      {
        "form": "T2204",
        "line": "6",
        "amount": "1077.48",
        "working": "Rows 4 + 5 = 1077.48 + 0.00."
      },
      {
        "form": "T2204",
        "line": "7",
        "amount": "63700.00",
        "working": "Row 3 - 2000.00, floor zero: max(0.00, 65700.00 - 2000.00)."
      },
      {
        "form": "T2204",
        "line": "8",
        "amount": "0.00",
        "working": "Rows 6 - 7, floor zero: max(0.00, 1077.48 - 63700.00)."
      },
      {
        "form": "T2204",
        "line": "9",
        "amount": "1077.48",
        "working": "Copy row 4."
      },
      {
        "form": "T2204",
        "line": "10",
        "amount": "1077.48",
        "working": "Row 1 72000.29 x 1.64% (T2204 row 10), maximum 1077.48; round half up to cents. Skip Quebec-only row 11."
      },
      {
        "form": "T2204",
        "line": "12",
        "amount": "1077.48",
        "working": "Resident outside Quebec: copy row 10."
      },
      {
        "form": "T2204",
        "line": "13",
        "amount": "0.00",
        "working": "Rows 9 - 12, floor zero: max(0.00, 1077.48 - 1077.48)."
      },
      {
        "form": "T2204",
        "line": "14",
        "amount": "0.00",
        "working": "Greater of row 8 (0.00) and row 13 (0.00)."
      },
      {
        "form": "T2204",
        "line": "15",
        "amount": "0.00",
        "working": "Lesser of row 9 (1077.48) and row 14 (0.00). Not more than 1.00: do not enter on T1 45000."
      },
      {
        "form": "T2204",
        "line": "16",
        "amount": "1077.48",
        "working": "Least of rows 7 (63700.00), 9 (1077.48), 12 (1077.48); enter on T1 31200 and SK428 58300."
      },
      {
        "form": "S7",
        "line": "1",
        "amount": "1000.17",
        "working": "Unused contributions on invented latest assessment: 1000.17.",
        "part": "Part A"
      },
      {
        "form": "S7",
        "line": "2",
        "amount": "4000.33",
        "working": "Contributions March 4 through December 31, 2025: 4000.33.",
        "part": "Part A"
      },
      {
        "form": "S7",
        "line": "3",
        "amount": "999.51",
        "working": "Contributions January 1 through March 2, 2026: 999.51.",
        "part": "Part A"
      },
      {
        "form": "S7",
        "line": "4",
        "amount": "4999.84",
        "working": "Rows 2 + 3 = 4000.33 + 999.51.",
        "part": "Part A"
      },
      {
        "form": "S7",
        "line": "5",
        "amount": "6000.01",
        "working": "Rows 1 + 4 = 1000.17 + 4999.84; carry to row 6.",
        "part": "Part A"
      },
      {
        "form": "S7",
        "line": "6",
        "amount": "6000.01",
        "working": "Copy Part A row 5.",
        "part": "Part B"
      },
      {
        "form": "S7",
        "line": "9",
        "amount": "0.00",
        "working": "No HBP or LLP repayment required: enter zero and skip rows 7-8, as Part B instructs.",
        "part": "Part B"
      },
      {
        "form": "S7",
        "line": "10",
        "amount": "6000.01",
        "working": "Rows 6 - 9 = 6000.01 - 0.00.",
        "part": "Part B"
      },
      {
        "form": "S7",
        "line": "11",
        "amount": "10000.00",
        "working": "Invented 2025 deduction limit on latest assessment: 10000.00.",
        "part": "Part C"
      },
      {
        "form": "S7",
        "line": "12",
        "amount": "0.00",
        "working": "No employer PRPP contributions.",
        "part": "Part C"
      },
      {
        "form": "S7",
        "line": "13",
        "amount": "10000.00",
        "working": "Rows 11 - 12 = 10000.00 - 0.00.",
        "part": "Part C"
      },
      {
        "form": "S7",
        "line": "14",
        "amount": "6000.01",
        "working": "Copy Part B row 10.",
        "part": "Part C"
      },
      {
        "form": "S7",
        "line": "15",
        "amount": "0.00",
        "working": "No eligible transfers.",
        "part": "Part C"
      },
      {
        "form": "S7",
        "line": "16",
        "amount": "6000.01",
        "working": "Rows 14 - 15 = 6000.01 - 0.00.",
        "part": "Part C"
      },
      {
        "form": "S7",
        "line": "17",
        "amount": "6000.01",
        "working": "Lesser of row 13 (10000.00) and row 16 (6000.01).",
        "part": "Part C"
      },
      {
        "form": "S7",
        "line": "18",
        "amount": "2000.13",
        "working": "Person chooses 2000.13, below row 17 maximum 6000.01.",
        "part": "Part C"
      },
      {
        "form": "S7",
        "line": "19",
        "amount": "2000.13",
        "working": "Rows 15 + 18 = 0.00 + 2000.13.",
        "part": "Part C"
      },
      {
        "form": "S7",
        "line": "20",
        "amount": "2000.13",
        "working": "Lesser of row 10 (6000.01) and row 19 (2000.13); enter on T1 20800.",
        "part": "Part C"
      },
      {
        "form": "S7",
        "line": "21",
        "amount": "6000.01",
        "working": "Copy Part B row 10.",
        "part": "Part D"
      },
      {
        "form": "S7",
        "line": "22",
        "amount": "2000.13",
        "working": "Copy Part C row 20.",
        "part": "Part D"
      },
      {
        "form": "S7",
        "line": "23",
        "amount": "3999.88",
        "working": "Rows 21 - 22 = 6000.01 - 2000.13; unused contributions carried forward.",
        "part": "Part D"
      },
      {
        "form": "T1",
        "line": "10100",
        "amount": "72000.29",
        "working": "Sum T4 box 14: 72000.29."
      },
      {
        "form": "T1",
        "line": "21",
        "amount": "72000.29",
        "working": "Rows 1-20: employment income 72000.29; no other income."
      },
      {
        "form": "T1",
        "line": "28",
        "amount": "72000.29",
        "working": "Row 21 72000.29 + row 27 0.00 (no self-employment)."
      },
      {
        "form": "T1",
        "line": "15000",
        "amount": "72000.29",
        "working": "Row 28 72000.29 + row 32 0.00 (no benefits in rows 29-31)."
      },
      {
        "form": "T1",
        "line": "34",
        "amount": "72000.29",
        "working": "Copy 15000 (row 33)."
      },
      {
        "form": "T1",
        "line": "20800",
        "amount": "2000.13",
        "working": "Copy S7 Part C row 20."
      },
      {
        "form": "T1",
        "line": "22215",
        "amount": "706.01",
        "working": "Copy S8 Part 3b row 48."
      },
      {
        "form": "T1",
        "line": "23300",
        "amount": "2706.14",
        "working": "Sum rows 35-52: 2000.13 + 706.01."
      },
      {
        "form": "T1",
        "line": "23400",
        "amount": "69294.15",
        "working": "Row 34 - row 53 = 72000.29 - 2706.14; preserve negative amount."
      },
      {
        "form": "T1",
        "line": "23500",
        "amount": "0.00",
        "working": "No EI benefits, OAS or net federal supplements: printed instruction says enter zero."
      },
      {
        "form": "T1",
        "line": "23600",
        "amount": "69294.15",
        "working": "Rows 54 - 55, floor zero: max(0.00, 69294.15 - 0.00)."
      },
      {
        "form": "T1",
        "line": "57",
        "amount": "69294.15",
        "working": "Copy 23600 (row 56)."
      },
      {
        "form": "T1",
        "line": "25700",
        "amount": "0.00",
        "working": "No deductions in rows 58-67; sum is zero."
      },
      {
        "form": "T1",
        "line": "26000",
        "amount": "69294.15",
        "working": "Row 57 - row 68 = 69294.15 - 0.00; non-negative."
      },
      {
        "form": "T1",
        "line": "70",
        "amount": "69294.15",
        "working": "Copy 26000; select printed column containing this taxable income (upper boundary inclusive)."
      },
      {
        "form": "T1",
        "line": "71",
        "amount": "57375.00",
        "working": "5000-R page 5 row 71: printed lower limit of selected column."
      },
      {
        "form": "T1",
        "line": "72",
        "amount": "11919.15",
        "working": "Rows 70 - 71 = 69294.15 - 57375.00."
      },
      {
        "form": "T1",
        "line": "74",
        "amount": "2443.43",
        "working": "Row 72 11919.15 x 20.5% (5000-R page 5 row 73); round nearest cent, half up."
      },
      {
        "form": "T1",
        "line": "75",
        "amount": "8319.38",
        "working": "5000-R page 5 row 75: printed constant for selected column; do not recompute from earlier brackets."
      },
      {
        "form": "T1",
        "line": "76",
        "amount": "10762.81",
        "working": "Rows 74 + 75 = 2443.43 + 8319.38; carry to row 119."
      },
      {
        "form": "T1",
        "line": "30000",
        "amount": "16129.00",
        "working": "T1 page 5 row 77: net income at most 177882.00; use printed 16129.00."
      },
      {
        "form": "T1",
        "line": "84",
        "amount": "16129.00",
        "working": "Sum rows 77-83; only basic personal amount applies."
      },
      {
        "form": "T1",
        "line": "85",
        "amount": "16129.00",
        "working": "Copy row 84."
      },
      {
        "form": "T1",
        "line": "30800",
        "amount": "3356.10",
        "working": "Copy S8 Part 3b row 36."
      },
      {
        "form": "T1",
        "line": "31200",
        "amount": "1077.48",
        "working": "Copy T2204 row 16."
      },
      {
        "form": "T1",
        "line": "31260",
        "amount": "1471.00",
        "working": "Lesser of printed 1471.00 and rows 1 + 2 (72000.29 + 0.00)."
      },
      {
        "form": "T1",
        "line": "96",
        "amount": "5904.58",
        "working": "Sum rows 86-95: 3356.10 + 1077.48 + 1471.00; remaining items do not apply."
      },
      {
        "form": "T1",
        "line": "98",
        "amount": "22033.58",
        "working": "Rows 85 + 96 + 97 = 16129.00 + 5904.58 + 0.00."
      },
      {
        "form": "T1",
        "line": "101",
        "amount": "22033.58",
        "working": "Rows 98-100; no disability amounts, so copy row 98."
      },
      {
        "form": "T1",
        "line": "106",
        "amount": "22033.58",
        "working": "Rows 101-105; no interest or tuition credits or transfers, so copy row 101."
      },
      {
        "form": "T1",
        "line": "33500",
        "amount": "22033.58",
        "working": "Row 106 22033.58 + row 112 0.00; no medical expense claim."
      },
      {
        "form": "T1",
        "line": "33800",
        "amount": "3194.87",
        "working": "Row 113 22033.58 x 14.5% (5000-R page 6 row 114); nearest cent, half up."
      },
      {
        "form": "5000-D1",
        "line": "1",
        "amount": "3194.87",
        "working": "Copy T1 33800.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "2",
        "amount": "0.00",
        "working": "No donations; Schedule 9 row 22 is zero.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "3",
        "amount": "3194.87",
        "working": "Rows 1 + 2 = 3194.87 + 0.00.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "4",
        "amount": "8319.38",
        "working": "Printed threshold.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "5",
        "amount": "0.00",
        "working": "Rows 3 - 4, floor zero: max(0.00, 3194.87 - 8319.38).",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "7",
        "amount": "0.00",
        "working": "Row 5 0.00 x 3.45% (5000-D1 page 7 line 34990 row 6); enter on T1 34990.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "T1",
        "line": "34990",
        "amount": "0.00",
        "working": "Copy 5000-D1 line 34990 worksheet row 7."
      },
      {
        "form": "T1",
        "line": "35000",
        "amount": "3194.87",
        "working": "Rows 115-117 = 3194.87 + 0.00 donations + 0.00 top-up."
      },
      {
        "form": "T1",
        "line": "119",
        "amount": "10762.81",
        "working": "Copy row 76."
      },
      {
        "form": "T1",
        "line": "40400",
        "amount": "10762.81",
        "working": "Rows 119 + 120 = 10762.81 + 0.00 (no split income)."
      },
      {
        "form": "T1",
        "line": "122",
        "amount": "3194.87",
        "working": "Copy 35000."
      },
      {
        "form": "T1",
        "line": "125",
        "amount": "3194.87",
        "working": "Rows 122-124 = 3194.87 + 0.00 + 0.00."
      },
      {
        "form": "T1",
        "line": "42900",
        "amount": "7567.94",
        "working": "Rows 121 - 125, floor zero: max(0.00, 10762.81 - 3194.87)."
      },
      {
        "form": "T1",
        "line": "128",
        "amount": "7567.94",
        "working": "Rows 126 + 127: carry 7567.94; other operand zero (not applicable); no negative result."
      },
      {
        "form": "T1",
        "line": "130",
        "amount": "7567.94",
        "working": "Rows 128 - 129: carry 7567.94; other operand zero (not applicable); no negative result."
      },
      {
        "form": "T1",
        "line": "132",
        "amount": "7567.94",
        "working": "Rows 130 + 131: carry 7567.94; other operand zero (not applicable); no negative result."
      },
      {
        "form": "T1",
        "line": "40600",
        "amount": "7567.94",
        "working": "Rows 132 - 133: carry 7567.94; other operand zero (not applicable); no negative result."
      },
      {
        "form": "T1",
        "line": "41600",
        "amount": "0.00",
        "working": "No political, investment or labour-sponsored fund credits: rows 135-137 sum to zero."
      },
      {
        "form": "T1",
        "line": "41700",
        "amount": "7567.94",
        "working": "Rows 134 - 138 = 7567.94 - 0.00; non-negative."
      },
      {
        "form": "T1",
        "line": "42000",
        "amount": "7567.94",
        "working": "Rows 139-141: 7567.94 + 0.00 + 0.00. ACWB and special taxes are outside these invented facts."
      },
      {
        "form": "SK428",
        "line": "1",
        "amount": "69294.15",
        "working": "Copy T1 26000."
      },
      {
        "form": "SK428",
        "line": "2",
        "amount": "69294.15",
        "working": "Copy row 1; select column with inclusive upper boundary."
      },
      {
        "form": "SK428",
        "line": "3",
        "amount": "53463.00",
        "working": "SK428 page 1 row 3: printed lower limit of selected column."
      },
      {
        "form": "SK428",
        "line": "4",
        "amount": "15831.15",
        "working": "Rows 2 - 3 = 69294.15 - 53463.00."
      },
      {
        "form": "SK428",
        "line": "6",
        "amount": "1978.89",
        "working": "Row 4 15831.15 x 12.5% (SK428 page 1 row 5); nearest cent, half up."
      },
      {
        "form": "SK428",
        "line": "7",
        "amount": "5613.62",
        "working": "SK428 page 1 row 7: printed constant; do not reconstruct from earlier brackets."
      },
      {
        "form": "SK428",
        "line": "8",
        "amount": "7592.51",
        "working": "Rows 6 + 7 = 1978.89 + 5613.62; carry to row 58."
      },
      {
        "form": "SK428",
        "line": "58040",
        "amount": "19491.00",
        "working": "SK428 page 1 row 9: printed basic personal amount."
      },
      {
        "form": "SK428",
        "line": "20",
        "amount": "19491.00",
        "working": "Sum applicable rows 9, 10, 13, 16-19; only row 9 applies."
      },
      {
        "form": "SK428",
        "line": "21",
        "amount": "19491.00",
        "working": "Copy row 20."
      },
      {
        "form": "SK428",
        "line": "58240",
        "amount": "3356.10",
        "working": "Copy T1 30800."
      },
      {
        "form": "SK428",
        "line": "58300",
        "amount": "1077.48",
        "working": "Copy T1 31200."
      },
      {
        "form": "SK428",
        "line": "31",
        "amount": "4433.58",
        "working": "Rows 22-30: 3356.10 + 1077.48; other claims absent."
      },
      {
        "form": "SK428",
        "line": "32",
        "amount": "23924.58",
        "working": "Rows 21 + 31 = 19491.00 + 4433.58."
      },
      {
        "form": "SK428",
        "line": "35",
        "amount": "23924.58",
        "working": "Sum rows 32-34; no pension or caregiver amounts."
      },
      {
        "form": "SK428",
        "line": "38",
        "amount": "23924.58",
        "working": "Sum rows 35-37; no disability amounts."
      },
      {
        "form": "SK428",
        "line": "42",
        "amount": "23924.58",
        "working": "Sum rows 38-41; no interest, tuition or transfers."
      },
      {
        "form": "SK428",
        "line": "58800",
        "amount": "23924.58",
        "working": "Rows 42 + 50 = 23924.58 + 0.00; no medical expense claim."
      },
      {
        "form": "SK428",
        "line": "58840",
        "amount": "2512.08",
        "working": "Row 51 23924.58 x 10.5% (SK428 page 2 row 52); nearest cent, half up."
      },
      {
        "form": "SK428",
        "line": "61500",
        "amount": "2512.08",
        "working": "Rows 53 + 56 = 2512.08 + 0.00; no donations; carry to row 63."
      },
      {
        "form": "SK428",
        "line": "58",
        "amount": "7592.51",
        "working": "Copy row 8."
      },
      {
        "form": "SK428",
        "line": "60",
        "amount": "7592.51",
        "working": "Rows 58 - 59 = 7592.51 - 0.00 (no capital gains credit)."
      },
      {
        "form": "SK428",
        "line": "62",
        "amount": "7592.51",
        "working": "Rows 60 + 61 = 7592.51 + 0.00 (no split income)."
      },
      {
        "form": "SK428",
        "line": "63",
        "amount": "2512.08",
        "working": "Copy row 57."
      },
      {
        "form": "SK428",
        "line": "66",
        "amount": "2512.08",
        "working": "Rows 63-65 = 2512.08 + 0.00 + 0.00; no dividend or minimum tax credits."
      },
      {
        "form": "SK428",
        "line": "67",
        "amount": "5080.43",
        "working": "Rows 62 - 66, floor zero: max(0.00, 7592.51 - 2512.08)."
      },
      {
        "form": "SK428",
        "line": "69",
        "amount": "5080.43",
        "working": "Rows 67 + 68: carry 5080.43; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "71",
        "amount": "5080.43",
        "working": "Rows 69 - 70: carry 5080.43; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "74",
        "amount": "5080.43",
        "working": "Rows 71 - 73: carry 5080.43; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "78",
        "amount": "5080.43",
        "working": "Rows 74 - 77: carry 5080.43; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "80",
        "amount": "5080.43",
        "working": "Rows 78 - 79: carry 5080.43; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "82",
        "amount": "5080.43",
        "working": "Rows 80 - 81: carry 5080.43; other operand zero (not applicable), no negative result. Enter on T1 42800."
      },
      {
        "form": "T1",
        "line": "143",
        "amount": "7567.94",
        "working": "Copy T1 42000."
      },
      {
        "form": "T1",
        "line": "42800",
        "amount": "5080.43",
        "working": "Copy SK428 row 82, including when zero."
      },
      {
        "form": "T1",
        "line": "43500",
        "amount": "12648.37",
        "working": "Rows 143-147 = 7567.94 + 0.00 + 0.00 + 0.00 + 5080.43."
      },
      {
        "form": "T1",
        "line": "149",
        "amount": "12648.37",
        "working": "Copy row 148 (43500)."
      },
      {
        "form": "T1",
        "line": "43700",
        "amount": "14000.00",
        "working": "Sum T4 box 22: 14000.00."
      },
      {
        "form": "T1",
        "line": "48200",
        "amount": "14000.00",
        "working": "Rows 150-165: withholding 14000.00 + CPP overpayment 0.00 + EI overpayment 0.00; no other credits in this scoped fixture."
      },
      {
        "form": "T1",
        "line": "167",
        "amount": "-1351.63",
        "working": "Row 149 - row 166 = 12648.37 - 14000.00; retain sign."
      },
      {
        "form": "T1",
        "line": "48400",
        "amount": "1351.63",
        "working": "Row 167 negative (-1351.63); refund magnitude 1351.63. Leave balance owing blank."
      }
    ]
  },
  {
    "description": "Third federal bracket and second Saskatchewan bracket",
    "input": {
      "birthYear": 1990,
      "birthMonth": 6,
      "t4Slips": [
        {
          "box10": "SK",
          "box14": "140123.45",
          "box16": "4034.10",
          "box16A": "396.00",
          "box18": "1077.48",
          "box22": "30000.00",
          "box24": "140123.45",
          "box26": "140123.45"
        }
      ],
      "rrsp": null
    },
    "lines": [
      {
        "form": "S8",
        "part": "Part 2",
        "line": "A",
        "count": 12,
        "working": "S8 Part 2: none of conditions (a) to (h) applies; enter 12."
      },
      {
        "form": "S8",
        "line": "B",
        "amount": "71300.00",
        "working": "S8 page 3 monthly proration table, 12-month row, column B; printed amount.",
        "part": "Part 2"
      },
      {
        "form": "S8",
        "line": "C",
        "amount": "9900.00",
        "working": "S8 page 3 monthly proration table, 12-month row, column C; printed amount.",
        "part": "Part 2"
      },
      {
        "form": "S8",
        "line": "D",
        "amount": "81200.00",
        "working": "S8 page 3 monthly proration table, 12-month row, column D; printed amount.",
        "part": "Part 2"
      },
      {
        "form": "S8",
        "line": "E",
        "amount": "3500.00",
        "working": "S8 page 3 monthly proration table, 12-month row, column E; printed amount.",
        "part": "Part 2"
      },
      {
        "form": "S8",
        "line": "1",
        "amount": "81200.00",
        "working": "S8 row 1: min(140123.45, 81200.00); blank box 26 uses box 14, printed zero stays zero; cap each slip at 81200.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "2",
        "amount": "81200.00",
        "working": "Lower of Part 2 D (81200.00) and row 1 (81200.00).",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "3",
        "amount": "71300.00",
        "working": "Copy Part 2 B.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "4",
        "amount": "9900.00",
        "working": "Row 2 minus row 3, floor zero: max(0.00, 81200.00 - 71300.00).",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "5",
        "amount": "71300.00",
        "working": "Row 2 minus row 4, non-negative here: 81200.00 - 9900.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "6",
        "amount": "3500.00",
        "working": "Copy Part 2 E.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "7",
        "amount": "67800.00",
        "working": "Row 5 minus row 6, floor zero: max(0.00, 71300.00 - 3500.00); maximum 67800.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "8",
        "amount": "4034.10",
        "working": "Sum T4 box 16: 4034.10.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "9",
        "amount": "3356.10",
        "working": "Row 8 4034.10 x 83.1933% (S8 page 4 row 9); nearest cent, half up.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "10",
        "amount": "678.00",
        "working": "Row 8 minus row 9: 4034.10 - 3356.10.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "11",
        "amount": "3356.10",
        "working": "Row 7 67800.00 x 4.95% (S8 page 4 row 11), maximum 3356.10; nearest cent, half up.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "12",
        "amount": "678.00",
        "working": "Row 7 67800.00 x 1% (S8 page 4 row 12), maximum 678.00; nearest cent, half up.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "13",
        "amount": "4034.10",
        "working": "Row 11 plus row 12: 3356.10 + 678.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "14",
        "amount": "3356.10",
        "working": "Copy row 9.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "15",
        "amount": "3356.10",
        "working": "Copy row 11.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "16",
        "amount": "0.00",
        "working": "Row 14 minus row 15; preserve sign: 3356.10 - 3356.10.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "17",
        "amount": "678.00",
        "working": "Copy row 10.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "18",
        "amount": "678.00",
        "working": "Copy row 12.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "19",
        "amount": "0.00",
        "working": "Row 17 minus row 18; preserve sign: 678.00 - 678.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "20",
        "amount": "0.00",
        "working": "Row 16 plus row 19; preserve sign: 0.00 + 0.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "21",
        "amount": "396.00",
        "working": "Sum T4 box 16A: 396.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "22",
        "amount": "396.00",
        "working": "Row 4 9900.00 x 4% (S8 page 4 row 22), maximum 396.00; nearest cent, half up.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "23",
        "amount": "0.00",
        "working": "Row 21 minus row 22; preserve sign: 396.00 - 396.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "24",
        "amount": "0.00",
        "working": "Row 20 plus row 23; preserve sign: 0.00 + 0.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "30",
        "amount": "3356.10",
        "working": "Row 16 is zero or positive; copy row 15 to rows 30 and 36; skip rows 31-35.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "36",
        "amount": "3356.10",
        "working": "Copy row 15 under row 30 instruction; enter T1 30800 and SK428 58240.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "37",
        "amount": "678.00",
        "working": "Row 19 zero or positive; copy row 18 to rows 37 and 43; skip rows 38-42.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "43",
        "amount": "678.00",
        "working": "Copy row 18 under row 37 instruction.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "44",
        "amount": "396.00",
        "working": "Row 23 zero or positive; copy row 22 to rows 44 and 47; skip rows 45-46.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "47",
        "amount": "396.00",
        "working": "Copy row 22 under row 44 instruction.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "48",
        "amount": "1074.00",
        "working": "Row 43 plus row 47; enter T1 22215: 678.00 + 396.00.",
        "part": "Part 3b"
      },
      {
        "form": "T2204",
        "line": "1",
        "amount": "140123.45",
        "working": "T2204 row 1: sum box 24, or box 14 when blank: 140123.45. Printed zero is zero; no self-employment."
      },
      {
        "form": "T2204",
        "line": "2",
        "amount": "0.00",
        "working": "No self-employment or other eligible earnings."
      },
      {
        "form": "T2204",
        "line": "3",
        "amount": "65700.00",
        "working": "Rows 1 + 2 = 140123.45 + 0.00; maximum 65700.00."
      },
      {
        "form": "T2204",
        "line": "4",
        "amount": "1077.48",
        "working": "Sum box 18: 1077.48. No box 55."
      },
      {
        "form": "T2204",
        "line": "5",
        "amount": "0.00",
        "working": "No Schedule 13 premiums payable."
      },
      {
        "form": "T2204",
        "line": "6",
        "amount": "1077.48",
        "working": "Rows 4 + 5 = 1077.48 + 0.00."
      },
      {
        "form": "T2204",
        "line": "7",
        "amount": "63700.00",
        "working": "Row 3 - 2000.00, floor zero: max(0.00, 65700.00 - 2000.00)."
      },
      {
        "form": "T2204",
        "line": "8",
        "amount": "0.00",
        "working": "Rows 6 - 7, floor zero: max(0.00, 1077.48 - 63700.00)."
      },
      {
        "form": "T2204",
        "line": "9",
        "amount": "1077.48",
        "working": "Copy row 4."
      },
      {
        "form": "T2204",
        "line": "10",
        "amount": "1077.48",
        "working": "Row 1 140123.45 x 1.64% (T2204 row 10), maximum 1077.48; round half up to cents. Skip Quebec-only row 11."
      },
      {
        "form": "T2204",
        "line": "12",
        "amount": "1077.48",
        "working": "Resident outside Quebec: copy row 10."
      },
      {
        "form": "T2204",
        "line": "13",
        "amount": "0.00",
        "working": "Rows 9 - 12, floor zero: max(0.00, 1077.48 - 1077.48)."
      },
      {
        "form": "T2204",
        "line": "14",
        "amount": "0.00",
        "working": "Greater of row 8 (0.00) and row 13 (0.00)."
      },
      {
        "form": "T2204",
        "line": "15",
        "amount": "0.00",
        "working": "Lesser of row 9 (1077.48) and row 14 (0.00). Not more than 1.00: do not enter on T1 45000."
      },
      {
        "form": "T2204",
        "line": "16",
        "amount": "1077.48",
        "working": "Least of rows 7 (63700.00), 9 (1077.48), 12 (1077.48); enter on T1 31200 and SK428 58300."
      },
      {
        "form": "T1",
        "line": "10100",
        "amount": "140123.45",
        "working": "Sum T4 box 14: 140123.45."
      },
      {
        "form": "T1",
        "line": "21",
        "amount": "140123.45",
        "working": "Rows 1-20: employment income 140123.45; no other income."
      },
      {
        "form": "T1",
        "line": "28",
        "amount": "140123.45",
        "working": "Row 21 140123.45 + row 27 0.00 (no self-employment)."
      },
      {
        "form": "T1",
        "line": "15000",
        "amount": "140123.45",
        "working": "Row 28 140123.45 + row 32 0.00 (no benefits in rows 29-31)."
      },
      {
        "form": "T1",
        "line": "34",
        "amount": "140123.45",
        "working": "Copy 15000 (row 33)."
      },
      {
        "form": "T1",
        "line": "22215",
        "amount": "1074.00",
        "working": "Copy S8 Part 3b row 48."
      },
      {
        "form": "T1",
        "line": "23300",
        "amount": "1074.00",
        "working": "Sum rows 35-52: Only enhanced CPP 1074.00."
      },
      {
        "form": "T1",
        "line": "23400",
        "amount": "139049.45",
        "working": "Row 34 - row 53 = 140123.45 - 1074.00; preserve negative amount."
      },
      {
        "form": "T1",
        "line": "23500",
        "amount": "0.00",
        "working": "No EI benefits, OAS or net federal supplements: printed instruction says enter zero."
      },
      {
        "form": "T1",
        "line": "23600",
        "amount": "139049.45",
        "working": "Rows 54 - 55, floor zero: max(0.00, 139049.45 - 0.00)."
      },
      {
        "form": "T1",
        "line": "57",
        "amount": "139049.45",
        "working": "Copy 23600 (row 56)."
      },
      {
        "form": "T1",
        "line": "25700",
        "amount": "0.00",
        "working": "No deductions in rows 58-67; sum is zero."
      },
      {
        "form": "T1",
        "line": "26000",
        "amount": "139049.45",
        "working": "Row 57 - row 68 = 139049.45 - 0.00; non-negative."
      },
      {
        "form": "T1",
        "line": "70",
        "amount": "139049.45",
        "working": "Copy 26000; select printed column containing this taxable income (upper boundary inclusive)."
      },
      {
        "form": "T1",
        "line": "71",
        "amount": "114750.00",
        "working": "5000-R page 5 row 71: printed lower limit of selected column."
      },
      {
        "form": "T1",
        "line": "72",
        "amount": "24299.45",
        "working": "Rows 70 - 71 = 139049.45 - 114750.00."
      },
      {
        "form": "T1",
        "line": "74",
        "amount": "6317.86",
        "working": "Row 72 24299.45 x 26% (5000-R page 5 row 73); round nearest cent, half up."
      },
      {
        "form": "T1",
        "line": "75",
        "amount": "20081.25",
        "working": "5000-R page 5 row 75: printed constant for selected column; do not recompute from earlier brackets."
      },
      {
        "form": "T1",
        "line": "76",
        "amount": "26399.11",
        "working": "Rows 74 + 75 = 6317.86 + 20081.25; carry to row 119."
      },
      {
        "form": "T1",
        "line": "30000",
        "amount": "16129.00",
        "working": "T1 page 5 row 77: net income at most 177882.00; use printed 16129.00."
      },
      {
        "form": "T1",
        "line": "84",
        "amount": "16129.00",
        "working": "Sum rows 77-83; only basic personal amount applies."
      },
      {
        "form": "T1",
        "line": "85",
        "amount": "16129.00",
        "working": "Copy row 84."
      },
      {
        "form": "T1",
        "line": "30800",
        "amount": "3356.10",
        "working": "Copy S8 Part 3b row 36."
      },
      {
        "form": "T1",
        "line": "31200",
        "amount": "1077.48",
        "working": "Copy T2204 row 16."
      },
      {
        "form": "T1",
        "line": "31260",
        "amount": "1471.00",
        "working": "Lesser of printed 1471.00 and rows 1 + 2 (140123.45 + 0.00)."
      },
      {
        "form": "T1",
        "line": "96",
        "amount": "5904.58",
        "working": "Sum rows 86-95: 3356.10 + 1077.48 + 1471.00; remaining items do not apply."
      },
      {
        "form": "T1",
        "line": "98",
        "amount": "22033.58",
        "working": "Rows 85 + 96 + 97 = 16129.00 + 5904.58 + 0.00."
      },
      {
        "form": "T1",
        "line": "101",
        "amount": "22033.58",
        "working": "Rows 98-100; no disability amounts, so copy row 98."
      },
      {
        "form": "T1",
        "line": "106",
        "amount": "22033.58",
        "working": "Rows 101-105; no interest or tuition credits or transfers, so copy row 101."
      },
      {
        "form": "T1",
        "line": "33500",
        "amount": "22033.58",
        "working": "Row 106 22033.58 + row 112 0.00; no medical expense claim."
      },
      {
        "form": "T1",
        "line": "33800",
        "amount": "3194.87",
        "working": "Row 113 22033.58 x 14.5% (5000-R page 6 row 114); nearest cent, half up."
      },
      {
        "form": "5000-D1",
        "line": "1",
        "amount": "3194.87",
        "working": "Copy T1 33800.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "2",
        "amount": "0.00",
        "working": "No donations; Schedule 9 row 22 is zero.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "3",
        "amount": "3194.87",
        "working": "Rows 1 + 2 = 3194.87 + 0.00.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "4",
        "amount": "8319.38",
        "working": "Printed threshold.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "5",
        "amount": "0.00",
        "working": "Rows 3 - 4, floor zero: max(0.00, 3194.87 - 8319.38).",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "7",
        "amount": "0.00",
        "working": "Row 5 0.00 x 3.45% (5000-D1 page 7 line 34990 row 6); enter on T1 34990.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "T1",
        "line": "34990",
        "amount": "0.00",
        "working": "Copy 5000-D1 line 34990 worksheet row 7."
      },
      {
        "form": "T1",
        "line": "35000",
        "amount": "3194.87",
        "working": "Rows 115-117 = 3194.87 + 0.00 donations + 0.00 top-up."
      },
      {
        "form": "T1",
        "line": "119",
        "amount": "26399.11",
        "working": "Copy row 76."
      },
      {
        "form": "T1",
        "line": "40400",
        "amount": "26399.11",
        "working": "Rows 119 + 120 = 26399.11 + 0.00 (no split income)."
      },
      {
        "form": "T1",
        "line": "122",
        "amount": "3194.87",
        "working": "Copy 35000."
      },
      {
        "form": "T1",
        "line": "125",
        "amount": "3194.87",
        "working": "Rows 122-124 = 3194.87 + 0.00 + 0.00."
      },
      {
        "form": "T1",
        "line": "42900",
        "amount": "23204.24",
        "working": "Rows 121 - 125, floor zero: max(0.00, 26399.11 - 3194.87)."
      },
      {
        "form": "T1",
        "line": "128",
        "amount": "23204.24",
        "working": "Rows 126 + 127: carry 23204.24; other operand zero (not applicable); no negative result."
      },
      {
        "form": "T1",
        "line": "130",
        "amount": "23204.24",
        "working": "Rows 128 - 129: carry 23204.24; other operand zero (not applicable); no negative result."
      },
      {
        "form": "T1",
        "line": "132",
        "amount": "23204.24",
        "working": "Rows 130 + 131: carry 23204.24; other operand zero (not applicable); no negative result."
      },
      {
        "form": "T1",
        "line": "40600",
        "amount": "23204.24",
        "working": "Rows 132 - 133: carry 23204.24; other operand zero (not applicable); no negative result."
      },
      {
        "form": "T1",
        "line": "41600",
        "amount": "0.00",
        "working": "No political, investment or labour-sponsored fund credits: rows 135-137 sum to zero."
      },
      {
        "form": "T1",
        "line": "41700",
        "amount": "23204.24",
        "working": "Rows 134 - 138 = 23204.24 - 0.00; non-negative."
      },
      {
        "form": "T1",
        "line": "42000",
        "amount": "23204.24",
        "working": "Rows 139-141: 23204.24 + 0.00 + 0.00. ACWB and special taxes are outside these invented facts."
      },
      {
        "form": "SK428",
        "line": "1",
        "amount": "139049.45",
        "working": "Copy T1 26000."
      },
      {
        "form": "SK428",
        "line": "2",
        "amount": "139049.45",
        "working": "Copy row 1; select column with inclusive upper boundary."
      },
      {
        "form": "SK428",
        "line": "3",
        "amount": "53463.00",
        "working": "SK428 page 1 row 3: printed lower limit of selected column."
      },
      {
        "form": "SK428",
        "line": "4",
        "amount": "85586.45",
        "working": "Rows 2 - 3 = 139049.45 - 53463.00."
      },
      {
        "form": "SK428",
        "line": "6",
        "amount": "10698.31",
        "working": "Row 4 85586.45 x 12.5% (SK428 page 1 row 5); nearest cent, half up."
      },
      {
        "form": "SK428",
        "line": "7",
        "amount": "5613.62",
        "working": "SK428 page 1 row 7: printed constant; do not reconstruct from earlier brackets."
      },
      {
        "form": "SK428",
        "line": "8",
        "amount": "16311.93",
        "working": "Rows 6 + 7 = 10698.31 + 5613.62; carry to row 58."
      },
      {
        "form": "SK428",
        "line": "58040",
        "amount": "19491.00",
        "working": "SK428 page 1 row 9: printed basic personal amount."
      },
      {
        "form": "SK428",
        "line": "20",
        "amount": "19491.00",
        "working": "Sum applicable rows 9, 10, 13, 16-19; only row 9 applies."
      },
      {
        "form": "SK428",
        "line": "21",
        "amount": "19491.00",
        "working": "Copy row 20."
      },
      {
        "form": "SK428",
        "line": "58240",
        "amount": "3356.10",
        "working": "Copy T1 30800."
      },
      {
        "form": "SK428",
        "line": "58300",
        "amount": "1077.48",
        "working": "Copy T1 31200."
      },
      {
        "form": "SK428",
        "line": "31",
        "amount": "4433.58",
        "working": "Rows 22-30: 3356.10 + 1077.48; other claims absent."
      },
      {
        "form": "SK428",
        "line": "32",
        "amount": "23924.58",
        "working": "Rows 21 + 31 = 19491.00 + 4433.58."
      },
      {
        "form": "SK428",
        "line": "35",
        "amount": "23924.58",
        "working": "Sum rows 32-34; no pension or caregiver amounts."
      },
      {
        "form": "SK428",
        "line": "38",
        "amount": "23924.58",
        "working": "Sum rows 35-37; no disability amounts."
      },
      {
        "form": "SK428",
        "line": "42",
        "amount": "23924.58",
        "working": "Sum rows 38-41; no interest, tuition or transfers."
      },
      {
        "form": "SK428",
        "line": "58800",
        "amount": "23924.58",
        "working": "Rows 42 + 50 = 23924.58 + 0.00; no medical expense claim."
      },
      {
        "form": "SK428",
        "line": "58840",
        "amount": "2512.08",
        "working": "Row 51 23924.58 x 10.5% (SK428 page 2 row 52); nearest cent, half up."
      },
      {
        "form": "SK428",
        "line": "61500",
        "amount": "2512.08",
        "working": "Rows 53 + 56 = 2512.08 + 0.00; no donations; carry to row 63."
      },
      {
        "form": "SK428",
        "line": "58",
        "amount": "16311.93",
        "working": "Copy row 8."
      },
      {
        "form": "SK428",
        "line": "60",
        "amount": "16311.93",
        "working": "Rows 58 - 59 = 16311.93 - 0.00 (no capital gains credit)."
      },
      {
        "form": "SK428",
        "line": "62",
        "amount": "16311.93",
        "working": "Rows 60 + 61 = 16311.93 + 0.00 (no split income)."
      },
      {
        "form": "SK428",
        "line": "63",
        "amount": "2512.08",
        "working": "Copy row 57."
      },
      {
        "form": "SK428",
        "line": "66",
        "amount": "2512.08",
        "working": "Rows 63-65 = 2512.08 + 0.00 + 0.00; no dividend or minimum tax credits."
      },
      {
        "form": "SK428",
        "line": "67",
        "amount": "13799.85",
        "working": "Rows 62 - 66, floor zero: max(0.00, 16311.93 - 2512.08)."
      },
      {
        "form": "SK428",
        "line": "69",
        "amount": "13799.85",
        "working": "Rows 67 + 68: carry 13799.85; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "71",
        "amount": "13799.85",
        "working": "Rows 69 - 70: carry 13799.85; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "74",
        "amount": "13799.85",
        "working": "Rows 71 - 73: carry 13799.85; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "78",
        "amount": "13799.85",
        "working": "Rows 74 - 77: carry 13799.85; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "80",
        "amount": "13799.85",
        "working": "Rows 78 - 79: carry 13799.85; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "82",
        "amount": "13799.85",
        "working": "Rows 80 - 81: carry 13799.85; other operand zero (not applicable), no negative result. Enter on T1 42800."
      },
      {
        "form": "T1",
        "line": "143",
        "amount": "23204.24",
        "working": "Copy T1 42000."
      },
      {
        "form": "T1",
        "line": "42800",
        "amount": "13799.85",
        "working": "Copy SK428 row 82, including when zero."
      },
      {
        "form": "T1",
        "line": "43500",
        "amount": "37004.09",
        "working": "Rows 143-147 = 23204.24 + 0.00 + 0.00 + 0.00 + 13799.85."
      },
      {
        "form": "T1",
        "line": "149",
        "amount": "37004.09",
        "working": "Copy row 148 (43500)."
      },
      {
        "form": "T1",
        "line": "43700",
        "amount": "30000.00",
        "working": "Sum T4 box 22: 30000.00."
      },
      {
        "form": "T1",
        "line": "48200",
        "amount": "30000.00",
        "working": "Rows 150-165: withholding 30000.00 + CPP overpayment 0.00 + EI overpayment 0.00; no other credits in this scoped fixture."
      },
      {
        "form": "T1",
        "line": "167",
        "amount": "7004.09",
        "working": "Row 149 - row 166 = 37004.09 - 30000.00; retain sign."
      },
      {
        "form": "T1",
        "line": "48500",
        "amount": "7004.09",
        "working": "Row 167 positive (7004.09); balance owing. Leave refund blank."
      }
    ]
  },
  {
    "description": "EI overpayment exactly 1.00 is not transferred to return",
    "input": {
      "birthYear": 1990,
      "birthMonth": 6,
      "t4Slips": [
        {
          "box10": "SK",
          "box14": "10000.00",
          "box16": "386.75",
          "box16A": "0.00",
          "box18": "165.00",
          "box22": "0.00",
          "box24": "10000.00",
          "box26": "10000.00"
        }
      ],
      "rrsp": null
    },
    "lines": [
      {
        "form": "S8",
        "part": "Part 2",
        "line": "A",
        "count": 12,
        "working": "S8 Part 2: none of conditions (a) to (h) applies; enter 12."
      },
      {
        "form": "S8",
        "line": "B",
        "amount": "71300.00",
        "working": "S8 page 3 monthly proration table, 12-month row, column B; printed amount.",
        "part": "Part 2"
      },
      {
        "form": "S8",
        "line": "C",
        "amount": "9900.00",
        "working": "S8 page 3 monthly proration table, 12-month row, column C; printed amount.",
        "part": "Part 2"
      },
      {
        "form": "S8",
        "line": "D",
        "amount": "81200.00",
        "working": "S8 page 3 monthly proration table, 12-month row, column D; printed amount.",
        "part": "Part 2"
      },
      {
        "form": "S8",
        "line": "E",
        "amount": "3500.00",
        "working": "S8 page 3 monthly proration table, 12-month row, column E; printed amount.",
        "part": "Part 2"
      },
      {
        "form": "S8",
        "line": "1",
        "amount": "10000.00",
        "working": "S8 row 1: min(10000.00, 81200.00); blank box 26 uses box 14, printed zero stays zero; cap each slip at 81200.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "2",
        "amount": "10000.00",
        "working": "Lower of Part 2 D (81200.00) and row 1 (10000.00).",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "3",
        "amount": "71300.00",
        "working": "Copy Part 2 B.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "4",
        "amount": "0.00",
        "working": "Row 2 minus row 3, floor zero: max(0.00, 10000.00 - 71300.00).",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "5",
        "amount": "10000.00",
        "working": "Row 2 minus row 4, non-negative here: 10000.00 - 0.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "6",
        "amount": "3500.00",
        "working": "Copy Part 2 E.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "7",
        "amount": "6500.00",
        "working": "Row 5 minus row 6, floor zero: max(0.00, 10000.00 - 3500.00); maximum 67800.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "8",
        "amount": "386.75",
        "working": "Sum T4 box 16: 386.75.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "9",
        "amount": "321.75",
        "working": "Row 8 386.75 x 83.1933% (S8 page 4 row 9); nearest cent, half up.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "10",
        "amount": "65.00",
        "working": "Row 8 minus row 9: 386.75 - 321.75.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "11",
        "amount": "321.75",
        "working": "Row 7 6500.00 x 4.95% (S8 page 4 row 11), maximum 3356.10; nearest cent, half up.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "12",
        "amount": "65.00",
        "working": "Row 7 6500.00 x 1% (S8 page 4 row 12), maximum 678.00; nearest cent, half up.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "13",
        "amount": "386.75",
        "working": "Row 11 plus row 12: 321.75 + 65.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "14",
        "amount": "321.75",
        "working": "Copy row 9.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "15",
        "amount": "321.75",
        "working": "Copy row 11.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "16",
        "amount": "0.00",
        "working": "Row 14 minus row 15; preserve sign: 321.75 - 321.75.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "17",
        "amount": "65.00",
        "working": "Copy row 10.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "18",
        "amount": "65.00",
        "working": "Copy row 12.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "19",
        "amount": "0.00",
        "working": "Row 17 minus row 18; preserve sign: 65.00 - 65.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "20",
        "amount": "0.00",
        "working": "Row 16 plus row 19; preserve sign: 0.00 + 0.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "21",
        "amount": "0.00",
        "working": "Sum T4 box 16A: 0.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "22",
        "amount": "0.00",
        "working": "Row 4 0.00 x 4% (S8 page 4 row 22), maximum 396.00; nearest cent, half up.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "23",
        "amount": "0.00",
        "working": "Row 21 minus row 22; preserve sign: 0.00 - 0.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "24",
        "amount": "0.00",
        "working": "Row 20 plus row 23; preserve sign: 0.00 + 0.00.",
        "part": "Part 3"
      },
      {
        "form": "S8",
        "line": "30",
        "amount": "321.75",
        "working": "Row 16 is zero or positive; copy row 15 to rows 30 and 36; skip rows 31-35.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "36",
        "amount": "321.75",
        "working": "Copy row 15 under row 30 instruction; enter T1 30800 and SK428 58240.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "37",
        "amount": "65.00",
        "working": "Row 19 zero or positive; copy row 18 to rows 37 and 43; skip rows 38-42.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "43",
        "amount": "65.00",
        "working": "Copy row 18 under row 37 instruction.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "44",
        "amount": "0.00",
        "working": "Row 23 zero or positive; copy row 22 to rows 44 and 47; skip rows 45-46.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "47",
        "amount": "0.00",
        "working": "Copy row 22 under row 44 instruction.",
        "part": "Part 3b"
      },
      {
        "form": "S8",
        "line": "48",
        "amount": "65.00",
        "working": "Row 43 plus row 47; enter T1 22215: 65.00 + 0.00.",
        "part": "Part 3b"
      },
      {
        "form": "T2204",
        "line": "1",
        "amount": "10000.00",
        "working": "T2204 row 1: sum box 24, or box 14 when blank: 10000.00. Printed zero is zero; no self-employment."
      },
      {
        "form": "T2204",
        "line": "2",
        "amount": "0.00",
        "working": "No self-employment or other eligible earnings."
      },
      {
        "form": "T2204",
        "line": "3",
        "amount": "10000.00",
        "working": "Rows 1 + 2 = 10000.00 + 0.00; maximum 65700.00."
      },
      {
        "form": "T2204",
        "line": "4",
        "amount": "165.00",
        "working": "Sum box 18: 165.00. No box 55."
      },
      {
        "form": "T2204",
        "line": "5",
        "amount": "0.00",
        "working": "No Schedule 13 premiums payable."
      },
      {
        "form": "T2204",
        "line": "6",
        "amount": "165.00",
        "working": "Rows 4 + 5 = 165.00 + 0.00."
      },
      {
        "form": "T2204",
        "line": "7",
        "amount": "8000.00",
        "working": "Row 3 - 2000.00, floor zero: max(0.00, 10000.00 - 2000.00)."
      },
      {
        "form": "T2204",
        "line": "8",
        "amount": "0.00",
        "working": "Rows 6 - 7, floor zero: max(0.00, 165.00 - 8000.00)."
      },
      {
        "form": "T2204",
        "line": "9",
        "amount": "165.00",
        "working": "Copy row 4."
      },
      {
        "form": "T2204",
        "line": "10",
        "amount": "164.00",
        "working": "Row 1 10000.00 x 1.64% (T2204 row 10), maximum 1077.48; round half up to cents. Skip Quebec-only row 11."
      },
      {
        "form": "T2204",
        "line": "12",
        "amount": "164.00",
        "working": "Resident outside Quebec: copy row 10."
      },
      {
        "form": "T2204",
        "line": "13",
        "amount": "1.00",
        "working": "Rows 9 - 12, floor zero: max(0.00, 165.00 - 164.00)."
      },
      {
        "form": "T2204",
        "line": "14",
        "amount": "1.00",
        "working": "Greater of row 8 (0.00) and row 13 (1.00)."
      },
      {
        "form": "T2204",
        "line": "15",
        "amount": "1.00",
        "working": "Lesser of row 9 (165.00) and row 14 (1.00). Not more than 1.00: do not enter on T1 45000."
      },
      {
        "form": "T2204",
        "line": "16",
        "amount": "164.00",
        "working": "Least of rows 7 (8000.00), 9 (165.00), 12 (164.00); enter on T1 31200 and SK428 58300."
      },
      {
        "form": "T1",
        "line": "10100",
        "amount": "10000.00",
        "working": "Sum T4 box 14: 10000.00."
      },
      {
        "form": "T1",
        "line": "21",
        "amount": "10000.00",
        "working": "Rows 1-20: employment income 10000.00; no other income."
      },
      {
        "form": "T1",
        "line": "28",
        "amount": "10000.00",
        "working": "Row 21 10000.00 + row 27 0.00 (no self-employment)."
      },
      {
        "form": "T1",
        "line": "15000",
        "amount": "10000.00",
        "working": "Row 28 10000.00 + row 32 0.00 (no benefits in rows 29-31)."
      },
      {
        "form": "T1",
        "line": "34",
        "amount": "10000.00",
        "working": "Copy 15000 (row 33)."
      },
      {
        "form": "T1",
        "line": "22215",
        "amount": "65.00",
        "working": "Copy S8 Part 3b row 48."
      },
      {
        "form": "T1",
        "line": "23300",
        "amount": "65.00",
        "working": "Sum rows 35-52: Only enhanced CPP 65.00."
      },
      {
        "form": "T1",
        "line": "23400",
        "amount": "9935.00",
        "working": "Row 34 - row 53 = 10000.00 - 65.00; preserve negative amount."
      },
      {
        "form": "T1",
        "line": "23500",
        "amount": "0.00",
        "working": "No EI benefits, OAS or net federal supplements: printed instruction says enter zero."
      },
      {
        "form": "T1",
        "line": "23600",
        "amount": "9935.00",
        "working": "Rows 54 - 55, floor zero: max(0.00, 9935.00 - 0.00)."
      },
      {
        "form": "T1",
        "line": "57",
        "amount": "9935.00",
        "working": "Copy 23600 (row 56)."
      },
      {
        "form": "T1",
        "line": "25700",
        "amount": "0.00",
        "working": "No deductions in rows 58-67; sum is zero."
      },
      {
        "form": "T1",
        "line": "26000",
        "amount": "9935.00",
        "working": "Row 57 - row 68 = 9935.00 - 0.00; non-negative."
      },
      {
        "form": "T1",
        "line": "70",
        "amount": "9935.00",
        "working": "Copy 26000; select printed column containing this taxable income (upper boundary inclusive)."
      },
      {
        "form": "T1",
        "line": "71",
        "amount": "0.00",
        "working": "5000-R page 5 row 71: printed lower limit of selected column."
      },
      {
        "form": "T1",
        "line": "72",
        "amount": "9935.00",
        "working": "Rows 70 - 71 = 9935.00 - 0.00."
      },
      {
        "form": "T1",
        "line": "74",
        "amount": "1440.58",
        "working": "Row 72 9935.00 x 14.5% (5000-R page 5 row 73); round nearest cent, half up."
      },
      {
        "form": "T1",
        "line": "75",
        "amount": "0.00",
        "working": "5000-R page 5 row 75: printed constant for selected column; do not recompute from earlier brackets."
      },
      {
        "form": "T1",
        "line": "76",
        "amount": "1440.58",
        "working": "Rows 74 + 75 = 1440.58 + 0.00; carry to row 119."
      },
      {
        "form": "T1",
        "line": "30000",
        "amount": "16129.00",
        "working": "T1 page 5 row 77: net income at most 177882.00; use printed 16129.00."
      },
      {
        "form": "T1",
        "line": "84",
        "amount": "16129.00",
        "working": "Sum rows 77-83; only basic personal amount applies."
      },
      {
        "form": "T1",
        "line": "85",
        "amount": "16129.00",
        "working": "Copy row 84."
      },
      {
        "form": "T1",
        "line": "30800",
        "amount": "321.75",
        "working": "Copy S8 Part 3b row 36."
      },
      {
        "form": "T1",
        "line": "31200",
        "amount": "164.00",
        "working": "Copy T2204 row 16."
      },
      {
        "form": "T1",
        "line": "31260",
        "amount": "1471.00",
        "working": "Lesser of printed 1471.00 and rows 1 + 2 (10000.00 + 0.00)."
      },
      {
        "form": "T1",
        "line": "96",
        "amount": "1956.75",
        "working": "Sum rows 86-95: 321.75 + 164.00 + 1471.00; remaining items do not apply."
      },
      {
        "form": "T1",
        "line": "98",
        "amount": "18085.75",
        "working": "Rows 85 + 96 + 97 = 16129.00 + 1956.75 + 0.00."
      },
      {
        "form": "T1",
        "line": "101",
        "amount": "18085.75",
        "working": "Rows 98-100; no disability amounts, so copy row 98."
      },
      {
        "form": "T1",
        "line": "106",
        "amount": "18085.75",
        "working": "Rows 101-105; no interest or tuition credits or transfers, so copy row 101."
      },
      {
        "form": "T1",
        "line": "33500",
        "amount": "18085.75",
        "working": "Row 106 18085.75 + row 112 0.00; no medical expense claim."
      },
      {
        "form": "T1",
        "line": "33800",
        "amount": "2622.43",
        "working": "Row 113 18085.75 x 14.5% (5000-R page 6 row 114); nearest cent, half up."
      },
      {
        "form": "5000-D1",
        "line": "1",
        "amount": "2622.43",
        "working": "Copy T1 33800.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "2",
        "amount": "0.00",
        "working": "No donations; Schedule 9 row 22 is zero.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "3",
        "amount": "2622.43",
        "working": "Rows 1 + 2 = 2622.43 + 0.00.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "4",
        "amount": "8319.38",
        "working": "Printed threshold.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "5",
        "amount": "0.00",
        "working": "Rows 3 - 4, floor zero: max(0.00, 2622.43 - 8319.38).",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "5000-D1",
        "line": "7",
        "amount": "0.00",
        "working": "Row 5 0.00 x 3.45% (5000-D1 page 7 line 34990 row 6); enter on T1 34990.",
        "part": "Line 34990 worksheet"
      },
      {
        "form": "T1",
        "line": "34990",
        "amount": "0.00",
        "working": "Copy 5000-D1 line 34990 worksheet row 7."
      },
      {
        "form": "T1",
        "line": "35000",
        "amount": "2622.43",
        "working": "Rows 115-117 = 2622.43 + 0.00 donations + 0.00 top-up."
      },
      {
        "form": "T1",
        "line": "119",
        "amount": "1440.58",
        "working": "Copy row 76."
      },
      {
        "form": "T1",
        "line": "40400",
        "amount": "1440.58",
        "working": "Rows 119 + 120 = 1440.58 + 0.00 (no split income)."
      },
      {
        "form": "T1",
        "line": "122",
        "amount": "2622.43",
        "working": "Copy 35000."
      },
      {
        "form": "T1",
        "line": "125",
        "amount": "2622.43",
        "working": "Rows 122-124 = 2622.43 + 0.00 + 0.00."
      },
      {
        "form": "T1",
        "line": "42900",
        "amount": "0.00",
        "working": "Rows 121 - 125, floor zero: max(0.00, 1440.58 - 2622.43)."
      },
      {
        "form": "T1",
        "line": "128",
        "amount": "0.00",
        "working": "Rows 126 + 127: carry 0.00; other operand zero (not applicable); no negative result."
      },
      {
        "form": "T1",
        "line": "130",
        "amount": "0.00",
        "working": "Rows 128 - 129: carry 0.00; other operand zero (not applicable); no negative result."
      },
      {
        "form": "T1",
        "line": "132",
        "amount": "0.00",
        "working": "Rows 130 + 131: carry 0.00; other operand zero (not applicable); no negative result."
      },
      {
        "form": "T1",
        "line": "40600",
        "amount": "0.00",
        "working": "Rows 132 - 133: carry 0.00; other operand zero (not applicable); no negative result."
      },
      {
        "form": "T1",
        "line": "41600",
        "amount": "0.00",
        "working": "No political, investment or labour-sponsored fund credits: rows 135-137 sum to zero."
      },
      {
        "form": "T1",
        "line": "41700",
        "amount": "0.00",
        "working": "Rows 134 - 138 = 0.00 - 0.00; non-negative."
      },
      {
        "form": "T1",
        "line": "42000",
        "amount": "0.00",
        "working": "Rows 139-141: 0.00 + 0.00 + 0.00. ACWB and special taxes are outside these invented facts."
      },
      {
        "form": "SK428",
        "line": "1",
        "amount": "9935.00",
        "working": "Copy T1 26000."
      },
      {
        "form": "SK428",
        "line": "2",
        "amount": "9935.00",
        "working": "Copy row 1; select column with inclusive upper boundary."
      },
      {
        "form": "SK428",
        "line": "3",
        "amount": "0.00",
        "working": "SK428 page 1 row 3: printed lower limit of selected column."
      },
      {
        "form": "SK428",
        "line": "4",
        "amount": "9935.00",
        "working": "Rows 2 - 3 = 9935.00 - 0.00."
      },
      {
        "form": "SK428",
        "line": "6",
        "amount": "1043.18",
        "working": "Row 4 9935.00 x 10.5% (SK428 page 1 row 5); nearest cent, half up."
      },
      {
        "form": "SK428",
        "line": "7",
        "amount": "0.00",
        "working": "SK428 page 1 row 7: printed constant; do not reconstruct from earlier brackets."
      },
      {
        "form": "SK428",
        "line": "8",
        "amount": "1043.18",
        "working": "Rows 6 + 7 = 1043.18 + 0.00; carry to row 58."
      },
      {
        "form": "SK428",
        "line": "58040",
        "amount": "19491.00",
        "working": "SK428 page 1 row 9: printed basic personal amount."
      },
      {
        "form": "SK428",
        "line": "20",
        "amount": "19491.00",
        "working": "Sum applicable rows 9, 10, 13, 16-19; only row 9 applies."
      },
      {
        "form": "SK428",
        "line": "21",
        "amount": "19491.00",
        "working": "Copy row 20."
      },
      {
        "form": "SK428",
        "line": "58240",
        "amount": "321.75",
        "working": "Copy T1 30800."
      },
      {
        "form": "SK428",
        "line": "58300",
        "amount": "164.00",
        "working": "Copy T1 31200."
      },
      {
        "form": "SK428",
        "line": "31",
        "amount": "485.75",
        "working": "Rows 22-30: 321.75 + 164.00; other claims absent."
      },
      {
        "form": "SK428",
        "line": "32",
        "amount": "19976.75",
        "working": "Rows 21 + 31 = 19491.00 + 485.75."
      },
      {
        "form": "SK428",
        "line": "35",
        "amount": "19976.75",
        "working": "Sum rows 32-34; no pension or caregiver amounts."
      },
      {
        "form": "SK428",
        "line": "38",
        "amount": "19976.75",
        "working": "Sum rows 35-37; no disability amounts."
      },
      {
        "form": "SK428",
        "line": "42",
        "amount": "19976.75",
        "working": "Sum rows 38-41; no interest, tuition or transfers."
      },
      {
        "form": "SK428",
        "line": "58800",
        "amount": "19976.75",
        "working": "Rows 42 + 50 = 19976.75 + 0.00; no medical expense claim."
      },
      {
        "form": "SK428",
        "line": "58840",
        "amount": "2097.56",
        "working": "Row 51 19976.75 x 10.5% (SK428 page 2 row 52); nearest cent, half up."
      },
      {
        "form": "SK428",
        "line": "61500",
        "amount": "2097.56",
        "working": "Rows 53 + 56 = 2097.56 + 0.00; no donations; carry to row 63."
      },
      {
        "form": "SK428",
        "line": "58",
        "amount": "1043.18",
        "working": "Copy row 8."
      },
      {
        "form": "SK428",
        "line": "60",
        "amount": "1043.18",
        "working": "Rows 58 - 59 = 1043.18 - 0.00 (no capital gains credit)."
      },
      {
        "form": "SK428",
        "line": "62",
        "amount": "1043.18",
        "working": "Rows 60 + 61 = 1043.18 + 0.00 (no split income)."
      },
      {
        "form": "SK428",
        "line": "63",
        "amount": "2097.56",
        "working": "Copy row 57."
      },
      {
        "form": "SK428",
        "line": "66",
        "amount": "2097.56",
        "working": "Rows 63-65 = 2097.56 + 0.00 + 0.00; no dividend or minimum tax credits."
      },
      {
        "form": "SK428",
        "line": "67",
        "amount": "0.00",
        "working": "Rows 62 - 66, floor zero: max(0.00, 1043.18 - 2097.56)."
      },
      {
        "form": "SK428",
        "line": "69",
        "amount": "0.00",
        "working": "Rows 67 + 68: carry 0.00; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "71",
        "amount": "0.00",
        "working": "Rows 69 - 70: carry 0.00; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "74",
        "amount": "0.00",
        "working": "Rows 71 - 73: carry 0.00; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "78",
        "amount": "0.00",
        "working": "Rows 74 - 77: carry 0.00; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "80",
        "amount": "0.00",
        "working": "Rows 78 - 79: carry 0.00; other operand zero (not applicable), no negative result."
      },
      {
        "form": "SK428",
        "line": "82",
        "amount": "0.00",
        "working": "Rows 80 - 81: carry 0.00; other operand zero (not applicable), no negative result. Enter on T1 42800."
      },
      {
        "form": "T1",
        "line": "143",
        "amount": "0.00",
        "working": "Copy T1 42000."
      },
      {
        "form": "T1",
        "line": "42800",
        "amount": "0.00",
        "working": "Copy SK428 row 82, including when zero."
      },
      {
        "form": "T1",
        "line": "43500",
        "amount": "0.00",
        "working": "Rows 143-147 = 0.00 + 0.00 + 0.00 + 0.00 + 0.00."
      },
      {
        "form": "T1",
        "line": "149",
        "amount": "0.00",
        "working": "Copy row 148 (43500)."
      },
      {
        "form": "T1",
        "line": "43700",
        "amount": "0.00",
        "working": "Sum T4 box 22: 0.00."
      },
      {
        "form": "T1",
        "line": "48200",
        "amount": "0.00",
        "working": "Rows 150-165: withholding 0.00 + CPP overpayment 0.00 + EI overpayment 0.00; no other credits in this scoped fixture."
      },
      {
        "form": "T1",
        "line": "167",
        "amount": "0.00",
        "working": "Row 149 - row 166 = 0.00 - 0.00; retain sign."
      }
    ]
  }
];
