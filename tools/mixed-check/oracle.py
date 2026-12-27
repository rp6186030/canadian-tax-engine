"""Independent, 2025 Saskatchewan form arithmetic. Monetary arguments are cents."""

from fractions import Fraction
from functools import lru_cache
from pathlib import Path
from collections import Counter
import json
from re import fullmatch
from typing import NamedTuple

ROOT = Path(__file__).resolve().parents[2]
LIMITS = json.loads(Path(__file__).with_name("2025-sk.json").read_text())


@lru_cache(maxsize=4096)
def cents(value):
    """Parse decimal dollars without a binary floating-point conversion."""
    return int(Fraction(str(value or 0)) * 100)


def rounded(value):
    value = Fraction(value)
    quotient, remainder = divmod(abs(value.numerator), value.denominator)
    return (1 if value >= 0 else -1) * (quotient + (2 * remainder >= value.denominator))


def times(amount, numerator, denominator=100):
    product = amount * numerator
    quotient, remainder = divmod(abs(product), denominator)
    return (1 if product >= 0 else -1) * (quotient + (2 * remainder >= denominator))


def positive(value):
    return max(0, value)


def whole_dollars(amount):
    return times(amount, 1, 100) * 100


def money(entry, *fields):
    return sum(cents((entry or {}).get(field)) for field in fields)


def boxes(slips, *fields):
    return sum(money(slip, *fields) for slip in slips)


def partner_rdsp(partner):
    return money(partner, "rdspIncome"), money(partner, "rdspRepayment")


class Refusal(ValueError):
    def __init__(self, reason, *alternatives):
        super().__init__(reason)
        self.alternatives = alternatives


class Ledger(dict):
    def __init__(self):
        super().__init__()
        self.child_disability_care_reminder = False
        self.prior_loss_amt_upper_delta = None
        self.step4_payments_excess = False
        self.amt_visible = False
        self.other_capital_dispositions = False
        self.cpp_election_omitted = False
        self.cpp_disability_months_omitted = False
        self.cpp_disability_rounding_profit = None

    def rows(self, form, entries, part=""):
        self.update(((form, part, str(row)), value) for row, value in entries.items())

    def worksheet(self, field, entries, form="5000-D1"):
        self.rows(form, entries, f"Line {field} worksheet")


def cpp_months(year, month, election):
    """Schedule 8 Part 2 A. Intersect the eligible and elected months."""
    if year < 1955 or year > 2007:
        return 0
    first = month + 1 if year == 2007 else 1
    last = month if year == 1955 else 12
    status = election.get("status")
    if status == "electedBefore2025":
        return 0
    if status == "electedIn2025":
        last = min(last, election["month"])
    if status == "revokedIn2025":
        first = max(first, election["month"] + 1)
    return positive(last - first + 1)


def cpp_disability_period(data, pay, pensionable, deducted, has_business, business):
    """Schedule 8 Part 2(b), with the approved unsupported combinations."""
    slip = data.get("t4aP") or {}
    questions = data.get("questions") or {}
    excluded = slip.get("box21")
    disability = money(slip, "box16")
    if excluded is not None and (type(excluded) is not int or not 1 <= excluded <= 12):
        raise Refusal("CPP disability box 21 range")
    if excluded is not None and not disability:
        raise Refusal("CPP disability box 21 without benefit")
    if questions.get("cppBenefits"):
        raise Refusal("CPP benefits require review")
    if not (disability or questions.get("cppDisabilityPension")) or not (pay or deducted or has_business):
        return None, False

    year, month = data.get("birthYear", 1990), data.get("birthMonth", 6)
    if year < 1955:
        # Part 2(g) fixes the combined count even if the disability history is unclear.
        return 0, False

    retirement = money(slip, "box14")
    if year == 1960 and month < 12 and not pay and retirement and business > 0:
        raise Refusal("CPP retirement start")

    # With no pay, there is nothing in Part 3 to alter the exemption. Check
    # the rounded base and additional contributions at each Part 4 month count.
    business_can_owe = business > LIMITS["cpp"][2] and any(
        cpp_part4(business, count, Ledger())[2] for count in range(13))
    uncertain_age = year >= 2007 or year < 1960 or (year == 1960 and excluded is not None and excluded > month)
    if pay or business_can_owe:
        if retirement:
            if excluded is None:
                raise Refusal("CPP disability months missing")
            raise Refusal("CPP disability and retirement")
        if uncertain_age:
            raise Refusal("CPP disability age")
    if year == 1960 and month < 12 and excluded == month and (pensionable or business > 0):
        raise Refusal("CPP retirement start")
    if disability and excluded is not None and not retirement and not uncertain_age:
        return 12 - excluded, False
    if pensionable or business_can_owe:
        raise Refusal("CPP disability months missing")
    return None, True


def cpp_disability_rounding_only(slips, profit):
    """Prove the rounded T1 payroll and business amounts match for every month count."""
    if profit <= LIMITS["cpp"][2]:
        return False
    first = None
    for months in range(13):
        out = Ledger()
        employee = payroll(slips, months, out, profit)
        amounts = cpp_part5(profit, months, out, employee)
        if first is None:
            first = amounts
        elif amounts != first:
            return False
    return True


def cpp_limits(months, out):
    maximum, second, exemption, *_ = LIMITS["cpp"]
    limit, band, cap, exempt = (times(amount, months, 12) for amount in
                               (maximum, second, maximum + second, exemption))
    out.rows("S8", dict(A=months, B=limit, C=band, D=cap, E=exempt), "Part 2")
    return limit, band, cap, exempt


def payroll(t4, months, out, business=0):
    if not t4:
        return 0, 0, 0, 0, 0
    cpp_form = "S8"
    maximum, second, exemption, base_rate, first_rate, second_rate, split = LIMITS["cpp"]
    # The twelve nearest-cent fractions reproduce Schedule 8's printed table.
    limit, band, cap, exempt = cpp_limits(months, out) if months is not None else (0, 0, 0, 0)
    earnings = sum(min(maximum + second, cents(slip.get("box26") if slip.get("box26") is not None
                                               else slip["box14"])) for slip in t4)
    capped = min(earnings, cap)
    cpp2_earnings = positive(capped - limit)
    first_earnings = capped - cpp2_earnings
    contributory = positive(first_earnings - exempt)
    paid = boxes(t4, "box16")
    paid_base = times(paid, split, 1000000)
    paid_first = paid - paid_base
    required_base = times(contributory, base_rate, 10000)
    required_first = times(contributory, first_rate, 10000)
    required_second = times(cpp2_earnings, second_rate, 10000)
    paid_second = boxes(t4, "box16A")
    excess_base = paid_base - required_base
    excess_first = paid_first - required_first
    excess_second = paid_second - required_second
    excess_first_band = excess_base + excess_first
    total_excess = excess_first_band + excess_second
    out.rows(cpp_form, dict(enumerate([
        earnings, capped, limit, cpp2_earnings, first_earnings, exempt, contributory,
        paid, paid_base, paid_first, required_base, required_first, required_base + required_first,
        paid_base, required_base, excess_base, paid_first, required_first, excess_first,
        excess_first_band, paid_second, required_second, excess_second, total_excess], 1)), "Part 3")
    # Keep numbered rows for the later Schedule 8 formulae. The 2025 form
    # also prints codes on these three slip totals.
    out.rows(cpp_form, {"50339": earnings, "50340": paid, "50341": paid_second}, "Part 3")
    base = required_base
    enhanced = required_first + required_second
    if total_excess > 0:
        out.rows(cpp_form, {25: base, 26: required_first, 27: required_second,
                            28: enhanced, 29: total_excess}, "Part 3a")
    else:
        base = min(paid_base, required_base)
        first = min(paid_first, required_first)
        second_paid = min(paid_second, required_second)
        rows = {30: base, 37: first, 44: second_paid}
        to_base = 0
        if excess_base < 0:
            from_first = min(positive(excess_first), -excess_base)
            to_base = min(positive(excess_second), -excess_base - from_first)
            rows.update({31: -excess_base, 32: from_first, 33: -excess_base - from_first,
                         34: base + from_first, 35: to_base})
            base += from_first + to_base
        if excess_first < 0:
            from_base = min(positive(excess_base), -excess_first)
            from_second = min(positive(excess_second - to_base), -excess_first - from_base)
            rows.update({38: -excess_first, 39: from_base, 40: -excess_first - from_base,
                         41: first + from_base, 42: from_second})
            first += from_base + from_second
        if excess_second < 0:
            transfer = min(positive(excess_first_band), -excess_second)
            rows.update({45: -excess_second, 46: transfer})
            second_paid += transfer
        enhanced = first + second_paid
        rows.update({36: base, 43: first, 47: second_paid, 48: enhanced})
        out.rows(cpp_form, rows, "Part 3b")
    ei_earnings = sum(cents(slip.get("box24") if slip.get("box24") is not None else slip["box14"])
                      for slip in t4)
    insured_max, ei_rate, qc_rate, low_income, transfer_minimum = LIMITS["ei"]
    # T2204 footnote (1) sets line 1 to zero below $2,000 for someone
    # without self-employment earnings. Without an agreement, 2 and 5 stay zero.
    eligible_ei = 0 if ei_earnings < low_income and business <= 0 else ei_earnings
    capped_ei = min(insured_max, eligible_ei)
    premiums = boxes(t4, "box18")
    required_ei = times(capped_ei, ei_rate, 10000)
    special_ei = positive(premiums - positive(capped_ei - low_income))
    usual_ei = positive(premiums - required_ei)
    excess_ei = max(special_ei, usual_ei)
    refund_ei = excess_ei if excess_ei > transfer_minimum else 0
    credit_ei = min(positive(capped_ei - low_income), premiums, required_ei)
    out.rows("T2204", {1: eligible_ei, 2: 0, 3: capped_ei, 4: premiums, 5: 0, 6: premiums,
                       7: positive(capped_ei - low_income), 8: special_ei, 9: premiums,
                       10: required_ei, 11: times(capped_ei, qc_rate, 10000), 12: required_ei,
                       13: usual_ei, 14: excess_ei, 15: min(premiums, excess_ei), 16: credit_ei})
    return base, enhanced, positive(total_excess), credit_ei, refund_ei


def cpp_part4(profit, months, out):
    limit, _, cap, exemption = cpp_limits(months, out)
    earnings = times(profit, months, 12)
    pensionable = positive(earnings)
    capped = min(pensionable, cap)
    second = positive(capped - limit)
    first = capped - second
    contributory = positive(first - exemption)
    _, _, _, base_rate, first_rate, second_rate, _ = LIMITS["cpp"]
    base = times(contributory, 2 * base_rate, 10000)
    extra_first = times(contributory, 2 * first_rate, 10000)
    extra_second = times(second, 2 * second_rate, 10000)
    enhanced = extra_first + extra_second
    credit = times(base, 50)
    due = base + enhanced
    out.rows("S8", dict(enumerate((earnings, 0, pensionable, capped, limit, second, first,
                                  exemption, contributory, base, extra_first, extra_second,
                                  enhanced, due, credit, enhanced, credit + enhanced), 1)), "Part 4")
    return credit, credit + enhanced, due


def cpp_part5_earnings(profit, months, out):
    p3 = lambda row: out["S8", "Part 3", str(row)]
    limit, band, _, exemption = cpp_limits(months, out)
    earnings = times(profit, months, 12)
    excess_first_band, excess_second = p3(20), p3(23)
    base_used = p3(8) - positive(excess_first_band)
    second_used = p3(21) - positive(excess_second)
    toward_first = min(positive(-excess_first_band), positive(excess_second))
    toward_second = min(positive(excess_first_band), positive(-excess_second))
    maximum = limit - exemption
    used_earnings = times(base_used + toward_first, *LIMITS["cpp_part5_earnings_multiplier"])
    room = positive(maximum - used_earnings)
    remaining_exemption = positive(exemption - p3(1))
    unused_exemption = positive(remaining_exemption - positive(earnings - maximum))
    first = positive(min(earnings, room) - unused_exemption)
    joined_earnings = earnings + p3(2)
    rows = {
        1: earnings, 4: earnings, 5: p3(8), 6: positive(excess_first_band), 7: base_used,
        9: toward_first, 10: base_used + toward_first, 11: p3(21), 12: positive(excess_second),
        13: second_used, 15: toward_second, 16: second_used + toward_second,
        17: limit, 18: exemption, 19: maximum, 20: used_earnings, 21: room,
        22: min(earnings, room), 29: unused_exemption, 30: first,
        31: earnings, 32: p3(2), 33: joined_earnings, 42: 0,
    }
    if excess_first_band < 0 < excess_second:
        rows[8] = -excess_first_band
    if excess_second < 0 < excess_first_band:
        rows[14] = -excess_second
    if remaining_exemption:
        rows.update({23: exemption, 24: p3(1), 25: remaining_exemption, 26: earnings,
                     27: maximum, 28: positive(earnings - maximum)})
    if joined_earnings > limit:
        used_second_earnings = times(second_used + toward_second, 10000, LIMITS["cpp"][5])
        remaining_second = earnings - remaining_exemption - first
        rows.update({34: band, 35: used_second_earnings, 36: band - used_second_earnings,
                     37: earnings, 38: remaining_exemption, 39: earnings - remaining_exemption,
                     40: first, 41: remaining_second, 42: positive(min(band - used_second_earnings, remaining_second))})
    return rows


def cpp_part5(profit, months, out, employee):
    rows = cpp_part5_earnings(profit, months, out)
    if not (rows[30] or rows[42]):
        out.rows("S8", rows, "Part 5")
        return (*employee, 0, 0, 0)
    for key in tuple(out):
        if key[0] == "S8" and key[1] in ("Part 3a", "Part 3b"):
            del out[key]
    p3 = lambda row: out["S8", "Part 3", str(row)]
    _, _, _, base_rate, first_rate, second_rate, split = LIMITS["cpp"]
    base = times(rows[30], 2 * base_rate, 10000)
    first = times(rows[30], 2 * first_rate, 10000)
    second = times(rows[42], 2 * second_rate, 10000)
    enhanced = first + second
    offset = positive(p3(24))
    signed_due = base + enhanced - 2 * offset
    refund = times(positive(-signed_due), 50)
    # Part 5 rows 51–68 re-use the same contribution transfers as Part 3b,
    # even when the worker had an overpayment before considering business.
    paid_base, need_base, over_base = (p3(row) for row in (9, 11, 16))
    paid_first, need_first, over_first = (p3(row) for row in (10, 12, 19))
    paid_second, need_second, over_second = (p3(row) for row in (21, 22, 23))
    base_transfer = min(positive(-over_base), positive(over_first))
    base_cpp2 = min(positive(-over_base) - base_transfer, positive(over_second))
    first_transfer = min(positive(-over_first), positive(over_base))
    first_cpp2 = min(positive(-over_first) - first_transfer, positive(over_second) - base_cpp2)
    second_transfer = min(positive(-over_second), positive(p3(20)))
    employment_base = min(paid_base, need_base) + base_transfer + base_cpp2
    employment_first = min(paid_first, need_first) + first_transfer + first_cpp2
    employment_second = min(paid_second, need_second) + second_transfer
    employment_enhanced = employment_first + employment_second
    half_base, half_first, half_second = (times(amount, 50) for amount in (base, first, second))
    half_lower_band = half_base + half_first
    paid_offset = min(half_lower_band, offset)
    base_offset = times(paid_offset, split, 1000000)
    first_offset = paid_offset - base_offset
    second_after_offset = positive(half_second - positive(offset - half_lower_band))
    deduction = half_base - base_offset + 2 * half_first - first_offset + half_second + second_after_offset
    rows.update({
        43: base, 44: first, 45: second, 46: enhanced, 47: base + enhanced, 48: 2 * offset, 49: signed_due,
        50: refund, 51: min(paid_base, need_base), 57: employment_base, 58: min(paid_first, need_first),
        64: employment_first, 65: min(paid_second, need_second), 68: employment_second,
        69: employment_enhanced, 70: half_base, 71: half_first, 72: half_lower_band, 73: offset,
        74: half_lower_band - offset, "A": paid_offset, 75: base_offset, 76: base_offset, 77: first_offset,
        78: half_base, 79: base_offset, 80: half_base - base_offset, 81: half_first,
        82: first_offset, 83: half_first - first_offset, 84: half_second, 85: half_second,
        86: positive(offset - half_lower_band), 87: second_after_offset, 88: deduction,
    })
    if over_base < 0:
        rows.update({52: -over_base, 53: base_transfer, 54: -over_base - base_transfer,
                     55: paid_base + base_transfer, 56: base_cpp2})
    if over_first < 0:
        rows.update({59: -over_first, 60: first_transfer, 61: -over_first - first_transfer,
                     62: paid_first + first_transfer, 63: first_cpp2})
    if over_second < 0:
        rows.update({66: -over_second, 67: second_transfer})
    out.rows("S8", rows, "Part 5")
    return (employment_base, employment_enhanced, refund, *employee[3:],
            half_base, deduction, positive(signed_due))


T3_AMOUNTS = ("box21", "box23", "box25", "box26", "box32", "box34", "box39",
              "box42", "box49", "box50", "box51", "foreignCapitalGains")
T5_AMOUNTS = ("box10", "box11", "box12", "box13", "box14", "box15", "box16", "box18",
              "box24", "box25", "box26", "box30")
DIVIDEND_BOXES = {"t5Slips": (("box10", "box11", "box12"), ("box24", "box25", "box26")),
                  "t3Slips": (("box23", "box32", "box39"), ("box49", "box50", "box51")),
                  "t5013Slips": (("box129", "box130", "box131"), ("box132", "box133", "box134"))}
JOINT_SLIP_CODES = {"t5Slips": "box23", "t3Slips": "box18"}


def joint_slip(slip, collection):
    return slip.get(JOINT_SLIP_CODES.get(collection)) == "2" or slip.get("joint") is True


def dividend_box_error(slip, collection):
    """Check the issuer's three boxes without recomputing their amounts."""
    allowance = int(joint_slip(slip, collection))
    for actual_box, taxable_box, credit_box in DIVIDEND_BOXES[collection]:
        actual, taxable, credit = (money(slip, box) for box in (actual_box, taxable_box, credit_box))
        if (actual or taxable or credit) and slip.get(credit_box) is None:
            return credit_box
        if taxable < actual or taxable > 2 * actual + allowance:
            return taxable_box
        if credit > actual or credit > taxable - actual + allowance:
            return credit_box
    return None


T5013_AMOUNTS = tuple(f"box{number:03d}" for number in (
    10, 20, 30, 40, 104, 105, 106, 107, 108, 109, 110, 113, 116, 117, 118, 128, 129, 130, 131,
    132, 133, 134, 146, 151, 168, 169, 170, 210, 211, 212, 215, 220))


def printed_box(slips, *fields):
    return any(slip.get(field) is not None for slip in slips for field in fields)


def has_t5013_amount(slip):
    return any(money(slip, field) for field in T5013_AMOUNTS) or any(
        money(item, "box135") or money(item, "box171") for item in slip.get("foreign") or ())


def read_t5013(data):
    """Use issuer-allocated amounts and compare each slip's at-risk limits."""
    if (data.get("questions") or {}).get("limitedPartnership"):
        raise Refusal("partnership omitted or carryforward")
    slips = data.get("t5013Slips") or ()
    for index, slip in enumerate(slips):
        path = f"t5013Slips[{index}]"
        if slip.get("hasOtherBoxesOrCodes"):
            raise Refusal("T5013 stopping boxes")
        if has_t5013_amount(slip):
            if slip.get("box002") is None:
                raise Refusal(path + ".box002")
            if slip["box002"] not in ("0", "1"):
                raise Refusal("T5013 partner scope")
            if slip.get("box003") not in (None, "CAN") or slip.get("box004") not in (None, "1"):
                raise Refusal("T5013 recipient")
            if data.get("t5013Conditions") is not True:
                raise Refusal("T5013 conditions")
        code = slip.get("box002")
        wrong_fields = ("box110", "box116") if code == "0" else ("box104", "box107")
        for field in wrong_fields:
            if money(slip, field):
                raise Refusal(f"{path}.{field}")
        for total, details in (("box010", ("box104",)), ("box020", ("box116",)), ("box030", ("box151",)),
                               ("box210", ("box211", "box212", "box215"))):
            if total == "box210" and not printed_box((slip,), total, *details):
                continue
            if (slip.get(total) is not None or money(slip, *details) and total == "box210") and (
                    money(slip, total) != money(slip, *details)):
                raise Refusal(f"{path}.{total}")
        if money(slip, "box146") and slip.get("box147") != "ordinary":
            raise Refusal("T5013 investment category")
        if slip.get("box040") is not None and money(slip, "box220") > money(slip, "box040"):
            raise Refusal(path + ".box220")
        if field := dividend_box_error(slip, "t5013Slips"):
            raise Refusal(f"{path}.{field}")
        if data.get("birthYear", 1990) >= 2008 and money(slip, "box129", "box130", "box131", "box132", "box133", "box134"):
            raise Refusal("T5013 minor dividends")
        losses = positive(-money(slip, "box104")) + positive(-money(slip, "box107"))
        if any(slip.get(field) is not None and losses > positive(money(slip, field))
               for field in ("box105", "box106")):
            raise Refusal("T5013 at-risk loss")
    return slips


def t5013_rent(slips, out):
    rentals = [slip for slip in slips if printed_box((slip,), "box107", "box110", "box117")]
    for index, slip in enumerate(rentals, 1):
        net = money(slip, "box107", "box110")
        out.rows("T776", {7: net, 9946: net}, f"Partnership {index}")
    return boxes(rentals, "box117"), boxes(rentals, "box107", "box110")


def joint_investment_activity(data):
    """The two sets are active joint sources and the interest-only subset."""
    active, interest_only = set(), set()
    for collection, fields in (("t5Slips", T5_AMOUNTS), ("t3Slips", T3_AMOUNTS)):
        for slip in data.get(collection) or ():
            if joint_slip(slip, collection) and any(money(slip, box) for box in fields):
                if collection == "t5Slips" and not any(money(slip, box) for box in fields if box != "box13"):
                    interest_only.add("T5 interest")
                else:
                    active.add("T5" if collection == "t5Slips" else "T3")
    for name, entries, fields in (
        ("foreign income", data.get("foreignIncome") or (), ("interest", "dividends", "taxPaid")),
        ("dividends without a slip", (data.get("dividendsWithoutSlip") or {},), ("eligible", "other")),
        ("sales", (data.get("capitalGains") or {}).get("dispositions", ()), ("proceeds", "adjustedCostBase", "outlaysAndExpenses")),
    ):
        if any(entry.get("joint") and any(money(entry, field) for field in fields) for entry in entries):
            active.add(name)
    if any(slip.get("joint") and has_t5013_amount(slip) for slip in data.get("t5013Slips") or ()):
        active.add("T5013")
    interest = data.get("otherInterest") or {}
    if interest.get("joint") and money(interest, "creditedNotReceived", "noSlip"):
        interest_only.add("Canadian interest without a slip")
    return active, interest_only


def validate_joint_investments(data):
    for collection, code_box in JOINT_SLIP_CODES.items():
        for index, slip in enumerate(data.get(collection) or ()):
            code = slip.get(code_box)
            marker = slip.get("joint")
            if code in ("1", "2") and marker is not None and marker != (code == "2"):
                raise Refusal(f"{collection}[{index}].joint")
            if field := dividend_box_error(slip, collection):
                raise Refusal(f"{collection}[{index}].{field}")
            if code in ("3", "4", "5"):
                raise Refusal(f"{collection} recipient type")
    if (data.get("questions") or {}).get("sharedDividends"):
        raise Refusal("shared investments")
    active, interest_only = joint_investment_activity(data)
    confirmed = data.get("jointInvestmentConditions")
    if (active and confirmed is not True) or (interest_only and confirmed is False):
        raise Refusal("joint investment conditions")


class ForeignPosition(NamedTuple):
    country: str
    income: int
    tax: int
    exempt: bool | None
    source: str
    taxable_gain: int = 0


def read_t3(data):
    slips = data.get("t3Slips") or []
    if any(slip.get("hasOtherBoxesOrCodes") for slip in slips):
        raise Refusal("T3 stopping boxes")
    if any(any(money(slip, box) for box in T3_AMOUNTS) for slip in slips) and not data.get("t3Conditions"):
        raise Refusal("T3 conditions")
    if data.get("birthYear", 1990) >= 2008 and boxes(slips, "box23", "box32", "box39", "box49", "box50", "box51"):
        raise Refusal("T3 minor dividends")
    for slip in slips:
        if money(slip, "foreignCapitalGains") > times(money(slip, "box21"), LIMITS["capital_inclusion"]) + 1:
            raise Refusal("T3 foreign gain exceeds taxable half")
    return slips


def income_investments(data, t5, out, foreign_entries=(), *, t3=(), t5013=()):
    no_slip = data.get("dividendsWithoutSlip")
    issued_other = boxes(t5, "box11")
    issued_eligible = boxes(t5, "box25")
    trust_other, trust_eligible = boxes(t3, "box32"), boxes(t3, "box50")
    actual_eligible, actual_other = (money(no_slip, kind) for kind in ("eligible", "other"))
    gross_eligible = times(actual_eligible, 138)
    gross_other = times(actual_other, 115)
    partner_other, partner_eligible = boxes(t5013, "box130"), boxes(t5013, "box133")
    other = issued_other + trust_other + gross_other + partner_other
    dividends = issued_eligible + trust_eligible + gross_eligible + partner_eligible + other
    issued_credit = boxes(t5, "box12", "box26")
    trust_credit = boxes(t3, "box39", "box51")
    other_credit = times(gross_other, 90301, 1000000)
    eligible_credit = times(gross_eligible, 150198, 1000000)
    partner_credit = boxes(t5013, "box131", "box134")
    fed_credit = issued_credit + trust_credit + other_credit + eligible_credit + partner_credit
    sk_eligible = times(dividends - other, 11)
    sk_other = times(other, 2519, 100000)
    sk_credit = sk_eligible + sk_other
    if dividends or no_slip is not None or t5 or t3 or printed_box(t5013, "box130", "box133", "box131", "box134"):
        trust_dividend = trust_other + trust_eligible
        out.rows("5000-D1", {1: trust_other, 3: issued_other, 5: trust_other + issued_other + partner_other,
                             6: trust_dividend, 8: issued_other + issued_eligible,
                             10: issued_other + issued_eligible + trust_dividend + partner_other + partner_eligible,
                             11: actual_eligible,
                             13: gross_eligible, 14: actual_other, 16: gross_other,
                             17: gross_eligible + gross_other},
                 "Lines 12000 and 12010 worksheet")
        partnership_rows = {}
        if printed_box(t5013, "box130"):
            partnership_rows[4] = partner_other
        if printed_box(t5013, "box130", "box133"):
            partnership_rows[9] = partner_other + partner_eligible
        out.rows("5000-D1", partnership_rows, "Lines 12000 and 12010 worksheet")
        if printed_box(t5013, "box131", "box134"):
            out.worksheet("40425", {4: partner_credit})
        out.worksheet("40425", {1: trust_credit, 3: issued_credit, 5: issued_credit + trust_credit + partner_credit,
                                "A": gross_other + gross_eligible,
                                "B": gross_other, "C": gross_eligible, 6: other_credit,
                                7: eligible_credit, 8: other_credit + eligible_credit, 9: fed_credit})
        out.worksheet("61520", {"A": dividends, "B": other, "C": dividends - other,
                                1: sk_other, 2: sk_eligible, 3: sk_credit}, "5008-D")
    interest_data = data.get("otherInterest")
    slip_interest = boxes(t5, "box13", "box14", "box30") + sum(
        position.income for position in foreign_entries if position.source == "T5")
    trust_foreign = boxes(t3, "box25")
    foreign_direct = sum(position.income for position in foreign_entries if position.source == "direct")
    credited, refund, direct = (money(interest_data, field) for field in
                                ("creditedNotReceived", "onTaxRefund", "noSlip"))
    partnership_interest = boxes(t5013, "box128", "box146") + sum(
        position.income for position in foreign_entries if position.source == "T5013")
    printed_partnership_interest = printed_box(t5013, "box128", "box146") or any(
        printed_box(slip.get("foreign") or (), "box135") for slip in t5013)
    interest = trust_foreign + slip_interest + credited + refund + foreign_direct + direct + partnership_interest
    if interest or printed_partnership_interest:
        if printed_partnership_interest:
            out.worksheet("12100", {3: partnership_interest})
        out.worksheet("12100", {1: trust_foreign, 2: slip_interest, 4: credited, 5: refund, 7: direct,
                                 9: interest, 11: interest})
        if foreign_direct:
            out.worksheet("12100", {6: foreign_direct})
    return dividends, other, interest, fed_credit, sk_credit


def read_foreign_income(data, t5, t3, enabled, t5013=()):
    """Read each property before grouping its income and tax by country."""
    entries = []
    sources = [("T3", t3, "foreignCountry", ("box25",), "box34")]
    if enabled:
        sources.append(("T5", t5, "foreignCountry", ("box15",), "box16"))
    positions = [item for slip in t5013 for item in slip.get("foreign") or ()]
    sources.append(("T5013", positions, "country", ("box135",), "box171"))
    if enabled:
        sources.append(("direct", data.get("foreignIncome") or [], "country", ("interest", "dividends"), "taxPaid"))
    for source, rows, country_key, income_keys, tax_key in sources:
        for entry in rows:
            income, tax = money(entry, *income_keys), money(entry, tax_key)
            taxable_gain = money(entry, "foreignCapitalGains") if source == "T3" else 0
            if income or tax or taxable_gain:
                entries.append(ForeignPosition(entry.get(country_key), income, tax, entry.get("treatyExempt"),
                                               source, taxable_gain))
    if not entries:
        return entries
    standalone = [position for position in entries if position.source != "T3"]
    if ((standalone and data.get("foreignIncomeConditions") is not True)
            or (any(position.tax for position in standalone) and data.get("foreignTaxConditions") is not True)):
        raise Refusal("foreign income conditions")
    taxed_countries = {position.country for position in entries if position.tax}
    for country, income, tax, exempt, source, _ in entries:
        if (tax and exempt is True
                or source != "T3" and income and not tax and country in taxed_countries and exempt is None):
            raise Refusal("foreign treaty answer")
    return entries


