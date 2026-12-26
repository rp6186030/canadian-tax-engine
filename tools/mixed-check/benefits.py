"""July 2026 to June 2027 estimates on the 2025 return's net income."""

import json
from pathlib import Path

from oracle import boxes, money, partner_rdsp

BENEFIT_RATES = json.loads(Path(__file__).with_name("2026-27-benefits.json").read_text())
CCB, CGEB = (BENEFIT_RATES[benefit] for benefit in ("ccb", "cgeb"))
CCB_DATES, CGEB_DATES = CCB["dates"], CGEB["dates"]
CCB_LOWER, CCB_UPPER = CCB["thresholds"]
CGEB_PHASE_IN, CGEB_PHASE_OUT = CGEB["phaseIn"], CGEB["phaseOut"]


def month_number(year, month):
    return 12 * year + month


def birth_month(person):
    return month_number(person["birthYear"], person["birthMonth"])


def period_number(date):
    return month_number(int(date[:4]), int(date[5:7]))


def nearest(amount, denominator):
    return (2 * amount + denominator) // (2 * denominator)


def ccb_period(children, afni, period):
    ages = [(period - birth_month(child), child) for child in children]
    younger = sum(age <= 6 * 12 for age, _ in ages) * CCB["maximumUnderSix"]
    older = sum(6 * 12 < age <= 18 * 12 for age, _ in ages) * CCB["maximumOlder"]
    eligible = [child for age, child in ages if age <= 18 * 12]
    lower_excess, upper_excess = max(0, afni - CCB_LOWER), max(0, afni - CCB_UPPER)
    lower = upper = 0
    if eligible:
        rate, fixed, upper_rate = CCB["reductions"][min(len(eligible), 4) - 1]
        lower = fixed if upper_excess else lower_excess * rate // 1000
        upper = upper_excess * upper_rate // 1000
    reduction = lower + upper
    standard = max(0, younger + older - reduction)
    approved = sum(child["disabilityTaxCredit"] == "all" for child in eligible)
    disability_reduction = upper_excess * CCB["disabilityRates"][approved > 1] // 1000 if approved else 0
    disability_maximum = approved * CCB["disabilityMaximum"]
    disability = max(0, disability_maximum - disability_reduction)
    full = standard + disability
    denominator = 24 if children and children[0]["sharedCustody"] else 12
    return (younger, older, younger + older, afni, CCB_LOWER, lower_excess, lower, afni,
            CCB_UPPER, upper_excess, upper, reduction, standard, disability_maximum, afni, CCB_UPPER,
            upper_excess, disability_reduction, disability, full, full // denominator)


def cgeb_period(number, partnered, afni, eligible):
    first_child = CGEB["firstChild"] if number and not partnered else 0
    other_children = (number - bool(first_child)) * CGEB["otherChild"]
    base = CGEB["base"]
    spouse = CGEB["partner"] if partnered else 0
    phase_in = max(0, afni - CGEB_PHASE_IN)
    additional = 0
    if eligible and not partnered:
        maximum = CGEB["singleMaximum"]
        additional = maximum if first_child else min(maximum, nearest(phase_in * CGEB["increasePercent"], 100))
    subtotal = base + spouse + first_child + other_children + additional
    excess = max(0, afni - CGEB_PHASE_OUT)
    reduction = nearest(excess * CGEB["decreasePercent"], 100)
    annual = max(0, subtotal - reduction)
    if not eligible:
        base = spouse = first_child = other_children = additional = subtotal = annual = 0
    return (base, spouse, first_child, other_children, afni, CGEB_PHASE_IN, phase_in,
            additional, subtotal, afni, CGEB_PHASE_OUT, excess, reduction, annual, nearest(annual, 4))


def scheduled(form, rows, dates, periods, annual, lump):
    timing = lump and len({period[-2] for period in periods}) > 1
    if timing:
        payments = []
    elif lump:
        payments = [{"date": dates[0], "amount": annual}] if annual else []
    else:
        payments = [{"date": date, "amount": period[-1]}
                    for date, period in zip(dates, periods) if period[-1]]
    rows[f"{form}||Annual"] = annual
    rows.update({f"{form}||{payment['date']}": payment["amount"] for payment in payments})
    return {"status": "estimate", "annual": annual, "payments": payments, "timing": timing}


def period_rows(rows, form, dates, periods):
    for date, period in zip(dates, periods):
        rows.update({f"{form}|{date[:7]}|{line}": amount for line, amount in enumerate(period, 1)})


def stopped(*reasons):
    return {"status": "unsupported", "reasons": list(reasons)}


def requested(entry, kind):
    return entry.get(kind) == "yes"


def requested_children(children, kind, limit):
    return [child for child in children if child.get(kind) and
            period_number(CCB_DATES[0]) - birth_month(child) <= limit * 12]


def child_benefit(entry, children, afni, rows):
    if entry["ccb"] == "skip":
        return {"status": "not requested"}
    if not requested(entry, "ccb"):
        return stopped("CCB_CONDITIONS")
    children = requested_children(children, "ccb", 18)
    if any(c["disabilityTaxCredit"] in ("some", "unsure") for c in children):
        return stopped("CCB_APPROVAL")
    if len({c["sharedCustody"] for c in children}) > 1:
        return stopped("CCB_MIXED_CUSTODY")
    periods = [ccb_period(children, afni, period_number(date)) for date in CCB_DATES]
    divisor = 24 if children and children[0]["sharedCustody"] else 12
    annual = sum(period[-2] for period in periods) // divisor
    period_rows(rows, "CCB", CCB_DATES, periods)
    return scheduled("CCB", rows, CCB_DATES, periods, annual, 0 < annual < CCB["annualLumpSumLimit"])


def groceries_benefit(data, entry, children, partnered, afni, rows):
    if entry["cgeb"] == "skip":
        return {"status": "not requested"}
    if not requested(entry, "cgeb"):
        return stopped("CGEB_CONDITIONS")
    if partnered and entry.get("cgebPartner") != "yes":
        return stopped("CGEB_PARTNER")
    children = requested_children(children, "cgeb", 19)
    if entry.get("under19Exception") == "unsure":
        return stopped("CGEB_AGE")
    ages = [period_number(date) - birth_month(data) for date in CGEB_DATES]
    claimant = [data.get("maritalStatus", "single") != "single" or age > 19 * 12
                or entry.get("under19Exception") == "yes" for age in ages]
    children_by_quarter = []
    for date, eligible in zip(CGEB_DATES, claimant):
        quarter = period_number(date)
        children_by_quarter.append([child for child in children if eligible and (
            quarter - birth_month(child) < 19 * 12 or quarter - birth_month(child) == 19 * 12
            and child.get("birthdayOnFirst") != "yes")])
    participating = [child for quarter_children in children_by_quarter for child in quarter_children]
    if any(child.get("birthdayOnFirst") == "unsure" for child in participating):
        return stopped("CGEB_BIRTHDAY")
    if any(child["sharedCustody"] for child in participating):
        return stopped("CGEB_SHARED_CUSTODY")
    periods = [cgeb_period(len(quarter_children), partnered, afni, eligible)
               for quarter_children, eligible in zip(children_by_quarter, claimant)]
    annual = nearest(sum(period[-2] for period in periods), 4)
    period_rows(rows, "CGEB", CGEB_DATES, periods)
    lump = 0 < periods[0][-2] < 4 * CGEB["quarterlyLumpSumLimit"]
    return scheduled("CGEB", rows, CGEB_DATES, periods, annual, lump)


def estimate_benefits(data, net_income, partner_net):
    entry = data.get("benefits")
    if entry is None:
        return None
    if entry["stable"] is not True:
        return stopped("BENEFITS_CONDITIONS")
    if entry["ccb"] == entry["cgeb"] == "skip":
        return {"status": "not requested"}

    def stop_household(code):
        blocked = stopped(code)
        if "skip" in (entry["ccb"], entry["cgeb"]):
            return blocked | {kind: {"status": "not requested"} if entry[kind] == "skip" else blocked
                              for kind in ("ccb", "cgeb")}
        return blocked

    children = entry["children"]
    if any(child["birthYear"] > 2025 for child in children):
        return stop_household("BENEFITS_LATER_BIRTH")
    partnered = data.get("maritalStatus") in ("married", "commonLaw")
    if partnered and any(requested(entry, kind) for kind in ("ccb", "cgeb")):
        if entry.get("partnerSplitIncome") != "no":
            return stop_household("BENEFITS_SPLIT_INCOME")
    if partnered and data.get("questions", {}).get("partnerMedicalAdjustments"):
        return stop_household("BENEFITS_ADJUSTMENTS")
    afni = max(0, net_income) - boxes(data.get("t4aSlips") or (), "box131") + money(data.get("rdspRepayment"), "amount")
    if partnered:
        income, repaid = partner_rdsp(data.get("partner"))
        afni += max(0, partner_net) - income + repaid
    rows = {}
    ccb = child_benefit(entry, children, afni, rows)
    cgeb = groceries_benefit(data, entry, children, partnered, afni, rows)
    if ccb["status"] == cgeb["status"] == "unsupported":
        return stopped(*ccb["reasons"], *cgeb["reasons"])
    if {ccb["status"], cgeb["status"]} == {"unsupported", "not requested"}:
        return (ccb if ccb["status"] == "unsupported" else cgeb) | {"ccb": ccb, "cgeb": cgeb}
    return {"status": "estimate", "ccb": ccb, "cgeb": cgeb, "rows": rows}
