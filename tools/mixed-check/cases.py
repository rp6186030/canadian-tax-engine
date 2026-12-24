"""Invented 2025 returns. The oracle chooses boundary inputs before the engine runs."""

from copy import deepcopy
from random import Random

from oracle import LIMITS, boxes, calculate, cents, money, times

PARTS = ("moving", "EI", "T5007", "tips", "gains", "T4A", "employment")
SLIP_KEYS = ("t4Slips", "t5Slips", "t4eSlips", "t5007Slips", "t4aSlips")
MOVE_COSTS = ("transportationAndStorage", "travel", "travelAccommodation", "travelMeals", "temporaryAccommodation",
              "temporaryMeals", "leaseCancellation", "incidentalCosts", "vacantHomeCosts", "realEstateCommission",
              "sellingLegalFees", "advertising", "otherSellingCosts", "buyingLegalFees", "transferTaxes",
              "reimbursementNotInIncome", "newWorkIncome", "newWorkDeductions")
EMPLOYMENT_COSTS = ("legalFees", "lodging", "parking", "officeSupplies", "otherExpenses")


def dollars(amount):
    return f"{'-' if amount < 0 else ''}{abs(amount) // 100}.{abs(amount) % 100:02d}"


def amounts(**values):
    return {key: dollars(value) for key, value in values.items()}


def t4(pay, taxable_cpp=True, premiums=True, withholding=0, rpp=0, dues=0, gifts=0):
    pensionable = pay if taxable_cpp else 0
    insured = pay if premiums else 0
    contribution = times(max(0, min(7130000, pensionable) - 350000), 595, 10000)
    second = times(max(0, min(8120000, pensionable) - 7130000), 4)
    premium = times(min(6570000, insured), 164, 10000)
    return {"box10": "SK", **amounts(box14=pay, box16=contribution, box16A=second, box18=premium,
                                     box20=rpp, box22=withholding, box24=insured, box26=pensionable,
                                     box44=dues, box46=gifts)}


def moving(pay=0, costs=0, rpp_dues=0, **changes):
    return {**dict.fromkeys(MOVE_COSTS, "0.00"),
            **amounts(transportationAndStorage=costs, newWorkIncome=pay, newWorkDeductions=rpp_dues),
            "oldHomeToNewWorkKm": "52.7", "newHomeToNewWorkKm": "12.7",
            "soldOldHomeBecauseOfMove": False, "meetsConditions": True, **changes}


def employment(**changes):
    return {**dict.fromkeys(EMPLOYMENT_COSTS, "0.00"),
            "vehicle": None, "homeOffice": None, "meetsConditions": True, **changes}


def ei(benefits=0, regular=0, withholding=0, rate="0%", maternity=0, **changes):
    return {"box7": rate, "hasStoppingBoxes": False,
            **amounts(box14=benefits, box15=regular, box22=withholding, box37=maternity), **changes}


def t5007(compensation=0, assistance=0):
    return {**amounts(box10=compensation, box11=assistance), "box11NeedsReview": False}


def t4a(award=0, resp=0, grant=0, withholding=0):
    return {**amounts(box105=award, box042=resp, box130=grant, box022=withholding), "hasOtherBoxes": False}


def dividends(eligible, other, interest=0, gain=0):
    eligible_taxable, other_taxable = times(eligible, 138), times(other, 115)
    return {**amounts(box13=interest, box18=gain, box24=eligible, box25=eligible_taxable,
                      box26=times(eligible_taxable, 150198, 1000000), box10=other,
                      box11=other_taxable, box12=times(other_taxable, 90301, 1000000)),
            "hasOtherBoxesOrCodes": False}


def confirmation(**fields):
    return {**amounts(**fields), "meetsConditions": True}


def worker(advanced=0, disability_advance=0, disability=False, basic=True):
    return {**confirmation(advancedBasic=advanced, advancedDisability=disability_advance),
            "claimBasic": basic, "claimDisabilitySupplement": disability}


def tuition(fees, old_fed, old_sk, training, part=0, full=0, disability=False):
    return {**amounts(canadianFees=fees, foreignFees=0, unusedFederal=old_fed, unusedSaskatchewan=old_sk,
                      trainingCreditLimit=training, trainingCreditClaimed=training, transferredOut=0),
            "monthsPartTime": part, "monthsFullTime": full, "disabilityOrImpairment": disability,
            "livedInSaskatchewanAtEndOf2024": True}