def foreign_pension_income(data):
    """T1 11500 and 25600: work each pension except the annual U.S. total."""
    gross = exempt = us_total = 0
    us_histories, other = set(), []
    for index, entry in enumerate(data.get("foreignPensions") or ()):
        amount = money(entry, "amount")
        tax, eligible = money(entry, "taxPaid"), money(entry, "eligibleTax")
        field = f"foreignPensions[{index}]"
        if not amount:
            if tax or eligible:
                raise Refusal(f"{field}.amount")
            continue
        if not entry.get("meetsConditions"):
            raise Refusal("foreign pension conditions")
        gross += amount
        if entry["country"] == "USA" and entry["kind"] == "socialSecurity":
            us_histories.add(entry.get("longTerm"))
            us_total += amount
            pension_tax(entry, field, source_exempt=True)
        else:
            if "exemptAmount" not in entry:
                raise Refusal("foreign pension missing exemption")
            if entry["exemptAmount"] is None:
                raise Refusal("foreign pension exemption unknown")
            deduction = money(entry, "exemptAmount")
            if deduction > amount:
                raise Refusal("foreign pension exemption exceeds payment")
            exempt += deduction
            if amount > deduction:
                other.append((entry, amount - deduction, field))
            elif eligible:
                raise Refusal(f"{field}.eligibleTax")
    if None in us_histories or len(us_histories) > 1:
        raise Refusal("U.S. Social Security history")
    if us_total:
        standard, long_term = LIMITS["us_social_security_exemption"]
        exempt += times(us_total, long_term if True in us_histories else standard)
    return gross, exempt, bool(us_total), other


def pension_tax(entry, field, *, source_exempt):
    """The confirmed non-refundable portion under T2209 note 1 and Folio 1.32–1.35."""
    tax, eligible = money(entry, "taxPaid"), money(entry, "eligibleTax")
    if eligible and (eligible > tax or source_exempt):
        raise Refusal(f"{field}.eligibleTax")
    if not tax:
        return 0
    if not source_exempt:
        if "eligibleTax" not in entry:
            raise Refusal(f"{field}.eligibleTax")
        if entry["eligibleTax"] is None:
            raise Refusal("foreign pension tax unknown")
        if entry["country"] == "USA" and eligible > times(
                money(entry, "amount"), LIMITS["us_regular_pension_treaty_limit"]):
            raise Refusal(f"{field}.eligibleTax")
    if "taxConditions" not in entry:
        raise Refusal(f"{field}.taxConditions")
    if entry["taxConditions"] is not True:
        raise Refusal("foreign pension tax conditions")
    return eligible


def foreign_pension_positions(other, investments, split):
    """T2209 note 2: keep only income taxable in both countries."""
    investment_countries = {entry.country for entry in investments if entry.tax}
    pension_countries = {entry["country"] for entry, _, _ in other if money(entry, "eligibleTax")}
    countries = investment_countries | pension_countries
    giving = split.get("role") == "transferring" and money(split, "splitAmount")
    positions = []
    for entry, taxable, field in other:
        country = entry["country"]
        paid = money(entry, "taxPaid")
        if not paid and country not in countries:
            continue
        if "sourceExempt" not in entry:
            raise Refusal(f"{field}.sourceExempt")
        if entry["sourceExempt"] is None:
            raise Refusal("foreign pension source unknown")
        tax = pension_tax(entry, field, source_exempt=entry["sourceExempt"])
        if not entry["sourceExempt"] and country in countries:
            if giving:
                raise Refusal("foreign pension split with credit")
            positions.append(ForeignPosition(country, taxable, tax, False, "foreign pension"))
    for investment in investments:
        if (investment.country in pension_countries and not investment.tax
                and investment.exempt is None and (investment.income or investment.taxable_gain)
                and (investment.source != "T3" or investment.country not in investment_countries)):
            raise Refusal("foreign treaty answer")
    return positions


def foreign_tax_credits(entries, t1, signed_net, sk_before_credit, out, *, special=None):
    """T2209 notes 1–4 and T2036 rows 1–5, in the supported non-business case."""
    separate_threshold, property_rate, _, _ = LIMITS["foreign_tax"]
    total_paid = sum(position.tax for position in entries)
    if not total_paid:
        return 0, 0, 0, 0, 0
    if total_paid > separate_threshold and any(position.country == "VARIOUS" for position in entries):
        # Country details affect the credit sheets, not the income or
        # deductions worked earlier in the return.
        raise Refusal("foreign country breakdown")
    taxed_countries = {position.country for position in entries if position.tax}
    claims = {}
    taxed_income = foreign_gains = 0
    for country, income, tax, exempt, source, taxable_gain in entries:
        if country not in taxed_countries or exempt:
            continue
        group = country if total_paid > separate_threshold else ""
        amounts = claims.setdefault(group, [0, 0])
        amounts[0] += income + taxable_gain
        amounts[1] += tax if source in ("T3", "foreign pension") else min(tax, times(income, property_rate))
        if tax:
            taxed_income += income + taxable_gain
        foreign_gains += taxable_gain
    worldwide = positive(signed_net - sum(t1.get(line, 0) for line in (24400, 24900, 25000, 25300, 25395, 25400, 25600)))
    fed_cap = t1[42900]
    basic_fed = fed_cap + t1[40425]
    federal = provincial = 0
    for index, (income, tax) in enumerate(claims.values(), 1):
        part = f"Country {index}" if len(claims) > 1 else ""
        foreign_net = min(income, worldwide)
        fed_share = times(basic_fed, foreign_net, worldwide) if worldwide else 0
        fed_credit = min(tax, fed_share, fed_cap)
        out.rows("T2209", {43100: tax, 43300: foreign_net, 2: fed_share, 3: fed_credit}, part)
        federal += fed_credit
        provincial_fed = fed_credit if special is None or len(claims) > 1 else special
        leftover = positive(tax - provincial_fed)
        sk_share = times(sk_before_credit, foreign_net, worldwide) if worldwide else 0
        sk_credit = min(leftover, sk_share)
        out.rows("T2036", {1: tax, 2: provincial_fed, 3: leftover, 4: sk_share, 5: sk_credit}, part)
        provincial += sk_credit
    # The total on the main sheet follows the row 3 ceiling before it
    # carries to rows 12–13. T2036 row 2 uses the country sheet amount.
    fed_credit = min(federal, fed_cap)
    out.rows("T2209", {12: fed_credit, 13: fed_credit})
    return (fed_credit, min(provincial, sk_before_credit), taxed_income,
            sum(tax for _, tax in claims.values()), foreign_gains)


def business_investment_loss(entry, out):
    """T1436 line 21700 worksheet, after the filer has worked rows 1–7 and 8–14."""
    gross, prior, used = (money(entry, field) for field in ("grossLoss", "priorDeductions", "priorReductions"))
    if used > prior:
        raise Refusal("business investment loss prior reductions")
    if not gross:
        return {}, 0
    if not entry.get("meetsConditions"):
        raise Refusal("business investment loss conditions")
    remaining_reduction = prior - used
    capital_loss = min(gross, remaining_reduction)
    adjusted_loss = gross - capital_loss
    allowable = times(adjusted_loss, LIMITS["capital_inclusion"])
    rows = {15: remaining_reduction, 16: gross, 17: capital_loss, 18: adjusted_loss, 20: allowable}
    if prior:
        rows.update({7: prior, 14: used})
    out.rows("T1436", rows, "Line 21700")
    return {21699: gross, 21700: allowable}, capital_loss


def principal_residence_rows(acquired, designated, proceeds, basis, costs, box):
    rows = {9955: acquired, 9954: proceeds, 1: designated, 9956: designated}
    if box == 1:
        return rows
    owned = 2025 - acquired + 1
    # Folio S1-F3-C2 paragraph 2.31 deems a loss on the personal-use
    # residence nil. Only a gain can enter the exemption calculation.
    gain = positive(proceeds - basis - costs)
    product = gain * (designated + 1)
    exemption = rounded(Fraction(product, owned))
    net = positive(gain - exemption)
    return rows | {4: designated, 5: owned, 7: owned, 8: proceeds, 9: costs, 10: basis,
                   14: proceeds, 15: basis, 16: costs, 17: basis + costs, 18: gain, 19: gain,
                   20: designated + 1, 21: product, 22: owned, 23: exemption, 24: net, 54: net}


def home_transfer_first_ownership(sale, transfer, data):
    acquired, transferred = sale["yearAcquired"], transfer["yearTransferred"]
    if not acquired <= transferred <= 2025:
        raise Refusal("spouse home transfer year")
    if transferred == 2025 and transfer["kind"] == "death":
        if data.get("statusChangedIn2025"):
            raise Refusal("marital change in 2025")
        raise Refusal("spouse home death status change")
    birth_year = data.get("birthYear", 1990)
    first_owned = acquired if transfer["joint"] else transferred
    if first_owned < birth_year:
        raise Refusal("home purchase before birth")
    # Folio 2.70(c) deems prior Canadian residence only for trusts.
    # The individual coverage cannot include a period before birth.
    if acquired < birth_year:
        raise Refusal("spouse home before birth")
    if not transfer.get("rolloverConfirmed"):
        raise Refusal("spouse home rollover")
    if any(not acquired <= year < transferred for year in transfer["principalYears"]):
        raise Refusal("spouse home prior years")
    if any(not transferred <= year <= 2025 for year in sale.get("designatedYears", ())):
        raise Refusal("spouse home later years")
    return first_owned


def home_sales(sales, out, data):
    """Schedule 3 Parts 1–3 and T2091, using each seller's own amounts."""
    active = []
    for index, sale in enumerate(sales, 1):
        transfer = sale.get("spouseTransfer") or {}
        # Folio 2.70–2.72 carries the qualifying/designated years from
        # the previous holding period. Use the seller's own list for
        # the transfer year itself and the years after it.
        years = [*(transfer.get("principalYears") or []), *(sale.get("designatedYears") or [])]
        if years or money(sale, "proceeds", "adjustedCostBase", "outlaysAndExpenses") or money(transfer, "adjustedCostBase"):
            active.append((index, sale, transfer, years))
    designated = [(sale, years) for _, sale, _, years in active if years]
    if len(designated) > 1:
        box = 3
    elif designated:
        sale, years = designated[0]
        box = 1 if len(years) >= 2025 - sale["yearAcquired"] else 2
    else:
        box = 0
    years_used, life_events = set(), set()
    amounts = {"17900": box} if box else {}
    for index, sale, transfer, years in active:
        kind, acquired = sale["type"], sale["yearAcquired"]
        proceeds, basis, costs = (money(sale, field) for field in ("proceeds", "adjustedCostBase", "outlaysAndExpenses"))
        if acquired > 2025:
            raise Refusal("home sale acquisition year")
        if acquired < 1982 or not sale.get("meetsConditions"):
            raise Refusal("home sale conditions")
        first_owned = home_transfer_first_ownership(sale, transfer, data) if transfer else acquired
        if years:
            if kind != "home" or len(set(years)) != len(years) or years_used.intersection(years) or any(
                    not acquired <= year <= 2025 for year in years):
                raise Refusal("home sale designation years")
            if not sale.get("designationConfirmed"):
                raise Refusal("home sale designation conditions")
            years_used.update(years)
        if kind == "home":
            amounts.setdefault("17905", 0)
            if first_owned >= 2024:
                held = sale.get("held365Days")
                if held is None or (held and first_owned == 2025):
                    raise Refusal("home sale holding period")
                if not held:
                    events = sale.get("lifeEvents") or []
                    if not events:
                        raise Refusal("home sale flipped property")
                    amounts["17905"] = 1
                    life_events.update(events)
        if not (box == 1 and years):
            if any(sale.get(field) is None for field in ("adjustedCostBase", "outlaysAndExpenses")):
                raise Refusal("home sale missing costs")
            if transfer and transfer.get("adjustedCostBase") is None:
                raise Refusal("spouse home missing carried cost")
        basis += money(transfer, "adjustedCostBase")
        if years:
            residence = principal_residence_rows(acquired, len(years), proceeds, basis, costs, box)
            out.rows("T2091(IND)", residence, f"Property {index}")
            if box == 1:
                if "gainIsMine" in transfer:
                    raise Refusal("spouse home inapplicable attribution")
                continue
            gain = residence[54]
        elif kind == "investmentLand":
            amounts["13599"] = amounts.get("13599", 0) + proceeds
            amounts["13800"] = amounts.get("13800", 0) + proceeds - basis - costs
            continue
        else:
            # T4037 chapter 2 gives the floors separately. Each sale's
            # personal loss is nil before adding the gains on row 9.
            gain = positive(max(proceeds, 100000) - max(basis, 100000) - costs)
        if transfer:
            if gain > 0 and transfer["kind"] == "living":
                if transfer.get("gainIsMine") is not True:
                    raise Refusal("spouse home attribution")
            elif "gainIsMine" in transfer:
                raise Refusal("spouse home inapplicable attribution")
        amounts["15800"] = amounts.get("15800", 0) + gain
    for event in sorted(life_events):
        out.rows("Schedule 3", {17906: 1}, f"Box {event}")
    return amounts


def farm_land_sales(data, adjusted_prices=None):
    """Read each parcel and use its deemed gross price when Calculation A applies."""
    adjusted_prices = adjusted_prices or {}
    sales = []
    for index, parcel in enumerate(data.get("farmLandSales") or (), 1):
        if index not in adjusted_prices and not money(parcel, "proceeds", "adjustedCostBase", "outlaysAndExpenses"):
            continue
        if not parcel["meetsConditions"]:
            raise Refusal("farm land sale conditions")
        if parcel["yearAcquired"] < 1972:
            raise Refusal("farm land pre-1972")
        if parcel["yearAcquired"] < data.get("birthYear", 1990):
            raise Refusal("farm land ownership before birth")
        if parcel["use"] == "unsure":
            raise Refusal("farm land use unknown")
        if parcel["qualified"] == "unsure":
            raise Refusal("farm land qualification unknown")
        sales.append(parcel | {"proceeds": Fraction(adjusted_prices[index], 100)} if index in adjusted_prices else parcel)
    if (data.get("questions") or {}).get("capitalGainsDeduction"):
        raise Refusal("other capital gains deduction")
    return sales


def farm_land_proceeds(sales, use):
    return sum(money(parcel, "proceeds") for parcel in sales if parcel["use"] == use)


def schedule_3_farm_property(amounts, sales, buildings):
    for qualifying, gross_line, net_line in (("yes", "10999", "11000"), ("no", "13599", "13800")):
        parcels = [parcel for parcel in sales if parcel["qualified"] == qualifying]
        structures = [building for building in buildings if building.qualified == qualifying]
        if parcels or structures:
            land_proceeds = boxes(parcels, "proceeds")
            land_gain = land_proceeds - boxes(parcels, "adjustedCostBase", "outlaysAndExpenses")
            proceeds = land_proceeds + sum(building.gross for building in structures)
            gain = land_gain + sum(building.gain for building in structures)
            amounts[gross_line] = amounts.get(gross_line, 0) + proceeds
            amounts[net_line] = amounts.get(net_line, 0) + gain


def cumulative_investment_loss(t1, out, history, qualified, taxable, trusts, additional_property_income):
    """T936 Chart A and Parts 1–3 in the supported case."""
    other_taxable = extra_income = 0
    categories = ("13200", "13800", "15300", "15301", "15800", "17400", "17600", "17800")
    # Chart A is needed when there are other gains or losses, including
    # those which cancel after adding the categories or individual sales.
    if out.other_capital_dispositions or any(out.get(("Schedule 3", "", line), 0) for line in categories):
        chart = {1: taxable, 20: 0}
        if taxable:
            qualifying_half = times(positive(qualified), LIMITS["capital_inclusion"])
            other_taxable = positive(taxable - qualifying_half)
            chart.update({3: taxable, 5: qualified, 7: qualified, 9: qualified,
                          11: qualifying_half, 13: qualifying_half, 14: other_taxable})
            if other_taxable:
                trust_gain = boxes(trusts, "box21")
                excluded_trust_gain = boxes(trusts, "box30")
                trust_half = times(trust_gain - excluded_trust_gain, LIMITS["capital_inclusion"])
                if trust_gain:
                    chart.update({68140: trust_gain, 16: excluded_trust_gain, 68150: trust_gain - excluded_trust_gain})
                extra_income = positive(other_taxable - trust_half)
                chart.update({19: trust_half, 20: extra_income})
        out.rows("T936", chart, "Chart A")

    rental_loss = positive(-t1[12600])
    partnership_loss = positive(-t1.get(12200, 0))
    loss_debit = min(extra_income, t1.get(25300, 0))
    expense = t1[22100] + rental_loss + partnership_loss + loss_debit
    out.rows("T936", {7: loss_debit, "A": expense} |
             ({1: t1[22100]} if t1[22100] else {}) |
             ({2: rental_loss} if rental_loss else {}) |
             ({3: partnership_loss} if partnership_loss else {}), "Part 1")
    ordinary_income = t1[12000] + t1[12100]
    rental_income = positive(t1[12600])
    partnership_income = positive(t1.get(12200, 0))
    income = ordinary_income + rental_income + partnership_income + additional_property_income + extra_income
    out.rows("T936", {13: extra_income, "B": income} |
             ({8: ordinary_income} if ordinary_income else {}) |
             ({9: rental_income} if rental_income else {}) |
             ({10: partnership_income} if partnership_income else {}) |
             ({68100: additional_property_income} if additional_property_income else {}), "Part 2")
    expenses_since_1988 = expense + money(history, "investmentExpenses")
    income_since_1988 = income + money(history, "investmentIncome")
    cnil = positive(expenses_since_1988 - income_since_1988)
    rows = {14: expense, 16: expenses_since_1988, 18: expenses_since_1988,
            19: income, 21: income_since_1988, "C": cnil}
    if history is not None:
        rows[15] = money(history, "investmentExpenses")
        if history["investmentIncome"] is not None:
            rows[20] = money(history, "investmentIncome")
    out.rows("T936", rows, "Part 3")
    return cnil, other_taxable


FARM_LAND_HISTORY_GAINS = ("gains1985To1991", "gains1992To1993", "gains1994", "gains1995",
                           "gains1996To1999", "gains2000", "gains2001", "gains2002To2024")


def farm_land_deduction(data, t1, t3, out, additional_property_income):
    """T657 annual, cumulative and lifetime limits for current dispositions."""
    qualified = out.get(("Schedule 3", "", "11000"), 0)
    entry = data.get("capitalGainsDeduction")
    chosen = (entry or {}).get("claimed")
    elected = None if chosen is None else cents(chosen)
    if qualified <= 0 and elected:
        raise Refusal("farm land claim exceeds limit")
    if entry is None:
        if qualified > 0:
            raise Refusal("farm land claim missing")
        return 0
    known_history = entry["history"] != "unsure"
    history = entry["history"] if known_history else None
    earlier_deductions = money(history, "deductions")
    abil_entry = data.get("businessInvestmentLoss")
    if known_history and money(abil_entry, "grossLoss") and 2 * earlier_deductions != money(abil_entry, "priorDeductions"):
        raise Refusal("farm land T1436 history mismatch")
    if ("Schedule 3", "", "11000") not in out:
        return 0
    if elected == 0 and (not entry["meetsConditions"] or not known_history):
        return 0
    if not entry["meetsConditions"]:
        raise Refusal("farm land claim conditions")
    if not known_history:
        raise Refusal("farm land history unknown")
    historical_1985_loss = money(history, "loss1985")
    if historical_1985_loss > LIMITS["t657_loss_1985"]:
        raise Refusal("farm land 1985 loss limit")
    if earlier_deductions > LIMITS["t657_lifetime"]:
        raise Refusal("farm land earlier deduction limit")
    taxable = out["Schedule 3", "", "19900"]
    cnil, noneligible = cumulative_investment_loss(t1, out, history, qualified, taxable, t3,
                                                   additional_property_income)
    qualifying_half = times(positive(qualified), LIMITS["capital_inclusion"])
    trust_gain = positive(boxes(t3, "box21"))
    trust_half = times(trust_gain, LIMITS["capital_inclusion"])
    eligible = min(qualifying_half, taxable - trust_half)
    capital_loss = t1.get(25300, 0)
    adjusted_loss = positive(capital_loss - noneligible)
    abil = t1.get(21700, 0)
    total_loss = adjusted_loss + abil
    annual = positive(eligible - total_loss)
    rows = {1: qualified, 3: qualified, 5: qualifying_half, 7: qualifying_half, 8: taxable,
            10: taxable - trust_half, 12: taxable - trust_half, 13: eligible}
    if trust_gain:
        rows[9] = trust_half
    out.rows("T657", rows, "Step 1")
    if eligible <= 0:
        if elected:
            raise Refusal("farm land claim exceeds limit")
        return 0
    rows = {15: noneligible, 16: adjusted_loss, 19: abil, 20: total_loss, 21: annual}
    if capital_loss:
        rows[14] = capital_loss
    if 21700 in t1:
        rows[17] = abil
    out.rows("T657", rows, "Step 1")

    earlier_abil = money(history, "businessInvestmentLosses")
    earlier_losses = money(history, "netCapitalLosses")
    gains_from_2002 = eligible + money(history, FARM_LAND_HISTORY_GAINS[-1])
    gains = sum(money(history, field) for field in FARM_LAND_HISTORY_GAINS[:-1]) + gains_from_2002
    reductions = historical_1985_loss + earlier_abil + earlier_losses + total_loss + cnil + earlier_deductions
    cumulative = positive(gains - reductions)
    rows = {8: gains_from_2002, 9: gains, 13: earlier_abil, 14: earlier_losses, 15: total_loss,
            16: cnil, 17: earlier_deductions, 18: reductions, 19: cumulative}
    if history is not None:
        rows.update({row: money(history, field) for row, field in enumerate(FARM_LAND_HISTORY_GAINS[:-1], 1)
                     if history[field] is not None})
        rows.update({10: historical_1985_loss, 11: earlier_abil})
    out.rows("T657", rows, "Step 2")
    if cumulative == 0:
        if elected:
            raise Refusal("farm land claim exceeds limit")
        return 0
    if earlier_deductions:
        out.rows("T657", {18: earlier_deductions, 19: earlier_deductions}, "Chart 2")
    lifetime = LIMITS["t657_lifetime"]
    lifetime_remaining = positive(lifetime - earlier_deductions)
    available = min(lifetime_remaining, qualifying_half)
    maximum = min(annual, cumulative, available)
    out.rows("T657", {"A": lifetime, "B": 0, "C": lifetime, "D": earlier_deductions, "E": lifetime_remaining,
                       "G": qualified, "K": qualifying_half, "M": qualifying_half, "N": available,
                       "O": 0, "P": available, "Q": maximum}, "Chart 2025 Part 2")
    if elected is None:
        return maximum
    if elected > maximum:
        raise Refusal("farm land claim exceeds limit")
    return elected


def schedule_3(data, t5, out, *, t3=(), business_loss_reduction=0, rental_sales=None, parcels=None,
               farm_buildings=None):
    t5013 = data.get("t5013Slips") or ()
    entry = data.get("capitalGains") or {}
    dispositions = [item for item in entry.get("dispositions", [])
                    if money(item, "proceeds", "adjustedCostBase", "outlaysAndExpenses")]
    if dispositions and not entry.get("meetsConditions"):
        raise Refusal("capital gains conditions")
    amounts = home_sales(data.get("homeSales") or (), out, data)
    if rental_sales is None:
        rental_sales = rental_dispositions(data.get("rentalIncome"))
    if rental_sales.classes:
        amounts["13599"] = amounts.get("13599", 0) + rental_sales.proceeds
        amounts["13800"] = amounts.get("13800", 0) + rental_sales.gain
        if rental_sales.short_housing is not None:
            amounts["17905"] = max(amounts.get("17905", 0), int(rental_sales.short_housing))
        for event in sorted(rental_sales.events):
            out.rows("Schedule 3", {17906: 1}, f"Box {event}")
    equipment = [sale for key in ("businessCca", "farmCca") for row in (data.get(key) or {}).get("classes", ())
                 for sale in row.get("dispositions") or () if "landSale" not in sale]
    if equipment:
        amounts["13599"] = amounts.get("13599", 0) + boxes(equipment, "proceeds")
        amounts["13800"] = amounts.get("13800", 0) + sum(
            positive(money(sale, "proceeds") - money(sale, "capitalCost", "sellingExpenses")) for sale in equipment)
    if farm_buildings is None:
        farm_buildings = farm_linked_sales(data)
    if parcels is None:
        parcels = farm_land_sales(data, farm_buildings.land_prices)
    buildings = [building for group in farm_buildings.classes.values() for building in group]
    # Opposite gains and losses can leave the Schedule 3 category at
    # zero. A fully exempt residence or an asset sold at cost adds none.
    direct_other_sales = (*dispositions, *(row for row in parcels if row["qualified"] == "no"),
                          *(row for row in data.get("homeSales") or () if row["type"] == "investmentLand"))
    out.other_capital_dispositions = any(
        money(sale, "proceeds") != money(sale, "adjustedCostBase", "outlaysAndExpenses")
        for sale in direct_other_sales) or any(building.qualified == "no" and building.gain for building in buildings)
    schedule_3_farm_property(amounts, parcels, buildings)
    subtotal = sum(amounts.get(line, 0) for line in ("11000", "13800", "15800"))
    for category, gross_field, net_field in (("shares", "13199", "13200"),
                                             ("bonds", "15199", "15300"),
                                             ("crypto", "15200", "15301")):
        group = [item for item in dispositions if item["type"] == category]
        if group:
            gross = boxes(group, "proceeds")
            net = gross - boxes(group, "adjustedCostBase", "outlaysAndExpenses")
            amounts.update({gross_field: gross, net_field: net})
            subtotal += net
    distributed = boxes(t5, "box18") + boxes(t5013, "box151")
    trust_gain = boxes(t3, "box21")
    before_reduction = subtotal + distributed + trust_gain
    total = before_reduction - business_loss_reduction
    taxable = times(total, LIMITS["capital_inclusion"])
    if amounts or distributed or trust_gain or business_loss_reduction or printed_box(t5013, "box151"):
        amounts.update({11: subtotal, 12: subtotal, 14: subtotal, "17400": distributed,
                        17: before_reduction, "19100": total, 22: total, "19700": total,
                        24: taxable, "19900": taxable})
        if trust_gain:
            amounts["17600"] = trust_gain
        if business_loss_reduction:
            amounts["17800"] = business_loss_reduction
        out.rows("Schedule 3", amounts)
    return total, positive(taxable)


def capital_loss_deduction(entry, taxable_gains, enabled):
    claimed = money(entry, "claimed")
    if not claimed:
        return 0
    if not enabled:
        raise Refusal("net capital losses unavailable")
    if claimed > money(entry, "available"):
        raise Refusal("net capital loss exceeds balance")
    if not entry.get("meetsConditions"):
        raise Refusal("net capital loss conditions")
    if claimed > taxable_gains:
        raise Refusal("net capital loss exceeds gains")
    return claimed


def prior_noncapital_loss(entry, enabled):
    claimed = money(entry, "claimed")
    if not claimed:
        return 0
    if not enabled:
        raise Refusal("non-capital losses of other years unavailable")
    if claimed > money(entry, "available"):
        raise Refusal("non-capital loss exceeds balance")
    if not entry.get("meetsConditions"):
        raise Refusal("non-capital loss conditions")
    return claimed


def prior_restricted_farm_loss(entry, farm_income):
    claim = money(entry, "claimed")
    if not claim:
        return 0
    if claim > money(entry, "available"):
        raise Refusal("restricted farm loss exceeds balance")
    if claim > positive(farm_income):
        raise Refusal("restricted farm loss exceeds profit")
    if not entry.get("meetsConditions"):
        raise Refusal("restricted farm loss conditions")
    return claim


def support_lines(data, enabled):
    """T1 rows 15 and 45, with child support applied first for each side."""
    questions = data.get("questions") or {}
    if questions.get("supportPaid"):
        raise Refusal("deductible support")
    if questions.get("supportReceived"):
        raise Refusal("support received needs review")
    entry = data.get("supportPayments") or {}
    paid, received = (entry.get(side) or {} for side in ("paid", "received"))
    lines = {12800: 0, 22000: 0}
    if not enabled:
        return lines
    paid_total, paid_child = (money(paid, field) for field in ("total", "childSupport"))
    received_total, received_child = (money(received, field) for field in ("total", "childSupport"))
    shortfall = received_total < received_child
    if shortfall and received.get("ownSupportDue") is None:
        raise Refusal("support shortfall answer missing")
    if (paid_total != paid_child or received_total != received_child) and not entry.get("meetsConditions"):
        raise Refusal("support conditions")
    if shortfall and received["ownSupportDue"]:
        raise Refusal("support received shortfall")
    if paid_total:
        lines[21999] = paid_total
        lines[22000] = positive(paid_total - paid_child)
    if received_total:
        lines[12799] = received_total
        lines[12800] = positive(received_total - received_child)
    return lines


def t777(entry, pay, rpp, dues, out, *, commissions=0):
    entry = entry or {}
    vehicle = entry.get("vehicle") or {}
    home = entry.get("homeOffice") or {}
    commission_method = entry.get("method") == "commission"
    legal, accounting, advertising, meals, entertainment = (
        money(entry, field) for field in ("legalFees", "accountingFees", "advertising", "meals", "entertainment"))
    expenses = {row: money(entry, key) for row, key in
                {5: "lodging", 6: "parking", 7: "officeSupplies",
                 8: "otherExpenses"}.items()}
    expenses.update({1: legal + accounting, 2: advertising, 4: times(meals + entertainment, 50)})
    rows = expenses.copy()
    operating = {row: money(vehicle, key) for row, key in
                 {21: "fuel", 22: "maintenance", 23: "insurance", 24: "licence", 28: "other"}.items()}
    cost = sum(operating.values())
    vehicle_repaid = money(vehicle, "reimbursements")
    occupancy = {42: money(home, "utilities"), 43: money(home, "maintenance"), 46: money(home, "other")}
    occupancy.update({44: money(home, "insurance"), 45: money(home, "propertyTaxes")})
    home_cost = sum(occupancy.values())
    commission_costs = advertising or entertainment or occupancy[44] or occupancy[45]
    if not (sum(expenses.values()) or cost or vehicle_repaid or home_cost or commission_costs):
        return 0, 0
    if commission_costs and not commission_method:
        raise Refusal("commission costs on salary method")
    if commission_method and not commissions:
        raise Refusal("commission method without commissions")
    if not entry.get("meetsConditions"):
        raise Refusal("employment expenses conditions")
    if cost or vehicle_repaid:
        work, total = (int(vehicle.get(field) or 0) for field in ("workKm", "totalKm"))
        if not 0 < total or not 0 <= work <= total:
            raise Refusal("vehicle kilometres")
        allocated = times(cost, work, total)
        allowed = allocated - vehicle_repaid
        if allowed < 0:
            raise Refusal("vehicle reimbursements")
        rows.update(operating)
        rows.update({18: work, 19: total, 20: Fraction(work, total), 29: cost, 30: allocated, 31: vehicle_repaid, 32: allowed})
        expenses[3] = allowed
        rows[3] = allowed
    subtotal = sum(expenses.values())
    claimed = 0
    if home_cost:
        earnings = money(home, "relatedIncome")
        deductions = money(home, "relatedDeductions")
        if earnings > pay:
            raise Refusal("home office income")
        if deductions > rpp + dues:
            raise Refusal("home office deductions")
        use = money(home, "employmentUsePercent")
        if not 0 <= use <= 10000:
            raise Refusal("home office use percentage")
        allocated = times(home_cost, use, 10000)
        eligible = positive(earnings - subtotal - deductions)
        claimed = min(allocated, eligible)
        rows.update(occupancy)
        rows.update({47: home_cost, 48: allocated, 50: allocated, 51: earnings,
                     52: subtotal + deductions, 53: eligible, 54: claimed, 55: allocated - claimed})
    rows.update({15: subtotal, 16: claimed, 17: subtotal + claimed})
    out.rows("T777", rows)
    deduction = subtotal + claimed
    if commission_method and deduction > commissions:
        if legal:
            raise Refusal("commission legal fees above cap")
        deduction = commissions
    return deduction, min(deduction, expenses[1])


def t4_other_amounts(data, t4, basic_pay):
    """T1 information lines and taxable adjustments supported by the T4 entries."""
    exempt = boxes(t4, "box87")
    for index, slip in enumerate(t4):
        if money(slip, "box87") > LIMITS["emergency_volunteer_exemption"]:
            raise Refusal(f"t4Slips[{index}].box87")
    federal_credit = (data.get("volunteer") or {}).get("claim") in ("firefighter", "searchAndRescue")
    volunteer_pay = exempt if federal_credit else 0
    if volunteer_pay:
        exempt = 0
    plan = data.get("wageLossReplacement") or {}
    payments, contributions, unused = (money(plan, field) for field in (
        "payments", "contributions", "unusedContributions"))
    if payments > basic_pay:
        raise Refusal("wage loss payments above T4 pay")
    if unused > contributions:
        raise Refusal("wage loss unused contributions")
    if (payments or contributions or unused) and not plan.get("meetsConditions"):
        raise Refusal("wage loss conditions")
    offset = min(payments, unused)
    information = {
        line: amount for line, amount in ((10105, exempt), (10120, boxes(t4, "box42")), (10130, contributions))
        if amount
    }
    return information, volunteer_pay, offset, payments - offset


def clergy_residence(entry, qualifying_pay_limit, out, *, eligible_slip_housing=None):
    """Work Part C of T1223 and return line 23100 and the amount moved to 10400."""
    if not entry:
        return 0, 0
    housing, provided = (money(entry, field) for field in ("clergyBox30", "providedBenefit"))
    owned = entry.get("ownedOrRented")
    value, other = (money(owned, field) for field in ("rentOrValue", "otherClaims"))
    if not (housing or provided or value or other):
        return 0, 0
    for field, reason in (("statusConfirmed", "clergy status"), ("functionConfirmed", "clergy function"),
                          ("amountsConfirmed", "clergy amounts")):
        if not entry.get(field):
            raise Refusal(reason)
    if housing > qualifying_pay_limit or (eligible_slip_housing is not None and housing > eligible_slip_housing):
        raise Refusal("clergy housing exceeds T4 income")
    if provided > housing:
        raise Refusal("clergy benefit exceeds housing")
    if not owned:
        if provided != housing:
            raise Refusal("clergy residence missing")
        out.rows("T1223", {"A": provided})
        return provided, housing

    if not owned.get("costsConfirmed"):
        raise Refusal("clergy costs")
    remuneration = money(owned, "qualifyingIncome")
    if not housing <= remuneration <= qualifying_pay_limit:
        raise Refusal("clergy qualifying income exceeds T4 income")
    if other > value:
        raise Refusal("clergy other claims exceed value")
    occupied, full, partial = (owned[field] for field in ("monthsOccupied", "qualifyingMonths", "partMonths"))
    if full + partial > 12 or (not (full + partial) and (remuneration or value)):
        raise Refusal("clergy qualifying months total")

    third = times(remuneration, 1, 3)
    monthly, cap = LIMITS["clergy_monthly"]
    remainder = value - other

    def work(months):
        month_amount = min(months * monthly, cap)
        larger = max(third, month_amount)
        useable = min(larger, remainder)
        owned_amount = min(remuneration, useable)
        claim = min(remuneration, provided + owned_amount)
        return claim, {2: third, 3: months, 4: month_amount, 5: larger, 8: remainder, 9: useable, 10: owned_amount}

    count_parts = owned.get("partMonthsCount")
    claim, rows = work(full + partial if count_parts else full)
    if count_parts is None and partial and work(full + partial)[0] != claim:
        raise Refusal("clergy part months")
    # Part C(B) is completed for an entered owned or rented home
    # even when row 8 leaves zero and no deduction is available.
    result = {"A": provided} if provided else {}
    result.update({"monthsOccupied": occupied, 1: remuneration, **rows, 6: value, 7: other})
    if provided:
        result["C"] = claim
    out.rows("T1223", result)
    # CRA's 10400 reporting instruction applies to identified clergy
    # housing separately from eligibility for the 23100 deduction.
    return claim, housing


def t1m(entry, t4_pay, rpp, dues, cpp_extra, expenses, legal, other_pay, tips, out,
        new_work_expenses=None, *, clergy_deduction=0, clergy_workplace=None):
    entry = entry or {}
    rows = {row: money(entry, key) for row, key in {
        4: "transportationAndStorage", 5: "travel", 6: "travelAccommodation", 7: "travelMeals",
        9: "temporaryAccommodation", 10: "temporaryMeals", 12: "leaseCancellation",
        13: "incidentalCosts", 14: "vacantHomeCosts", 16: "realEstateCommission",
        17: "sellingLegalFees", 18: "advertising", 19: "otherSellingCosts",
        21: "buyingLegalFees", 22: "transferTaxes", 25: "reimbursementNotInIncome"}.items()}
    if not any(rows.values()):
        return 0
    if not entry.get("meetsConditions"):
        raise Refusal("moving conditions")
    distance = Fraction(str(entry["oldHomeToNewWorkKm"])) - Fraction(str(entry["newHomeToNewWorkKm"]))
    if distance < 40:
        raise Refusal("moving distance")
    if (rows[21] or rows[22]) and not entry.get("soldOldHomeBecauseOfMove"):
        raise Refusal("moving purchase costs")
    rows[14] = min(rows[14], LIMITS["moving_vacant_home"])
    for row, start in ((8, 5), (11, 9), (15, 12), (20, 16), (23, 21)):
        rows[row] = sum(rows[number] for number in range(start, row))
    rows[24] = sum(rows[row] for row in (4, 8, 11, 15, 20, 23))
    rows[26] = positive(rows[24] - rows[25])
    pay = money(entry, "newWorkIncome")
    deductions = money(entry, "newWorkDeductions")
    if pay > t4_pay or deductions > rpp + dues:
        raise Refusal("moving income or deductions")
    if money(entry, "newWorkExpenses") > expenses:
        raise Refusal("moving workplace expenses")
    if money(entry, "newWorkTips") > tips:
        raise Refusal("moving workplace tips")
    # T1-M page 2 subtracts the share of T1 line 23100 for the new workplace.
    share = None if clergy_workplace is None else cents(clergy_workplace)
    if not pay:
        workplace_clergy = 0
    elif pay == t4_pay:
        workplace_clergy = clergy_deduction
    elif share is None and clergy_deduction:
        raise Refusal("clergy moving allocation")
    else:
        workplace_clergy = share or 0
    if workplace_clergy > clergy_deduction or (share is not None and share != workplace_clergy):
        raise Refusal("clergy workplace deduction exceeds claim")
    net_pay = pay - deductions - workplace_clergy
    if pay:
        # The optional witness supplies an exact expense share. Any CPP
        # allocation on split wages still follows the public facts.
        if new_work_expenses is not None:
            expense_low = expense_high = new_work_expenses
        elif entry.get("newWorkExpenses") is not None:
            expense_low = expense_high = money(entry, "newWorkExpenses")
        else:
            expense_high = expenses
            expense_low = expenses - legal if pay == t4_pay and not other_pay else 0
        cpp_low = cpp_extra if pay == t4_pay else 0
        upper = net_pay - cpp_low - expense_low
        net_pay -= cpp_extra + expense_high
        if upper < 0:
            raise Refusal("moving negative net income")
        if net_pay != upper and (net_pay < 0 or min(net_pay, rows[26]) != min(upper, rows[26])):
            raise Refusal("moving deduction allocation")
    if net_pay < 0:
        raise Refusal("moving negative net income")
    claim = min(rows[26], net_pay)
    rows.update({27: rows[26], 28: net_pay, 29: claim, 30: rows[26] - claim})
    out.rows("T1-M", rows)
    return claim


def net_rrsp(data, out):
    entry = data.get("rrsp") or {}
    repayment = data.get("rrspRepayments") or {}
    unused, current, next_year, limit = (money(entry, key) for key in (
        "unusedContributions", "contributionsMar4ToDec31of2025", "contributionsJan1ToMar2of2026",
        "deductionLimit"))
    required_hbp, hbp, required_llp, llp = (money(repayment, key) for key in (
        "hbpRequired", "hbpDesignated", "llpRequired", "llpDesignated"))
    total = unused + current + next_year
    available = total - hbp - llp
    cap = min(available, limit)
    deduction = cents(entry["amountToDeduct"]) if entry.get("amountToDeduct") is not None else cap
    if deduction > cap or available < 0:
        raise Refusal("RRSP deduction or repayment")
    if total != deduction or hbp or llp:
        for part, rows in {
            "A": {1: unused, 2: current, 3: next_year, 4: current + next_year, 5: total},
            "B": {6: total, "24600": hbp, "24620": llp, 9: hbp + llp, 10: available},
            "C": {11: limit, 12: 0, 13: limit, 14: available, 15: 0, 16: available, 17: cap,
                  18: deduction, 19: deduction, 20: deduction},
            "D": {21: available, 22: deduction, 23: available - deduction},
        }.items():
            out.rows("S7", rows, f"Part {part}")
    return deduction, positive(required_hbp - hbp) + positive(required_llp - llp)


RRSP_BOXES = ("box16", "box22", "box25", "box26", "box27", "box28", "box30")
RENTAL_EXPENSES = {
    "advertising": 8521, "insurance": 8690, "interestAndBankCharges": 8710,
    "office": 8810, "professionalFees": 8860, "management": 8871, "repairs": 8960,
    "salaries": 9060, "propertyTaxes": 9180, "travel": 9200, "utilities": 9220, "other": 9270,
}


def rrsp_withdrawals(slips, out):
    if any(slip.get("hasOtherAmounts") for slip in slips):
        raise Refusal("T4RSP stopping boxes")
    if any(money(slip, *RRSP_BOXES[:-1]) and not slip.get("meetsConditions") for slip in slips):
        raise Refusal("T4RSP conditions")
    # T4RSP p. 2 and Schedule 7 Part E rows 24 and 26.
    hbp, llp = (boxes(slips, field) for field in ("box27", "box25"))
    hbp_limit, llp_limit = LIMITS["rrsp_withdrawal_limits"]
    if hbp > hbp_limit:
        raise Refusal("HBP withdrawal limit")
    if llp > llp_limit:
        raise Refusal("LLP withdrawal limit")
    if hbp or llp:
        out.rows("S7", {24700: hbp, 26300: llp}, "Part E")
    return boxes(slips, "box16", "box22", "box26", "box28"), boxes(slips, "box30")


def t2205(data, out):
    """Relevant slip amounts become rows 1 and 13, never the tax withheld."""
    rsps = [slip for slip in data.get("t4rspSlips") or () if slip.get("spousal")]
    rifs = [slip for slip in data.get("t4rifSlips") or () if slip.get("spousal")]
    if any(money(slip, "box20", "box26") for slip in rsps) or any(money(slip, "box20") for slip in rifs):
        raise Refusal("spousal plan income")
    for slip in rifs:
        if "box24" not in slip:
            raise Refusal("spousal RRIF missing excess")
        if not 0 <= money(slip, "box24") <= money(slip, "box16"):
            raise Refusal("spousal RRIF excess")
    rrsp, excess = boxes(rsps, "box22"), boxes(rifs, "box24")
    entry = data.get("spousalPlan") or {}
    copied = (money(entry, "line10"), money(entry, "line21"))
    received = entry.get("received")
    partnered = data.get("partner") is not None
    needs_received = partnered and bool(rrsp or excess)
    if not partnered and any(copied):
        raise Refusal("spousal plan without partner")
    if needs_received and received is None:
        raise Refusal("spousal contributions needed")
    years = {year: money(received, f"contributions{year}") for year in (2023, 2024, 2025)}
    contributed = sum(years.values())
    if (needs_received and contributed or any(copied)) and not entry.get("meetsConditions"):
        raise Refusal("spousal plan conditions")
    if not needs_received or not contributed:
        return (0, 0), copied
    prior = received.get("prior")
    used = 0
    if prior is not None:
        balances = years | {year: money(prior, f"available{year}") for year in (2021, 2022)}
        for year in (2023, 2024):
            assigned = money(prior, f"attributed{year}")
            for source in range(year - 2, year + 1):
                consumed = min(balances[source], assigned)
                balances[source] -= consumed
                assigned -= consumed
                if source >= 2023:
                    used += consumed
            if assigned:
                raise Refusal(f"spousal prior attribution {year}")
    room = contributed - used
    moved_rrsp = min(rrsp, room)
    moved_rrif = min(excess, room - moved_rrsp)
    if rrsp:
        out.rows("T2205", {1: rrsp, 3: rrsp, 5: rrsp, 6: contributed, 8: room, 9: rrsp,
                          10: moved_rrsp, 11: rrsp - moved_rrsp, **({7: used} if prior is not None else {})})
    if excess:
        full_rrif = boxes(rifs, "box16")
        remaining = room - moved_rrsp
        out.rows("T2205", {13: excess, 15: excess, 16: excess, 17: contributed, 19: remaining, 20: full_rrif,
                          21: moved_rrif, 22: full_rrif - moved_rrif,
                          **({18: used + moved_rrsp} if rrsp or prior is not None else {})})
    split = data.get("pensionSplit") or {}
    if (moved_rrif and data.get("birthYear", 1990) <= 1960 and split.get("role") == "transferring"
            and money(split, "splitAmount") and any(money(slip, "box24") and money(slip, "box28") for slip in rifs)):
        raise Refusal("spousal RRIF split withholding")
    return (moved_rrsp, moved_rrif), copied


RENTAL_BUILDINGS = {"1", "3", "6"}


class RentalClassSale(NamedTuple):
    group: int
    capped: int
    land_proceeds: int
    recapture: int
    terminal: int
    calculation_a: dict


class RentalSales(NamedTuple):
    classes: dict
    proceeds: int
    gain: int
    short_housing: bool | None
    events: set


def calculation_a(price, land_price, land_basis, attributed_ucc, capital_cost):
    """T4002 and T4036 Calculation A, with no earlier related land gains."""
    combined_price = price + land_price
    land_retained = min(land_price, land_basis)
    against_building = positive(combined_price - land_retained)
    recoverable_ucc = min(attributed_ucc, capital_cost)
    candidate = max(price, recoverable_ucc)
    deemed_building = min(against_building, candidate)
    return {1: price, 2: land_price, 3: combined_price, 4: land_basis, 5: 0, 6: land_basis,
            7: land_retained, 8: against_building, 9: attributed_ucc, 10: capital_cost, 11: recoverable_ucc,
            12: candidate, 13: deemed_building, 14: combined_price, 15: deemed_building,
            16: combined_price - deemed_building}


def rental_dispositions(entry):
    """Allocate each sale to Schedule 3 and to the seller's UCC pool."""
    handled = {}
    proceeds, gains, short_housing, events = 0, 0, None, set()
    if not entry or not entry.get("cca"):
        return RentalSales(handled, proceeds, gains, short_housing, events)
    groups = len(rental_groups(entry))
    for index, row in enumerate(entry["cca"].get("classes", [])):
        if not (sales := row.get("dispositions")):
            continue
        supplied_group = row.get("rentalGroup")
        group = 1 if supplied_group is None else supplied_group
        if (groups > 1) != (supplied_group is not None) or not 1 <= group <= groups:
            raise Refusal("rental sale group")
        retained = row.get("hasPropertyAtYearEnd")
        if retained is None:
            raise Refusal("rental sale property left")
        building = row["class"] in RENTAL_BUILDINGS
        if building and len(sales) != 1:
            raise Refusal("rental sale multiple pooled buildings")
        balance_before = money(row, "openingUcc", "additions")
        class_cost = money(row, "classCapitalCost")
        capped, land_proceeds, calculation = 0, 0, {}
        for sale in sales:
            if not sale.get("meetsConditions"):
                raise Refusal("rental sale conditions")
            capital_cost, price, fees = (money(sale, key) for key in ("capitalCost", "proceeds", "sellingExpenses"))
            if building:
                land = sale.get("land")
                if land is None:
                    raise Refusal("rental sale land")
                land_basis, land_price, land_fees = (money(land, key) for key in ("adjustedCostBase", "proceeds", "sellingExpenses"))
                if retained and not class_cost:
                    raise Refusal("rental sale pooled cost")
                attributed_ucc = times(balance_before, capital_cost, class_cost) if retained else balance_before
                if price < min(capital_cost, attributed_ucc):
                    calculation = calculation_a(price, land_price, land_basis, attributed_ucc, capital_cost)
                    price, land_price = calculation[13], calculation[16]
                land_proceeds += land_price
                gains += land_price - land_fees - land_basis
            # Calculation A allocates the gross proceeds. T776 Areas D/E
            # take sale costs off those proceeds before applying the CCA cap.
            if fees > price:
                raise Refusal("rental sale selling costs")
            if sale.get("housingUnit"):
                short_housing = bool(short_housing)
                if sale["yearAcquired"] >= 2024:
                    held = sale.get("held365Days")
                    if held is None or held and sale["yearAcquired"] == 2025:
                        raise Refusal("rental sale holding period")
                    if not held:
                        if not sale.get("lifeEvents"):
                            raise Refusal("rental sale flipped property")
                        short_housing = True
                        events.update(sale["lifeEvents"])
            net_price = price - fees
            capped += min(capital_cost, net_price)
            gains += positive(net_price - capital_cost)
            proceeds += price
        proceeds += land_proceeds
        balance = balance_before - capped
        handled[index] = RentalClassSale(group, capped, land_proceeds, positive(-balance),
                                         positive(balance) if not retained else 0, calculation)
    return RentalSales(handled, proceeds, gains, short_housing, events)


def rental_cca(entry, net_rent, out, rental_sales):
    """Reserve chosen T776 column 21 claims before sharing the rental limit."""
    classes = []
    land = money(entry, "landAdditions")
    for index, row in enumerate((entry or {}).get("classes", [])):
        opening, additions = (money(row, key) for key in ("openingUcc", "additions"))
        sale = rental_sales.classes.get(index)
        if opening or additions or money(row, "claim") or sale:
            classes.append((row, opening, additions, sale))
    if not (classes or land):
        return 0
    if not entry.get("meetsConditions"):
        if not land and all(row.get("claim") is not None and not money(row, "claim") and not sale
                            for row, _, _, sale in classes):
            return 0
        raise Refusal("rental CCA conditions")
    limit = positive(net_rent)
    available = limit - sum(money(row, "claim") for row, _, _, _ in classes)
    if available < 0:
        raise Refusal("rental CCA exceeds net rent")
    buildings, equipment, total_claim = 0, 0, 0
    sale_totals = {}
    class_counts = {}
    for row, opening, additions, sale in classes:
        number = row["class"]
        capped = sale.capped if sale else 0
        closed_with_adjustment = sale and (sale.recapture or sale.terminal)
        columns = cca_columns(opening, additions, 365, LIMITS["rental_cca"][number], dispositions=capped)
        maximum = 0 if closed_with_adjustment else columns[3]
        if row.get("claim") is None:
            claimed = min(maximum, available)
            available -= claimed
        else:
            claimed = money(row, "claim")
            if claimed > maximum:
                raise Refusal("rental CCA exceeds class maximum")
        ordinal = class_counts.get(number, 0) + 1
        class_counts[number] = ordinal
        suffix = f"Class {number}" + (f", building {ordinal}" if ordinal > 1 else "")
        part = f"Area A, {suffix}"
        if closed_with_adjustment:
            out.rows("T776", {2: opening, **({3: additions} if additions else {}), 5: capped, 7: columns[0], 21: 0, 23: 0, 24: 0}, part)
        else:
            write_cca_class("T776", part, opening, additions, columns, claimed, out)
            if sale:
                out.rows("T776", {5: capped, **({14: capped, 16: capped, 18: 0} if additions else {})}, part)
        if sale:
            area, line = ("Area E", 9928) if number in RENTAL_BUILDINGS else ("Area D", 9926)
            out.rows("T776", {3: capped, 5: capped}, f"{area}, {suffix}")
            sale_totals[area, line] = sale_totals.get((area, line), 0) + capped
            if number in RENTAL_BUILDINGS:
                sale_totals["Area F", 9924] = sale_totals.get(("Area F", 9924), 0) + sale.land_proceeds
            if sale.calculation_a:
                out.rows("T776", sale.calculation_a, f"Calculation A, {suffix}")
        if number in RENTAL_BUILDINGS:
            buildings += additions
        else:
            equipment += additions
        total_claim += claimed
    for part, line, amount in (("Area B", 9925, equipment), ("Area C", 9927, buildings), ("Area F", 9923, land)):
        if amount:
            out.rows("T776", {line: amount}, part)
    for (part, line), amount in sale_totals.items():
        out.rows("T776", {line: amount}, part)
    if classes:
        out.rows("T776", {"ii": total_claim}, "Area A")
    return total_claim


def rental_groups(entry):
    return (entry, *(entry.get("additionalProperties") or ())) if entry else ()


def rental_ownership(entry):
    text = entry.get("ownershipPercent")
    if text is None:
        return Fraction(1)
    if not isinstance(text, str) or not fullmatch(r"[0-9]+(?:\.[0-9]{1,6})?", text):
        raise Refusal("rental ownership percentage")
    share = Fraction(text) / 100
    if not 0 < share <= 1:
        raise Refusal("rental ownership percentage")
    return share


def rental_property_rows(entry):
    rents, other, personal = (money(entry, field) for field in
                              ("grossRents", "otherIncome", "personalPortion"))
    expenses = {line: money((entry or {}).get("expenses"), name)
                for name, line in RENTAL_EXPENSES.items()}
    total = sum(expenses.values())
    if personal > total:
        raise Refusal("rental personal portion")
    share = rental_ownership(entry)
    separate = money(entry, "coOwnerExpenses")
    if (share < 1 and entry.get("coOwnerExpenses") is None) or (share == 1 and separate) or separate < 0:
        raise Refusal("rental co-owner expenses")
    # T776 Parts 3–4. Apply the ownership fraction to signed 9369
    # only after taking out the whole property's personal-use costs.
    gross, deductible = rents + other, total - personal
    net = gross - deductible
    owner_net = rounded(net * share)
    after_costs = owner_net - separate
    rows = {8141: rents, 8230: other, 8299: gross, **expenses, "A": total,
            9949: personal, 1: deductible, 9369: net, 3: after_costs, 4: after_costs, 5: after_costs}
    if share < 1:
        rows.update({2: owner_net, 9945: separate})
    return rows


def t776(entry, out, cca_enabled, exceptions, rental_sales, *, partnership_net=0, partnership_charges=0):
    if exceptions:
        raise Refusal("rental exceptions")
    groups = rental_groups(entry)
    if not groups:
        return 0, 0, 0
    properties = [rental_property_rows(group) for group in groups]
    cca_entry = (entry or {}).get("cca") if cca_enabled else None
    if not (rental_sales.classes or any(rows[8299] or rows["A"] or rows.get(9945) for rows in properties)
            or money(cca_entry, "landAdditions") or any(
            money(row, "openingUcc", "additions", "claim") for row in (cca_entry or {}).get("classes", []))):
        return 0, 0, 0
    if not all(group.get("meetsConditions") for group in groups):
        raise Refusal("rental conditions")
    for sale in rental_sales.classes.values():
        rows = properties[sale.group - 1]
        if sale.recapture:
            rows[9947] = rows.get(9947, 0) + sale.recapture
            rows[4] += sale.recapture
        if sale.terminal:
            rows[9948] = rows.get(9948, 0) + sale.terminal
        rows[5] = rows[4] - rows.get(9948, 0)
    gross = sum(rows[8299] for rows in properties)
    net = sum(rows[5] for rows in properties)
    if len(properties) > 1:
        for index, rows in enumerate(properties, 1):
            out.rows("T776", rows, f"Rental {index}")
    # The CCA section already holds the owner's portion. The total of
    # the amounts 5 is the cap, with each group's income or loss signed.
    combined_net = net + partnership_net
    cca = rental_cca(cca_entry, combined_net, out, rental_sales) if cca_entry else 0
    if cca and partnership_charges and cca > positive(combined_net - partnership_charges):
        raise Refusal("T5013 rental CCA charges")
    rows = (properties[0] if len(properties) == 1 else {8299: gross, 5: net}) | {6: net - cca, 9946: net - cca}
    if cca or rental_sales.classes:
        rows[9936] = cca
    out.rows("T776", rows)
    return gross, net - cca, cca


def noncapital_loss(t1):
    # T1A Part 2 puts each source on the income or loss side, then adds
    # the distinct deductions at E. Line 14700 income and line 25000 cancel.
    sources = (t1[10100] + t1[10400] - t1[20700] - t1[21200] - t1[22900] - t1[23100],
               t1[12000] + t1[12100] - t1[22100], t1.get(12200, 0), t1[12600], t1[12700], t1[14700],
               *(t1[line] for line in (13500, 13700, 13900, 14100)),
               sum(t1[line] for line in (11300, 11400, 11500, 11600, 11900, 12500, 12800, 12900, 12905,
                                         12906, 13000, 13010)))
    income = sum(map(positive, sources))
    losses = (sum(positive(-source) for source in sources) + sum(t1[line] for line in (24400, 24900, 25000))
              + sum(t1.get(line, 0) for line in (21700, 25300, 25400, 25600)))
    deductions = sum(t1[line] for line in (20800, 20805, 21000, 21400, 21500, 21900, 22000, 22200, 22215, 23200, 23500))
    return positive(losses - positive(income - deductions))


def fhsa_withdrawals(data, out):
    if (data.get("questions") or {}).get("fhsaActivity"):
        raise Refusal("FHSA activity")
    entry = data.get("fhsa") or {}
    withdrawal = entry.get("withdrawals") or {}
    slips = withdrawal.get("slips") or []
    if any(money(slip, field) for slip in slips for field in ("box24", "box32", "box34", "box36", "box38")):
        raise Refusal("FHSA withdrawal boxes")
    qualifying = boxes(slips, "box20")
    if qualifying:
        out.rows("Schedule 15", {68960: qualifying}, "Step 4")
    return boxes(slips, "box22", "box26"), sum(positive(money(slip, "box28")) for slip in slips), boxes(slips, "box30")


def disability_supports(entry, earned, net_without_claim, out):
    paid, reimbursed = (money(entry, field) for field in ("paid", "reimbursed"))
    balance = paid - reimbursed
    if balance < 0:
        raise Refusal("disability supports reimbursement")
    if not balance:
        return 0
    if not entry.get("meetsConditions"):
        raise Refusal("disability supports conditions")
    weeks = entry["schoolWeeks"]
    addition = 0
    rows = {1: paid, 2: reimbursed, 3: balance, 4: earned}
    if weeks:
        excess = positive(net_without_claim - earned)
        weekly, annual = LIMITS["disability_supports"]
        school_limit = weeks * weekly
        addition = min(excess, school_limit, annual)
        rows.update({5: net_without_claim, 6: earned, 7: excess, 8: weeks, 9: school_limit})
    limit = earned + addition
    if entry.get("otherEarnedIncome") and balance > limit:
        raise Refusal("disability supports other income")
    claim = min(balance, limit)
    out.rows("T929", rows | {10: addition, 11: limit, 12: claim})
    return claim


def assistance_payment_parts(data):
    """Return each spouse's (retained, shared) cents from the dated payment records."""
    entry = data["socialAssistance"]
    own_boxes = [money(slip, "box11") for slip in data.get("t5007Slips") or () if money(slip, "box11") > 0]
    own = entry["own"]
    partner = entry["partner"]
    return tuple(
        (sum(total - money(item, "exempt", "together") for total, item in payments),
         sum(money(item, "together") for _, item in payments))
        for payments in (list(zip(own_boxes, own, strict=True)),
                         [(money(item, "box11"), item) for item in partner])
    )


def assistance_assignment(parts, own_comparison, other_comparison):
    """T5007 page 2. Keep each person's earlier amounts and split a tie by slip name."""
    (own_retained, own_shared), (other_retained, other_shared) = parts
    if own_comparison == other_comparison:
        return own_retained + own_shared, other_retained + other_shared
    together = own_shared + other_shared
    if own_comparison > other_comparison:
        return own_retained + together, other_retained
    return own_retained, other_retained + together