def sampled_return(random, index):
    parts = set(random.sample(PARTS, random.randrange(3, 8)))
    income_target = random.choice((115000, 199999, 200000, 300000, 439000, 800000, 1200000, 2685500,
        3329400, 3774200, 4336000, 5346300, 5737500, 6337400, 6570000, 7130000, 8120000, 8212500,
        11475000, 15275000, 17788200, 25341400, 60000000, 100000000))
    pay = max(1, income_target + random.choice((-1, 0, 1, random.randrange(-50000, 50001))))
    if index % 11 == 0 and "employment" not in parts and "moving" not in parts:
        pay = 0
    first_pay = pay if index % 3 == 0 else pay * random.randint(30, 70) // 100
    if pay >= 7130000 and index % 4 == 0:
        first_pay = max(7130000, first_pay)
    first_pay = min(pay, first_pay)
    t4s = []
    for employment_income in (first_pay, pay - first_pay):
        if employment_income:
            t4s.append(t4(employment_income, taxable_cpp=index % 17 != 0,
                          premiums=index % 23 != 0, withholding=times(employment_income, random.randrange(35)),
                          rpp=random.randrange(employment_income // 33 + 1),
                          dues=random.randrange(employment_income // 67 + 1),
                          gifts=random.randrange(employment_income // 133 + 1)))
    rpp_dues = boxes(t4s, "box20", "box44")
    inputs = {"birthYear": 1990, "birthMonth": 6, "t4Slips": t4s}
    disability = index % 7 == 0
    inputs["canadaWorkersBenefit"] = worker(random.randrange(120001), random.randrange(44001), disability,
                                            basic=index % 13 != 0)
    if disability:
        inputs["disabilityAmount"] = {"meetsConditions": True}
    tips = occasional = 0
    if "tips" in parts:
        tips, occasional = random.randint(1, max(50, pay // 20)), random.randrange(39001)
        inputs["otherEmploymentIncome"] = confirmation(tips=tips, occasionalEarnings=occasional)
    if "EI" in parts:
        benefit = random.randint(1, min(1100000, max(pay // 9, 39000)))
        maternity = benefit // 5 if index % 3 == 0 else 0
        inputs["t4eSlips"] = [ei(benefit, benefit - maternity, benefit // 10,
                                 random.choice(("30%", "30%", "0%", None)), maternity)]
        if index % 3 == 0:
            inputs["t4eSlips"].append(ei(120035, 0, 8321, "0%", 120035))
    if "T5007" in parts:
        inputs["t5007Slips"] = [t5007(random.randrange(30001), random.randint(1, 190001)),
                               t5007(random.randrange(37101), 0)]
    if "T4A" in parts:
        total_award = random.randint(1, 1100010)
        full = total_award // 3 if index % 3 else 0
        part = total_award // 5 if index % 4 == 0 and not disability else 0
        grant = 100000 if index % 3 == 0 else 0
        resp = random.randrange(400001)
        inputs["t4aSlips"] = [t4a(award=total_award - total_award // 7, resp=resp, withholding=resp // 9),
                             t4a(award=total_award // 7, grant=grant)]
        if full or part:
            inputs["scholarships"] = confirmation(fullTimeExempt=full, partTimeAwards=part,
                                                   partTimeCosts=random.randrange(2 * part + 1))
    if "gains" in parts:
        gain_size = pay // 2 + 200001 if index % 5 == 0 else 90001
        inputs["capitalGains"] = {"meetsConditions": True, "dispositions": [
            {"type": kind, **amounts(proceeds=random.randint(1, gain_size),
             adjustedCostBase=random.randrange(gain_size), outlaysAndExpenses=random.randrange(101))}
            for kind in random.sample(("shares", "bonds", "crypto"), random.randrange(1, 4))]}
    issued_gain = random.randrange(100001) if "gains" in parts else 0
    inputs["t5Slips"] = [dividends(random.randrange(250001), random.randrange(130001),
                                    interest=random.randrange(40001), gain=issued_gain),
                         dividends(random.randrange(40001), random.randrange(13001))]
    inputs["dividendsWithoutSlip"] = amounts(eligible=random.randrange(14901), other=random.randrange(16401))
    inputs["otherInterest"] = amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=random.randrange(38001))

    pay_with_tips = pay + tips + occasional
    if "employment" in parts:
        cost_budget = min(max(1, pay // 8), 1100000)
        home_income = random.choice((pay_with_tips, max(0, pay_with_tips - first_pay),
                                     random.randrange(max(1, pay_with_tips))))
        vehicle = None
        if index % 3 == 1:
            vehicle = {**amounts(fuel=random.randint(1, cost_budget), maintenance=11023, insurance=30030,
                                 licence=3206, other=208, reimbursements=0),
                       "workKm": str(random.randrange(1, 9999)), "totalKm": "16000"}
        costs = min(3000000, random.randint(1, max(1, pay)))
        home = {**amounts(utilities=20230, maintenance=20120, other=costs, relatedIncome=home_income,
                          relatedDeductions=min(rpp_dues, home_income // 7)), "employmentUsePercent": "16.51"}
        inputs["employmentExpenses"] = employment(
            **amounts(officeSupplies=random.randint(1, cost_budget), legalFees=random.randrange(cost_budget)),
            vehicle=vehicle, homeOffice=home)
    if "moving" in parts:
        new_pay = random.choice((pay, pay, first_pay, first_pay, 0))
        cost = random.randint(1, min(max(pay * 2, 500001), 3500000))
        inputs["movingExpenses"] = moving(new_pay, cost, min(new_pay // 20, rpp_dues),
            **amounts(vacantHomeCosts=random.choice((0, 499999, 500000, 500001, 837001)),
                      reimbursementNotInIncome=random.randrange(cost // 3 + 1)))
    if index % 3 != 0:
        unused, contributions, next_year = (random.randrange(min(310001, pay // 16) + 1) for _ in range(3))
        inputs["rrsp"] = {**amounts(unusedContributions=unused, contributionsMar4ToDec31of2025=contributions,
                                     contributionsJan1ToMar2of2026=next_year, deductionLimit=300000),
                           "amountToDeduct": None}
        hbp = random.randrange(contributions + 1)
        llp = random.randrange(next_year + 1)
        inputs["rrspRepayments"] = amounts(hbpRequired=hbp + random.randrange(85001), hbpDesignated=hbp,
                                           llpRequired=llp + random.randrange(15001), llpDesignated=llp)
    if index % 5 < 2:
        inputs["fhsa"] = {"openedFirstIn2025": True, "statement": None, "amountToDeduct": None,
                          **amounts(contributions2025=min(800000, random.randrange(pay // 9 + 1)))}
    inputs["otherDues"] = confirmation(amount=random.randrange(33001))
    if index % 7 == 1:
        inputs["investmentExpenses"] = confirmation(carryingCharges=random.randrange(40001),
                                                     interestExpenses=random.randrange(90001), otherExpenses=0)
    if index % 4 != 0:
        inputs["tuition"] = tuition(50001 + random.randrange(900000), random.randrange(300001),
                                    random.randrange(200001), random.choice((0, 25000)), part=index % 4,
                                    disability=disability)
    inputs["studentLoanInterest"] = dollars(random.randrange(90001))
    if index % 3 != 1:
        gifts = random.randrange(500001) if index % 3 == 0 else random.randrange(max(pay, 500001))
        inputs["donations"] = amounts(charities=gifts, governments=12101, foreignUniversities=0,
                                      unitedNationsAndForeignCharities=0, ecologicalAndCultural=0,
                                      ecologicalFeb2014To2015=0)
    inputs["medicalExpenses"] = {**confirmation(expenses=random.randint(1, 1450000)),
                                  "wageLossPlanIncome": False, "attendantOrFacilityCare": False}
    if index % 5 == 0:
        inputs.update(homeBuyers={**amounts(federal=1000000, saskatchewan=1500000),
                                   "meetsFederalConditions": True, "meetsSaskatchewanConditions": True},
                      homeAccessibility=confirmation(expenses=random.randrange(2800001), claimedByOthers=0),
                      skHomeRenovation={**confirmation(expenses=random.randrange(670001), claimedByOthers=0),
                                        "allFamilyMembers65OrOlder": False})
    if index % 9 == 0:
        inputs["multigenerationalRenovations"] = [
            confirmation(expenses=random.randrange(5300001), reimbursed=0, claimedByOthers=0)]
    if index % 16 == 0:
        inputs["adoptions"] = [{**amounts(expenses=463233, reimbursed=67341, claimedByOtherParent=0),
                                "finalizedIn2025": True}]
    if index % 4 == 0:
        inputs["volunteer"] = {"claim": random.choice(("firefighter", "searchAndRescue", "medicalFirstResponder")),
                               "had200EligibleHours": True, "receivedExemptPay": False}
        inputs["educatorSupplies"] = confirmation(expenses=random.randrange(160001))
    if index % 13 == 0:
        inputs["skFertility"] = confirmation(expenses=random.randrange(2500001))
    inputs["politicalContributions"] = amounts(federal=random.randrange(130001), saskatchewan=random.randrange(130001))
    inputs["taxInstalments"] = dollars(random.randrange(190001))
    return inputs, sorted(parts, key=PARTS.index)


def edge_seed(pay=1000000):
    return {"birthYear": 1990, "birthMonth": 6, "t4Slips": [t4(pay, taxable_cpp=False, premiums=False)],
            "otherEmploymentIncome": confirmation(tips=3, occasionalEarnings=0),
            "t4eSlips": [ei(200, 200, 0, "30%")], "t5007Slips": [t5007(73, 27)],
            "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=0),
            "medicalExpenses": {**confirmation(expenses=840010), "wageLossPlanIncome": False,
                                "attendantOrFacilityCare": False},
            "canadaWorkersBenefit": worker(14013),
            "donations": amounts(charities=20000, governments=0, foreignUniversities=0,
                                 unitedNationsAndForeignCharities=0, ecologicalAndCultural=0,
                                 ecologicalFeb2014To2015=0)}


def targeted():
    basic_parts = ["EI", "T5007", "tips"]
    for label, target, row in (
        ("CWB phase-out", 2685500, "23600"), ("CWB cut-off", 3774200, "23600"),
        ("medical income threshold", 3329400, "23600"), ("medical income cut-off", 6337400, "23600"),
        ("EI repayment threshold", 8212500, "23400"), ("EI repayment limited by box 15", 8212700, "23400"),
        ("basic personal reduction starts", 17788200, "23600"), ("basic personal minimum", 25341400, "23600"),
        *((f"{form} tax bracket", threshold, "26000") for form, brackets in (
            ("federal", LIMITS["federal_brackets"]), ("SK", LIMITS["sk_brackets"]))
          for threshold, _, _ in brackets[1:]),
    ):
        for delta in (-2, -1, 0, 1, 2):
            # Vary interest after selecting the target. All listed taxable-income
            # bracket targets lie on a range where a whole cent is attainable.
            inputs = edge_seed(min(target // 2, 4000000))
            for _ in range(10):
                ledger, _ = calculate(inputs)
                difference = target + delta - ledger["T1", "", row]
                if not difference:
                    break
                interest = money(inputs["otherInterest"], "noSlip") + difference
                inputs["otherInterest"]["noSlip"] = dollars(interest)
            else:
                raise RuntimeError(f"Unreachable {label} at {target + delta}")
            yield f"{label} {target + delta}", inputs, basic_parts

    for threshold in (115000, 200000, 300000, 439000, 6570000, 7130000, 8120000):
        for delta in (-1, 0, 1):
            inputs = edge_seed(threshold + delta - 3)
            inputs["t4Slips"] = [t4(threshold + delta - 3, withholding=100000)]
            if threshold == 439000:
                inputs["employmentExpenses"] = employment(officeSupplies="1.00")
                inputs["t4Slips"] = [t4(threshold + delta + 97)]
            yield f"earnings/payroll cap {threshold + delta}", inputs, basic_parts + (
                ["employment"] if threshold == 439000 else [])

    for delta in (-1, 0, 1):
        inputs = edge_seed()
        ledger, _ = calculate(inputs)
        limit = times(ledger["T1", "", "23600"], 75)
        inputs["donations"]["charities"] = dollars(limit + delta)
        yield f"donation limit {delta:+d} cent", inputs, basic_parts

        inputs = edge_seed()
        inputs["movingExpenses"] = moving(1000000, 1000000 + delta, 0)
        yield f"moving limit {delta:+d} cent", inputs, ["moving", *basic_parts]

        inputs = edge_seed()
        inputs["employmentExpenses"] = employment(homeOffice={
            **amounts(utilities=0, maintenance=0, other=100001 + delta, relatedIncome=100001, relatedDeductions=0),
            "employmentUsePercent": "100.00",
        })
        yield f"home office limit {delta:+d} cent", inputs, [*basic_parts, "employment"]

    for profile in range(12):
        inputs = edge_seed(60000000 + 1000000 * profile)
        inputs["t4Slips"] = [t4(60000000 + 1000000 * profile)]
        inputs["t4aSlips"] = [t4a(120000 + profile, grant=100000)]
        inputs["movingExpenses"] = moving(60000000 + 1000000 * profile, 500000 + 30001 * profile)
        inputs["capitalGains"] = {"meetsConditions": True, "dispositions": [
            {"type": "shares", **amounts(proceeds=5413211 + profile, adjustedCostBase=120001, outlaysAndExpenses=321)}]}
        inputs["employmentExpenses"] = employment(legalFees=dollars(profile * 100003))
        low, high = 0, 55000000 + 1000000 * profile
        while high - low > 1:
            middle = (low + high) // 2
            inputs["employmentExpenses"]["otherExpenses"] = dollars(middle)
            rows, _ = calculate(inputs)
            # Signed difference before the last floor. This search only picks a
            # neighbourhood, since rounding can move a later cent back to zero.
            if rows["T691", "Part 5", "1"] > rows["T691", "Part 5", "4"]:
                high = middle
            else:
                low = middle
        for amount in range(high - 12, high + 8):
            inputs["employmentExpenses"]["otherExpenses"] = dollars(amount)
            yield f"minimum tax profile {profile}, expense {dollars(amount)}", deepcopy(inputs), list(PARTS)


def refusal_probes():
    base = edge_seed()
    base["movingExpenses"] = moving(1000000, 990000)
    base["employmentExpenses"] = employment(officeSupplies="100.00")
    base["t4aSlips"] = [t4a(100000)]
    base["capitalGains"] = {"dispositions": [
        {"type": "shares", **amounts(proceeds=2000, adjustedCostBase=1000, outlaysAndExpenses=0)}],
        "meetsConditions": True}
    changes = [
        ("T4E stopping boxes", "t4eSlips", [ei(200, 200, 0, "30%", hasStoppingBoxes=True)]),
        ("multiple T4Es at 30%", "t4eSlips", [ei(200, 200, 0, "30%"), ei(500, 500, 0, "30%")]),
        ("T5007 reporting", "t5007Slips", [{**t5007(73, 27), "box11NeedsReview": True}]),
        ("T4A stopping boxes", "t4aSlips", [{**t4a(100000), "hasOtherBoxes": True}]),
        ("moving conditions", "movingExpenses", moving(1000000, 100, meetsConditions=False)),
        ("moving distance", "movingExpenses", moving(1000000, 100, oldHomeToNewWorkKm="52.6")),
        ("moving purchase costs", "movingExpenses", moving(1000000, 100, buyingLegalFees="100.00")),
        ("moving income or deductions", "movingExpenses", moving(1000001, 100)),

        ("tips conditions", "otherEmploymentIncome", {**base["otherEmploymentIncome"], "meetsConditions": False}),
        ("employment expenses conditions", "employmentExpenses", employment(officeSupplies="100.00", meetsConditions=False)),
        ("capital gains conditions", "capitalGains", {**base["capitalGains"], "meetsConditions": False}),
        ("scholarship allocation", "scholarships", confirmation(fullTimeExempt=100001, partTimeAwards=0, partTimeCosts=0)),
    ]
    for label, field, value in changes:
        yield label, {**deepcopy(base), field: value}, list(PARTS)

    negative = {**deepcopy(base), "employmentExpenses": employment(legalFees="10000.01")}
    yield "moving deduction allocation", negative, list(PARTS)
    vehicle = {**amounts(fuel=5000, maintenance=0, insurance=0, licence=0, other=0,
                         reimbursements=2501), "workKm": "500", "totalKm": "1000"}
    yield "vehicle reimbursements", {**deepcopy(base), "employmentExpenses": employment(vehicle=vehicle)}, list(PARTS)
    yield "workers benefit full-time student", {
        **deepcopy(base), "tuition": tuition(200001, 0, 0, 0, full=8)}, list(PARTS)
    yield "part-time disability exception", {
        **deepcopy(base), "tuition": tuition(200001, 0, 0, 0, part=2, disability=True),
        "scholarships": confirmation(fullTimeExempt=0, partTimeAwards=100000, partTimeCosts=200001),
    }, list(PARTS)


def variants(inputs):
    reordered = deepcopy(inputs)
    for key in SLIP_KEYS:
        if key in reordered:
            reordered[key].reverse()
    result = {"slip order": reordered} if any(len(inputs.get(key, [])) > 1 for key in SLIP_KEYS) else {}
    empty = deepcopy(inputs)
    zero = deepcopy(inputs)
    for key, blank in (("t4eSlips", ei(rate=None)), ("t5007Slips", t5007()), ("t4aSlips", t4a())):
        if not empty.get(key):
            empty[key] = []
        zero.setdefault(key, []).append(blank)
    for key, blank in (
        ("movingExpenses", moving(oldHomeToNewWorkKm="0", newHomeToNewWorkKm="0", meetsConditions=False)),
        ("otherEmploymentIncome", {"tips": "0.00", "occasionalEarnings": "0.00", "meetsConditions": False}),
        ("capitalGains", {"dispositions": [], "meetsConditions": False}),
        ("employmentExpenses", employment(meetsConditions=False)),
    ):
        if not inputs.get(key):
            empty[key] = None
            zero[key] = blank
    result.update({"empty parts": empty, "all-zero parts": zero})
    split = deepcopy(inputs)
    changed = False
    for key in SLIP_KEYS:
        for index, slip in enumerate(split.get(key, [])):
            if key == "t4Slips" and (money(slip, "box14") > 8120000 or
                                     slip.get("box24") is None or slip.get("box26") is None):
                continue
            if key == "t4eSlips" and slip["box7"] == "30%":
                continue
            if not any(value and isinstance(value, str) and value[0].isdigit() for value in slip.values()):
                continue
            left, right = slip.copy(), slip.copy()
            for box, value in slip.items():
                if value is not None and box.startswith("box") and box != "box7" and isinstance(value, str) and value[0].isdigit():
                    amount = cents(value)
                    left[box] = dollars(amount // 2)
                    right[box] = dollars(amount - amount // 2)
            split[key][index:index + 1] = [left, right]
            changed = True
            break
    if changed:
        result["split slips"] = split
    return result



def allocation_cases():
    """Facts about where a cost arose are unavailable in the public input."""
    # S8 enhanced CPP is $65. T1-M row 29 is $9,935 for either old-job
    # fee and $9,835 for the new-job fee. T4E row 4 rounds 30% of one
    # cent to zero in the first case. T1 42000 + SK428 tax respectively:
    # $10,770.70 + $7,098.81, $1,756.57 + $1,073.44, $1,771.07 + $1,083.94.
    for label, fee, move_cost, interest, same_workplace, balance in (
        ("old workplace legal fee, minimum difference", 1, 993500, 8182502, False, 1786951),
        ("old workplace legal fee", 10000, 1000000, 3000000, False, 283001),
        ("new workplace legal fee, control", 10000, 1000000, 3000000, True, 285501),
    ):
        inputs = {"birthYear": 1990, "birthMonth": 6, "t4Slips": [t4(1000000)],
                  "t4eSlips": [ei(30000, 30000, 0, "30%")],
                  "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=interest),
                  "movingExpenses": moving(1000000, move_cost),
                  "employmentExpenses": employment(legalFees=dollars(fee))}
        yield label, inputs, ["moving", "EI", "employment"], fee if same_workplace else 0, balance

    inputs = {"birthYear": 1990, "birthMonth": 6,
              "t4Slips": [t4(100000, taxable_cpp=False, premiums=False),
                          t4(100000, taxable_cpp=False, premiums=False)],
              "otherEmploymentIncome": confirmation(tips=10000, occasionalEarnings=0),
              "movingExpenses": moving(100000, 10000),
              "employmentExpenses": employment(officeSupplies="100.00")}
    # T1 23400 = $2,100 - $100 move - $100 supplies, below both personal amounts.
    yield "split T4 pay, costs belong to the old workplace", inputs, ["moving", "tips", "employment"], 0, 0


def targeted_variants():
    base = edge_seed()
    yield "zero T4E with a repayment code", base, {
        "zero 30% T4E": {**deepcopy(base), "t4eSlips": [*base["t4eSlips"], ei(rate="30%")]},
    }
    yield "zero disposition", base, {"zero disposition": {
        **deepcopy(base), "capitalGains": {"meetsConditions": True, "dispositions": [
            {"type": "shares", **amounts(proceeds=0, adjustedCostBase=0, outlaysAndExpenses=0)},
        ]},
    }}