def fhsa_deduction(data, out):
    entry = data.get("fhsa")
    if not entry:
        return 0
    contributions = money(entry, "contributions2025")
    statement = entry.get("statement") or {}
    carry, lifetime, unused, prior_limits, variable_b = (money(statement, key) for key in
                                ("carryforward2025", "deductionsPriorYears", "unusedContributions",
                                 "annualLimitsPriorYears", "variableB2024"))
    annual_initial, lifetime_limit = LIMITS["fhsa"]
    withdrawal = entry.get("withdrawals") or {}
    slips = withdrawal.get("slips") or []
    active = (entry.get("openedFirstIn2025") or contributions or money(entry, "amountToDeduct")
              or any(money(statement, field) for field in statement)
              or withdrawal.get("firstQualifyingIn2024") or withdrawal.get("priorTaxableWithdrawal")
              or any(money(slip, field) for slip in slips for field in slip))
    if data.get("birthYear", 1990) > 2007 and active:
        raise Refusal("FHSA under 18")
    if data.get("birthYear", 1990) < 1954 and active:
        raise Refusal("FHSA participation ended")
    prior_taxable = withdrawal.get("priorTaxableWithdrawal")
    if variable_b and not prior_taxable:
        raise Refusal("FHSA variable B")
    if not (contributions or unused):
        if money(entry, "amountToDeduct"):
            raise Refusal("FHSA deduction exceeds limit")
        return 0
    room = money(statement, "participationRoom2025") if prior_taxable else annual_initial + carry
    after = money(withdrawal, "contributionsAfterFirstQualifying")
    before = contributions - after
    if before < 0 or (withdrawal.get("firstQualifyingIn2024") and before):
        raise Refusal("FHSA after qualifying")
    context = {}
    for line, key in ((7, "contributions2024"), (8, "contributionsBeforeFirstQualifying2024")):
        if key in statement:
            context[line] = money(statement, key)
    last_year_after = context.get(7, 0) - context.get(8, context.get(7, 0))
    annual = min(before + variable_b, annual_initial + carry)
    cumulative_room = annual + prior_limits - lifetime
    lifetime_room = lifetime_limit - lifetime
    limit = min(before + unused, cumulative_room, lifetime_room)
    claim = cents(entry["amountToDeduct"]) if entry.get("amountToDeduct") is not None else limit
    if contributions - boxes(slips, "box22") > room:
        raise Refusal("FHSA excess")
    if claim > limit:
        raise Refusal("FHSA deduction exceeds limit")
    out.rows("Schedule 15", {**context, 3: before, 4: variable_b, 5: before + variable_b,
                             9: last_year_after, 10: after, 11: last_year_after + after, 12: 0,
                             13: before + variable_b, 14: annual_initial, 15: carry, 16: annual_initial + carry,
                             17: 0, 19: 0, 20: 0, 22: 0, 23: 0, 24: 0, 25: 0, 26: 0, 27: 0,
                             28: 0, 29: 0, 33: 0, 34: 0, 35: 0, 36: 0, 37: annual_initial + carry,
                             38: 0, 39: annual_initial + carry, 40: annual, "68935": contributions, "68940": after,
                             **{field: 0 for field in ("68945", "68950", "68955")}}, "Step 2")
    out.rows("Schedule 15", {41: annual, 42: prior_limits, 43: annual + prior_limits, 44: lifetime,
                             45: cumulative_room, 46: lifetime_limit, 47: lifetime,
                             48: lifetime_limit - lifetime, 49: 0, 50: lifetime_limit - lifetime,
                             51: min(cumulative_room, lifetime_room),
                             52: unused, 53: before, 54: unused + before, 55: 0,
                             56: unused + before, 57: claim, 58: unused + before - claim},
             "Step 3")
    return claim


def brackets(taxable, out, form, start, table):
    floor, rate, base = next(row for row in reversed(table) if taxable > row[0] or row[0] == 0)
    excess = taxable - floor
    slice_tax = times(excess, rate, 1000)
    tax = base + slice_tax
    amounts = [taxable, floor, excess, None, slice_tax, base, tax]
    out.rows(form, {row: amount for row, amount in enumerate(amounts, start) if amount is not None})
    return tax


def basic_personal(net, out):
    minimum, extra, start, end = LIMITS["bpa"]
    ratio = Fraction(positive(min(net, end) - start), end - start)
    reduction = rounded(extra * ratio)
    bpa = minimum + extra - reduction
    if start < net < end:
        out.worksheet("30000", {1: minimum, 2: extra, 3: net, 4: start, 5: net - start,
                               6: end - start, 7: ratio, 8: extra, 9: reduction,
                               10: extra - reduction, 11: bpa})
    return bpa


def schedule_11(entry, taxable, fed_tax, fed_before, sk_tax, sk_before, out):
    if not entry:
        return 0, 0, 0
    canadian, foreign, old_fed, old_sk, training_limit, training, transfer = (
        money(entry, field) for field in ("canadianFees", "foreignFees", "unusedFederal",
        "unusedSaskatchewan", "trainingCreditLimit", "trainingCreditClaimed", "transferredOut"))
    half = times(canadian, 50)
    if training > min(training_limit, half):
        raise Refusal("training credit limit")
    after_training = canadian - training
    current = after_training + foreign
    fed_basis = taxable if taxable <= LIMITS["federal_brackets"][1][0] else times(fed_tax, 1000, 145)
    fed_room = positive(fed_basis - fed_before)
    old_used = min(old_fed, fed_room)
    current_room = fed_room - old_used
    current_used = min(current, current_room)
    used = old_used + current_used
    carrying = old_fed + current - used
    transfer_cap = min(current, LIMITS["federal_tuition_transfer_cap"])
    available = positive(transfer_cap - current_used)
    if transfer > available:
        raise Refusal("tuition transfer limit")
    sk_basis = taxable if taxable <= LIMITS["sk_brackets"][1][0] else times(sk_tax, 1000, 105)
    sk_room = positive(sk_basis - sk_before)
    sk_used = min(old_sk, sk_room)
    out.rows("Schedule 11", {"32000": canadian, 2: half, 3: training_limit, 4: min(training_limit, half),
                             5: training, 6: after_training, "32001": foreign, 8: current, 9: old_fed,
                             10: old_fed + current, 11: fed_basis, 12: fed_before, 13: fed_room,
                             14: old_used, 15: current_room, 16: current_used, 17: used,
                             "32005": int(bool(entry.get("disabilityOrImpairment"))),
                             "32010": entry.get("monthsPartTime", 0),
                             "32020": entry.get("monthsFullTime", 0),
                             18: old_fed + current, 19: used, 20: carrying, 21: transfer_cap,
                             22: current_used, 23: available, "32700": transfer, 25: carrying - transfer})
    if entry:
        out.rows("Schedule SK(S11)", {1: old_sk, 2: sk_basis, 3: sk_before, 4: sk_room, 5: sk_used,
                                       6: old_sk, 7: sk_used, 8: old_sk - sk_used})
    return used, sk_used, training


def schedule_9(entry, payroll_gifts, net, taxable, out):
    entry = entry or {}
    charity = money(entry, "charities") + payroll_gifts
    government, universities, foreign, special, old_eco = (money(entry, key) for key in
        ("governments", "foreignUniversities", "unitedNationsAndForeignCharities",
         "ecologicalAndCultural", "ecologicalFeb2014To2015"))
    submitted = charity + government + universities + foreign
    if not (submitted or special):
        return 0, 0, 0, 0
    limit = times(net, 75)
    regular = min(limit, submitted)
    claimed = regular + special
    first = min(claimed, 20000)
    excess = claimed - first
    at_high_rate = min(positive(excess - old_eco), positive(taxable - LIMITS["bpa"][3]))
    at_middle_rate = excess - at_high_rate
    high_credit, middle_credit, first_credit = (times(at_high_rate, 33), times(at_middle_rate, 29),
                                                times(first, 145, 1000))
    federal = high_credit + middle_credit + first_credit
    out.rows("Schedule 9", {1: charity, "32900": government, "33300": universities, "33400": foreign,
                            5: submitted, "A": net, 6: limit, "33700": 0, "33900": 0, "D": 0,
                            7: 0, 8: limit, 9: limit, "34000": regular, "34200": special,
                            12: claimed, 13: first, 14: excess, "34210": old_eco,
                            16: positive(excess - old_eco), 17: taxable, 18: LIMITS["bpa"][3],
                            19: positive(taxable - LIMITS["bpa"][3]), "E": excess, "F": at_high_rate,
                            "G": at_middle_rate, "H": first, 20: high_credit, 21: middle_credit,
                            22: first_credit, 23: federal})
    return federal, first_credit, times(first, 105, 1000), times(excess, 145, 1000)


def political(amount, out, federal):
    if amount >= 127500 if federal else amount > 127500:
        return 65000
    if amount > 75000:
        threshold, rate, base = 75000, 3333, 47500
    elif amount > 40000:
        threshold, rate, base = 40000, 5000, 30000
    else:
        threshold, rate, base = 0, 7500, 0
    increment = times(amount - threshold, rate, 10000)
    if amount:
        out.worksheet("41000" if federal else "73", {1: amount, 2: threshold,
                      3: amount - threshold, 5: increment, 6: base, 7: increment + base},
                      "5000-D1" if federal else "5008-D")
    return increment + base


def check_couple_cwb(data, enabled):
    entry = data.get("canadaWorkersBenefit") or {}
    partner_cwb = entry.get("partner")
    if not (data.get("partner") and (entry.get("claimBasic") or entry.get("claimDisabilitySupplement"))):
        return
    if not enabled:
        raise Refusal("couple CWB unavailable")
    if partner_cwb is None:
        raise Refusal("missing CWB partner details")
    questions = data.get("questions") or {}
    for field, reason in (("cwbPartnerDied", "CWB partner death"),
                          ("cwbPartnerExemptIncome", "CWB partner exempt income"),
                          ("cwbBox10Choice", "couple RC210 allocation")):
        if questions.get(field):
            raise Refusal(reason)
    # A no to the box 10 question means the partner claims the basic
    # amount. Schedule 6 page 1 requires that they qualify and work.
    if (not entry.get("claimBasic") and (money(entry, "advancedBasic") or money(partner_cwb, "advancedBasic"))
            and not (partner_cwb.get("isEligibleSpouse") and money(partner_cwb, "workingIncome"))):
        raise Refusal("couple RC210 claimant conflict")


def schedule_6(data, pay, scholarship, business, net, out, *, family_cwb=True, exempt=0):
    entry = data.get("canadaWorkersBenefit")
    if not entry:
        return 0, 0
    basic = entry.get("claimBasic")
    disability = entry.get("claimDisabilitySupplement")
    partner = data.get("partner")
    partner_cwb = entry.get("partner")
    listed_children = bool(data.get("dependentChildren"))
    eligible_dependant = family_cwb and entry.get("hasEligibleDependant", False)
    eligible_spouse = (partner_cwb or {}).get("isEligibleSpouse")
    if eligible_dependant and not listed_children:
        raise Refusal("CWB eligible dependant missing")
    if family_cwb and listed_children and (basic or disability) and "hasEligibleDependant" not in entry:
        raise Refusal("CWB eligible dependant answer missing")
    advanced_basic, advanced_disability = (money(entry, field) for field in
                                           ("advancedBasic", "advancedDisability"))
    advanced_partner = money(partner_cwb, "advancedBasic")
    if (basic or disability) and not (partner or family_cwb and listed_children) and data.get("birthYear", 1990) > 2006:
        raise Refusal("workers benefit under 19")
    if (basic or disability) and not entry.get("meetsConditions"):
        raise Refusal("workers benefit conditions")
    rows = {}
    if exempt and (basic or disability):
        include = entry.get("includeExemptIncome")
        if include is None:
            raise Refusal("CWB volunteer income choice")
        rows["38105"] = 1 if include else 2
        if include:
            rows.update({4: exempt, 8: exempt})
        else:
            exempt = 0
    else:
        exempt = 0
    working = pay + scholarship + positive(business) + exempt
    if partner and basic and not working:
        raise Refusal("CWB basic without personal work")
    main_base, main_max, main_threshold, dtc_base, dtc_max, dtc_threshold = LIMITS["cwb"]
    # Schedule 6 p. 3 skips the benefit calculation once net income equals
    # the printed cut-off. The previous cent can already round to zero.
    basic_cutoff, disability_cutoff = LIMITS["cwb_income_cutoffs"]
    if eligible_dependant or eligible_spouse:
        main_max, main_threshold, dtc_threshold, exemption_cap = LIMITS["cwb_family"]
        basic_cutoff, disability_cutoff, both_cutoff = LIMITS["cwb_family_cutoffs"]
    family_working = working
    rdsp_income = boxes(data.get("t4aSlips") or (), "box131")
    rdsp_repaid = money(data.get("rdspRepayment"), "amount")
    after_repayment = net + exempt + rdsp_repaid
    adjusted = own_adjusted = positive(after_repayment - rdsp_income)
    exemption = 0
    disability_rate = 150
    if (basic or disability) and eligible_spouse:
        partner_working = money(partner_cwb, "workingIncome")
        partner_net = money(partner, "netIncome")
        partner_income, partner_repaid = partner_rdsp(partner)
        if not partner_net and partner_repaid > partner_income:
            raise Refusal("partner RDSP workers benefit")
        partner_adjusted = positive(partner_net + partner_repaid - partner_income)
        if partner_cwb.get("hasDisabilityTaxCredit"):
            disability_rate = 75
            disability_cutoff = both_cutoff
        family_working += partner_working
        exemption = min(exemption_cap, working, adjusted) if working < partner_working else min(
            exemption_cap, partner_working, partner_adjusted)
        column = {"38108": partner_working, "38110": partner_adjusted}
        if partner_net:
            column.update({7: partner_net, 10: partner_net + partner_repaid})
        if partner_repaid:
            column[9] = partner_repaid
        if partner_income:
            column[11] = partner_income
        out.rows("Schedule 6", column, "Column 2")
        adjusted += partner_adjusted
        rows[14] = exemption
    family_net = adjusted - exemption
    full_time = (data.get("tuition") or {}).get("monthsFullTime", 0)
    if full_time >= 8 and (basic or disability) and not eligible_dependant:
        raise Refusal("workers benefit full-time student")
    basic_credit = disability_credit = 0
    if basic or disability:
        if family_cwb and "hasEligibleDependant" in entry:
            rows["38100"] = 1 if eligible_dependant else 2
        rows.update({1: pay, 2: scholarship, 3: positive(business), 5: working, 6: family_working,
                     7: net, 10: after_repayment, 12: own_adjusted, 13: adjusted, 15: family_net})
        if rdsp_repaid:
            rows[9] = rdsp_repaid
        if rdsp_income:
            rows[11] = rdsp_income
    if basic and working > 0 and family_working > main_base and family_net < basic_cutoff:
        phase_in = times(family_working - main_base, 27)
        phase_out = times(positive(family_net - main_threshold), 15)
        basic_credit = positive(min(phase_in, main_max) - phase_out)
        rows.update({16: family_working, 17: main_base, 18: family_working - main_base, 20: phase_in, 21: main_max,
                     22: min(phase_in, main_max), 23: family_net, 24: main_threshold,
                     25: positive(family_net - main_threshold), 27: phase_out, 28: basic_credit})
    if disability and working > dtc_base and family_net < disability_cutoff:
        phase_in = times(working - dtc_base, 27)
        phase_out = times(positive(family_net - dtc_threshold), disability_rate, 1000)
        disability_credit = positive(min(phase_in, dtc_max) - phase_out)
        rows.update({29: working, 30: dtc_base, 31: working - dtc_base, 33: phase_in,
                     34: min(phase_in, dtc_max), 35: family_net, 36: dtc_threshold,
                     37: positive(family_net - dtc_threshold), 39: phase_out, 40: disability_credit,
                     41: basic_credit, 42: basic_credit + disability_credit})
    credit = basic_credit + disability_credit
    if partner and not basic:
        # When the eligible spouse claims basic CWB, this filer's supplement
        # uses only box 11. Without either claim, line 43 is zero and which
        # return reports box 10 cannot affect line 41500.
        advance_on_basic = 0
    else:
        advance_on_basic = advanced_basic + advanced_partner
    advanced = min(credit, advance_on_basic + advanced_disability)
    if advanced_basic or advanced_disability or advanced_partner:
        rows.update({43: credit, "38122": advanced_disability, 48: advance_on_basic + advanced_disability,
                     49: advanced})
        if basic or not partner:
            rows.update({"38120": advanced_basic, 46: advance_on_basic})
        if partner and basic:
            rows["38121"] = advanced_partner
        if partner and disability and not basic:
            rows[46] = 0
    rows[49] = advanced
    out.rows("Schedule 6", rows)
    return basic_credit + disability_credit, advanced


def northern_residents(entry, t4, t4a, net, out):
    """T2222 (25), pages 7–8. The filer confirms dates, trip facts and allocations."""
    if not entry or not entry.get("qualifies"):
        return 0
    limits = LIMITS["northern_residents"]
    basic_days = [entry[key] for key in ("daysA", "daysB")]
    extra_days = [entry[key] for key in ("additionalDaysA", "additionalDaysB")]
    if sum(basic_days) > limits["days"] or any(extra > basic for basic, extra in zip(basic_days, extra_days)):
        raise Refusal("northern residence days")
    if any(extra_days) and not entry.get("additionalEligible"):
        raise Refusal("northern additional residence conditions")
    exempt_board = boxes(t4, "box31") + boxes(t4a, "box124")
    board = entry.get("board")
    board_a, board_b = (money(board, key) for key in ("zoneA", "zoneB"))
    if exempt_board and any(basic_days) and board is None:
        raise Refusal("northern board allocation missing")
    if board_a + board_b > exempt_board:
        raise Refusal("northern board allocation exceeds benefit")
    if any(amount and not days for amount, days in zip((board_a, board_b), basic_days)):
        raise Refusal("northern board without residency")

    # An unused Chart B row does not describe a trip being claimed.
    travellers = []
    for traveller in entry.get("travellers") or []:
        trips = [trip for trip in traveller["trips"] if money(trip, "amount", "expenses", "airfare")]
        if trips:
            travellers.append(traveller | {"trips": trips})
        elif traveller["othersUsedBenefit"] or traveller["othersNonMedicalTrips"] or money(traveller, "othersStandard"):
            raise Refusal("northern empty travel entry")
    if not any(basic_days) and not travellers:
        return 0
    travel = dict(A=0, B=0)
    benefit_claimed = 0
    people = set()
    if travellers and not entry.get("travelEligible"):
        raise Refusal("northern travel conditions")
    for number, traveller in enumerate(travellers, 1):
        person = traveller["person"]
        if person in people and person in ("you", "partner"):
            raise Refusal("northern duplicate traveller")
        people.add(person)
        trips = traveller["trips"]
        if sum(not trip["medical"] for trip in trips) + traveller["othersNonMedicalTrips"] > limits["other_trips"]:
            raise Refusal("northern nonmedical trips")
        if any(trip["medical"] for trip in trips) and not entry.get("noMedicalOverlap"):
            raise Refusal("northern medical expense overlap")

        allocated = boxes(trips, "amount")
        other_standard = money(traveller, "othersStandard")
        if traveller["method"] == "standard":
            if (allocated or other_standard) and traveller["othersUsedBenefit"]:
                raise Refusal("northern mixed travel methods")
            if allocated + other_standard > limits["standard"]:
                raise Refusal("northern standard amount limit")
            own_standard = allocated
        else:
            if other_standard:
                raise Refusal("northern mixed travel methods")
            if not entry.get("benefitsEligible"):
                raise Refusal("northern travel benefit conditions")
            benefit_claimed += allocated
            own_standard = 0
        out.rows("T2222", {"B1": own_standard, "B2": other_standard, "C": own_standard + other_standard},
                 f"Chart A - Individual {number}")
        for trip_number, trip in enumerate(trips, 1):
            zone = trip["zone"]
            columns = {column: money(trip, field) for column, field in ((3, "amount"), (4, "expenses"), (5, "airfare"))}
            allowed = min(columns.values())
            travel[zone] += allowed
            out.rows("T2222", columns | {zone: allowed}, f"Chart B - Individual {number} - Trip {trip_number}")
    # Box 33 and box 116 describe medical amounts already included in
    # box 32 and the travel part of 028. The trip confirmation covers where they go.
    if benefit_claimed > boxes(t4, "box32") + boxes(t4a, "box028"):
        raise Refusal("northern travel allocation exceeds benefit")
    # Form T2222 Step 3 reads the two Chart B totals. An active
    # residency-only claim carries a zero from each column.
    out.rows("T2222", travel, "Chart B")

    a_basic, b_basic = (days * limits[zone] for days, zone in zip(basic_days, "AB"))
    a_extra, b_extra = (days * limits[zone] for days, zone in zip(extra_days, "AB"))
    a_net = positive(a_basic + a_extra - board_a)
    b_net = positive(b_basic + b_extra - board_b)
    cap = times(positive(net), limits["residency_cap"])
    residency = min(a_net + b_net, cap)
    b_travel = times(travel["B"], limits["zone_b_travel"])
    travel_deduction = travel["A"] + b_travel
    deduction = residency + travel_deduction
    out.rows("T2222", {1: a_basic, 2: a_extra, 67490: a_basic + a_extra, 67507: board_a, 5: a_net,
                      6: b_basic, 7: b_extra, 67520: b_basic + b_extra, 67529: board_b, 10: b_net,
                      11: a_net + b_net, 12: cap, 13: residency, 67540: travel["A"], 67560: travel["B"],
                      15: b_travel, 16: travel_deduction, 17: residency, 18: travel_deduction, 19: deduction})
    return deduction


def security_options(data, t4, out):
    """T1212 rows 1–3 and the T4 amounts entering 24400, 24900 and T691."""
    for slip in t4:
        if money(slip, "box39", "box41", "box91", "box92") > money(slip, "box38", "box90"):
            raise Refusal("T4 option deduction exceeds benefit")
        if money(slip, "box43") > money(slip, "box14"):
            raise Refusal("T4 mission deduction exceeds pay")
    if (data.get("questions") or {}).get("securityOptions"):
        raise Refusal("security options outside scope")
    deferred = data.get("deferredSecurityOptions")
    opening = money(deferred, "openingBalance")
    released = money(deferred, "benefitsNoLongerDeferred")
    if released > opening:
        raise Refusal("T1212 benefits exceed opening balance")
    if opening and not deferred.get("meetsConditions"):
        raise Refusal("T1212 conditions")
    if opening:
        out.rows("T1212", {1: opening, 65210: released, 65220: opening - released})
    return released, times(released, 50), boxes(t4, "box39", "box91"), boxes(t4, "box41", "box92"), boxes(t4, "box43")


class PartnershipMinimumTax(NamedTuple):
    rental_cca: int = 0
    rental_charges: int = 0
    rental_gain: int = 0
    rental_gain_unknown: bool = False
    interest: int = 0
    financing: int = 0
    counsel: int = 0
    acquisition_excess: int | None = None
    unknown_boxes: tuple = ()


def t5013_minimum_tax(slips, *, has_own_rent=False):
    """T691 notes 1, 3, 6 and 11. Keep the upper-bound inputs unprinted."""
    depreciation = rental_gain = 0
    excess, unknown = None, set()
    charges = {"interest": 0, "financing": 0, "counsel": 0}
    rental_sources = has_own_rent or printed_box(slips, "box107", "box110", "box117") or bool(boxes(slips, "box220", "box212"))
    for slip in slips:
        has_rental = printed_box((slip,), "box107", "box110", "box117") or bool(money(slip, "box220", "box212"))
        depreciation += money(slip, "box220")
        if has_rental and money(slip, "box040") and slip.get("box220") is None:
            unknown.add("220")
            depreciation += money(slip, "box040")
        if money(slip, "box151"):
            portion = slip.get("rentalCapitalGain")
            if portion in (None, "unsure"):
                if rental_sources or portion == "unsure":
                    unknown.add("151")
            else:
                rental_gain += cents(portion)
        if other := money(slip, "box211"):
            kind = slip.get("box211Type")
            if kind not in charges:
                unknown.add("211")
                # Every supported kind adds the same half of the charge.
                kind = "interest"
            charges[kind] += other
        if slip.get("box215") is not None:
            acquisition = money(slip, "box215")
            income = slip.get("incomeForBox215")
            if income in (None, "unsure"):
                if acquisition:
                    unknown.add("215")
                income = None
            excess = (excess or 0) + positive(acquisition - cents(income))
    return PartnershipMinimumTax(depreciation, boxes(slips, "box212"), rental_gain, "151" in unknown,
        charges["interest"], charges["financing"], charges["counsel"], excess, tuple(sorted(unknown)))


def minimum_tax(unfloored_taxable, net_rent, rental_carrying, gross_gain, taxable_gain, dues, moving, self_cpp, enhanced_cpp,
                investment, employment, legal, dividends, other_dividends, credit_33800,
                donation_credit, fed_gross, fed_credits, fed_dividend_credit, fed_political, out, *,
                child_care=0, disability_deduction=0, fed_foreign=0, taxed_foreign_income=0, eligible_foreign_tax=0, foreign_gain_half=0,
                prior_loss=0, prior_loss_restriction=0, rental_depreciation=0, northern_deduction=0,
                listed_option_deduction=0, deferred_option_deduction=0, private_option_deduction=0, mission_deduction=0,
                commission_expenses=0, clergy_deduction=0, rental_sale_gain=0, capital_deduction=0,
                partnership=PartnershipMinimumTax()):
    # T691 row 5 names rental CCA and carrying charges. Positive CCA
    # requires nonnegative net rent, so the unknown charges then leave
    # row 7 at zero. With a loss, CCA is zero and the loss bounds row 7.
    carrying = positive(-net_rent) if rental_carrying is None else rental_carrying
    charges = rental_depreciation + carrying + partnership.rental_cca + partnership.rental_charges
    # T691 note 3 includes net taxable capital gains from the rental
    # dispositions themselves before flooring the rental result.
    before_charges = positive(net_rent + charges - partnership.rental_charges + times(
        positive(rental_sale_gain + partnership.rental_gain), LIMITS["capital_inclusion"]))
    if partnership.rental_gain_unknown:
        before_charges = 0
    rent_adjustment = positive(charges - before_charges)
    after_property = unfloored_taxable + rent_adjustment + (partnership.acquisition_excess or 0)
    # Part 1 restores the taxable-gain difference and one half of row 78.
    # Line 25300 is already in row 1. The regular and AMT deductions
    # agree for covered net capital losses, so row 42 is zero.
    gain_adjustment = gross_gain - taxable_gain if gross_gain > 0 else 0
    after_gains = after_property + gain_adjustment
    # Part 1 restores option deductions in full at rows 32 and 38.
    listed_and_deferred = listed_option_deduction + deferred_option_deduction
    after_listed_options = after_gains + listed_and_deferred
    interest, counsel = money(investment, "interestExpenses"), money(investment, "carryingCharges")
    allowable_prior_loss = prior_loss - prior_loss_restriction
    losses_dues_and_care = allowable_prior_loss + dues + child_care
    ordinary_deductions = (losses_dues_and_care + disability_deduction + moving + self_cpp + enhanced_cpp
                           + clergy_deduction + mission_deduction + northern_deduction)
    interest += partnership.interest
    counsel += partnership.counsel
    property_expenses = interest + counsel + partnership.financing
    employment_exclusions = legal + commission_expenses
    employment_addback = employment - employment_exclusions
    half_addback = times(ordinary_deductions + property_expenses + employment_addback, 50)
    after_restriction = after_listed_options + private_option_deduction + prior_loss_restriction
    before_dividends = after_restriction + half_addback
    other_adjustment = times(other_dividends, 130435, 1000000)
    eligible_adjustment = times(dividends - other_dividends, 275362, 1000000)
    total_dividends = other_adjustment + eligible_adjustment
    deduction_adjustment = times(capital_deduction, LIMITS["amt_capital_deduction_rate"])
    adjustments = total_dividends + deduction_adjustment
    adjusted_income = positive(before_dividends - adjustments)
    exemption, rate = LIMITS["amt"]
    over = positive(adjusted_income - exemption)
    gross_minimum = times(over, rate, 1000)
    half_credits = times(credit_33800, 50)
    donation_reduction = times(donation_credit, 80)
    minimum = positive(gross_minimum - half_credits - donation_reduction)
    normal_basic = fed_gross - fed_credits - fed_dividend_credit
    after_foreign_credit = positive(normal_basic - fed_foreign)
    normal_net = positive(after_foreign_credit - fed_political)
    _, _, income_rate, foreign_tax_rate = LIMITS["foreign_tax"]
    foreign_gain_addback = min(foreign_gain_half, gain_adjustment)
    amt_foreign_income = taxed_foreign_income + foreign_gain_addback
    amt_income_limit = times(amt_foreign_income, income_rate, 1000)
    amt_tax_limit = times(eligible_foreign_tax, foreign_tax_rate, 1000000)
    amt_foreign_limit = min(amt_income_limit, amt_tax_limit)
    special_foreign = max(fed_foreign, amt_foreign_limit)
    net_minimum = positive(minimum - special_foreign)
    difference = positive(net_minimum - normal_net)
    out.rows("T691", dict.fromkeys((2, 3, 4, 14, 16, 17, 18, 19,
            24, 25, 26, 31, 36, 37, 42, 45, 46, 47,
            57, 59, 60, 65, 66, 70, 72, 73, 74, 75, 87, 89, 90,
            91, 100, 101), 0), "Part 1")
    out.rows("T691", {1: unfloored_taxable, 5: charges, 6: before_charges, 7: rent_adjustment,
                       12: after_property, 13: after_property,
                       15: gross_gain, 20: gross_gain, 21: taxable_gain, 22: abs(gross_gain - taxable_gain),
                       23: gain_adjustment, 27: after_gains,
                       28: listed_option_deduction, 29: deferred_option_deduction, 30: listed_and_deferred,
                       32: listed_and_deferred, 33: after_listed_options, 34: after_listed_options,
                       35: private_option_deduction, 38: private_option_deduction,
                       41: prior_loss_restriction, 43: prior_loss_restriction, 44: after_restriction,
                       48: prior_loss, 49: prior_loss_restriction, 50: allowable_prior_loss,
                       51: dues, 52: child_care, 53: losses_dues_and_care, 54: losses_dues_and_care,
                       55: disability_deduction, 56: moving, 57: self_cpp, 58: enhanced_cpp,
                       60: clergy_deduction, 61: mission_deduction, 62: northern_deduction,
                       63: ordinary_deductions, 64: interest, 67: counsel, 68: property_expenses,
                       69: employment, 70: commission_expenses, 71: legal, 76: employment_exclusions,
                       77: employment_addback,
                       78: ordinary_deductions + property_expenses + employment_addback,
                       80: half_addback, 81: after_restriction, 82: before_dividends, 83: before_dividends,
                       "A": dividends, "B": other_dividends, "C": dividends - other_dividends,
                       84: other_adjustment, 85: eligible_adjustment, 86: total_dividends,
                       87: deduction_adjustment, 88: adjustments, 92: adjustments,
                       93: adjusted_income, 94: exemption,
                       95: over, 97: gross_minimum, 98: half_credits, 99: donation_reduction,
                       102: half_credits + donation_reduction, 103: minimum}, "Part 1")
    if partnership.acquisition_excess is not None:
        out.rows("T691", {10: partnership.acquisition_excess, 11: partnership.acquisition_excess}, "Part 1")
    if partnership.financing:
        out.rows("T691", {66: partnership.financing}, "Part 1")
    out.rows("T691", {1: fed_gross, 2: fed_credits, 3: fed_dividend_credit,
                       4: fed_credits + fed_dividend_credit, 5: normal_basic, 6: 0, 7: normal_basic}, "Part 2")
    out.rows("T691", {1: normal_basic, 4: 0, 5: 0, 6: normal_basic, 7: fed_foreign, 8: 0, 9: fed_foreign,
                       10: after_foreign_credit, 11: fed_political, 12: 0, 13: 0,
                       14: fed_political, 15: normal_net}, "Part 3")
    if eligible_foreign_tax:
        out.rows("T691", {2: taxed_foreign_income, 3: foreign_gain_addback,
                           4: amt_foreign_income, 6: amt_income_limit, 7: amt_tax_limit,
                           9: amt_tax_limit, 10: amt_foreign_limit, 11: special_foreign}, "Part 4")
    out.rows("T691", {1: minimum, 2: special_foreign, 3: net_minimum, 4: normal_net, 5: 0, 6: normal_net,
                       7: difference, 8: 0, 9: 0, 10: 0, 11: difference}, "Part 5")
    return difference


def minimum_tax_carryover(entry, basic_tax, political_credit, minimum, additional, owed, out):
    available, expiring, claimed = (money(entry, field) for field in ("available", "from2018", "claimed"))
    if expiring > available:
        raise Refusal("minimum tax 2018 balance")
    if claimed > available:
        raise Refusal("minimum tax carryover balance")
    if (available or claimed) and not entry.get("meetsConditions"):
        raise Refusal("minimum tax unconfirmed carryover")
    if owed and claimed:
        raise Refusal("minimum tax carryover in year owed")
    after_political = basic_tax - political_credit
    room = positive(after_political - minimum)
    if claimed > room:
        raise Refusal("minimum tax carryover above limit")
    remaining = available - claimed
    expired = positive(expiring - claimed)
    out.rows("T691", {1: available, 2: basic_tax, 4: basic_tax, 7: political_credit, 8: political_credit,
                       9: after_political, 10: minimum, 11: room, 12: claimed, 13: remaining,
                       14: additional, 15: remaining + additional, 16: expired, 17: remaining + additional - expired}, "Part 8")
    return claimed


def t691_settlement(out, carryover, federal_foreign, foreign_tax, political_credit, *, owed):
    basic = out["T691", "Part 2", "5"]
    minimum = out["T691", "Part 1", "103"]
    additional = special = provincial = 0
    if owed:
        if money(carryover, "claimed"):
            raise Refusal("minimum tax carryover in year owed")
        if basic < 0:
            raise Refusal("minimum tax negative basic")
        provincial = times(minimum - basic, 50)
        if minimum < basic:
            raise Refusal("minimum tax negative SK")
        federal = out["T691", "Part 5", "3"]
        special = out["T691", "Part 5", "2"]
        higher = max(basic, minimum)
        out.rows("T691", {1: basic, 3: basic, 4: minimum, 5: higher, 7: higher,
                           8: federal, 11: 0, 12: federal, 14: federal}, "Part 6")
        foreign_increment = positive(special - federal_foreign)
        eligible_foreign_tax = out.get(("T691", "Part 4", "9"), 0)
        foreign_part = times(foreign_increment, eligible_foreign_tax, foreign_tax) if foreign_tax else 0
        after_political = basic - political_credit
        reduction = after_political + foreign_part
        additional = positive(minimum - reduction)
        out.rows("T691", {1: minimum, 2: basic, 4: basic, 6: political_credit, 7: political_credit,
                           8: after_political, 9: special, 10: federal_foreign, 11: foreign_increment,
                           12: foreign_part, 13: reduction, 14: additional}, "Part 7")
    claimed = minimum_tax_carryover(carryover, basic, political_credit, minimum, additional, owed, out)
    if money(carryover, "available") or owed:
        out.amt_visible = True
        if claimed:
            out.rows("T691", {6: claimed, 7: basic - claimed}, "Part 2")
    return claimed, special, provincial


def printed_minimum_tax(ledger):
    """Select applicable printed T691 rows from the calculation ledger."""
    if not ledger.amt_visible:
        return {}
    owed = ledger["T691", "Part 5", "11"] > 0
    unconditional = {
        "Part 1": "1 12 13 27 33 34 43 44 53 54 63 68 76 77 78 80 81 82 83 86 88 92 93 94 95 97 103",
        "Part 2": "1 2 4 5 7",
        "Part 3": "1 4 6 9 10 14 15",
        "Part 4": "2 4 6 7 9 10 11",
        "Part 5": "1 3 4 6 7 10 11",
        "Part 6": "1 3 4 5 7 8 11 12 14",
        "Part 7": "1 2 4 7 8 11 12 13 14",
        "Part 8": "1 2 4 8 9 10 11 12 13 15 16 17",
    }
    required = {part: set(rows.split()) for part, rows in unconditional.items()}
    if ledger["T691", "Part 1", "95"]:
        required["Part 1"].update("98 102".split())
    if ledger["T691", "Part 8", "1"]:
        required["Part 2"].add("6")
    if not owed:
        required = {part: required[part] for part in ("Part 1", "Part 2", "Part 8")}
    else:
        required["Part 8"].add("14")
    has_rental = (("T776", "", "6") in ledger or bool(ledger["T691", "Part 1", "5"]) or
                  any(form == "T776" and part.startswith("Partnership ") for form, part, _ in ledger))
    for rows, applies in (("5 6 7", has_rental), ("10 11", ("T691", "Part 1", "10") in ledger),
                          ("15 19 20 22 23", bool(ledger["T691", "Part 1", "15"])),
                          ("30 32", bool(ledger["T691", "Part 1", "30"])),
                          ("35 38", bool(ledger["T691", "Part 1", "35"])),
                          ("41 48 49 50", bool(ledger["T691", "Part 1", "48"])),
                          ("42", bool(ledger.get(("T1", "", "25300"), 0))),
                          ("A B C 84 85", bool(ledger["T691", "Part 1", "A"]))):
        if applies:
            required["Part 1"].update(rows.split())
    return {key: value for key, value in ledger.items()
            if key[0] == "T691" and key[1] in required and (value or key[2] in required[key[1]])}


def public_pension_lines(data, t1):
    """T4A(OAS) and T4A(P), CRA lines 11300, 11400, 11410 and 14600."""
    oas, cpp = data.get("t4aOas"), data.get("t4aP")
    if money(oas, "box18") < 0:
        raise Refusal("negative OAS pension")
    if money(cpp, "box18"):
        raise Refusal("CPP death benefit")
    t1.update({
        11300: money(oas, "box18"),
        11400: money(cpp, "box20"),
        11410: money(cpp, "box16"),
        14600: positive(money(oas, "box21")),
        23200: money(oas, "box20"),
    })
    # Quebec withholding belongs in the total for a Saskatchewan resident.
    t1[43700] += money(oas, "box22", "box23") + money(cpp, "box22")


def social_benefits_repayment(t1, t4e, out, *, rdsp_repaid, oas_recovered):
    """T4E repayment chart, then Federal Worksheet line 23500."""
    ei_threshold, ei_rate = LIMITS["ei_repayment"]
    oas_threshold, oas_rate = LIMITS["oas_repayment"]
    before = t1[23400]
    rdsp_income = t1[12500]
    adjusted = before - rdsp_income + rdsp_repaid
    ei_repayment = 0
    if adjusted > ei_threshold:
        repayment_slips = [slip for slip in t4e if slip.get("box7") == "30%"]
        if len(repayment_slips) > 1:
            raise Refusal("multiple T4Es at 30%")
        if repayment_slips and t1[11900]:
            regular = money(repayment_slips[0], "box15")
            excess = adjusted - ei_threshold
            base = min(regular, excess)
            ei_repayment = times(base, ei_rate)
            out.rows("T4E", {0: regular, 1: adjusted, 2: excess, 3: base, 4: ei_repayment},
                     "Repayment chart")

    oas, supplement = t1[11300], t1[14600]
    trigger_income = max(before, adjusted)
    if not ((t1[11900] and trigger_income > ei_threshold) or
            ((oas or supplement) and trigger_income > oas_threshold)):
        return 0
    # Only the RDSP portion of 23200 belongs on row 13. OAS recovery is
    # already deducted in 23400 and separately reduces the row 5 ceiling.
    ceiling = positive(oas + supplement - oas_recovered)
    removed = ei_repayment + rdsp_income
    net_of_ei = adjusted - ei_repayment
    excess = positive(net_of_ei - oas_threshold)
    tentative = times(excess, oas_rate)
    repayment = min(ceiling, tentative)
    out.worksheet("23500", {1: oas, 2: supplement, 3: oas + supplement, 4: oas_recovered, 5: ceiling,
                            6: before, 7: ei_repayment, 8: 0, 9: rdsp_income, 10: removed,
                            11: before - removed, 12: 0, 13: rdsp_repaid, 14: rdsp_repaid, 15: net_of_ei,
                            16: oas_threshold, 17: excess, 18: tentative, 19: repayment,
                            20: ei_repayment, 21: repayment + ei_repayment})
    return repayment + ei_repayment


def other_payments_deduction(t1, out, rdsp_repaid):
    if t1[14600]:
        start, income = positive(t1[23400]), t1[12500]
        adjusted = start - income + rdsp_repaid
        out.worksheet("25000", {1: start, 2: 0, 3: income, 4: income, 5: start - income,
                                6: 0, 7: rdsp_repaid, 8: rdsp_repaid, 9: adjusted})
        if adjusted > LIMITS["oas_repayment"][0]:
            # BrightTax defers the additional CRA line 25000 chart.
            raise Refusal("high-income federal supplements")
    return t1[14700]


def age_amount(net, limits, field, form, out):
    maximum, full_through, zero_from, rate = limits
    if net <= full_through:
        return maximum
    if net >= zero_from:
        return 0
    excess = net - full_through
    reduction = times(excess, rate)
    amount = positive(maximum - reduction)
    out.worksheet(field, {1: maximum, 2: net, 3: full_through, 4: excess,
                          6: reduction, 7: amount}, form)
    return amount


BUSINESS_LINES = {"business": (13499, 13500), "professional": (13699, 13700), "commission": (13899, 13900)}
BUSINESS_EXPENSES = dict(zip(
    ("advertising", "meals", "badDebts", "insurance", "interestAndBankCharges",
     "taxesLicencesMemberships", "office", "supplies", "professionalFees", "management",
     "rent", "repairs", "salaries", "propertyTaxes", "travel", "utilities", "fuel", "delivery", "other"),
    (8521, 8523, 8590, 8690, 8710, 8760, 8810, 8811, 8860, 8871, 8910, 8960, 9060,
     9180, 9200, 9220, 9224, 9275, 9270),
))
BUSINESS_INVENTORY = dict(zip(
    ("openingInventory", "purchases", "directWages", "subcontracts", "otherCosts", "closingInventory"),
    (8300, 8320, 8340, 8360, 8450, 8500),
))
BUSINESS_HOME_COSTS = ("heat", "electricity", "insurance", "maintenance", "mortgageInterest", "propertyTaxes", "other")
GST_FIELDS = ("expensesGst5", "expensesHst13", "expensesHst14", "expensesHst15")


def chart_c(lease, out, form):
    """T2125 Chart C, rounding printed amounts before reusing them."""
    charges, earlier, list_price = (money(lease, field) for field in ("charges", "deductedBefore", "listPrice"))
    days, year = lease["daysLeased"], str(lease["year"])
    floor, monthly, cap = LIMITS["vehicle_lease_limits"].get(year, LIMITS["vehicle_lease_limits"]["earlier"])
    tax_multiplier = 100 + sum(LIMITS["vehicle_sales_tax"])
    threshold = times(max(list_price, times(floor, tax_multiplier)), LIMITS["vehicle_lease_list_rate"])
    elapsed_limit = times(times(monthly, tax_multiplier), days, 30)
    available = elapsed_limit - earlier
    if available < 0:
        raise Refusal("vehicle earlier lease deductions exceed limit")
    cost_limit = times(charges, times(cap, tax_multiplier), threshold)
    allowed = min(available, cost_limit)
    out.rows(form, dict(enumerate((charges, earlier, days, list_price, threshold, elapsed_limit,
                                   available, cost_limit, allowed), 20)), "Chart C")
    return allowed


def business_vehicle_kilometres(data, entry, *, needs_distance):
    if not (data.get("selfEmployment") or data.get("farming")):
        raise Refusal("business vehicle without business")
    if not entry.get("meetsConditions"):
        raise Refusal("business vehicle conditions")
    business_km, total_km = (int(entry[field]) for field in ("businessKm", "totalKm"))
    if not 0 <= business_km <= total_km or (not total_km and needs_distance):
        raise Refusal("business vehicle kilometres")
    return business_km, total_km


def business_vehicle_cost(data, out, enabled, capital_enabled, form):
    entry = data.get("businessVehicle") or {}
    operating = {row: money(entry, field) for row, field in (
        (3, "fuel"), (5, "insurance"), (6, "licence"), (7, "maintenance"), (9, "electricity"), (10, "other"))}
    interest = entry.get("interest")
    paid = money(interest, "amount")
    lease = entry.get("lease") if capital_enabled else None
    if lease and entry.get("cca"):
        raise Refusal("vehicle lease with CCA")
    if lease and paid:
        raise Refusal("vehicle lease with interest")
    parking, insurance = (money(entry, name) for name in ("parking", "supplementaryInsurance"))
    if not (paid or parking or insurance or any(operating.values()) or lease):
        return 0, 0
    if not enabled and not lease:
        raise Refusal("business vehicle unavailable")
    business_km, total_km = business_vehicle_kilometres(
        data, entry, needs_distance=bool(paid or any(operating.values()) or money(lease, "charges")))
    available = paid
    if paid and interest["vehicle"] != "notPassenger":
        month_limit = LIMITS["business_vehicle_monthly_interest"][interest["vehicle"]]
        limit = times(month_limit, interest["days"], 30)
        available = min(paid, limit)
        out.rows(form, {f"Chart B {row}": amount for row, amount in ((17, paid), (18, limit), (19, available))})
    financing = available
    if lease:
        financing = chart_c(lease, out, form)
    financing_row = 8 if lease else 4
    on_9829 = financing if form == "T1163" else 0
    shared = sum(operating.values()) + financing - on_9829
    allocated = times(shared, business_km, total_km) if total_km else 0
    deduction = allocated + parking + insurance
    chart = operating | {financing_row: financing, 1: business_km, 2: total_km, 12: shared, 13: allocated,
                         14: parking, 15: insurance, 16: deduction}
    out.rows(form, {f"Chart A {row}": amount for row, amount in chart.items()})
    # Unlike the running costs, the allocated financing share has no
    # intermediate chart row. Round it once where T1163 prints 9829.
    return deduction, Fraction(on_9829 * business_km, total_km) if on_9829 and total_km else 0


def cca_columns(opening, additions, days, rates, *, unit=1, dispositions=0):
    """Area A balance, first-year adjustment, basis and claim ceiling."""
    rate, factor_numerator, factor_denominator = rates
    balance = opening + additions - dispositions
    incentive = unit * times(positive(additions - dispositions), factor_numerator, unit * factor_denominator)
    base = balance + incentive
    maximum = min(balance, unit * times(base, rate * days, unit * 100 * 365))
    return balance, incentive, base, maximum


def equipment_cca_columns(class_number, opening, additions, days):
    return cca_columns(opening, additions, days, LIMITS["equipment_cca"][class_number])


def write_cca_class(form, part, opening, additions, columns, claimed, out):
    balance, incentive, base, _ = columns
    rows = {7: balance, 13: balance, 19: base, 21: claimed}
    if form == "T776":
        rows.update({23: claimed, 24: balance - claimed})
    else:
        rows[22] = balance - claimed
    if opening:
        rows[2] = opening
    if additions:
        rows.update({3: additions, 10: additions, 12: additions, 17: incentive})
    out.rows(form, rows, part)


def equipment_proceeds(sales, round_amount, excess_cost_reason):
    capped = 0
    for sale in sales:
        net = money(sale, "proceeds") - money(sale, "sellingExpenses")
        if net < 0:
            raise Refusal(excess_cost_reason)
        capped += round_amount(min(net, money(sale, "capitalCost")))
    return capped


def equipment_sale_class(form, part, opening, additions, capped, retained, days, rates, unit, claim, out, *, zero_basis=False):
    columns = cca_columns(opening, additions, days, rates, unit=unit, dispositions=capped)
    balance = columns[0]
    if balance < 0 or (not retained and (balance or not zero_basis)):
        if claim:
            return None
        out.rows(form, {2: opening, **({3: additions} if additions else {}), 5: capped, 7: balance,
                        21: 0, 22: 0}, part)
        return 0, positive(-balance), positive(balance)
    claimed = columns[3] if claim is None else claim
    if claimed > columns[3]:
        return None
    write_cca_class(form, part, opening, additions, columns, claimed, out)
    out.rows(form, {2: opening, 5: capped, **({14: capped, 16: capped, 18: 0} if additions else {})}, part)
    return claimed, 0, 0


def equipment_cca(data, out, enabled, form):
    round_amount = whole_dollars if form == "T1175" else int
    unit = 100 if form == "T1175" else 1
    entry = data.get("businessCca") or {}
    active_classes = []
    for index, item in enumerate(entry.get("classes", [])):
        opening, additions = (money(item, key) for key in ("openingUcc", "additions"))
        if opening or additions or money(item, "claim") or item.get("dispositions"):
            active_classes.append((index, item, opening, additions))
    if not active_classes:
        return 0, 0, 0, 0, False
    confirmed = entry.get("meetsConditions")
    if not confirmed and all(item.get("claim") is not None and not money(item, "claim") and not item.get("dispositions")
                             for _, item, _, _ in active_classes):
        return 0, 0, 0, 0, False
    if not enabled:
        raise Refusal("business CCA unavailable")
    if data.get("selfEmployment") is None and data.get("farming") is None:
        raise Refusal("business CCA without business")
    if not confirmed:
        raise Refusal("business CCA conditions")
    total_cca = total_additions = recapture = terminal = proceeds = 0
    sold = False
    for index, item, opening, additions in active_classes:
        class_number = item["class"]
        opening, additions = map(round_amount, (opening, additions))
        part = f"Area A, Class {class_number}"
        rates = LIMITS["equipment_cca"][class_number]
        if sales := item.get("dispositions"):
            retained = item.get("hasPropertyAtYearEnd")
            if retained is None:
                raise Refusal(f"businessCca.classes[{index}].hasPropertyAtYearEnd")
            capped = equipment_proceeds(sales, round_amount, "business equipment selling expenses")
            claim = None if item.get("claim") is None else round_amount(money(item, "claim"))
            result = equipment_sale_class(form, part, opening, additions, capped, retained, entry["days"], rates, unit, claim, out)
            if result is None:
                raise Refusal(f"businessCca.classes[{index}].claim")
            claimed, recovered, lost = result
            out.rows(form, {3: capped, 5: capped}, f"Area D, Class {class_number}")
            total_cca += claimed
            total_additions += additions
            recapture += recovered
            terminal += lost
            proceeds += capped
            sold = True
            continue
        columns = cca_columns(opening, additions, entry["days"], rates, unit=unit)
        maximum = columns[3]
        claimed = maximum if item.get("claim") is None else round_amount(money(item, "claim"))
        if claimed > maximum:
            raise Refusal(f"businessCca.classes[{index}].claim")
        write_cca_class(form, part, opening, additions, columns, claimed, out)
        total_additions += additions
        total_cca += claimed
    if sold:
        out.rows(form, {9926: proceeds}, "Area D")
    return total_cca, total_additions, recapture, terminal, sold


def farm_class_dispositions(item):
    return [sale for sale in item.get("dispositions") or () if "landSale" not in sale
            or money(sale, "capitalCost", "proceeds", "sellingExpenses")]


def farm_cca_classes(entry):
    return [item for item in (entry or {}).get("classes", [])
            if farm_class_dispositions(item) or money(item, "openingUcc", "additions", "claim")]


class FarmLinkedSale(NamedTuple):
    gross: int
    gain: int
    capped: int
    qualified: str
    is_building: bool
    calculation: dict


class FarmLinkedSales(NamedTuple):
    classes: dict
    land_prices: dict


FARM_STRUCTURE_CLASSES = {
    "6": {"fence", "dugout", "dike", "lagoon", "irrigationPond", "waterTower"},
    "8": {"silo", "wellEquipment", "building"},
}


def farm_is_building(sale):
    return "landSale" in sale and sale.get("structure") in (None, "building")


def farm_linked_sales(data):
    """Work actual and deemed sale prices before rounding either farm's class ledger."""
    entry = data.get("farmCca") or {}
    groups = [(i, row, sales) for i, row in enumerate(entry.get("classes", ()))
              if (sales := farm_class_dispositions(row)) and any("landSale" in sale for sale in sales)]
    if not groups:
        return FarmLinkedSales({}, {})
    if not entry.get("meetsConditions"):
        raise Refusal("farm building conditions")
    parcels = data.get("farmLandSales") or ()
    links = Counter(sale["landSale"] for _, _, sales in groups for sale in sales if farm_is_building(sale))
    classes, land_prices = {}, {}
    for index, row, sales in groups:
        number = row["class"]
        path = f"farmCca.classes[{index}]"
        current_additions = sum(money(sale, "capitalCost") for sale in sales if sale.get("yearAcquired") == 2025)
        sold_cost = boxes(sales, "capitalCost")
        additions = money(row, "additions")
        if current_additions > additions:
            raise Refusal(path + ".additions")
        opening = money(row, "openingUcc")
        if not row["hasPropertyAtYearEnd"]:
            if additions > sold_cost:
                raise Refusal(path + ".hasPropertyAtYearEnd")
            if opening and all(sale.get("yearAcquired") == 2025 for sale in sales):
                raise Refusal(path + ".openingUcc")
        balance = opening + additions
        pooled = row["hasPropertyAtYearEnd"] and balance and any(
            farm_is_building(sale) and money(sale, "proceeds") < money(sale, "capitalCost") for sale in sales)
        supplied_cost = row.get("classCapitalCost")
        if bool(pooled) != (supplied_cost is not None):
            raise Refusal(path + ".classCapitalCost")
        class_cost = cents(supplied_cost) if pooled else sold_cost
        worked = []
        for position, sale in enumerate(sales):
            if "landSale" not in sale:
                continue
            fields = f"{path}.dispositions[{position}]"
            if sale.get("structure") is None:
                if number not in {"1", "3", "6"}:
                    raise Refusal("farm building disposition")
            elif sale["structure"] not in FARM_STRUCTURE_CLASSES.get(number, ()):
                raise Refusal(fields + ".structure")
            link = sale.get("landSale")
            if not isinstance(link, int) or not 1 <= link <= len(parcels) or parcels[link - 1]["use"] != "farm":
                raise Refusal(fields + ".landSale")
            if sale["yearAcquired"] < 1972:
                raise Refusal("farm building pre-1972")
            if not data.get("birthYear", 1990) <= sale["yearAcquired"] <= 2025:
                raise Refusal(fields + ".yearAcquired")
            if sale["qualified"] == "unsure":
                raise Refusal("farm building qualification unknown")
            parcel = parcels[link - 1]
            cost, price, fees = (money(sale, field) for field in ("capitalCost", "proceeds", "sellingExpenses"))
            calc = {}
            land_prices.setdefault(link, money(parcel, "proceeds"))
            building = farm_is_building(sale)
            if building and balance and price < cost:
                if class_cost < max(sold_cost, additions) or not class_cost:
                    raise Refusal(path + ".classCapitalCost")
                ucc = times(balance, cost, class_cost)
                if price < ucc:
                    calc = calculation_a(price, money(parcel, "proceeds"), money(parcel, "adjustedCostBase"), ucc, cost)
                    if calc[13] != price and links[link] > 1:
                        raise Refusal("farm building shared parcel allocation")
                    price, land_prices[link] = calc[13], calc[16]
            net = price - fees
            if net < 0:
                raise Refusal("farm building selling expenses")
            worked.append(FarmLinkedSale(price, positive(net - cost), min(cost, net), sale["qualified"], building, calc))
        classes[index] = worked
    return FarmLinkedSales(classes, land_prices)


def farm_machinery(data, farm, out, form, linked_sales):
    """T2042 and T1175 Areas A–E, with one class balance for both kinds of proceeds."""
    round_amount = whole_dollars if form == "T1175" else int
    unit = 100 if form == "T1175" else 1
    entry = data.get("farmCca") or {}
    entered_classes = entry.get("classes", [])
    for index, item in enumerate(entered_classes):
        if (item["hasPropertyAtYearEnd"] and not farm_class_dispositions(item)
                and not money(item, "openingUcc", "additions", "claim")):
            raise Refusal(f"farmCca.classes[{index}].hasPropertyAtYearEnd")
    classes = farm_cca_classes(entry)
    if not entry.get("meetsConditions"):
        if any(farm_class_dispositions(item) or item["claim"] is None or money(item, "claim") for item in classes):
            raise Refusal("farm CCA conditions")
        return (0, 0, 0, 0)
    if not classes:
        return (0, 0, 0, 0)
    if not farm:
        raise Refusal("farm CCA without farm")

    equipment = data.get("businessCca") or {}
    vehicle = (data.get("businessVehicle") or {}).get("cca") or {}
    equipment_classes = [row["class"] for row in equipment.get("classes", [])
                         if money(row, "openingUcc", "additions", "claim")]
    vehicle_active = money(vehicle, "openingUcc", "cost", "claim") > 0
    occupied = equipment_classes + ([vehicle["class"]] if vehicle_active else [])
    if ((vehicle_active and entry["days"] != vehicle["days"])
            or (equipment_classes and entry["days"] != equipment["days"])):
        raise Refusal("farm CCA fiscal periods differ")

    cca = equipment_cost = building_cost = recapture = terminal_loss = equipment_net = building_net = 0
    has_equipment_sale = False
    seen = set(occupied)
    for index, item in enumerate(entered_classes):
        number, sold = item["class"], farm_class_dispositions(item)
        if not sold and not money(item, "openingUcc", "additions", "claim"):
            continue
        if number in seen:
            raise Refusal(f"farmCca.classes[{index}].class")
        seen.add(number)
        linked = linked_sales.classes.get(index, ())
        if sold and number == "6" and not linked:
            raise Refusal("farm building disposition")
        if number in {"1", "3"} and not linked:
            raise Refusal("farm building class without sale")
        equipment_sold = [sale for sale in sold if "landSale" not in sale]
        d_net = equipment_proceeds(equipment_sold, round_amount, "farm equipment selling expenses")
        if equipment_sold:
            has_equipment_sale = True
            out.rows(form, {3: d_net, 5: d_net}, f"Area D, Class {number}")
            equipment_net += d_net
        e_net = sum(round_amount(sale.capped) for sale in linked)
        if linked:
            for position, building in enumerate((sale for sale in linked if sale.is_building), 1):
                if building.calculation:
                    label = f"Calculation A, Class {number}" + (f", building {position}" if position > 1 else "")
                    out.rows(form, building.calculation, label)
            out.rows(form, {3: e_net, 5: e_net}, f"Area E, Class {number}")
            building_net += e_net
        net_proceeds = d_net + e_net

        opening, additions = (round_amount(money(item, field)) for field in ("openingUcc", "additions"))
        if number in {"1", "3", "6"}:
            building_cost += additions
        else:
            equipment_cost += additions
        if sold:
            claim = None if item["claim"] is None else round_amount(money(item, "claim"))
            rates = LIMITS["rental_cca"][number] if number in {"1", "3"} else LIMITS["farm_cca"][number]
            result = equipment_sale_class(form, f"Area A, Class {number}", opening, additions, net_proceeds,
                                          item["hasPropertyAtYearEnd"], entry["days"], rates,
                                          unit, claim, out, zero_basis=bool(linked))
            if result is None:
                raise Refusal(f"farmCca.classes[{index}].claim")
            claimed, recovered, lost = result
            cca += claimed
            recapture += recovered
            terminal_loss += lost
            continue
        balance = opening + additions - net_proceeds
        rows = {7: balance}
        if opening:
            rows[2] = opening
        if additions:
            rows[3] = additions
        if balance < 0 or not item["hasPropertyAtYearEnd"]:
            recapture += positive(-balance)
            terminal_loss += positive(balance)
            maximum = 0
        else:
            rate, numerator, denominator = LIMITS["farm_cca"][number]
            adjustment = unit * times(positive(additions - net_proceeds), numerator, denominator * unit)
            base = balance + adjustment
            maximum = min(balance, unit * times(base, rate * entry["days"], unit * 100 * 365))
            rows.update({13: balance, 19: base})
            if additions:
                rows.update({10: additions, 12: additions, 17: adjustment, 18: 0})
        claim = maximum if item["claim"] is None else round_amount(money(item, "claim"))
        if claim > maximum:
            raise Refusal(f"farmCca.classes[{index}].claim")
        cca += claim
        closing = balance - claim if 13 in rows else 0
        out.rows(form, rows | {21: claim, 22: closing}, f"Area A, Class {number}")
    if building_cost:
        out.rows(form, {9927: building_cost}, "Area C")
    if has_equipment_sale:
        out.rows(form, {9926: equipment_net}, "Area D")
    if linked_sales.classes:
        out.rows(form, {9928: building_net}, "Area E")
    return cca, equipment_cost, recapture, terminal_loss


def business_vehicle_cca(data, out, enabled, form):
    round_amount = whole_dollars if form == "T1163" else int
    unit = 100 if form == "T1163" else 1
    vehicle = data.get("businessVehicle") or {}
    entry = vehicle.get("cca") if enabled else None
    if not entry:
        return 0, 0, 0
    opening, cost, price = (money(entry, field) for field in ("openingUcc", "cost", "costBeforeTax"))
    if not any((opening, cost, money(entry, "claim"))):
        return 0, 0, 0
    if not vehicle.get("meetsConditions") and entry.get("claim") is not None and not money(entry, "claim"):
        return 0, 0, 0
    business_km, total_km = business_vehicle_kilometres(data, vehicle, needs_distance=True)
    number, passenger, days = (entry[field] for field in ("class", "passenger", "days"))
    if opening and cost:
        raise Refusal("vehicle opening UCC and cost")
    if cost < price:
        raise Refusal("vehicle cost below before-tax cost")
    limits = LIMITS["vehicle_passenger_purchase_limits"]
    if (number == "10.1" and (not passenger or cost and price <= limits["10.1"])
            or number == "10" and passenger and price > limits["10.1"]):
        raise Refusal("vehicle CCA class inconsistent")
    equipment = data.get("businessCca") or {}
    if any(money(row, "openingUcc", "additions", "claim") for row in equipment.get("classes", [])) and (
            days != equipment["days"]):
        raise Refusal("vehicle and equipment CCA fiscal periods differ")
    additions = cost
    if passenger and number in limits:
        if price > limits[number] and cost == price:
            raise Refusal("vehicle CCA taxes")
        additions = min(cost, times(limits[number], 100 + sum(LIMITS["vehicle_sales_tax"])))
    opening, additions = map(round_amount, (opening, additions))
    columns = cca_columns(opening, additions, days, LIMITS["vehicle_cca"][number], unit=unit)
    claimed = columns[3] if entry.get("claim") is None else round_amount(money(entry, "claim"))
    if claimed > columns[3]:
        raise Refusal("vehicle claim exceeds maximum")
    # Chart A shows the distance used to calculate the business share,
    # including when the vehicle has no current operating expenses.
    out.rows(form, {"Chart A 1": business_km, "Chart A 2": total_km})
    write_cca_class("T1175" if form == "T1163" else form, f"Area A, Class {number}", opening, additions, columns, claimed, out)
    business_claim = unit * times(claimed, business_km, total_km * unit)
    return claimed, business_claim, additions


def business_home_inputs(entry):
    return {f"7{letter}": money(entry, field)
            for letter, field in zip("ABCDEFGIL", (*BUSINESS_HOME_COSTS, "personalPart", "carriedForward"))}


def business_home_deduction(home, before_home):
    if not any(home.values()):
        return 0, {}
    subtotal = sum(home[f"7{letter}"] for letter in "ABCDEFG")
    personal = home["7I"]
    if personal > subtotal:
        raise Refusal("business home personal part")
    costs = subtotal - personal
    available = costs + home["7L"]
    cap = positive(before_home)
    allowed = min(available, cap)
    return allowed, {"7H": subtotal, "7J": costs, "7M": available,
                     "7N": cap, "7O": available - allowed, "7P": allowed}


def t2125(entry, t1, out, *, vehicle=0, cca=0, recapture=0, terminal=0, equipment_sale=False):
    for gross_line, net_line in BUSINESS_LINES.values():
        t1[gross_line] = t1[net_line] = 0
    if not entry:
        return 0
    sales, other = (money(entry, field) for field in ("sales", "otherIncome"))
    expenses = {line: money(entry.get("expenses"), field) for field, line in BUSINESS_EXPENSES.items()}
    if vehicle:
        expenses[9281] = vehicle
    other += recapture
    if cca or equipment_sale:
        expenses[9936] = cca
    if terminal:
        expenses[9270] += terminal
    inventory = {line: money(entry.get("goodsSold"), field) for field, line in BUSINESS_INVENTORY.items()}
    home = business_home_inputs(entry.get("homeOffice"))
    if not equipment_sale and not any((sales, other, *expenses.values(), *inventory.values(), *home.values())):
        return 0
    if not entry.get("meetsConditions"):
        raise Refusal("self-employment conditions")
    gross = sales + other
    rows = {8000: sales, 8230: other, "3O": other, 8299: gross}
    before_expenses = gross
    # T4002 chapter 2 limits Part 3D to businesses that sell inventory.
    # With no cost-of-goods worksheet, 4A takes 8299 directly.
    if entry["kind"] == "business" and entry.get("goodsSold") is not None:
        inventory_subtotal = sum(inventory.values()) - inventory[8500]
        cost = inventory_subtotal - inventory[8500]
        before_expenses = gross - cost
        rows.update(inventory | {"3P": gross, "3V": inventory_subtotal, 8518: cost, 8519: before_expenses})
    expenses[8523] = times(expenses[8523], LIMITS["business_meals"])
    operating = sum(expenses.values())
    before_home = before_expenses - operating
    allowed, home_rows = business_home_deduction(home, before_home)
    if home_rows:
        rows.update(home | home_rows)
    profit = before_home - allowed
    rows.update(expenses | {"4A": before_expenses, 9368: operating, 9369: before_home,
                            "5A": before_home, "5C": before_home, "5D": before_home,
                            9945: allowed, 9946: profit})
    out.rows("T2125", rows)
    gross_line, profit_line = BUSINESS_LINES[entry["kind"]]
    t1[gross_line], t1[profit_line] = gross, profit
    return profit


FARM_INCOME_LINES = ("9371", "9372", "9373", "9374", "9375", "9376", "9377", "9378", "9370",
                     "9421", "9422", "9423", "9424", "9420", "9425", "9426", "9471", "9472", "9473",
                     "9474", "9470", "9476", "9477", "9520", "9541", "9542", "9540", "9570", "9601",
                     "9604", "9605", "9600")
FARM_EXPENSE_LINES = ("9661", "9662", "9663", "9664", "9711", "9712", "9713", "9760", "9764", "9795",
                      "9796", "9797", "9798", "9799", "9802", "9803", "9804", "9805", "9808", "9809",
                      "9810", "9811", "9814", "9820", "9937", "9938", "9790")

AGRI_INCOME_LINES = ("9950", "9540", "9544", "9574", "9575", "9601", "9605", "9607",
                     "9610", "9611", "9612", "9613", "9614", "9600")
AGRI_ALLOWABLE_LINES = ("9661", "9662", "9663", "9665", "9713", "9714", "9764", "9799",
                        "9801", "9802", "9815", "9822", "9836", "9953")
AGRI_OTHER_LINES = ("9760", "9765", "9792", "9795", "9796", "9798", "9804", "9805", "9807", "9808",
                    "9809", "9810", "9811", "9816", "9820", "9821", "9823", "9824", "9825", "9826",
                    "9827", "9937", "9938", "9896")


def farming_deductible(result, entry, out):
    if result >= 0:
        return result
    loss_type = entry.get("lossType")
    if loss_type == "personal":
        raise Refusal("personal farm loss")
    if loss_type not in ("main", "restricted"):
        raise Refusal("farming loss after inventory")
    if loss_type == "main":
        return result
    base, maximum = LIMITS["restricted_farm_loss"]
    loss = -result
    allowable = min(loss, maximum, base + times(loss - base, 50))
    if loss > allowable:
        out.rows("T1A", {"P": loss - allowable}, "Part 4")
    return -allowable


def t1163(entry, t1, out, *, running, financing, cca, recapture, terminal_loss, machinery):
    """T1163 pages 3–5 and T1175 page 1, in the order of the printed subtotals."""
    cash = entry["method"] == "cash"
    raw_income, raw_expenses = entry.get("income") or {}, entry.get("expenses") or {}
    for fields, allowed, section, signed in (
            (raw_income, AGRI_INCOME_LINES, "income", "9950"),
            (raw_expenses, ("9960", *AGRI_ALLOWABLE_LINES, *AGRI_OTHER_LINES), "expenses", "9960")):
        for code in fields:
            if code not in allowed or (money(fields, code) < 0 and (cash or code != signed)):
                raise Refusal(f"farming.{section}.{code}")
    inventory = entry.get("inventory")
    if not cash and (money(inventory, "purchasedValue", "fairMarketValue", "optional")
                     or money(raw_expenses, "9937", "9938")):
        raise Refusal("farming accrual inventory")

    income = {code: whole_dollars(money(raw_income, code)) for code in AGRI_INCOME_LINES}
    expenses = {code: whole_dollars(money(raw_expenses, code))
                for code in ("9960", *AGRI_ALLOWABLE_LINES, *AGRI_OTHER_LINES)}
    income["9575"] += recapture
    home = entry.get("homeOffice") or {}
    current_home = {row: whole_dollars(money(home, field)) for row, field in
                    zip((1, 2, 3, 4, 5, 6, 8), BUSINESS_HOME_COSTS)}
    current = sum(current_home.values())
    earlier = whole_dollars(money(home, "carriedForward"))
    if current or earlier:
        out.rows("T1175", {row: amount for row, amount in current_home.items() if amount}
                 | {9: current, 10: earlier, "Total": current + earlier})
    expenses["9896"] += terminal_loss + current
    expenses.update({"9819": whole_dollars(running), "9829": whole_dollars(financing), "9936": cca})
    other_income = sum(income.values()) - income["9950"]
    gross = income["9950"] + other_income
    allowable_costs = sum(expenses[line] for line in AGRI_ALLOWABLE_LINES)
    other_costs = sum(expenses.values()) - expenses["9960"] - allowable_costs
    total_expenses = expenses["9960"] + allowable_costs + other_costs
    before_adjustments = gross - total_expenses
    if cash and before_adjustments < 0 and inventory is None:
        raise Refusal("farming inventory required")
    purchased, optional = (whole_dollars(money(inventory, field)) for field in ("purchasedValue", "optional"))
    mandatory = min(positive(-before_adjustments), purchased) if cash else 0
    # RC4060 caps the elected amount at the underlying market value net
    # of the mandatory adjustment. T1163 then displays whole dollars.
    if money(inventory, "optional") > positive(money(inventory, "fairMarketValue") - mandatory):
        raise Refusal("farming optional inventory limit")
    a = before_adjustments - earlier
    b = mandatory + optional
    c = a + b
    home_addback = min(positive(-c), current + earlier)
    result = c + home_addback
    deductible = farming_deductible(result, entry, out)
    rows = {key: value for key, value in (income | expenses | {
        "9940": earlier, "9941": optional, "9942": mandatory, "9934": home_addback}).items() if value}
    if machinery:
        rows["9936"] = cca
    out.rows("T1163", rows | {"9950": income["9950"], "Total B": other_income, "9959": gross,
                              "9960": expenses["9960"], "Total D": allowable_costs, "Total E": other_costs,
                              "9968": total_expenses, "9969": before_adjustments, "A": a, "B": b, "C": c,
                              "9944": c, "9946": result})
    t1[14099], t1[14100] = gross, deductible
    return deductible


def t2042(entry, t1, out, *, vehicle=0, cca=0, recapture=0, terminal_loss=0, machinery=False):
    """T2042 Parts 3–5 and 7, for a sole owner using confirmed amounts."""
    t1[14099] = t1[14100] = 0
    if not entry:
        return 0
    income = {line: money(entry.get("income"), line) for line in FARM_INCOME_LINES}
    expenses = {line: money(entry.get("expenses"), line) for line in FARM_EXPENSE_LINES}
    income["9600"] += recapture
    expenses["9790"] += terminal_loss
    home = business_home_inputs(entry.get("homeOffice"))
    inventory = entry.get("inventory")
    purchased, market, optional = (money(inventory, field) for field in ("purchasedValue", "fairMarketValue", "optional"))
    if not any((*income.values(), *expenses.values(), *home.values(), vehicle, cca, optional, machinery)):
        return 0
    if not entry.get("meetsConditions"):
        raise Refusal("farming conditions")
    cash = entry["method"] == "cash"
    if not cash and (purchased or market or optional or expenses["9937"] or expenses["9938"]):
        raise Refusal("farming accrual inventory")

    gross = sum(income.values())
    subtotal = sum(expenses.values()) + vehicle
    total_expenses = subtotal + cca
    before_inventory = gross - total_expenses
    if cash and before_inventory < 0 and inventory is None:
        raise Refusal("farming inventory required")
    mandatory = min(positive(-before_inventory), purchased) if cash else 0
    if optional > positive(market - mandatory):
        raise Refusal("farming optional inventory limit")
    after_inventory = before_inventory + mandatory + optional

    allowed, home_rows = business_home_deduction(home, after_inventory)
    result = after_inventory - allowed
    deductible = farming_deductible(result, entry, out)
    inputs = income | expenses | {"9819": vehicle, "9936": cca, "9941": optional, "9942": mandatory, "9945": allowed}
    rows = {key: value for key, value in (inputs | home).items() if value}
    if machinery:
        rows["9936"] = cca
    out.rows("T2042", rows | home_rows | {9659: gross, "4A": gross, "4B": subtotal, 9898: total_expenses,
                                         9899: before_inventory, "4C": after_inventory, "5A": after_inventory,
                                         "5B": after_inventory, "5C": after_inventory, 9946: result})
    t1[14099], t1[14100] = gross, deductible
    return deductible


def private_pension(data, t4a, senior, t1, out, rrif_adjustment, foreign_gross, treaty):
    rrifs, rsps = (data.get(field) or [] for field in ("t4rifSlips", "t4rspSlips"))
    if data.get("pensionFromSpouseDeath"):
        raise Refusal("pension after death")
    if any(money(slip, field) < 0 for slip in t4a for field in ("box016", "box018", "box024")):
        raise Refusal("negative T4A pension")
    if any(money(slip, field) < 0 for slip in rrifs for field in ("box16", "box22", "box28")):
        raise Refusal("negative RRIF")
    lump_to_pension = 0
    for slip in t4a:
        lump = money(slip, "box018")
        if senior and lump:
            if slip.get("box018Plan") == "unsure":
                raise Refusal("pension plan unknown")
            if slip.get("box018Plan") == "yes":
                lump_to_pension += lump
    if senior and boxes(rrifs, "box22"):
        raise Refusal("RRIF box 22 at 65")
    annuity_income = boxes(t4a, "box024") + boxes(rrifs, "box16") + rrif_adjustment
    t1[11500] = boxes(t4a, "box016") + lump_to_pension + foreign_gross
    t1[13000] += boxes(t4a, "box018") - lump_to_pension + boxes(rrifs, "box22")
    t1[11500 if senior else 13000] += annuity_income
    t1[43700] += boxes(rrifs, "box28")
    eligible_rsp = boxes(rsps, "box16") if senior else 0
    pension = t1[11500]
    taxable = pension - treaty
    eligible = taxable + eligible_rsp
    if eligible or foreign_gross:
        out.worksheet("31400", {1: pension, 2: treaty, 3: 0, 4: 0, 5: treaty,
                               6: taxable, 7: eligible_rsp, 8: eligible})
    return eligible


def pension_split_limit(eligible, months):
    prorated = times(eligible, months, 12)
    return prorated, times(prorated, LIMITS["pension_split_maximum_rate"])


def eligible_pension_withholding(data, senior):
    """T1032 row 35 rounds each eligible share before adding the slips."""
    total = 0
    groups = (("t4aSlips", "box022", ("box016", "box018", "box024"), ("box020", "box028", "box042",
                                                                  "box048", "box105", "box130", "box131")),
              ("t4rifSlips", "box28", ("box16", "box22"), ()),
              ("t4rspSlips", "box30", ("box16", "box22", "box26", "box28"), ("box22", "box26", "box28")))
    for field, tax_box, pension_boxes, other_boxes in groups:
        for slip in data.get(field) or []:
            tax = money(slip, tax_box)
            if field == "t4aSlips":
                eligible = money(slip, "box016")
                if senior:
                    eligible += money(slip, "box024")
                    if slip.get("box018Plan") == "yes":
                        eligible += money(slip, "box018")
            else:
                eligible = money(slip, "box16") if senior else 0
            if tax and eligible:
                if money(slip, *other_boxes):
                    raise Refusal("split mixed non-pension withholding")
                total += times(tax, eligible, money(slip, *pension_boxes))
    return total


def pension_split(data, own_eligible, senior, t1, out):
    entry = data.get("pensionSplit") or {}
    amount = money(entry, "splitAmount")
    cap = LIMITS["pension_amount_caps"][0]
    t1[11600] = t1[21000] = 0
    if not amount:
        return min(cap, own_eligible)
    if not data.get("partner"):
        raise Refusal("pension split without partner")
    if not entry.get("meetsConditions"):
        raise Refusal("pension split conditions")
    total_tax = t1[43700]
    if entry["role"] == "receiving":
        pension = money(entry, "pensionAmountFromSplit")
        tax = money(entry, "taxDeducted")
        if pension > amount or (pension < amount and (senior or own_eligible >= cap or pension > cap)):
            raise Refusal("split pension amount for recipient")
        eligible = own_eligible + pension
        t1[11600] = amount
        t1[43700] += tax
        out.rows("T1032", {22: amount, 32: own_eligible, 33: pension, 34: eligible,
                           36: tax, 40: total_tax, 41: tax, 42: t1[43700]})
    else:
        months = entry["monthsTogether"]
        prorated, maximum = pension_split_limit(own_eligible, months)
        if amount > maximum:
            raise Refusal("split exceeds election limit")
        tax_on_eligible = eligible_pension_withholding(data, senior)
        tax = times(tax_on_eligible, amount, own_eligible)
        eligible = own_eligible - amount
        t1[21000] = amount
        t1[43700] -= tax
        rows = {1: own_eligible, 3: own_eligible, 8: 0, 16: 0, 17: own_eligible, 19: prorated,
                20: LIMITS["pension_split_maximum_rate"], 21: maximum, 22: amount, 23: own_eligible,
                30: amount, 31: eligible,
                35: tax_on_eligible, 36: tax, 37: total_tax, 38: tax, 39: t1[43700]}
        if months != 12:
            rows[18] = prorated
        out.rows("T1032", rows)
    return min(eligible, cap)


def employee_gst_rebate(entry, employment, deductions, out):
    claimed = [money(entry, field) for field in GST_FIELDS]
    if not any(claimed):
        return 0
    if not entry.get("meetsConditions"):
        raise Refusal("employee GST conditions")
    vehicle = (employment or {}).get("vehicle")
    excluded = 0
    if vehicle and vehicle.get("totalKm") and int(vehicle["totalKm"]):
        # Chart 1 excludes insurance and registration. Allocate their
        # work share and allow all reimbursements against that share first.
        if money(vehicle, "fuel", "maintenance", "other"):
            excluded = positive(money(vehicle, "insurance", "licence") * int(vehicle["workKm"])
                                // int(vehicle["totalKm"]) - money(vehicle, "reimbursements"))
        else:
            excluded = out.get(("T777", "", "32"), 0)
    home = (employment or {}).get("homeOffice") or {}
    if home:
        home_excluded = times(money(home, "insurance", "propertyTaxes"),
                              money(home, "employmentUsePercent"), 10000)
        excluded += min(home_excluded, out.get(("T777", "", "54"), 0))
    if sum(claimed) > deductions - excluded:
        raise Refusal("employee GST exceeds deduction")
    rebates = [times(amount, rate, 100 + rate) for amount, rate in zip(claimed, LIMITS["gst_rebate_rates"])]
    columns = ("3A", "3B", "3C", "3D")
    if out.get(("T777", "", "17"), 0):
        out.rows("GST370", dict(zip(columns, claimed)), "Chart 1")
    rows = {1: claimed[0], 3: claimed[0], 4: rebates[0], 8: sum(claimed[1:]), 12: sum(rebates[1:]), 15: sum(rebates)}
    rows.update(zip((9, 10, 11), rebates[1:]))
    for column, amount in zip(columns[1:], claimed[1:]):
        rows.update({f"5 {column}": amount, f"7 {column}": amount})
    out.rows("GST370", rows, "Part B")
    return rows[15]


def partner_net_income(data, *, partner_transfers, infirm_adults):
    status = data.get("maritalStatus", "single")
    partner = data.get("partner")
    questions = data.get("questions") or {}
    if status in ("married", "commonLaw"):
        if partner is None:
            raise Refusal("missing partner")
    elif partner is not None:
        raise Refusal("unexpected partner")
    if status in ("divorced", "separated", "widowed") and data.get("statusChangedIn2025"):
        raise Refusal("marital change in 2025")
    if partner and partner.get("claimPartnerAmount") and not partner.get("meetsConditions"):
        raise Refusal("partner amount conditions")
    if not infirm_adults and questions.get("partnerInfirmity"):
        raise Refusal("partner caregiver")
    for question, reason in (("partnerApart", "partner apart"),
                             ("partnerNonResident", "partner nonresident"),
                             ("partnerSocialAssistance", "partner social assistance"),
                             ("partnerPlanContributions", "partner plan contributions"),
                             ("spousalPlanIncome", "spousal plan income"),
                             ("partnerInvestments", "partner investments"),
                             ("partnerReceipts", "partner receipts"),
                             ("bankruptcy", "bankruptcy")):
        if questions.get(question) and (question != "partnerSocialAssistance" or data.get("socialAssistance") is None):
            raise Refusal(reason)
    if not partner_transfers and questions.get("partnerTransfers"):
        raise Refusal("partner transfers unavailable")
    return money(partner, "netIncome") if partner is not None else None


def caregiver_supplement(net, ordinary, addition, out):
    base, maximum = LIMITS["adult_care"]["30450"]
    if not addition or not LIMITS["caregiver_supplement_min_income"] < net < base:
        return 0
    allowable = min(maximum, base - net)
    supplement = positive(allowable - ordinary)
    out.rows("Schedule 5", {1: base, 2: net, 3: allowable, 4: ordinary, 5: supplement}, "Line 30425")
    return supplement


def ordinary_dependant_amount(net, bpa, addition, out, *, spouse=False):
    federal = positive(bpa + addition - net)
    sk_base, sk_cap = LIMITS["sk_partner"]
    part, addition_line, income_line, sk_row = (
        ("Line 30300", "51090", 4, 11) if spouse else ("Line 30400", "51100", "51106", 14)
    )
    rows = {1: bpa, 3: bpa + addition, income_line: net, 5: federal}
    if addition:
        rows[addition_line] = addition
    out.rows("Schedule 5", rows, part)
    sk_line = "58120" if spouse else "58160"
    return federal, {sk_row: sk_base, sk_row + 1: net, sk_line: min(sk_cap, positive(sk_base - net))}


def spouse_amounts(partner, bpa, out, *, infirm_adults):
    caregiver = (partner or {}).get("caregiver")
    if caregiver and not infirm_adults:
        raise Refusal("partner caregiver")
    if caregiver and not partner.get("claimPartnerAmount"):
        raise Refusal("partner caregiver without partner claim")
    if not partner or not partner.get("claimPartnerAmount"):
        return 0, 0, {}
    net = money(partner, "netIncome")
    addition = LIMITS["infirm_caregiver_addition"] if caregiver else 0
    federal, sk = ordinary_dependant_amount(net, bpa, addition, out, spouse=True)
    return federal, caregiver_supplement(net, federal, addition, out), sk


def child_care_periods_fit(weeks, months):
    if not (0 <= weeks <= 53 and 0 <= months <= 12):
        return False
    # Each excluded month takes at least 28 days. The months left have
    # at most 31 days each. Allow partial first and last weeks in 2025.
    days_needed = max(1, 7 * weeks - 12) if weeks else 0
    return days_needed <= min(365 - 28 * months, 31 * (12 - months))


def child_care_part_d(entry, rows, income, higher, study_answer):
    """T778 page 4. Add a student amount to the completed Part B or C."""
    base = rows[14] if higher else rows[9]
    if not study_answer or rows[7] != rows[6] or (entry.get("otherPerson") and not higher):
        return base
    limit = {19: rows[4] - base, 20: rows[5] - base, 21: times(income, 2, 3)}
    if higher:
        # Folio S1-F3-C1 1.46 limits this to the excess of Part C
        # room over line 6. An additional claim cannot reduce line 14.
        limit[22] = positive(rows["67980"] - rows[6])
    if (study := entry.get("study")) is None:
        if all(amount > 0 for amount in limit.values()):
            raise Refusal("child care Part D")
        return base
    weeks, months = study["fullTimeWeeks"], study["months"]
    if not (weeks or months):
        return base
    if higher and weeks > (entry["otherPerson"].get("situation") or {}).get("weeks", 0):
        raise Refusal("child care shared study weeks")
    period = times(rows[4], *LIMITS["child_care_period_rate"])
    row_16, row_17 = weeks * period, months * period
    combined = row_16 + row_17
    extra = min(combined, *limit.values())
    total = base + extra
    rows.update({15: period, 16: row_16, 17: row_17, "67990": combined, **limit, 23: extra, 24: base, 25: total})
    return total


def child_care_deduction(data, income, earned, out, *, enabled, child_disability=False):
    entry = data.get("childCare") or {}
    expenses = money(entry, "expenses")
    if not expenses:
        return 0
    if not enabled:
        raise Refusal("child care unavailable")
    if not entry.get("meetsConditions"):
        raise Refusal("child care conditions")
    study_answer = (data.get("questions") or {}).get("childCareStudy")
    if (study := entry.get("study")) is not None:
        if not study_answer:
            raise Refusal("child care study without yes")
        if not child_care_periods_fit(study["fullTimeWeeks"], study["months"]):
            raise Refusal("child care study period limits")
    younger, older = (entry[field] for field in ("childrenBorn2019OrLater", "childrenBorn2009To2018"))
    disabled = entry.get("childrenWithDisability", 0)
    if disabled and not child_disability:
        raise Refusal("child disability unavailable")
    if min(younger, older, disabled) < 0 or not 0 < younger + older + disabled <= len(data.get("dependentChildren") or []):
        raise Refusal("child care child counts")
    young_limit, older_limit = LIMITS["child_care_annual"]
    disability_limit = disabled * LIMITS["child_care_disability_annual"]
    annual = younger * young_limit + older * older_limit + disability_limit
    earned_limit = times(earned, 2, 3)
    limit = min(annual, expenses, earned_limit)
    rows = {"67950": expenses, 1: younger * young_limit, 3: older * older_limit,
            4: annual, 5: expenses, 6: earned_limit, 7: limit}
    if disabled:
        rows["67960"] = disability_limit
    other = entry.get("otherPerson")
    other_net = money(other, "netIncome")
    other_claim = money(other, "claimed")
    if other_claim > expenses:
        raise Refusal("child care other claim exceeds costs")
    situation = (other or {}).get("situation") or {}
    weeks, months = (situation.get(field, 0) for field in ("weeks", "partTimeMonths"))
    if not child_care_periods_fit(weeks, months):
        raise Refusal("child care period limits")
    income = positive(income)
    higher = other is not None and income > other_net
    if higher:
        period = times(annual, *LIMITS["child_care_period_rate"])
        part_c = period * (weeks + months)
        deduction = min(limit, part_c)
        rows.update({10: period, 11: period * weeks, 12: period * months, "67980": part_c, 14: deduction})
    else:
        claimed = other_claim if income < other_net else 0
        deduction = positive(limit - claimed)
        if claimed:
            rows[8] = claimed
        rows[9] = deduction
    deduction = child_care_part_d(entry, rows, income, higher, study_answer)
    out.rows("T778", rows)
    return deduction


def eligible_dependant_amounts(data, bpa, out, children_enabled, family_cwb, infirm_adults):
    children = data.get("dependentChildren") or []
    if children and not children_enabled:
        raise Refusal("dependent children unavailable")
    questions = data.get("questions") or {}
    if children:
        for field, reason in (("childInfirmity", "child infirmity"),
                              ("childSupportPayable", "child support payable"),
                              ("sharedCustodyDisagreement", "disputed child claim"),
                              ("childAmountExceptions", "SK child claim exceptions")):
            if questions.get(field):
                raise Refusal(reason)
    cwb = data.get("canadaWorkersBenefit") or {}
    if children and not family_cwb and (cwb.get("claimBasic") or cwb.get("claimDisabilitySupplement")):
        raise Refusal("workers benefit with children")
    claims = [child for child in children if child["claim"] == "eligibleDependant"]
    adult_claims = [(index, care) for index, entry in enumerate(data.get("otherDependants") or [], 1)
                    if (care := entry.get("care")) and care.get("eligibleDependant") is not None]
    if len(claims) > 1:
        raise Refusal("multiple eligible dependants")
    if (claims or adult_claims) and data.get("partner"):
        raise Refusal("eligible dependant with a partner")
    if len(claims) + len(adult_claims) > 1:
        raise Refusal("conflicting eligible dependant claims")
    federal = supplement = 0
    adult_index = None
    sk = {}
    if claims:
        if not data.get("eligibleDependantConditions"):
            raise Refusal("eligible dependant conditions")
        federal, sk = ordinary_dependant_amount(money(claims[0], "netIncome"), bpa, 0, out)
    if adult_claims:
        if not infirm_adults:
            raise Refusal("adult eligible dependant unavailable")
        adult_index, care = adult_claims[0]
        eligible = care["eligibleDependant"]
        if not (eligible.get("meetsConditions") and care.get("meetsConditions")):
            raise Refusal("eligible dependant conditions")
        if care.get("federalCaregiver"):
            raise Refusal("adult eligible dependant with 30450")
        income = money(care, "netIncome")
        addition = LIMITS["infirm_caregiver_addition"] if eligible.get("caregiver") else 0
        federal, sk = ordinary_dependant_amount(income, bpa, addition, out)
        supplement = caregiver_supplement(income, federal, addition, out)
    count = sum(child["claim"] == "childAmount" for child in children)
    if count:
        sk.update({"58209": count, "58210": count * LIMITS["sk_amount_per_child"]})
    return federal, supplement, sk, adult_index


def disability_transfer(transfer, out, part, *, child=False):
    taxable = money(transfer, "taxableIncome")
    available = []
    for form, base, (maximum, threshold), prior_line, first in zip(
        ("5000-D1", "5008-D"), LIMITS["disability"], LIMITS["child_disability_supplement"],
        ("line98", "saskatchewanRow35"), (8, 7),
    ):
        rows = {1: base}
        supplement = 0
        if child:
            care = money(transfer, "careExpenses")
            excess = positive(care - threshold)
            supplement = positive(maximum - excess)
            rows.update({2: maximum, 3: care, 4: threshold, 5: excess, 6: supplement})
        rows[first - 1] = supplement
        credit = base + supplement
        prior = money(transfer, prior_line)
        remaining = positive(credit + prior - taxable)
        allowable = min(credit, remaining)
        rows.update(enumerate((credit, prior, credit + prior, taxable, remaining, allowable), first))
        out.rows(form, rows, part)
        available.append(allowable)
    return tuple(available)


def child_disability_credits(data, out, enabled):
    count = federal = provincial = 0
    for index, child in enumerate(data.get("dependentChildren") or [], 1):
        dis = child.get("disability") or {}
        caregiver, transfer = dis.get("caregiverAmount"), dis.get("transfer")
        if not caregiver and transfer is None:
            continue
        if not enabled:
            raise Refusal("child disability unavailable")
        if not dis.get("meetsConditions"):
            raise Refusal("child disability conditions")
        count += bool(caregiver)
        if transfer is None:
            continue
        fed_amount, sk_amount = disability_transfer(transfer, out, f"Child {index}", child=True)
        federal += fed_amount
        provincial += sk_amount
    return count, federal, provincial


def check_child_disability_care(children, own_claim, out):
    costs = [out.get(("5000-D1", f"Child {index}", "3")) for index in range(1, len(children) + 1)]
    if not costs or None in costs:
        return
    total = sum(costs)
    if total < own_claim:
        raise Refusal("child disability care expenses below claims for the child")
    # T778 row 8 carries the other return's whole deduction. Only the
    # person entering the worksheet knows how much belongs to these children.
    out.child_disability_care_reminder = total < own_claim + out.get(("T778", "", "8"), 0)


def other_dependant_claims(data, out, enabled):
    tuition = medical = 0
    has_medical = False
    for index, dependant in enumerate(data.get("otherDependants") or []):
        transfer, expense, threshold = (money(dependant, field) for field in
                                        ("tuitionTransferred", "medicalExpenses", "line109"))
        if transfer > LIMITS["federal_tuition_transfer_cap"]:
            raise Refusal(f"otherDependants[{index}].tuitionTransferred")
        if threshold > LIMITS["medical"][0]:
            raise Refusal(f"otherDependants[{index}].line109")
        if transfer or expense:
            if not enabled:
                raise Refusal("other dependants unavailable")
            if not data.get("otherDependantsConditions"):
                raise Refusal("other dependant conditions")
        tuition += transfer
        if expense:
            has_medical = True
            allowable = positive(expense - threshold)
            medical += allowable
            out.rows("5000-D1", {1: expense, 2: threshold, 3: allowable},
                     f"Line 33199 worksheet, dependant {index + 1}")
    if has_medical:
        out.worksheet("33199", {4: medical})
    return tuition, medical


def adult_dependant_credits(data, out, enabled, *, eligible_index, eligible_sk):
    federal = {30450: 0, 31800: 0}
    provincial = {"58200": 0, "58400": 0, "58480": 0}
    count = 0
    choices = {"infirmDependant": "58200", "caregiver": "58400"}
    for index, dependant in enumerate(data.get("otherDependants") or [], 1):
        care = dependant.get("care") or {}
        federal_claim = care.get("federalCaregiver")
        sk_line = choices.get(care.get("saskatchewanAmount"))
        transfer = care.get("transfer")
        if not (federal_claim or sk_line or transfer is not None):
            continue
        if not enabled:
            raise Refusal("adult dependants unavailable")
        income = money(care, "netIncome")
        fed_base, fed_cap = LIMITS["adult_care"]["30450"]
        fed_amount = min(fed_cap, positive(fed_base - income)) if federal_claim else 0
        sk_amount = 0
        if sk_line:
            sk_base, sk_cap = LIMITS["adult_care"][sk_line]
            sk_before = min(sk_cap, positive(sk_base - income))
            row_4 = eligible_sk if index == eligible_index else 0
            sk_amount = positive(sk_before - row_4)
        if (fed_amount or sk_amount or transfer is not None) and not care.get("meetsConditions"):
            raise Refusal("adult dependant conditions")
        part = f"Dependant {index}"
        if federal_claim:
            # Work the selected chart through the zero floor. A zero
            # result does not count as a person claimed on line 51120.
            count += fed_amount > 0
            federal[30450] += fed_amount
            out.rows("Schedule 5", {1: fed_base, 2: income, 3: fed_amount}, f"Line 30450, {part}")
        if sk_line:
            provincial[sk_line] += sk_amount
            rows = {1: sk_base, 2: income, 3: sk_before, 5: sk_amount}
            if row_4:
                rows[4] = row_4
            out.rows("5008-D", rows, f"Line {sk_line} worksheet, {part}")
        if transfer is not None:
            fed_dt, sk_dt = disability_transfer(transfer, out, part)
            federal[31800] += fed_dt
            provincial["58480"] += sk_dt
    if count:
        out.rows("Schedule 5", {"51120": count}, "Line 30450")
    for line in choices.values():
        if provincial[line]:
            out.rows("5008-D", {6: provincial[line]}, f"Line {line} worksheet")
    return federal, provincial


def transferred_amounts(data, partner_net, out, enabled, children, *, child_disability=False):
    entry = data.get("partnerTransfers") or {}
    federal, sk = (entry.get(key) or {} for key in ("federal", "saskatchewan"))
    taxable = money(entry, "taxableIncome")
    if not any((taxable, *map(cents, federal.values()), *map(cents, sk.values()))):
        return 0, 0
    if not enabled:
        raise Refusal("partner transfers unavailable")
    if partner_net is None:
        raise Refusal("partner transfer without partner")
    if children and data.get("dependentChildren") and "dependentChildren" not in sk:
        raise Refusal("partner child transfer entries")
    if not 0 <= taxable <= partner_net:
        raise Refusal("partner transfer taxable income")
    if not 0 <= money(federal, "tuitionTransferred") <= 500000:
        raise Refusal("partner transfer tuition limit")
    # Both forms first convert the printed tax to a first-rate equivalent.
    # total tuition used includes carryforward, so it cannot establish the
    # current tuition used for the donor's Schedule 11 row 23.
    results = []
    for tax_form, amounts, limit_set, line, start, keys in (
        ("Schedule 2", federal, "federal_brackets", "36100", 70,
         {"35200": "ageAmount", "35500": "pensionIncomeAmount", "35700": "disabilityAmount",
          "36000": "tuitionTransferred"}),
        ("Schedule SK(S2)", sk, "sk_brackets", "59120", 2,
         {"59020": "ageAmount", "59030": "seniorSupplementary", "59050": "pensionIncomeAmount",
          "59070": "disabilityAmount"}),
    ):
        federal_form = tax_form == "Schedule 2"
        bracket_table = LIMITS[limit_set]
        eligible = {row: money(amounts, field) for row, field in keys.items()}
        caregiver = money(amounts, "childCaregiver") if federal_form else 0
        if caregiver:
            if not child_disability:
                raise Refusal("child disability unavailable")
            if caregiver % LIMITS["child_caregiver"]:
                raise Refusal("partner child caregiver amount")
            eligible["35300"] = caregiver
        child_amount = money(amounts, "dependentChildren") if not federal_form else 0
        if child_amount and not children:
            raise Refusal("dependent children unavailable")
        if child_amount:
            per_child = LIMITS["sk_amount_per_child"]
            available = sum(child["claim"] == "none" for child in data.get("dependentChildren") or [])
            if child_amount % per_child or child_amount > available * per_child:
                raise Refusal("partner child transfer entries")
            eligible["59010"] = child_amount
        maximums = {"ageAmount": LIMITS["federal_age" if federal_form else "sk_age"][0],
                    "pensionIncomeAmount": LIMITS["pension_amount_caps"][not federal_form],
                    "disabilityAmount": LIMITS["disability"][not federal_form],
                    "seniorSupplementary": LIMITS["sk_senior_supplement"],
                    "tuitionTransferred": 500000}
        if any(not 0 <= eligible[row] <= maximums[field] for row, field in keys.items()):
            raise Refusal("partner transfer credit limit")
        basis = taxable
        if taxable > bracket_table[1][0]:
            gross = brackets(taxable, Ledger(), "T1" if federal_form else "SK428", start, bracket_table)
            basis = times(gross, 1000, bracket_table[0][1])
        used = {8: money(amounts, "basicPersonalAmount"), 9: money(amounts, "line96" if federal_form else "line31"),
                10: money(amounts, "tuitionUsed")}
        # Schedule 11 rows 11–16 / SK(S11) rows 2–5 use the same bracket
        # threshold as the transfer schedules before subtracting prior credits.
        prior_credits = used[8] + used[9] + child_amount + caregiver + sum(
            money(amounts, key) for key in ("ageAmount", "pensionIncomeAmount", "disabilityAmount",
                                           "seniorSupplementary"))
        if used[10] > positive(basis - prior_credits):
            raise Refusal("partner federal tuition room" if federal_form else "partner SK tuition room")
        pool = sum(eligible.values())
        offset = positive(basis - sum(used.values()))
        transfer = positive(pool - offset)
        out.rows(tax_form, eligible | used | {6: pool, 7: basis, 11: sum(used.values()), line: offset, 13: transfer})
        results.append(transfer)
    return tuple(results)


def earlier_t4a_fees(entry, slips, box, *, method, agri=False):
    """Validate the disclosed portion of the slips without changing income."""
    earlier = money(entry, "t4aReportedEarlier")
    if not earlier:
        return 0
    if agri:
        raise Refusal("earlier T4A fees on T1163")
    if method != "accrual":
        raise Refusal("earlier T4A fees require accrual")
    if earlier < 0 or earlier > boxes(slips, box):
        raise Refusal("earlier T4A fees exceed matching slips")
    return earlier


def calculate(data, *, assistance_stage=None, new_work_expenses=None, rental_carrying=None,
              couple_cwb=True, partner_transfers=True,
              children=True, child_care=True, family_cwb=True,
              business_vehicle=False, child_disability=False, other_dependants=True, adult_dependants=True,
              infirm_adults=True, net_capital_losses=True, foreign_income=True, t3_slips=True, business_cca=True,
              support_payments=True, non_capital_losses=True, vehicle_cca_lease=True, rental_depreciation=True):
    out = Ledger()
    validate_joint_investments(data)
    t5013 = read_t5013(data)
    partnership_business = boxes(t5013, "box104", "box116")
    partnership_gross_rent, partnership_rent = t5013_rent(t5013, out)
    partnership_charges = boxes(t5013, "box212")
    t4, t5, t4e, t5007, t4a = (data.get(field) or [] for field in
                              ("t4Slips", "t5Slips", "t4eSlips", "t5007Slips", "t4aSlips"))
    farm = data.get("farming")
    entry = data.get("selfEmployment") or {}
    agri = bool(farm and farm.get("agriPrograms"))
    commission = entry.get("kind") == "commission"
    commission_method = entry.get("commissionMethod")
    if commission_method is not None and not commission:
        raise Refusal("commission method outside commission business")
    business_box = "box020" if commission else "box048"
    prior_business = earlier_t4a_fees(entry, t4a, business_box,
                                     method=commission_method if commission else "accrual")
    prior_farm = earlier_t4a_fees(farm, t4a, "box048", method=(farm or {}).get("method"), agri=agri)
    if prior_business and not entry.get("meetsConditions"):
        raise Refusal("self-employment conditions")
    if prior_farm and not farm.get("meetsConditions"):
        raise Refusal("farming conditions")
    if agri and not farm.get("method"):
        raise Refusal("farming Agri programs")
    if agri and not farm.get("meetsConditions"):
        raise Refusal("agri conditions")
    if farm and entry:
        machinery = data.get("farmCca")
        farm_has_amounts = (prior_farm or agri or (machinery or {}).get("meetsConditions") and farm_cca_classes(machinery)
                            or money(farm.get("inventory"), "optional")) or any(
            cents(value) for field in ("income", "expenses", "homeOffice") for value in (farm.get(field) or {}).values())
        business_has_amounts = prior_business or money(entry, "sales", "otherIncome") or any(
            cents(value) for field in ("expenses", "goodsSold", "homeOffice") for value in (entry.get(field) or {}).values())
        if farm_has_amounts and business_has_amounts:
            raise Refusal("farming with another business")
        if not farm_has_amounts and not business_has_amounts and (data.get("businessVehicle") or data.get("businessCca")):
            raise Refusal("farming costs need a statement")
        if farm_has_amounts:
            entry = {}
        else:
            farm = None
    fund2 = money(data.get("agriInvest"), "fund2")
    if fund2 < 0:
        raise Refusal("negative Fund 2 withdrawal")
    if any(slip.get("hasStoppingBoxes") for slip in t4e):
        raise Refusal("T4E stopping boxes")
    # An amount-free T4E cannot supply chart row 0, benefits or withholding.
    t4e = [slip for slip in t4e if money(slip, "box14", "box15", "box17", "box20",
                                        "box22", "box23", "box33", "box37")]
    assistance = data.get("socialAssistance")
    if assistance is None and any(slip.get("box11NeedsReview") for slip in t5007):
        raise Refusal("T5007 reporting")
    if any(slip.get("hasOtherBoxes") for slip in t4a):
        raise Refusal("T4A stopping boxes")
    questions = data.get("questions") or {}
    partner_net = partner_net_income(data, partner_transfers=partner_transfers, infirm_adults=infirm_adults)
    support = support_lines(data, support_payments)
    check_couple_cwb(data, couple_cwb)
    if questions.get("lossesOfOtherYears"):
        raise Refusal("other-year losses need review")
    if questions.get("selfEmployment") and (boxes(t4a, "box028") or any(has_t5013_amount(slip) for slip in t5013)):
        raise Refusal("T4A self-employment")
    if questions.get("rrspTransfer") and boxes(t4, "box66", "box67"):
        raise Refusal("retiring allowance transfer")
    if questions.get("otherLine10400Income"):
        raise Refusal("other line 10400 income")
    if questions.get("minimumTaxExceptions"):
        raise Refusal("minimum tax exceptions")
    if questions.get("rdspIncome"):
        raise Refusal("RDSP income")
    rdsp_repaid = money(data.get("rdspRepayment"), "amount")
    if rdsp_repaid and not data["rdspRepayment"].get("meetsConditions"):
        raise Refusal("RDSP repayment conditions")

    released, deferred_options, listed_options, private_options, mission_deduction = security_options(data, t4, out)
    t4_pay = boxes(t4, "box14")
    information, volunteer_pay, wage_loss_offset, taxable_plan = t4_other_amounts(data, t4, t4_pay)
    exempt = information.get(10105, 0)
    t1 = {10100: t4_pay + released + volunteer_pay - wage_loss_offset,
          11900: boxes(t4e, "box14"), 11905: boxes(t4e, "box37"), 12500: boxes(t4a, "box131"),
          14400: boxes(t5007, "box10"), 14500: boxes(t5007, "box11") if assistance is None else 0,
          13000: boxes(t4a, "box042", "box130") + fund2,
          43700: boxes(t4, "box22") + boxes(t4e, "box22", "box23") + boxes(t4a, "box022") + boxes(t5013, "box168")}
    if printed_box(t5013, "box104", "box116"):
        t1[12200] = partnership_business
    t1.update(support | information)
    public_pension_lines(data, t1)
    oas_recovered = t1[23200]
    t1[23200] += rdsp_repaid
    birth_year, birth_month = data.get("birthYear", 1990), data.get("birthMonth", 6)
    senior = birth_year <= 1960
    election = data.get("cppElection") or {}
    months = cpp_months(birth_year, birth_month, election)
    pensionable_pay = any(cents(slip.get("box14") if slip.get("box26") is None else slip["box26"])
                          for slip in t4)
    pension_started = (birth_year == 1965 and money(data.get("t4aP"), "box14")
                       or election.get("receivedRetirementPensionAllYear") is False
                       or questions.get("cppPensionStarted"))
    employment_pension_start = birth_year >= 1955 and pensionable_pay and pension_started
    if not election and (t4_pay or pensionable_pay) and 1955 <= birth_year <= 1960 and money(data.get("t4aP"), "box14"):
        has_business_entries = (data.get("selfEmployment") is not None or data.get("farming") is not None
                                or printed_box(t5013, "box104", "box116"))
        if not has_business_entries and all(slip.get("box26") is not None
                and not money(slip, "box26", "box16", "box16A") for slip in t4):
            # Schedule 8 amounts are zero for every possible election month.
            out.cpp_election_omitted = True
            months = None
        elif not (questions.get("cppPensionStarted") and (pensionable_pay or has_business_entries)
                  or any(questions.get(key) for key in ("cppBenefits", "cpt30ElectionOrRevocation", "cppDisabilityPension"))
                  or money(data.get("t4aP"), "box16")):
            raise Refusal("missing employment CPP election")
    try:
        (moved_rrsp, moved_rrif), (copied_rrsp, copied_rrif) = t2205(data, out)
    except Refusal as rrif_error:
        if str(rrif_error) != "spousal RRIF split withholding":
            raise
        # Each withholding rule can independently stop the same pension election.
        try:
            _, _, _, pensions = foreign_pension_income(data)
            foreign_pension_positions(pensions, (), data.get("pensionSplit") or {})
        except Refusal as pension_error:
            if str(pension_error) == "foreign pension split with credit":
                raise Refusal(str(rrif_error), str(pension_error)) from None
        raise
    foreign_gross, treaty, us_pension, other_foreign_pensions = foreign_pension_income(data)
    if treaty or us_pension:
        t1[25600] = treaty
    own_eligible = private_pension(data, t4a, senior, t1, out, copied_rrif - moved_rrif, foreign_gross, treaty)
    tip_entry = data.get("otherEmploymentIncome")
    off_slip_pay = money(tip_entry, "tips", "occasionalEarnings")
    if off_slip_pay and not tip_entry.get("meetsConditions"):
        raise Refusal("tips conditions")
    clergy = data.get("clergyResidence") or {}
    if clergy:
        qualifying_pay_limit = t4_pay - money(data.get("wageLossReplacement"), "payments")
        eligible_housing = sum(min(money(slip, "box14"), money(slip, "box30")) for slip in t4)
        t1[23100], clergy_housing = clergy_residence(clergy, qualifying_pay_limit, out,
                                                    eligible_slip_housing=eligible_housing)
    else:
        t1[23100], clergy_housing = 0, 0
    t1[10100] -= clergy_housing
    t1[10400] = off_slip_pay + clergy_housing
    pay = t1[10100] + t1[10400]
    awards = boxes(t4a, "box105")
    scholarship_entry = data.get("scholarships")
    full, part, costs = (money(scholarship_entry, field) for field in
                          ("fullTimeExempt", "partTimeAwards", "partTimeCosts"))
    if full + part > awards:
        raise Refusal("scholarship allocation")
    if part and ((data.get("disabilityAmount") or {}).get("meetsConditions")
                 or (data.get("tuition") or {}).get("disabilityOrImpairment")
                 or (data.get("canadaWorkersBenefit") or {}).get("claimDisabilitySupplement")):
        raise Refusal("part-time disability exception")
    t1[13010] = positive(awards - full - min(part, costs) - LIMITS["scholarship_basic"])
    t3 = read_t3(data) if t3_slips else ()
    foreign_entries = read_foreign_income(data, t5, t3, foreign_income, t5013) if t3 or foreign_income or t5013 else ()
    t1[12000], t1[12010], t1[12100], t1[40425], sk_dividend = income_investments(
        data, t5, out, foreign_entries, t3=t3, t5013=t5013)
    abil_lines, reduction = business_investment_loss(data.get("businessInvestmentLoss"), out)
    t1.update(abil_lines)
    allowable_loss = abil_lines.get(21700, 0)
    rental_sales = rental_dispositions(data.get("rentalIncome") if rental_depreciation else None)
    farm_buildings = farm_linked_sales(data)
    parcels = farm_land_sales(data, farm_buildings.land_prices)
    gross_gain, t1[12700] = schedule_3(data, t5, out, t3=t3, business_loss_reduction=reduction,
                                    rental_sales=rental_sales, parcels=parcels, farm_buildings=farm_buildings)
    t1[20800], t1[12900] = net_rrsp(data, out)
    withdrawals, rsp_withholding = rrsp_withdrawals(data.get("t4rspSlips") or [], out)
    t1[12900] += withdrawals - moved_rrsp + copied_rrsp
    t1[43700] += rsp_withholding
    t1[12905], t1[12906], fhsa_withholding = fhsa_withdrawals(data, out)
    t1[43700] += fhsa_withholding
    other_positions = foreign_pension_positions(other_foreign_pensions, foreign_entries, data.get("pensionSplit") or {})
    foreign_entries = [*foreign_entries, *other_positions]
    t1[31400] = pension_split(data, own_eligible, senior, t1, out)
    # T4 retiring allowances and T4A p. 2 non-business other income.
    t1[13000] += boxes(t4, "box66", "box67") + boxes(t4a, "box028") + boxes(t3, "box26")
    try:
        t1[12599], t1[12600], rental_claim = t776(data.get("rentalIncome"), out, rental_depreciation,
                                                 questions.get("rentalExceptions"), rental_sales,
                                                 partnership_net=partnership_rent, partnership_charges=partnership_charges)
    except Refusal as error:
        if str(error) == "T5013 rental CCA charges" and employment_pension_start:
            # The Schedule 8 Part 2 exemption on wages is independent of
            # the T776 limit on rental CCA.
            raise Refusal(str(error), "CPP retirement start") from None
        raise
    t1[12599] += partnership_gross_rent
    t1[12600] += partnership_rent
    if ("T776", "", "9946") in out:
        proceeds = farm_land_proceeds(parcels, "rental")
        if proceeds:
            existing = out.get(("T776", "Area F", "9924"), 0)
            out.rows("T776", {9924: existing + proceeds}, "Area F")
    for field, commission in (("box020", True), ("box048", False)):
        fees = boxes(t4a, field)
        if fees and farm and field == "box048":
            farm_income = farm.get("income")
            if agri:
                represented = money(farm_income, "9950", "9601", "9611", "9614", "9600")
                if money(farm_income, "9950"):
                    represented += LIMITS["agri_custom_feeding_rounding"]
                if farm["method"] == "cash" and fees > represented:
                    raise Refusal("farming T4A custom work")
            elif fees - prior_farm > money(farm_income, "9601"):
                raise Refusal("farming T4A custom work")
            continue
        if fees and (not entry or (entry["kind"] == "commission") != commission
                     or fees - prior_business > money(entry, "sales")):
            raise Refusal(f"T4A {field} sales")
    business_form = "T1163" if agri else "T2042" if farm else "T2125"
    cca_form = "T1175" if agri else business_form
    vehicle, financing = business_vehicle_cost(data, out, business_vehicle, vehicle_cca_lease, business_form)
    try:
        equipment_claim, equipment_additions, equipment_recapture, equipment_terminal, equipment_sold = equipment_cca(
            data, out, business_cca, cca_form)
    except Refusal as error:
        if employment_pension_start and str(error).startswith("businessCca.classes["):
            # A new retirement pension can change the Part 2 exemption
            # even when a separate T1175 column 21 amount is excessive.
            raise Refusal(str(error), "CPP retirement start") from None
        raise
    vehicle_claim, vehicle_business_share, vehicle_additions = business_vehicle_cca(data, out, vehicle_cca_lease, business_form)
    machinery_claim, machinery_additions, recapture, terminal_loss = farm_machinery(data, farm, out, cca_form, farm_buildings)
    machinery = bool(farm_cca_classes(data.get("farmCca")) and (data.get("farmCca") or {}).get("meetsConditions"))
    purchase_total = equipment_additions + vehicle_additions + machinery_additions
    if purchase_total:
        out.rows(cca_form, {9925: purchase_total}, "Area B")
    if machinery or equipment_claim or vehicle_claim or purchase_total or (
            (data.get("businessCca") or (data.get("businessVehicle") or {}).get("cca")) and any(
                form == cca_form and part.startswith("Area A, Class ") for form, part, _ in out)):
        out.rows(cca_form, {"ii": equipment_claim + vehicle_claim + machinery_claim}, "Area A")
    cca = equipment_claim + vehicle_business_share
    business_profit = t2125(entry, t1, out, vehicle=vehicle, cca=cca, recapture=equipment_recapture,
                            terminal=equipment_terminal, equipment_sale=equipment_sold)
    try:
        if agri:
            farm_profit = t1163(farm, t1, out, running=vehicle, financing=financing, cca=cca + machinery_claim,
                               recapture=recapture, terminal_loss=terminal_loss, machinery=machinery)
        else:
            farm_profit = t2042(farm, t1, out, vehicle=vehicle, cca=cca + machinery_claim,
                                recapture=recapture, terminal_loss=terminal_loss, machinery=machinery)
    except Refusal as error:
        # T2042 4C and the Part 2 exemption on pensionable wages can
        # independently need a review. Neither depends on the other calculation.
        if str(error) in ("farming inventory required", "farming loss after inventory",
                          "personal farm loss") and employment_pension_start:
            raise Refusal(str(error), "CPP retirement start") from None
        raise
    proceeds = farm_land_proceeds(parcels, "farm")
    if farm and (proceeds or farm_buildings.classes):
        out.rows("T1175" if agri else "T2042", {9924: whole_dollars(proceeds) if agri else proceeds}, "Area F")
    if printed_box(t5013, "box118"):
        t1[13499] = t1.get(13499, 0) + boxes(t5013, "box118")
    business = t1[27] = business_profit + farm_profit
    cpp_business = business + partnership_business
    t1[14700] = sum(t1[row] for row in (14400, 14500, 14600))
    t1[21] = sum(t1[row] for row in (
        10100, 10400, 11300, 11400, 11500, 11600, 11900, 12000, 12100, 12500, 12600, 12700, 12800,
        12900, 12905, 12906, 13000, 13010))
    t1[21] += partnership_business
    t1[28] = t1[21] + business
    t1[34] = t1[15000] = t1[28] + t1[14700]
    cpp_retirement_start = (birth_year >= 1955 and (pensionable_pay or (cpp_business > 0 and birth_year <= 2007))
                            and pension_started)
    if t1[15000] < 0 and assistance is None:
        # T1 total income and the Schedule 8 exemption can independently
        # stop the same return. Either check can run first.
        also = ("CPP retirement start",) if cpp_retirement_start else ()
        if farm_profit < 0:
            raise Refusal("farm loss carry", *also)
        if t1[12600] < 0:
            raise Refusal("rental negative total income", *also)
        if business < 0:
            raise Refusal("business negative total income", *also)
        if partnership_business < 0:
            raise Refusal("T5013 business loss carry", *also)

    t1[20600] = boxes(t4, "box52")
    t1[20700] = boxes(t4, "box20")
    t1[21200] = boxes(t4, "box44") + money(data.get("otherDues"), "amount")
    t1[20805] = fhsa_deduction(data, out)
    investment = data.get("investmentExpenses")
    capital_charges = money(investment, "carryingCharges") + boxes(t5013, "box210")
    t1[22100] = capital_charges + money(investment, "interestExpenses", "otherExpenses")
    if t1[22100]:
        out.worksheet("22100", {1: capital_charges,
                               2: money(investment, "interestExpenses"),
                               3: money(investment, "otherExpenses"), 4: t1[22100]})
    cpp_deducted = boxes(t4, "box16", "box16A")
    has_pay = bool(t4_pay or pensionable_pay)
    cpp_employment = bool(has_pay or cpp_deducted)
    own_business = (business_form, "", "9946") in out
    has_business = own_business or printed_box(t5013, "box104", "box116")
    disability_months, missing_disability = cpp_disability_period(
        data, has_pay, pensionable_pay, cpp_deducted, has_business, cpp_business)
    if disability_months is not None:
        months = disability_months
    if missing_disability:
        months = None
        out.cpp_disability_months_omitted = True
        in_rounding_band = LIMITS["cpp"][2] < cpp_business <= LIMITS["cpp"][2] + 5
        if t1[11410] and not pensionable_pay and in_rounding_band and (
                not cpp_employment or cpp_disability_rounding_only(t4, cpp_business)):
            out.cpp_disability_rounding_profit = cpp_business
    if cpp_retirement_start:
        raise Refusal("CPP retirement start")
    employee = payroll(t4, months, out, cpp_business)
    if has_business and not cpp_employment:
        for key in tuple(out):
            if key[0] == "S8":
                del out[key]
    self_cpp = (0, 0, 0)
    missing_election = months and (1955 <= birth_year <= 1960 and money(data.get("t4aP"), "box14") and not election)
    separate_month = has_business and not has_pay and election.get("month")
    unknown_business_months = has_business and (cpp_business > 0 or not has_pay) and missing_election
    if has_business and missing_disability:
        if not cpp_employment:
            out.rows("S8", {14: 0, 15: 0, 16: 0, 17: 0}, "Part 4")
        elif cpp_business > 0:
            out.rows("S8", {30: 0, 42: 0}, "Part 5")
    elif separate_month or unknown_business_months:
        # Part 4 rounds the base and first contributions separately. Check
        # every possible Part 2 count, including zero, without assuming one.
        if has_pay or (cpp_deducted and cpp_business > LIMITS["cpp"][2]) or any(
                cpp_part4(cpp_business, count, Ledger())[2] for count in range(13)):
            if missing_election:
                raise Refusal("business CPP election")
            raise Refusal("separate business CPP month")
        for key in tuple(out):
            if key[0] == "S8":
                del out[key]
        if cpp_deducted:
            employee = (0, 0, cpp_deducted, *employee[3:])
            if cpp_business > 0:
                out.rows("S8", {30: 0, 42: 0}, "Part 5")
            out.rows("S8", {25: 0, 28: 0, 29: cpp_deducted}, "Part 3a")
        else:
            out.rows("S8", {14: 0, 15: 0, 16: 0, 17: 0}, "Part 4")
    elif has_business and cpp_employment:
        # Part 5 applies when both sources are reported. An active
        # business can break even, including after inventory adjustments.
        combined = cpp_part5(cpp_business, months, out, employee)
        employee, self_cpp = combined[:5], combined[5:]
    elif has_business and not cpp_employment:
        self_cpp = cpp_part4(cpp_business, months, out)
    t1[30800], t1[22215], t1[44800], t1[31200], t1[45000] = employee
    t1[31000], t1[22200], t1[42100] = self_cpp
    job_costs = data.get("employmentExpenses") or {}
    employment, fees = t777(job_costs, pay, t1[20700], t1[21200], out, commissions=information.get(10120, 0))
    commission_expenses = employment - fees if job_costs.get("method") == "commission" else 0
    repaid = boxes(t4, "box77")
    t1[22900] = employment + repaid
    t1[21900] = t1m(data.get("movingExpenses"), t4_pay + volunteer_pay - wage_loss_offset, t1[20700], t1[21200],
                    t1[22215], t1[22900], min(fees, money(job_costs, "legalFees")) + repaid,
                    off_slip_pay, money(tip_entry, "tips"), out, new_work_expenses,
                    clergy_deduction=t1[23100], clergy_workplace=clergy.get("newWorkplaceDeduction"))
    home_claim = out.get(("T777", "", "54"), 0)
    if (t1[23100] and home_claim and not clergy.get("homeOfficeOtherJob")
            and home_claim > positive(out["T777", "", "53"] - t1[23100])):
        raise Refusal("clergy home office")
    t1[23300] = allowable_loss + sum(t1[row] for row in (
        20700, 20800, 20805, 21000, 21200, 21900, 22000, 22100, 22200, 22215, 22900, 23100, 23200))
    care_earned = pay + exempt + positive(business) + t1[13010] + t1[11410] + boxes(t4a, "box130")
    def care_and_repayment(income_rows, rows):
        care = child_care_deduction(data, income_rows[15000] - income_rows[23300], care_earned, rows,
                                    enabled=child_care, child_disability=child_disability)
        income_rows[21400] = care
        income_rows[23300] += care
        income_rows[23400] = income_rows[15000] - income_rows[23300]
        income_rows[23500] = social_benefits_repayment(income_rows, t4e, rows,
                                                      rdsp_repaid=rdsp_repaid, oas_recovered=oas_recovered)

    disability = data.get("disabilitySupports")
    disability_earned = pay + t1[13010] + positive(business)
    if assistance is not None:
        # Line 14500 guidance: rework net income before assistance, child
        # care and social-benefit repayments. T929 row 5 follows the same
        # exclusions for this comparison under the approved project reading.
        comparison_base = t1[15000] - t1[23300]
        comparison_claim = disability_supports(disability, disability_earned,
                                               positive(comparison_base), Ledger())
        own_comparison = positive(comparison_base - comparison_claim)
        out.assistance_comparison = own_comparison
        if assistance_stage == "comparison":
            return out, None
        parts = assistance_payment_parts(data)
        other_comparison = money(assistance, "partnerComparison")
        allocated, other_allocated = assistance_assignment(parts, own_comparison, other_comparison)
        out.assistance_allocation = (allocated, other_allocated)
        t1[14500] = allocated
        for line in (14700, 15000, 34):
            t1[line] += allocated
    net_before_disability = 0
    if (disability and disability["schoolWeeks"] and disability.get("meetsConditions")
            and money(disability, "paid") > money(disability, "reimbursed")):
        before = t1.copy()
        care_and_repayment(before, Ledger())
        net_before_disability = positive(before[23400] - before[23500])
    t1[21500] = disability_supports(disability, disability_earned, net_before_disability, out)
    if assistance is not None and (disability or {}).get("schoolWeeks"):
        ordinary_comparison = positive(comparison_base - t1[21500])
        if assistance_assignment(parts, ordinary_comparison, other_comparison) != out.assistance_allocation:
            out.assistance_student_stop = True
            if assistance_stage is None:
                raise Refusal("T5007 student supports")
    t1[23300] += t1[21500]
    care_and_repayment(t1, out)
    t1[42200] = t1[23500]
    signed_net = t1[23400] - t1[23500]
    t1[57] = t1[23600] = positive(signed_net)
    if assistance_stage == "placed":
        out.rows("T1", {line: t1[line] for line in (14500, 21400, 21500, 23400, 23500, 23600)})
        return out, None
    t1[24400] = mission_deduction
    t1[24900] = listed_options + private_options + deferred_options
    t1[25000] = other_payments_deduction(t1, out, rdsp_repaid)
    loss_claim = capital_loss_deduction(data.get("netCapitalLosses"), t1[12700], net_capital_losses)
    if loss_claim:
        t1[25300] = loss_claim
    # Box 024 alone does not distinguish a paragraph 56(1)(d) annuity
    # from other annuities. Use the identifiable other property receipts.
    capital_deduction = farm_land_deduction(data, t1, t3, out, boxes(t3, "box26") + fund2)
    if capital_deduction:
        t1[25400] = capital_deduction
    carry_reasons = ()
    remaining_loss = noncapital_loss(t1) if t1[12600] < 0 or business < 0 or partnership_business < 0 or allowable_loss else 0
    if remaining_loss:
        if capital_deduction >= remaining_loss:
            carry_reasons = ("farm land loss carry",)
        elif farm_profit < 0:
            carry_reasons = ("farm loss carry",)
        elif allowable_loss:
            # These losses share T1A Part 2 B and produce the same
            # non-capital balance at L when G is positive and K is zero.
            other_sources = tuple(reason for amount, reason in (
                (t1[12600], "rental non-capital loss"), (business, "business non-capital loss"),
                (partnership_business, "T5013 business loss carry")) if amount < 0)
            carry_reasons = ("business investment loss carry", *other_sources)
        elif t1[12600] < 0:
            carry_reasons = ("rental non-capital loss",)
        elif business < 0:
            carry_reasons = ("business non-capital loss",)
        else:
            carry_reasons = ("T5013 business loss carry",)
    prior_loss_entry = data.get("nonCapitalLosses") or {}
    earlier_farm = data.get("restrictedFarmLosses") or {}
    try:
        ordinary_claim = prior_noncapital_loss(prior_loss_entry, non_capital_losses)
        restricted_claim = prior_restricted_farm_loss(earlier_farm, farm_profit)
    except Refusal as error:
        # Line 25200 is outside T1A Part 2. A bad claim can coexist
        # with a current-year carryover that already requires review.
        if carry_reasons:
            raise Refusal(str(error), *carry_reasons) from None
        raise
    prior_loss = ordinary_claim + restricted_claim
    prior_loss_bound = (ordinary_claim if prior_loss_entry.get("rentalOrResource") is not False else 0) + (
        restricted_claim if earlier_farm.get("rentalOrResource") is not False else 0)
    if prior_loss:
        t1[25200] = prior_loss
    northern = northern_residents(data.get("northernResidents"), t4, t4a, t1[23600], out)
    if ("T2222", "", "19") in out:
        t1[25500] = northern
    payment_deductions = sum(t1[line] for line in (24400, 24900, 25000))
    out.step4_payments_excess = payment_deductions > t1[23600] and bool(t1[24400] or t1[24900])
    t1[25700] = payment_deductions + loss_claim + prior_loss + northern + capital_deduction + treaty
    if carry_reasons:
        raise Refusal(*carry_reasons)
    t1[26000] = positive(t1[23600] - t1[25700])
    net, taxable = t1[23600], t1[26000]
    t1[76] = t1[119] = t1[40400] = brackets(taxable, out, "T1", 70, LIMITS["federal_brackets"])
    sk_gross = brackets(taxable, out, "SK428", 2, LIMITS["sk_brackets"])
    t1[30000] = basic_personal(net, out)
    t1[30100] = age_amount(net, LIMITS["federal_age"], "30100", "5000-D1", out) if senior else 0
    t1[30300], spouse_supplement, sk_spouse = spouse_amounts(
        data.get("partner"), t1[30000], out, infirm_adults=infirm_adults)
    t1[30400], dependant_supplement, sk_children, eligible_index = eligible_dependant_amounts(
        data, t1[30000], out, children, family_cwb, infirm_adults)
    t1[30425] = spouse_supplement + dependant_supplement
    adult_fed, adult_sk = adult_dependant_credits(
        data, out, adult_dependants, eligible_index=eligible_index, eligible_sk=sk_children.get("58160", 0))
    t1.update(adult_fed)
    count, fed_child_disability, sk_child_disability = child_disability_credits(data, out, child_disability)
    t1[31800] += fed_child_disability
    if child_disability:
        check_child_disability_care(data.get("dependentChildren") or [], t1[21400], out)
    if count:
        t1[30499] = count
    t1[30500] = count * LIMITS["child_caregiver"]
    t1[84] = t1[85] = sum(t1[row] for row in (30000, 30100, 30300, 30400, 30425, 30450, 30500))
    t1[31260] = min(pay, LIMITS["employment_amount"])
    dis = (data.get("disabilityAmount") or {}).get("meetsConditions")
    t1[31600], sk_dis = LIMITS["disability"] if dis else (0, 0)
    volunteers = (data.get("volunteer") or {}).get("claim")
    firefighter, rescue, sk_volunteer, supplies_limit = LIMITS["disability_volunteer_supplies"]
    t1[31220] = firefighter if volunteers == "firefighter" else 0
    t1[31240] = rescue if volunteers == "searchAndRescue" else 0
    buyers = data.get("homeBuyers")
    fed_buyer_max, sk_buyer_max = LIMITS["home_buyers"]
    t1[31270] = min(money(buyers, "federal"), fed_buyer_max)
    sk_buyer = min(money(buyers, "saskatchewan"), sk_buyer_max)
    accessibility = data.get("homeAccessibility")
    access_expense, access_other = (money(accessibility, field) for field in ("expenses", "claimedByOthers"))
    t1[31285] = positive(min(access_expense, 2000000) - access_other)
    if access_expense:
        out.worksheet("31285", {1: access_expense, 2: min(access_expense, 2000000),
                               3: access_other, 4: t1[31285]})
    t1[31300] = sum(positive(min(money(item, "expenses") - money(item, "reimbursed"), 1958000)
                            - money(item, "claimedByOtherParent")) for item in (data.get("adoptions") or []))
    t1[31900] = money(data, "studentLoanInterest")
    t1[96] = sum(t1[row] for row in (30800, 31000, 31200, 31220, 31240, 31260, 31270, 31285, 31300))
    t1[98] = t1[85] + t1[96] + t1[31400]
    t1[101] = t1[98] + t1[31600] + t1[31800]

    renovation = data.get("skHomeRenovation")
    sk_expense = money(renovation, "expenses")
    sk_shared = money(renovation, "claimedByOthers")
    senior_family = senior and bool((renovation or {}).get("allFamilyMembers65OrOlder"))
    sk_reno_base = min(sk_expense, LIMITS["sk_renovation_caps"][senior_family])
    sk_reno = positive(sk_reno_base - 100000 - sk_shared)
    if sk_expense:
        out.rows("Schedule SK(S12)", {1: sk_reno_base, 2: 100000, 3: sk_reno_base - 100000,
                                      4: sk_shared, 5: sk_reno})
    sk = {1: taxable, 8: sk_gross, "58040": LIMITS["sk_bpa"], "58240": t1[30800],
          "58300": t1[31200], "58315": sk_volunteer if volunteers == "firefighter" else 0,
          "58316": sk_volunteer if volunteers == "searchAndRescue" else 0,
          "58317": sk_volunteer if volunteers == "medicalFirstResponder" else 0,
          "58340": sk_reno, "58357": sk_buyer, "58440": sk_dis, "58520": t1[31900], **adult_sk}
    sk["58480"] += sk_child_disability
    sk["58080"] = age_amount(net, LIMITS["sk_age"], "58080", "5008-D", out) if senior else 0
    sk["58220"] = LIMITS["sk_senior_supplement"] if senior else 0
    sk.update(sk_spouse | sk_children)
    sk[20] = sk[21] = sum(sk.get(row, 0) for row in ("58040", "58080", "58120", "58160", "58200", "58210", "58220"))
    sk["58280"] = t1[31000]
    sk["58360"] = min(t1[31400], LIMITS["pension_amount_caps"][1])
    sk[31] = sum(sk[str(row)] for row in (58240, 58280, 58300, 58315, 58316, 58317, 58340, 58357))
    sk[32] = sk[21] + sk[31]
    sk[35] = sk[32] + sk["58360"] + sk["58400"]
    sk[38] = sk[35] + sk_dis + sk["58480"]
    t1[32300], sk["58560"], t1[45350] = schedule_11(data.get("tuition"), taxable,
                                                   t1[76], t1[101], sk_gross, sk[38], out)
    t1[32400], t1[33199] = other_dependant_claims(data, out, other_dependants)
    t1[32600], sk["58640"] = transferred_amounts(
        data, partner_net, out, partner_transfers, children, child_disability=child_disability)
    t1[106] = sum(t1[row] for row in (101, 31900, 32300, 32400, 32600))
    sk[42] = sk[38] + sk["58520"] + sk["58560"] + sk["58640"]
    medical = data.get("medicalExpenses") or {}
    family_expense = money(medical, "expenses")
    if family_expense:
        t1[33099] = sk["58689"] = family_expense
    fed_med_cap, sk_med_cap, earned_minimum, med_income_limit, phase_start, med_max = LIMITS["medical"]
    t1[108] = sk[46] = times(net, 3)
    t1[109], sk[47] = min(fed_med_cap, t1[108]), min(sk_med_cap, sk[46])
    t1[110] = positive(family_expense - t1[109])
    t1[33200] = t1[110] + t1[33199]
    sk[44] = net
    sk[48] = positive(family_expense - sk[47])
    sk["58729"] = t1[33199]
    sk["58769"] = sk[48] + sk["58729"]
    t1[33500] = t1[106] + t1[33200]
    t1[33800] = times(t1[33500], 145, 1000)
    t1[34900], donation_first, sk[54], sk[55] = schedule_9(data.get("donations"), boxes(t4, "box46"),
                                                            net, taxable, out)
    top_up_basis = t1[33800] + donation_first
    first_bracket_tax = LIMITS["federal_brackets"][1][2]
    top_up_excess = positive(top_up_basis - first_bracket_tax)
    t1[34990] = times(top_up_excess, 345, 10000)
    if top_up_basis:
        out.worksheet("34990", {1: t1[33800], 2: donation_first, 3: top_up_basis,
                               4: first_bracket_tax, 5: top_up_excess, 7: t1[34990]})
    t1[122] = t1[35000] = t1[33800] + t1[34900] + t1[34990]
    sk["58969"] = sk[54] + sk[55]
    sk["58800"] = sk[42] + sk["58769"]
    sk["58840"] = times(sk["58800"], 105, 1000)
    sk[63] = sk["61500"] = sk["58840"] + sk[54] + sk[55]
    sk[58] = sk[60] = sk[62] = sk_gross
    sk["61520"] = sk_dividend
    sk[66] = sk["61500"] + sk_dividend
    sk[67] = sk[69] = positive(sk_gross - sk[66])
    t1[125] = t1[35000] + t1[40425]
    t1[128] = t1[42900] = positive(t1[40400] - t1[125])
    check_split_income = infirm_adults and questions.get("otherPersonSplitIncome")
    federal_split_income_claim = check_split_income and any(
        t1[row] > 0 for row in (30300, 30400, 30425, 30450, 31800, 32600))
    sk_split_income_claim = check_split_income and any(
        sk.get(row, 0) > 0 for row in ("58120", "58160", "58200", "58400", "58480", "58640"))
    split_income_alternative = ("other person split income",) if federal_split_income_claim or sk_split_income_claim else ()
    carry = data.get("minimumTaxCarryover") or {}
    foreign_unresolved = False
    try:
        fed_foreign, sk_foreign, amt_foreign_income, amt_foreign_tax, foreign_gain_half = foreign_tax_credits(
            foreign_entries, t1, signed_net, sk[69], out)
    except Refusal as error:
        if str(error) != "foreign country breakdown":
            raise
        foreign_unresolved = True
        fed_foreign = sk_foreign = amt_foreign_income = amt_foreign_tax = foreign_gain_half = 0
    if fed_foreign:
        t1[40500] = fed_foreign
    t1[40900] = money(data.get("politicalContributions"), "federal")
    t1[41600] = t1[41000] = political(t1[40900], out, True)
    rental_entry = data.get("rentalIncome") or {}
    carrying_limit = sum(rounded(min(money(group.get("expenses"), "interestAndBankCharges", "other"),
                                     rental_property_rows(group)[1]) * rental_ownership(group))
                         + money(group, "coOwnerExpenses") for group in rental_groups(rental_entry))
    if rental_entry.get("minimumTaxCarryingCharges") is not None:
        rental_carrying = money(rental_entry, "minimumTaxCarryingCharges")
        if not 0 <= rental_carrying <= carrying_limit:
            raise Refusal("minimum tax rental charges invalid")
    if not carrying_limit:
        rental_carrying = 0
    carrying = positive(-t1[12600]) if rental_carrying is None else rental_carrying

    rental_land_gain = sum(money(parcel, "proceeds") - money(parcel, "adjustedCostBase", "outlaysAndExpenses")
                           for parcel in parcels if parcel["use"] == "rental")

    partnership_amt = t5013_minimum_tax(
        t5013, has_own_rent=("T776", "", "9946") in out or any(parcel["use"] == "rental" for parcel in parcels))

    def work_minimum_tax(ledger, carrying, restriction=0):
        return minimum_tax(
            signed_net - t1[25700], t1[12600], carrying, gross_gain, t1[12700], t1[21200], t1[21900],
            t1[22200], t1[22215], investment, t1[22900], fees, t1[12000], t1[12010], t1[33800],
            t1[34900], t1[40400], t1[35000], t1[40425], t1[41000], ledger, child_care=t1[21400], disability_deduction=t1[21500],
            fed_foreign=fed_foreign, taxed_foreign_income=amt_foreign_income, eligible_foreign_tax=amt_foreign_tax,
            foreign_gain_half=foreign_gain_half, prior_loss=prior_loss, prior_loss_restriction=restriction,
            rental_depreciation=rental_claim, rental_sale_gain=rental_sales.gain + rental_land_gain,
            northern_deduction=northern, capital_deduction=capital_deduction,
            listed_option_deduction=listed_options,
            deferred_option_deduction=deferred_options, private_option_deduction=private_options,
            mission_deduction=mission_deduction, commission_expenses=commission_expenses, clergy_deduction=t1[23100],
            partnership=partnership_amt)

    owed = work_minimum_tax(out, carrying) > 0
    unknown_partnership_amt = partnership_amt.unknown_boxes
    partnership_details_needed = unknown_partnership_amt and (
        owed or money(carry, "claimed") or (prior_loss_bound and work_minimum_tax(Ledger(), carrying, prior_loss_bound) > 0))
    if foreign_unresolved:
        # T1206 adjusts the other person's income for these credits.
        # T2209's missing country changes neither the claim nor that dependency.
        alternatives = list(split_income_alternative)
        if unknown_partnership_amt and money(carry, "claimed"):
            # T691 Part 8 needs the missing Part 1 amounts regardless of
            # whether T2209 can yet allocate the foreign credit by country.
            alternatives.append("T5013 minimum tax details")
        if money(carry, "available"):
            # Part 8 requires a determined Part 1 even if the foreign
            # credit is also incomplete. The claim ceiling uses Part 2
            # row 5 before foreign credits and the minimum from Part 1.
            if prior_loss_bound:
                alternatives.append("non-capital loss minimum tax")
            if boxes(t4, "box77"):
                alternatives.append("minimum tax compensation repaid")
            if rental_carrying is None:
                alternatives.append("rental minimum tax")
            lower = Ledger()
            work_minimum_tax(lower, rental_carrying or 0)
            room = positive(lower["T691", "Part 2", "5"] - t1[41000] - lower["T691", "Part 1", "103"])
            if money(carry, "claimed") > room:
                alternatives.append("minimum tax carryover above limit")
        raise Refusal("foreign country breakdown", *alternatives)
    if unknown_partnership_amt and not partnership_details_needed:
        carry = {}
    visible = owed or money(carry, "available") > 0
    amt_reason = None
    if partnership_details_needed:
        amt_reason = "T5013 minimum tax details"
    if visible and rental_carrying is None and not amt_reason:
        amt_reason = "rental minimum tax"
    elif prior_loss_bound and not amt_reason:
        upper = Ledger()
        upper_tax = work_minimum_tax(upper, carrying, prior_loss_bound)
        out.prior_loss_amt_upper_delta = upper["T691", "Part 5", "3"] - upper["T691", "Part 5", "4"]
        if visible or upper_tax:
            amt_reason = "rental minimum tax" if rental_carrying is None else "non-capital loss minimum tax"
    if visible and not amt_reason and boxes(t4, "box77"):
        amt_reason = "minimum tax compensation repaid"
    claimed = sk_minimum = 0
    if not amt_reason:
        try:
            claimed, special, sk_minimum = t691_settlement(
                out, carry, fed_foreign, amt_foreign_tax, t1[41000], owed=owed)
            if owed and special != fed_foreign and ("T2209", "Country 2", "3") in out:
                raise Refusal("minimum tax foreign allocation")
        except Refusal as error:
            amt_reason = str(error)
    if not amt_reason and claimed:
        t1[40427] = claimed
        t1[125] += claimed
        t1[128] = t1[42900] = positive(t1[40400] - t1[125])
        sk["61540"] = sk[65] = times(claimed, 50)
        sk[66] += sk[65]
        sk[67] = sk[69] = positive(sk_gross - sk[66])
    if owed and not amt_reason:
        sk[68] = sk_minimum
        sk[69] += sk_minimum
    if not amt_reason and (claimed or owed) and foreign_entries:
        fed_foreign, sk_foreign, *_ = foreign_tax_credits(
            foreign_entries, t1, signed_net, sk[69], out, special=special if owed else None)
        if fed_foreign:
            t1[40500] = fed_foreign
        else:
            t1.pop(40500, None)
    if sk_foreign:
        sk[70] = sk_foreign
    sk[71] = sk[69] - sk_foreign
    sk["63554"] = money(data.get("politicalContributions"), "saskatchewan")
    sk[73] = political(sk["63554"], out, False)
    sk[74] = sk[78] = sk[80] = sk[82] = positive(sk[71] - sk[73])
    out.rows("SK428", sk)
    t1[42800] = sk[82]
    t1[130] = t1[132] = t1[40600] = t1[42900] - fed_foreign
    t1[41700] = out["T691", "Part 6", "14"] if owed and not amt_reason else positive(t1[40600] - t1[41000])
    try:
        t1[45300], t1[41500] = schedule_6(data, pay, t1[13010], business, signed_net, out,
                                         family_cwb=family_cwb, exempt=exempt)
    except Refusal as error:
        alternatives = (amt_reason,) if amt_reason else ()
        # A positive spouse or dependant claim can already require
        # T1206 even if Schedule 6 needs other information.
        alternatives += split_income_alternative
        if alternatives:
            raise Refusal(str(error), *alternatives) from None
        raise
    t1[143] = t1[42000] = t1[41700] + t1[41500]
    t1[149] = t1[43500] = t1[42000] + t1[42100] + t1[42200] + t1[42800]
    earned = positive(pay - taxable_plan - t1[20700] - t1[21200] - t1[22900] - t1[23100]) + positive(business)
    spouse_income, spouse_repaid = partner_rdsp(data.get("partner"))
    own_med_net = positive(signed_net + rdsp_repaid - t1[12500])
    spouse_med_net = positive((partner_net or 0) + spouse_repaid - spouse_income)
    family_net = own_med_net + spouse_med_net
    t1[45200] = 0
    supplement_costs = t1[21500] + t1[33200]
    eligible_medical = bool(supplement_costs and earned >= earned_minimum and birth_year <= 2007)
    preliminary = times(supplement_costs, 25)
    capped = min(preliminary, med_max)
    if (partner_net is not None and questions.get("partnerMedicalAdjustments") and own_med_net < med_income_limit
            and eligible_medical):
        raise Refusal("partner medical adjustments", *split_income_alternative)
    if partner_net == 0 and spouse_repaid > spouse_income and own_med_net < med_income_limit and eligible_medical:
        # Column 2 floors at zero on row 5. Even that best case may give no supplement.
        minimum_phase_out = times(positive(own_med_net - phase_start), 5)
        if capped > minimum_phase_out:
            alternatives = (amt_reason,) if amt_reason and not federal_split_income_claim else ()
            raise Refusal("partner RDSP medical supplement", *alternatives, *split_income_alternative)
    elif eligible_medical and family_net < med_income_limit:
        phase_income = positive(family_net - phase_start)
        phase_out = times(phase_income, 5)
        t1[45200] = positive(capped - phase_out)
        earned_without_t4 = positive(released + off_slip_pay - t1[20700] - t1[21200] - t1[22900]) + positive(business)
        if t1[45200] and t4_pay and earned_without_t4 < earned_minimum:
            if medical.get("wageLossPlanIncome") and not data.get("wageLossReplacement"):
                raise Refusal("medical wage-loss income")
            if "wageLossPlanIncome" not in medical:
                raise Refusal("medical wage-loss entry")
        adjustments = ({2: rdsp_repaid} if rdsp_repaid else {}) | ({4: t1[12500]} if t1[12500] else {})
        out.worksheet("45200", {1: signed_net, 3: signed_net + rdsp_repaid, 5: own_med_net, 6: family_net, 7: phase_start,
                                8: phase_income, **({9: t1[21500]} if t1[21500] else {}), **({10: t1[33200]} if t1[33200] else {}),
                                11: supplement_costs, 13: preliminary,
                                14: capped, 15: phase_out, 16: t1[45200]} | adjustments)
        if partner_net is not None:
            # A reported zero does not reveal the signed amount from row 1
            # or its subtotal. The final floor is still known in this case.
            known_rows = {1: partner_net, 3: partner_net + spouse_repaid} if partner_net > 0 else {}
            adjustments = ({2: spouse_repaid} if spouse_repaid else {}) | ({4: spouse_income} if spouse_income else {})
            out.rows("5000-D1", known_rows | adjustments | {5: spouse_med_net}, "Line 45200 worksheet, column 2")
    split_income_claim = federal_split_income_claim or sk_split_income_claim
    if check_split_income:
        # Charts A and B also require the adjusted income for a positive
        # refundable claim that depends on the other person's income.
        eligible_spouse = ((data.get("canadaWorkersBenefit") or {}).get("partner") or {}).get("isEligibleSpouse")
        split_income_claim = split_income_claim or (
            (partner_net is not None and t1[45200]) or (eligible_spouse and t1[45300]))
    renovation_total = 0
    for index, claim in enumerate(data.get("multigenerationalRenovations") or [], 1):
        expenses, reimbursed, other = (money(claim, field) for field in ("expenses", "reimbursed", "claimedByOthers"))
        allowable = min(expenses - reimbursed, 5000000)
        remaining = 5000000 - other
        amount = min(allowable, remaining)
        if amount:
            out.rows("Schedule 12", {1: expenses, 2: reimbursed, 3: allowable, 4: 5000000,
                                      5: other, 6: remaining, 7: amount}, f"Renovation {index}")
        renovation_total += amount
    t1[45355] = times(renovation_total, 145, 1000)
    if renovation_total:
        out.rows("Schedule 12", {"45354": renovation_total, 10: t1[45355]})
    t1[46800] = min(supplies_limit, money(data.get("educatorSupplies"), "expenses"))
    t1[46900] = times(t1[46800], 25)
    fertility = money(data.get("skFertility"), "expenses")
    t1[47900] = min(1000000, times(fertility, 50))
    if fertility:
        out.rows("SK479", {"61268": fertility, 9: t1[47900], 10: t1[47900]})
    t1[47600] = money(data, "taxInstalments")
    t1[45700] = employee_gst_rebate(data.get("employeeGstRebate"), job_costs, t1[21200] + employment, out)
    t1[48200] = sum(t1[row] for row in (43700, 44800, 45000, 45200, 45300, 45350, 45355,
                                        45700, 46900, 47600, 47900))
    t1[167] = t1[43500] - t1[48200]
    if t1[167] < 0:
        t1[48400] = -t1[167]
    if t1[167] > 0:
        t1[48500] = t1[167]
    if t5013 and not own_business:
        t1.pop(27, None)
    if t5013 and ("T776", "", "6") not in out:
        if not printed_box(t5013, "box117"):
            t1.pop(12599, None)
        if not printed_box(t5013, "box107", "box110", "box117"):
            t1.pop(12600, None)
    out.rows("T1", t1)
    # Missing issuer details block T691 Part 1 before the affected federal
    # credits are needed. For other T691 stops, a Saskatchewan or refundable
    # claim alone leaves the minimum-tax reason intact.
    if amt_reason and (not federal_split_income_claim or partnership_details_needed):
        return out, amt_reason
    if split_income_claim:
        raise Refusal("other person split income")
    return out, None


def check_fixtures(fixture_root=None, **features):
    from benefits import estimate_benefits

    compared = 0
    unimplemented = set()
    differences = []
    fixture_root = fixture_root or ROOT / "tests" / "returns"
    fixture_paths = sorted(fixture_root.rglob("*.json"))
    for path in fixture_paths:
        fixture = json.loads(path.read_text())
        label = str(path.relative_to(fixture_root))
        expected_refusal = {"MINIMUM_TAX_NEGATIVE_BASIC": "minimum tax negative basic",
                            "T4RIF_BOX22_CONFLICT": "RRIF box 22 at 65"}.get(fixture.get("expect"))
        try:
            rows, refusal = calculate(fixture["input"], **features)
        except Refusal as error:
            if str(error) != expected_refusal:
                differences.append((label, "refusal", fixture.get("expect"), str(error)))
            continue
        if refusal != expected_refusal:
            differences.append((label, "refusal", expected_refusal, refusal))
        for line in fixture["lines"]:
            key = (line["form"], line.get("part", ""), line["line"])
            if key not in rows:
                unimplemented.add(key)
                continue
            expected = (cents(line["amount"]) if "amount" in line else
                        line["count"] if "count" in line else
                        Fraction(*map(cents, line["ratio"].split("/"))))
            compared += 1
            if rows[key] != expected:
                differences.append((label, key, expected, rows[key]))
        if "benefitLines" in fixture:
            benefit = estimate_benefits(fixture["input"], rows["T1", "", "23600"],
                                        money(fixture["input"].get("partner"), "netIncome"))
            expected = {"|".join((line["form"], line.get("part", ""), line["line"])): cents(line["amount"])
                        for line in fixture["benefitLines"]}
            actual = benefit.get("rows", {})
            compared += len(expected.keys() & actual.keys())
            differences.extend((label, key, expected.get(key), actual.get(key))
                               for key in sorted(expected.keys() | actual.keys()) if expected.get(key) != actual.get(key))
    return len(fixture_paths), compared, unimplemented, differences


if __name__ == "__main__":
    import argparse
    import sys

    sys.dont_write_bytecode = True

    parser = argparse.ArgumentParser(description="Compare form arithmetic with hand-worked returns.")
    parser.add_argument("--fixtures", type=Path)
    parser.add_argument("--couple-cwb", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--partner-transfers", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--children", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--child-care", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--family-cwb", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--business-vehicle", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--child-disability", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--other-dependants", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--adult-dependants", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--infirm-adults", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--net-capital-losses", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--foreign-income", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--t3-slips", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--business-cca", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--support-payments", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--non-capital-losses", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--vehicle-cca-lease", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--rental-depreciation", action=argparse.BooleanOptionalAction, default=True)
    args = parser.parse_args()
    fixtures, compared, unimplemented, differences = check_fixtures(
        args.fixtures, couple_cwb=args.couple_cwb, partner_transfers=args.partner_transfers, children=args.children,
        child_care=args.child_care, family_cwb=args.family_cwb, business_vehicle=args.business_vehicle,
        child_disability=args.child_disability, other_dependants=args.other_dependants,
        adult_dependants=args.adult_dependants, infirm_adults=args.infirm_adults,
        net_capital_losses=args.net_capital_losses, foreign_income=args.foreign_income, t3_slips=args.t3_slips,
        business_cca=args.business_cca, support_payments=args.support_payments,
        non_capital_losses=args.non_capital_losses, vehicle_cca_lease=args.vehicle_cca_lease,
        rental_depreciation=args.rental_depreciation)
    print(f"{fixtures} hand-worked returns, {compared} amounts/counts/ratios, {len(differences)} differences")
    for difference in differences:
        print(*difference)
    if unimplemented:
        print("Fixture-only rows:", ", ".join("/".join(filter(None, row)) for row in sorted(unimplemented)))
    raise SystemExit(bool(unimplemented or differences))
