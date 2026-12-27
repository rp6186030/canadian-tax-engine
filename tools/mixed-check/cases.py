"""Invented 2025 returns. The oracle chooses boundary inputs before the engine runs."""

from copy import deepcopy
from fractions import Fraction
from random import Random

from benefits import CCB_LOWER, CCB_UPPER, CGEB_PHASE_IN, CGEB_PHASE_OUT
from oracle import (AGRI_ALLOWABLE_LINES, AGRI_INCOME_LINES, AGRI_OTHER_LINES,
                    BUSINESS_EXPENSES, BUSINESS_HOME_COSTS, BUSINESS_INVENTORY, FARM_EXPENSE_LINES, FARM_INCOME_LINES, FARM_LAND_HISTORY_GAINS,
                    GST_FIELDS, LIMITS,
                    DIVIDEND_BOXES, JOINT_SLIP_CODES, RENTAL_EXPENSES, RRSP_BOXES, T3_AMOUNTS, T5_AMOUNTS,
                    Ledger, Refusal, boxes, business_investment_loss,
                    calculate, cents, clergy_residence, cpp_months, foreign_pension_income,
                    cca_columns, dividend_box_error, eligible_pension_withholding, equipment_cca_columns,
                    joint_investment_activity, joint_slip, money, pension_split_limit, positive,
                    RENTAL_BUILDINGS, rental_groups, rental_ownership, rental_property_rows, rounded, schedule_3, t2205, t777, times)

ORIGINAL_PARTS = ("moving", "EI", "T5007", "tips", "gains", "T4A", "employment", "RRSP income", "rental", "OAS")
PERSON_PARTS = (*ORIGINAL_PARTS, "self-employment", "private pensions", "GST370")
PARTS = (*PERSON_PARTS, "partner",
         "couple CWB", "partner transfers", "pension split transferring", "pension split receiving", "children",
         "child care", "family CWB", "business vehicle", "child disability", "other dependants", "adult dependants",
         "infirm adults", "net capital losses", "foreign income", "T3", "equipment CCA", "support payments",
         "non-capital losses", "vehicle CCA", "vehicle lease", "rental CCA", "benefits", "FHSA withdrawals",
         "disability supports", "northern residents", "farming", "security options", "Forces or police",
         "farm machinery", "T4 commissions", "commission expenses", "workers compensation repayment",
         "emergency volunteer pay", "wage-loss replacement", "farm loss", "earlier restricted farm loss",
         "business investment loss", "clergy residence", "clergy provided", "clergy owned or rented", "clergy both homes",
         "farm programs", "AgriInvest Fund 2", "child care study", "earlier T4A fees", "co-owned rental", "home sale",
         "joint investments", "home from spouse", "rental sale", "spousal plan", "RDSP",
         "equipment sale", "minimum tax", "minimum tax carryover", "foreign pension", "farm land sale", "T5013",
         "farm building sale", "farm structure sale", "CPP disability")
SLIP_KEYS = ("t4Slips", "t5Slips", "t4eSlips", "t5007Slips", "t4aSlips", "t4rspSlips", "t4rifSlips", "t3Slips")
MOVE_COSTS = ("transportationAndStorage", "travel", "travelAccommodation", "travelMeals", "temporaryAccommodation",
              "temporaryMeals", "leaseCancellation", "incidentalCosts", "vacantHomeCosts", "realEstateCommission",
              "sellingLegalFees", "advertising", "otherSellingCosts", "buyingLegalFees", "transferTaxes",
              "reimbursementNotInIncome", "newWorkIncome", "newWorkDeductions")
EMPLOYMENT_COSTS = ("legalFees", "lodging", "parking", "officeSupplies", "otherExpenses")


def dollars(amount):
    return f"{'-' if amount < 0 else ''}{abs(amount) // 100}.{abs(amount) % 100:02d}"


def amounts(**values):
    return {key: dollars(value) for key, value in values.items()}


def t4(pay, taxable_cpp=True, premiums=True, withholding=0, rpp=0, dues=0, gifts=0, cpp_month_count=12):
    pensionable = times(pay, cpp_month_count, 12) if taxable_cpp else 0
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


def t4a(award=0, resp=0, grant=0, withholding=0, other=0, **extra):
    return {**amounts(box105=award, box042=resp, box130=grant, box022=withholding, box028=other),
            "hasOtherBoxes": False, **extra}


def rif(income=0, other=0, withheld=0):
    return amounts(box16=income, box22=other, box28=withheld)


def business(sales=0, kind="business", other=0, inventory=None, home=None, confirmed=True, **expenses):
    return {**amounts(sales=sales, otherIncome=other), "kind": kind, "meetsConditions": confirmed,
            "expenses": dict.fromkeys(BUSINESS_EXPENSES, "0.00") | amounts(**expenses),
            "goodsSold": None if kind != "business" else dict.fromkeys(BUSINESS_INVENTORY, "0.00") | amounts(**(inventory or {})),
            "homeOffice": None if home is None else
            dict.fromkeys((*BUSINESS_HOME_COSTS, "personalPart", "carriedForward"), "0.00") | amounts(**home)}


def farm_stock(purchased=0, market=0, optional=0):
    return amounts(purchasedValue=purchased, fairMarketValue=market, optional=optional)


def farm(income=None, expenses=None, *, method="cash", stock=None, home=None, confirmed=True, loss_type=None):
    return {"agriPrograms": False, "method": method, "income": amounts(**(income or {})),
            "expenses": amounts(**(expenses or {})), "inventory": stock, "homeOffice": home,
            "meetsConditions": confirmed} | ({"lossType": loss_type} if loss_type is not None else {})


def sample_earlier_t4a_fees(inputs, parts, index):
    if index // 5 % 5 == 4:
        return
    if entry := inputs.get("selfEmployment"):
        commission = entry["kind"] == "commission"
        box = "box020" if commission else "box048"
        current = money(entry, "sales")
        if commission:
            entry["commissionMethod"] = "accrual"
    elif (entry := inputs.get("farming")) and not entry["agriPrograms"] and entry["method"] == "accrual":
        box, current = "box048", money(entry.get("income"), "9601")
    else:
        return
    slips = inputs.setdefault("t4aSlips", [])
    available = positive(current - boxes(slips, box))
    earlier = (1, 9307, 310050)[index // 3 % 3]
    current_part = min(available, (0, 193, 43001)[index // 7 % 3])
    slips.append(t4a(withholding=times(earlier + current_part, 10),
                     **amounts(**{box: earlier + current_part})))
    entry["t4aReportedEarlier"] = dollars(earlier)
    parts.append("earlier T4A fees")


def earlier_t4a_boundaries():
    parts = ["earlier T4A fees", "T4A"]
    base = {"birthYear": 1990, "birthMonth": 6, "t4Slips": [t4(1500000)]}
    for label in ("business", "professional", "commission accrual", "commission cash", "commission blank",
                  "farm accrual", "farm cash", "T1163 accrual", "T1163 cash"):
        is_farm = label.startswith(("farm", "T1163"))
        section = "farming" if is_farm else "selfEmployment"
        commission = label.startswith("commission")
        box = "box020" if commission else "box048"
        for earlier in ("omit", None, 0, 1, 5001, 20001, 20002):
            for current in (0, 14999, 15000, 15001, 20001):
                if is_farm:
                    entry = farm({"9601": current}, method=label.split()[-1])
                    if label.startswith("T1163"):
                        entry.update(agriPrograms=True)
                else:
                    entry = business(current, "commission" if commission else label)
                    if commission and not label.endswith("blank"):
                        entry["commissionMethod"] = label.split()[-1]
                if earlier != "omit":
                    entry["t4aReportedEarlier"] = None if earlier is None else dollars(earlier)
                inputs = base | {section: entry, "t4aSlips": [
                    t4a(withholding=1007, **amounts(**{box: 12000})),
                    t4a(withholding=300, **amounts(**{box: 8001}))]}
                yield f"Earlier T4A {label}, prior {earlier}, current {current}", inputs, parts
    yield "Earlier fees without any T4A", base | {"selfEmployment": business() | amounts(t4aReportedEarlier=1)}, parts
    yield "Earlier fees with only box 022", base | {"farming": farm(method="accrual") | amounts(t4aReportedEarlier=1),
                                                   "t4aSlips": [t4a(withholding=300)]}, parts
    yield "Earlier commissions with fees only in box 048", base | {
        "selfEmployment": business(20001, "commission")
        | {"commissionMethod": "accrual", **amounts(t4aReportedEarlier=1)},
        "t4aSlips": [t4a(**amounts(box048=20001))]}, parts
    yield "Earlier farm fees with commissions only in box 020", base | {
        "farming": farm({"9601": 20001}, method="accrual") | amounts(t4aReportedEarlier=1),
        "t4aSlips": [t4a(**amounts(box020=20001))]}, parts
    for prior in (4500, 5000):
        yield f"Current farm and earlier business, prior {prior}", base | {
            "farming": farm({"9371": 500000}), "selfEmployment": business(5000 - prior) | amounts(t4aReportedEarlier=prior),
            "t4aSlips": [t4a(**amounts(box048=5000))]}, [*parts, "farming", "self-employment"]
        yield f"Current business and earlier farm, prior {prior}", base | {
            "farming": farm({"9601": 5000 - prior}, method="accrual") | amounts(t4aReportedEarlier=prior),
            "selfEmployment": business(500000), "t4aSlips": [t4a(**amounts(box048=5000))]}, [*parts, "farming", "self-employment"]
    for section in ("farming", "selfEmployment"):
        entry = farm(method="accrual", confirmed=False) if section == "farming" else business(confirmed=False)
        yield f"Unconfirmed former activity in {section}", base | {
            section: entry | amounts(t4aReportedEarlier=5000),
            "t4aSlips": [t4a(withholding=300, **amounts(box048=5000))]}, parts
    inputs = base | {
        "maritalStatus": "married", "partner": partner(1500000, claim=False),
        "dependentChildren": [dependent_child(claim="none")],
        "selfEmployment": business(750001, "commission", supplies=120003)
        | {"commissionMethod": "accrual", **amounts(t4aReportedEarlier=50001)},
        "t4aSlips": [t4a(withholding=13001, **amounts(box020=350003))],
        "canadaWorkersBenefit": worker() | {"partner": cwb_partner(1500000), "hasEligibleDependant": True},
    }
    inputs["benefits"] = benefit_request(inputs, [benefit_child(2021, 4)])
    yield "Earlier commissions beside couple CWB and benefits", inputs, [*parts, "partner", "couple CWB", "benefits"]


def agri_farm(income=None, expenses=None, **options):
    return farm(income, expenses, **options) | {"agriPrograms": True}


def agri_home(**costs):
    return dict.fromkeys((*BUSINESS_HOME_COSTS, "carriedForward"), "0.00") | amounts(**costs)


def sample_agri_programs(inputs, parts, index):
    if index % 19 in (1, 3, 6, 10):
        inputs["agriInvest"] = amounts(fund2=(1, 10049, 84351, 273703)[index // 19 % 4])
        parts.append("AgriInvest Fund 2")
    farm_entry = inputs.get("farming")
    if not farm_entry or index // 9 % 4 == 1:
        return
    # Move the same invented commodity sales and farm costs to the
    # corresponding groups on T1163. The separate crop rent stays on T776.
    income, expenses = farm_entry["income"], farm_entry["expenses"]
    agri_income = {code: cents(value) for code, value in income.items() if code in AGRI_INCOME_LINES}
    agri_income["9950"] = sum(cents(value) for code, value in income.items() if code not in AGRI_INCOME_LINES)
    agri_expenses = {code: cents(value) for code, value in expenses.items()
                     if code in (*AGRI_ALLOWABLE_LINES, *AGRI_OTHER_LINES)}
    agri_expenses["9896"] = agri_expenses.get("9896", 0) + sum(
        cents(value) for code, value in expenses.items() if code not in agri_expenses)
    method = farm_entry["method"]
    profile = index // 7
    if method == "accrual":
        if profile % 3 == 0:
            agri_income["9544"] = agri_income.get("9544", 0) + agri_income["9950"] + 12049
            agri_income["9950"] = -12049
        if profile % 4 in (0, 1):
            agri_expenses["9960"] = -9049
            agri_expenses["9896"] += 9049
    elif profile % 3 == 1:
        # Custom feeding is a commodity-list amount, including when paid
        # on a T4A. Move the full invented charge out of farm contract work.
        agri_income["9950"] += agri_income.pop("9601", 0)
    home = farm_entry.get("homeOffice")
    if home:
        current = money(home, *BUSINESS_HOME_COSTS)
        farm_share = positive(current - money(home, "personalPart"))
        home = agri_home(**{field: times(money(home, field), farm_share, current) if current else 0
                            for field in BUSINESS_HOME_COSTS}, carriedForward=money(home, "carriedForward"))
    inputs["farming"] = agri_farm(agri_income, agri_expenses, method=method, stock=farm_entry.get("inventory"),
                                  loss_type=farm_entry.get("lossType") or "main", home=home)
    parts.append("farm programs")


def agri_boundaries():
    parts = ["farm programs"]
    base = {"birthYear": 1990, "birthMonth": 6, "t4Slips": [t4(4100000)]}
    yield "Agri program status unsure", base | {"farming": {"agriPrograms": True}}, parts
    yield "Agri program operating conditions unconfirmed", base | {
        "farming": agri_farm({"9950": 2800000}, confirmed=False)}, parts
    yield "T1163 has a separate business", base | {
        "farming": agri_farm({"9950": 2800000}), "selfEmployment": business(350001)}, [*parts, "self-employment"]

    for program_farm in (None, farm({"9371": 1900000}), agri_farm({"9950": 1900000})):
        for fund2 in (-1, 0, 1, 178347):
            label = "T1163" if (program_farm or {}).get("agriPrograms") else "T2042" if program_farm else "no farm"
            yield f"AGR-1 Fund 2 {fund2} cents with {label}", base | {
                "farming": program_farm, "agriInvest": amounts(fund2=fund2),
                "otherInterest": amounts(noSlip=21201, onTaxRefund=0, creditedNotReceived=0)}, [
                    "AgriInvest Fund 2", *(parts if label == "T1163" else ())]

    for total_a in (0, 1000000):
        lines = {"9950": total_a, "9601": 110000, "9611": 25000, "9614": 12500, "9600": 70000}
        ceiling = sum(lines.values()) + (LIMITS["agri_custom_feeding_rounding"] if total_a else 0)
        for delta in (-1, 0, 1):
            yield f"T1163 box 048 at cash limit, Total A {total_a}, delta {delta:+d}", base | {
                "farming": agri_farm(lines),
                "t4aSlips": [t4a(**amounts(box048=ceiling + delta))]}, [*parts, "T4A"]
    # Fees already reported when earned are excluded under accrual.
    for earnings in (0, 249, 250, 251, 2740049):
        for expenses in (-251, -250, -249, 249, 250, 251):
            for sign in (-1, 1):
                yield f"T1163 accrual Totals A {sign * earnings} and C {expenses}", base | {
                    "farming": agri_farm({"9950": sign * earnings, "9544": 5000001},
                                         {"9960": expenses, "9662": 1621051},
                                         method="accrual", loss_type="main"),
                    "t4aSlips": [t4a(**amounts(box048=6000000))]}, [*parts, "T4A"]
    for field in ("9950", "9960"):
        yield f"Cash T1163 refuses a negative {field}", base | {
            "farming": agri_farm({"9950": -50 if field == "9950" else 500000},
                                 {"9960": -50} if field == "9960" else None)}, parts

    for purchase in (298049, 298050, 298051):
        # T1175 row 9 turns $600 of pre-office profit into a loss.
        # Row 10 is carried separately after the mandatory inventory base.
        yield f"T1163 home expense and inventory, purchased stock {purchase}", base | {
            "farming": agri_farm({"9950": 1800000}, {"9960": 1740000},
                                 stock=farm_stock(purchase, 530050, 142051),
                                 home=agri_home(heat=320149, other=41550, carriedForward=99950), loss_type="main")}, parts
    for loss in (249900, 250000, 250100, 3249900, 3250000, 3250100):
        yield f"T1163 restricted loss before T1 at {loss} cents", base | {
            "farming": agri_farm({"9950": 1000000}, {"9960": 1000000 + loss},
                                 stock=farm_stock(), loss_type="restricted")}, parts
    yield "T1163 prior restricted loss with positive farm result", base | {
        "farming": agri_farm({"9950": 835001}, {"9960": 335050}),
        "restrictedFarmLosses": non_capital_loss(540001, 125050)}, [*parts, "earlier restricted farm loss"]

    for financing in ("lease", "loan"):
        for delta in (-1, 0, 1):
            vehicle = vehicle_claim(14000, 21000, fuel=220001, parking=2949 + delta)
            if financing == "lease":
                vehicle["lease"] = vehicle_lease(310051, 4353001, year=2024, days=156)
            else:
                vehicle["interest"] = {"amount": dollars(169999 + delta), "days": 116, "vehicle": "passengerAfter2023"}
            yield f"T1163 vehicle {financing}, rounding delta {delta:+d}", base | {
                "farming": agri_farm({"9950": 2900000}), "businessVehicle": vehicle}, [*parts, "business vehicle"]
    for financing in (99, 100, 101):
        yield f"T1163 line 9829 at half a dollar, loan interest {financing} cents", base | {
            "farming": agri_farm({"9950": 2900000}),
            "businessVehicle": vehicle_claim(1, 2, interest={
                "amount": dollars(financing), "days": 365, "vehicle": "notPassenger"})}, [*parts, "business vehicle"]
    for delta in (-1, 0, 1):
        classes = (farm_cca_class("8", 600050, sales=((7100000, 820050 + delta, 20000),), retained=False),
                   farm_cca_class("50", 245550, sales=((685000, 50149 + delta, 0),), retained=False),
                   farm_cca_class("10", additions=1680450 + delta))
        yield f"T1175 recapture and terminal loss, sale delta {delta:+d}", base | {
            "farming": agri_farm({"9950": 4500000}, {"9896": 53750}),
            "farmCca": cca_entry(*classes, days=319)}, [*parts, "farm machinery"]

    inputs = base | {
        "farming": agri_farm({"9950": 2100000, "9544": 800051}, {"9960": 930051}, home=agri_home(heat=96549)),
        "rentalIncome": rental(450003, insurance=55001),
        "agriInvest": amounts(fund2=53701),
        "clergyResidence": clergy_claim(0, owned=clergy_owned(4100000, 920005)),
        "businessInvestmentLoss": investment_loss(270005, 160003, 31003),
        "disabilitySupports": disability_support_claim(150051, weeks=8),
        "medicalExpenses": medical_claim(750030),
        "dependentChildren": [dependent_child(claim="none")],
        "childCare": care_claim(120003, other=care_other_person(800000, weeks=8)),
        "maritalStatus": "married", "partner": partner(800000, claim=False),
        "canadaWorkersBenefit": worker() | {"partner": cwb_partner(800000)},
    }
    inputs["benefits"] = benefit_request(inputs, [benefit_child(2021, 3)])
    yield "T1163 with crop-share rent, clergy, T1436 and family benefits", inputs, [
        *parts, "rental", "clergy residence", "business investment loss", "child care", "partner", "benefits"]

    inputs, mixed = minimum_tax_profile(13)
    inputs["farming"] = agri_farm({"9950": 1250450}, {"9662": 450051}, home=agri_home(heat=53051))
    inputs["agriInvest"] = amounts(fund2=10051)
    found = set()
    for expense in minimum_tax_sweep(inputs, 13):
        inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
        delta = minimum_tax_delta(inputs)
        if abs(delta) <= 1 and delta not in found:
            found.add(delta)
            yield f"T1163 and Fund 2 at minimum tax {delta:+d} cents", deepcopy(inputs), mixed + parts
    if found != {-1, 0, 1}:
        raise ValueError(f"Missing minimum tax boundaries for T1163: {found}")


def sample_farm(inputs, parts, index, *, paired=False):
    profile, mode = divmod(index, 9)
    if mode >= 4 or boxes(inputs.get("t4aSlips", ()), "box020"):
        return
    replaced = inputs.pop("selfEmployment", None)
    if "self-employment" in parts:
        parts.remove("self-employment")
    income_line = ("9371", "9376", "9423", "9471", "9470", "9542")[profile % 6]
    receipts = (185001, 430003, 1600001, 540003, 900007, 1850001)[profile // 7 % 6]
    if paired:
        receipts = max(receipts, 850009)
    custom = boxes(inputs.get("t4aSlips", ()), "box048")
    if not custom and mode == 1:
        custom = 39003 + profile % 1000
        inputs.setdefault("t4aSlips", []).append(t4a(withholding=custom // 10, **amounts(box048=custom)))
    expenses = {"9664": receipts // 5, "9764": receipts // 10}
    method = "accrual" if mode == 3 else "cash"
    stock = None
    if mode == 2 and not paired:
        # The purchased stock can clear the cash loss even after the
        # vehicle and equipment costs are added. Optional stock can then add profit.
        expenses["9811"] = receipts + custom + 12003
        stock = farm_stock(6000000, 7500000, 0 if profile % 2 else 260007)
    elif mode == 1:
        expenses["9938"] = 3701
        stock = farm_stock(0, 250003, 12007)
    home = (replaced or {}).get("homeOffice")
    if home is None and profile % 5 == 0:
        home = dict.fromkeys((*BUSINESS_HOME_COSTS, "personalPart", "carriedForward"), "0.00") | amounts(
            heat=200001, electricity=90003, personalPart=275003, carriedForward=14001)
    inputs["farming"] = farm({income_line: receipts, "9601": custom}, expenses,
                             method=method, stock=stock, home=home)
    parts.append("farming")


def sample_farm_losses(inputs, parts, index, *, paired=False):
    farming = inputs.get("farming")
    if not farming:
        return
    profile, mode = divmod(index // 9 + 13 * (index % 9), 8)
    pay = boxes(inputs.get("t4Slips", ()), "box14")
    if mode < 4:
        if paired and (pay < 1200000 or inputs.get("disabilitySupports")):
            return
        loss = (15001, 250000, 250002, 418001, 920000, 3249999, 3250001)[profile % 7]
        if paired:
            loss = 44001 + index % 14000
        gross = sum(cents(value) for value in farming["income"].values())
        operating = sum(cents(value) for value in farming["expenses"].values())
        purchased = optional = 0
        if farming["method"] == "cash":
            if profile % 3:
                purchased, optional = 110003, 25001
            farming["inventory"] = farm_stock(purchased, purchased + 95003, optional)
        amount = positive(gross - operating + loss + purchased + optional)
        previous = money(farming["expenses"], "9811")
        farming["expenses"]["9811"] = dollars(previous + amount)
        farming["lossType"] = "main" if mode in (0, 2) else "restricted"
        parts.append("farm loss")
    elif mode == 4 and not money(farming.get("expenses"), "9811"):
        claimed = 43001 if paired else (1, 45003, 115001, 490005)[profile % 4]
        inputs["restrictedFarmLosses"] = non_capital_loss(
            claimed + 50000, claimed, rental_or_resource=(False, None, True)[profile % 3])
        parts.append("earlier restricted farm loss")


def cca_class(class_number, opening=0, additions=0, claim=None):
    return {"class": class_number, **amounts(openingUcc=opening, additions=additions),
            "claim": None if claim is None else dollars(claim)}


def cca_entry(*classes, days=365, confirmed=True):
    return {"days": days, "classes": list(classes), "meetsConditions": confirmed}


def farm_cca_class(class_number, opening=0, additions=0, claim=None, *, sales=(), retained=True):
    return cca_class(class_number, opening, additions, claim) | {
        "dispositions": [amounts(capitalCost=cost, proceeds=proceeds, sellingExpenses=expenses)
                         for cost, proceeds, expenses in sales],
        "hasPropertyAtYearEnd": retained,
    }


def sample_farm_machinery(inputs, parts, index, *, paired=False):
    if not inputs.get("farming") or (index // 9 + index) % 5 == 4:
        return
    equipment = inputs.get("businessCca") or {}
    vehicle = (inputs.get("businessVehicle") or {}).get("cca") or {}
    occupied = {item["class"] for item in equipment.get("classes", [])} | {vehicle.get("class")}
    available = [number for number in LIMITS["farm_cca"] if number not in occupied]
    profile = index // 9 + 13 * (index % 9)
    days = vehicle.get("days", equipment.get("days", (1, 180, 364, 365, 365)[profile % 5]))
    classes = []
    for offset in range(min(len(available), 1 + profile % 3)):
        number = available[(profile // 3 + offset) % len(available)]
        amount = (index * 337 + offset * 331) % (35000 if paired else 220000) + 1100
        opening = amount if profile % 7 else 0
        additions = 2 * amount + 1 if profile % 3 != 1 else 0
        mode = (profile // 5 + offset) % 6
        sales = ()
        retained = True
        if number != "6":
            if mode == 1:  # Continuing class or trade-in, including two sales.
                sales = ((amount, amount // 3 + 5, 5), (2 * amount, amount // 3, 0))
            elif mode == 2:  # Recapture with a retained item.
                sales = ((5 * amount, opening + additions + amount, 0),)
            elif mode == 3:  # Empty class with a terminal loss.
                opening, additions = amount, 0
                sales = ((2 * amount, amount // 2, 1),)
                retained = False
            elif mode == 4:  # Scrapped property with no proceeds.
                sales = ((3 * amount, 1, 1),)
            elif mode == 5:
                sales = ((amount, amount + 40001, 9003),)
        if not (opening or additions or sales):
            opening = amount
        claim = 0 if profile % 11 == 0 else None
        if claim is None and profile % 11 == 1 and retained:
            rate, numerator, denominator = LIMITS["farm_cca"][number]
            net_sales = sum(min(cost, proceeds - expenses) for cost, proceeds, expenses in sales)
            balance = positive(opening + additions - net_sales)
            base = balance + times(positive(additions - net_sales), numerator, denominator)
            claim = min(balance, times(base, rate * days, 36500)) // 2
        classes.append(farm_cca_class(number, opening, additions, claim, sales=sales, retained=retained))
    inputs["farmCca"] = cca_entry(*classes, days=days)
    parts.append("farm machinery")


def sample_equipment_cca(inputs, index, enabled, *, paired=False):
    if not enabled or not (inputs.get("selfEmployment") or inputs.get("farming")) or index % 5 == 4:
        return False
    days = (365, 214, 364, 1, 365, 181)[index // 5 % 6]
    classes = []
    class_numbers = tuple(LIMITS["equipment_cca"])
    for offset in range(index // 7 % 3 + 1):
        class_number = class_numbers[(index + offset) % 3]
        variation = (index * 223 + offset * 127) % (30000 if paired else 250000) + 1
        opening = variation // 2 if index % 3 != 0 else 0
        additions = variation if index % 3 != 1 else 0
        _, _, _, maximum = equipment_cca_columns(class_number, opening, additions, days)
        claim = (None, maximum // 2, min(1, maximum), maximum, 0)[(index // 3 + offset) % 5]
        classes.append(cca_class(class_number, opening, additions, claim))
    inputs["businessCca"] = cca_entry(*classes, days=days)
    return True


def sample_equipment_sales(inputs, parts, index):
    if any(row.get("dispositions") for row in (inputs.get("farmCca") or {}).get("classes", ())):
        parts.append("equipment sale")
    entry = inputs.get("businessCca")
    if not entry or not inputs.get("selfEmployment") or inputs.get("farming") or index % 3 == 2:
        return
    number = index // 3 % len(entry["classes"])
    row = entry["classes"][number]
    opening, additions = (money(row, field) for field in ("openingUcc", "additions"))
    size = max(1001, opening, additions)
    mode = index // 11 % 4
    price = (size // 2, size * 3 + 17, 0, size * 2 + 9)[mode]
    cost = (size, size * 2, size, size * 2)[mode]
    row.update(farm_cca_class(row["class"], opening, additions if mode != 2 else 0,
                              sales=((cost, price, min(price, 7)),), retained=mode != 2))
    parts.append("equipment sale")


def amt_carryover(available=0, from2018=0, claimed=0, *, confirmed=True):
    return {"meetsConditions": confirmed, **amounts(available=available, from2018=from2018, claimed=claimed)}


def sample_minimum_tax(inputs, parts, index, *, boost=None, paired=False):
    if boost is None:
        boost = index % 7 in (1, 4)
    if boost:
        gain = (52500001, 85000003, 132000007)[index // 7 % 3]
        entries = inputs.setdefault("capitalGains", {"dispositions": [], "meetsConditions": True})
        entries["dispositions"].extend(share_sale(gain)["dispositions"])
        parts.append("minimum tax")
        # A person with a large gain can receive OAS without GIS.
        if oas_slip := inputs.get("t4aOas"):
            oas_slip["box21"] = "0.00"
    elif not paired and index % 11 in (0, 1):
        inputs["minimumTaxCarryover"] = amt_carryover(180000 + index % 209, 42001, 0 if index % 2 else 10003)
        parts.append("minimum tax carryover")
    if (entry := inputs.get("rentalIncome")) and index % 11 != 2:
        # Each invented owner designates one-third of their allowable
        # interest and bank charges as qualifying interest.
        allowed = sum(rounded(min(money(group.get("expenses"), "interestAndBankCharges"),
                                  rental_property_rows(group)[1]) * rental_ownership(group)) // 3
                      for group in rental_groups(entry))
        entry["minimumTaxCarryingCharges"] = dollars(allowed)


def gst(*costs, confirmed=True):
    return {"meetsConditions": confirmed, **dict.fromkeys(GST_FIELDS, "0.00"),
            **{field: dollars(amount) for field, amount in zip(GST_FIELDS, costs)}}


def sample_business(random, pay, index):
    kind = random.choice(("business", "professional", "commission"))
    sale = random.choice((1, 349999, 350000, 350001, random.randrange(100000, 9500001)))
    base_cost = max(1, sale // 8)
    expenses = {key: random.randrange(base_cost // 3 + 1) for key in ("meals", "insurance", "supplies", "rent")}
    if index % 7 == 0:
        expenses["repairs"] = sale + random.randrange(max(1, min(900000, pay // 2)))
    inventory = None
    if kind == "business" and index % 3:
        inventory = dict(openingInventory=base_cost, purchases=base_cost, closingInventory=random.randrange(base_cost * 3))
    home = None
    if index % 5 == 0:
        home = dict(heat=base_cost, electricity=base_cost, personalPart=base_cost // 2, carriedForward=10001)
    return business(sale, kind, inventory=inventory, home=home, **expenses)


def oas(pension=0, recovered=0, supplement=0, withheld=0):
    return amounts(box18=pension, box20=recovered, box21=supplement, box22=withheld)


def cpp(retirement=0, survivor=0, disability=0, post_retirement=0, withheld=0):
    total = retirement + survivor + disability + post_retirement
    return amounts(box14=retirement, box15=survivor, box16=disability, box18=0,
                   box19=post_retirement, box20=total, box22=withheld)


def cpp_disability(excluded, amount):
    entry = cpp(disability=amount)
    if excluded is not None:
        entry["box21"] = excluded
    return entry


def sample_cpp_disability(rng, inputs, parts, index):
    if rng.randrange(4) or inputs.get("t4aP") or inputs.get("cppElection"):
        return
    year = inputs["birthYear"]
    slips = inputs.get("t4Slips") or ()
    pay = boxes(slips, "box14", "box26")
    business_entries = (inputs.get("selfEmployment") or inputs.get("farming")
                        or any(money(slip, "box104", "box116") for slip in inputs.get("t5013Slips") or ()))
    if not pay and not business_entries and index % 8 == 0 and 1955 <= year <= 2006:
        profit = rng.choice((-169967, 0, 219789, 350000, 350005, 350006, 758711))
        inputs["selfEmployment"] = business(900000, supplies=900000 - profit)
        business_entries = True
        parts.append("self-employment")
        if index % 16 == 0 and not slips:
            inputs["t4Slips"] = [t4(0) | amounts(box16=121, box16A=27)]

    working = pay or business_entries or boxes(slips, "box16", "box16A")
    if not working:
        return
    if not (1960 <= year <= 2006 or not pay and year < 1955):
        return
    excluded = rng.randrange(1, 13)
    disability = excluded * rng.randrange(45001, 135001)
    retirement = rng.randrange(120001, 750001) if year == 1960 or year <= 1965 and index % 7 == 0 else 0
    inputs["t4aP"] = cpp(retirement=retirement, disability=disability)
    if index % 5:
        inputs["t4aP"]["box21"] = excluded
    inputs.setdefault("questions", {})["cppDisabilityPension"] = index % 3 != 0
    parts.append("CPP disability")


def cpp_disability_boundaries():
    base = {"birthYear": 1982, "birthMonth": 6}
    pay = [t4(4060007) | amounts(box16=240002, box16A=13601)]
    enterprise = business(5400007, supplies=128003)
    agricultural = farm({"9370": 4200005}, {"9764": 140003})
    partnership = [t5013_slip("0", **amounts(box104=1712345))]
    parts = ["CPP disability"]
    earnings = (
        ("pay", {"t4Slips": pay}, []),
        ("business only", {"selfEmployment": enterprise}, ["self-employment"]),
        ("pay and business", {"t4Slips": pay, "selfEmployment": enterprise}, ["self-employment"]),
        ("farm only", {"farming": agricultural}, ["farming"]),
        ("partnership only", {"t5013Slips": partnership, "t5013Conditions": True}, ["T5013"]),
        ("pay, farm and partnership", {"t4Slips": pay, "farming": agricultural,
                                       "t5013Slips": partnership, "t5013Conditions": True}, ["farming", "T5013"]),
    )
    for excluded in range(1, 13):
        for label, work, other_parts in earnings:
            data = base | work | {"t4aP": cpp_disability(excluded, excluded * 97921),
                                  "questions": {"cppDisabilityPension": excluded % 2 == 0}}
            yield f"CPP disability: {excluded} excluded months, {label}", data, parts + other_parts

    for months in (None, 4, 12):
        for label, slip in (("blank box 26", pay[0] | {"box26": None}),
                            ("zero box 26, actual CPP and CPP2", pay[0] | amounts(box26=0)),
                            ("zero box 26, no deductions", t4(4060007, taxable_cpp=False))):
            yield f"CPP disability: {months} excluded months, {label}", base | {
                "t4aP": cpp_disability(months, 400001), "t4Slips": [slip]}, parts
    for profit in (0, *range(349999, 350009), 350099, 350100, 880000):
        for slips in ([], [t4(1700000, taxable_cpp=False)], [t4(0) | amounts(box16=1, box16A=1)]):
            profile = "no T4" if not slips else "zero pensionable wages" if money(slips[0], "box14") else "CPP only"
            yield f"CPP disability without box 21: business {dollars(profit)}, {profile}", base | {
                "t4aP": cpp_disability(None, 500005), "selfEmployment": business(profit),
                "t4Slips": slips}, parts + ["self-employment"]
    for excluded in (None, 1, 6, 12):
        for profit in (0, -550001, 350000, 350001):
            claim = base | {"t4aP": cpp_disability(excluded, 880000),
                            "selfEmployment": business(1000000, supplies=1000000 - profit)}
            yield f"CPP disability: {excluded} excluded, business net {dollars(profit)}", claim, parts + ["self-employment"]
    for year, month in ((1953, 6), (1960, 6), (1960, 12), (1963, 6)):
        for excluded in (None, 4):
            pension = cpp(retirement=170023, disability=480019)
            if excluded is not None:
                pension["box21"] = excluded
            for profit in (-146731, 0, 349999, 350000, 350005, 350006, 743729):
                for profile, slips in (("no T4", []), ("deductions only", [t4(0) | amounts(box16=123, box16A=29)])):
                    yield f"CPP both benefits: born {year}-{month:02}, box 21 {excluded}, {profile}, net {dollars(profit)}", {
                        "birthYear": year, "birthMonth": month, "t4aP": pension, "t4Slips": slips,
                        "selfEmployment": business(1100000, supplies=1100000 - profit),
                    }, parts + ["self-employment"]
    for excluded in (None, 4):
        pension = cpp(retirement=170023, disability=480019)
        if excluded is not None:
            pension["box21"] = excluded
        yield f"CPP both benefits with pay, box 21 {excluded}", base | {
            "birthYear": 1963, "t4aP": pension, "t4Slips": pay,
        }, parts
    yield "CPP disability with no work and no box 21", base | {"t4aP": cpp(disability=200000)}, parts
    job = base | {"t4Slips": pay, "t4aP": cpp_disability(6, 620007)}
    for label, changes in (
        ("turned 18", {"birthYear": 2007}),
        ("under 18", {"birthYear": 2008}),
        ("turned 65, count ends in birthday month", {"birthYear": 1960}),
        ("turned 65, disability ended earlier", {"birthYear": 1960, "t4aP": cpp_disability(4, 420003)}),
        ("turned 65, no count", {"birthYear": 1960, "t4aP": cpp_disability(None, 420003)}),
        ("turned 65, count exceeds age", {"birthYear": 1960, "birthMonth": 5}),
        ("turned 65 in December", {"birthYear": 1960, "birthMonth": 12, "t4aP": cpp_disability(12, 1220007)}),
        ("turned 70", {"birthYear": 1955}),
        ("retirement conversion", {"birthYear": 1960, "t4aP": cpp(retirement=150000, disability=400000) | {"box21": 4}}),
        ("retirement with election", {"birthYear": 1960, "t4aP": cpp(retirement=150000, disability=400000) | {"box21": 4},
                                      "cppElection": cpp_election("electedIn2025", 9, False)}),
        ("QPP", {"questions": {"cppBenefits": True}}),
        ("prior years", {"questions": {"cppBenefits": True}}),
        ("missing slip", {"t4aP": None, "questions": {"cppDisabilityPension": True}}),
        ("zero disability benefit", {"t4aP": cpp() | {"box21": 6}}),
        ("zero excluded months", {"t4aP": cpp_disability(0, 400000)}),
        ("thirteen excluded months", {"t4aP": cpp_disability(13, 400000)}),
        ("fractional excluded months", {"t4aP": cpp_disability(2.5, 400000)}),
    ):
        yield f"CPP disability stop and age controls: {label}", job | changes, parts

    for excluded in (1, 6, 12):
        # Test the benefit as income once, with work and study expenses and
        # the same earnings that flow to Schedule 6 and the medical worksheet.
        data = base | {"t4Slips": [t4(1450000)], "t4aP": cpp_disability(excluded, 430007),
                       "dependentChildren": [dependent_child(claim="childAmount")],
                       "childCare": care_claim(630000), "medicalExpenses": medical_claim(340001),
                       "disabilitySupports": disability_support_claim(180000, weeks=12),
                       "canadaWorkersBenefit": worker() | {"hasEligibleDependant": True}}
        data["benefits"] = benefit_request(data, [benefit_child(2021, 6)])
        yield f"CPP disability with T778, T929, 45200, Schedule 6 and July benefits: {excluded} months", data, (
            parts + ["children", "child care", "disability supports", "family CWB", "benefits"])
        # CPP disability is T778 earned income but not working income for
        # Schedule 6 or earnings for the medical supplement and T929 line 4.
        study = deepcopy(data)
        study["t4Slips"] = [t4(300005)]
        study["canadaWorkersBenefit"] = worker() | {"hasEligibleDependant": True}
        yield f"CPP disability and low earnings: {excluded} months", study, (
            parts + ["children", "child care", "disability supports", "family CWB", "benefits"])


def cpp_election(status="none", month=None, all_year=True):
    return {"receivedRetirementPensionAllYear": all_year, "status": status, "month": month}


def sample_pension_stops(rng, inputs, parts, index):
    if (pension := inputs.get("t4aOas")) and index % 4 != 2:
        pension.update(amounts(box23=rng.randrange(1, 150001)))
        if index % 4 == 0:
            pension["box22"] = None
        parts.append("OAS Quebec withholding")

    slips = inputs.get("t4Slips") or ()
    has_business = (inputs.get("selfEmployment") is not None or inputs.get("farming") is not None
                    or any(slip.get(box) is not None for slip in inputs.get("t5013Slips") or ()
                           for box in ("box104", "box116")))
    if (index % 3 and not has_business and inputs.get("cppElection") and boxes(slips, "box14")
            and not money(inputs.get("t4aP"), "box16")):
        for slip in slips:
            slip.update(amounts(box26=0, box16=0, box16A=0))
        inputs.pop("cppElection")
        if index % 3 == 1:
            inputs.setdefault("questions", {})["cppPensionStarted"] = True
        parts.append("CPP election omitted on zero pensionable earnings")


def t4rsp(meets_conditions=True, **values):
    return {**dict.fromkeys(RRSP_BOXES, "0.00"), **amounts(**values),
            "hasOtherAmounts": False, "meetsConditions": meets_conditions}


def spousal_plan(contributions=None, *, prior=None, rrsp=0, rrif=0, confirmed=True):
    received = None if contributions is None else amounts(**{
        f"contributions{year}": amount for year, amount in zip((2023, 2024, 2025), contributions, strict=True)
    }) | {"prior": prior}
    return amounts(line10=rrsp, line21=rrif) | {"received": received, "meetsConditions": confirmed}


def spousal_rrif(income, excess, withheld=0):
    return rif(income, withheld=withheld) | {"spousal": True, "box24": None if excess is None else dollars(excess)}


def rdsp_amounts(inputs, income=0, repaid=0, withheld=0):
    if income or withheld:
        inputs.setdefault("t4aSlips", []).append(t4a(withholding=withheld, **amounts(box131=income)))
    if repaid:
        inputs["rdspRepayment"] = confirmation(amount=repaid)


def sample_rdsp(inputs, parts, index, *, partner_fields=True):
    profile, mode = divmod(index, 7)
    if mode < 4:
        income, repaid = ((450007, 0), (0, 65103), (1600007, 47003), (47003, 1200007))[mode]
        rdsp_amounts(inputs, income, repaid, withheld=income // 10)
        parts.append("RDSP")
    if partner_fields and (other := inputs.get("partner")) and (mode in (0, 2, 4, 5)):
        income, repaid = ((900013, 0), (750007, 111007), (0, 45001))[profile % 3]
        other.update(amounts(rdspIncome=income, rdspRepayment=repaid))
        if "RDSP" not in parts:
            parts.append("RDSP")


def add_spousal_withdrawals(inputs, profile, *, for_couple=False):
    mode = profile % 3
    if mode != 1:
        inputs.setdefault("t4rspSlips", []).append(t4rsp(box22=250003, box30=50001) | {"spousal": True})
    if mode != 0:
        # Include the whole box 16 while using the excess for attribution.
        taxed = 0 if for_couple and inputs.get("pensionSplit", {}).get("role") == "transferring" else 75003
        inputs.setdefault("t4rifSlips", []).append(spousal_rrif(880007, 350003, taxed))
    if inputs.get("partner") is None:
        return
    used_before = profile % 4 == 0
    prior = amounts(available2021=50001, available2022=130001, attributed2023=110003, attributed2024=190009) if used_before else None
    contributions = ((170003, 240001, 120001), (0, 0, 350003), (1, 0, 0), (0, 0, 0))[profile // 3 % 4]
    if used_before:
        contributions = (290003, 240001, 120001)
    inputs["spousalPlan"] = spousal_plan(contributions, prior=prior)


def sample_spousal_plan(inputs, parts, index):
    profile, mode = divmod(index, 5)
    if mode in (0, 1, 2):
        add_spousal_withdrawals(inputs, profile)
        parts.append("spousal plan")
    if mode in (1, 3) and inputs.get("partner"):
        plan = inputs.setdefault("spousalPlan", spousal_plan())
        plan.update(amounts(line10=101003 if profile % 3 != 1 else 0, line21=181007 if profile % 3 != 0 else 0))
        if "spousal plan" not in parts:
            parts.append("spousal plan")


def rental(rents=0, other_income=0, personal=0, meets_conditions=True, **expenses):
    return {**amounts(grossRents=rents, otherIncome=other_income, personalPortion=personal),
            "expenses": {**dict.fromkeys(RENTAL_EXPENSES, "0.00"), **amounts(**expenses)},
            "meetsConditions": meets_conditions}


def land_sale(kind, year, proceeds, basis, costs=0):
    return {"type": kind, "yearAcquired": year, "meetsConditions": True,
            **amounts(proceeds=proceeds, adjustedCostBase=basis, outlaysAndExpenses=costs)}


def home_sale(year, proceeds, designated=(), *, basis=None, costs=None, held=None, events=()):
    entry = {"type": "home", "yearAcquired": year, **amounts(proceeds=proceeds),
             "meetsConditions": True, "designatedYears": list(designated)}
    if designated:
        entry["designationConfirmed"] = True
    entry.update({field: dollars(value) for field, value in (("adjustedCostBase", basis), ("outlaysAndExpenses", costs))
                  if value is not None})
    if held is not None:
        entry["held365Days"] = held
        if not held:
            entry["lifeEvents"] = list(events)
    return entry


def transferred_home(year, transferred, proceeds, prior=(), later=(), *, kind="death", joint=False,
                     carried=None, basis=None, costs=None, held=None, events=(), gain_is_mine=None):
    sale = home_sale(year, proceeds, later, basis=basis, costs=costs, held=held, events=events)
    transfer = {"kind": kind, "yearTransferred": transferred, "joint": joint, "principalYears": list(prior),
                "rolloverConfirmed": True}
    if prior:
        sale["designationConfirmed"] = True
    if carried is not None:
        transfer.update(amounts(adjustedCostBase=carried))
    if gain_is_mine is not None:
        transfer["gainIsMine"] = gain_is_mine
    return sale | {"spouseTransfer": transfer}


def sampled_spouse_home(index, proceeds):
    mode = index // 3 % 6
    if mode == 0:
        return [transferred_home(2020, 2022, proceeds, (2020, 2021), range(2022, 2026), joint=True)]
    if mode == 1:
        return [transferred_home(2018, 2024, proceeds, range(2018, 2024), (2024,), held=False, events=(1,))]
    if mode == 2:
        return [transferred_home(2018, 2024, proceeds, (2020, 2021), (2024,), kind="living",
                                 carried=625001, basis=75000, costs=14999, held=True, gain_is_mine=True)]
    if mode == 3:
        return [transferred_home(2020, 2022, proceeds, (2020,), (2024, 2025), kind="living", joint=True,
                                 carried=400001, basis=330003, costs=3201, gain_is_mine=True),
                home_sale(2022, 910021, (2022, 2023), basis=760001, costs=3307)]
    if mode == 4:
        return [transferred_home(2020, 2023, proceeds, (2020, 2022), joint=True,
                                 carried=350001, basis=400003, costs=3201)]
    return [transferred_home(2019, 2023, proceeds, carried=98321, basis=1891, costs=301)]


def sample_home_sales(inputs, parts, index):
    if index % 7 == 6:
        return
    profile = index // 3 % 8
    proceeds = (850001, 940003, 35000001, 52000000)[index // 7 % 4]
    if index % 3 != 2 and inputs["birthYear"] <= 2001:
        sales = sampled_spouse_home(index, proceeds)
        parts.append("home from spouse")
    elif profile == 0:
        sales = [home_sale(2022, proceeds, range(2022, 2026))]
    elif profile == 1:
        sales = [home_sale(2023, proceeds, (2023, 2024))]
    elif profile == 2:
        sales = [home_sale(2020, proceeds, (2021, 2022), basis=700003, costs=3217)]
    elif profile == 3:
        sales = [home_sale(2021, proceeds, (2021, 2022), basis=700019, costs=2351),
                 home_sale(2023, 910021, (2023, 2024, 2025), basis=760001, costs=3307)]
    elif profile == 4:
        sales = [land_sale("investmentLand", 2021, 180000, (170001, 230001)[index % 2], 2300),
                 land_sale("personalLand", 2022, (99999, 100000, 100001, proceeds)[index % 4], 65001)]
    elif profile == 5:
        sales = [home_sale(2025, proceeds, (2025,), held=False, events=(2, 6))]
    elif profile == 6:
        sales = [home_sale(2024, proceeds, basis=750001, costs=28001, held=True)]
    else:
        sales = [land_sale("personalLand", 2021, proceeds, 735981, 10018),
                 land_sale("investmentLand", 2022, 62001, 93007)]
    inputs["homeSales"] = sales
    parts.append("home sale")


def shared_home_sale(index, owner):
    proceeds = 12500000 + owner
    if index % 2:
        return home_sale(2024, proceeds, (2024,), held=False, events=(6,))
    return home_sale(2019, proceeds, (2020, 2022, 2023), basis=11005000 + owner, costs=400000)


def co_owned(entry, share, separate=0):
    return entry | {"ownershipPercent": share, **amounts(coOwnerExpenses=separate)}


def sample_co_owned_rental(inputs, parts, index):
    if not (entry := inputs.get("rentalIncome")) or index % 7 == 6:
        return
    share = ("50", "37.5", "33.333333", "0.000001", "99.999999", "67.000001")[index // 2 % 6]
    inputs["rentalIncome"] = co_owned(entry, share, (0, 1, 85005, 225001)[index // 5 % 4])
    if index % 3:
        extra = co_owned(rental(260009, other_income=2003, personal=70001, repairs=110003), "37.5", 15003)
        inputs["rentalIncome"]["additionalProperties"] = [extra]
        if index % 3 == 2:
            inputs["rentalIncome"]["additionalProperties"].append(rental(46001, insurance=110003))
    parts.append("co-owned rental")


def couple_rental(index, owner):
    shares = (("50", "50"), ("37.5", "62.5"), ("33.333333", "66.666667"),
              ("0.000001", "99.999999"))
    share = shares[index % len(shares)][owner]
    shared = rental(450003, other_income=201, personal=45000, repairs=75003, interestAndBankCharges=60000)
    main = co_owned(shared, share, 54001 if owner else 8500)
    if index % 3:
        loss = rental(79501, insurance=87502)
        main["additionalProperties"] = [co_owned(loss, shares[(index + 1) % len(shares)][owner])]
    return main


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


def partner(net=0, claim=True, confirmed=True):
    return {**amounts(netIncome=net), "claimPartnerAmount": claim, "meetsConditions": confirmed}


def cwb_partner(working=0, eligible=True, dtc=False, advanced=0):
    return {**amounts(workingIncome=working, advancedBasic=advanced), "isEligibleSpouse": eligible,
            "hasDisabilityTaxCredit": dtc}


def transfers(taxable=0, federal=None, sk=None):
    fed_fields = ("ageAmount", "pensionIncomeAmount", "disabilityAmount", "tuitionTransferred",
                  "basicPersonalAmount", "line96", "tuitionUsed")
    sk_fields = ("ageAmount", "seniorSupplementary", "pensionIncomeAmount", "disabilityAmount",
                 "basicPersonalAmount", "line31", "tuitionUsed")
    return {**amounts(taxableIncome=taxable),
            "federal": dict.fromkeys(fed_fields, "0.00") | amounts(**(federal or {})),
            "saskatchewan": dict.fromkeys(sk_fields, "0.00") | amounts(**(sk or {}))}


def split_transferring(amount, months=12, confirmed=True):
    return {"role": "transferring", "monthsTogether": months,
            "meetsConditions": confirmed, **amounts(splitAmount=amount)}


def split_receiving(amount, tax=0, pension=None, confirmed=True):
    return {"role": "receiving", "meetsConditions": confirmed,
            **amounts(splitAmount=amount, taxDeducted=tax,
                      pensionAmountFromSplit=amount if pension is None else pension)}


def sampled_split(random, inputs, index, partner_net):
    # Keep the split profiles reproducible independently of slip generation.
    if index % 2 == 0:
        life_pension = random.choice((400000, 1200000, 1900000, 4500000, 10000000))
        inputs.setdefault("t4aSlips", []).append(t4a(
            withholding=life_pension // 9, **amounts(box016=life_pension, box018=random.randrange(10000)),
            box018Plan="no"))
        months = random.choice((1, 6, 11, 12, 12, 12))
        _, maximum = pension_split_limit(life_pension, months)
        amount = random.choice((1, maximum - 1, maximum))
        inputs["pensionSplit"] = split_transferring(amount, months)
        return partner_net + amount
    # This partner's split is from a qualifying life annuity. Its pension
    # and tax can be entered directly on the receiving side of T1032.
    amount = random.choice((1, 199999, 200000, 200001, 400000, random.randrange(1, 2400001)))
    inputs["pensionSplit"] = split_receiving(amount, tax=times(amount, 12))
    return max(partner_net, amount)


def dependent_child(income=0, claim="eligibleDependant"):
    return {**amounts(netIncome=income), "claim": claim}


def other_dependant(tuition=0, medical=0, threshold=0):
    return amounts(tuitionTransferred=tuition, medicalExpenses=medical, line109=threshold)


def medical_claim(expense=0):
    return {**confirmation(expenses=expense), "wageLossPlanIncome": False, "attendantOrFacilityCare": False}


def sampled_other_dependants(random, count):
    tuition_cap = LIMITS["federal_tuition_transfer_cap"]
    medical_cap = LIMITS["medical"][0]
    for _ in range(count):
        transfer = random.choice((0, tuition_cap - 1, tuition_cap, random.randrange(1, tuition_cap)))
        if transfer and random.randrange(3) == 0:
            yield other_dependant(tuition=transfer)
            continue
        net = random.choice((0, 2200000, 9446633, 9446667, random.randrange(17000001)))
        threshold = min(medical_cap, times(net, 3))
        expense = max(1, threshold + random.choice((-1, 0, 1, random.randrange(10000, 650001))))
        yield other_dependant(transfer, expense, threshold)


def assign_other_dependants(inputs, claims):
    inputs.update(otherDependants=claims, otherDependantsConditions=True)
    if (inputs.get("t4Slips") and not inputs.get("medicalExpenses")
            and any(money(claim, "medicalExpenses") for claim in claims)):
        inputs["medicalExpenses"] = medical_claim()


def sample_other_dependant_claims(random, inputs, parts, index, enabled):
    if not enabled or index % 7 >= 3:
        return
    claims = list(sampled_other_dependants(random, 1 + index // 7 % 3))
    assign_other_dependants(inputs, claims)
    if index % 5 == 0 and any(money(claim, "medicalExpenses") for claim in claims):
        inputs["medicalExpenses"] = medical_claim()
    parts.append("other dependants")


def adult_care(net, *, federal=True, saskatchewan="none", transfer=None):
    return {**amounts(netIncome=net), "federalCaregiver": federal, "saskatchewanAmount": saskatchewan,
            "transfer": transfer, "meetsConditions": True}


def adult_disability(taxable, prior_fed=1612900, prior_sk=1949100):
    return amounts(taxableIncome=taxable, line98=prior_fed, saskatchewanRow35=prior_sk)


ADULT_CARE_BOUNDARIES = tuple(
    threshold for base, maximum in LIMITS["adult_care"].values() for threshold in (base - maximum, base)
)


def assign_sampled_adult_claims(random, entries):
    for entry in entries:
        threshold = random.choice(ADULT_CARE_BOUNDARIES)
        net = random.choice((threshold - 1, threshold, threshold + 1, random.randrange(4000001)))
        sk_choice = random.choice(("infirmDependant", "caregiver", "none"))
        federal = random.choice((True, False))
        transfer = None
        if random.randrange(3) == 0 or (not federal and sk_choice == "none"):
            taxable = random.choice((0, net, max(0, net - 250001)))
            transfer = adult_disability(taxable)
        entry["care"] = adult_care(net, federal=federal, saskatchewan=sk_choice, transfer=transfer)
        if money(entry, "medicalExpenses"):
            entry["line109"] = dollars(min(LIMITS["medical"][0], times(net, 3)))


def sample_adult_dependant_claims(random, inputs, parts, index, enabled):
    if not enabled or index % 5 >= 2:
        return
    claims = inputs.get("otherDependants") or [other_dependant() for _ in range(1 + index // 5 % 3)]
    assign_sampled_adult_claims(random, claims)
    assign_other_dependants(inputs, claims)
    parts.append("adult dependants")


INFIRM_ADULT_BOUNDARIES = (862400, 1021500, 1881600, 2144000, 2879800)


def sample_eligible_adult(random, inputs, parts):
    claims = inputs.get("otherDependants") or [other_dependant()]
    claim = random.choice(claims)
    care = claim.get("care")
    if care is None:
        net = random.choice(INFIRM_ADULT_BOUNDARIES) + random.choice((-1, 0, 1))
        care = adult_care(net, federal=False, saskatchewan=random.choice(("none", "infirmDependant", "caregiver")))
        claim["care"] = care
    care["federalCaregiver"] = False
    care["eligibleDependant"] = {"caregiver": random.randrange(4) != 0, "meetsConditions": True}
    if money(claim, "medicalExpenses"):
        claim["line109"] = dollars(min(LIMITS["medical"][0], times(money(care, "netIncome"), 3)))
    for child in inputs.get("dependentChildren") or []:
        if child["claim"] == "eligibleDependant":
            child["claim"] = "none"
    assign_other_dependants(inputs, claims)
    if "adult dependants" not in parts:
        parts.append("adult dependants")
    parts.append("infirm adults")


def net_capital_loss(available, claimed, confirmed=True):
    return {**amounts(available=available, claimed=claimed), "meetsConditions": confirmed}


def non_capital_loss(available, claimed, confirmed=True, rental_or_resource=None):
    return net_capital_loss(available, claimed, confirmed) | {"rentalOrResource": rental_or_resource}


def support_side(total, child=0):
    return amounts(total=total, childSupport=child)


def support_entry(*, paid=None, received=None, confirmed=True):
    if received is not None:
        received = {"ownSupportDue": None} | received
    return {"paid": paid, "received": received, "meetsConditions": confirmed}


def sample_support_payments(inputs, index, enabled, *, paired=False):
    if not enabled or inputs["birthYear"] >= 2008 or index % 5 == 4:
        return False
    amount = 30001 + index * 1931 % (60000 if paired else 410003)
    profile = index // 5 % 8
    candidate = (
        support_entry(paid=support_side(amount)),
        support_entry(received=support_side(amount)),
        support_entry(received=support_side(amount, amount), confirmed=False),
        support_entry(paid=support_side(amount, amount - 1), received=support_side(amount + 12301)),
        support_entry(paid=support_side(amount, amount), confirmed=False),
        support_entry(received=support_side(amount, amount + 1) | {"ownSupportDue": False}),
        support_entry(received=support_side(amount, amount - 1), paid=support_side(amount + 1, amount)),
        support_entry(paid=support_side(amount, amount + 1)),
    )[profile]
    inputs["supportPayments"] = candidate
    return True


def sample_non_capital_loss(inputs, index, enabled, *, paired=False):
    if not enabled or index % 7 >= 4:
        return False
    available = 51003 + index * 1931 % (220000 if paired else 3200000)
    claimed = (available, available // 2, min(available, 125001), 0)[index // 7 % 4]
    answer = (False, True, None, None)[index // 3 % 4]
    entry = non_capital_loss(available, claimed, confirmed=bool(claimed or index % 2), rental_or_resource=answer)
    if index % 3 == 0:
        del entry["rentalOrResource"]
    inputs["nonCapitalLosses"] = entry
    return True


def investment_loss(gross, prior=0, reductions=0, *, confirmed=True, election=False):
    return amounts(grossLoss=gross, priorDeductions=prior, priorReductions=reductions) | {
        "meetsConditions": confirmed, "election": election}


def sample_business_investment_loss(inputs, parts, index, *, paired=False):
    profile, mode = divmod(index, 11)
    if mode >= 6 or not paired and (index % 25 == 1 or index % 250 == 2):
        return
    gross = (1, 90001, 530003, 1100001, 3175001)[profile % 5]
    if paired:
        gross = (1, 29003, 87001, 20101)[profile % 4]
    prior = used = 0
    if mode in (1, 2):
        used = 20507
        prior = used + gross // 2 + (gross % 2 == 0)
    elif mode in (3, 4):
        used = 32003 if profile % 2 else 0
        prior = used + gross + 13007
    if paired and inputs.get("disabilitySupports") and money(inputs.get("netCapitalLosses"), "claimed"):
        # Both returns need filed net incomes for the shared claims.
        # Keep T1436 active through Schedule 3 in this low-net-income
        # profile. The standalone cases test an unused allowable loss.
        prior = used + gross
    inputs["businessInvestmentLoss"] = investment_loss(gross, prior, used, election=mode % 2 == 0)
    parts.append("business investment loss")


def capital_gain_for_loss_claim(inputs, slips):
    _, reduction = business_investment_loss(inputs.get("businessInvestmentLoss"), Ledger())
    _, gain = schedule_3(inputs, slips, Ledger(), t3=inputs.get("t3Slips") or (), business_loss_reduction=reduction)
    return gain


def sample_net_capital_losses(inputs, parts, index, enabled):
    if not enabled or index % 7 >= 4:
        return
    slips = inputs.get("t5Slips") or []
    if not inputs.get("capitalGains") and index % 9 == 0 and inputs["birthYear"] <= 2007:
        slips = [*slips, dividends(0, 0, gain=100001 + index % 16 * 200000)]
        inputs["t5Slips"] = slips
        if "gains" not in parts:
            parts.append("gains")
    gain = capital_gain_for_loss_claim(inputs, slips)
    claimed = (gain, gain // 2, min(gain, 123401), 0)[index // 7 % 4]
    available = claimed if claimed and index % 2 == 0 else max(gain, 300000)
    inputs["netCapitalLosses"] = net_capital_loss(available, claimed, confirmed=bool(claimed or index % 2))
    parts.append("net capital losses")


def foreign_position(country, *, income, tax=0, slip=False, interest=False, exempt=None):
    if slip:
        entry = {"foreignCountry": country, "hasOtherBoxesOrCodes": False, **amounts(box15=income, box16=tax)}
    else:
        entry = {"country": country, **amounts(interest=income if interest else 0,
                                              dividends=0 if interest else income, taxPaid=tax)}
    if exempt is not None:
        entry["treatyExempt"] = exempt
    return entry


def social_security(amount, long_term=False):
    return {"country": "USA", "kind": "socialSecurity", "longTerm": long_term, **confirmation(amount=amount)}


def overseas_pension(country, amount, exemption=0, *, source_exempt=False):
    return {"country": country, "kind": "other", "sourceExempt": source_exempt,
            **confirmation(amount=amount), "exemptAmount": None if exemption is None else dollars(exemption)}


def taxed_pension(country, amount, paid, eligible, exemption=0):
    return overseas_pension(country, amount, exemption) | {
        "taxConditions": True, **amounts(taxPaid=paid, eligibleTax=eligible)}


def sample_split_pension_withholding(random, inputs, index):
    """Sample withholding that does not enter the foreign credit for a transferor."""
    profile = index % 6
    if profile >= 3:
        return
    pensions = inputs.setdefault("foreignPensions", [])
    amount = random.randrange(120001, 3500001)
    if profile == 0:
        social = next((entry for entry in pensions
                       if entry["country"] == "USA" and entry["kind"] == "socialSecurity"), None)
        if social is None:
            social = social_security(amount)
            pensions.append(social)
        social.update(amounts(taxPaid=money(social, "amount") // 9), taxConditions=True)
    else:
        pension = taxed_pension("ISL", amount, amount // 9, 0)
        pensions.append(pension | {"sourceExempt": profile == 1})


def sample_foreign_pension_tax(rng, inputs, parts, index):
    """Layer a confirmed pension on a third of the original mixed returns."""
    if index % 3:
        return
    gross = rng.randrange(450000, 8600001)
    profile = index // 3 % 8
    pension = taxed_pension("CHE", gross, gross // 5, gross // 7)
    if profile == 1:
        pension = taxed_pension("USA", gross, gross // 5, times(gross, 15), gross // 10)
    elif profile == 2:
        pension = taxed_pension("DEU", gross, gross // 3, gross // 4, gross // 6)
    elif profile == 3:
        pension = social_security(gross) | {"taxConditions": True, **amounts(taxPaid=gross // 10)}
        if any(entry["kind"] == "socialSecurity" and entry["country"] == "USA"
               for entry in inputs.get("foreignPensions", ())):
            pension = taxed_pension("DEU", gross, gross // 8, 0)
    elif profile == 4:
        pension = taxed_pension("NOR", gross, gross // 8, 0, gross)
    elif profile == 5:
        pension = taxed_pension("CHE", gross, gross // 8, 0)
    pensions = [*inputs.get("foreignPensions", ()), pension]
    if profile == 6:
        pensions.append(taxed_pension("NOR", gross // 2, gross // 12, gross // 15))
    inputs["foreignPensions"] = pensions
    if profile == 1:
        for slip in [*inputs.get("t3Slips", ()), *inputs.get("t5Slips", ()), *inputs.get("foreignIncome", ())]:
            if slip.get("foreignCountry", slip.get("country")) == "USA":
                slip.setdefault("treatyExempt", False)
        for slip in inputs.get("t5013Slips", ()):
            for position in slip.get("foreign") or ():
                if position["country"] == "USA" and position.get("treatyExempt") is None:
                    position["treatyExempt"] = False
    if "foreign pension" not in parts:
        parts.append("foreign pension")
    parts.append("foreign pension withholding")


def sample_foreign_pensions(inputs, parts, index):
    """Leave the original return parts in place and add a treaty scenario."""
    profile = index % 11
    if profile >= 7:
        return
    gross = (120003, 2800511, 6528901, 11500003)[index // 11 % 4]
    if profile < 3:
        pensions = [social_security(gross, profile == 1), social_security(17, profile == 1)]
        if profile == 2:
            pensions.append(overseas_pension("DEU", 219999, 39907) | {"kind": "socialSecurity"})
    else:
        deduction = (0, gross // 3, gross - 1, gross)[profile - 3]
        giver = (inputs.get("pensionSplit") or {}).get("role") == "transferring"
        pensions = [overseas_pension("USA" if profile % 2 else "GBR", gross, deduction,
                                    source_exempt=giver or index // 11 % 3 == 0)]
    inputs["foreignPensions"] = pensions
    parts.append("foreign pension")


def sample_foreign_income(inputs, index, enabled):
    if not enabled or index % 7 >= 5:
        return False
    profile = index // 7 % 8
    income = 100001 + index * 4011 % 650003
    tax = (0, 20000, 20001, times(income, 15) + 1)[profile // 2]
    country = "VARIOUS" if profile == 2 else "USA"
    slip_tax = tax // 2 if profile % 2 else tax
    slips = [foreign_position(country, income=max(income, 140003) if tax else income, tax=slip_tax, slip=True)]
    entries = []
    if tax > slip_tax:
        entries.append(foreign_position("GBR", income=income + 90009, tax=tax - slip_tax))
    if profile >= 4:
        entries.append(foreign_position("USA", income=33331 + index % 30001, interest=True, exempt=profile != 7))
    if profile in (0, 3, 6):
        entries.append(foreign_position("NZL", income=80001 + index % 60001, interest=True))
    if profile == 7:
        slips.append(foreign_position("GBR", income=50003, tax=1501, slip=True))
    inputs["t5Slips"] = [*(inputs.get("t5Slips") or []), *slips]
    inputs.update(foreignIncome=entries, foreignIncomeConditions=True, foreignTaxConditions=bool(tax))
    return True


def trust_slip(eligible=0, other=0, *, gain=0, foreign=0, tax=0, taxable_foreign_gain=0, income=0,
               cost_base=0, country="USA", **answers):
    dividend = dividends(eligible, other)
    entry = {"hasOtherBoxesOrCodes": False, **amounts(box21=gain, box23=other, box25=foreign, box26=income,
        box34=tax, box42=cost_base, box49=eligible, foreignCapitalGains=taxable_foreign_gain)}
    entry.update({box: dividend[t5] for box, t5 in (
        ("box32", "box11"), ("box39", "box12"), ("box50", "box25"), ("box51", "box26"))})
    if foreign or tax or taxable_foreign_gain:
        entry["foreignCountry"] = country
    return entry | answers


def sample_t3(inputs, index, enabled, *, paired=False):
    if not enabled or index % 5 >= 3:
        return False
    adult = inputs["birthYear"] < 2008
    count = index // 5 % 3 + 1
    has_various = any(slip.get("foreignCountry") == "VARIOUS" for slip in inputs.get("t5Slips", []))
    slips = []
    for offset in range(count):
        profile = (index // 3 + offset) % 7
        variation = (index + offset) * 197 % 150007
        gain = (150001 + variation) if profile != 0 else 0
        foreign = 20001 + variation if profile >= 3 else 0
        foreign_gain = min(gain // 2, variation + 1) if profile >= 4 else 0
        tax = times(foreign + foreign_gain, (10, 15, 23, 39)[profile % 4]) if profile >= 4 else 0
        if paired and has_various:
            tax = 0
        country = ("JPN", "USA", "GBR")[offset]
        slips.append(trust_slip(
            variation if adult and profile % 2 == 0 else 0, variation // 3 if adult and profile % 3 else 0,
            gain=gain, foreign=foreign, tax=tax, taxable_foreign_gain=foreign_gain, country=country,
            income=variation % 90001 if profile % 3 == 1 else 0, cost_base=(-1) ** offset * (variation // 11 + 1),
            **({"treatyExempt": True} if profile == 3 and offset == 1 else {})))
    inputs.update(t3Slips=slips, t3Conditions=True)
    # Invent an answer for each direct or T5 investment that has no tax
    # and is now paired with a taxable T3 from the same country.
    taxed_countries = {slip["foreignCountry"] for slip in slips if money(slip, "box34")}
    for entry in inputs.get("t5Slips", []):
        if entry.get("foreignCountry") in taxed_countries and money(entry, "box15") and not money(entry, "box16"):
            entry.setdefault("treatyExempt", False)
    for entry in inputs.get("foreignIncome", []):
        if entry["country"] in taxed_countries and not money(entry, "taxPaid"):
            entry.setdefault("treatyExempt", False)
    return True


def mark_joint(slip, collection, manual):
    return slip | ({"joint": True} if manual else {JOINT_SLIP_CODES[collection]: "2"})


def sample_joint_investments(inputs, parts, index):
    if index % 7 == 5:
        return
    for offset, collection in enumerate(JOINT_SLIP_CODES):
        if slips := inputs.get(collection):
            slot = index // 3 % len(slips)
            slips[slot] = mark_joint(slips[slot], collection, (index + offset) % 2 == 0)
    for section in ("foreignIncome", "capitalGains"):
        entries = inputs.get(section) if section == "foreignIncome" else (inputs.get(section) or {}).get("dispositions")
        if entries:
            entries[index // 2 % len(entries)]["joint"] = True
    for section in ("dividendsWithoutSlip", "otherInterest"):
        if inputs.get(section) is not None:
            inputs[section]["joint"] = True
    active, interest = joint_investment_activity(inputs)
    if active or interest:
        if active or index % 2:
            inputs["jointInvestmentConditions"] = True
        parts.append("joint investments")


def couple_joint_issuer_slips(index):
    return (dividends(234567 + index, 189043, 4371, 269137),
            trust_slip(160011, 75021 + index, gain=270123, foreign=592021, tax=88803, income=125245,
                       cost_base=-1307, country="DNK"))


def add_couple_joint_investments(inputs, index, owner, include_t3):
    numerator, denominator = ((1, 2), (3, 8), (7, 10), (99, 100))[index % 4]

    def share(value):
        first = times(value, numerator, denominator)
        return value - first if owner else first

    for collection, whole, fields in zip(JOINT_SLIP_CODES, couple_joint_issuer_slips(index), (T5_AMOUNTS, T3_AMOUNTS)):
        if collection == "t3Slips" and not include_t3:
            continue
        allocated = whole | amounts(**{box: share(money(whole, box)) for box in fields if box in whole})
        inputs.setdefault(collection, []).append(mark_joint(allocated, collection, owner == index % 2))
    inputs["jointInvestmentConditions"] = True
    if include_t3:
        inputs["t3Conditions"] = True
    inputs["dividendsWithoutSlip"] = amounts(eligible=share(4690), other=share(3230)) | {"joint": True}
    inputs["otherInterest"] = amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=share(4370)) | {"joint": True}
    inputs["capitalGains"] = {"meetsConditions": True, "dispositions": [
        {"type": "shares", **amounts(proceeds=share(1801045), adjustedCostBase=share(1141221),
                                     outlaysAndExpenses=share(5011)), "joint": True}]}


def disability_claim(*, caregiver=True, costs=0, taxable=0, transfer=True, confirmed=True):
    return {"caregiverAmount": caregiver, "meetsConditions": confirmed, "transfer": amounts(
        careExpenses=costs, line98=1612900, saskatchewanRow35=1949100, taxableIncome=taxable) if transfer else None}


def vehicle_claim(business_km=9000, total_km=18000, *, interest=None, confirmed=True, **costs):
    fields = ("fuel", "insurance", "licence", "maintenance", "electricity", "other", "parking", "supplementaryInsurance")
    return {"businessKm": str(business_km), "totalKm": str(total_km), "interest": interest,
            "cca": None, "lease": None, "meetsConditions": confirmed,
            **dict.fromkeys(fields, "0.00"), **amounts(**costs)}


def vehicle_cca(number, *, price=0, cost=None, opening=0, days=365, passenger=True, claim=None):
    if cost is None:
        cost = times(price, 100 + sum(LIMITS["vehicle_sales_tax"]))
    return {"class": number, "passenger": passenger, "days": days,
            **amounts(costBeforeTax=price, cost=cost, openingUcc=opening),
            "claim": None if claim is None else dollars(claim)}


def vehicle_lease(charges, list_price, *, year=2025, days=365, earlier=0):
    return {"year": year, "daysLeased": days, **amounts(charges=charges, listPrice=list_price, deductedBefore=earlier)}


def rental_cca_entry(*classes, land=0, confirmed=True):
    return {"classes": list(classes), "landAdditions": dollars(land), "meetsConditions": confirmed}


def rental_asset_sale(cost, price, fees=0, *, year=2018, land=None, housing=True, held=None, events=()):
    sale = {"yearAcquired": year, **amounts(capitalCost=cost, proceeds=price, sellingExpenses=fees), "meetsConditions": True}
    if land is not None:
        sale.update(housingUnit=housing, land=amounts(adjustedCostBase=land[0], proceeds=land[1], sellingExpenses=land[2]))
    if held is not None:
        sale["held365Days"] = held
        if not held:
            sale["lifeEvents"] = list(events)
    return sale


def rental_class_sale(number, opening, additions, *sales, retained=False, group=None, class_cost=None, claim=None):
    entry = cca_class(number, opening, additions, claim) | {"dispositions": list(sales), "hasPropertyAtYearEnd": retained}
    if group is not None:
        entry["rentalGroup"] = group
    if class_cost is not None:
        entry.update(amounts(classCapitalCost=class_cost))
    return entry


def sample_rental_sale(inputs, parts, index):
    if not (groups := rental_groups(inputs.get("rentalIncome"))) or index % 5 == 4:
        return
    group = (index // 7) % len(groups)
    share = rental_ownership(groups[group])
    if share < Fraction(1, 100):
        return

    def own(value):
        return rounded(value * share)

    def asset(cost, price, fees, land=None, **answers):
        return rental_asset_sale(own(cost), own(price), own(fees), land=None if land is None else tuple(map(own, land)), **answers)

    profile = index // 3 % 12
    kept, total_cost = False, None
    if profile == 0:
        number, opening, additions = "1", 16500001, 0
        sales = [asset(21000001, 25500003, 700005, (4900001, 5800003, 200001))]
    elif profile == 1:
        number, opening, additions = "3", 4100003, 0
        sales = [asset(4500000, 4100200, 270003, (4800000, 4900001, 1003))]
    elif profile == 2:
        number, opening, additions = "6", 3900000, 100001
        sales = [asset(4200001, 3500000, 190003, (1000000, 1710001, 12547))]
    elif profile == 3:
        number, opening, additions = "1", 19000001, 0
        sales = [asset(20000001, 18000000, 300003, (5000001, 4600003, 82019))]
    elif profile == 4:
        number, opening, additions, kept, total_cost = "3", 4400000, 730001, True, 6200002
        sales = [asset(1750001, 1400000, 97003, (936871, 1510001, 35001), housing=False)]
    elif profile == 5:
        number, opening, additions, kept = "8", 450007, 712013, True
        sales = [asset(350001, 170005, 13001), asset(80007, 118001, 16001)]
    elif profile == 6:
        number, opening, additions = "12", (0, 180001)[index % 2], 0
        sales = [asset(85001, 68029, 1203), asset(65000, 98909, 10007)]
    elif profile == 7:
        number, opening, additions = "1", 0, 17000000
        sales = [asset(17000000, 18900000, 300000, (3400000, 3800000, 90000), year=2025, held=False, events=(6,))]
    elif profile == 8:
        number, opening, additions = "1", 2500001, 0
        sales = [asset(3200001, 700001, 920003, (1300001, 2300001, 29003))]
    elif profile == 9:
        number, opening, additions = "3", 3400003, 0
        sales = [asset(4100001, 3000001, 97007, (2000000, 2100000, 10007))]
    elif profile == 10:
        number, opening, additions, kept, total_cost = "6", 3900009, 850001, True, 6200001
        sales = [asset(2400000, 1250001, 75003, (358001, 1200007, 20001), housing=False)]
    else:
        number, opening, additions = "1", 12000001, 0
        sales = [asset(14000001, 8300003, 630003, (4500001, 10300007, 430001))]
    sale_class = rental_class_sale(number, own(opening), own(additions), *sales, retained=kept,
                                  group=group + 1 if len(groups) > 1 else None,
                                  class_cost=own(total_cost) if total_cost is not None else None)
    rental_entry = inputs["rentalIncome"]
    retained = [row | {"claim": None} for row in (rental_entry.get("cca") or {}).get("classes", []) if row["class"] != number]
    rental_entry["cca"] = rental_cca_entry(sale_class, *retained)
    parts.append("rental sale")


COUPLE_RENTAL_SALE = (24400002, 25200003, 500003, 4900002, 5500001, 59993, 23800001)
# Keep the combined gross price identical so both allocations use the same
# whole-property Schedule 3 proceeds in the linked-return check.
COUPLE_RENTAL_MOVED_PRICE = (24400002, 19600003, 500003, 4900002, 11100001, 59993, 23800001)


def add_couple_rental_sale(inputs, index, owner):
    groups = rental_groups(inputs["rentalIncome"])
    share = rental_ownership(groups[0])
    left_share = 1 - share if owner else share

    def own(value):
        first = rounded(value * left_share)
        return value - first if owner else first

    whole = COUPLE_RENTAL_MOVED_PRICE if index % 2 else COUPLE_RENTAL_SALE
    cost, price, fees, land_basis, land_price, land_fees, opening = map(own, whole)
    sale = rental_asset_sale(cost, price, fees, land=(land_basis, land_price, land_fees), year=2024,
                             held=index % 2 == 0, events=(6,))
    entry = inputs["rentalIncome"]
    kept = (entry.get("cca") or {}).get("classes", []) if len(groups) > 1 else []
    entry["cca"] = rental_cca_entry(
        rental_class_sale("1", opening, 0, sale, group=1 if len(groups) > 1 else None),
        *(row | {"claim": None} for row in kept))


def sample_depreciation(inputs, parts, index, vehicle_cca_lease, rental_depreciation, *, paired=False):
    if vehicle_cca_lease and (inputs.get("selfEmployment") or inputs.get("farming")) and index % 7 != 6:
        vehicle = inputs.setdefault("businessVehicle", vehicle_claim())
        mode = index // 3 % 6
        if mode >= 4:
            vehicle["interest"] = None
            year = 2025 - index % 5
            vehicle["lease"] = vehicle_lease(
                (6501 if paired else 1234001) + index % 10000,
                (3650000, 6400000, 9700000)[index % 3],
                year=year, days=(31, 150, 365)[index // 5 % 3], earlier=25001 if year < 2025 else 0)
            parts.append("vehicle lease")
        else:
            number = ("10", "10.1", "54", "54")[mode]
            passenger = mode != 3
            days = (inputs.get("businessCca") or {}).get("days", (1, 214, 365)[index % 3])
            price = 0 if paired or index % 3 == 0 else (2800000, 4600000, 6800000, 7100000)[mode]
            opening = 0 if price else (10001 if paired else 320000) + index % 50000
            claim = (None, 1, 0, None)[index // 7 % 4]
            vehicle["cca"] = vehicle_cca(
                number, price=price, opening=opening, days=days, passenger=passenger, claim=claim)
            if interest := vehicle["interest"]:
                interest["days"] = min(interest["days"], days)
                if not passenger:
                    interest["vehicle"] = "notPassenger"
            parts.append("vehicle CCA")
        if "business vehicle" not in parts:
            parts.append("business vehicle")

    rental_entry = inputs.get("rentalIncome")
    if rental_depreciation and rental_entry and index % 5 != 4:
        net = sum(rental_property_rows(group)[5] for group in rental_groups(rental_entry))
        numbers = tuple(LIMITS["rental_cca"])
        share = rental_ownership(rental_entry)
        class_index = index // 2 if paired and share < 1 else index
        number, other = numbers[class_index % 5], numbers[(class_index + 2) % 5]
        opening, additions = rounded(260003 * share), rounded(10007 * share)
        maximum = cca_columns(opening, additions, 365, LIMITS["rental_cca"][number])[3]
        claim = min(1301, positive(net), maximum) if index % 3 == 1 else None
        rental_entry["cca"] = rental_cca_entry(
            cca_class(number, opening=opening, additions=additions, claim=claim),
            cca_class(other, additions=rounded(23001 * share), claim=0 if index % 3 == 2 else None),
            land=rounded(170001 * share) if index % 11 == 0 else 0)
        parts.append("rental CCA")


def care_claim(expenses, younger=1, older=0, other=None, confirmed=True, *, disabled=0):
    entry = {"childrenBorn2019OrLater": younger, "childrenBorn2009To2018": older,
             "otherPerson": other, "meetsConditions": confirmed, **amounts(expenses=expenses)}
    if disabled:
        entry["childrenWithDisability"] = disabled
    return entry


def care_other_person(net, claimed=0, weeks=0, months=0):
    return {**amounts(netIncome=net, claimed=claimed), "situation": {"weeks": weeks, "partTimeMonths": months}}


def care_study(inputs, counts, *, answer=True):
    inputs.setdefault("questions", {})["childCareStudy"] = answer
    inputs["childCare"]["study"] = (None if counts is None else
                                     {"fullTimeWeeks": counts[0], "months": counts[1]})
    return inputs


def sample_child_parts(inputs, parts, index, child_care, family_cwb):
    if not inputs.get("dependentChildren"):
        return
    other = inputs.get("partner")
    if child_care and index % 4 != 3:
        weeks, months = ((0, 0), (8, 0), (0, 3), (6, 2))[index // 4 % 4]
        support = care_other_person(money(other, "netIncome"), weeks=weeks, months=months) if other else None
        older = min(index // 5 % 3, len(inputs["dependentChildren"]) - 1)
        expense = (1, 390001, 799999, 800001, 1300000, 1765000)[index // 3 % 6]
        inputs["childCare"] = care_claim(expense, older=older, other=support)
        parts.append("child care")
        if index // 5 % 5 != 1:
            if support:
                count = (min(weeks, 12), months)
            else:
                count = ((17, 0), (0, 12), (53, 0), (8, 4), (0, 0))[index // 3 % 5]
            care_study(inputs, None if index % 23 == 0 else count)
            parts.append("child care study")
    if family_cwb and index % 5 < 3:
        entry = worker(advanced=7501) | {"hasEligibleDependant": index % 7 != 0}
        if other:
            entry["partner"] = cwb_partner(min(650000, money(other, "netIncome")))
        inputs["canadaWorkersBenefit"] = entry
        parts.append("family CWB")


def clergy_owned(pay, rent, *, occupied=12, full=12, partial=0, other=0, **answers):
    return dict(monthsOccupied=occupied, qualifyingMonths=full, partMonths=partial, costsConfirmed=True,
                **amounts(qualifyingIncome=pay, rentOrValue=rent, otherClaims=other)) | answers


def clergy_claim(housing=0, provided=0, owned=None, **answers):
    return dict(statusConfirmed=True, functionConfirmed=True, amountsConfirmed=True, ownedOrRented=owned,
                **amounts(clergyBox30=housing, providedBenefit=provided)) | answers


def sample_clergy_residence(inputs, parts, index):
    profile, mode = divmod(index, 7)
    if mode >= 4:
        return
    slips = inputs.get("t4Slips") or []
    primary = max(slips, key=lambda slip: money(slip, "box14"), default=None)
    pay = money(primary, "box14") - money(inputs.get("wageLossReplacement"), "payments")
    if pay < 100:
        return
    housing = pay // (9 + profile % 4) if mode != 1 or profile % 2 else 0
    provided = housing if mode == 0 else housing // 2 if mode == 3 else 0
    owned = None
    if mode:
        full = 5 + profile % 8
        partial = min(12 - full, profile // 8 % 3)
        rent = min(pay, (180001, 780001, 1600001, 2400001)[profile % 4])
        owned = clergy_owned(pay, rent, occupied=12 - (mode == 3) * 3, full=full, partial=partial,
                             other=rent // 12 if profile % 5 == 0 else 0,
                             partMonthsCount=(True, False, False)[profile % 3] if partial else None)
    claim = inputs["clergyResidence"] = clergy_claim(housing, provided, owned)
    if housing:
        primary["box30"] = dollars(housing)
    home = (inputs.get("employmentExpenses") or {}).get("homeOffice")
    if home:
        # Treat the home-office income as unrelated only if another slip
        # can account for it.
        other_pay = boxes(slips, "box14") - money(primary, "box14")
        claim["homeOfficeOtherJob"] = 0 < money(home, "relatedIncome") <= other_pay and profile % 2 == 0
    if move := inputs.get("movingExpenses"):
        reported = boxes(slips, "box14")
        plan = inputs.get("wageLossReplacement")
        credit = (inputs.get("volunteer") or {}).get("claim")
        adjusted = reported - min(money(plan, "payments"), money(plan, "unusedContributions"))
        if credit in ("firefighter", "searchAndRescue"):
            adjusted += boxes(slips, "box87")
        new_pay = money(move, "newWorkIncome")
        if 0 < new_pay < adjusted:
            deduction, _ = clergy_residence(claim, reported, Ledger())
            claim["newWorkplaceDeduction"] = dollars(times(deduction, new_pay, adjusted))
    parts.append(("clergy provided", "clergy owned or rented", "clergy owned or rented", "clergy both homes")[mode])
    parts.append("clergy residence")


def clergy_boundaries():
    parts = ["clergy residence"]

    def filer(pay, housing=0, **changes):
        return {"birthYear": 1990, "birthMonth": 6, "t4Slips": [
            t4(pay, taxable_cpp=False, premiums=False) | amounts(box30=housing)], **changes}

    for provided in (0, 700000):
        for pay in (210000, 1050000, 1199999, 1200000, 1200001):
            for answer in (None, False, True):
                housing = min(provided, pay)
                full = 0 if pay == 210000 else 3
                owned = clergy_owned(pay, 525000, occupied=full + 1, full=full, partial=1, partMonthsCount=answer)
                yield f"T1223 part months, provided {housing}, pay {pay}, answer {answer}", filer(
                    pay, housing, clergyResidence=clergy_claim(housing, housing, owned)), parts
    for full in (9, 10, 11, 12):
        yield f"T1223 row 4 at {full} months", filer(
            2700000, clergyResidence=clergy_claim(owned=clergy_owned(2700000, 2000000, full=full))), parts
    for provided in (0, 700000):
        for delta in (-1, 0, 1):
            housing = provided or 1
            owned = clergy_owned(4500000, 120000, other=120000 + delta)
            yield f"T1223 row 7 against row 6, provided {provided}, delta {delta:+d}", filer(
                4500000, housing, clergyResidence=clergy_claim(housing, provided, owned)), parts
    for field in ("statusConfirmed", "functionConfirmed", "amountsConfirmed", "costsConfirmed"):
        claim = clergy_claim(owned=clergy_owned(4500000, 1500000))
        (claim["ownedOrRented"] if field == "costsConfirmed" else claim)[field] = False
        yield f"T1223 {field} false", filer(4500000, clergyResidence=claim), parts
    yield "T1223 only a provided home", filer(2000000, 600000, clergyResidence=clergy_claim(600000, 600000)), parts
    yield "Clergy housing outside the entered slips", filer(
        2000000, questions={"otherLine10400Income": True}), parts
    yield "T1223 housing missing from box 30", filer(
        2000000, 599999, clergyResidence=clergy_claim(600000, 600000)), parts
    yield "T1223 allowance with no section B entry", filer(
        2000000, 600000, clergyResidence=clergy_claim(600000, 599999)), parts

    # T1-M page 2 reduces the pay for the new workplace by its share
    # of 23100. Use costs on both sides of the row 28 limits.
    pay, housing, deduction = 2000000, 300001, 600001
    old_pay = 2200000
    owned = clergy_owned(pay, deduction)
    for workplace_pay, share in ((0, None), (pay, 0), (pay, deduction),
                                 (pay, None), (pay + old_pay, None), (pay, deduction + 1)):
        expected_share = deduction if workplace_pay == pay + old_pay else share or 0
        for delta in (-1, 0, 1):
            costs = max(1, workplace_pay - expected_share + delta)
            inputs = filer(pay, housing, otherEmploymentIncome=confirmation(tips=501, occasionalEarnings=0))
            inputs["t4Slips"].append(t4(old_pay, taxable_cpp=False, premiums=False) | amounts(box30=100001))
            inputs["clergyResidence"] = clergy_claim(housing, owned=owned)
            if share is not None:
                inputs["clergyResidence"]["newWorkplaceDeduction"] = dollars(share)
            inputs["movingExpenses"] = moving(workplace_pay, costs, newWorkExpenses="0.00")
            yield f"T1-M row 28 with clergy, pay {workplace_pay}, share {share}, delta {delta:+d}", inputs, [
                *parts, "moving", "tips", "second job"]

    for source in ("T777", "T2125", "T2042"):
        for other_job in (None, False, True):
            for delta in (-1, 0, 1):
                office = 100001 if source == "T777" else 100001 + delta
                inputs = filer(4500000, 600000, clergyResidence=clergy_claim(
                    600000, owned=clergy_owned(4500000, 1700000, other=office)))
                if other_job is not None:
                    inputs["clergyResidence"]["homeOfficeOtherJob"] = other_job
                if source == "T777":
                    pay = 1500000 + office + delta
                    if other_job:
                        inputs["t4Slips"].append(t4(pay, taxable_cpp=False, premiums=False))
                        expenses = {}
                    else:
                        expenses = amounts(otherExpenses=4500000 - pay)
                    inputs["employmentExpenses"] = employment(
                        homeOffice=amounts(utilities=office, maintenance=0, other=0, relatedIncome=pay if other_job else 4500000,
                                           relatedDeductions=0) | {"employmentUsePercent": "100.00"}, **expenses)
                elif source == "T2125":
                    inputs["selfEmployment"] = business(2100000, home={"heat": office})
                else:
                    home = dict.fromkeys((*BUSINESS_HOME_COSTS, "personalPart", "carriedForward"), "0.00")
                    inputs["farming"] = farm({"9371": 2100000}, home=home | amounts(heat=office))
                yield f"T1223 with {source}, other job {other_job}, office limit delta {delta:+d}", inputs, [
                    *parts, f"{source} home office"]

    for wage_loss in (0, 100007):
        for delta in (-1, 0, 1):
            # Federal Worksheet page 9. After the wage-loss payment and
            # the clergy deduction, employment earnings straddle $4,390.
            pay, provided = 500000 + wage_loss + delta, 61000
            inputs = filer(pay, provided, clergyResidence=clergy_claim(provided, provided),
                           medicalExpenses=medical_claim(630013), canadaWorkersBenefit=worker())
            if wage_loss:
                inputs["wageLossReplacement"] = wage_replacement(wage_loss)
                inputs["medicalExpenses"]["wageLossPlanIncome"] = True
            yield f"Line 45200 with clergy, wage loss {wage_loss}, earnings delta {delta:+d}", inputs, [
                *parts, "medical supplement", "workers benefit"]

    for delta in (-1, 0, 1):
        inputs = filer(2000000, 600000, clergyResidence=clergy_claim(600000, 600000))
        inputs["farming"] = farm({"9371": 200000}, {"9662": 400000}, stock=farm_stock(), loss_type="main")
        inputs["businessInvestmentLoss"] = investment_loss(2 * (1200000 + delta))
        yield f"T1A Part 2 employment net of 23100, carry delta {delta:+d}", inputs, [
            *parts, "farming", "business investment loss"]

    # A full mixed family return: point both benefits at the final line
    # 23600 after the ordinary deductions and the social-benefit repayments.
    for senior in (False, True):
        pay = 9100000 if senior else 3500000
        inputs = filer(pay, 200001, clergyResidence=clergy_claim(
            200001, owned=clergy_owned(pay, 610007, full=6)))
        inputs.update(t4eSlips=[ei(750001, 750001, rate="30%")],
                      maritalStatus="married", partner=partner(1750000, claim=False),
                      dependentChildren=[dependent_child(claim="none")],
                      childCare=care_claim(660001, other=care_other_person(1750000, weeks=8)),
                      canadaWorkersBenefit=worker() | {"partner": cwb_partner(1750000)},
                      northernResidents=northern_claim(0, 365), disabilitySupports=disability_support_claim(140003, weeks=8),
                      medicalExpenses=medical_claim(812507), tuition=tuition(65001, 0, 0, 0, part=2))
        if senior:
            inputs.update(birthYear=1955, t4aOas=oas(810000))
        inputs["benefits"] = benefit_request(inputs, [benefit_child(2021, 4)])
        yield f"T1223 family income with benefits, senior {senior}", inputs, [
            *parts, "partner", "EI", "child care", "disability supports", "northern residents", "benefits"]

    for mode in ("provided", "owned", "both"):
        inputs, base_parts = minimum_tax_profile(13)
        slip = inputs["t4Slips"][0]
        pay = money(slip, "box14")
        housing = 600001
        slip["box30"] = dollars(housing)
        inputs["clergyResidence"] = clergy_claim(housing, housing if mode != "owned" else 0,
            clergy_owned(pay, 1300003) if mode != "provided" else None)
        found = set()
        for expense in minimum_tax_sweep(inputs, 13):
            inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
            rows, _ = calculate(inputs)
            delta = rows["T691", "Part 5", "3"] - rows["T691", "Part 5", "4"]
            if abs(delta) <= 1 and delta not in found:
                assert rows["T691", "Part 1", "60"] == rows["T1", "", "23100"] > 0
                found.add(delta)
                yield f"T691 row 60 for clergy {mode}, minimum tax {delta:+d} cents", deepcopy(inputs), parts + base_parts
        if found != {-1, 0, 1}:
            raise ValueError(f"Missing T691 row 60 boundaries for {mode}: {found}")


def sample_pending_parts(inputs, parts, index, business_vehicle, child_disability,
                         vehicle_cca_lease, rental_depreciation):
    sample_home_sales(inputs, parts, index)
    if business_vehicle and (inputs.get("selfEmployment") or inputs.get("farming")) and index % 3:
        job = (inputs.get("employmentExpenses") or {}).get("vehicle")
        if job:
            total = int(job["totalKm"])
            remaining = total - int(job["workKm"])
            costs = {name: money(job, name) for name in ("fuel", "maintenance", "insurance", "licence", "other")}
            inputs["businessVehicle"] = vehicle_claim(remaining // 2, total, parking=12301, **costs)
        else:
            inputs["businessVehicle"] = vehicle_claim(
                fuel=110005, insurance=65007, maintenance=21001,
                interest={"amount": "1400.01", "days": 105, "vehicle": "passengerAfter2023"})
        parts.append("business vehicle")
    sample_co_owned_rental(inputs, parts, index)
    sample_depreciation(inputs, parts, index, vehicle_cca_lease, rental_depreciation)
    if rental_depreciation:
        sample_rental_sale(inputs, parts, index)
    sample_farm_machinery(inputs, parts, index)
    sample_t4_other_amounts(inputs, parts, index)
    sample_farm_losses(inputs, parts, index)
    sample_agri_programs(inputs, parts, index)
    sample_earlier_t4a_fees(inputs, parts, index)
    sample_business_investment_loss(inputs, parts, index)
    sample_clergy_residence(inputs, parts, index)
    if child_disability and inputs.get("dependentChildren") and index % 4 != 3:
        child = inputs["dependentChildren"][0]
        care = inputs.get("childCare")
        expenses = money(care, "expenses")
        claimed = 0
        if care:
            care.update(childrenBorn2019OrLater=0, childrenWithDisability=1)
            try:
                rows, _ = calculate(inputs, business_vehicle=business_vehicle, child_disability=True,
                                    vehicle_cca_lease=vehicle_cca_lease, rental_depreciation=rental_depreciation)
            except Refusal:
                # If the earlier pass stops, keep the care entry consistent
                # even when the engine checks it before that refusal.
                claimed = expenses
            else:
                claimed = rows["T1", "", "21400"] + rows.get(("T778", "", "8"), 0)
        # In the mixed-age profiles only a share of care belongs to this child.
        care_children = 1 + (care or {}).get("childrenBorn2009To2018", 0)
        child["disability"] = disability_claim(costs=claimed // care_children,
                                               taxable=money(child, "netIncome"), caregiver=index % 5 != 0)
        parts.append("child disability")


def fhsa_entry(*slips, contributed=0, statement=None, opened=False, after=None, first_2024=False, prior_taxable=False):
    withdrawals = {"slips": list(slips), "firstQualifyingIn2024": first_2024,
                   "priorTaxableWithdrawal": prior_taxable}
    if any(money(slip, "box20") for slip in slips):
        withdrawals["sameAddress"] = True
    if after is not None:
        withdrawals["contributionsAfterFirstQualifying"] = dollars(after)
    return {"openedFirstIn2025": opened, "contributions2025": dollars(contributed), "statement": statement,
            "amountToDeduct": None, "withdrawals": withdrawals}


def fhsa_statement(**changes):
    return amounts(variableB2024=0, carryforward2025=300000, annualLimitsPriorYears=500000,
                   deductionsPriorYears=400000, unusedContributions=100000) | amounts(**changes)


def disability_support_claim(paid, *, reimbursed=0, weeks=0, confirmed=True, uncertain=False):
    return {**amounts(paid=paid, reimbursed=reimbursed), "schoolWeeks": weeks,
            "meetsConditions": confirmed, "otherEarnedIncome": uncertain}


def deferred_options(opening=0, released=0, *, confirmed=True):
    return amounts(openingBalance=opening, benefitsNoLongerDeferred=released) | {"meetsConditions": confirmed}


def wage_replacement(payments=0, total=0, unused=0, *, confirmed=True):
    return amounts(payments=payments, contributions=total, unusedContributions=unused) | {
        "meetsConditions": confirmed}


def sample_t4_other_amounts(inputs, parts, index, *, paired=False):
    if not paired and index % 25 in (1, 2):
        return
    profile, mode = divmod(index, 13)
    slips = inputs.get("t4Slips") or []
    slip = max(slips, key=lambda row: money(row, "box14"), default=None)
    pay = boxes(slips, "box14")
    if mode < 7 and pay:
        commission = min(money(slip, "box14"), (30001, 75003, 310007, 990001)[profile % 4])
        slip["box42"] = dollars(commission)
        parts.append("T4 commissions")
        if mode < 6 and not inputs.get("movingExpenses") and not inputs.get("employeeGstRebate"):
            costs = inputs.get("employmentExpenses") or employment()
            use_commission = mode < 4
            meal_cost = (30001, 110003, 910001, 50007)[profile // 3 % 4] if not paired else 23001
            costs.update(method="commission" if use_commission else "salary", meals=dollars(meal_cost))
            if use_commission:
                if not paired and profile % 8:
                    # Save cases with a legal fee for the boundary checks. Here
                    # accounting, meals and the other costs can use the cap.
                    costs["legalFees"] = "0.00"
                costs.update(amounts(advertising=21001 if paired else 120003,
                                     accountingFees=10001, entertainment=15001))
                if costs.get("homeOffice"):
                    costs["homeOffice"].update(amounts(insurance=40001, propertyTaxes=83003))
                parts.append("commission expenses")
            inputs["employmentExpenses"] = costs
    if mode in (2, 6, 8, 10) and not inputs.get("movingExpenses"):
        repay = (1, 21001, 125003, 221005)[profile % 4] if not paired else 19001
        if slip is None:
            inputs["t4Slips"] = slips = [t4(0)]
            slip = slips[0]
        slip["box77"] = dollars(repay)
        parts.append("workers compensation repayment")
    if mode in (0, 3, 5, 7, 9, 11):
        exempt = LIMITS["emergency_volunteer_exemption"]
        amounts_by_employer = (73003, exempt) if profile % 2 else (min(exempt, 81707 + profile),)
        inputs.setdefault("t4Slips", []).extend(t4(0) | amounts(box87=amount) for amount in amounts_by_employer)
        choice = (inputs.get("volunteer") or {}).get("claim")
        if not paired:
            if profile % 5 in (0, 1, 2):
                choice = ("firefighter", "searchAndRescue", "medicalFirstResponder")[profile % 5]
                inputs["volunteer"] = {"claim": choice, "had200EligibleHours": True, "receivedExemptPay": True}
            elif choice:
                inputs["volunteer"]["receivedExemptPay"] = True
        if inputs.get("canadaWorkersBenefit") and choice not in ("firefighter", "searchAndRescue"):
            inputs["canadaWorkersBenefit"]["includeExemptIncome"] = profile % 3 != 1
        parts.append("emergency volunteer pay")
    if mode in (1, 2, 5, 10, 12) and pay and not inputs.get("movingExpenses"):
        payments = min(pay // 5, (150001, 360005, 125007, 870001)[profile % 4])
        if paired:
            payments = min(payments, 23007)
        if payments:
            unused = (0, payments // 5, payments, payments + 1)[profile // 4 % 4]
            inputs["wageLossReplacement"] = wage_replacement(payments, unused + 50003, unused)
            if inputs.get("medicalExpenses"):
                inputs["medicalExpenses"]["wageLossPlanIncome"] = True
            parts.append("wage-loss replacement")


def sample_security_options(inputs, parts, index):
    profile, mode = divmod(index, 11)
    if mode >= 5:
        return
    slip = next((slip for slip in inputs.get("t4Slips", []) if money(slip, "box14") >= 100), None)
    if slip and mode in (0, 1, 4):
        benefit_box, deduction_box = (("box38", "box39"), ("box38", "box41"),
                                      ("box90", "box91"), ("box90", "box92"))[profile % 4]
        benefit = min((101, 45007, 650003, 1500031)[profile // 4 % 4], money(slip, "box14") // 4)
        deduction = times(benefit, 50) if profile % 5 != 0 else 0
        slip.update(amounts(**{benefit_box: benefit, deduction_box: deduction}))
        parts.append("security options")
    if mode in (2, 4) or (mode == 0 and not slip):
        released = (0, 1, 150003, 650007, 1800005)[profile // 3 % 5]
        inputs["deferredSecurityOptions"] = deferred_options(released + 850007, released)
        if "security options" not in parts:
            parts.append("security options")
    if slip and mode in (1, 3, 4):
        slip.update(amounts(box43=min(1750005, money(slip, "box14") // 3)))
        parts.append("Forces or police")


def sample_fhsa_supports(inputs, parts, index):
    profile, mode = divmod(index, 8)
    if mode in (0, 1, 2) and 1954 <= inputs["birthYear"] <= 2007 and not inputs.get("fhsa"):
        taxable = (1, 60003, 180001, 600000, 1200011)[profile % 5]
        if profile % 4 == 0:
            inputs["fhsa"] = fhsa_entry(amounts(box20=1800000), contributed=410001, opened=True, after=85001)
        elif profile % 4 == 1:
            statement = fhsa_statement(contributions2024=500000, contributionsBeforeFirstQualifying2024=450000)
            inputs["fhsa"] = fhsa_entry(amounts(box26=taxable, box30=taxable // 10),
                                         statement=statement, first_2024=True)
        else:
            inputs["fhsa"] = fhsa_entry(amounts(box22=taxable, box30=taxable // 5),
                                         amounts(box28=(1, 97500, -32001)[profile % 3]))
        parts.append("FHSA withdrawals")
    if mode in (0, 2, 3):
        weeks = (0, 1, 20, 40, 41, 53)[profile % 6]
        paid = (1, 90001, 240000, 1500001, 2400007)[profile // 3 % 5]
        inputs["disabilitySupports"] = disability_support_claim(paid, reimbursed=paid // 3, weeks=weeks)
        inputs.setdefault("medicalExpenses", medical_claim())
        if inputs["medicalExpenses"] is None:
            inputs["medicalExpenses"] = medical_claim()
        parts.append("disability supports")


def fhsa_support_boundaries():
    base = {"birthYear": 1990, "birthMonth": 6}
    for delta in (-1, 0, 1):
        for name, slips, contributions, statement, after in (
            ("current taxable room", [amounts(box22=500001, box30=90000)], 1300001 + delta, None, None),
            ("qualifying contributions", [amounts(box20=1000000)], 800000, None, 800000 + delta),
            ("prior taxable statement", [amounts(box22=200001, box30=30000)], 1420001 + delta,
             fhsa_statement(participationRoom2025=1220000, variableB2024=250001), None),
        ):
            yield f"FHSA {name} {delta:+d}", base | {
                "fhsa": fhsa_entry(*slips, contributed=contributions, statement=statement, opened=statement is None,
                                   after=after, prior_taxable=statement is not None),
            }, ["FHSA withdrawals"]
        for weeks in (0, 1, 39, 40, 41, 53):
            # FHSA income is enough for the full student increment on row 10.
            limit = 1000000 + min(weeks * 37500, 1500000)
            for uncertain in (False, True):
                data = base | {"t4Slips": [t4(1000000)], "medicalExpenses": medical_claim(),
                               "fhsa": fhsa_entry(amounts(box22=1800000, box28=250001, box30=300000)),
                               "disabilitySupports": disability_support_claim(limit + delta, weeks=weeks, uncertain=uncertain)}
                yield f"T929 row 11 at {weeks} weeks {delta:+d}, uncertain {uncertain}", data, [
                    "FHSA withdrawals", "disability supports"]
    for year in (1953, 1954, 1955, 2007, 2008):
        yield f"FHSA birth year {year}", base | {"birthYear": year, "fhsa": fhsa_entry(amounts(box22=65001))}, [
            "FHSA withdrawals"]
    for field in ("box24", "box32", "box34", "box36", "box38"):
        yield f"Unsupported T4FHSA {field}", base | {"fhsa": fhsa_entry(amounts(**{field: 1}))}, ["FHSA withdrawals"]
    for paid, reimbursed, confirmed in ((0, 0, False), (10001, 10001, False), (10001, 10002, True),
                                        (10001, 10000, False), (10001, 10000, True)):
        yield f"T929 paid {paid}, reimbursed {reimbursed}, confirmed {confirmed}", base | {
            "t4Slips": [t4(1820000)], "disabilitySupports": disability_support_claim(
                paid, reimbursed=reimbursed, confirmed=confirmed)}, ["disability supports"]
    for birth, target in ((1990, 8212500), (1958, 9345400)):
        for delta in (-1, 0, 1, 50000):
            data = base | {"birthYear": birth, "t4Slips": [t4(6700000)],
                           "t4eSlips": [ei(330001, 330001, rate="30%")], "otherInterest": amounts(
                               creditedNotReceived=0, onTaxRefund=0, noSlip=0),
                           "fhsa": fhsa_entry(amounts(box22=300001, box30=60001))}
            if birth < 1960:
                data["t4aOas"] = oas(720005)
            aim_with_interest(data, target + delta, "23400")
            data["disabilitySupports"] = disability_support_claim(150000, weeks=20)
            yield f"T929 row 5 at repayment threshold {target} {delta:+d}", data, [
                "FHSA withdrawals", "disability supports"]
    yield "T929 uses line 23600 even when hypothetical line 25000 needs review", base | {
        "birthYear": 1955, "t4aOas": oas(720000, supplement=10000),
        "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=8615401),
        "disabilitySupports": disability_support_claim(1, weeks=1),
    }, ["disability supports", "OAS"]
    data, parts = minimum_tax_profile(13)
    data["disabilitySupports"] = disability_support_claim(1250001)
    data["fhsa"] = fhsa_entry(amounts(box22=195001, box30=20001))
    found = set()
    for expense in minimum_tax_sweep(data, 13):
        data["employmentExpenses"]["otherExpenses"] = dollars(expense)
        rows, _ = calculate(data)
        delta = rows["T691", "Part 5", "3"] - rows["T691", "Part 5", "4"]
        if abs(delta) <= 1 and delta not in found:
            assert rows["T691", "Part 1", "55"] == 1250001
            found.add(delta)
            yield f"T691 row 55 adjustment, minimum tax {delta:+d} cents", deepcopy(data), [
                *parts, "FHSA withdrawals", "disability supports"]
    if found != {-1, 0, 1}:
        raise ValueError(f"Missing T691 row 55 boundaries: {found}")


def northern_trip(zone, amount, *, expenses=150007, airfare=110003, medical=False):
    return dict(zone=zone, medical=medical, **amounts(amount=amount, expenses=expenses, airfare=airfare))


def northern_traveller(*trips, person="you", method="standard", shared=0, other_trips=0, other_benefit=False):
    return dict(person=person, method=method, othersStandard=dollars(shared), othersUsedBenefit=other_benefit,
                othersNonMedicalTrips=other_trips, trips=list(trips))


def northern_claim(days_a=0, days_b=0, *, extra_a=0, extra_b=0, board=None, travellers=(), **answers):
    return dict(qualifies=True, daysA=days_a, additionalDaysA=extra_a, daysB=days_b, additionalDaysB=extra_b,
                additionalEligible=bool(extra_a or extra_b), board=board, travellers=list(travellers),
                travelEligible=True, benefitsEligible=True, noMedicalOverlap=True) | answers


def sample_northern_residents(inputs, parts, index):
    profile, mode = divmod(index, 7)
    if mode >= 3:
        return
    zone = "A" if profile % 2 else "B"
    travellers = []
    if mode == 1:
        trip = northern_trip(zone, 70003, expenses=73221, airfare=58971)
        travellers.append(northern_traveller(trip, shared=49997, other_trips=1))
    elif mode == 2:
        # The information boxes describe part of income already reported in 14 or 028.
        slip = next((slip for slip in inputs.get("t4Slips", []) if money(slip, "box14") >= 57003), None)
        if slip is not None:
            slip.update(amounts(box32=57003, box33=17001))
        elif not (inputs.get("questions") or {}).get("selfEmployment"):
            inputs.setdefault("t4aSlips", []).append(t4a(other=57003, **amounts(box116=17001)))
        else:
            return
        travellers.append(northern_traveller(northern_trip(zone, 40002),
                         northern_trip(zone, 17001, expenses=15002, medical=True), method="benefit"))
    days_a = (0, 1, 90, 179, 275, 365)[profile % 6]
    days_b = 365 - days_a if profile % 4 != 1 else 0
    if not (days_a or days_b or travellers):
        days_a = 1
    extra = profile % 4 == 0
    board = None
    if profile % 5 == 0 and days_b:
        inputs.setdefault("t4aSlips", []).append(t4a(**amounts(box124=17503)))
        board = amounts(zoneA=0, zoneB=17503)
    inputs["northernResidents"] = northern_claim(days_a, days_b, extra_a=days_a if extra else 0,
                                                 extra_b=days_b if extra and not board else 0,
                                                 travellers=travellers, board=board)
    parts.append("northern residents")


def northern_boundaries():
    parts = ["northern residents"]
    base = {"birthYear": 1990, "birthMonth": 6, "t4Slips": [t4(4200000)]}
    yield "T2222 unqualified claim leaves the return available", base | {
        "northernResidents": {"qualifies": False}}, parts
    yield "T2222 empty qualified claim", base | {"northernResidents": northern_claim()}, parts
    for delta in (-1, 0, 1):
        yield f"T2222 total residency days 365{delta:+d}", base | {
            "northernResidents": northern_claim(225, 140 + delta, extra_a=225)}, parts
        yield f"T2222 additional days 180{delta:+d}", base | {
            "northernResidents": northern_claim(180, 1, extra_a=180 + delta)}, parts
        yield f"T2222 standard amount $1,200{delta:+d} cents", base | {
            "northernResidents": northern_claim(travellers=[northern_traveller(
                northern_trip("B", 40001 + delta), northern_trip("B", 40001, medical=True),
                shared=39998, other_trips=1)])}, parts
        board = amounts(zoneA=0, zoneB=49500 + delta)
        yield f"T2222 board at Zone B residency amount {delta:+d} cents", base | {
            "t4Slips": [t4(4200000) | amounts(box31=39501)], "t4aSlips": [t4a(**amounts(box124=10000))],
            "northernResidents": northern_claim(275, 90, board=board)}, parts
        yield f"T2222 board allocation at slip total {delta:+d} cents", base | {
            "t4Slips": [t4(4200000) | amounts(box31=39501)], "t4aSlips": [t4a(**amounts(box124=10000))],
            "northernResidents": northern_claim(275, 90, board=amounts(zoneA=10000, zoneB=39501 + delta))}, parts
        yield f"T2222 taxable travel allocated at slip total {delta:+d} cents", base | {
            "t4Slips": [t4(4200000) | amounts(box32=72003, box33=36003)],
            "t4aSlips": [t4a(other=47997, **amounts(box116=23997))],
            "northernResidents": northern_claim(travellers=[northern_traveller(
                northern_trip("A", 60000 + delta), northern_trip("B", 60000, medical=True), method="benefit")])}, parts

        # One Zone A day gives $11.00. Steps 2 and 3 make net income
        # $54.95, $55.00 or $55.05 after taxable FHSA income and T929.
        inputs = {"birthYear": 1990, "birthMonth": 6, "t4Slips": [t4(2000, taxable_cpp=False, premiums=False)],
                  "fhsa": fhsa_entry(amounts(box22=5495 + 5 * (delta + 1))),
                  "disabilitySupports": disability_support_claim(2000, weeks=1),
                  "northernResidents": northern_claim(1)}
        yield f"T2222 row 12 at row 11 after FHSA and T929 {delta:+d} cents", inputs, [
            *parts, "FHSA withdrawals", "disability supports"]

    for cap, senior in ((8212500, False), (9345400, True)):
        for delta in (-1, 0, 1, 50000):
            inputs = {"birthYear": 1958 if senior else 1990, "birthMonth": 6, "t4Slips": [t4(6700000)],
                      "t4eSlips": [ei(330001, 330001, rate="30%")],
                      "fhsa": fhsa_entry(amounts(box22=300001, box30=60001)),
                      "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=0),
                      "northernResidents": northern_claim(153, 212, extra_a=153),
                      "tuition": tuition(201001, 0, 0, 0)}
            if senior:
                inputs["t4aOas"] = oas(720005)
            # With OAS the EI chart is already at its 30% repayment cap.
            ei_cap = times(330001, 30) if senior else 0
            aim_with_interest(inputs, cap + delta + 150000 + ei_cap, "23400")
            inputs["disabilitySupports"] = disability_support_claim(150000, weeks=20)
            yield f"T2222 after FHSA and T929 at repayment threshold {cap} {delta:+d}", inputs, [
                *parts, "FHSA withdrawals", "disability supports", "EI", "tuition", *(["OAS"] if senior else [])]

    personal = northern_traveller(northern_trip("A", 120000))
    medical_trip = northern_traveller(northern_trip("B", 120000, medical=True))
    with_benefit = northern_traveller(northern_trip("A", 600), method="benefit")
    for label, claim in (
        ("additional conditions", northern_claim(365, extra_a=1, additionalEligible=False)),
        ("travel conditions", northern_claim(travellers=[personal], travelEligible=False)),
        ("medical overlap", northern_claim(travellers=[medical_trip], noMedicalOverlap=False)),
        ("benefit conditions", northern_claim(travellers=[with_benefit], benefitsEligible=False)),
        ("duplicate claimant", northern_claim(travellers=[personal, personal])),
        ("shared third personal trip", northern_claim(travellers=[personal | {"othersNonMedicalTrips": 2}])),
        ("another claimant used a benefit", northern_claim(travellers=[personal | {"othersUsedBenefit": True}])),
        ("empty traveller", northern_claim(travellers=[northern_traveller(northern_trip("A", 0, expenses=0, airfare=0))])),
    ):
        yield f"T2222 {label}", base | {"t4Slips": [t4(4200000) | amounts(box32=600)],
                                        "northernResidents": claim}, parts
    yield "T2222 missing board allocation", base | {"t4aSlips": [t4a(**amounts(box124=100))],
                                                   "northernResidents": northern_claim(180)}, parts
    yield "T2222 Zone B halves its total once", base | {"northernResidents": northern_claim(travellers=[
        northern_traveller(northern_trip("B", 1), northern_trip("B", 1))])}, parts

    inputs, mixed_parts = minimum_tax_profile(13)
    inputs.update(northernResidents=northern_claim(365, extra_a=365),
                  disabilitySupports=disability_support_claim(1250001, weeks=1),
                  fhsa=fhsa_entry(amounts(box22=195001, box30=20000)))
    found = set()
    for expense in minimum_tax_sweep(inputs, 13):
        inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
        rows, _ = calculate(inputs)
        delta = rows["T691", "Part 5", "3"] - rows["T691", "Part 5", "4"]
        if abs(delta) <= 1 and delta not in found:
            assert rows["T691", "Part 1", "62"] == 803000
            found.add(delta)
            yield f"Northern minimum tax with T691 rows 55 and 62 {delta:+d} cents", deepcopy(inputs), [
                *mixed_parts, *parts, "FHSA withdrawals", "disability supports"]
    if found != {-1, 0, 1}:
        raise ValueError(f"Missing T691 row 62 boundaries: {found}")


def farming_boundaries():
    base = {"birthYear": 1990, "birthMonth": 6}
    parts = ["farming"]
    for line in FARM_INCOME_LINES:
        yield f"T2042 receipt on {line}", base | {"farming": farm({line: 130007})}, parts
    for line in FARM_EXPENSE_LINES:
        yield f"T2042 deduction on {line}", base | {"farming": farm({"9371": 420003}, {line: 150007})}, parts
    for delta in (-1, 0, 1):
        for market in (49000, 50000, 75001):
            # A specified animal valued at cash cost can make purchased
            # stock exceed market value. The entry is the already-valued amount.
            optional = max(0, market - 50000) + delta
            if optional >= 0:
                yield f"T2042 optional inventory at market ceiling {market} {delta:+d}", base | {
                    "farming": farm({"9471": 100000}, {"9711": 150000},
                                    stock=farm_stock(53000, market, optional))}, parts
        yield f"T2042 mandatory adjustment at zero profit {delta:+d}", base | {
            "farming": farm({"9471": 100000}, {"9711": 150000},
                            stock=farm_stock(50000 + delta, 65000, int(delta == 1)))}, parts
        yield f"T2042 9601 and total T4A 048 {delta:+d}", base | {
            "t4aSlips": [t4a(withholding=807, **amounts(box048=12301)), t4a(**amounts(box048=15989))],
            "farming": farm({"9601": 28290 + delta, "9605": 17003})}, parts
        for pay in (0, 240000, 7200000):
            inputs = base | {"farming": farm({"9376": 350000 - min(pay, 240000) + delta})}
            if pay:
                inputs["t4Slips"] = [t4(pay)]
            yield f"Farm CPP threshold with pay {pay} {delta:+d}", inputs, parts
        yield f"T2222 row 12 at residency cap after farm profit and T929 {delta:+d}", base | {
            "farming": farm({"9423": 5400 + delta * 5}), "northernResidents": northern_claim(1),
            "disabilitySupports": disability_support_claim(100, weeks=1),
            "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=200)}, [
            *parts, "northern residents", "disability supports"]
        expenses = dict.fromkeys((*BUSINESS_HOME_COSTS, "personalPart", "carriedForward"), "0.00") | amounts(heat=10000)
        yield f"T2042 home cap {delta:+d}", base | {
            "farming": farm({"9371": 10000 + delta}, home=expenses)}, parts
    yield "T2042 claims that need the farming program forms", base | {
        "farming": {"agriPrograms": True}, "selfEmployment": business(45003)}, parts
    yield "T2042 and T2125 together", base | {"farming": farm({"9371": 450003}),
                                             "selfEmployment": business(45003)}, parts
    yield "Unconfirmed T2042 entry", base | {"farming": farm({"9371": 450003}, confirmed=False)}, parts
    yield "T2042 cash loss with missing inventory", base | {"farming": farm({"9371": 1}, {"9662": 2})}, parts
    yield "T2042 accrued loss needs farm loss treatment", base | {
        "farming": farm({"9371": 1}, {"9662": 2}, method="accrual")}, parts
    yield "T2042 and employment CPP each need review", base | {
        "birthYear": 1965, "t4Slips": [t4(400000)], "t4aP": cpp(retirement=1),
        "farming": farm({"9371": 1}, {"9662": 2}, stock=farm_stock())}, parts
    yield "Break-even farm with unknown CPP election", base | {
        "birthYear": 1958, "t4aP": cpp(retirement=1),
        "farming": farm({"9371": 1}, {"9662": 1})}, parts
    yield "T2042 optional cash adjustment with accrual receipts", base | {
        "farming": farm({"9371": 130007}, method="accrual", stock=farm_stock(1, 2, 2))}, parts

    for target in (9345399, 9345400, 9345401, 9395400):
        inputs = base | {"birthYear": 1958, "farming": farm({"9471": 2100000}),
                         "t4Slips": [t4(4000000)], "t4aOas": oas(720000),
                         "northernResidents": northern_claim(365, extra_a=365),
                         "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=0)}
        aim_with_interest(inputs, target + 200001, "23400")
        inputs["disabilitySupports"] = disability_support_claim(200001, weeks=1)
        yield f"OAS repayment on filed income with farm and T929 at {target}", inputs, [
            *parts, "OAS", "northern residents", "disability supports"]

    inputs, mixed_parts = minimum_tax_profile(13)
    inputs.pop("selfEmployment", None)
    inputs.update(farming=farm({"9371": 950005}, {"9662": 250004}),
                  northernResidents=northern_claim(365, extra_a=365),
                  disabilitySupports=disability_support_claim(450007, weeks=1))
    found = set()
    for expense in minimum_tax_sweep(inputs, 13):
        inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
        rows, _ = calculate(inputs)
        delta = rows["T691", "Part 5", "3"] - rows["T691", "Part 5", "4"]
        if abs(delta) <= 1 and delta not in found:
            found.add(delta)
            yield f"Farm minimum tax with T691 rows 55 and 62 {delta:+d} cents", deepcopy(inputs), [
                *parts, *mixed_parts, "northern residents", "disability supports"]
    if found != {-1, 0, 1}:
        raise ValueError(f"Missing farming minimum tax boundaries: {found}")


def farm_machinery_boundaries():
    base = {"birthYear": 1990, "birthMonth": 6, "farming": farm({"9371": 805000}, {"9790": 3})}
    parts = ["farming", "farm machinery"]
    for number, (rate, numerator, denominator) in LIMITS["farm_cca"].items():
        for days in (1, 181, 365):
            # An odd purchase cost tests incentive rounding before the daily limit.
            cost = 220003
            added = times(cost, numerator, denominator)
            maximum = min(cost, times(cost + added, days * rate, 36500))
            for claim in (None, maximum - 1, maximum, maximum + 1):
                yield f"Farm Class {number}, {days} days, chosen CCA {claim}", base | {
                    "farmCca": cca_entry(farm_cca_class(number, additions=cost, claim=claim), days=days)}, parts

    for delta in (-1, 0, 1):
        for retained in (False, True):
            yield f"Farm Class 10 UCC {delta:+d} cents, property stays {retained}", base | {
                "farming": farm({"9371": 805000, "9600": 7003}, {"9790": 3001}),
                "farmCca": cca_entry(farm_cca_class(
                    "10", opening=45001 + delta, sales=((50007, 35007, 6), (20000, 10000, 0)),
                    retained=retained))}, parts
        yield f"Trade-in sold at original cost {delta:+d} cents", base | {
            "farmCca": cca_entry(farm_cca_class(
                "10", opening=260009, additions=600003, sales=((200000, 202001 + delta, 2001),)))}, parts
        yield f"Farm scrap price less selling costs {delta:+d} cents", base | {
            "farmCca": cca_entry(farm_cca_class(
                "8", opening=100001, sales=((300007, 11000 + delta, 11000),), retained=False))}, parts
        inputs = base | {"farming": farm({"9471": 350000 + delta}, {"9711": 300000},
                                        stock=farm_stock(52000, 60003)),
                         "farmCca": cca_entry(farm_cca_class("12", additions=102000))}
        yield f"T2042 cash loss after CCA and inventory {delta:+d} cents", inputs, parts
        yield f"Equipment terminal loss brings farm CPP to exemption {delta:+d} cents", base | {
            "farming": farm({"9471": 400000 + delta}),
            "farmCca": cca_entry(farm_cca_class("8", opening=55000, sales=((60000, 5000, 0),), retained=False)),
        }, parts

    for label, fields in (
        ("unconfirmed sale with zero claim", {"farmCca": cca_entry(farm_cca_class(
            "8", opening=300007, claim=0, sales=((400000, 230003, 0),)), confirmed=False)}),
        ("unconfirmed purchase with zero claim", {"farmCca": cca_entry(farm_cca_class(
            "8", additions=100003, claim=0), confirmed=False)}),
        ("building sold", {"farmCca": cca_entry(farm_cca_class(
            "6", opening=300007, sales=((500007, 200003, 0),), retained=False))}),
        ("duplicate Class 8", {"farmCca": cca_entry(farm_cca_class("8", additions=30301)),
                               "businessCca": cca_entry(cca_class("8", opening=230005))}),
        ("days disagree by one", {"farmCca": cca_entry(farm_cca_class("8", additions=30301), days=364),
                                  "businessVehicle": vehicle_claim() | {
                                      "cca": vehicle_cca("10", passenger=False, opening=120003)}}),
        ("no farm statement", {"farming": None, "farmCca": cca_entry(farm_cca_class("10", opening=30301))}),
        ("retained class without amounts", {"farmCca": cca_entry(farm_cca_class("10", claim=0))}),
        ("zero CCA at break-even", {"farming": farm(),
                                    "farmCca": cca_entry(farm_cca_class("10", opening=30301, claim=0))}),
    ):
        yield f"Farm machinery {label}", base | fields, parts

    yield "Farm machinery loss before inventory and employment CPP pension start", base | {
        "birthYear": 1965, "t4Slips": [t4(100)], "t4aP": cpp(retirement=1),
        "farming": farm({"9371": 1}), "farmCca": cca_entry(farm_cca_class("12", additions=2)),
    }, parts

    # Mix a building, a trade-in with retained property, and a second class
    # sold before the cash inventory, farm home and other return calculations.
    home = dict.fromkeys((*BUSINESS_HOME_COSTS, "personalPart", "carriedForward"), "0.00") | amounts(
        heat=120001, electricity=100003, personalPart=200007)
    for senior in (False, True):
        inputs = base | {
            "birthYear": 1958 if senior else 1990,
            "farming": farm({"9371": 1300000}, {"9764": 1200000}, stock=farm_stock(360000, 500000, 90001), home=home),
            "farmCca": cca_entry(farm_cca_class("6", additions=100002, claim=7201),
                                 farm_cca_class("10", opening=50003, additions=190001, sales=((60000, 40001, 1),)),
                                 farm_cca_class("8", opening=140007, sales=((150003, 80001, 0),), retained=False)),
            "businessVehicle": vehicle_claim(9000, 15000, fuel=93003, parking=12301) | {
                "cca": vehicle_cca("10.1", opening=143003, claim=10001)},
            "businessCca": cca_entry(cca_class("50", additions=160003, claim=18001)),
            "t4Slips": [t4(6000000 if senior else 1500000) | amounts(box38=140003, box39=70002, box43=180003)],
            "rentalIncome": rental(510005, repairs=570003), "northernResidents": northern_claim(365),
            "disabilitySupports": disability_support_claim(85001, weeks=12), "childCare": care_claim(55003),
            "dependentChildren": [dependent_child(claim="childAmount")],
            "canadaWorkersBenefit": worker() | {"hasEligibleDependant": True},
        }
        if senior:
            inputs.update(t4aOas=oas(720003), t4eSlips=[ei(850001, 850001, rate="30%")],
                          otherInterest=amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=0))
            aim_with_interest(inputs, 9500001, "23400", business_vehicle=True)
        yield f"Farm trade-in with inventory, home office and deductions, senior {senior}", inputs, [
            *parts, "business vehicle", "vehicle CCA", "equipment CCA", "security options", "rental",
            "child care", "northern residents", "disability supports",
        ]

    inputs, mixed_parts = minimum_tax_profile(13)
    inputs.pop("selfEmployment", None)
    inputs.update(farming=farm({"9371": 1450007}),
                  farmCca=cca_entry(farm_cca_class("8", opening=145007, additions=89003, sales=((90000, 67001, 1),))),
                  northernResidents=northern_claim(365), disabilitySupports=disability_support_claim(240001, weeks=8))
    found = set()
    for expense in minimum_tax_sweep(inputs, 13):
        inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
        delta = minimum_tax_delta(inputs)
        if abs(delta) <= 1 and delta not in found:
            found.add(delta)
            yield f"Farm machinery at minimum tax threshold {delta:+d} cents", deepcopy(inputs), [*parts, *mixed_parts]
    if found != {-1, 0, 1}:
        raise ValueError(f"Missing farm machinery minimum tax boundaries: {found}")


def security_options_boundaries():
    base = {"birthYear": 1990, "birthMonth": 6}
    parts = ["security options", "Forces or police"]
    for released in (0, 1, 499999, 500000, 500001):
        for with_pay in (False, True):
            inputs = base | {"deferredSecurityOptions": deferred_options(500000, released)}
            if with_pay:
                inputs["t4Slips"] = [t4(750005) | amounts(box90=65003, box92=32502, box43=120005)]
            yield f"T1212 release {released} with T4 {with_pay}", inputs, parts
    yield "T1212 conditions", base | {"deferredSecurityOptions": deferred_options(10005, 1, confirmed=False)}, parts
    yield "Unreported option benefit or donated option securities", base | {"questions": {"securityOptions": True}}, parts
    yield "T1212 employment amount, workers benefit and medical supplement with no slip", base | {
        "deferredSecurityOptions": deferred_options(850003, 750005), "canadaWorkersBenefit": worker(),
        "medicalExpenses": medical_claim(600003)}, parts
    for delta in (-1, 0, 1):
        yield f"T4 option deductions at the aggregate slip ceiling {delta:+d}", base | {
            "t4Slips": [t4(2000000) | amounts(box38=120000, box90=80000, box39=50000, box41=50000,
                                           box91=60000, box92=40000 + delta)]}, parts
        yield f"T4 mission deduction at box 14 {delta:+d}", base | {
            "t4Slips": [t4(1600000) | amounts(box43=1600000 + delta)]}, parts
        yield f"T1A reminder with no rental or business loss {delta:+d} cents", base | {
            "t4Slips": [t4(350000, rpp=1) | amounts(box43=350000)],
            "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=1 + delta),
        }, parts
        yield f"T1A Part 2 after farm inventory and rental loss {delta:+d} cents", {
            "birthYear": 1945, "birthMonth": 6, "t4Slips": [t4(1000000, False, False) | amounts(
                box38=120000, box39=60000, box43=851000 + delta)],
            "deferredSecurityOptions": deferred_options(2001, 2001),
            "farming": farm({"9471": 1600000}, {"9711": 1700000}, stock=farm_stock(150000, 250000, 80000)),
            "rentalIncome": rental(100000, repairs=270000),
        }, [*parts, "farming", "rental"]

    home = dict.fromkeys((*BUSINESS_HOME_COSTS, "personalPart", "carriedForward"), "0.00") | amounts(
        heat=170001, maintenance=250003, personalPart=330009, carriedForward=21007)
    # Include stock reversals, a cash loss cleared by inventory, and the
    # home expense limit after operating costs and CCA have been deducted.
    farm_costs = {"farming": farm({"9376": 1250000}, {"9662": 1100000, "9937": 200005},
                                   stock=farm_stock(700000, 1050000, 260003), home=home),
                  "businessVehicle": vehicle_claim(12001, 19000, parking=25003, fuel=140003, insurance=45007) | {
                      "cca": vehicle_cca("10", opening=1750000, claim=300001, passenger=False)},
                  "businessCca": cca_entry(cca_class("8", opening=180001, additions=250003))}
    for travel in (False, True):
        inputs = base | deepcopy(farm_costs) | {
            "t4Slips": [t4(2150000) | amounts(box38=175003, box39=87502, box43=280003)],
            "deferredSecurityOptions": deferred_options(900001, 250005),
            "disabilitySupports": disability_support_claim(450001, weeks=12),
            "childCare": care_claim(160003), "medicalExpenses": medical_claim(410007),
            "dependentChildren": [dependent_child(claim="childAmount")],
            "canadaWorkersBenefit": worker(advanced=8501) | {"hasEligibleDependant": True},
            "northernResidents": northern_claim(128, 237, extra_a=128, travellers=[
                northern_traveller(northern_trip("B", 105003))] if travel else []),
        }
        sample_benefits(inputs, [], 0)
        yield f"Stock options and mission pay with farm costs and northern travel {travel}", inputs, [
            *parts, "farming", "business vehicle", "equipment CCA", "northern residents", "disability supports", "benefits"]

    for senior, repayment_limit in ((False, 8212500), (True, 9345400)):
        for delta in (-1, 0, 1, 50000):
            inputs = base | {"birthYear": 1958 if senior else 1990,
                             "t4Slips": [t4(5600000) | amounts(box90=360005, box91=180003, box43=450005)],
                             "t4eSlips": [ei(330001, 330001, rate="30%")],
                             "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=0),
                             "northernResidents": northern_claim(200, 165),
                             "t5Slips": [foreign_position("USA", income=230000, tax=20000, slip=True)],
                             "foreignIncomeConditions": True, "foreignTaxConditions": True}
            if senior:
                inputs["t4aOas"] = oas(670003)
            # OAS worksheet row 15 follows the EI repayment. At this
            # income EI is capped at 30% of the regular benefit.
            ei_repayment = times(330001, 30) if senior else 0
            aim_with_interest(inputs, repayment_limit + ei_repayment + delta - 190001, "23400")
            inputs["deferredSecurityOptions"] = deferred_options(400003, 190001)
            yield f"Deferred benefit near repayment threshold {repayment_limit} {delta:+d}", inputs, parts

    inputs, mixed = minimum_tax_profile(13)
    inputs.pop("selfEmployment", None)
    inputs.update(deepcopy(farm_costs))
    inputs["t4Slips"][0].update(amounts(box38=350000, box39=175000, box90=850006, box92=425003, box43=490007))
    inputs.update(deferredSecurityOptions=deferred_options(550003, 320001),
                  northernResidents=northern_claim(365, extra_a=365),
                  disabilitySupports=disability_support_claim(450007, weeks=1))
    found = set()
    for expense in minimum_tax_sweep(inputs, 13, business_vehicle=True):
        inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
        rows, _ = calculate(inputs, business_vehicle=True)
        delta = rows["T691", "Part 5", "3"] - rows["T691", "Part 5", "4"]
        if abs(delta) <= 1 and delta not in found:
            found.add(delta)
            yield f"Stock options with T691 rows 28, 29, 35 and 61 {delta:+d} cents", deepcopy(inputs), [*mixed, *parts, "farming"]
    if found != {-1, 0, 1}:
        raise ValueError(f"Missing stock options minimum tax boundaries: {found}")


def business_investment_loss_boundaries():
    base = {"birthYear": 1990, "birthMonth": 6}
    parts = ["business investment loss"]
    interest = {"otherInterest": amounts(noSlip=500000, onTaxRefund=0, creditedNotReceived=0)}
    for delta in (-1, 0, 1):
        yield f"T1436 with no earlier deduction, odd-cent loss {delta:+d}", base | interest | {
            "businessInvestmentLoss": investment_loss(100001 + delta, election=True),
        }, parts
        yield f"T1436 row 14 at row 7 {delta:+d}", base | interest | {
            "businessInvestmentLoss": investment_loss(500001, 220007, 220007 + delta),
        }, parts
        for prior in (0, 100000, 300000):
            used = 130007 if prior else 0
            yield f"T1436 row 16 at the available reduction {prior} {delta:+d}", base | interest | {
                "businessInvestmentLoss": investment_loss(max(0, prior + delta), used + prior, used),
            }, parts
        yield f"Schedule 3 reclassified loss equals combined gains {delta:+d}", base | interest | {
            "businessInvestmentLoss": investment_loss(900001, 275007 + delta, 0),
            "capitalGains": share_sale(-90007), "t3Slips": [trust_slip(gain=165013)], "t3Conditions": True,
            "t5Slips": [dividends(0, 0, gain=200001)],
        }, [*parts, "gains", "T3"]
        yield f"Line 25300 cap after the T1436 reduction {delta:+d}", base | interest | {
            "businessInvestmentLoss": investment_loss(220003, 140003, 90000),
            "capitalGains": share_sale(150007), "t3Slips": [trust_slip(gain=50007)], "t3Conditions": True,
            "t5Slips": [dividends(0, 0, gain=20003)],
            "netCapitalLosses": net_capital_loss(110000, 85007 + delta),
        }, [*parts, "gains", "T3", "net capital losses"]
    yield "T1436 positive loss with conditions unconfirmed", base | interest | {
        "businessInvestmentLoss": investment_loss(221005, confirmed=False),
    }, parts
    yield "T1436 prior reductions without earlier deductions", base | interest | {
        "businessInvestmentLoss": investment_loss(101, reductions=1),
    }, parts
    yield "T1436 converts a loss to Schedule 3 without other income", base | {
        "businessInvestmentLoss": investment_loss(100003, 170003, 10),
    }, parts
    yield "T1436 loss with no other income", base | {
        "businessInvestmentLoss": investment_loss(1, election=True),
    }, parts
    yield "T1A carryover and earlier restricted farm claim each need review", base | {
        "otherInterest": amounts(noSlip=100, onTaxRefund=0, creditedNotReceived=0),
        "businessInvestmentLoss": investment_loss(201),
        "farming": farm({"9371": 1}), "rentalIncome": rental(1, repairs=2),
        "restrictedFarmLosses": non_capital_loss(3, 2),
    }, [*parts, "rental", "farming", "earlier restricted farm loss"]

    # The repayment belongs on T1A Part 2 E. Gross T1436 controls
    # vary by cents while the 50% calculation is rounded once.
    for loss in (1528963, 1528964, 1528965, 1528966):
        yield f"T1A unused ABIL after OAS repayment, gross loss {loss}", base | {
            "birthYear": 1950, "t4aOas": oas(880000), "t5Slips": [dividends(0, 0, gain=20000000)],
            "netCapitalLosses": net_capital_loss(10000000, 10000000),
            "businessInvestmentLoss": investment_loss(loss),
        }, [*parts, "OAS", "net capital losses"]
    for loss in (1453571, 1453572, 1453573, 1453574):
        yield f"T1A unused ABIL after EI repayment, gross loss {loss}", base | {
            "t4eSlips": [ei(850000, 850000, rate="30%")], "capitalGains": share_sale(17000000),
            "netCapitalLosses": net_capital_loss(8500000, 8500000),
            "businessInvestmentLoss": investment_loss(loss),
        }, [*parts, "EI", "net capital losses"]
    for source in ("main", "restricted", "business", "rental", "earlier restricted"):
        inputs = base | {
            "t4Slips": [t4(3500000) | amounts(box42=530003, box77=19001, box38=160003, box39=80002)],
            "employmentExpenses": employment(method="commission", meals="750.01", advertising="2010.03"),
            "nonCapitalLosses": non_capital_loss(400001, 240001, rental_or_resource=False),
            "otherInterest": amounts(noSlip=73003, onTaxRefund=0, creditedNotReceived=0),
            "northernResidents": northern_claim(365), "disabilitySupports": disability_support_claim(81007, weeks=7),
            "dependentChildren": [dependent_child(claim="childAmount")], "childCare": care_claim(72003),
            "canadaWorkersBenefit": worker() | {"hasEligibleDependant": True},
            "medicalExpenses": medical_claim(650003),
        }
        if source in ("main", "restricted"):
            inputs["farming"] = farm({"9371": 220003}, {"9662": 910005},
                                     stock=farm_stock(110003, 140003), loss_type=source)
        elif source == "earlier restricted":
            inputs["farming"] = farm({"9371": 510001})
            inputs["restrictedFarmLosses"] = non_capital_loss(390005, 330003, rental_or_resource=False)
        elif source == "business":
            inputs["selfEmployment"] = business(620001, insurance=200001)
        else:
            inputs["rentalIncome"] = rental(65001, repairs=145003)
        baseline, _ = calculate(inputs)
        # T929 row 5 uses the signed net amount before the disability
        # supports deduction, so the boundary must rework it with the ABIL.
        low, high = 0, 14000000
        while high - low > 1:
            middle = (low + high) // 2
            trial = inputs | {"businessInvestmentLoss": investment_loss(middle)}
            try:
                calculate(trial)
            except Refusal as error:
                if str(error) not in ("farm loss carry", "business investment loss carry"):
                    raise
                high = middle
            else:
                low = middle
        assert baseline["T1", "", "23600"] > 0
        for loss in range(high - 2, high + 2):
            yield f"T1A boundary beside {source} and commission, gross ABIL {loss}", inputs | {
                "businessInvestmentLoss": investment_loss(loss, election=True),
            }, [*parts, "stock options", "commission expenses", "northern residents", "disability supports",
                "child care", "family CWB", "non-capital losses"]

    for reclassification in (0, 340009):
        inputs, mixed_parts = minimum_tax_profile(13)
        inputs.update(businessInvestmentLoss=investment_loss(1800003, reclassification),
                      farming=farm({"9371": 550005}, {"9811": 1040007}, stock=farm_stock(), loss_type="restricted"))
        sale = inputs["capitalGains"]["dispositions"][0]
        low, high = 750005, 500000000
        while high - low > 1:
            middle = (low + high) // 2
            sale["proceeds"] = dollars(middle)
            if minimum_tax_delta(inputs) > 0:
                high = middle
            else:
                low = middle
        found = set()
        for proceeds in range(high - 100, high + 40):
            sale["proceeds"] = dollars(proceeds)
            delta = minimum_tax_delta(inputs)
            if abs(delta) <= 1 and delta not in found:
                found.add(delta)
                yield f"T691 ABIL with reduction {reclassification}, delta {delta:+d}", deepcopy(inputs), [
                    *parts, "farm loss", *mixed_parts]
        if found != {-1, 0, 1}:
            raise ValueError(f"Missing ABIL minimum-tax boundaries at reduction {reclassification}: {found}")


def farm_loss_boundaries():
    base = {"birthYear": 1990, "birthMonth": 6}
    parts = ["farming", "farm loss"]
    for loss in (1, 249999, 250000, 250001, 250002, 920000, 3249999, 3250000, 3250001):
        for answer in ("main", "restricted"):
            yield f"T2042 {answer} loss {loss} cents with employment", base | {
                "t4Slips": [t4(8120000)],
                "farming": farm({"9371": 400001}, {"9662": 400001 + loss}, stock=farm_stock(), loss_type=answer),
            }, parts
    home = dict.fromkeys((*BUSINESS_HOME_COSTS, "personalPart", "carriedForward"), "0.00") | amounts(
        heat=180003, personalPart=140001, carriedForward=9001)
    for answer in (None, "unsure", "personal", "main", "restricted"):
        for delta in (-1, 0, 1):
            # The Class 12 tool and operating costs give a $650.01 cash
            # loss, partly absorbed by the mandatory and optional values.
            yield f"T2042 {answer} after CCA, inventory and home costs {delta:+d}", base | {
                "farming": farm({"9471": 120000}, {"9764": 165001},
                                stock=farm_stock(41000, 80000, 24001 + delta), home=home, loss_type=answer),
                "farmCca": cca_entry(farm_cca_class("12", additions=20000)),
                "otherInterest": amounts(noSlip=200000, onTaxRefund=0, creditedNotReceived=0),
            }, [*parts, "farm machinery"]
        yield f"T2042 accrual loss source {answer}", base | {
            "t4Slips": [t4(1650001)],
            "farming": farm({"9471": 900001}, {"9798": 1600033}, method="accrual", home=home, loss_type=answer),
        }, parts

    for delta in (-1, 0, 1):
        for cap in ("balance", "profit"):
            available, profit = (130001, 270003) if cap == "balance" else (270003, 130001)
            yield f"Earlier restricted farm loss at {cap} cap {delta:+d}", base | {
                "farming": farm({"9371": profit}),
                "restrictedFarmLosses": non_capital_loss(available, min(available, profit) + delta),
                "nonCapitalLosses": non_capital_loss(48001, 10001, rental_or_resource=False),
            }, ["farming", "earlier restricted farm loss", "non-capital losses"]
        yield f"T1A amount G after rental loss, job costs and box 77 {delta:+d}", base | {
            "t4Slips": [t4(100000) | amounts(box42=30000, box77=10000, box38=1000, box39=500)],
            "farming": farm({"9471": 9000}, {"9764": 97500 + delta}, stock=farm_stock(), loss_type="main"),
            "employmentExpenses": employment(method="commission", meals="100.00"),
            "wageLossReplacement": wage_replacement(6000, 1330, 1000),
            "rentalIncome": rental(10000, repairs=13000),
            "otherInterest": amounts(noSlip=8000, onTaxRefund=0, creditedNotReceived=0),
        }, [*parts, "rental", "T4 commissions", "commission expenses", "stock options", "wage-loss replacement",
            "workers compensation repayment"]
        yield f"No payroll and farm loss against interest {delta:+d}", base | {
            "farming": farm({"9371": 8500}, {"9662": 123500 + delta}, stock=farm_stock(), loss_type="main"),
            "otherInterest": amounts(noSlip=115000, onTaxRefund=0, creditedNotReceived=0),
        }, parts
    yield "Earlier restricted farm claim needs confirmation", base | {
        "farming": farm({"9371": 160003}),
        "restrictedFarmLosses": non_capital_loss(55001, 15001, confirmed=False),
    }, ["farming", "earlier restricted farm loss"]
    yield "Earlier restricted farm claim needs a current farming profit", base | {
        "t4Slips": [t4(3300000)], "restrictedFarmLosses": non_capital_loss(55001, 15001),
    }, ["earlier restricted farm loss"]
    yield "Farm loss in a partial CPP year", base | {
        "birthYear": 1955, "t4Slips": [t4(6000000, cpp_month_count=6)],
        "farming": farm({"9371": 420000}, {"9662": 700003}, stock=farm_stock(), loss_type="restricted"),
    }, parts

    for senior in (False, True):
        for move in (False, True):
            inputs = base | {
                "birthYear": 1958 if senior else 1990,
                "t4Slips": [t4(10300000 if senior else 2680000) | amounts(
                    box42=240001, box77=33003, box38=187003, box39=93502),
                    t4(0) | amounts(box87=84003)],
                "farming": farm({"9471": 1000000}, {"9711": 1570003}, stock=farm_stock(70001, 120003, 23007),
                                home=home, loss_type="restricted" if senior else "main"),
                "farmCca": cca_entry(farm_cca_class("8", opening=180000)),
                "employmentExpenses": employment(method="commission", advertising="590.07", accountingFees="230.05",
                                                 meals="700.01", entertainment="110.01", lodging="1480.01"),
                "employeeGstRebate": gst(139001), "northernResidents": northern_claim(0, 365),
                "disabilitySupports": disability_support_claim(125007, weeks=14),
                "dependentChildren": [dependent_child(claim="childAmount")], "childCare": care_claim(62303),
                "canadaWorkersBenefit": worker() | {"hasEligibleDependant": True, "includeExemptIncome": True},
            }
            if senior:
                inputs["t4aOas"] = oas(640003)
            inputs["medicalExpenses"] = medical_claim(430007) | {"wageLossPlanIncome": not move}
            if move:
                inputs["movingExpenses"] = moving(boxes(inputs["t4Slips"], "box14"), 210003, newWorkExpenses="2400.01")
            else:
                inputs["wageLossReplacement"] = wage_replacement(630007, 111003, 87001)
            sample_benefits(inputs, [], 0)
            yield f"Farm loss with commission job, GST rebate and T4 amounts, senior {senior}, move {move}", inputs, [
                *parts, "farm machinery", "commission expenses", "workers compensation repayment", "emergency volunteer pay",
                "GST370", "northern residents", "disability supports", "child care", "moving" if move else "wage-loss replacement",
            ]
    yield from farm_loss_amt_boundaries(parts)


def farm_loss_amt_boundaries(parts):
    for answer in ("main", "restricted", "earlier"):
        inputs, _ = minimum_tax_profile(13)
        inputs.pop("movingExpenses", None)
        inputs.pop("selfEmployment", None)
        prior = answer == "earlier"
        inputs.update(farming=farm({"9371": 1125003}, {"9764": 400001 if prior else 1930011},
                                   stock=farm_stock(), loss_type=None if prior else answer),
                      farmCca=cca_entry(farm_cca_class("8", opening=345001)),
                      employmentExpenses=employment(method="commission", advertising="1500.03",
                                                    accountingFees="250.01", meals="800.03", otherExpenses="2100.06"),
                      nonCapitalLosses=non_capital_loss(750003, 150007, rental_or_resource=False))
        if prior:
            inputs["restrictedFarmLosses"] = non_capital_loss(900005, 500009)
        inputs["t4Slips"][0].update(amounts(box42=340005, box77=103007))
        sale = inputs["capitalGains"]["dispositions"][0]

        def amt_margin(proceeds):
            sale["proceeds"] = dollars(proceeds)
            rows, _ = calculate(inputs)
            if prior and rows.prior_loss_amt_upper_delta is not None:
                return rows.prior_loss_amt_upper_delta
            return rows["T691", "Part 5", "3"] - rows["T691", "Part 5", "4"]

        low, high = 120322, 500000000
        while high - low > 1:
            middle = (low + high) // 2
            if amt_margin(middle) > 0:
                high = middle
            else:
                low = middle
        found = set()
        for proceeds in range(high - 100, high + 40):
            delta = amt_margin(proceeds)
            if abs(delta) <= 1 and delta not in found:
                found.add(delta)
                yield f"T691 with commission expenses and {answer} farm loss {delta:+d}", deepcopy(inputs), [
                    *(["farming", "earlier restricted farm loss"] if prior else parts),
                    "farm machinery", "commission expenses", "workers compensation repayment", "non-capital losses",
                ]
        if found != {-1, 0, 1}:
            raise ValueError(f"Missing farm loss minimum-tax boundaries for {answer}: {found}")


def t4_amount_boundaries():
    base = {"birthYear": 1990, "birthMonth": 6}
    for delta in (-1, 0, 1):
        for method in ("salary", "commission"):
            # Round the sum of the two odd-cent costs, then apply the cap
            # only on transfer to T1. Box 77 bypasses the transfer limit.
            extras = (amounts(advertising=10000, entertainment=1) if method == "commission" else {})
            expenses = employment(method=method, meals="600.01", **extras)
            total = 40001 if method == "commission" else 30001
            yield f"T777 {method} at commission ceiling {delta:+d}", base | {
                "t4Slips": [t4(1200000) | amounts(box42=total + delta, box77=101)], "employmentExpenses": expenses,
            }, ["T4 commissions", "workers compensation repayment"]
        yield f"Commission with legal and accounting fees at ceiling {delta:+d}", base | {
            "t4Slips": [t4(1200000) | amounts(box42=30003 + delta)],
            "employmentExpenses": employment(method="commission", legalFees="100.02",
                                             accountingFees="100.01", advertising="100.00"),
        }, ["T4 commissions", "commission expenses"]
        yield f"Volunteer exemption per slip {delta:+d}", base | {
            "t4Slips": [t4(0) | amounts(box87=100000 + delta), t4(0) | amounts(box87=79003)],
        }, ["emergency volunteer pay"]
        yield f"Wage-loss contributions at payments {delta:+d}", base | {
            "t4Slips": [t4(950003) | amounts(box77=125001)],
            "wageLossReplacement": wage_replacement(510000, 600007, 510000 + delta),
        }, ["wage-loss replacement", "workers compensation repayment"]
        yield f"Medical supplement excluding plan benefits at earnings floor {delta:+d}", base | {
            "t4Slips": [t4(125000 + 439000 + 2150000 + delta) | amounts(box77=125000)],
            "wageLossReplacement": wage_replacement(2150000, 150003, 100001),
            "medicalExpenses": medical_claim(830005) | {"wageLossPlanIncome": True},
        }, ["wage-loss replacement", "workers compensation repayment"]
        yield f"GST expense base with capped commission and compensation repayment {delta:+d}", base | {
            "t4Slips": [t4(1500000) | amounts(box42=95000, box77=180001)],
            "employmentExpenses": employment(method="commission", advertising="1250.03"),
            "employeeGstRebate": gst(95000 + delta),
        }, ["commission expenses", "workers compensation repayment", "GST370"]

    for volunteer in (None, "firefighter", "searchAndRescue", "medicalFirstResponder"):
        for include in (False, True):
            claim = {"claim": volunteer, "had200EligibleHours": True, "receivedExemptPay": True} if volunteer else None
            inputs = base | {
                "t4Slips": [t4(420000) | amounts(box87=89001), t4(0) | amounts(box87=77003)],
                "volunteer": claim, "disabilitySupports": disability_support_claim(780001, weeks=9),
                "dependentChildren": [dependent_child(claim="childAmount")], "childCare": care_claim(520001),
                "canadaWorkersBenefit": worker() | {"hasEligibleDependant": True, "includeExemptIncome": include},
            }
            sample_benefits(inputs, [], 0)
            yield f"Two volunteer employers with claim {volunteer}, CWB choice {include}", inputs, [
                "emergency volunteer pay", "child care", "disability supports", "family CWB", "benefits"]
    yield "Compensation repayment from a former job with no current pay", base | {
        "t4Slips": [t4(0) | amounts(box77=100003)], "t5Slips": [dividends(0, 0, 1850000)],
    }, ["workers compensation repayment"]
    yield "Volunteer exemption with a workers-benefit claim but no choice", base | {
        "t4Slips": [t4(620001) | amounts(box87=20001)], "canadaWorkersBenefit": worker(),
    }, ["emergency volunteer pay"]

    # Exercise the T777 home-income ceiling separately from the commission
    # ceiling, plus the printed vehicle allocation and GST treatment.
    home = amounts(utilities=90007, maintenance=0, other=0, insurance=30001, propertyTaxes=100003,
                   relatedIncome=980005, relatedDeductions=20001, employmentUsePercent=2400)
    costs = employment(method="commission", advertising="900.01", accountingFees="120.03",
                       meals="380.07", entertainment="210.05", homeOffice=home,
                       vehicle={"workKm": "4507", "totalKm": "12000",
                                **amounts(fuel=300007, maintenance=0, other=0, licence=10501,
                                          insurance=89009, reimbursements=53003)})
    for senior in (False, True):
        inputs = base | {
            "birthYear": 1958 if senior else 1990, "farming": farm({"9371": 710005}),
            "farmCca": cca_entry(farm_cca_class("10", opening=180003, additions=55007,
                                                sales=((110007, 90007, 18003),))),
            "t4Slips": [t4(9500000 if senior else 1550000, rpp=20001) | amounts(
                box42=540003 if senior else 210007, box77=90303, box87=79001, box38=67003, box39=33502)],
            "employmentExpenses": costs, "wageLossReplacement": wage_replacement(130007, 80001, 43001),
            "northernResidents": northern_claim(0, 365), "disabilitySupports": disability_support_claim(97003, weeks=12),
            "dependentChildren": [dependent_child(claim="childAmount")], "childCare": care_claim(58003),
            "canadaWorkersBenefit": worker() | {"hasEligibleDependant": True, "includeExemptIncome": True},
        }
        if senior:
            inputs["t4aOas"] = oas(650003)
        yield f"Commission with farm machinery and earlier deductions, senior {senior}", inputs, [
            "T4 commissions", "commission expenses", "emergency volunteer pay", "farm machinery", "wage-loss replacement",
            "northern residents", "disability supports", "workers compensation repayment", "child care"]

    for cap_binds in (False, True):
        inputs, parts = minimum_tax_profile(13)
        inputs.pop("selfEmployment", None)
        inputs.pop("movingExpenses", None)
        inputs.update(farming=farm({"9376": 1111003}), farmCca=cca_entry(farm_cca_class("8", opening=670003)),
                      nonCapitalLosses=non_capital_loss(1500007, 530003, rental_or_resource=False))
        first = inputs["t4Slips"][0]
        first.update(amounts(box42=190001 if cap_binds else money(first, "box14"), box77=230003))
        inputs["employmentExpenses"] = employment(method="commission", advertising="1800.03",
                                                  accountingFees="250.01", otherExpenses="2300.00")
        sale = inputs["capitalGains"]["dispositions"][0]
        low, high = 120322, 500000000
        while high - low > 1:
            middle = (low + high) // 2
            sale["proceeds"] = dollars(middle)
            if minimum_tax_delta(inputs) > 0:
                high = middle
            else:
                low = middle
        found = set()
        for proceeds in range(high - 80, high + 20):
            sale["proceeds"] = dollars(proceeds)
            delta = minimum_tax_delta(inputs)
            if abs(delta) <= 1 and delta not in found:
                found.add(delta)
                yield f"Commission expenses and prior losses at AMT {delta:+d}, cap {cap_binds}", deepcopy(inputs), [
                    *parts, "commission expenses", "farm machinery", "non-capital losses"]
        if found != {-1, 0, 1}:
            raise ValueError(f"Missing commission minimum-tax boundaries {cap_binds}: {found}")


def sampled_return(random, index, *, couple_cwb=True, partner_transfers=True, children=True, split_random=None,
                   child_care=True, family_cwb=True, business_vehicle=False, child_disability=False,
                   other_dependants=True, adult_dependants=True, infirm_adults=True, net_capital_losses=True,
                   foreign_income=True, t3_slips=True, business_cca=True, support_payments=True, non_capital_losses=True,
                   vehicle_cca_lease=True, rental_depreciation=True):
    inputs, parts = sampled_person(random, index)
    sample_fhsa_supports(inputs, parts, index)
    sample_farm(inputs, parts, index)
    sample_security_options(inputs, parts, index)
    if sample_equipment_cca(inputs, index, business_cca):
        parts.append("equipment CCA")
    if sample_support_payments(inputs, index, support_payments):
        parts.append("support payments")
    if sample_non_capital_loss(inputs, index, non_capital_losses):
        parts.append("non-capital losses")
    status = ("married", "married", "commonLaw", "commonLaw",
              "single", "divorced", "separated", "widowed")[(index // 2) % 8]
    inputs.update(maritalStatus=status, statusChangedIn2025=False, partner=None)
    if status not in ("married", "commonLaw"):
        sample_foreign_pensions(inputs, parts, index)
        sample_spousal_plan(inputs, parts, index)
        sample_rdsp(inputs, parts, index)
        if children and index % 3 == 0:
            child_income = (0, 194899, 194900, 194901, 1612899, 1612900, 1612901,
                            2143999, 2144000, 2144001)[index // 16 % 10]
            listed = [dependent_child(child_income)]
            listed.extend(dependent_child(claim="childAmount") for _ in range(index // 5 % 3))
            inputs.update(dependentChildren=listed,
                          eligibleDependantConditions=True, canadaWorkersBenefit=None)
            parts.append("children")
        sample_child_parts(inputs, parts, index, child_care, family_cwb)
        sample_pending_parts(inputs, parts, index, business_vehicle, child_disability,
                             vehicle_cca_lease, rental_depreciation)
        sample_other_dependant_claims(random, inputs, parts, index, other_dependants)
        sample_adult_dependant_claims(random, inputs, parts, index, adult_dependants)
        if infirm_adults and adult_dependants and index % 4 == 2:
            sample_eligible_adult(random, inputs, parts)
        if infirm_adults and index % 41 == 0:
            inputs.setdefault("questions", {})["otherPersonSplitIncome"] = True
        if sample_foreign_income(inputs, index, foreign_income):
            parts.append("foreign income")
        if sample_t3(inputs, index, t3_slips):
            parts.append("T3")
        sample_joint_investments(inputs, parts, index)
        sample_farm_land(inputs, parts, index)
        sample_t5013(inputs, parts, index)
        sample_farm_buildings(inputs, parts, index)
        sample_farm_structures(inputs, parts, index)
        sample_net_capital_losses(inputs, parts, index, net_capital_losses)
        return inputs, parts
    net = random.choice((0, 194899, 194900, 194901, 1453800, 1612899, 1612900,
                         1612901, 2143999, 2144000, 2144001, random.randrange(8500001)))
    caregiver = infirm_adults and index % 7 != 0 and index % 6 < 2
    if caregiver:
        net = random.choice(INFIRM_ADULT_BOUNDARIES) + random.choice((-1, 0, 1))
    if split_random is not None and index // 16 % 6 != 5:
        net = sampled_split(split_random, inputs, index, net)
        if index % 2 == 0 and "private pensions" not in parts:
            parts.append("private pensions")
    inputs["partner"] = partner(net, claim=index % 7 != 0)
    parts.append("partner")
    sample_foreign_pensions(inputs, parts, index)
    sample_spousal_plan(inputs, parts, index)
    sample_rdsp(inputs, parts, index)
    if caregiver:
        inputs["partner"]["caregiver"] = True
        parts.append("infirm adults")
    if index % 17 and "T5007" in parts:
        for slip in inputs.get("t5007Slips", []):
            slip["box11"] = "0.00"
    elif boxes(inputs.get("t5007Slips", []), "box11"):
        inputs.setdefault("questions", {})["partnerSocialAssistance"] = True
    if couple_cwb:
        claim = inputs.get("canadaWorkersBenefit")
        if claim:
            claim["partner"] = cwb_partner(min(net, random.randrange(4500001)), eligible=index % 7 != 0)
            parts.append("couple CWB")
    elif index % 29 and inputs.get("canadaWorkersBenefit"):
        inputs["canadaWorkersBenefit"].update(claimBasic=False, claimDisabilitySupplement=False)
    if partner_transfers and index % 4 != 1:
        inputs["partnerTransfers"] = transfers(
            net, {"pensionIncomeAmount": min(net, 200000), "basicPersonalAmount": 1612900},
            {"pensionIncomeAmount": min(net, 100000), "basicPersonalAmount": 1949100})
        parts.append("partner transfers")
    if inputs.get("pensionSplit"):
        parts.append(f"pension split {inputs['pensionSplit']['role']}")
    if children and index % 3 == 0:
        # The other person's taxable income isn't known in these profiles.
        # The directed returns cover the initial claim and the unused transfer.
        inputs.update(dependentChildren=[dependent_child(claim="none")], canadaWorkersBenefit=None)
        if "couple CWB" in parts:
            parts.remove("couple CWB")
        if inputs.get("partnerTransfers"):
            inputs["partnerTransfers"]["saskatchewan"]["dependentChildren"] = "0.00"
        parts.append("children")
    sample_child_parts(inputs, parts, index, child_care, family_cwb and couple_cwb)
    sample_pending_parts(inputs, parts, index, business_vehicle, child_disability,
                         vehicle_cca_lease, rental_depreciation)
    sample_other_dependant_claims(random, inputs, parts, index, other_dependants)
    sample_adult_dependant_claims(random, inputs, parts, index, adult_dependants)
    if infirm_adults and index % 41 == 0:
        inputs.setdefault("questions", {})["otherPersonSplitIncome"] = True
    if sample_foreign_income(inputs, index, foreign_income):
        parts.append("foreign income")
    if sample_t3(inputs, index, t3_slips):
        parts.append("T3")
    sample_joint_investments(inputs, parts, index)
    sample_farm_land(inputs, parts, index)
    sample_t5013(inputs, parts, index)
    sample_farm_buildings(inputs, parts, index)
    sample_farm_structures(inputs, parts, index)
    sample_net_capital_losses(inputs, parts, index, net_capital_losses)
    return inputs, sorted(parts, key=PARTS.index)


def sampled_person(random, index):
    if index % 25 == 1:
        return sampled_senior_edge(random)
    if index % 250 == 2:
        return sampled_minimum_tax(random)
    # Interleave the full age range with more frequent ages around the CPP
    # election, OAS and training-credit boundaries.
    age = 17 + index // 3 % 74 if index % 3 == 0 else random.choice(
        (17, 18, 24, 25, 35, 59, 60, 64, 65, 65, 66, 67, 68, 69, 70, 71, 72, 90))
    birth_year, birth_month = 2025 - age, random.randint(1, 12)
    available = tuple(part for part in PERSON_PARTS if part != "OAS" or age > 65 or age == 65 and birth_month < 12)
    parts = set(random.sample(available, random.randint(3, len(available))))
    income_target = random.choice((115000, 199999, 200000, 300000, 439000, 800000, 1200000, 2685500,
        3329400, 3774200, 4306600, 4336000, 4552200, 5346300, 5737500, 6337400, 6570000,
        7130000, 8120000, 8163300, 8212500, 9345400, 10570900, 11475000, 15275000, 17788200,
        25341400, 60000000, 100000000))
    pay = max(1, income_target + random.choice((-1, 0, 1, random.randrange(-50000, 50001))))
    if index % 11 == 0 and not ({"employment", "moving", "GST370"} & parts):
        pay = 0
    inputs = {"birthYear": birth_year, "birthMonth": birth_month}
    pension = (age > 60 or age == 60 and birth_month < 12) and index % 4 != 0
    election = {}
    if pension:
        inputs["t4aP"] = cpp(retirement=random.randint(1, 1650000), withheld=random.randrange(170001))
        if (pay or "self-employment" in parts) and 65 <= age <= 70:
            statuses = ["none", "electedIn2025"]
            if age > 65:
                statuses += ["electedBefore2025", "revokedIn2025"]
            status = random.choice(statuses)
            last = birth_month - 1 if age == 70 else 12
            if last == 0:
                status = "none"
            month = random.randint(birth_month if age == 65 else 1, last) if status.endswith("In2025") else None
            inputs["cppElection"] = election = cpp_election(status, month)
    months = cpp_months(birth_year, birth_month, election)
    if "OAS" in parts:
        pension_amount = random.randint(1, 900000)
        if age == 65:
            pension_amount = max(1, times(pension_amount, 12 - birth_month, 12))
        inputs["t4aOas"] = oas(pension_amount,
                               recovered=random.randrange(pension_amount + 1) if index % 5 == 0 else 0,
                               supplement=random.randrange(500001) if index % 7 == 0 else 0,
                               withheld=random.randrange(130001))
    first_pay = pay if index % 3 == 0 else pay * random.randint(30, 70) // 100
    if pay >= 7130000 and index % 4 == 0:
        first_pay = max(7130000, first_pay)
    first_pay = min(pay, first_pay)
    t4s = []
    for employment_income in (first_pay, pay - first_pay):
        if employment_income:
            t4s.append(t4(employment_income, taxable_cpp=index % 17 != 0, cpp_month_count=months,
                          premiums=index % 23 != 0, withholding=times(employment_income, random.randrange(35)),
                          rpp=random.randrange(employment_income // 33 + 1),
                          dues=random.randrange(employment_income // 67 + 1),
                          gifts=random.randrange(employment_income // 133 + 1)))
    rpp_dues = boxes(t4s, "box20", "box44")
    inputs["t4Slips"] = t4s
    disability = age >= 18 and index % 7 == 0
    if age >= 19:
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
        if index % 29 == 0:
            inputs["t4eSlips"].extend((ei(2, 2, rate="30%"), ei(1, 1, rate="30%")))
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
    if age >= 18:
        inputs["t5Slips"] = [dividends(random.randrange(250001), random.randrange(130001),
                                        interest=random.randrange(40001), gain=issued_gain),
                             dividends(random.randrange(40001), random.randrange(13001))]
        inputs["dividendsWithoutSlip"] = amounts(eligible=random.randrange(14901), other=random.randrange(16401))
    else:
        inputs["t5Slips"] = [dividends(0, 0, interest=random.randrange(40001), gain=issued_gain)]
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
        if "employment" in parts and index % 3:
            # Derive the limit from T777, including any home-office cap.
            job_costs, _ = t777(inputs["employmentExpenses"], pay_with_tips, boxes(t4s, "box20"),
                                 boxes(t4s, "box44"), Ledger())
            if job_costs:
                inputs["movingExpenses"]["newWorkExpenses"] = dollars(
                    random.choice((0, job_costs, random.randint(0, job_costs))))
        if tips and index % 4:
            inputs["movingExpenses"]["newWorkTips"] = dollars(random.choice((0, tips, random.randint(0, tips))))
    if index % 3 != 0:
        unused, contributions, next_year = (random.randrange(min(310001, pay // 16) + 1) for _ in range(3))
        inputs["rrsp"] = {**amounts(unusedContributions=unused, contributionsMar4ToDec31of2025=contributions,
                                     contributionsJan1ToMar2of2026=next_year, deductionLimit=300000),
                           "amountToDeduct": None}
        hbp = random.randrange(contributions + 1)
        llp = random.randrange(next_year + 1)
        if age < 71:
            inputs["rrspRepayments"] = amounts(hbpRequired=hbp + random.randrange(85001), hbpDesignated=hbp,
                                               llpRequired=llp + random.randrange(15001), llpDesignated=llp)
        else:
            inputs["rrsp"].update(amounts(contributionsMar4ToDec31of2025=0,
                                          contributionsJan1ToMar2of2026=0))
    if 18 <= age <= 70 and index % 5 < 2:
        inputs["fhsa"] = {"openedFirstIn2025": True, "statement": None, "amountToDeduct": None,
                          **amounts(contributions2025=min(800000, random.randrange(pay // 9 + 1)))}
    inputs["otherDues"] = confirmation(amount=random.randrange(33001))
    if index % 7 == 1:
        inputs["investmentExpenses"] = confirmation(carryingCharges=random.randrange(40001),
                                                     interestExpenses=random.randrange(90001), otherExpenses=0)
    if index % 4 != 0:
        inputs["tuition"] = tuition(50001 + random.randrange(900000), random.randrange(300001),
                                    random.randrange(200001), random.choice((0, 25000)) if 26 <= age <= 65 else 0,
                                    part=index % 4,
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
                      skHomeRenovation={**confirmation(expenses=random.randrange(670001), claimedByOthers=0),
                                        "allFamilyMembers65OrOlder": age >= 65})
        if age >= 65 or disability:
            inputs["homeAccessibility"] = confirmation(expenses=random.randrange(2800001), claimedByOthers=0)
    if (age >= 65 or disability) and index % 9 == 0:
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
    if "RRSP income" in parts:
        # A severance-only T4 still carries boxes 66 and 67. Use a separate
        # slip when there is no employment pay, including RRSP-only years.
        if t4s or index % 2:
            if not t4s:
                t4s.append(t4(0))
            t4s[0].update(amounts(box66=random.randrange(100001), box67=random.randrange(400001)))
        inputs.setdefault("t4aSlips", []).append(t4a(other=random.randint(1, 130001)))
        hbp_limit, llp_limit = LIMITS["rrsp_withdrawal_limits"]
        hbp = random.choice((0, 0, hbp_limit, random.randrange(hbp_limit))) if age < 71 else 0
        llp = random.choice((0, 0, llp_limit, random.randrange(llp_limit))) if age < 71 else 0
        # A current-year plan withdrawal and previously required repayment
        # are exercised separately for each plan.
        if inputs.get("rrspRepayments"):
            if hbp:
                inputs["rrspRepayments"].update(amounts(hbpRequired=0, hbpDesignated=0))
            if llp:
                inputs["rrspRepayments"].update(amounts(llpRequired=0, llpDesignated=0))
        withdrawal = random.randrange(330001)
        inputs["t4rspSlips"] = [t4rsp(box16=random.randrange(100001) if age < 65 else 0, box22=withdrawal,
                                    box25=llp // 2, box27=hbp, box30=withdrawal // 10),
                               t4rsp(box25=llp - llp // 2, box26=random.randrange(20001),
                                     box28=random.randrange(40001), box30=random.randrange(3001))]
    if "rental" in parts:
        gross = random.randint(1, 650001)
        other = random.randrange(25001)
        expenses = {name: random.randrange(18001) for name in RENTAL_EXPENSES if index % 3 or name == "other"}
        personal = random.randrange(sum(expenses.values()) // 4 + 1)
        if index % 3 != 1:
            # Exercise both absorbed losses and losses that leave too little
            # income, with larger losses more often on low-pay profiles.
            expenses["repairs"] = expenses.get("repairs", 0) + gross + other + random.randrange(800001)
        inputs["rentalIncome"] = rental(gross, other, personal, **expenses)
    if "self-employment" in parts:
        inputs["selfEmployment"] = sample_business(random, pay, index)
        entry = inputs["selfEmployment"]
        if index % 5 == 0 and money(entry, "sales"):
            field = "box020" if entry["kind"] == "commission" else "box048"
            fee = money(entry, "sales") // 2
            inputs.setdefault("t4aSlips", []).extend(
                t4a(withholding=amount // 10, **amounts(**{field: amount})) for amount in (fee, money(entry, "sales") - fee))
        if t4s and months and index % 7 == 1:
            # Offset a shortfall in the first band with excess CPP2, and
            # exercise the reverse transfer on other returns.
            slip = t4s[0]
            for field, limit in (("box16", 403410), ("box16A", 39600)):
                paid = money(slip, field)
                slip[field] = dollars(random.choice((paid // 2, min(limit, paid + 2500))))
    if "private pensions" in parts:
        eligible = random.choice((99999, 100000, 100001, 199999, 200000, 200001, random.randrange(1, 2400001)))
        plan = random.choice(("yes", "no"))
        inputs.setdefault("t4aSlips", []).append(t4a(
            withholding=eligible // 7, **amounts(box016=eligible, box018=random.randrange(100000),
                                                  box024=random.randrange(30000)), box018Plan=plan))
        if index % 3:
            inputs["t4rifSlips"] = [rif(random.randrange(1, 250001)), rif(random.randrange(1, 250001))]
        if age >= 65 and index % 4 == 0:
            inputs.setdefault("t4rspSlips", []).append(t4rsp(box16=random.randrange(1, 160001)))
    if "GST370" in parts:
        # The generated dues are deductible taxed professional dues.
        # Office supplies are used as the clearly eligible T777 subset.
        budget = money(inputs.get("otherDues"), "amount") + money(inputs.get("employmentExpenses"), "officeSupplies")
        claim = random.randint(1, max(1, budget))
        inputs["employeeGstRebate"] = gst(*(claim // 4 + (slot < claim % 4) for slot in range(4)))
        if not budget:
            inputs["otherDues"] = confirmation(amount=1)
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


def mixed_edge_seed(pay=1000000):
    inputs = edge_seed(pay)
    inputs["t4Slips"][0].update(amounts(box66=71, box67=29))
    inputs["t4rspSlips"] = [t4rsp(box22=901, box27=6000000, box30=90)]
    inputs["t4aSlips"] = [t4a(other=99)]
    inputs["rentalIncome"] = rental(9000, other_income=200, interestAndBankCharges=10300)
    # The $11 rental loss offsets $11 of taxable RRSP and other income.
    return inputs


def benefit_child(year, month, *, ccb=True, cgeb=True, shared=False, approval="none", birthday=None):
    child = {"birthYear": year, "birthMonth": month, "sharedCustody": shared, "ccb": ccb, "cgeb": cgeb}
    if ccb:
        child["disabilityTaxCredit"] = approval
    if birthday is not None:
        child["birthdayOnFirst"] = birthday
    return child


def benefit_request(inputs, children, *, ccb="yes", cgeb="yes"):
    entry = {"stable": True, "ccb": ccb, "cgeb": cgeb, "children": children}
    status = inputs.get("maritalStatus", "single")
    if status in ("married", "commonLaw"):
        if "yes" in (ccb, cgeb):
            entry["partnerSplitIncome"] = "no"
        if cgeb == "yes":
            entry["cgebPartner"] = "yes"
    if status == "single" and cgeb == "yes" and (inputs["birthYear"], inputs["birthMonth"]) > (2007, 6):
        entry["under19Exception"] = "no"
    return entry


def sample_benefits(inputs, parts, index):
    if index % 5:
        return
    profile = index // 5
    ccb, cgeb = (("yes", "yes"), ("yes", "yes"), ("yes", "yes"),
                 ("skip", "yes"), ("yes", "skip"), ("no", "yes"))[profile % 6]
    children = [
        benefit_child(2024 - (profile + offset * 3) % 15, (profile + offset) % 12 + 1,
                      ccb=ccb == "yes", cgeb=cgeb == "yes", shared=profile % 13 == 0,
                      approval="all" if (profile + offset) % 7 == 0 else "none")
        for offset in range(profile // 6 % 6)
    ]
    entry = benefit_request(inputs, children, ccb=ccb, cgeb=cgeb)
    if profile % 29 == 0:
        entry = {"stable": "unsure"}
    inputs["benefits"] = entry
    parts.append("benefits")


def benefit_boundaries():
    # Vary settled line 23600, including the adjustments in the mixed seed.
    thresholds = (CGEB_PHASE_IN, CGEB_PHASE_IN + 1170000, CCB_LOWER, CGEB_PHASE_OUT,
                  CCB_UPPER, CCB_UPPER + 10875000)
    for threshold in thresholds:
        for delta in (-100, -1, 0, 1, 100):
            for profile, count in enumerate((0, 1, 2, 3, 4, 5)):
                data = mixed_edge_seed(150000)
                if profile % 2:
                    data.update(maritalStatus="married", partner=partner(100001, claim=False))
                    data["canadaWorkersBenefit"]["partner"] = cwb_partner(100001)
                target = threshold + delta - money(data.get("partner"), "netIncome")
                aim_with_interest(data, target, "23600")
                children = [benefit_child(2021 if i % 2 else 2015, 5, approval="all" if i < 2 else "none")
                            for i in range(count)]
                data["benefits"] = benefit_request(data, children)
                yield f"Benefits AFNI {threshold} {delta:+d}, {count} children", data, ["benefits"]
    for first in ("yes", "no", "unsure"):
        for month in (7, 10, 1, 4):
            for age_exception in ("yes", "no", "unsure"):
                data = {"birthYear": 2008, "birthMonth": 2}
                child = benefit_child(2007 if month >= 7 else 2008, month, ccb=False, birthday=first)
                data["benefits"] = benefit_request(data, [child]) | {"under19Exception": age_exception}
                yield f"Groceries claimant under 19, {age_exception}, child turning 19 in {month}, {first}", data, ["benefits"]
    for net, year, month, approval, shared in (
        (6600000, 2007, 8, "none", False),
        (19659700, 2008, 8, "none", False),
        (7800000, 2021, 1, "all", True),
        (6300000, 2021, 2, "some", False),
        (6300000, 2021, 2, "unsure", False),
        (6300000, 2008, 7, "none", False),
    ):
        data = mixed_edge_seed(150000)
        aim_with_interest(data, net, "23600")
        data["benefits"] = benefit_request(data, [
            benefit_child(year, month, ccb=year > 2008 or year == 2008 and month >= 7,
                          approval=approval, shared=shared)])
        yield f"Benefits changing age or disability {net}, {year}-{month}, {approval}, shared {shared}", data, ["benefits"]
    for kind, cutoff, child in (
        ("CCB", 19384700, benefit_child(2013, 1)),
        ("CGEB", 6491200, benefit_child(2013, 1)),
    ):
        for delta in (-100, -20, -1, 0, 1, 20, 100):
            data = mixed_edge_seed(150000)
            aim_with_interest(data, cutoff + delta, "23600")
            data["benefits"] = benefit_request(data, [child])
            yield f"{kind} small-payment limit, AFNI {cutoff} {delta:+d}", data, ["benefits"]
    for child in (benefit_child(2017, 10, shared=True), benefit_child(2026, 1, ccb=False, cgeb=False)):
        data = {"birthYear": 1990, "birthMonth": 6}
        data["benefits"] = benefit_request(data, [benefit_child(2022, 5), child])
        yield f"Benefits mixed custody or later birth {child['birthYear']}", data, ["benefits"]
    for changes in ({"stable": False}, {"stable": "unsure"}, {"ccb": "no", "cgeb": "unsure"},
                    {"ccb": "skip", "cgeb": "skip"}, {"ccb": "skip", "cgeb": "no"},
                    {"cgebPartner": "no"}, {"cgebPartner": "unsure"},
                    {"partnerSplitIncome": "yes"}, {"partnerSplitIncome": "unsure"}, {}):
        data = {"birthYear": 1990, "birthMonth": 6, "maritalStatus": "commonLaw",
                "partner": partner(1500000, claim=False)}
        if "stable" in changes:
            entry = changes
        else:
            entry = benefit_request(data, [], ccb=changes.get("ccb", "yes"), cgeb=changes.get("cgeb", "yes")) | changes
            if not changes:
                data["questions"] = {"partnerMedicalAdjustments": True}
        data["benefits"] = entry
        yield f"Benefits scope {changes}", data, ["benefits"]


def minimum_tax_seed(profile):
    pay = 60000000 + 1000000 * profile
    inputs = mixed_edge_seed(pay)
    inputs["t4Slips"][0].update(t4(pay))
    inputs["t4aSlips"].append(t4a(120000 + profile, grant=100000))
    # For these loss profiles the whole loss consists of qualifying charges.
    # The personal share applies to repairs, leaving the interest deductible.
    inputs["rentalIncome"] = rental(2500000, other_income=100000, personal=100000,
                                  repairs=1600000, insurance=150000, interestAndBankCharges=2400000)
    inputs["movingExpenses"] = moving(pay, 500000 + 30001 * profile)
    inputs["capitalGains"] = {"meetsConditions": True, "dispositions": [
        {"type": "shares", **amounts(proceeds=5413211 + profile, adjustedCostBase=120001, outlaysAndExpenses=321)}]}
    inputs["employmentExpenses"] = employment(legalFees=dollars(profile * 100003))
    return inputs


def spousal_plan_boundaries():
    base = {"birthYear": 1960, "birthMonth": 6, "maritalStatus": "married",
            "partner": partner(3000000, claim=False)}
    part1 = {"t4rspSlips": [t4rsp(box22=300001, box30=49101) | {"spousal": True}]}
    part2 = {"t4rifSlips": [spousal_rrif(700007, 350003, 70001), spousal_rrif(250015, None)]}
    parts = ["spousal plan"]
    for year in (1960, 1961):
        for role, slips in (("RRSP", part1), ("RRIF", part2), ("both", part1 | part2)):
            limit = (300001 if role != "RRIF" else 0) + (350003 if role != "RRSP" else 0)
            for delta in (-1, 0, 1):
                for copied in (False, True):
                    plan = spousal_plan((0, limit + delta, 0), rrsp=300007 if copied else 0,
                                        rrif=190003 if copied else 0)
                    yield f"T2205 {role} age {2025-year}, room delta {delta:+d}, copies {copied}", (
                        base | {"birthYear": year, "spousalPlan": plan} | deepcopy(slips)), parts
    for attributed in (170000, 170001, 170002):
        prior = amounts(available2021=90000, available2022=80000, attributed2023=170001, attributed2024=attributed)
        inputs = base | part1 | part2 | {"spousalPlan": spousal_plan((270001, 110002, 140001), prior=prior)}
        yield f"T2205 earlier payments with 2024 attribution {attributed}", inputs, parts
    for status in ("single", "widowed", "divorced", "separated"):
        yield f"Former partner or no current partner, {status}", (
            base | part1 | part2 | {"maritalStatus": status, "partner": None}), parts
    yield "Spousal annuity and minimum do not need T2205", base | {
        "t4rspSlips": [t4rsp(box16=160001, box27=310005, box30=10003) | {"spousal": True}],
        "t4rifSlips": [spousal_rrif(503001, 0, 91103)]}, parts
    yield "Recent contributions all zero", base | part1 | part2 | {"spousalPlan": spousal_plan((0, 0, 0))}, parts
    yield "T2205 missing contributions", base | part1, parts
    yield "T2205 conditions not confirmed", base | part1 | {"spousalPlan": spousal_plan((1, 0, 0), confirmed=False)}, parts
    for year in (1960, 1961):
        for withheld in (0, 70001):
            inputs = base | part1 | {"birthYear": year, "pensionSplit": split_transferring(300001, 12),
                "t4aSlips": [t4a(withholding=205001, **amounts(box016=1200001))],
                "t4rifSlips": [spousal_rrif(600001, 300001, withheld)],
                "spousalPlan": spousal_plan((0, 450001, 0))}
            yield f"T1032 and T2205 age {2025-year}, RRIF withholding {withheld}", inputs, [*parts, "pension split transferring"]


def rdsp_boundaries():
    senior = {"birthYear": 1955, "birthMonth": 6, "t4aOas": oas(800003, recovered=7001)}
    for program, threshold in (("EI", 8212500), ("OAS", 9345400), ("25000", 9345400)):
        for trigger in ("printed", "adjusted"):
            for delta in (-1, 0, 1, 4):
                inputs = deepcopy(senior) if program != "EI" else {
                    "birthYear": 1984, "birthMonth": 6, "t4eSlips": [ei(410003, 410003, rate="30%")]}
                if program == "25000":
                    inputs["t4aOas"]["box21"] = "125.00"
                # Each trigger is beyond the other by $200.01 at the boundary.
                gap = 20001 if trigger == "printed" else -20001
                income, repaid = 70000 + gap, 70000
                rdsp_amounts(inputs, income, repaid, withheld=6503)
                baseline, _ = calculate(inputs)
                target = threshold + delta + (gap if trigger == "adjusted" else 0)
                inputs["otherInterest"] = amounts(noSlip=target - baseline["T1", "", "23400"],
                                                  creditedNotReceived=0, onTaxRefund=0)
                yield f"RDSP {program} {trigger} income test {delta:+d} cents", inputs, ["RDSP", program]
    base = {"birthYear": 1984, "birthMonth": 6, "maritalStatus": "married",
            "t4Slips": [t4(3000001)], "medicalExpenses": medical_claim(800007),
            "canadaWorkersBenefit": worker(disability=True) | {"partner": cwb_partner(1300000)},
            "disabilityAmount": {"meetsConditions": True}, "dependentChildren": [dependent_child(claim="none")]}
    base["canadaWorkersBenefit"]["hasEligibleDependant"] = True
    for own in ((0, 0), (2000001, 0), (0, 3500000), (800000, 1600007)):
        for other in ((0, 0), (850007, 0), (0, 500003), (680001, 125003)):
            inputs = deepcopy(base)
            inputs["partner"] = partner(1700000, claim=False) | amounts(rdspIncome=other[0], rdspRepayment=other[1])
            rdsp_amounts(inputs, *own)
            inputs["benefits"] = benefit_request(inputs, [benefit_child(2021, 5, approval="all")])
            yield f"RDSP family receipts and repayments {own}, {other}", inputs, ["RDSP", "benefits"]
    for delta in (-1, 0, 1):
        for claim in ("credit", "supplement", "benefits"):
            inputs = deepcopy(base)
            inputs["partner"] = partner(0, claim=False) | amounts(rdspIncome=90001, rdspRepayment=90001 + delta)
            if claim != "credit":
                del inputs["canadaWorkersBenefit"]
            if claim != "supplement":
                del inputs["medicalExpenses"]
            inputs["benefits"] = benefit_request(inputs, [benefit_child(2021, 5)])
            yield f"Partner RDSP net signed test {delta:+d} cents for {claim}", inputs, ["RDSP", "benefits"]
    for adjusted_income in (3629389, 3629390, 3629391):
        inputs = {"birthYear": 1984, "birthMonth": 6, "maritalStatus": "married",
                  "partner": partner(0, claim=False), "t4Slips": [t4(3000000)],
                  "medicalExpenses": medical_claim(0),
                  "otherInterest": amounts(noSlip=0, creditedNotReceived=0, onTaxRefund=0),
                  "disabilitySupports": confirmation(paid=90001, reimbursed=30000) | {
                      "schoolWeeks": 0, "otherEarnedIncome": False}}
        aim_with_interest(inputs, adjusted_income, "23600")
        inputs["partner"].update(amounts(rdspRepayment=45001))
        yield f"Partner RDSP and minimum supplement phaseout at {adjusted_income} cents", inputs, ["RDSP"]
    yield "Positive RDSP repayment needs confirmation", {
        "birthYear": 1980, "birthMonth": 6, "rdspRepayment": {"amount": "0.01", "meetsConditions": False}}, ["RDSP"]
    yield "RDSP repayment zero needs no confirmation", {
        "birthYear": 1980, "birthMonth": 6, "rdspRepayment": {"amount": "0.00", "meetsConditions": False}}, ["RDSP"]
    for split_tax in (0, 50007):
        inputs = senior | {"maritalStatus": "married", "partner": partner(800001, claim=False),
                           "t4aSlips": [t4a(withholding=split_tax, **amounts(box016=1200001, box131=2200001))],
                           "pensionSplit": split_transferring(300001, 12)}
        yield f"RDSP and lifetime pension on one slip, withholding {split_tax}", inputs, ["RDSP", "pension split transferring"]
    for repaid in (0, 7):
        for delta in (-1, 0, 1):
            inputs = {"birthYear": 1980, "birthMonth": 6, "businessInvestmentLoss": investment_loss(200)}
            rdsp_amounts(inputs, 100 + repaid + delta, repaid)
            yield f"T1A Part 2 RDSP after repayment {repaid} cents, carry delta {delta:+d}", inputs, [
                "RDSP", "business investment loss"]


def aim_with_interest(inputs, target, row, form="T1", part="", **features):
    """Adjust a free interest amount against a form row before sending the case."""
    for _ in range(15):
        ledger, _ = calculate(inputs, **features)
        difference = target - ledger[form, part, row]
        if not difference:
            return
        interest = money(inputs["otherInterest"], "noSlip") + difference
        if interest < 0:
            break
        inputs["otherInterest"]["noSlip"] = dollars(interest)
    raise ValueError(f"Unreachable {form} {part} row {row} at {dollars(target)}")


SENIOR_EDGES = (
    ("EI threshold", LIMITS["ei_repayment"][0], "23400"),
    ("OAS before EI", LIMITS["oas_repayment"][0], "23400"),
    ("federal age phase-out starts", LIMITS["federal_age"][1], "23600"),
    ("federal age phase-out ends", LIMITS["federal_age"][2], "23600"),
    ("SK age phase-out starts", LIMITS["sk_age"][1], "23600"),
    ("SK age phase-out ends", LIMITS["sk_age"][2], "23600"),
)


def sampled_senior_edge(random):
    # Randomize the inputs before solving for interest. The remaining
    # income, credits and benefit mix still vary at the same threshold.
    pay = random.randrange(700000, 1250001)
    age = random.randrange(65, 91)
    month = random.randrange(1, 12 if age == 65 else 13)
    inputs = edge_seed(pay)
    inputs.update(birthYear=2025 - age, birthMonth=month,
                  t4aOas=oas(random.randint(1, 850000), recovered=random.randrange(20000)),
                  t4eSlips=[ei(random.randrange(30000, 300001), 30000, rate="30%")],
                  t5007Slips=[t5007(random.randrange(1, 90001), random.randrange(1, 90001))],
                  otherEmploymentIncome=confirmation(tips=random.randrange(1, 120001), occasionalEarnings=0))
    if random.randrange(2):
        inputs["t4aP"] = cpp(retirement=random.randrange(1, 1300001))
        if age <= 70:
            inputs["cppElection"] = cpp_election()
    inputs["donations"]["charities"] = dollars(random.randrange(1, 1200001))
    inputs["medicalExpenses"]["expenses"] = dollars(random.randrange(300000, 1200001))
    inputs["selfEmployment"] = business(random.randrange(350001, 660001), "professional")
    inputs["t4aSlips"] = [t4a(**amounts(box016=random.choice((99999, 100000, 100001, 199999, 200000, 200001))))]
    offset = random.randint(-4, 4)
    selected = random.randrange(len(SENIOR_EDGES) + 1)
    if selected == len(SENIOR_EDGES):
        inputs["otherInterest"]["noSlip"] = "100000.00"
        aim_with_interest(inputs, LIMITS["oas_repayment"][0] + offset, "15", "5000-D1", "Line 23500 worksheet")
    else:
        _, threshold, row = SENIOR_EDGES[selected]
        if threshold == LIMITS["sk_age"][1]:
            # At the lowest age cutoff a large stack of benefits can leave
            # no room for interest. Begin with correspondingly less pay.
            ledger, _ = calculate(inputs)
            excess = max(0, ledger["T1", "", row] - threshold - offset)
            if excess:
                inputs["t4Slips"] = [t4(pay - excess, taxable_cpp=False, premiums=False)]
        aim_with_interest(inputs, threshold + offset, row)
    return inputs, ["EI", "T5007", "tips", "OAS", "self-employment", "private pensions"]


def senior_boundaries():
    oas_parts = ["EI", "T5007", "tips", "OAS"]
    for label, threshold, row in SENIOR_EDGES:
        for birth_month in (1, 6, 12):
            if label == "OAS before EI" and birth_month == 12:
                continue
            for offset in (-4, -1, 0, 1, 4):
                inputs = edge_seed(min(threshold // 3, 1500000))
                inputs.update(birthYear=1960, birthMonth=birth_month,
                              t4aOas=oas(620000, 16001) if birth_month < 12 else None,
                              t4aP=cpp(retirement=550001), cppElection=cpp_election())
                inputs["t4eSlips"] = [ei(100001, 100001, rate="30%")]
                aim_with_interest(inputs, threshold + offset, row)
                yield f"{label} {offset:+d} cents, birthday month {birth_month}", inputs, (
                    oas_parts if birth_month < 12 else oas_parts[:-1])
    for offset in (-4, -1, 0, 1, 4):
        inputs = edge_seed()
        inputs.update(birthYear=1958, t4aOas=oas(820000, 12500),
                      t4aP=cpp(retirement=642501), cppElection=cpp_election())
        inputs["t4eSlips"] = [ei(100000, 100000, rate="30%")]
        inputs["otherInterest"]["noSlip"] = "80000.00"
        aim_with_interest(inputs, LIMITS["oas_repayment"][0] + offset, "15", "5000-D1",
                          "Line 23500 worksheet")
        yield f"OAS after EI {offset:+d} cents", inputs, oas_parts

    for age, birthday in ((64, 6), (65, 1), (65, 12), (66, 6), (69, 6),
                          *((70, month) for month in range(1, 13)), (71, 6)):
        statuses = [("none", None)]
        if 65 <= age <= 70:
            first = birthday if age == 65 else 1
            last = birthday if age == 70 else 12
            statuses += [("electedIn2025", month) for month in range(first, last + 1)]
        if 66 <= age <= 70:
            statuses += [("electedBefore2025", None)]
            last = birthday if age == 70 else 12
            statuses += [("revokedIn2025", month) for month in range(1, last + 1)]
        for status, month in statuses:
            inputs = edge_seed()
            entry = cpp_election(status, month) if 65 <= age <= 70 else None
            inputs.update(birthYear=2025 - age, birthMonth=birthday, cppElection=entry,
                          t4aP=cpp(retirement=806733))
            # Part 3 reaches both caps whenever at least one month applies.
            months = cpp_months(2025 - age, birthday, entry or {})
            inputs["t4Slips"] = [t4(8300000, cpp_month_count=months)]
            # Keep GIS below the 25000 limit after adding the pensions.
            inputs["t4aOas"] = oas(130000, supplement=2000) if age >= 65 and (age > 65 or birthday < 12) else None
            yield f"CPP age {age} birthday {birthday} election {status} {month}", inputs, (
                oas_parts if inputs["t4aOas"] else oas_parts[:-1])

    # Minimal slips with OAS and a deduction place line 23400 on either side
    # of the limit, independent of total income on line 15000.
    for label, second_slip in (("two regular", ei(1, 1, rate="30%")),
                                ("second only withholding", ei(withholding=1, rate="30%")),
                                ("second all-zero", ei(rate="30%")),
                                ("second at zero percent", ei(1, 1))):
        for offset in (-1, 0, 1, 2, 20):
            inputs = {"birthYear": 1957, "birthMonth": 5, "t4aOas": oas(1, recovered=1),
                      "t4eSlips": [ei(1, 1, rate="30%"), second_slip],
                      "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0,
                                               noSlip=LIMITS["ei_repayment"][0] + offset
                                               - 1 - money(second_slip, "box14"))}
            yield f"T4E at $82,125 {offset:+d} cents, {label}", inputs, ["EI", "OAS"]

    # CRA line 25000 uses income before the EI adjustment. At $93,454.01
    # the public estimator defers, even when EI takes row 15 below the limit.
    for offset in (-1, 0, 1):
        inputs = {"birthYear": 1957, "birthMonth": 5, "t4aOas": oas(supplement=1),
                  "t4eSlips": [ei(100, 100, rate="30%")],
                  "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0,
                                           noSlip=LIMITS["oas_repayment"][0] + offset - 101)}
        yield f"GIS before EI at $93,454 {offset:+d} cents", inputs, ["EI", "OAS"]

    # One cent of OAS or CPP can absorb a one-cent rental loss. A recovery
    # on 23200 removes one cent of income available at T1A Part 2 amount F.
    person = {"birthYear": 1957, "birthMonth": 5, "rentalIncome": rental(insurance=1)}
    yield "one-cent loss absorbed by OAS", {**person, "t4aOas": oas(1)}, ["rental", "OAS"]
    yield "one-cent loss absorbed by CPP", {**person, "t4aP": cpp(1)}, ["rental"]
    yield "one-cent OAS recovery leaves a loss", {
        **person, "t4aOas": oas(1, recovered=1), "t5007Slips": [t5007(1)]}, ["rental", "OAS", "T5007"]


def workplace_boundaries():
    for share in (None, "0.00", "0.01", "1.00"):
        for pay in (0, 1, 100, 200):
            inputs = {"birthYear": 1990, "birthMonth": 6,
                      "t4Slips": [t4(200, taxable_cpp=False, premiums=False)],
                      "otherEmploymentIncome": confirmation(tips=1, occasionalEarnings=99),
                      "employmentExpenses": employment(legalFees="1.00"),
                      "movingExpenses": moving(pay, 100, newWorkExpenses=share, newWorkTips="0.01")}
            yield f"moving pay {pay} cents and expense share {share}", inputs, ["moving", "tips", "employment"]
    for expenses, tips in (("1.01", "0.01"), ("1.00", "0.02")):
        inputs = {"birthYear": 1990, "birthMonth": 6, "t4Slips": [t4(200)],
                  "otherEmploymentIncome": confirmation(tips=1, occasionalEarnings=99),
                  "employmentExpenses": employment(legalFees="1.00"),
                  "movingExpenses": moving(200, 100, newWorkExpenses=expenses, newWorkTips=tips)}
        yield f"moving answers expenses {expenses} tips {tips}", inputs, ["moving", "tips", "employment"]


def new_boundaries():
    person = {"birthYear": 1990, "birthMonth": 6}
    yield "zero T4 pay with nominal retiring allowance and one-cent profit", {
        **person, "selfEmployment": business(1), "t4Slips": [{**t4(0), "box66": "0.01"}]}, ["self-employment"]
    yield "zero T4 pay with nominal retiring allowance and one-cent loss", {
        **person, "selfEmployment": business(1, office=2),
        "t4Slips": [{**t4(0), "box66": "0.01"}]}, ["self-employment"]
    yield "separate election with one cent of profit", {
        "birthYear": 1958, "birthMonth": 5, "t4aP": cpp(retirement=600000),
        "selfEmployment": business(1), "cppElection": cpp_election("electedIn2025", 3)}, ["self-employment"]
    yield "one T4A with eligible pensions, lump sum and commission already in sales", {
        "birthYear": 1960, "birthMonth": 12, "selfEmployment": business(12345, "commission"),
        "t4aSlips": [t4a(withholding=23, **amounts(box016=100001, box018=2, box024=3, box020=12345),
                          box018Plan="yes")]}, ["self-employment", "private pensions"]
    for fee, kind in (("box020", "commission"), ("box048", "professional")):
        for slip_amount in (99, 100, 101):
            yield f"T4A {fee} {slip_amount} cents against one dollar of sales", {
                **person, "selfEmployment": business(100, kind),
                "t4aSlips": [t4a(withholding=1, **amounts(**{fee: slip_amount}))]}, ["self-employment"]
        yield f"T4A {fee} for the wrong business kind", {
            **person, "selfEmployment": business(100, "business" if kind == "commission" else "commission"),
            "t4aSlips": [t4a(**amounts(**{fee: 1}))]}, ["self-employment"]
    yield "unconfirmed business expenses", {**person, "selfEmployment": business(1, confirmed=False)}, ["self-employment"]
    yield "negative business income", {**person, "selfEmployment": business(1, office=2)}, ["self-employment"]
    yield "personal use exceeds business home costs", {
        **person, "selfEmployment": business(100, home={"heat": 1, "personalPart": 2})}, ["self-employment"]
    yield "negative RRIF withdrawal", {**person, "t4rifSlips": [rif(-1)]}, ["private pensions"]
    yield "negative T4A pension", {**person, "t4aSlips": [t4a(box016="-0.01")]}, ["private pensions"]
    yield "pension from the death of a partner", {
        **person, "t4rifSlips": [rif(1)], "pensionFromSpouseDeath": True}, ["private pensions"]
    for year, birthday in ((2008, 7), (2007, 1), (2007, 12), (1960, 12), (1958, 5),
                           (1955, 1), (1955, 6), (1955, 12), (1954, 7)):
        for pay in (0, 199999, 200000, 349999, 350000, 350001, 7130000, 8120000):
            for profit in (0, 1, 349999, 350000, 350001, 1000001, 8120000):
                inputs = {"birthYear": year, "birthMonth": birthday,
                          "selfEmployment": business(profit, "professional", office=0 if profit else 100,
                                                      other=0 if profit else 100)}
                months = cpp_months(year, birthday, {})
                inputs["t4Slips"] = [t4(pay, cpp_month_count=months)] if pay else []
                if 1955 <= year <= 1960 and (pay or profit):
                    inputs.update(t4aP=cpp(retirement=140000), cppElection=cpp_election())
                yield f"business CPP {year}/{birthday}, pay {pay}, profit {profit}", inputs, ["self-employment"]
    for year in (1961, 1960, 1953):
        for plan in ("no", "yes", "unsure"):
            for pension in (99999, 100000, 100001, 199999, 200000, 200001):
                inputs = edge_seed(3400000)
                inputs.update(birthYear=year, birthMonth=12,
                              t4aSlips=[t4a(**amounts(box016=pension, box018=1, box024=1), box018Plan=plan)],
                              t4rifSlips=[rif(1, withheld=1)], t4rspSlips=[t4rsp(box16=1)])
                yield f"pension caps {year}, amount {pension}, lump plan {plan}", inputs, ["private pensions"]
    for year in (1961, 1960):
        inputs = {"birthYear": year, "birthMonth": 12, "t4rifSlips": [rif(0, other=1)]}
        yield f"positive RRIF box 22, born {year}", inputs, ["private pensions"]
    for amount in (350000, 350001):
        inputs = {"birthYear": 1959, "birthMonth": 6, "selfEmployment": business(amount),
                  "t4aP": cpp(disability=100000)}
        yield f"disability, no T4 and business profit {amount}", inputs, ["self-employment"]
        yield f"missing CPP election, no T4 and business profit {amount}", {
            **inputs, "t4aP": cpp(retirement=100000)}, ["self-employment"]
    for slot in range(4):
        for cost in (1, 3, 4, 5, 10, 11, 104, 105, 106, 200, 201):
            inputs = edge_seed()
            inputs.update(employmentExpenses=employment(officeSupplies="1.00"), otherDues=confirmation(amount=100),
                          movingExpenses=moving(1000000, 100, newWorkExpenses="1.00"),
                          employeeGstRebate=gst(*(cost if idx == slot else 0 for idx in range(4))))
            yield f"GST370 column {slot}, claim {cost} cents", inputs, ["GST370", "employment", "moving"]
    inputs = {"birthYear": 1990, "birthMonth": 6, "t4Slips": [t4(1000000)],
              "employeeGstRebate": gst(1, confirmed=False)}
    yield "GST370 conditions unconfirmed", inputs, ["GST370"]

    # Find the AMT boundary with positive business CPP and ordinary employee
    # pay well below the first CPP ceiling. Vary gain proceeds in cents.
    for pay in (0, 600000, 4200000):
        inputs = edge_seed(pay)
        inputs["t4Slips"] = [t4(pay)] if pay else []
        inputs["selfEmployment"] = business(2400000, "professional")
        gain = {"type": "shares", **amounts(proceeds=0, adjustedCostBase=0, outlaysAndExpenses=0)}
        inputs["capitalGains"] = {"meetsConditions": True, "dispositions": [gain]}
        low, high = 0, 200000000
        while high - low > 1:
            mid = (low + high) // 2
            gain["proceeds"] = dollars(mid)
            if minimum_tax_delta(inputs) > 0:
                high = mid
            else:
                low = mid
        for proceeds in range(high - 24, high + 8):
            gain["proceeds"] = dollars(proceeds)
            yield f"business AMT with pay {pay}, gain {proceeds}", deepcopy(inputs), ["self-employment", "gains", "EI"]


def targeted():
    yield from senior_boundaries()
    yield from workplace_boundaries()
    yield from new_boundaries()
    basic_parts = ["EI", "T5007", "tips", "RRSP income", "rental"]
    for label, target, row in (
        ("CWB phase-out", 2685500, "23600"), ("CWB rounds to zero", 3774164, "23600"),
        ("CWB cut-off", 3774200, "23600"),
        ("medical income threshold", 3329400, "23600"), ("medical supplement rounds to zero", 6337390, "23600"),
        ("medical income cut-off", 6337400, "23600"),
        ("EI repayment threshold", 8212500, "23400"), ("EI repayment limited by box 15", 8212700, "23400"),
        ("basic personal reduction starts", 17788200, "23600"), ("basic personal minimum", 25341400, "23600"),
        *((f"{form} tax bracket", threshold, "26000") for form, brackets in (
            ("federal", LIMITS["federal_brackets"]), ("SK", LIMITS["sk_brackets"]))
          for threshold, _, _ in brackets[1:]),
    ):
        for delta in (-2, -1, 0, 1, 2):
            # Vary interest after selecting the target. All listed taxable-income
            # bracket targets lie on a range where a whole cent is attainable.
            inputs = mixed_edge_seed(min(target // 2, 4000000))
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
            inputs = mixed_edge_seed(threshold + delta - 3)
            inputs["t4Slips"][0].update(t4(threshold + delta - 3, withholding=100000))
            if threshold == 439000:
                inputs["employmentExpenses"] = employment(officeSupplies="1.00")
                inputs["t4Slips"][0].update(t4(threshold + delta + 97))
            yield f"earnings/payroll cap {threshold + delta}", inputs, basic_parts + (
                ["employment"] if threshold == 439000 else [])

    for delta in (-1, 0, 1):
        inputs = mixed_edge_seed()
        ledger, _ = calculate(inputs)
        limit = times(ledger["T1", "", "23600"], 75)
        inputs["donations"]["charities"] = dollars(limit + delta)
        yield f"donation limit {delta:+d} cent", inputs, basic_parts

        inputs = mixed_edge_seed()
        inputs["movingExpenses"] = moving(1000000, 1000000 + delta, 0)
        yield f"moving limit {delta:+d} cent", inputs, ["moving", *basic_parts]

        inputs = mixed_edge_seed()
        inputs["employmentExpenses"] = employment(homeOffice={
            **amounts(utilities=0, maintenance=0, other=100001 + delta, relatedIncome=100001, relatedDeductions=0),
            "employmentUsePercent": "100.00",
        })
        yield f"home office limit {delta:+d} cent", inputs, [*basic_parts, "employment"]

        for field, limit in zip(("box27", "box25"), LIMITS["rrsp_withdrawal_limits"]):
            inputs = mixed_edge_seed()
            inputs["t4rspSlips"] = [t4rsp(box22=901, **{field: limit // 2}),
                                    t4rsp(**{field: limit - limit // 2 + delta})]
            yield f"{field} withdrawal limit {delta:+d} cent", inputs, basic_parts

        for assistance in (0, 91):
            # T1A D-E-C is the T4RSP income less the rental loss. T5007
            # raises T1 15000 but supplies no income against this loss.
            inputs = {"birthYear": 1990, "birthMonth": 6,
                      "t4rspSlips": [t4rsp(box22=100)], "t5007Slips": [t5007(0, assistance)],
                      "rentalIncome": rental(other_income=100, insurance=200 + delta)}
            yield f"rental loss {delta:+d} cent with T5007 {assistance}", inputs, ["T5007", "RRSP income", "rental"]

        # A $0.01 smaller deduction distinguishes the last allowed cent from
        # a loss after deductions while keeping T1 total income positive.
        inputs = {"birthYear": 1990, "birthMonth": 6,
                  "t4rspSlips": [t4rsp(box22=100)], "rentalIncome": rental(other_income=100, insurance=199),
                  "rrsp": amounts(unusedContributions=0, contributionsMar4ToDec31of2025=1 + delta,
                                  contributionsJan1ToMar2of2026=0, deductionLimit=10)}
        yield f"rental loss after deduction {delta:+d} cent", inputs, ["RRSP income", "rental"]

    for profile in range(18):
        inputs, profile_parts = minimum_tax_profile(profile)
        for amount in minimum_tax_sweep(inputs, profile):
            inputs["employmentExpenses"]["otherExpenses"] = dollars(amount)
            yield f"minimum tax profile {profile}, expense {dollars(amount)}", deepcopy(inputs), profile_parts


def cpp_routing_boundaries():
    base = {"birthYear": 1990, "birthMonth": 6, "selfEmployment": business(350025)}
    parts = ["self-employment"]
    for box in ("box66", "box67"):
        for deducted in (0, 1):
            slip = t4(0) | amounts(**{box: 1, "box16": deducted})
            yield f"Schedule 8 {box} only, CPP deducted {deducted}", base | {"t4Slips": [slip]}, parts
        yield f"Schedule 8 {box} only, CPP and CPP2 to refund", base | {
            "selfEmployment": business(350000), "t4Slips": [t4(0) | amounts(
                **{box: 1, "box16": 1, "box16A": 1})]}, parts
    yield "Schedule 8 paid employee, explicit zero box 26", base | {
        "t4Slips": [t4(100000, taxable_cpp=False)]}, parts
    yield "Schedule 8 business loss and severance", base | {
        "selfEmployment": business(100, supplies=101), "t4Slips": [t4(0) | amounts(box67=1)]}, parts
    for age in (17, 18, *range(59, 72)):
        yield f"Schedule 8 business only, age {age}", base | {"birthYear": 2025 - age}, parts
    profiles = {
        "full year": {},
        "unknown election": {"birthYear": 1959, "t4aP": cpp(retirement=100)},
        "partial year": {"birthYear": 1955},
        "business election month only": {"birthYear": 1959, "t4aP": cpp(retirement=100),
                                         "cppElection": cpp_election("electedIn2025", 6)},
        "disability pension": {"t4aP": cpp(disability=100)},
    }
    for label, fields in profiles.items():
        for profit in range(350000, 350101):
            yield f"Schedule 8 {label}, profit {dollars(profit)}", base | fields | {
                "selfEmployment": business(profit)}, parts
    yield "Schedule 8 employer election month with business", base | {
        **profiles["business election month only"], "t4Slips": [t4(1200000, cpp_month_count=6)]}, parts
    for profit in (0, -1):
        yield f"Schedule 8 employer election month without pay, business result {dollars(profit)}", base | {
            **profiles["business election month only"], "selfEmployment": business(100, supplies=100 - profit),
        }, parts
    yield "Schedule 8 disability pension with no earnings above exemption", base | {
        **profiles["disability pension"], "selfEmployment": business(350005)}, parts


def pension_stop_boundaries():
    senior = {"birthYear": 1959, "birthMonth": 6}
    for label, gross, recovery, supplement, withheld in (
        ("with box 23 alone", 800000, 0, 0, None),
        ("with prior recovery and supplements", 800000, 19101, 150003, 12007),
        ("with current OAS repayment", 800000, 19101, 0, 12007),
    ):
        for provincial_tax in (None, 0, 1, 12345):
            pension = oas(gross, recovery, supplement) | {"box22": None if withheld is None else dollars(withheld)}
            if provincial_tax is not None:
                pension.update(amounts(box23=provincial_tax))
            inputs = senior | {"t4aOas": pension}
            if label == "with current OAS repayment":
                inputs["t4aSlips"] = [t4a(**amounts(box016=12500001))]
            yield f"OAS {label}, box 23 {provincial_tax}", inputs, ["OAS"]

    coupled = senior | {"maritalStatus": "married", "partner": partner(800000, claim=False)}
    pension = oas(800000, recovered=991, supplement=22507, withheld=25000) | amounts(box23=4001)
    yield "T1032 giver includes OAS box 23 only in total tax", coupled | {
        "t4aOas": pension, "t4aSlips": [t4a(withholding=180003, **amounts(box016=1200000))],
        "pensionSplit": split_transferring(300000)}, ["OAS", "partner", "pension split transferring"]
    yield "T1032 receiver includes OAS box 23 before receiving split tax", coupled | {
        "t4aOas": pension, "pensionSplit": split_receiving(300000, 45001)}, ["OAS", "partner", "pension split receiving"]

    slips = [t4(900000, taxable_cpp=False), t4(400000, taxable_cpp=False)]
    employed = senior | {"t4aP": cpp(retirement=500000), "t4Slips": slips}
    yield "Two explicit zero pensionable slips, new CPP pension, no election", employed | {
        "questions": {"cppPensionStarted": True}}, ["employment", "CPP election omitted on zero pensionable earnings"]
    yield "Two explicit zero pensionable slips and a supplied CPT30 election", employed | {
        "cppElection": cpp_election("electedIn2025", 6)}, ["employment"]
    for box, amount in (("box26", None), ("box16", "0.01"), ("box16A", "0.01")):
        inputs = employed | {"t4Slips": [slips[0], slips[1] | {box: amount}]}
        yield f"CPP still needs election, {box} is {amount}", inputs, ["employment"]
        yield f"CPP answered election, {box} is {amount}", inputs | {"cppElection": cpp_election()}, ["employment"]
    for label, business_entry in (
        ("sole business", {"selfEmployment": business(500000)}),
        ("farm", {"farming": farm({"9371": 500000})}),
        ("limited-partnership business", {"t5013Slips": [t5013_slip(**amounts(box104=500000))], "t5013Conditions": True}),
        ("general-partnership business", {"t5013Slips": [t5013_slip("1", **amounts(box116=500000))], "t5013Conditions": True}),
    ):
        yield f"CPP still needs election with zero pensionable employment and {label}", (
            employed | business_entry), ["employment", label]
        yield f"CPP answered election with zero pensionable employment and {label}", (
            employed | business_entry | {"cppElection": cpp_election()}), ["employment", label]

    for age in (64, 65, 67):
        yield f"Positive T4RIF box 22 without a death, age {age}", {
            "birthYear": 2025 - age, "birthMonth": 6, "t4rifSlips": [rif(other=50000)]}, ["private pensions"]


def couple_boundaries(*, couple_cwb=True, partner_transfers=True, infirm_adults=True):
    for pay, base in ((2500000, 1612900), (21000000, None), (28500000, 1453800)):
        for threshold in (194900, 2144000, base):
            for delta in (-1, 0, 1):
                inputs = edge_seed(pay)
                inputs.update(birthYear=1959, maritalStatus="married", partner=partner(),
                              canadaWorkersBenefit=None, t5007Slips=[t5007(100)])
                cut = threshold if threshold is not None else calculate(inputs)[0]["T1", "", "30000"]
                inputs["partner"] = partner(cut + delta)
                yield f"partner amount {pay}, income {cut + delta}", inputs, ["partner"]
    for family_cut in (3329400, 6337400):
        for delta in (-1, 0, 1):
            for partner_income in (0, 1000000):
                inputs = edge_seed(1200000)
                inputs.update(birthYear=1958, maritalStatus="commonLaw", partner=partner(partner_income),
                              canadaWorkersBenefit=None, t5007Slips=[t5007(100)])
                aim_with_interest(inputs, family_cut - partner_income + delta, "23600")
                yield f"partner medical family income {family_cut + delta}, partner {partner_income}", inputs, ["partner"]
    for pay in (438996, 438997, 438998):
        for medical in (13170, 13171, 13172, 850000):
            inputs = edge_seed(pay)
            inputs.update(maritalStatus="married", partner=partner(1), canadaWorkersBenefit=None,
                          t5007Slips=[t5007(100)])
            inputs["medicalExpenses"]["expenses"] = dollars(medical)
            yield f"partner medical earned {pay + 3}, expenses {medical}", inputs, ["partner"]

    for profile in (0, 12, 14):
        inputs, parts = minimum_tax_profile(profile)
        inputs.update(maritalStatus="married", partner=partner(1000000), canadaWorkersBenefit=None,
                      t5007Slips=[t5007(100)])
        for expense in minimum_tax_sweep(inputs, profile):
            inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
            yield f"partner minimum tax {profile}, expense {expense}", deepcopy(inputs), [*parts, "partner"]

    # Schedule 8 Part 4 rows 9–17. With no employment pay, the $0.01 of
    # enhanced CPP is deducted once. The interest makes the extra cent
    # from the inapplicable Part 5 flow through to the balance.
    yield "partner zero-pay T4 CPP rounding changes balance", {
        "birthYear": 1990, "birthMonth": 6, "maritalStatus": "married", "partner": partner(1612900),
        "t4Slips": [{**t4(0), "box66": "0.01"}], "selfEmployment": business(350025),
        "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=1262883),
    }, ["partner", "self-employment"]

    base = edge_seed(1800000)
    base.update(maritalStatus="married", partner=partner(0), canadaWorkersBenefit=None, t5007Slips=[t5007(100)])
    if couple_cwb:
        for both_dtc in (False, True):
            for income in (300000, 300001, 1638599, 1638600, 1638601, 4939299, 4939300,
                           5500899, 5500900, 6062899, 6062900):
                inputs = deepcopy(base)
                inputs["partner"] = partner(income, claim=False)
                inputs["canadaWorkersBenefit"] = worker(disability=both_dtc)
                inputs["canadaWorkersBenefit"]["partner"] = cwb_partner(income, dtc=both_dtc, advanced=8000)
                if both_dtc:
                    inputs["disabilityAmount"] = {"meetsConditions": True}
                yield f"couple CWB partner income {income}, both DTC {both_dtc}", inputs, ["partner", "couple CWB"]
        for earned in (300000, 300001):
            inputs = deepcopy(base)
            inputs.update(birthYear=2007, t4Slips=[t4(earned, taxable_cpp=False, premiums=False)],
                          otherEmploymentIncome=None)
            inputs["canadaWorkersBenefit"] = worker() | {"partner": cwb_partner()}
            yield f"married filer age 18, family working income {earned}", inputs, ["partner", "couple CWB"]
        for other_earner in (0, 1200000):
            inputs = deepcopy(base)
            inputs.update(disabilityAmount={"meetsConditions": True}, partner=partner(other_earner, claim=False),
                          canadaWorkersBenefit=worker(advanced=1, disability_advance=40, disability=True, basic=False)
                          | {"partner": cwb_partner(other_earner)})
            yield f"disability-only RC210, partner working income {other_earner}", inputs, ["partner", "couple CWB"]
        yield "disability-only RC210, neither claims basic", {
            **inputs, "questions": {"cwbBox10Choice": True},
        }, ["partner", "couple CWB"]
    else:
        for basic, disability in ((True, False), (False, True)):
            inputs = deepcopy(base)
            inputs["canadaWorkersBenefit"] = worker(disability=disability, basic=basic)
            if disability:
                inputs["disabilityAmount"] = {"meetsConditions": True}
            yield f"couple CWB awaiting column 2, basic {basic}", inputs, ["partner"]
    if partner_transfers:
        for both_dtc in ((False, True) if couple_cwb else ()):
            inputs = deepcopy(base)
            inputs.update(partner=partner(1000000, claim=False),
                          canadaWorkersBenefit=worker(disability=both_dtc) | {
                              "partner": cwb_partner(800000, dtc=both_dtc, advanced=8000)},
                          disabilityAmount={"meetsConditions": True} if both_dtc else None,
                          partnerTransfers=transfers(
                              1000000, {"basicPersonalAmount": 1612900, "pensionIncomeAmount": 50000},
                              {"basicPersonalAmount": 1949100, "pensionIncomeAmount": 50000}))
            yield f"CWB and transfer, both DTC {both_dtc}", inputs, [
                "partner", "couple CWB", "partner transfers"]
        inputs = edge_seed(1200000)
        inputs.update(maritalStatus="married", partner=partner(1000000, claim=False),
                      canadaWorkersBenefit=None, partnerTransfers=transfers(
                          1000000, {"basicPersonalAmount": 1612900, "pensionIncomeAmount": 50000},
                          {"basicPersonalAmount": 1949100, "pensionIncomeAmount": 50000}))
        yield "medical supplement and transfer", inputs, ["partner", "partner transfers"]
        for threshold in (5346300, 5737500):
            for delta in (-1, 0, 1):
                taxable = threshold + delta
                inputs = deepcopy(base)
                inputs["partner"] = partner(taxable, claim=False)
                inputs["partnerTransfers"] = transfers(
                    taxable, {"pensionIncomeAmount": 200000, "basicPersonalAmount": 1612900,
                              "tuitionUsed": taxable - 1812900 - 1},
                    {"pensionIncomeAmount": 100000, "basicPersonalAmount": 1949100})
                yield f"transfers around taxable income {taxable}", inputs, ["partner", "partner transfers"]
        inputs = deepcopy(base)
        inputs["partner"] = partner(5346300, claim=False)
        inputs["partnerTransfers"] = transfers(
            5346300, {"pensionIncomeAmount": 200000, "basicPersonalAmount": 1612900,
                      "tuitionUsed": 3533401}, {"basicPersonalAmount": 1949100})
        yield "partner federal tuition exceeds room", inputs, ["partner", "partner transfers"]
        inputs, parts = minimum_tax_profile(12)
        inputs.update(maritalStatus="married", partner=partner(0), canadaWorkersBenefit=None,
                      t5007Slips=[t5007(100)], partnerTransfers=transfers(
                          federal={"ageAmount": 902800, "basicPersonalAmount": 1612900},
                          sk={"ageAmount": 578500, "seniorSupplementary": 202800, "basicPersonalAmount": 1949100}))
        for expense in minimum_tax_sweep(inputs, 12, partner_transfers=True):
            inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
            yield f"partner transfers and minimum tax, expense {expense}", deepcopy(inputs), [
                *parts, "partner", "partner transfers"]
    else:
        yield "partner transfers requested on main", {
            **base, "questions": {"partnerTransfers": True}}, ["partner"]
    yield "partner required when married", {**base, "partner": None}, ["partner"]
    yield "partner entry with divorced status", {**base, "maritalStatus": "divorced"}, ["partner"]
    yield "separated in the year", {**base, "partner": None, "maritalStatus": "separated",
                                   "statusChangedIn2025": True}, ["partner"]
    yield "unconfirmed spouse amount", {**base, "partner": partner(0, confirmed=False)}, ["partner"]
    if not infirm_adults:
        yield "partnerInfirmity", {**base, "questions": {"partnerInfirmity": True}}, ["partner"]
    for question in ("partnerApart", "partnerNonResident", "supportPaid", "bankruptcy",
                     "partnerPlanContributions", "spousalPlanIncome",
                     "partnerInvestments", "partnerReceipts", "partnerMedicalAdjustments"):
        yield question, {**base, "questions": {question: True}}, ["partner"]
    yield "social assistance received while together", {
        **base, "t5007Slips": [t5007(0, 1)], "questions": {"partnerSocialAssistance": True}}, ["partner", "T5007"]
    yield "social assistance before the couple lived together", {
        **base, "t5007Slips": [t5007(0, 1)]}, ["partner", "T5007"]
    yield "partner adjustment with no qualifying medical expenses", {
        **base, "medicalExpenses": None, "questions": {"partnerMedicalAdjustments": True}}, ["partner"]


def pension_split_boundaries():
    base = {"birthYear": 1959, "birthMonth": 6, "maritalStatus": "married", "partner": partner(3000000)}
    for month in (1, 5, 6, 7, 11, 12):
        for pension in (399999, 400000, 400001, 4800024):
            _, maximum = pension_split_limit(pension, month)
            for delta in (-1, 0, 1):
                inputs = base | {"t4aSlips": [t4a(withholding=pension // 7, **amounts(box016=pension))],
                                 "pensionSplit": split_transferring(maximum + delta, month)}
                yield f"T1032 maximum {dollars(maximum + delta)}, {month} months and {dollars(pension)} pension", inputs, [
                    "partner", "pension split transferring"]
    for role in ("transferring", "receiving"):
        for delta in (-1, 0, 1):
            amount = 200000 + delta
            inputs = base | {"t4aOas": oas(600000), "otherInterest": amounts(
                creditedNotReceived=0, onTaxRefund=0, noSlip=5000000)}
            if role == "transferring":
                inputs["t4aSlips"] = [t4a(**amounts(box016=2 * amount))]
                inputs["pensionSplit"] = split_transferring(amount)
            else:
                inputs["pensionSplit"] = split_receiving(amount)
            for cut in (9345400, 10570900):
                aim_with_interest(inputs, cut + delta, "23400" if cut == 9345400 else "23600")
                yield f"T1032 {role} around {cut} with row 31 or 34 at {amount}", deepcopy(inputs), [
                    "OAS", "partner", f"pension split {role}"]
        inputs, parts = minimum_tax_profile(14)
        inputs.update(maritalStatus="married", partner=partner(15000000, claim=False), canadaWorkersBenefit=None,
                      t5007Slips=[t5007(100)], pensionSplit=split_receiving(1000000, tax=250000))
        if role == "transferring":
            inputs["t4aSlips"].append(t4a(withholding=770000, **amounts(box016=2400000)))
            inputs["pensionSplit"] = split_transferring(1000000)
        for expense in minimum_tax_sweep(inputs, 14):
            inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
            yield f"T1032 {role} minimum tax at expenses {expense}", deepcopy(inputs), [
                *parts, "partner", f"pension split {role}"]
    for income_field in ("box042", "box105"):
        for withheld in (0, 1):
            inputs = base | {"t4aSlips": [t4a(withholding=withheld, **amounts(box016=1000, **{income_field: 1}))],
                             "pensionSplit": split_transferring(500)}
            yield f"T1032 mixed non-pension T4A {income_field}, tax {withheld}", inputs, [
                "partner", "pension split transferring"]
    for pension in (0, 1, 199999, 200000, 200001, 300000):
        inputs = base | {"birthYear": 1963, "pensionSplit": split_receiving(300000, 30000, pension)}
        yield f"T1032 recipient under 65, row 33 at {pension}", inputs, ["partner", "pension split receiving"]
    yield "T1032 receiving election without partner", base | {
        "maritalStatus": "single", "partner": None, "pensionSplit": split_receiving(1),
    }, ["pension split receiving"]
    yield "T1032 election conditions unconfirmed", base | {
        "pensionSplit": split_receiving(1, confirmed=False),
    }, ["partner", "pension split receiving"]


def child_boundaries():
    base = {"birthYear": 1990, "birthMonth": 6, "t4Slips": [t4(5200000)],
            "eligibleDependantConditions": True}
    for income in (0, 194899, 194900, 194901, 1612899, 1612900, 1612901, 2143999, 2144000, 2144001):
        inputs = base | {"dependentChildren": [dependent_child(income), dependent_child(claim="childAmount")]}
        yield f"child line 23600 at {income}", inputs, ["children"]
    for count in (1, 2, 3):
        yield f"married lower-taxable-income parent with {count} children", {
            "birthYear": 1990, "birthMonth": 6, "maritalStatus": "married", "partner": partner(7500000, claim=False),
            "t5Slips": [dividends(0, 0, 2400000)],
            "dependentChildren": [dependent_child(claim="childAmount") for _ in range(count)],
        }, ["partner", "children"]
    child_transfer = {
        "birthYear": 1990, "birthMonth": 6, "maritalStatus": "married", "partner": partner(2400000, claim=False),
        "t5Slips": [dividends(0, 0, 7500000)],
        "dependentChildren": [dependent_child(claim="none"), dependent_child(claim="none")],
        "partnerTransfers": transfers(2400000, sk={
            "dependentChildren": 2 * LIMITS["sk_amount_per_child"], "basicPersonalAmount": LIMITS["sk_bpa"]}),
    }
    yield "married higher-taxable-income parent uses unused child amount", child_transfer, [
        "partner", "partner transfers", "children"]
    missing = deepcopy(child_transfer)
    del missing["partnerTransfers"]["saskatchewan"]["dependentChildren"]
    yield "partner SK428 child amount missing", missing, ["partner", "partner transfers", "children"]
    extra = deepcopy(child_transfer)
    extra["partnerTransfers"]["saskatchewan"]["dependentChildren"] = dollars(3 * LIMITS["sk_amount_per_child"])
    yield "partner SK428 child amount exceeds the listed children", extra, ["partner", "partner transfers", "children"]
    base = base | {"dependentChildren": [dependent_child()]}
    for name, fields in (
        ("eligible child with partner", {"maritalStatus": "married", "partner": partner(1000)}),
        ("eligible child unconfirmed", {"eligibleDependantConditions": False}),
        ("two eligible children", {"dependentChildren": [dependent_child(), dependent_child()]}),
        ("CWB claim with children", {"canadaWorkersBenefit": worker()}),
        ("listed child infirmity", {"questions": {"childInfirmity": True}}),
        ("required support for eligible child", {"questions": {"childSupportPayable": True}}),
        ("disputed child claim", {"questions": {"sharedCustodyDisagreement": True}}),
        ("SK child claim exceptions", {"dependentChildren": [dependent_child(claim="childAmount")],
                                        "questions": {"childAmountExceptions": True}}),
    ):
        yield name, base | fields, ["children"]
    inputs, parts = minimum_tax_profile(12)
    inputs.update(canadaWorkersBenefit=None, eligibleDependantConditions=True,
                  dependentChildren=[dependent_child()])
    for expense in minimum_tax_sweep(inputs, 12, children=True):
        inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
        yield f"eligible dependant minimum tax at expenses {expense}", deepcopy(inputs), [*parts, "children"]


def child_care_study_boundaries():
    parts = ["children", "child care", "child care study"]

    def parent(pay, expenses=850000, *, other=None, **changes):
        return {"birthYear": 1990, "birthMonth": 6, "dependentChildren": [dependent_child(claim="none")],
                "t4Slips": [t4(pay, taxable_cpp=False, premiums=False)],
                "childCare": care_claim(expenses, other=other), **changes}

    smallest_rows = (
        ("67990", parent(900000), (2, 0)),
        ("19", parent(1185000), (0, 4)),
        ("20", parent(900000, 610000), (0, 4)),
        ("21", parent(600000, employmentExpenses=employment(otherExpenses="5850.00")), (0, 4)),
        ("22", parent(720000, other=care_other_person(449000, weeks=25)), (4, 0)),
    )
    for expected_minimum, inputs, counts in smallest_rows:
        care_study(inputs, counts)
        rows, _ = calculate(inputs)
        amounts_by_row = {row: rows["T778", "", row] for row in ("67990", "19", "20", "21", "22")
                          if ("T778", "", row) in rows}
        assert all(amounts_by_row[expected_minimum] < value for row, value in amounts_by_row.items()
                   if row != expected_minimum)
        yield f"T778 Part D unique minimum row {expected_minimum}", inputs, parts

    for delta in (-1, 0, 1):
        for counts in (None, (0, 0), (4, 0)):
            yield f"T778 rows 7 and 6, expense delta {delta:+d}, study {counts}", care_study(
                parent(900000, 600000 + delta), counts), parts
            yield f"T778 rows 7 and 6, annual delta {delta:+d}, study {counts}", care_study(
                parent(1200000 + delta, 850000), counts), parts
            yield f"T778 row 22 at the Part C limit, wages delta {delta:+d}, study {counts}", care_study(
                parent(720000 + delta, other=care_other_person(449000, weeks=24)), counts), parts
            yield f"T778 row 21 at zero, net income {delta:+d} cents, study {counts}", care_study(
                parent(600000, employmentExpenses=employment(otherExpenses=dollars(600000 - delta))), counts), parts
    for counts in ((53, 0), (54, 0), (0, 12), (0, 13), (49, 1), (50, 1), (53, 1),
                   (1, 12), (48, 1), (6, 11), (7, 11)):
        yield f"T778 study calendar {counts}", care_study(parent(500000), counts), parts
    for other_net in (449000, 720000, 721000):
        for weeks in (0, 16, 17):
            yield f"T778 other net {other_net}, Part C weeks {weeks}, study 16 weeks", care_study(
                parent(720000, other=care_other_person(other_net, weeks=weeks)), (16, 0)), parts

    for full, part in ((0, 0), (0, 211001), (159999, 0)):
        for answer, counts in ((False, None), (False, (2, 0)), (True, (0, 4))):
            inputs = parent(600000, 940001, t4aSlips=[t4a(award=245001, grant=23003), t4a(resp=54001)],
                            tuition=tuition(80003, 0, 0, 0, part=4),
                            scholarships=confirmation(fullTimeExempt=full, partTimeAwards=part, partTimeCosts=80101 if part else 0))
            inputs["benefits"] = benefit_request(inputs, [benefit_child(2021, 4)])
            yield f"T778 with tuition and awards {full}/{part}, study {answer}/{counts}", care_study(
                inputs, counts, answer=answer), [*parts, "tuition", "T4A", "benefits"]
    for exempt in (0, 100001):
        yield f"T778 reminder with box 105 and study allocation {exempt}", care_study(
            parent(600000, t4aSlips=[t4a(award=200000)],
                   scholarships=confirmation(fullTimeExempt=exempt, partTimeAwards=0, partTimeCosts=0)),
            None, answer=False), [*parts, "T4A"]

    # The partner earned $5,100 before care. Their own claim is zero
    # because the higher earner's $5,000 claim exceeds their row 7.
    partnered = care_study(parent(
        720000, other=care_other_person(510000, weeks=25), maritalStatus="married", partner=partner(510000, claim=False),
        canadaWorkersBenefit=worker() | {"partner": cwb_partner(510000), "hasEligibleDependant": True}), (4, 0))
    partnered["benefits"] = benefit_request(partnered, [benefit_child(2020, 4)])
    yield "T778 Part D with couple CWB and family benefits", partnered, [*parts, "partner", "couple CWB", "benefits"]

    for threshold in (LIMITS["ei_repayment"][0], LIMITS["oas_repayment"][0]):
        for delta in (-1, 0, 1):
            inputs = care_study(parent(900000, birthYear=1958, t4eSlips=[ei(400000, 400000, rate="30%")],
                                       t4aOas=oas(800000), otherInterest=amounts(noSlip=0, onTaxRefund=0,
                                                                               creditedNotReceived=0)), (8, 0))
            aim_with_interest(inputs, threshold + delta, "23400")
            yield f"T778 Part D at repayment income {threshold + delta}", inputs, [*parts, "EI", "OAS"]

    inputs = care_study(parent(900000), (8, 0))

    def margin(gain):
        inputs["capitalGains"] = share_sale(gain)
        return minimum_tax_delta(inputs)

    low, high = 0, 300000000
    while high - low > 1:
        pivot = (low + high) // 2
        if margin(pivot) > 0:
            high = pivot
        else:
            low = pivot
    found = set()
    for gain in range(high - 100, high + 40):
        delta = margin(gain)
        if abs(delta) <= 1 and delta not in found:
            found.add(delta)
            yield f"T778 Part D at minimum tax {delta:+d} cents", deepcopy(inputs), [*parts, "gains"]
    if found != {-1, 0, 1}:
        raise ValueError(f"Missing T778 Part D minimum tax boundaries: {found}")


def child_care_boundaries():
    parts = ["children", "child care"]
    base = {"birthYear": 1990, "birthMonth": 6, "dependentChildren": [dependent_child(claim="none")]}
    for pay in (1199999, 1200000, 1200001, 1500000):
        for expenses in (799999, 800000, 800001):
            yield f"T778 Parts A–B, pay {pay}, expenses {expenses}", base | {
                "t4Slips": [t4(pay, taxable_cpp=False, premiums=False)], "childCare": care_claim(expenses)
            }, parts
    inputs = base | {"t4Slips": [t4(3000000, taxable_cpp=False, premiums=False)],
                     "dependentChildren": [dependent_child(claim="none"), dependent_child(claim="none")]}
    for other_net in (2999999, 3000000, 3000001):
        for weeks, months in ((0, 0), (3, 0), (0, 2), (3, 2)):
            yield f"T778 comparison net {other_net}, weeks {weeks}, months {months}", inputs | {
                "childCare": care_claim(1200000, 1, 1, care_other_person(
                    other_net, claimed=32500 if other_net > 3000000 else 0, weeks=weeks, months=months))
            }, parts
    yield "T778 row 9 floors below zero", inputs | {
        "t4Slips": [t4(1000000, taxable_cpp=False, premiums=False)],
        "childCare": care_claim(1000000, 1, 1, care_other_person(4000000, claimed=700000))}, parts
    yield "T778 other claim exceeds the same total costs", inputs | {
        "childCare": care_claim(100000, 1, 1, care_other_person(4000000, claimed=100001))}, parts
    yield "T778 ignores a business loss when finding earned income", base | {
        "t4Slips": [t4(1000000, taxable_cpp=False, premiums=False)],
        "selfEmployment": business(100, supplies=101), "childCare": care_claim(800000),
    }, [*parts, "self-employment"]
    yield "T778 counts CPP disability in earned income", base | {
        "t4aP": cpp(disability=100001), "childCare": care_claim(100000),
    }, parts
    yield "T778 counts tips and taxable scholarships in earned income", base | {
        "otherEmploymentIncome": confirmation(tips=120001, occasionalEarnings=0),
        "t4aSlips": [t4a(award=200000)], "childCare": care_claim(200000),
    }, [*parts, "tips", "T4A"]
    for threshold in (LIMITS["ei_repayment"][0], LIMITS["oas_repayment"][0]):
        inputs = base | {"birthYear": 1958, "t4Slips": [t4(1200000, taxable_cpp=False, premiums=False)],
                         "childCare": care_claim(100000), "otherInterest": amounts(
                             creditedNotReceived=0, onTaxRefund=0, noSlip=9000000)}
        if threshold == LIMITS["ei_repayment"][0]:
            inputs["t4eSlips"] = [ei(500000, 500000, rate="30%")]
        else:
            inputs["t4aOas"] = oas(600000)
        for delta in (-4, -1, 0, 1, 4):
            aim_with_interest(inputs, threshold + delta, "23400", child_care=True)
            yield f"T778 repayment base {threshold + delta}", deepcopy(inputs), parts
    inputs, prior_parts = minimum_tax_profile(13)
    inputs.update(dependentChildren=[dependent_child(claim="none")], childCare=care_claim(400000),
                  canadaWorkersBenefit=None)
    for expense in minimum_tax_sweep(inputs, 13, child_care=True):
        inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
        yield f"T778 minimum tax at expense {expense}", deepcopy(inputs), [*prior_parts, *parts]


def family_cwb_boundaries():
    parts = ["children", "family CWB"]
    base = {"birthYear": 1990, "birthMonth": 6, "dependentChildren": [dependent_child(claim="none")]}
    for target in (300000, 3063900, 4939300, 4938900, 5500900):
        for delta in (-1, 0, 1):
            for disability in (False, True):
                yield f"family CWB at {target + delta}, disability {disability}", base | {
                    "t4Slips": [t4(target + delta, taxable_cpp=False, premiums=False)],
                    "canadaWorkersBenefit": worker(disability=disability) | {"hasEligibleDependant": True},
                    "disabilityAmount": {"meetsConditions": True} if disability else None,
                }, parts
    for year, full in ((2007, 0), (1990, 12)):
        yield f"family CWB parent born {year}, full-time months {full}", base | {
            "birthYear": year, "t4Slips": [t4(1800000, taxable_cpp=False, premiums=False)],
            "tuition": tuition(300000, 0, 0, 0, full=full),
            "canadaWorkersBenefit": worker() | {"hasEligibleDependant": True},
        }, parts
    for eligible in (False, True):
        for advance in (1, 281300, 350000):
            yield f"family CWB eligible child {eligible}, advance {advance}", base | {
                "t4Slips": [t4(2500000, taxable_cpp=False, premiums=False)],
                "canadaWorkersBenefit": worker(advanced=advance) | {"hasEligibleDependant": eligible},
            }, parts
    for with_child in (False, True):
        yield f"family CWB two DTCs, eligible child {with_child}", base | {
            "maritalStatus": "married", "partner": partner(5400000, claim=False),
            "dependentChildren": base["dependentChildren"] if with_child else [],
            "t4Slips": [t4(2200000, taxable_cpp=False, premiums=False)],
            "canadaWorkersBenefit": worker(disability=True) | {
                "hasEligibleDependant": with_child, "partner": cwb_partner(4500000, dtc=True)},
            "disabilityAmount": {"meetsConditions": True},
        }, ["partner", *parts] if with_child else ["partner", "couple CWB"]
    yield "family CWB eligible dependant without a listed child", base | {
        "dependentChildren": [], "canadaWorkersBenefit": worker() | {"hasEligibleDependant": True},
    }, ["family CWB"]


def support_payment_boundaries():
    base = {"birthYear": 1988, "birthMonth": 6, "t4Slips": [t4(3200000)]}
    parts = ["support payments"]
    for delta in (-1, 0, 1):
        yield f"support paid, priority difference {delta:+d} cents", base | {
            "supportPayments": support_entry(paid=support_side(480000 + delta, 480000)),
        }, parts
        for own in (False, True, None):
            yield f"support received, priority difference {delta:+d}, own support due {own}", base | {
                "supportPayments": support_entry(received=support_side(480000 + delta, 480000) | {"ownSupportDue": own}),
            }, parts
    for side in ("paid", "received"):
        for total, child in ((0, 0), (0, 1), (480000, 480000), (600000, 0)):
            yield f"support {side}, no confirmation, {total} against child due {child}", base | {
                "supportPayments": support_entry(**{side: support_side(total, child)}, confirmed=False),
            }, parts
        flag = f"support{side.title()}"
        yield f"separate people cannot be combined on support {side}", base | {
            "supportPayments": support_entry(**{side: support_side(100000, 100000)}, confirmed=False),
            "questions": {flag: True},
        }, parts
    yield "received support with earlier amount already taxed", base | {
        # $4,800 earlier child due + $600 already reported - $1,800 received,
        # plus $4,800 child due this year. $10,800 - $8,400 gives $2,400.
        "supportPayments": support_entry(received=support_side(1080000, 840000)),
    }, parts
    for delta in (-1, 0, 1, 4):
        yield f"support deduction and OAS line 23400 at $93,454 {delta:+d} cents", base | {
            "birthYear": 1953, "t4Slips": [], "t4aOas": oas(730000),
            "t5Slips": [dividends(0, 0, 9345400 - 730000 + 600000 + delta)],
            "supportPayments": support_entry(paid=support_side(600000)),
        }, [*parts, "OAS"]
    for claim in (False, True):
        yield f"support received with eligible dependant, payable flag {claim}", base | {
            "supportPayments": support_entry(received=support_side(689001, 380000)),
            "dependentChildren": [dependent_child()],
            "eligibleDependantConditions": True, "questions": {"childSupportPayable": claim},
            "childCare": care_claim(249004),
            "canadaWorkersBenefit": worker() | {"hasEligibleDependant": True},
        }, [*parts, "children", "child care"]
    for paid in (599999, 600000, 600001):
        yield f"support deduction {paid} with just $6,000 of income", base | {
            "t4Slips": [], "t5Slips": [dividends(0, 0, 600000)],
            "supportPayments": support_entry(paid=support_side(paid)),
        }, parts
    for profile in (2, 13):
        inputs, profile_parts = minimum_tax_profile(profile)
        inputs["supportPayments"] = support_entry(paid=support_side(320005), received=support_side(840005, 390000))
        found = set()
        for expense in minimum_tax_sweep(inputs, profile):
            inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
            delta = minimum_tax_delta(inputs)
            if abs(delta) <= 1 and delta not in found:
                found.add(delta)
                yield f"support minimum-tax profile {profile}, {delta:+d} cents", deepcopy(inputs), [
                    *parts, *profile_parts]
        if found != {-1, 0, 1}:
            raise ValueError(f"Check support minimum-tax sweep for profile {profile}")


def non_capital_loss_boundaries():
    base = {"birthYear": 1988, "birthMonth": 6}
    parts = ["non-capital losses"]
    for income in (1949100, 5346300, 5737500, 10671700, 11475000, 15275000, 17788200, 25341400):
        for delta in (-1, 0, 1):
            for loss in (300000, 6000000):
                yield f"25200 leaves taxable income near {income} cents, {delta:+d}", base | {
                    "t5Slips": [dividends(0, 0, income + loss + delta)],
                    "nonCapitalLosses": non_capital_loss(loss, loss, rental_or_resource=False),
                }, parts
    for claimed in (0, 1, 300000, 300001, 500000, 500001):
        for confirmed in (False, True):
            yield f"25200 claim {claimed}, balance 500000, confirmed {confirmed}", base | {
                "t5Slips": [dividends(0, 0, 300000)],
                "nonCapitalLosses": non_capital_loss(500000, claimed, confirmed=confirmed),
            }, parts
    for delta in (-1, 0, 1):
        for name, source in (
            ("rental", {"rentalIncome": rental(100000, repairs=200001)}),
            ("self-employment", {"selfEmployment": business(100000, insurance=200001)}),
        ):
            yield f"25200 and {name} loss offset by support received, {delta:+d} cents", base | source | {
                "supportPayments": support_entry(received=support_side(100001 + delta)),
                "nonCapitalLosses": non_capital_loss(50000, 50000),
            }, [*parts, name, "support payments"]
            yield f"25200 and {name} loss beside deductible support, {delta:+d} cents", base | source | {
                "t5Slips": [dividends(0, 0, 200001)], "supportPayments": support_entry(paid=support_side(100000 + delta)),
                "nonCapitalLosses": non_capital_loss(50000, 50000),
            }, [*parts, name, "support payments"]
    for answer in (False, True, None):
        yield f"25200 ordinary case with rental or resource answer {answer}", base | {
            "t4Slips": [t4(7000000)], "nonCapitalLosses": non_capital_loss(800000, 800000, rental_or_resource=answer),
        }, parts
    for profile, income_entries in (
        ("interest", {"t5Slips": [dividends(0, 0, 40000000)]}),
        ("pay", {"t4Slips": [t4(40000000, dues=85725)]}),
        ("foreign tax and current rental loss", {
            "t5Slips": [dividends(0, 0, 39940000, gain=2000000)],
            "rentalIncome": rental(200000, repairs=200001), "netCapitalLosses": net_capital_loss(1000000, 1000000),
            "foreignIncomeConditions": True, "foreignTaxConditions": True,
            "foreignIncome": [foreign_position("USA", income=60000, tax=9000)],
        }),
    ):
        for bound in (False, True):
            inputs = base | income_entries

            def difference(claimed):
                inputs["nonCapitalLosses"] = non_capital_loss(41000000, claimed, rental_or_resource=bound)
                rows, _ = calculate(inputs)
                if bound and rows.prior_loss_amt_upper_delta is not None:
                    return rows.prior_loss_amt_upper_delta
                return rows["T691", "Part 5", "3"] - rows["T691", "Part 5", "4"]

            low, high = 0, 40000000
            while high - low > 1:
                middle = (low + high) // 2
                if difference(middle) > 0:
                    high = middle
                else:
                    low = middle
            found = set()
            for claimed in range(high - 36, high + 22):
                delta = difference(claimed)
                if abs(delta) <= 1 and delta not in found:
                    found.add(delta)
                    for answer in (False, True, None, "omitted"):
                        candidate = non_capital_loss(41000000, claimed, rental_or_resource=answer)
                        if answer == "omitted":
                            del candidate["rentalOrResource"]
                        yield (f"25200 AMT {profile}, upper bound {bound}, {delta:+d} cents, answer {answer}",
                               inputs | {"nonCapitalLosses": candidate}, parts)
            if found != {-1, 0, 1}:
                raise ValueError(f"Check T691 Part 5 sweep for {profile}, upper bound {bound}")


def equipment_cca_boundaries():
    base = {"birthYear": 1988, "birthMonth": 6, "selfEmployment": business(1200000)}
    parts = ["self-employment", "equipment CCA"]
    for class_number in LIMITS["equipment_cca"]:
        for days in (1, 214, 364, 365):
            for opening, additions in ((120001, 0), (0, 82591), (120001, 82591)):
                _, _, _, maximum = equipment_cca_columns(class_number, opening, additions, days)
                for claim in (None, 0, 1, maximum, maximum + 1):
                    yield f"CCA class {class_number}, {days} days, {opening}+{additions}, claim {claim}", base | {
                        "businessCca": cca_entry(cca_class(class_number, opening, additions, claim), days=days),
                    }, parts
    for cents_digit in range(11):
        yield f"CCA class 50 factor 9/11, cost cents {100000 + cents_digit}", base | {
            "businessCca": cca_entry(cca_class("50", additions=100000 + cents_digit)),
        }, parts
    for confirmed in (False, True):
        for claim in (0, 1, None):
            yield f"CCA mixed class claims 0 and {claim}, answer {confirmed}", base | {
                "businessCca": cca_entry(cca_class("8", opening=100000, claim=0),
                                         cca_class("12", additions=40000, claim=claim), confirmed=confirmed),
            }, parts
    yield "CCA claim requires a business", base | {
        "selfEmployment": None, "businessCca": cca_entry(cca_class("12", additions=100)),
    }, parts
    for pay in (0, 100000):
        for delta in (-1, 0, 1, 4, 25):
            yield f"CCA and CPP exemption with employment {pay}, earnings delta {delta:+d} cents", base | {
                "t4Slips": [t4(pay)] if pay else [],
                "selfEmployment": business(350000 - pay + 90000 + delta),
                "businessCca": cca_entry(cca_class("50", additions=90000)),
                "canadaWorkersBenefit": worker(),
            }, parts
    for pay in (0, 350000):
        for claim in (99999, 100000, 100001):
            yield f"CCA crosses a business loss, pay {pay}, claim {claim}", base | {
                "t4Slips": [t4(pay)] if pay else [],
                "selfEmployment": business(100000),
                "businessCca": cca_entry(cca_class("50", additions=108000, claim=claim)),
            }, parts
    for delta in (-1, 0, 1):
        yield f"CCA and home-office limit at {delta:+d} cents", base | {
            "businessVehicle": vehicle_claim(8000, 16000, fuel=100000, parking=20000),
            "selfEmployment": business(320000 + delta, home={"heat": 140000, "carriedForward": 20000}),
            "businessCca": cca_entry(cca_class("50", additions=90000)),
        }, [*parts, "business vehicle"]
    for delta in (-1, 0, 1, 4):
        yield f"CCA and OAS repayment threshold {delta:+d} cents", base | {
            "birthYear": 1950, "t4aOas": oas(730000),
            "t5Slips": [dividends(0, 0, 9345400 - 730000 - 350000 + delta)],
            "selfEmployment": business(440000),
            "businessCca": cca_entry(cca_class("50", additions=90000)),
        }, [*parts, "OAS"]
    for pay in (0, 600000, 4200000):
        inputs = edge_seed(pay)
        inputs["t4Slips"] = [t4(pay)] if pay else []
        inputs["selfEmployment"] = business(2400000, "professional")
        inputs["businessCca"] = cca_entry(cca_class("8", opening=120000, additions=90000, claim=10001),
                                          cca_class("12", additions=50001), cca_class("50", additions=64000),
                                          days=214)
        low, high = 0, 200000000
        while high - low > 1:
            gain = (low + high) // 2
            inputs["capitalGains"] = share_sale(gain)
            if minimum_tax_delta(inputs) > 0:
                high = gain
            else:
                low = gain
        found = set()
        for gain in range(high - 32, high + 20):
            inputs["capitalGains"] = share_sale(gain)
            delta = minimum_tax_delta(inputs)
            if abs(delta) <= 1 and delta not in found:
                found.add(delta)
                yield f"CCA minimum tax with pay {pay}, {delta:+d} cents", deepcopy(inputs), [*parts, "gains"]
        if found != {-1, 0, 1}:
            raise ValueError(f"Check equipment CCA minimum tax around pay {pay}")


def business_vehicle_boundaries():
    parts = ["self-employment", "business vehicle"]
    base = {"birthYear": 1990, "birthMonth": 6, "selfEmployment": business(1200000)}
    for km in (0, 1, 18000):
        yield f"T2125 Chart A {km} business kilometres", base | {
            "businessVehicle": vehicle_claim(km, 18000, fuel=220005, parking=12301, supplementaryInsurance=801),
        }, parts
    yield "T2125 business parking without shared costs or kilometres", base | {
        "businessVehicle": vehicle_claim(0, 0, parking=9501, supplementaryInsurance=315)}, parts
    # The final jurisdictional monthly amounts are printed beside Chart B.
    for vehicle, month in LIMITS["business_vehicle_monthly_interest"].items():
        for days in (1, 30, 365):
            cap = times(month, days, 30)
            for delta in (-1, 0, 1):
                yield f"T2125 Chart B {vehicle}, {days} days, paid {cap + delta}", base | {
                    "businessVehicle": vehicle_claim(18000, 18000, interest={
                        "vehicle": vehicle, "days": days, "amount": dollars(cap + delta)}),
                }, parts
    yield "T2125 non-passenger interest reaches Chart A in full", base | {
        "businessVehicle": vehicle_claim(18000, 18000, interest={
            "vehicle": "notPassenger", "days": 365, "amount": "5700.31"}),
    }, parts
    for net in (349999, 350000, 350001, 350005, 350006):
        yield f"T2125 vehicle brings profit to {net} for CPP", base | {
            "selfEmployment": business(net + 90001), "businessVehicle": vehicle_claim(0, 0, parking=90001),
        }, parts
    shared = amounts(fuel=150003, maintenance=30001, insurance=74007, licence=13005, other=902)
    for profit in (-1, 60000):
        yield f"T2125 and T777 share costs, before-home profit {profit}", base | {
            "t4Slips": [t4(4100000)],
            "selfEmployment": business(profit + times(sum(map(cents, shared.values())), 8000, 18000),
                                       home={"heat": 135004, "personalPart": 80002, "carriedForward": 29000}),
            "employmentExpenses": employment(vehicle={
                "workKm": "4500", "totalKm": "18000", "reimbursements": "0.00", **shared}),
            "businessVehicle": vehicle_claim(8000, 18000, **{name: cents(value) for name, value in shared.items()}),
        }, [*parts, "employment"]
    inputs, prior_parts = minimum_tax_profile(13)
    inputs.update(selfEmployment=business(470000), businessVehicle=vehicle_claim(0, 0, parking=120005))
    for expense in minimum_tax_sweep(inputs, 13, business_vehicle=True):
        inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
        yield f"T2125 vehicle minimum tax at expense {expense}", deepcopy(inputs), [*prior_parts, *parts]


def vehicle_cca_lease_boundaries():
    for number, purchase_limit in LIMITS["vehicle_passenger_purchase_limits"].items():
        for delta in (-1, 0, 1):
            price = purchase_limit + delta
            selected = "10" if number == "10.1" and delta <= 0 else number
            for passenger in ((True, False) if selected == "54" else (True,)):
                data = {"birthYear": 1980, "birthMonth": 6, "selfEmployment": business(5000000),
                        "businessVehicle": vehicle_claim(9001, 15000) | {"cca": vehicle_cca(
                            selected, price=price, passenger=passenger)}}
                yield f"Vehicle CCA Class {selected} passenger {passenger} price {price}", data, ["vehicle CCA"]
    for number in LIMITS["vehicle_cca"]:
        for days in (1, 214, 364, 365):
            opening = 4500001
            ceiling = cca_columns(opening, 0, days, LIMITS["vehicle_cca"][number])[3]
            for claim in (None, 0, 1, ceiling - 1, ceiling, ceiling + 1):
                data = {"birthYear": 1980, "birthMonth": 6, "selfEmployment": business(4000000),
                        "businessVehicle": vehicle_claim(8000, 17001) | {"cca": vehicle_cca(
                            number, opening=opening, days=days, claim=claim)}}
                yield f"Vehicle CCA {number} with {days} days and claim {claim}", data, ["vehicle CCA"]
    tax_multiplier = 100 + sum(LIMITS["vehicle_sales_tax"])
    for year in (2021, 2022, 2023, 2024, 2025):
        floor, monthly, _ = LIMITS["vehicle_lease_limits"].get(str(year), LIMITS["vehicle_lease_limits"]["earlier"])
        list_floor = times(floor, tax_multiplier)
        elapsed_limit = times(monthly, tax_multiplier) * 6
        for delta in (-1, 0, 1):
            for earlier in ((0,) if year == 2025 else (0, elapsed_limit + delta)):
                data = {"birthYear": 1980, "birthMonth": 6, "selfEmployment": business(2500000),
                        "businessVehicle": vehicle_claim(9001, 17000) | {
                            "lease": vehicle_lease(450000, list_floor + delta, year=year, days=180, earlier=earlier)}}
                yield f"Vehicle lease {year}, list floor {delta:+d}, already deducted {earlier}", data, ["vehicle lease"]
    for delta in (-1, 0, 1):
        # 100% business use makes the change to T2125 line 9936 exactly
        # the change to Schedule 8 pensionable business earnings.
        data = {"birthYear": 1980, "birthMonth": 6, "selfEmployment": business(380000),
                "businessVehicle": vehicle_claim(8000, 8000) | {"cca": vehicle_cca(
                    "10", opening=110001, claim=30000 - delta)}}
        yield f"Vehicle CCA with business income at CPP exemption {delta:+d}", data, ["vehicle CCA"]


def co_owned_rental_boundaries():
    parts = ["rental", "co-owned rental"]
    base = {"birthYear": 1985, "birthMonth": 6, "t4Slips": [t4(3100000)]}
    for share in ("50", "37.5", "33.333333", "0.000001", "99.999999", "100"):
        for net in (-150000000, -100002, -100004, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 100002, 150000000):
            # The negative extreme still produces a small deductible share.
            if net == -150000000 and share != "0.000001":
                continue
            entry = co_owned(rental(20001, other_income=4003, personal=18001, repairs=42005 - net), share)
            if net > 42005:
                entry = co_owned(rental(net), share)
            yield f"T776 {share}% of signed {net} cents", base | {"rentalIncome": entry}, parts
    for owner_cost in (0, 500, 501, 502, 2700):
        entry = co_owned(rental(10001, interestAndBankCharges=9000), "50", owner_cost)
        inputs = base | {"rentalIncome": entry, "dependentChildren": [dependent_child(claim="none")]}
        inputs["benefits"] = benefit_request(inputs, [benefit_child(2021, 4)])
        yield f"T776 own expenses of {owner_cost} against a 501-cent share", inputs, [*parts, "benefits"]
    for group_count in (2, 3):
        entry = co_owned(rental(11301, personal=301, repairs=13003), "50", 100)
        # Rental 1 is −$8.01 and Rental 2 is $100.02 after rounding.
        entry["additionalProperties"] = [co_owned(rental(26672), "37.5")]
        if group_count == 3:
            entry["additionalProperties"].append(co_owned(rental(3001, insurance=3004), "50"))
        limit = 9201 if group_count == 2 else 9199
        for claim in (None, 0, limit - 1, limit, limit + 1):
            with_cca = entry | {"cca": rental_cca_entry(cca_class("1", 250001, 100001, claim),
                                                       cca_class("8", additions=3001, claim=0), land=140003)}
            yield f"T776 {group_count} groups, combined 5 {limit} and own CCA {claim}", (
                base | {"rentalIncome": with_cca}), [*parts, "rental CCA"]
    for share in ("0", "-0.000001", "100.000001", "33.3333333"):
        yield f"T776 invalid ownership {share}", base | {"rentalIncome": co_owned(rental(1), share)}, parts
    for entry, label in ((rental(1) | {"ownershipPercent": "50"}, "no separate costs answer"),
                         (co_owned(rental(1), "100", 1), "sole owner with separate costs"),
                         (co_owned(rental(1), "50", -1), "negative separate costs")):
        yield f"T776 {label}", base | {"rentalIncome": entry}, parts
    for adjustment in (-1, 0, 1):
        _, inputs, _ = rental_carrying_case()
        inputs["rentalIncome"] = co_owned(rental(1200000, repairs=1199998), "50", 1 + adjustment)
        yield f"T776 own interest leaves {adjustment} cents of rental loss", inputs, parts
    for label, entry in (("with shared amounts", co_owned(rental(1), "50")), ("before amounts are entered", None)):
        yield f"T776 rental ownership or attribution requires review {label}", base | {
            "rentalIncome": entry, "questions": {"rentalExceptions": True}}, parts


def joint_investment_boundaries():
    base = {"birthYear": 1985, "birthMonth": 6, "t4Slips": [t4(5303701)], "t3Conditions": True,
            "foreignIncomeConditions": True, "foreignTaxConditions": True}
    parts = ["joint investments"]
    for collection in JOINT_SLIP_CODES:
        for actual_box, taxable_box, credit_box in DIVIDEND_BOXES[collection]:
            for label, marker in (("code 2", {JOINT_SLIP_CODES[collection]: "2"}), ("manual", {"joint": True}),
                                  ("sole", {})):
                for actual, taxable, credit in ((0, 1, 0), (0, 2, 0), (1, 2, 1), (1, 3, 1), (1, 4, 0),
                                                (2, 1, 0), (2, 2, 0), (2, 2, 1), (2, 2, 2), (1, 3, 2)):
                    slip = marker | {"hasOtherBoxesOrCodes": False, **amounts(**{
                        actual_box: actual, taxable_box: taxable, credit_box: credit})}
                    yield f"{collection} {actual_box} {label}, actual/taxable/credit {actual}/{taxable}/{credit}", (
                        base | {collection: [slip], "jointInvestmentConditions": True}), parts
        code = JOINT_SLIP_CODES[collection]
        for value in ("3", "4", "5"):
            yield f"{collection} non-individual code {value}", base | {collection: [
                {"hasOtherBoxesOrCodes": False, code: value}]}, parts
        for value, marker in (("1", True), ("2", False)):
            yield f"{collection} conflicting code {value} and flag {marker}", base | {collection: [
                {"hasOtherBoxesOrCodes": False, code: value, "joint": marker}]}, parts

    for manual in (False, True):
        for interest_field in ("noSlip", "creditedNotReceived", "onTaxRefund"):
            for confirmed in (None, False, True):
                interest = amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=0) | amounts(**{interest_field: 3001})
                # The refund stays personal. With no slip interest it
                # cannot activate the joint confirmation by itself.
                slip_interest = 0 if interest_field == "onTaxRefund" else 6001
                inputs = base | {"t5Slips": [mark_joint(dividends(0, 0, interest=slip_interest), "t5Slips", manual)],
                                 "otherInterest": interest | {"joint": True}}
                if confirmed is not None:
                    inputs["jointInvestmentConditions"] = confirmed
                yield f"Joint Canadian interest, manual {manual}, {interest_field}, confirmed {confirmed}", inputs, parts

    sale = {"type": "shares", **amounts(proceeds=12001, adjustedCostBase=12000, outlaysAndExpenses=1), "joint": True}
    sources = (
        ("T5 box 18", {"t5Slips": [mark_joint(dividends(0, 0, gain=1), "t5Slips", False)]}),
        ("T3 box 42", {"t3Slips": [mark_joint(trust_slip(cost_base=-1), "t3Slips", True)]}),
        ("dividends without slip", {"dividendsWithoutSlip": amounts(eligible=1, other=0) | {"joint": True}}),
        ("direct foreign income", {"foreignIncome": [foreign_position("DNK", income=1, interest=True) | {"joint": True}]}),
        ("break-even sale", {"capitalGains": {"meetsConditions": True, "dispositions": [sale]}}),
    )
    for label, section in sources:
        for confirmed in (None, False, True):
            inputs = base | section
            if confirmed is not None:
                inputs["jointInvestmentConditions"] = confirmed
            yield f"Joint {label}, confirmation {confirmed}", inputs, parts
    yield "Joint share missing or not known", base | sources[0][1] | {
        "jointInvestmentConditions": True, "questions": {"sharedDividends": True}}, parts
    zeros = {"t5Slips": [mark_joint(dividends(0, 0), "t5Slips", False)],
             "t3Slips": [mark_joint(trust_slip(), "t3Slips", True)],
             "dividendsWithoutSlip": amounts(eligible=0, other=0) | {"joint": True},
             "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=0) | {"joint": True},
             "foreignIncome": [foreign_position("DNK", income=0, interest=True) | {"joint": True}],
             "capitalGains": {"meetsConditions": False, "dispositions": [sale | amounts(proceeds=0, adjustedCostBase=0, outlaysAndExpenses=0)]}}
    yield "All marked shares zero despite declined confirmation", base | zeros | {"jointInvestmentConditions": False}, parts
    for tax in (14999, 15000, 15001, 20000, 20001):
        for country in ("DNK", "VARIOUS"):
            share = mark_joint(foreign_position(country, income=100000, tax=tax, slip=True), "t5Slips", True)
            yield f"T2209 joint foreign share tax {tax} country {country}", base | {
                "t5Slips": [share], "jointInvestmentConditions": True}, [*parts, "foreign income"]


def home_sale_boundaries():
    parts = ["home sale"]
    base = {"birthYear": 1955, "birthMonth": 6, "t4Slips": [t4(5000000)], "t4aOas": oas(810001)}
    for acquired in (1982, 2019, 2023):
        for gap in (0, 1, 2):
            years = range(acquired, 2026 - gap)
            sale = home_sale(acquired, 31000001, years, basis=27500003, costs=125001)
            yield f"T2091 acquired {acquired}, {gap} years undesignated", base | {"homeSales": [sale]}, parts
    for second_basis in (130001, 180001, 180003, 220001):
        house = home_sale(2020, 9100001, (2020, 2021), basis=7420017, costs=123577)
        cottage = home_sale(2023, 180001, (2023, 2024, 2025), basis=second_basis, costs=0)
        yield f"Schedule 3 box 3 with cottage basis {second_basis}", base | {"homeSales": [house, cottage]}, parts
    empty = home_sale(2025, 0, basis=0, costs=0, held=False)
    house = home_sale(2020, 22900001, range(2020, 2026))
    land = land_sale("investmentLand", 2017, 500003, 520002)
    yield "Schedule 3 box 1 with another sale and an ignored entry", base | {"homeSales": [empty, house, land]}, parts
    for event in range(1, 10):
        sale = home_sale(2025, 6500001, (2025,), held=False, events=(event,))
        yield f"Schedule 3 line 17906 box {event}", base | {"homeSales": [sale]}, parts
    first = home_sale(2024, 4900001, (2024,), basis=3513001, costs=80001, held=False, events=(9, 2))
    second = home_sale(2025, 4400001, (2025,), basis=4400000, costs=0, held=False, events=(2, 6))
    yield "Schedule 3 groups life events from two short sales", base | {"homeSales": [first, second]}, parts

    for proceeds in (99999, 100000, 100001, 100002):
        for basis in (99999, 100000, 100001):
            for costs in (0, 1):
                land = land_sale("personalLand", 2020, proceeds, basis, costs)
                loss = land_sale("personalLand", 2020, 89999, 250000)
                yield f"Schedule 3 personal use proceeds {proceeds}, basis {basis}, costs {costs}", (
                    base | {"homeSales": [land, loss]}), parts
    for gain in (-3, -1, 0, 1, 3):
        inputs = base | {
            "homeSales": [land_sale("investmentLand", 2020, 400000 - 1201 + gain, 400000),
                          land_sale("personalLand", 2020, 103700, 95001)],
            "capitalGains": {"meetsConditions": True, "dispositions": [
                {"type": "shares", **amounts(proceeds=4501, adjustedCostBase=7000, outlaysAndExpenses=0)}]}}
        yield f"Schedule 3 total from land and shares {gain:+d} cents", inputs, [*parts, "gains"]
    invalid = (
        ("1981 acquisition", [house | {"yearAcquired": 1981, **amounts(adjustedCostBase=900000, outlaysAndExpenses=0)}]),
        ("unconfirmed conditions", [house | {"meetsConditions": False}]),
        ("unconfirmed designation", [house | {"designationConfirmed": False}]),
        ("year repeated on one property", [house | {"designatedYears": [2024, 2024],
                                                  **amounts(adjustedCostBase=900000, outlaysAndExpenses=0)}]),
        ("year repeated across properties", [first, second | {"yearAcquired": 2024, "designatedYears": [2024]}]),
        ("2025 purchase held for 365 days", [second | {"held365Days": True, "lifeEvents": []}]),
        ("short ownership without events", [second | {"lifeEvents": []}]),
        ("partial designation without costs", [home_sale(2020, 1999999, (2021,))]),
    )
    for label, sales in invalid:
        yield f"Schedule 3 stops for {label}", base | {"homeSales": sales}, parts

    for delta in (-1, 0, 1, 3, 4):
        inputs = {"birthYear": 1955, "birthMonth": 6, "t4Slips": [t4(4600000)], "t4aOas": oas(810001),
                  "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=0),
                  "dependentChildren": [dependent_child(claim="none")]}
        # The short-hold example is fully exempt alone. Choose no years
        # to get an ordinary capital gain on the same qualifying sale.
        inputs["homeSales"] = [home_sale(2024, 4900001, basis=3513001, costs=80001, held=False, events=(6,))]
        aim_with_interest(inputs, LIMITS["oas_repayment"][0] + delta, "23400")
        inputs["benefits"] = benefit_request(inputs, [benefit_child(2021, 4)])
        yield f"Schedule 3 with benefits at the OAS threshold {delta:+d} cents", inputs, [*parts, "OAS", "benefits"]

    inputs, _ = minimum_tax_profile(13)
    inputs["homeSales"] = [home_sale(2021, 18000001, (2021, 2023), basis=10800003, costs=150004)]
    found = set()
    for expense in minimum_tax_sweep(inputs, 13):
        inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
        delta = minimum_tax_delta(inputs)
        if abs(delta) <= 1 and delta not in found:
            found.add(delta)
            yield f"T691 after a partial home exemption, minimum tax {delta:+d} cents", deepcopy(inputs), parts
    if found != {-1, 0, 1}:
        raise ValueError(f"Incomplete home-sale minimum tax boundary: {found}")


def spouse_home_boundaries():
    base = {"birthYear": 1955, "birthMonth": 6, "t4Slips": [t4(4600000)], "t4aOas": oas(810001),
            "maritalStatus": "widowed", "statusChangedIn2025": False}
    parts = ["home sale", "home from spouse"]
    for joint in (False, True):
        for kind in ("death", "living"):
            for gap in (0, 1, 2, 3):
                earlier = tuple(range(2014 + gap, 2022))
                after = tuple(range(2022, 2026))
                paid = {"carried": 9000001, "basis": (1400003, 10400003)[joint], "costs": 1800005} if gap >= 2 else {}
                sale = transferred_home(2014, 2022, 40500007, earlier, after, kind=kind, joint=joint,
                                        gain_is_mine=True if kind == "living" and gap >= 2 else None, **paid)
                inputs = base | {"homeSales": [sale], "maritalStatus": "widowed" if kind == "death" else "divorced"}
                yield f"Home rollover {kind}, joint {joint}, omitted years {gap}", inputs, parts
    for joint in (False, True):
        for holding in (None, False, True):
            if joint and holding is not None:
                continue
            recent = transferred_home(2018, 2024, 19750001, range(2018, 2024), (2024,), joint=joint,
                                      held=holding, events=(1,) if holding is False else ())
            yield f"Rollover 17905 with joint purchase {joint}, held {holding}", base | {"homeSales": [recent]}, parts
    joint_recent = transferred_home(2024, 2024, 21000101, (), (2024, 2025), joint=True, held=True)
    yield "Bought and inherited a joint home in 2024, held 365 days", base | {"homeSales": [joint_recent]}, parts
    late = transferred_home(2018, 2025, 22000001, range(2018, 2025), (2025,), kind="living", held=False, events=(3,))
    yield "Living transfer in 2025 with a short hold and a life event", base | {
        "homeSales": [late], "maritalStatus": "separated"}, parts
    yield "Living transfer in 2025 without a short-hold event", base | {
        "homeSales": [late | {"lifeEvents": []}], "maritalStatus": "separated"}, parts
    for changed in (True, False):
        died = late | {"spouseTransfer": late["spouseTransfer"] | {"kind": "death"}, "lifeEvents": [1]}
        yield f"Death in 2025 with status change answered {changed}", base | {
            "homeSales": [died], "statusChangedIn2025": changed}, parts

    former = base | {"maritalStatus": "divorced"}
    for profit in (-1, 0, 1, 2, 3, 115003):
        for confirm in ((None, False, True) if profit >= 3 else (None,)):
            sale = transferred_home(2022, 2024, 11000000 + profit, (2022,), (2024,), kind="living",
                                    carried=9400000, basis=800000, costs=800000, held=True, gain_is_mine=confirm)
            yield f"Home attribution before exemption {profit:+d} cents, confirmed {confirm}", former | {
                "homeSales": [sale]}, parts
    sale = transferred_home(2018, 2022, 11000003, (), (), kind="living", carried=9400000, basis=800000, costs=800000)
    losses = {"meetsConditions": True, "dispositions": [{"type": "shares", **amounts(
        proceeds=100, adjustedCostBase=50000, outlaysAndExpenses=0)}]}
    yield "Home attribution remains unresolved beside a larger share loss", former | {
        "homeSales": [sale], "capitalGains": losses}, [*parts, "gains"]
    for proceeds in (99999, 100000, 100001, 100002, 100003):
        small = transferred_home(2018, 2021, proceeds, carried=40001, basis=60000, costs=0)
        yield f"Undesignated cottage proceeds {proceeds} cents beside combined cost 100001", base | {
            "homeSales": [small]}, parts

    former_home = transferred_home(2014, 2022, 23000001, (2014, 2015, 2016), (2023, 2024),
                                   carried=8000000, basis=1000000, costs=850001)
    cottage = home_sale(2017, 12000002, (2018, 2019, 2025), basis=8400000, costs=450001)
    for sequence in ([former_home, cottage], [cottage, former_home]):
        label = "transferred home first" if sequence[0] is former_home else "other home first"
        yield f"Spouse transfer and another designation, {label}", base | {"homeSales": sequence}, parts
    overlap = cottage | {"yearAcquired": 2016, "designatedYears": [2016]}
    yield "Two homes claim a pre-transfer designation year", base | {"homeSales": [overlap, former_home]}, parts

    for label, changes in (
        ("unconfirmed rollover", {"rolloverConfirmed": False}),
        ("transfer year before purchase", {"yearTransferred": 2013}),
        ("transfer year entered in earlier years", {"principalYears": [2016, 2022]}),
        ("missing carried cost in box 2", {"adjustedCostBase": None}),
    ):
        yield f"Home rollover stops for {label}", base | {"homeSales": [former_home | {
            "spouseTransfer": former_home["spouseTransfer"] | changes}]}, parts
    yield "Home rollover cannot designate the seller before transfer", base | {"homeSales": [
        former_home | {"designatedYears": [2018, 2023]}]}, parts
    yield "Earlier qualifying years alone still need confirmation", base | {"homeSales": [
        former_home | {"designatedYears": [], "designationConfirmed": False}]}, parts
    for birth, joint, confirmed in ((1986, False, True), (1986, False, False), (1986, True, True), (1984, False, True)):
        older = transferred_home(1984, 2020, 22600001, range(1984, 2020), range(2020, 2026), joint=joint)
        older["spouseTransfer"]["rolloverConfirmed"] = confirmed
        yield f"Rollover purchased 1984, born {birth}, joint {joint}, confirmed {confirmed}", base | {
            "birthYear": birth, "t4aOas": None, "homeSales": [older]}, parts

    inputs, _ = minimum_tax_profile(13)
    inputs["homeSales"] = [transferred_home(2021, 2023, 18000001, (2021,), (2023,), joint=True,
                                            carried=4650001, basis=6150002, costs=150004)]
    found = set()
    for expense in minimum_tax_sweep(inputs, 13):
        inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
        delta = minimum_tax_delta(inputs)
        if abs(delta) <= 1 and delta not in found:
            found.add(delta)
            yield f"T691 after spouse rollover, minimum tax {delta:+d} cents", deepcopy(inputs), parts
    if found != {-1, 0, 1}:
        raise ValueError(f"Incomplete spouse-home minimum tax boundary: {found}")


def spouse_home_variant():
    base = {"birthYear": 1985, "birthMonth": 6, "t4Slips": [t4(4500000)],
            "maritalStatus": "widowed", "statusChangedIn2025": False}
    prior, later = (2020,), (2022, 2024)
    transferred = transferred_home(2020, 2022, 24500003, prior, later, joint=True,
                                   carried=9100001, basis=9500003, costs=950005)
    ordinary = home_sale(2020, 24500003, prior + later, basis=18600004, costs=950005)
    return ("Rollover with the same combined years and basis as ordinary ownership", base | {"homeSales": [transferred]},
            ["home sale", "home from spouse"], {"ordinary home with equivalent years and basis": base | {"homeSales": [ordinary]}})


def home_sale_variants():
    base = {"birthYear": 1985, "birthMonth": 6, "t4Slips": [t4(4500000)]}
    no_sale = base | {"homeSales": []}
    empty_sale = base | {"homeSales": [home_sale(2025, 0, basis=0, costs=0, held=False)]}
    yield "empty home sales", no_sale, ["home sale"], {"omit home sales": base, "all-zero parts": empty_sale}
    sale = home_sale(2020, 23000001, range(2020, 2026))
    full = base | {"homeSales": [sale]}
    yield "box 1 skips optional costs", full, ["home sale"], {"box 1 with optional costs": base | {
        "homeSales": [sale | amounts(adjustedCostBase=700003, outlaysAndExpenses=300007)]}}


def sole_rental_variant():
    entry = rental(770011, 1503, 60001, repairs=100003) | {
        "cca": rental_cca_entry(cca_class("1", 5333001, 151003), land=202001)}
    inputs = {"birthYear": 1985, "birthMonth": 6, "rentalIncome": co_owned(entry, "100")}
    return "explicit 100% has sole-owner rows", inputs, ["rental"], {"explicit 100%": inputs | {"rentalIncome": entry}}


def rental_sale_boundaries():
    base = {"birthYear": 1985, "birthMonth": 6, "t4Slips": [t4(6350000)], "rentalIncome": rental(1200000, propertyTaxes=300000)}
    parts = ["rental", "rental sale"]

    def selling(*classes, entry=None, **other):
        return base | {"rentalIncome": (entry if entry is not None else base["rentalIncome"]) | {
            "cca": rental_cca_entry(*classes)}} | other

    for number in sorted(RENTAL_BUILDINGS):
        for price in (8999999, 9000000, 9000001, 9999999, 10000000, 10000001):
            for fees in (0, 1):
                sale = rental_asset_sale(10000000, price, fees, land=(2000000, 1950000, 731))
                yield f"Rental Class {number} sold for {price} cents with fees {fees}", (
                    selling(rental_class_sale(number, 9000000, 0, sale))), parts
    for number in ("8", "12"):
        for opening in (0, 90001, 270003):
            for retained in (False, True):
                equipment = (rental_asset_sale(120000, 140001, 2001), rental_asset_sale(85001, 59999, 931))
                row = rental_class_sale(number, opening, 180005 if retained else 0, *equipment, retained=retained)
                yield f"Rental equipment Class {number}, opening {opening}, property left {retained}", selling(row), parts
    for additions, land_price, fees in ((1000000, 4500000, 0), (1000000, 2000000, 10000),
                                        (1000000, 4500000, 10000), (0, 4500000, 0)):
        asset = rental_asset_sale(10000000, 8000000, fees, land=(2000000, land_price, 0))
        row = rental_class_sale("1", 9000000, additions, asset)
        yield f"Calculation A additions {additions}, land price {land_price}, building costs {fees}", selling(row), parts
    for price in (1599999, 1600000, 1600001):
        pooled = rental_class_sale("3", 3600000, 400000, rental_asset_sale(
            2000000, price, 15003, land=(503001, 1000031, 1203), housing=False), retained=True, class_cost=5000000)
        yield f"Pooled rental building gross price {price} against 1600000 attributed UCC", selling(pooled), parts

    for opening, additions in ((2100000, 0), (2300000, 50000)):
        # In each class only one limit can bind. Let the yard gain move
        # the price to that limit on a one-cent shortfall.
        limit = min(2200000, opening + additions)
        for delta in (-1, 0, 1):
            sale = rental_asset_sale(2200000, limit + delta, 10003,
                                     land=(600000, 655001, 9701), housing=False)
            row = rental_class_sale("6", opening, additions, sale)
            yield f"Rental price against governing limit {limit}, delta {delta:+d}", selling(row), parts
    raw, deemed = 850000, 2100000
    for limit in (raw, deemed):
        for delta in (-1, 0, 1):
            sale = rental_asset_sale(2800000, raw, limit + delta, land=(1300000, 2850000, 7001))
            row = rental_class_sale("1", deemed, 0, sale)
            yield f"Rental selling costs near {limit}, delta {delta:+d}", selling(row), parts
    for land_delta, confirmed in ((-1, True), (0, True), (1, True), (0, False)):
        sale = rental_asset_sale(2200000, 1800000, 10003, land=(600000, 650000, 10000 - land_delta))
        sale["meetsConditions"] = confirmed
        row = rental_class_sale("3", 1840000, 0, sale)
        yield f"Rental deemed land gain {land_delta:+d} cents, conditions {confirmed}", selling(row), parts

    first = co_owned(rental(870003, interestAndBankCharges=1130001), "50", 380001)
    first["additionalProperties"] = [rental(1800001, repairs=850003)]
    sold = rental_class_sale("1", 10500001, 0, rental_asset_sale(
        11200001, 11000001, 200001, land=(3700003, 5300003, 100001)), group=1)
    kept = cca_class("1", 17400003)
    yield "Co-owner sells the loss rental and keeps a separate class", selling(sold, kept, entry=first), [*parts, "co-owned rental"]
    equipment = rental_class_sale("8", 350003, 120001, rental_asset_sale(180001, 200003, 9001),
                                  retained=True, group=2)
    mixed = selling(sold, kept, equipment, entry=first, birthYear=1956, t4aOas=oas(820003),
                    farming=farm({"9371": 1000001}, {"9662": 250003}),
                    farmLandSales=[farm_land_parcel(5000001, use="rental", qualified="no")],
                    dependentChildren=[dependent_child(claim="none")])
    mixed["benefits"] = benefit_request(mixed, [benefit_child(2021, 4)])
    yield "Rental yard and extra farm land with co-owner, equipment, farm operations and benefits", mixed, [
        *parts, "co-owned rental", "farm land sale", "farming", "OAS", "benefits"]
    for housing, held, events in ((False, None, ()), (True, False, (6,)), (True, False, ()), (True, True, ())):
        year = 2025 if held is False else 2024
        row = rental_class_sale("1", 0 if year == 2025 else 19000001, 19000001 if year == 2025 else 0, rental_asset_sale(
            19000001, 25000003, 620001, year=year, land=(3770001, 5500003, 95001), housing=housing, held=held, events=events))
        yield f"Rental housing {housing}, acquired {year}, held {held}, events {events}", selling(row), parts
    rental_short = rental_class_sale("1", 10000001, 0, rental_asset_sale(
        12000001, 17000001, 100000, year=2024, land=(1200000, 2500001, 100000), held=False, events=(6,)))
    for home_short in (False, True):
        residence = transferred_home(2018, 2024 if home_short else 2021, 19000000,
                                     range(2018, 2024 if home_short else 2021),
                                     (2024, 2025) if home_short else range(2021, 2026),
                                     held=False if home_short else None, events=(1, 6) if home_short else ())
        inputs = selling(rental_short, homeSales=[residence, land_sale("investmentLand", 2016, 1800000, 2000000, 100003)],
                         maritalStatus="widowed")
        yield f"Rental 17905 with transferred home short ownership {home_short} and investment land loss", (
            inputs), [*parts, "home sale", "home from spouse"]
    home_short = home_sale(2024, 20000003, (2024, 2025), held=False, events=(2,))
    nonhousing = rental_class_sale("6", 3800000, 0, rental_asset_sale(
        4000000, 3900000, 50003, land=(1500000, 1250000, 9001), housing=False))
    yield "Schedule 3 short home next to a non-housing rental sale", selling(nonhousing, homeSales=[home_short]), [*parts, "home sale"]

    for label, change in (("unsupported facts", {"meetsConditions": False}),
                          ("selling expenses greater than price", amounts(sellingExpenses=19000002))):
        sale = rental_asset_sale(12000001, 19000001, land=(1200000, 2500001, 100000)) | change
        yield f"Rental sale stops for {label}", selling(rental_class_sale("1", 10000001, 0, sale)), parts
    no_retained_answer = rental_short.copy()
    no_retained_answer.pop("hasPropertyAtYearEnd")
    yield "Rental sale requires property-left answer", selling(no_retained_answer), parts
    yield "Rental sale on multiple groups requires group number", selling(rental_short, entry=first), parts

    senior = base | {"birthYear": 1955, "t4Slips": [t4(4600000)], "t4aOas": oas(810001),
                     "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=0),
                     "dependentChildren": [dependent_child(claim="none")]}
    for delta in (-1, 0, 1, 4):
        row = rental_class_sale("1", 20800000, 0, rental_asset_sale(21400000, 22000000, 300000, land=(4900000, 5300000, 100000)))
        inputs = selling(row, **{key: deepcopy(value) for key, value in senior.items() if key != "rentalIncome"})
        aim_with_interest(inputs, LIMITS["oas_repayment"][0] + delta, "23400")
        inputs["benefits"] = benefit_request(inputs, [benefit_child(2021, 4)])
        yield f"Rental sale and benefits at OAS threshold {delta:+d} cents", inputs, [*parts, "OAS", "benefits"]

    for land_price, building_price in ((2000000, 12001000), (2080000, 12001000),
                                       (3000000, 12001000), (5300000, 10001000)):
        inputs, _ = minimum_tax_profile(12)
        # Terminal loss with a positive, nil or negative rental-only
        # gain to vary T691 row 6 independently of the large share gain.
        entry = rental(1200000, interestAndBankCharges=1195000)
        row = rental_class_sale("1", 12000000, 0, rental_asset_sale(
            13500000, building_price, 21000, land=(2080000, land_price, 0)))
        inputs["rentalIncome"] = entry | {"cca": rental_cca_entry(row)}
        found = set()
        for expense in minimum_tax_sweep(inputs, 12):
            inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
            delta = minimum_tax_delta(inputs)
            if abs(delta) <= 1 and delta not in found:
                found.add(delta)
                yield f"T691 note 3 with rental land price {land_price}, minimum tax {delta:+d} cents", deepcopy(inputs), parts
        if found != {-1, 0, 1}:
            raise ValueError(f"Incomplete rental-sale minimum tax boundary for {land_price}: {found}")


def rental_depreciation_boundaries(*, vehicle_cca_lease=True):
    for number, rates in LIMITS["rental_cca"].items():
        opening, additions = 20001, 30001
        maximum = cca_columns(opening, additions, 365, rates)[3]
        for delta in (-1, 0, 1):
            for claim in (None, maximum):
                data = {"birthYear": 1980, "birthMonth": 6, "t4Slips": [t4(2000000)],
                        "rentalIncome": rental(maximum + delta) | {
                            "cca": rental_cca_entry(cca_class(number, opening, additions, claim), land=130001)}}
                yield f"Rental CCA {number}, net cap {delta:+d}, claim {claim}", data, ["rental CCA"]
            data = {"birthYear": 1980, "birthMonth": 6, "rentalIncome": rental(60000) | {
                "cca": rental_cca_entry(cca_class(number, opening, additions, maximum + delta))}}
            yield f"Rental CCA {number}, class cap {delta:+d}", data, ["rental CCA"]
    for net in (-1, 0, 1, 9999, 10000, 10001):
        data = {"birthYear": 1980, "birthMonth": 6, "t4Slips": [t4(2000000)],
                "rentalIncome": rental(100000 + net, insurance=100000) | {"cca": rental_cca_entry(
                    cca_class("1", opening=900000), cca_class("1", opening=300000),
                    cca_class("8", additions=145001, claim=max(0, min(net, 10000))))},
                "canadaWorkersBenefit": worker()}
        yield f"Rental CCA with net {net} and chosen claim after two automatic buildings", data, ["rental CCA"]
    yield "Rental CCA with land addition only", {
        "birthYear": 1980, "birthMonth": 6,
        "rentalIncome": rental(450001) | {"cca": rental_cca_entry(land=1290001)}}, ["rental CCA"]

    modes = [("rent only", False)]
    if vehicle_cca_lease:
        modes.extend((("vehicle CCA", False), ("vehicle lease", False), ("vehicle lease", True)))
    for mode, uncertain_loss in modes:
        data, parts = minimum_tax_profile(14)
        data["rentalIncome"] = rental(520000, interestAndBankCharges=100000, repairs=120000) | {
            "cca": rental_cca_entry(cca_class("8", opening=1000000, claim=152003))}
        data["selfEmployment"] = business(290001, insurance=300000)
        data["businessCca"] = cca_entry(cca_class("8", opening=130001, claim=1200))
        data["supportPayments"] = support_entry(received=support_side(190001, 50000))
        data["nonCapitalLosses"] = non_capital_loss(170000, 70001, rental_or_resource=uncertain_loss)
        if mode == "vehicle CCA":
            data["businessVehicle"] = vehicle_claim() | {"cca": vehicle_cca("54", opening=1500001, claim=22001)}
        if mode == "vehicle lease":
            data["businessVehicle"] = vehicle_claim() | {"lease": vehicle_lease(145003, 6300000)}
        found = set()
        for cost in minimum_tax_sweep(data, 14):
            data["employmentExpenses"]["otherExpenses"] = dollars(cost)
            delta = minimum_tax_delta(data)
            if delta in (-1, 0, 1) and delta not in found:
                found.add(delta)
                exact, _ = calculate(data, rental_carrying=100000)
                # $1,520.03 CCA plus $1,000 carrying charges, with
                # $1,479.97 remaining on line 12600 after the CCA.
                if tuple(exact["T691", "Part 1", row] for row in ("5", "6", "7")) != (252003, 400000, 0):
                    raise ValueError("Check the exact carrying charges and CCA in T691 rows 5–7")
                label = f"Minimum tax {delta:+d} cent, rental CCA and {mode}, uncertain 25200 {uncertain_loss}"
                yield label, deepcopy(data), [
                    *parts, "rental CCA", "equipment CCA", "non-capital losses", "support payments"]
        if len(found) != 3:
            raise ValueError(f"Missing a minimum-tax boundary for rental CCA and {mode}: {found}")


def child_disability_boundaries():
    parts = ["children", "child disability"]
    base = {"birthYear": 1988, "birthMonth": 6, "t4Slips": [t4(6500000)], "eligibleDependantConditions": True}
    for threshold in (327700, 346400, 937800, 1726300):
        for delta in (-1, 0, 1):
            yield f"Child disability care expenses {threshold + delta}", base | {
                "dependentChildren": [dependent_child() | {"disability": disability_claim(costs=threshold + delta)}],
                "tuition": tuition(595003, 120051, 300021, 0),
            }, parts
    for income in (0, 1612901, 3218099, 3218100, 4746299, 4746300):
        yield f"Child disability taxable income {income}", base | {"dependentChildren": [
            dependent_child(income) | {"disability": disability_claim(taxable=income)}]}, parts
    yield "Child caregiver amount without a disability transfer", base | {"dependentChildren": [
        dependent_child() | {"disability": disability_claim(transfer=False)}]}, parts
    yield "Child disability transfer limits the parent's federal and SK tuition", base | {
        "t4Slips": [t4(3500000, taxable_cpp=False, premiums=False)],
        "dependentChildren": [dependent_child(claim="none") | {"disability": disability_claim(caregiver=False)}],
        "tuition": tuition(300000, 0, 100000, 0),
    }, parts
    yield "Child disability with two transfers and a mixed child-care claim", base | {
        "dependentChildren": [dependent_child() | {"disability": disability_claim(costs=937801)},
                              dependent_child(claim="childAmount") | {"disability": disability_claim()},
                              dependent_child(claim="childAmount")],
        "childCare": care_claim(1200000, disabled=2),
    }, [*parts, "child care"]
    yield "Child caregiver transfer from partner", base | {
        "maritalStatus": "married", "partner": partner(1750000, claim=False), "eligibleDependantConditions": False,
        "dependentChildren": [dependent_child(claim="none")],
        "partnerTransfers": transfers(1750000, federal={"basicPersonalAmount": 1612900, "childCaregiver": 268700},
                                      sk={"basicPersonalAmount": 1949100, "dependentChildren": 0}),
    }, [*parts, "partner", "partner transfers"]
    inputs, prior_parts = minimum_tax_profile(13)
    inputs.update(eligibleDependantConditions=True, canadaWorkersBenefit=None,
                  dependentChildren=[dependent_child() | {"disability": disability_claim()}])
    for expense in minimum_tax_sweep(inputs, 13, child_disability=True):
        inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
        yield f"Child disability minimum tax at expense {expense}", deepcopy(inputs), [*prior_parts, *parts]


def child_disability_care_boundaries():
    parts = ["children", "child disability", "child care"]
    base = {"birthYear": 1988, "birthMonth": 6, "t4Slips": [t4(3500000)]}
    own_claim = 10000
    for other_claim in (0, 20000):
        total = own_claim + other_claim
        boundaries = [(total, delta) for delta in (-1, 0, 1)]
        if other_claim:
            boundaries.extend((own_claim, delta) for delta in (-1, 0))
        for threshold, delta in boundaries:
            inputs = base | {
                "dependentChildren": [dependent_child(claim="none") | {
                    "disability": disability_claim(costs=threshold + delta)}],
                "childCare": care_claim(total, younger=0, disabled=1),
            }
            if other_claim:
                inputs.update(maritalStatus="married", partner=partner(6000000, claim=False))
                inputs["childCare"]["otherPerson"] = care_other_person(6000000, claimed=other_claim)
            name = (f"Child disability row 3 at {threshold}, delta {delta:+d}, "
                    f"own claim {own_claim}, other claim {other_claim}")
            yield name, inputs, parts
    # The parents of the child with a disability share a home without
    # being partners. Only the higher earner has the other eligible child.
    lower_net = before_child_care(calculate(base)[0])
    supporting = base | {
        "t4Slips": [t4(6000000)],
        "dependentChildren": [dependent_child(claim="none"), dependent_child(claim="none")],
        "childCare": care_claim(1, other=care_other_person(lower_net, weeks=1), disabled=1),
    }
    rows, _ = calculate(supporting, child_disability=True)
    yield "Child disability row 3 with row 8 claimed for a different child", base | {
        "dependentChildren": [dependent_child(claim="none") | {"disability": disability_claim()}],
        "childCare": care_claim(1, younger=0, disabled=1,
                                other=care_other_person(before_child_care(rows), claimed=rows["T1", "", "21400"])),
    }, parts


def other_dependant_boundaries():
    parts = ["other dependants"]
    tuition_cap = LIMITS["federal_tuition_transfer_cap"]
    med_cap, _, earned_minimum, income_limit, phase_start, _ = LIMITS["medical"]
    base = {"birthYear": 1988, "birthMonth": 6, "otherDependantsConditions": True}
    interest = base | {"t5Slips": [dividends(0, 0, 8500000)], "medicalExpenses": medical_claim(350035),
                       "tuition": tuition(275005, 10105, 80505, 0),
                       "donations": amounts(charities=82555, governments=0, foreignUniversities=0,
                                            unitedNationsAndForeignCharities=0, ecologicalAndCultural=0,
                                            ecologicalFeb2014To2015=0)}
    for count in (1, 2, 3):
        earlier = [other_dependant(tuition_cap, 60000, 60001) for _ in range(count - 1)]
        for delta in (-1, 0, 1):
            yield f"Student {count} designation at {tuition_cap + delta}", interest | {
                "otherDependants": [*earlier, other_dependant(tuition_cap + delta, 320040, 42000)],
            }, parts
    for threshold in (60001, med_cap - 1, med_cap, med_cap + 1):
        for delta in (-1, 0, 1):
            yield f"Dependant threshold {threshold} with expenses {threshold + delta}", interest | {
                "otherDependants": [other_dependant(medical=threshold + delta, threshold=threshold),
                                    other_dependant(medical=402002, threshold=75000),
                                    other_dependant(tuition=150025)],
            }, parts

    for boundary in (earned_minimum, phase_start, income_limit):
        for delta in (-1, 0, 1):
            yield f"Other dependant medical supplement with earnings and net income {boundary + delta}", base | {
                "t4Slips": [t4(boundary + delta, taxable_cpp=False, premiums=False)],
                "medicalExpenses": medical_claim(), "otherDependants": [other_dependant(medical=650003)],
            }, parts
    for expense in (520003, 1000):
        yield f"Other dependant costs {expense} without a wage-loss answer", base | {
            "t4Slips": [t4(4200000)], "otherDependants": [other_dependant(medical=expense, threshold=600)],
        }, parts
    for label, claim in (("tuition", other_dependant(tuition=420025)),
                         ("medical", other_dependant(medical=320040, threshold=42000)),
                         ("both", other_dependant(tuition=420025, medical=320040, threshold=42000))):
        inputs, prior_parts = minimum_tax_profile(13)
        assign_other_dependants(inputs, [claim])
        found = set()
        for expense in minimum_tax_sweep(inputs, 13):
            inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
            delta = minimum_tax_delta(inputs)
            if abs(delta) <= 1 and delta not in found:
                found.add(delta)
                yield f"Other dependant {label} and minimum tax delta {delta:+d}", deepcopy(inputs), [*prior_parts, *parts]
        if found != {-1, 0, 1}:
            raise ValueError(f"Minimum tax sweep missed a cent boundary for other dependant {label}")


def adult_dependant_boundaries():
    parts = ["adult dependants"]
    base = {"birthYear": 1988, "birthMonth": 6, "otherDependantsConditions": True,
            "t5Slips": [dividends(0, 0, 7100000)]}
    for index, (line, choice) in enumerate((("30450", "none"), ("58200", "infirmDependant"), ("58400", "caregiver"))):
        cap_base, cap = LIMITS["adult_care"][line]
        companions = [
            other_dependant() | {"care": adult_care(1198755, saskatchewan="infirmDependant")},
            other_dependant() | {"care": adult_care(2879801, federal=False, saskatchewan="caregiver")},
        ][:index]
        for boundary in (cap_base - cap, cap_base):
            for delta in (-1, 0, 1):
                yield f"Adult line {line} at income {boundary + delta}", base | {
                    "otherDependants": [*companions, other_dependant() | {
                        "care": adult_care(boundary + delta, federal=line == "30450", saskatchewan=choice)}],
                }, parts

    for net in (0, 1612900, 1612901, 1949100, 1949101, 2626699, 2626700, 2626701, 3347699, 3347700, 3347701):
        yield f"Adult disability transfer at taxable income {net}", base | {
            "otherDependants": [other_dependant() | {"care": adult_care(net, transfer=adult_disability(net))}],
        }, parts
    # The listed child and the adult both have approved credits. The
    # adult's medical costs and student designation stay on one entry.
    student_net = 1717885
    student = other_dependant(395015, 414028, times(student_net, 3)) | {
        "care": adult_care(student_net, saskatchewan="infirmDependant", transfer=adult_disability(student_net))}
    children = [
        dependent_child(claim="childAmount") | {"disability": disability_claim()},
        # This child turned 18 during 2025 and has only the adult transfer.
        dependent_child(claim="childAmount"),
    ]
    yield "One child transfer, one adult transfer, tuition and medical for the adult", base | {
        "maritalStatus": "married", "partner": partner(2500000, claim=False),
        "dependentChildren": children, "otherDependants": [student], "medicalExpenses": medical_claim(350055),
    }, [*parts, "children", "child disability", "other dependants", "partner"]

    for choice in ("caregiver", "infirmDependant"):
        for net in (793799, 793800, 793801):
            yield f"Adult provincial choice {choice} at income {net}", base | {
                "otherDependants": [other_dependant() | {
                    "care": adult_care(net, federal=False, saskatchewan=choice)}],
            }, parts
    for label, care in (("caregiver", adult_care(700000)), ("transfer", adult_care(
            1720000, federal=False, transfer=adult_disability(1720000))), ("both", student["care"])):
        inputs, prior_parts = minimum_tax_profile(13)
        assign_other_dependants(inputs, [other_dependant() | {"care": care}])
        found = set()
        for expense in minimum_tax_sweep(inputs, 13):
            inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
            delta = minimum_tax_delta(inputs)
            if abs(delta) <= 1 and delta not in found:
                found.add(delta)
                yield f"Adult {label} and minimum tax delta {delta:+d}", deepcopy(inputs), [*prior_parts, *parts]
        if found != {-1, 0, 1}:
            raise ValueError(f"Minimum tax sweep missed a cent boundary for adult {label}")


def infirm_adult_boundaries():
    parts = ["infirm adults"]
    base = {"birthYear": 1988, "birthMonth": 6, "otherDependantsConditions": True}
    for net in (8000000, 19629043, 26000000):
        filer = base | {"t5Slips": [dividends(0, 0, net)]}
        for boundary in INFIRM_ADULT_BOUNDARIES:
            for delta in (-1, 0, 1):
                income = boundary + delta
                yield f"Infirm spouse income {income} with filer income {net}", filer | {
                    "maritalStatus": "married", "partner": partner(income) | {"caregiver": True},
                }, [*parts, "partner"]
                for choice in ("infirmDependant", "caregiver"):
                    chosen = adult_care(income, federal=False, saskatchewan=choice)
                    chosen["eligibleDependant"] = {"caregiver": True, "meetsConditions": True}
                    noise = other_dependant() | {
                        "care": adult_care(1400000, federal=True, saskatchewan=choice)}
                    yield f"Eligible adult with {choice}, income {income}, filer income {net}", filer | {
                        "otherDependants": [noise, other_dependant() | {"care": chosen}],
                    }, [*parts, "adult dependants"]

    for income in (2143999, 2144000, 2200000):
        care = adult_care(income, federal=False, saskatchewan="caregiver", transfer=adult_disability(income))
        care["eligibleDependant"] = {"caregiver": True, "meetsConditions": True}
        child_choice = "none" if income < 2144000 else "childAmount"
        yield f"Child who turned 18, income {income}, with another listed child", base | {
            "t5Slips": [dividends(0, 0, 8000000)],
            "dependentChildren": [dependent_child(income, claim=child_choice),
                                  dependent_child(claim="childAmount") | {"disability": disability_claim()}],
            "otherDependants": [other_dependant(499999, 320041, times(income, 3)) | {"care": care}],
            "medicalExpenses": medical_claim(350055),
        }, [*parts, "adult dependants", "children", "child disability", "other dependants"]

    for kind, income in (("spouse with ordinary amount", 1300000), ("spouse with only 30425", 2200000),
                         ("adult with ordinary amount", 1300000), ("adult with only 30425", 2200000)):
        inputs, prior_parts = minimum_tax_profile(13)
        if kind.startswith("spouse"):
            inputs.update(maritalStatus="married", partner=partner(income) | {"caregiver": True},
                          canadaWorkersBenefit=None)
        else:
            care = adult_care(income, federal=False)
            care["eligibleDependant"] = {"caregiver": True, "meetsConditions": True}
            assign_other_dependants(inputs, [other_dependant() | {"care": care}])
        found = set()
        for expense in minimum_tax_sweep(inputs, 13):
            inputs["employmentExpenses"]["otherExpenses"] = dollars(expense)
            delta = minimum_tax_delta(inputs)
            if abs(delta) <= 1 and delta not in found:
                found.add(delta)
                yield f"Infirm {kind} and minimum tax delta {delta:+d}", deepcopy(inputs), [*prior_parts, *parts]
        if found != {-1, 0, 1}:
            raise ValueError(f"Minimum tax sweep missed a cent boundary for {kind}")


def split_income_boundaries():
    base = {"birthYear": 1988, "birthMonth": 6, "questions": {"otherPersonSplitIncome": True},
            "t5Slips": [dividends(0, 0, 7000000)], "otherDependantsConditions": True}
    couple = base | {"maritalStatus": "married", "partner": partner(1600000, claim=False)}
    paid = base | {"t5Slips": [], "t4Slips": [t4(2300000)], "medicalExpenses": medical_claim(450000)}
    for label, entries in (
        ("only tuition and medical costs", [other_dependant(450000, 230000, 60000)]),
        ("30450 only", [other_dependant() | {"care": adult_care(1800000)}]),
        ("58200 only", [other_dependant() | {"care": adult_care(1800000, federal=False, saskatchewan="infirmDependant")}]),
        ("58400 only", [other_dependant() | {"care": adult_care(2400000, federal=False, saskatchewan="caregiver")}]),
        ("31800 only", [other_dependant() | {"care": adult_care(
            1400000, federal=False, transfer=adult_disability(1400000, prior_sk=0))}]),
        ("58480 only", [other_dependant() | {"care": adult_care(
            2800000, federal=False, transfer=adult_disability(2800000))}]),
        ("no disability transfer left", [other_dependant() | {"care": adult_care(
            3400000, federal=False, transfer=adult_disability(3400000))}]),
    ):
        yield f"T1206 with {label}", base | {"otherDependants": entries}, ["infirm adults"]
    for income in (1200000, 1900000, 2144000, 2879800):
        yield f"T1206 and infirm spouse with income {income}", couple | {
            "partner": partner(income) | {"caregiver": True},
        }, ["infirm adults", "partner"]
    for label, region in (("32600 only", "federal"), ("58640 only", "sk")):
        entry = transfers(**{region: {"disabilityAmount": 100000}})
        yield f"T1206 with {label}", couple | {"partner": partner(0, claim=False), "partnerTransfers": entry}, [
            "infirm adults", "partner transfers"]
    for has_partner in (False, True):
        yield f"T1206 with refundable supplement, partner {has_partner}", paid | (
            {"maritalStatus": "married", "partner": partner(0, claim=False)} if has_partner else {}), ["infirm adults"]
    for eligible in (False, True):
        yield f"T1206 with CWB, eligible partner {eligible}", couple | {
            "t5Slips": [], "t4Slips": [t4(1200000)], "partner": partner(800000, claim=False),
            "canadaWorkersBenefit": worker() | {"partner": cwb_partner(800000, eligible=eligible)},
        }, ["infirm adults", "couple CWB"]
    yield "T1206 and eligible child", base | {
        "dependentChildren": [dependent_child()], "eligibleDependantConditions": True,
    }, ["infirm adults", "children"]
    yield "T1206 and child disability transfer", base | {
        "dependentChildren": [dependent_child(claim="none") | {"disability": disability_claim()}],
    }, ["infirm adults", "child disability"]
    pay = {"t5Slips": [], "t4Slips": [t4(64000000)], "employmentExpenses": employment(otherExpenses="400000.00")}
    for name, income in (
        ("ordinary AMT", pay),
        ("rental AMT", pay | {"rentalIncome": rental(10000, interestAndBankCharges=10010)}),
        ("prior-loss AMT", {"t5Slips": [], "otherInterest": amounts(
            creditedNotReceived=0, onTaxRefund=0, noSlip=40000000),
                            "nonCapitalLosses": non_capital_loss(25000000, 25000000, rental_or_resource=True)}),
    ):
        for claim, care in (
            ("federal claim", adult_care(2200000, federal=False) | {"eligibleDependant": {
                "caregiver": True, "meetsConditions": True}}),
            ("Saskatchewan-only claim", adult_care(1800000, federal=False, saskatchewan="infirmDependant")),
            ("zero claim", adult_care(4000000)),
        ):
            yield f"T1206 before {name} with {claim}", base | income | {
                "otherDependants": [other_dependant() | {"care": care}],
            }, ["infirm adults"]
    for extra_tax in (0, 1):
        for label, care in (
            ("positive 30450", adult_care(2879799)),
            ("zero 30450", adult_care(2879800)),
            ("31800", adult_care(2000000, federal=False, transfer=adult_disability(2000000))),
            ("Saskatchewan only", adult_care(1800000, federal=False, saskatchewan="infirmDependant")),
        ):
            yield f"T2209 with {20000 + extra_tax} cents and other-person T1206 {label}", base | {
                "otherDependants": [other_dependant() | {"care": care}],
                "foreignIncomeConditions": True, "foreignTaxConditions": True, "t5013Conditions": True,
                "t5Slips": [dividends(0, 0, 5200000), foreign_position("VARIOUS", income=200003, tax=20000, slip=True)],
                "t5013Slips": [t5013_slip(foreign=[t5013_foreign("IRL", 220007, extra_tax)])],
                "minimumTaxCarryover": amt_carryover(10001, 0, 1),
            }, ["infirm adults", "foreign income", "T5013"]


def share_sale(gain):
    disposition = {"type": "shares", **amounts(proceeds=max(0, gain), adjustedCostBase=max(0, -gain),
                                                 outlaysAndExpenses=0)}
    return {"meetsConditions": True, "dispositions": [disposition]}


def net_capital_loss_boundaries():
    parts = ["gains", "net capital losses"]
    base = {"birthYear": 1988, "birthMonth": 6, "t5Slips": [dividends(0, 0, 5200000)]}
    for source in ("shares", "T5 box 18"):
        filed = base | ({"capitalGains": share_sale(400000)} if source == "shares"
                        else {"t5Slips": [dividends(0, 0, 5200000, gain=400000)]})
        for delta in (-1, 0, 1):
            yield f"{source} 25300 within a cent of 12700, delta {delta:+d}", filed | {
                "netCapitalLosses": net_capital_loss(400000, 200000 + delta),
            }, parts
            yield f"{source} 25300 within a cent of assessed balance, delta {delta:+d}", filed | {
                "netCapitalLosses": net_capital_loss(100000, 100000 + delta),
            }, parts
        yield f"{source} a positive 25300 without confirmation", filed | {
            "netCapitalLosses": net_capital_loss(200000, 1, confirmed=False),
        }, parts

    current_loss = base | {"capitalGains": share_sale(-200)}
    yield "Current-year net loss with a positive 25300", current_loss | {
        "netCapitalLosses": net_capital_loss(300000, 1),
    }, parts
    # Test T1A with and without a rental or business loss.
    for label, losses in (
        ("rental", {"rentalIncome": rental(100000, repairs=475000)}),
        ("business", {"selfEmployment": business(100000, insurance=475000)}),
        ("both", {"rentalIncome": rental(100000, repairs=275000),
                  "selfEmployment": business(100000, insurance=300000)}),
        ("investment only", {"investmentExpenses": confirmation(carryingCharges=375000, interestExpenses=0,
                                                                  otherExpenses=0)}),
    ):
        for delta in (-1, 0, 1):
            yield f"T1A Part 2 near zero with {label}, delta {delta:+d}", base | losses | {
                "t5Slips": [dividends(0, 0, gain=1000000)],
                "netCapitalLosses": net_capital_loss(500000, 125000 + delta),
            }, parts

    thresholds = sorted({row[0] for table in ("federal_brackets", "sk_brackets")
                         for row in LIMITS[table][1:]})
    for target in thresholds:
        for delta in (-1, 0, 1):
            yield f"25300 takes taxable income to {target + delta}", base | {
                "t5Slips": [dividends(0, 0, target - 500000 + 100000 + delta, gain=1000000)],
                "netCapitalLosses": net_capital_loss(500000, 100000),
            }, parts

    oas_threshold = LIMITS["oas_repayment"][0]
    for before in (oas_threshold - 1, oas_threshold, oas_threshold + 1, oas_threshold + 454600):
        for claimed in (0, 1100000):
            yield f"OAS net income before adjustments {before}, 25300 {claimed}", base | {
                "birthYear": 1958, "t4aOas": oas(800000),
                "t5Slips": [dividends(0, 0, before - 2800000, gain=4000000)],
                "netCapitalLosses": net_capital_loss(1800000, claimed),
            }, [*parts, "OAS"]

    donation = amounts(charities=1250000, governments=0, foreignUniversities=0, unitedNationsAndForeignCharities=0,
                       ecologicalAndCultural=0, ecologicalFeb2014To2015=0)
    for claimed in (0, 2200000):
        yield f"Couple with donations and a 25300 claim of {claimed}", base | {
            "maritalStatus": "married", "partner": partner(5600000, claim=False), "donations": donation,
            "t5Slips": [dividends(0, 0, 22100000, gain=12000000)],
            "netCapitalLosses": net_capital_loss(3000000, claimed),
        }, [*parts, "partner"]

    gain = 50000000
    available = times(gain, LIMITS["capital_inclusion"])
    for source in ("shares", "T5 box 18"):
        inputs = base | {"t5Slips": [dividends(0, 0, 14992600, gain=gain if source == "T5 box 18" else 0)]}
        if source == "shares":
            inputs["capitalGains"] = share_sale(gain)
        low, high = 0, available
        while high - low > 1:
            mid = (low + high) // 2
            inputs["netCapitalLosses"] = net_capital_loss(available, mid)
            if minimum_tax_delta(inputs) > 0:
                high = mid
            else:
                low = mid
        found = set()
        for claimed in range(high - 15, high + 16):
            inputs["netCapitalLosses"] = net_capital_loss(available, claimed)
            delta = minimum_tax_delta(inputs)
            if abs(delta) <= 1 and delta not in found:
                found.add(delta)
                yield f"{source} 25300 minimum tax difference {delta:+d} cents", deepcopy(inputs), parts
        if found != {-1, 0, 1}:
            raise ValueError(f"Minimum tax sweep missed a cent boundary for {source}")


def zero_capital_loss_variants():
    for label, gain in (("positive gain", 200000), ("no gain", 0), ("current loss", -200000)):
        base = {"birthYear": 1988, "birthMonth": 6, "t5Slips": [dividends(0, 0, 5200000)]}
        if gain:
            base["capitalGains"] = share_sale(gain)
        yield f"Zero line 25300 with {label}", base, {
            "zero 25300 confirmed": base | {"netCapitalLosses": net_capital_loss(300000, 0)},
            "zero 25300 unconfirmed": base | {"netCapitalLosses": net_capital_loss(300000, 0, confirmed=False)},
        }


def t5013_slip(code="0", **fields):
    return {"box002": code, "hasOtherBoxesOrCodes": False, **fields}


def t5013_dividends(other, eligible):
    issued = dividends(eligible, other)
    return {target: issued[source] for target, source in zip(
        ("box129", "box130", "box131", "box132", "box133", "box134"),
        ("box10", "box11", "box12", "box24", "box25", "box26"))}


def t5013_foreign(country, income, tax, *, exempt=None):
    return {"country": country, "treatyExempt": exempt, **amounts(box135=income, box171=tax)}


def sample_t5013(inputs, parts, index, *, paired=False):
    profile = index % 17
    if profile >= 10:
        return
    senior = inputs["birthYear"] <= 1960
    code = "1" if profile % 3 == 1 else "0"
    business_box, rent_box = ("box116", "box110") if code == "1" else ("box104", "box107")
    scale = index // 17 % 7
    net = (350001, -85001, 0, 1850017, 8120001, -150003, 7300001)[scale]
    if paired and net < 0:
        net = -1759
    slip = t5013_slip(code, **amounts(**{business_box: net}, box118=abs(net) + 50001, box168=5007))
    if profile in (0, 1, 3, 5, 9):
        rental_net = (300001, 0, -20007, 80003)[index // 17 % 4]
        slip.update(amounts(**{rent_box: rental_net}, box117=900003, box040=17501, box220=14502))
    if profile in (2, 3, 5, 6):
        # One issuer amount for each tax treatment, including blank
        # details for the highest-tax test.
        interest = 10001 + index % 125
        type_211 = ("interest", "counsel", "financing", "other")[scale % 4]
        slip.update(amounts(box210=interest + 15003, box211=interest, box212=5003, box215=10000))
        slip.update(box211Type=type_211, incomeForBox215="unsure" if scale == 5 else dollars(scale * 5001))
    if profile in (0, 3, 5, 8, 9):
        gain = (0, -70003, 150007, 8500017)[scale % 4]
        slip.update(amounts(box151=gain, box030=gain))
        if money(slip, rent_box) and scale != 4:
            slip["rentalCapitalGain"] = dollars(gain // 3)
    if profile in (3, 6) and inputs["birthYear"] < 2008:
        slip.update(t5013_dividends(17909, 38701))
    if code == "0" and profile == 5:
        loss = positive(-money(slip, "box104")) + positive(-money(slip, "box107"))
        slip.update(amounts(box105=loss, box106=loss + 1, box108=17001, box109=23009))
    slips = [slip]
    if profile in (1, 6, 8):
        second = t5013_slip(**amounts(box128=27501, box146=7501), box147="ordinary")
        if profile == 6:
            second.update(joint=True)
            inputs["jointInvestmentConditions"] = True
        if profile in (1, 8):
            inputs["foreignIncomeConditions"] = inputs["foreignTaxConditions"] = True
            second["foreign"] = [t5013_foreign("IRL", 200003, 20000 + scale % 2)]
        slips.append(second)
    if senior and profile == 8:
        # A confirmed rental loss allocation can differ from the net gain
        # on the slip, because another disposition may offset it.
        slip["rentalCapitalGain"] = "0.00"
    inputs.update(t5013Slips=slips, t5013Conditions=True)
    parts.append("T5013")


def t5013_boundaries():
    parts = ["T5013"]
    base = {"birthYear": 1980, "birthMonth": 6, "t5013Conditions": True}
    def one(**fields):
        return base | {"t5013Slips": [t5013_slip(**fields)]}

    for box in ("box105", "box106"):
        for delta in (-1, 0, 1):
            yield f"T5013 {box} combined losses, {delta:+d} cent of room", one(**amounts(
                box104=-201, box107=-177, box108=20000, box109=10000, **{box: 378 + delta})) | {
                "t5Slips": [dividends(0, 0, 25000)]}, parts
            yield f"T5013 {box} profits leave losses unchanged, {delta:+d} cent", one(**amounts(
                box104=201, box107=-177, **{box: 177 + delta})), parts
    yield "T5013 loss allowed without either at-risk box", one(**amounts(box104=-10000, box108=70000)) | {
        "t4Slips": [t4(450000)]}, parts
    yield "T5013 prior loss deduction requested", one(**amounts(box109=100)) | {
        "questions": {"limitedPartnership": True}}, parts
    for net in (349999, 350000, 350001, 7129999, 7130000, 7130001, 8119999, 8120000, 8120001):
        yield f"Schedule 8 partnership net {net} cents", one(**amounts(box104=net)), parts
    for profile in ("job", "business job", "farm job", "business", "farm"):
        inputs = one(**amounts(box104=110003, box118=260008, box168=3001))
        if "business" in profile:
            inputs["selfEmployment"] = business(1500001)
        if "farm" in profile:
            inputs["farming"] = farm({"9371": 1500001})
        if "job" in profile:
            inputs["t4Slips"] = [t4(5800000)]
        yield f"Schedule 8 with T5013 and {profile}", inputs, parts
    for net in (-1, 0, 1):
        yield f"T2204 combined positive partnership income {net:+d} cent with low pay", one(**amounts(
            box104=-10000 + net)) | {"t4Slips": [t4(180000)],
                                    "selfEmployment": business(10000)}, parts + ["employment"]
    for claimed in (144999, 145000, 145001, 149999, 150000, 150001):
        inputs = one(**amounts(box107=50000, box117=198001, box210=5000, box212=5000, box040=9507, box220=9507))
        inputs["rentalIncome"] = rental(100000) | {"cca": rental_cca_entry(cca_class("1", 5000000, 0, claimed))}
        yield f"Rental CCA and 212, claim {claimed} cents", inputs, parts + ["rental", "rental CCA"]
    for fields in ({"box107":"0.00"}, {"box117":"0.00"}, {"box104":"0.00"}, {"box151":"0.00"},
                   {"box128":"0.00"}, {"box168":"0.00"}, {"box210":"0.00", "box215":"0.00"}):
        yield f"T5013 printed zero {next(iter(fields))}", one(**fields) | {"t5013Conditions": False}, parts
    for joint in (False, True):
        yield f"T5013 dividend rounding cent, joint {joint}", one(
            **amounts(box129=0, box130=1, box131=0), joint=joint) | {"jointInvestmentConditions": True}, parts
    yield "T5013 unknown rental gains beside own rental", one(**amounts(box151=-70003)) | {
        "capitalGains": share_sale(85000003), "rentalIncome": rental(0, repairs=110003),
    }, parts + ["rental", "minimum tax"]
    yield "Several T5013 rental shares and a gross-only slip", base | {"t5013Slips": [
        t5013_slip(**amounts(box128=100)), t5013_slip(**amounts(box107=-10000)),
        t5013_slip("1", **amounts(box110=14753)), t5013_slip("1", **amounts(box117=30000))]}, parts + ["rental"]
    for tax in (19999, 20000, 20001):
        yield f"Two countries with T5013 foreign tax {tax} cents and a foreign pension", one(foreign=[
            t5013_foreign("GBR", 700000, 10000), t5013_foreign("USA", 700000, tax-10000)]) | {
            "foreignIncomeConditions": True, "foreignTaxConditions": True,
            "foreignPensions": [overseas_pension("GBR", 1900001, 1000000), social_security(768001)],
            "t4Slips": [t4(4500000)], "t5Slips": [dividends(50003, 29999, gain=21003)],
            "t3Slips": [trust_slip(35001, 49805, gain=10001)], "t3Conditions": True,
        }, parts + ["foreign pension", "foreign income", "T3"]
    for net in (-50305, 0, 90103):
        yield f"Farm land deduction with T5013 net {net} cents", one(**amounts(
            box104=net, box107=-21001, box128=5011, box151=310004, box210=20003, box211=20003),
            box211Type="interest", rentalCapitalGain="0.00") | {
            "farmLandSales": [farm_land_parcel(22500005)], "capitalGainsDeduction": farm_land_claim(),
            "netCapitalLosses": net_capital_loss(200003, 150001), "t4Slips": [t4(5000001)],
        }, parts + ["farm land sale", "net capital losses"]
    for number, fields in (
            ("211", amounts(box210=5001, box211=5001) | {"box211Type": "other"}),
            ("215", amounts(box210=4003, box215=4003) | {"incomeForBox215": "unsure"}),
            ("220", amounts(box040=6007, box107=-5004)),
            ("151", amounts(box107=-10001, box151=20005) | {"rentalCapitalGain": "unsure"})):
        for profile in ("low", "unclaimed carryover", "claimed carryover", "high"):
            inputs = one(**(amounts(box128=2000000) | fields))
            if "carryover" in profile:
                inputs["minimumTaxCarryover"] = amt_carryover(100, 0, int(profile == "claimed carryover"))
            if profile == "high":
                inputs["capitalGains"] = share_sale(65000003)
            yield f"T691 unknown T5013 box {number}, {profile}", inputs, parts + ["minimum tax"]
    yield "T691 exact T5013 rental, financing and acquisition add-backs", base | {"t5013Slips": [
        t5013_slip(**amounts(box107=-3501, box040=2500, box220=2000, box151=1000, box210=3300,
                             box212=1000, box215=2000, box211=300, rentalCapitalGain=4000,
                             incomeForBox215=500), box211Type="financing"),
        t5013_slip(**amounts(box210=1000, box215=600, incomeForBox215=1000, box211=400), box211Type="interest"),
        t5013_slip(**amounts(box210=300, box211=300), box211Type="counsel"),
    ], "t5Slips": [dividends(9003, 2003, interest=22000001)], "capitalGains": share_sale(65000003)}, parts + ["minimum tax"]
    yield "T929 no earnings from T5013 passive partnership", one(**amounts(box104=915000)) | {
        "disabilitySupports": disability_support_claim(240003), "t4Slips": [t4(190005)],
    }, parts + ["disability supports"]


def t5013_worked_cases():
    """Printed T691 values with the same interest and two adjoining gains."""
    base = {"birthYear": 1980, "birthMonth": 6, "t5013Conditions": True}
    parts = ["T5013", "minimum tax"]
    # Box 220 restores the $100 loss on row 7, so adjusted taxable
    # income stays fixed. Regular tax and the prorated basic amount change.
    for gain, net, cca, ordinary, minimum in (
            (35064105, 0, 0, 3633675, 3630761),
            (35064104, -10000, 10000, 3630745, 3630745),
            (35064105, -10000, 10000, 3630745, 3630746)):
        slip = t5013_slip(**amounts(box128=1000000))
        if net:
            slip.update(amounts(box107=net, box220=cca))
        yield f"Worked T691 rental result {net}, total ordinary gain {gain}", base | {
            "capitalGains": share_sale(gain), "t5013Slips": [slip]}, parts, {
                ("T691", "Part 1"): {5: cca, 6: 0, 7: cca, 93: gain + 1000000, 103: minimum},
                ("T691", "Part 5"): {3: minimum, 4: ordinary, 11: positive(minimum - ordinary)},
                ("T1", ""): {41700: max(ordinary, minimum)},
            }
    for loss in (8499, 8500, 8501):
        # The $150.00 income in A bears both the $15 treaty relief and
        # $50 land deduction in B, plus the signed box 104 loss.
        yield f"T1A with T5013 business loss {loss}, land and treaty deductions", base | {
            "t5013Slips": [t5013_slip(**amounts(box104=-loss, box105=loss, box106=loss))],
            "foreignPensions": [social_security(10000)],
            "farmLandSales": [farm_land_parcel(10000)],
            "capitalGainsDeduction": farm_land_claim(history=farm_land_history(investmentIncome="100.00")),
        }, parts, {
            ("T1", ""): {12200: -loss, 25400: 5000, 25600: 1500, 25700: 6500, 26000: 8500 - loss},
        } if loss <= 8500 else "farm land loss carry"


def t5013_variants():
    base = {"birthYear": 1980, "birthMonth": 6, "t5013Conditions": True,
            "t5013Slips": [t5013_slip(**amounts(box104=800003, box151=357373, box168=20009)),
                           t5013_slip("1", **amounts(box116=15001, box128=124007))]}
    yield "T5013 independent allocation of slip order", base, {
        "T5013 order": base | {"t5013Slips": list(reversed(base["t5013Slips"]))},
        "empty T5013 slip": base | {"t5013Slips": [*base["t5013Slips"], t5013_slip()]},
    }


def farm_land_parcel(gain, *, qualified="yes", use="other", basis=6000000, outlays=23501, year=2004):
    return {"yearAcquired": year, "qualified": qualified, "use": use,
            **confirmation(proceeds=basis + outlays + gain, adjustedCostBase=basis, outlaysAndExpenses=outlays)}


def farm_land_history(**changes):
    return amounts(**dict.fromkeys((*FARM_LAND_HISTORY_GAINS, "investmentExpenses", "investmentIncome",
                                   "loss1985", "businessInvestmentLosses", "netCapitalLosses", "deductions"), 0)) | changes


def farm_land_claim(claimed=None, history=None, *, confirmed=True):
    return {"claimed": None if claimed is None else dollars(claimed), "history": history,
            "meetsConditions": confirmed}


def farm_building(cost, proceeds, expenses=0, *, link=1, year=2013, qualified="no"):
    return amounts(capitalCost=cost, proceeds=proceeds, sellingExpenses=expenses) | {
        "yearAcquired": year, "landSale": link, "qualified": qualified}


def farm_building_class(number, opening, sales, *, additions=0, retained=False, pool_cost=None, claim=None):
    row = farm_cca_class(number, opening, additions, claim, retained=retained) | {"dispositions": list(sales)}
    if pool_cost is not None:
        row["classCapitalCost"] = dollars(pool_cost)
    return row


def sample_farm_buildings(inputs, parts, index, *, paired=False):
    profile = index % 11
    if not inputs.get("farming") or profile >= 7 or inputs["birthYear"] >= 2006:
        return
    machinery = inputs.get("farmCca") or {}
    classes = machinery.get("classes") or []
    available = [number for number in ("1", "3", "6") if number not in {row["class"] for row in classes}]
    number = available[(index // 11) % len(available)]
    days = machinery.get("days", (inputs.get("businessCca") or {}).get("days",
        ((inputs.get("businessVehicle") or {}).get("cca") or {}).get("days", 365)))
    parcels = inputs.setdefault("farmLandSales", [])
    link = len(parcels) + 1
    qualified = "yes" if inputs.get("capitalGainsDeduction") and profile % 3 == 0 else "no"
    basis = 2000001 + index * 13
    land_gain = (0, 30001, 61903, 844433, -23457, 23501, 410003)[profile]
    year = max(1972, inputs["birthYear"] + 1, 2004)
    parcels.append(farm_land_parcel(land_gain, qualified=qualified, use="farm", basis=basis, outlays=1501, year=year))
    scale = 1 if paired else 7
    cost = scale * 125005
    opening = cost * 3 // 5
    retained = profile in (2, 3, 5)
    additions = cost // 2 if profile in (2, 5) else 0
    building_year = 2025 if profile == 6 else year
    if profile == 6:
        opening, additions = 0, cost
    price = (cost // 3, cost // 3, cost // 8, cost + 10205, cost // 3, cost // 4, cost + 31707)[profile]
    sale = farm_building(cost, price, 1205 + index % 95, link=link, year=building_year, qualified=qualified)
    pool_cost = cost * 2 if retained and price < cost else None
    row = farm_building_class(number, opening, [sale], additions=additions, retained=retained,
                              pool_cost=pool_cost, claim=0 if profile == 5 else None)
    inputs["farmCca"] = cca_entry(*classes, row, days=days)
    if "farm land sale" not in parts:
        parts.append("farm land sale")
    parts.append("farm building sale")


def farm_structure(kind, cost, proceeds, expenses=0, **options):
    return farm_building(cost, proceeds, expenses, **options) | {"structure": kind}


def sample_farm_structures(inputs, parts, index, *, paired=False):
    parcels = inputs.get("farmLandSales") or ()
    links = [i for i, parcel in enumerate(parcels, 1) if parcel["use"] == "farm"]
    profile = index % 13
    if not links or not inputs.get("farming") or profile >= 9:
        return
    machinery = inputs.get("farmCca") or {}
    equipment = inputs.get("businessCca") or {}
    vehicle = (inputs.get("businessVehicle") or {}).get("cca") or {}
    classes = list(machinery.get("classes") or ())
    number = "8" if profile in (2, 4, 7, 8) and not any(row["class"] == "8" for row in equipment.get("classes", ())) else "6"
    kinds = ("silo", "wellEquipment") if number == "8" else ("fence", "dugout", "dike", "lagoon", "irrigationPond", "waterTower")
    kind = kinds[(index // 13) % len(kinds)]
    days = machinery.get("days", equipment.get("days", vehicle.get("days", 365)))
    row_index = next((i for i, row in enumerate(classes) if row["class"] == number), len(classes))
    cost = (75007 + index % 70001) * (1 if paired else 9)
    year = max(1972, inputs["birthYear"] + 1, 2013)
    added = cost if profile == 4 else 0
    sale = farm_structure(kind, cost, cost + 2103 if profile % 3 == 1 else cost // 2, 901,
        link=links[-1 if profile % 2 else 0], year=2025 if added else year,
        qualified="yes" if not added and profile % 3 == 1 and inputs.get("capitalGainsDeduction") else "no")
    if row_index == len(classes):
        row = farm_building_class(number, cost // 2 if not added else 0, [sale], additions=added, retained=profile % 2 == 1)
        classes.append(row)
    else:
        row = classes[row_index]
        updated = row | {"dispositions": [*row["dispositions"], sale], "claim": None,
                         **amounts(additions=money(row, "additions") + added)}
        if row.get("classCapitalCost") is not None:
            updated.update(amounts(classCapitalCost=money(row, "classCapitalCost") + cost))
        classes[row_index] = updated
    inputs["farmCca"] = cca_entry(*classes, days=days)
    parts.append("farm structure sale")


def farm_structure_worked_cases():
    base = {"birthYear": 1980, "birthMonth": 6, "farming": farm({"9371": 7500000})}
    parts = ["farming", "farm land sale", "farm structure sale"]
    for linked_gain in (0, 400000):
        for delta in (-1, 0, 1):
            price = 3000000 + delta
            moved = min(linked_gain, positive(-delta))
            terminal = 5000000 - (price + moved - 100000 + 700000)
            # The fence raises the denominator from $60,000 to $100,000.
            # The only amount eligible to move comes from the yard in row 2.
            expectations = {
                ("T2042", "Area E"): {9928: 5000000 - terminal},
                ("T2042", "Area A, Class 6"): {5: 5000000 - terminal, 7: terminal, 21: 0, 22: 0},
                ("T2042", "Area F"): {9924: 19000000 + linked_gain - moved},
                ("T2042", ""): {9790: terminal},
                ("Schedule 3", ""): {10999: 14000000, 11000: 3800000,
                                      13599: 5750000 + linked_gain + price, 13800: linked_gain - moved},
                ("T1", ""): {14100: 7500000 - terminal, 25400: 1900000},
            }
            if delta < 0:
                expectations["T2042", "Calculation A, Class 6"] = {
                    2: 5000000 + linked_gain, 9: 3000000, 13: price + moved, 16: 5000000 + linked_gain - moved,
                }
            yield f"Class 6 fence in the barn share, yard gain {linked_gain}, price change {delta:+d} cent", base | {
                "farmLandSales": [farm_land_parcel(3800000, use="farm", basis=10000000, outlays=200000),
                                  farm_land_parcel(linked_gain, use="farm", qualified="no", basis=5000000, outlays=0)],
                "capitalGainsDeduction": farm_land_claim(),
                "farmCca": cca_entry(farm_building_class("6", 5000000, [
                    farm_structure("fence", 4000000, 750000, 50000, link=2),
                    farm_building(6000000, price, 100000, link=2)])),
            }, parts + ["farm building sale"], expectations
    for agri in (False, True):
        form = "T1175" if agri else "T2042"
        summary = "T1163" if agri else "T2042"
        # Shed share $24,000. Only that item's $2,000 increase moves.
        # Three CCA caps round individually on T1175, then enter the same pool.
        area_d, area_e, opening = (800100, 3864000, 6000000) if agri else (800052, 3864001, 6000000)
        additions = 300000
        ucc = opening + additions - area_d - area_e
        first_year = 0
        claim = (100 * times(ucc, 20, 10000)) if agri else times(ucc, 20)
        original_cost = 15750000  # $63,000 × $60,000 / $157,500 = $24,000.
        yield f"Class 8 building, silo and auger in one continuing pool on {form}", base | {
            "farming": agri_farm({"9950": 7500000}) if agri else base["farming"],
            "farmLandSales": [farm_land_parcel(500000, use="farm", qualified="no", basis=3000000, outlays=0)],
            "farmCca": cca_entry(farm_building_class("8", 6000000, [
                amounts(capitalCost=800052, proceeds=1100052, sellingExpenses=10000),
                farm_structure("silo", 2500000, 1554001, 80000),
                farm_structure("building", 6000000, 2200000, 10000)],
                additions=additions, retained=True, pool_cost=original_cost)),
        }, parts + ["farm building sale", "equipment sale"], {
            (form, "Calculation A, Class 8"): {9: 2400000, 13: 2400000, 16: 3300000},
            (form, "Area B"): {9925: additions}, (form, "Area D"): {9926: area_d},
            (form, "Area E"): {9928: area_e}, (form, "Area F"): {9924: 3300000},
            (form, "Area A, Class 8"): {5: area_d + area_e, 7: ucc, 17: first_year, 21: claim, 22: ucc - claim},
            (summary, ""): {9936: claim},
            ("Schedule 3", ""): {13599: 8354053, 13800: 590000},
            ("T1", ""): {14100: 7500000 - claim, 12700: 295000},
        }


def farm_structure_boundaries():
    parts = ["farming", "farm land sale", "farm structure sale"]
    base = {"birthYear": 1980, "birthMonth": 6, "farming": farm({"9371": 7500000}),
            "farmLandSales": [farm_land_parcel(4000000, use="farm")]}
    for number, kinds in (("6", ("fence", "dugout", "dike", "lagoon", "irrigationPond", "waterTower")),
                          ("8", ("silo", "wellEquipment"))):
        for i, kind in enumerate(kinds):
            for retained in (False, True):
                added = 500003 if i % 2 else 0
                sale = farm_structure(kind, 500003, 550050 if i % 3 else 280003, 10001,
                                      year=2025 if added else 2013, qualified="yes" if not added else "no")
                row = farm_building_class(number, 640002 if not added else 0, [sale], additions=added, retained=retained)
                inputs = base | {"farmCca": cca_entry(row, days=365 if retained else 245),
                                 "capitalGainsDeduction": farm_land_claim()}
                if retained:
                    inputs["farming"] = agri_farm({"9950": 7500000})
                yield f"Class {number} {kind}, retained {retained}", inputs, parts
    for cost, price in ((0, 0), (2400000, 0), (2400000, 67000001)):
        # A wholly depreciated structure has a cost even when the proceeds
        # or class balance are zero. The high gain exercises T691 line 87.
        row = farm_building_class("8", 0, [farm_structure("silo", cost, price, qualified="yes")], claim=0)
        inputs = base | {"farmCca": cca_entry(row), "capitalGainsDeduction": farm_land_claim(),
                        "t5013Slips": [t5013_slip(**amounts(box104=850003, box151=135001))], "t5013Conditions": True}
        yield f"Silo cost {cost} and proceeds {price}, T5013", inputs, parts + ["T5013", "minimum tax"]
    yield "Terminal structure loss with a job and qualified land", base | {
        "farming": farm({"9371": 560000}, {"9664": 500000}, stock=farm_stock(), loss_type="main"),
        "farmCca": cca_entry(farm_building_class("6", 680003, [farm_structure("dugout", 900000, 87003, 3301)])),
        "capitalGainsDeduction": farm_land_claim(), "t4Slips": [t4(4400000)],
    }, parts + ["farm loss", "employment"]


def farm_building_boundaries():
    base = {"birthYear": 1958, "birthMonth": 6, "farming": farm({"9371": 4500000})}
    parts = ["farming", "farm land sale", "farm building sale"]
    for number in ("1", "3", "6"):
        for retained in (False, True):
            for additions in (0, 225003):
                ucc = 1200000
                row = farm_building_class(number, ucc, [farm_building(2000000, 600001, 19501)],
                    additions=additions, retained=retained, pool_cost=4000000 if retained else None)
                inputs = base | {"farmCca": cca_entry(row, days=289 if additions else 365),
                    "farmLandSales": [farm_land_parcel(180001, qualified="no", use="farm", outlays=0)]}
                if retained:
                    inputs["farming"] = agri_farm({"9950": 4500000})
                yield f"Class {number} building, retained {retained}, additions {additions}", inputs, parts
    for fees in (0, 1000):
        for delta in (-1, 0, 1):
            for field in ("land gain", "building price"):
                land_gain = delta if field == "land gain" else 2001
                price = 8000 if field == "land gain" else 10000 + delta
                inputs = base | {"farmCca": cca_entry(farm_building_class("1", 10000, [
                    farm_building(20000, price, fees)])),
                    "farmLandSales": [farm_land_parcel(land_gain, qualified="no", use="farm", basis=100000, outlays=0)]}
                yield f"Farm Calculation A {field} {delta:+d}, selling costs {fees}", inputs, parts
    for land_gain in (0, 1):
        row = farm_building_class("6", 3600000, [farm_building(1600000, 1000000), farm_building(2400000, 1700000)])
        yield f"Two buildings on one parcel, land gain {land_gain} cents", base | {"farmCca": cca_entry(row),
            "farmLandSales": [farm_land_parcel(land_gain, qualified="no", use="farm", outlays=0)]}, parts
    for price in (499999, 500000):
        row = farm_building_class("3", 450000, [farm_building(500000, price)], retained=True, pool_cost=600000)
        yield f"Continuing pool supplies class cost and building price is {price} cents", base | {
            "farmCca": cca_entry(row), "farmLandSales": [farm_land_parcel(1000, qualified="no", use="farm")]}, parts
    plot = farm_land_parcel(1000, qualified="no", use="farm")
    building = farm_building(500000, 600000)
    for label, row, parcel, confirmed in (
        ("linked parcel unconfirmed", farm_building_class("6", 100000, [building]), plot | {"meetsConditions": False}, True),
        ("building conditions unconfirmed", farm_building_class("6", 100000, [building]), plot, False),
        ("linked Class 8 structure", farm_building_class("8", 100000, [building]), plot, True),
        ("qualification unsure", farm_building_class("6", 100000, [building | {"qualified": "unsure"}]), plot, True),
        ("before 1972", farm_building_class("6", 100000, [building | {"yearAcquired": 1971}]), plot, True),
        ("costs exceed adjusted price", farm_building_class("6", 100000, [farm_building(500000, 600000, 600001)]), plot, True),
        ("2025 purchase and sale", farm_building_class("6", 0, [building | {"yearAcquired": 2025}], additions=500000), plot, True),
        ("inactive building entry", farm_building_class("6", 0, [farm_building(0, 0, qualified="unsure")], claim=0), plot, False),
    ):
        yield f"Farm building scope: {label}", base | {"farmCca": cca_entry(row, confirmed=confirmed),
            "farmLandSales": [parcel]}, parts
    for retained in (False, True):
        empty = farm_cca_class("6", claim=0, retained=retained)
        yield f"Empty Class 6 with property left {retained}", base | {"farmCca": cca_entry(empty)}, parts
    for use_farm_program in (False, True):
        buildings = farm_building_class("3", 560005, [farm_building(670001, 450001, 20001),
            farm_building(480001, 490001, 30703, link=2)], retained=True, pool_cost=1430003)
        machine = farm_cca_class("8", 420003, 150004, sales=((490000, 580006, 17004),))
        inputs = base | {"farmCca": cca_entry(buildings, machine),
            "farmLandSales": [farm_land_parcel(520001, qualified="no", use="farm"),
                              farm_land_parcel(-47002, qualified="no", use="farm")],
            "t5013Slips": [t5013_slip(**amounts(box104=870007, box151=70001))], "t5013Conditions": True,
            "t4aOas": oas(875002), "t4Slips": [t4(5000001)]}
        if use_farm_program:
            inputs["farming"] = agri_farm({"9950": 4500000})
        yield f"Two parcels, farm equipment, T5013, OAS and farm program {use_farm_program}", inputs, parts + ["T5013", "OAS"]
        yield f"Separate T2125 and farm building sale, farm program {use_farm_program}", inputs | {
            "selfEmployment": business(400000)}, parts + ["self-employment"]
    for delta in (-1, 0, 1):
        for limit in ("annual", "cumulative", "lifetime", "qualified gain"):
            building_gain = 140000003 if limit == "lifetime" else 20000000
            history = (farm_land_history(investmentExpenses="30000.00") if limit == "cumulative" else None)
            claim = {"annual": 8000000, "cumulative": 7000000, "lifetime": 62500000, "qualified gain": 10000000}[limit]
            building = farm_building(5000000, 5000000 + building_gain, qualified="yes")
            inputs = base | {"farmCca": cca_entry(farm_building_class("3", 4000000, [building])),
                "farmLandSales": [farm_land_parcel(0, qualified="no", use="farm", outlays=0)],
                "capitalGainsDeduction": farm_land_claim(claim + delta, history)}
            if limit == "annual":
                inputs["netCapitalLosses"] = net_capital_loss(3000000, 2000000)
            yield f"Qualified building {limit} limit {delta:+d} cent", inputs, parts
    yield "Farm building sale with a job and current restricted farm loss", base | {
        "t4Slips": [t4(4500000)], "farming": farm({"9371": 500003}, {"9664": 570001}, stock=farm_stock(),
                                                 loss_type="restricted"),
        "farmLandSales": [farm_land_parcel(-123004, qualified="no", use="farm", outlays=0)],
        "farmCca": cca_entry(farm_building_class("6", 450001, [farm_building(600001, 250003)])),
    }, parts + ["farm loss", "employment"]
    high_gain = {
        "farmLandSales": [farm_land_parcel(120000003, qualified="no", use="farm", outlays=0)],
        "farmCca": cca_entry(farm_building_class("1", 800001, [farm_building(900001, 980003)])),
    }
    yield "Farm building and unidentified T5013 box 040 on gross-only rent", base | high_gain | {
        "t5013Conditions": True, "t5013Slips": [t5013_slip(**amounts(box040=10003, box117=200001))],
    }, parts + ["T5013", "minimum tax"]


def farm_building_worked_cases():
    parts = ["farming", "farm building sale"]
    base = {"birthYear": 1980, "birthMonth": 6, "farming": farm({"9371": 800000})}
    for delta in (-1, 0, 1):
        moved = positive(delta)
        price = 8000 + moved
        net = price - 1000
        yield f"Worked Calculation A land gain {delta:+d} cent", base | {
            "farmLandSales": [farm_land_parcel(delta, qualified="no", use="farm", basis=100000, outlays=0)],
            "farmCca": cca_entry(farm_building_class("3", 10000, [farm_building(20000, 8000, 1000)])),
        }, parts, {
            ("T2042", "Calculation A, Class 3"): {9: 10000, 13: price, 16: 100000 + min(0, delta)},
            ("T2042", "Area E"): {9928: net}, ("T2042", "Area A, Class 3"): {5: net, 7: 10000 - net},
            ("T2042", ""): {9790: 10000 - net},
            ("Schedule 3", ""): {13599: 108000 + delta, 13800: min(0, delta)},
            ("T1", ""): {14100: 790000 + net},
        }
    for loss in (8499, 8500, 8501):
        yield f"T1A with farm building, land and treaty deductions, and a T5013 loss {loss}", base | {
            "farming": farm(), "farmLandSales": [farm_land_parcel(10000, use="farm", outlays=0)],
            "farmCca": cca_entry(farm_building_class("6", 5000, [farm_building(5000, 5000)])),
            "capitalGainsDeduction": farm_land_claim(history=farm_land_history(investmentIncome="100.00")),
            "foreignPensions": [social_security(10000)], "t5013Conditions": True,
            "t5013Slips": [t5013_slip(**amounts(box104=-loss, box105=loss, box106=loss))],
        }, parts + ["foreign pension", "T5013"], {("T1", ""): {14100: 0, 12200: -loss, 25400: 5000, 25600: 1500,
                                                                25700: 6500, 26000: 8500 - loss}} if loss <= 8500 else "farm land loss carry"
    # Folio S3-F4-C1 paragraph 1.93 isolates the land the building needs.
    # The excess acreage is first in the list and never affects Calculation A.
    for form, farm_income, summary_form, loss_row in (
        ("T2042", farm({"9371": 7500000}), "T2042", 9790),
        ("T1175", agri_farm({"9950": 7500000}), "T1163", 9896),
    ):
        for linked_gain in (0, 200000):
            deemed_building = 3000000 + linked_gain
            capped = deemed_building - 50000
            terminal = 3600000 - capped
            yield f"{form} split quarter, necessary land gain {linked_gain} cents", base | {
                "farming": farm_income,
                "farmLandSales": [farm_land_parcel(9500000, use="farm", basis=12000000, outlays=500000),
                    farm_land_parcel(linked_gain, use="farm", basis=1500000, outlays=0)],
                "farmCca": cca_entry(farm_building_class("6", 3600000, [farm_building(7000000, 3000000, 50000, link=2, year=2024)])),
                "capitalGainsDeduction": farm_land_claim(),
            }, parts, {
                (form, "Calculation A, Class 6"): {2: 1500000 + linked_gain, 4: 1500000, 13: deemed_building, 16: 1500000},
                (form, "Area E"): {9928: capped}, (form, "Area F"): {9924: 23500000},
                (summary_form, ""): {loss_row: terminal},
                ("Schedule 3", ""): {10999: 23500000, 11000: 9500000, 13599: deemed_building, 13800: 0},
                ("T1", ""): {12700: 4750000, 14100: 7500000 - terminal, 25400: 4750000},
            }


def sample_farm_land(inputs, parts, index, *, paired=False):
    profile = index % 13
    if profile >= 8 or inputs["birthYear"] >= 2006:
        return
    gain = (1, 790011, 4500021, 140000003)[index // 13 % 4]
    qualified = profile not in (3, 7)
    use = "farm" if inputs.get("farming") else "rental" if inputs.get("rentalIncome") else "other"
    year = max(1972, inputs["birthYear"] + 1, 2020 - index % 11)
    parcels = [farm_land_parcel(gain, qualified="yes" if qualified else "no", use=use, year=year)]
    if profile in (1, 5):
        parcels.append(farm_land_parcel(550001, qualified="no", use=use, year=year))
    if profile == 6:
        parcels.append(farm_land_parcel(-min(190001, gain // 3), use=use, year=year))
    inputs["farmLandSales"] = parcels
    if qualified:
        abil = inputs.get("businessInvestmentLoss") or {}
        previous = money(abil, "priorDeductions")
        if previous % 2:
            # The same earlier deduction is dollars on T657 and twice
            # that amount on T1436, without earlier adjustments.
            previous += 1
            abil["priorDeductions"] = dollars(previous)
        history = None
        if previous or profile in (1, 2, 5):
            history = farm_land_history(
                deductions=dollars(previous // 2),
                gains2002To2024=dollars(previous + index % 700003),
                gains2001=None if profile == 2 else dollars(30001),
                investmentExpenses=dollars(17501 + index % 50021),
                investmentIncome=None if profile == 5 else dollars(25009),
            )
        inputs["capitalGainsDeduction"] = farm_land_claim(
            0 if profile == 4 or paired and profile == 5 else None, history)
    parts.append("farm land sale")


def farm_land_boundaries():
    parts = ["farm land sale"]
    base = edge_seed(4000000) | {"birthYear": 1958, "t5Slips": [dividends(0, 0, 170000)]}
    qualified = farm_land_parcel(20000000)
    def claiming(gain, claimed=None, history=None):
        return base | {"farmLandSales": [farm_land_parcel(gain)], "capitalGainsDeduction": farm_land_claim(claimed, history)}

    for cents_off in (-1, 0, 1):
        for limit, inputs in (
            ("annual", claiming(20000000, 8000000 + cents_off) | {
                "netCapitalLosses": net_capital_loss(3000000, 2000000)}),
            ("cumulative", claiming(20000000, 7000000 + cents_off,
                farm_land_history(investmentExpenses="31700.00"))),
            ("lifetime", claiming(140000000, 62500000 + cents_off)),
            ("1985 loss", claiming(20000000, history=farm_land_history(loss1985=dollars(200000 + cents_off)))),
            ("earlier lifetime deduction", claiming(20000000, history=farm_land_history(
                deductions=dollars(62500000 + cents_off), gains2002To2024="650000.00"))),
            ("net qualified capital gain", claiming(cents_off)),
            ("total Schedule 3 gain", claiming(20000000) | {
                "farmLandSales": [qualified, farm_land_parcel(-20000000 + 2 * cents_off,
                                                             qualified="no", basis=30000000)]}),
        ):
            yield f"Farmland {limit} {cents_off:+d} cent", inputs, parts

    for income in (None, "0.00", "10000.00"):
        for historical_gain in (None, "0.00", "65000.00"):
            history = farm_land_history(investmentExpenses="10000.00", investmentIncome=income,
                                       gains1994=historical_gain, gains2002To2024="7000.00", netCapitalLosses="3000.00",
                                       businessInvestmentLosses="2000.00", deductions="9000.00")
            yield f"T657 earlier income {income}, prior gain {historical_gain}", claiming(20000000, history=history), parts
    for gain in (0, 1, 101, 100001):
        # Full other-source gains remain taxable while trust gains are
        # removed from T657 row 8 and from T936 Chart A row 14.
        mixed = claiming(20000000, history=farm_land_history(deductions="50.00", gains2002To2024="150.00"))
        mixed.update(t3Slips=[trust_slip(gain=gain, income=70011)], t3Conditions=True,
                     capitalGains=share_sale(2200001), netCapitalLosses=net_capital_loss(1100000, 1099999),
                     businessInvestmentLoss=investment_loss(1200003, 10000, 0),
                     investmentExpenses=confirmation(carryingCharges=150003, interestExpenses=220001, otherExpenses=0),
                     rentalIncome=rental(100000, interestAndBankCharges=175000))
        yield f"Farmland Chart A with T3 gains {gain} cents, 21700 and 25300", mixed, parts + ["T3", "rental"]
    for conditions, field, answer in ((True, "use", "unsure"), (True, "qualified", "unsure"),
                                      (False, "qualified", "yes"), (True, "yearAcquired", 1971)):
        parcel = qualified | {field: answer, "meetsConditions": conditions}
        yield f"Farmland scope: {field} {answer}, confirmed {conditions}", base | {"farmLandSales": [parcel],
            "capitalGainsDeduction": farm_land_claim()}, parts
    for chosen in (None, 0):
        yield f"Farmland history unknown with claim {chosen}", base | {"farmLandSales": [qualified],
            "capitalGainsDeduction": farm_land_claim(chosen, "unsure")}, parts
    yield "Farmland net gain without a deduction entry", base | {"farmLandSales": [qualified]}, parts
    for loss in (8499, 8500, 8501):
        # Prior investment income covers the CNIL from the rental loss.
        # The year's gross pension and land gains leave $150 before rent.
        # T1A B requires both the $15 treaty relief and the $50 farm claim.
        yield f"T1A with both 25400 and 25600, rental loss {loss} cents", {
            "birthYear": 1980, "birthMonth": 4, "foreignPensions": [social_security(10000)],
            "farmLandSales": [farm_land_parcel(10000)],
            "capitalGainsDeduction": farm_land_claim(history=farm_land_history(investmentIncome="100.00")),
            "rentalIncome": rental(0, repairs=loss),
        }, parts + ["foreign pension", "rental"]
    for gain in (125000000, 125000001):
        yield f"T691 row 87 with pension treaty and land gain {gain}", claiming(gain) | {
            "foreignPensions": [social_security(1010001)], "t4aOas": oas(800001),
            "t5Slips": [dividends(300003, 400005, 40000001)]}, parts + ["foreign pension", "minimum tax"]


def farm_land_worked_cases():
    """Exact cent witnesses worked from the forms before comparison."""
    base = {"birthYear": 1980, "birthMonth": 6}
    parts = ["farm land sale"]
    # $20,000 qualified + $5,000 shares + $1,000 trust gives $13,000 taxable.
    # Chart A removes $10,000 qualified then $500 trust from investment income.
    mixed = base | {
        "farmLandSales": [farm_land_parcel(2000000)], "capitalGains": share_sale(500000),
        "t4Slips": [t4(4000000, taxable_cpp=False, premiums=False)],
        "t5Slips": [dividends(0, 0, 25000)], "t3Slips": [trust_slip(gain=100000, income=10000)],
        "t3Conditions": True, "agriInvest": amounts(fund2=8000),
        "rentalIncome": rental(0, repairs=40000),
        "investmentExpenses": confirmation(carryingCharges=0, interestExpenses=100000, otherExpenses=0),
        "netCapitalLosses": net_capital_loss(300000, 200000), "businessInvestmentLoss": investment_loss(100000),
    }
    history = farm_land_history(investmentExpenses="700.00", investmentIncome="200.00",
        gains2002To2024="500.00", loss1985="100.00", netCapitalLosses="50.00", businessInvestmentLosses="25.00")
    for unknown in (False, True):
        if unknown:
            history = history | {"investmentIncome": None, "gains2002To2024": None, "gains1994": None}
        cnil = 117000 if unknown else 97000
        cumulative = 815500 if unknown else 885500
        rows = {
            ("Schedule 3", ""): {11000: 2000000, 17600: 100000, 19900: 1300000},
            ("T936", "Chart A"): {1: 1300000, 5: 2000000, 11: 1000000, 14: 300000,
                                  68140: 100000, 16: 0, 68150: 100000, 19: 50000, 20: 250000},
            ("T936", "Part 1"): {1: 100000, 2: 40000, 7: 200000, "A": 340000},
            ("T936", "Part 2"): {8: 25000, 68100: 18000, 13: 250000, "B": 293000},
            ("T936", "Part 3"): {14: 340000, 15: 70000, 16: 410000, 18: 410000,
                                  19: 293000, 20: None if unknown else 20000,
                                  21: 293000 if unknown else 313000, "C": cnil},
            ("T657", "Step 1"): {5: 1000000, 8: 1300000, 9: 50000, 10: 1250000, 13: 1000000,
                                14: 200000, 15: 300000, 16: 0, 17: 50000, 19: 50000, 20: 50000, 21: 950000},
            ("T657", "Step 2"): {3: None if unknown else 0, 8: 1000000 if unknown else 1050000,
                                10: 10000, 13: 2500, 14: 5000, 15: 50000, 16: cnil, 19: cumulative},
            ("T657", "Chart 2025 Part 2"): {"P": 1000000, "Q": cumulative},
            ("T1", ""): {25400: cumulative, 25700: cumulative + 200000},
        }
        yield f"Worked T936 and T657 with earlier amounts unknown {unknown}", mixed | {
            "capitalGainsDeduction": farm_land_claim(history=history)}, parts + ["rental", "T3"], rows

    prior = farm_land_history(deductions="260000.00", gains2002To2024="400000.00")
    for chosen, carry in ((None, 36500000), (36499999, 36499999), (36500000, 36500000)):
        rows = {
            ("T657", "Step 1"): {13: 53000000, 21: 53000000},
            ("T657", "Step 2"): {9: 93000000, 17: 26000000, 19: 67000000},
            ("T657", "Chart 2"): {18: 26000000, 19: 26000000},
            ("T657", "Chart 2025 Part 2"): {"A": 62500000, "E": 36500000, "M": 53000000,
                                         "P": 36500000, "Q": 36500000},
            ("T1", ""): {25400: carry},
        }
        yield f"Worked Chart 2 and Chart 2025 with chosen claim {chosen}", base | {
            "t5Slips": [dividends(0, 0, 40000000)], "farmLandSales": [farm_land_parcel(106000000)],
            "capitalGainsDeduction": farm_land_claim(chosen, prior)}, parts, rows

    # Part 1 row 87 subtracts 40% of the deduction from the income
    # already adjusted to 100% of the gain.
    # The treaty pension enters row 1 net of the $15.02 Canadian deduction.
    for pension in (False, True):
        inputs = base | {"t5Slips": [dividends(0, 0, 40000000)],
                         "farmLandSales": [farm_land_parcel(125000000)], "capitalGainsDeduction": farm_land_claim()}
        if pension:
            inputs["foreignPensions"] = [social_security(10010)]
        increase = 8508 if pension else 0
        minimum_tax = 12136645 if pension else 12135518
        rows = {
            ("T691", "Part 1"): {1: 40000000 + increase, 17: 0, 23: 62500000, 83: 102500000 + increase,
                                87: 25000000, 88: 25000000, 92: 25000000, 93: 77500000 + increase,
                                95: 59711800 + increase, 97: 12242663 if pension else 12240919,
                                98: 106018 if pension else 105401, 103: minimum_tax},
            ("T691", "Part 5"): {11: 1668549 if pension else 1668996},
            ("T1", ""): {25400: 62500000, 25600: 1502 if pension else None,
                         25700: 62501502 if pension else 62500000, 26000: 40000000 + increase, 41700: minimum_tax},
            ("SK428", ""): {68: 834275 if pension else 834498},
        }
        yield f"Worked T691 row 87 and final tax with treaty pension {pension}", inputs, parts + ["minimum tax"], rows


def farm_land_variants():
    base = edge_seed(3500001) | {"birthYear": 1960, "foreignPensions": [social_security(1500003)],
            "farmLandSales": [farm_land_parcel(305003, use="rental"), farm_land_parcel(-42007, use="rental"),
                              farm_land_parcel(187005, qualified="no")],
            "capitalGainsDeduction": farm_land_claim()}
    yield "Farm parcel order leaves worksheet totals unchanged", base, {
        "farm land order": base | {"farmLandSales": list(reversed(base["farmLandSales"]))},
    }


def foreign_pension_boundaries():
    parts = ["foreign pension"]
    base = {"birthYear": 1961, "birthMonth": 6}
    for long_term, payments in ((False, (3,)), (False, (1, 9)), (True, (1,)), (True, (1, 1))):
        yield f"Annual Social Security {long_term}, payments {payments}", base | {
            "foreignPensions": [social_security(amount, long_term) for amount in payments]}, parts

    for birth_year in (1960, 1961):
        for taxable in (0, 1, 99999, 100000, 100001, 199999, 200000, 200001):
            yield f"D1 pension amount born {birth_year}, taxable {taxable}", base | {
                "birthYear": birth_year, "foreignPensions": [overseas_pension("DEU", 350000, 350000 - taxable)]}, parts
    yield "Foreign pension deduction exceeds net income", base | {
        "foreignPensions": [overseas_pension("GBR", 100000, 100000)],
        "rrsp": {"unusedContributions": "1.00", "deductionLimit": "1.00",
                 "contributionsMar4ToDec31of2025": "0.00", "contributionsJan1ToMar2of2026": "0.00"},
        "minimumTaxCarryover": amt_carryover(100)}, parts

    foreign = base | {"foreignIncomeConditions": True, "foreignTaxConditions": True,
                      "t5Slips": [foreign_position("USA", income=200003, tax=10000, slip=True)]}
    for tax in (10000, 10001):
        mixed = foreign | {"foreignIncome": [foreign_position("GBR", income=500003, tax=tax, interest=True)]}
        for source_exempt in (False, True, None):
            pensions = [social_security(450005), overseas_pension("GBR", 1450000, 299999,
                                                                 source_exempt=source_exempt),
                        overseas_pension("FRA", 1500005, 0, source_exempt=None)]
            yield f"Pension T2209 income, tax {10000 + tax}, source-exempt {source_exempt}", mixed | {
                "foreignPensions": pensions}, parts + ["foreign income"]
            if source_exempt is not None:
                yield f"Pension T691 Part 4, tax {10000 + tax}, source-exempt {source_exempt}", mixed | {
                    "foreignPensions": pensions, "capitalGains": share_sale(85000003)}, parts + ["foreign income", "minimum tax"]
    missing = overseas_pension("GBR", 100000)
    del missing["sourceExempt"]
    taxed = foreign | {"foreignIncome": [foreign_position("GBR", income=200001, tax=15001)]}
    yield "Missing pension source answer with matching investment tax", taxed | {"foreignPensions": [missing]}, parts
    yield "Tax-credit pension being split needs an allocation", taxed | {
        "foreignPensions": [overseas_pension("GBR", 100000)], "maritalStatus": "married",
        "partner": partner(450000), "pensionSplit": split_transferring(1, 12)}, parts
    yield "Tax-credit pension while receiving a domestic split", taxed | {
        "foreignPensions": [overseas_pension("GBR", 100000)], "maritalStatus": "married",
        "partner": partner(450000), "pensionSplit": split_receiving(20100, 100)}, parts

    for title, payments in (
        ("uncertain U.S. history", [social_security(200001, None)]),
        ("inconsistent U.S. history", [social_security(50), social_security(50, True)]),
        ("unknown Canadian exemption", [overseas_pension("GBR", 103, None)]),
        ("exemption one cent above gross", [overseas_pension("GBR", 103, 104)]),
        ("conditions unconfirmed", [social_security(50) | {"meetsConditions": False}]),
    ):
        yield title, base | {"foreignPensions": payments}, parts
    for claim in (False, True):
        yield f"Pension with partner RDSP repayment, spouse claim {claim}", edge_seed(1000000) | {
            "foreignPensions": [social_security(10000)], "maritalStatus": "married",
            "partner": partner(0, claim=claim) | amounts(rdspRepayment=1),
            "questions": {"otherPersonSplitIncome": True},
            "canadaWorkersBenefit": worker() | {"partner": cwb_partner(0)},
        }, parts + ["partner", "RDSP", "couple CWB"]
    yield "Pension with no own work and a T1206 Saskatchewan spouse claim", base | {
        "foreignPensions": [social_security(10000)], "maritalStatus": "married",
        "partner": partner(1612901), "questions": {"otherPersonSplitIncome": True},
        "canadaWorkersBenefit": worker() | {"partner": cwb_partner(10000)},
    }, parts + ["partner", "couple CWB"]
    yield "Pension with partner RDSP repayment and unresolved T691 row 41", edge_seed(1500000) | {
        "foreignPensions": [social_security(10000)], "maritalStatus": "married",
        "partner": partner(0, claim=False) | amounts(rdspRepayment=1), "medicalExpenses": medical_claim(500000),
        "nonCapitalLosses": non_capital_loss(10000, 10000, rental_or_resource=None),
        "minimumTaxCarryover": amt_carryover(100),
    }, parts + ["partner", "RDSP", "minimum tax carryover"]
    for loss in (8499, 8500, 8501):
        yield f"T1A Part 2 pension treaty relief and rental loss {loss}", base | {
            "foreignPensions": [social_security(10000)], "rentalIncome": rental(0, repairs=loss)}, parts + ["rental"]
    yield "T1A prior capital loss with current rental loss and treaty relief", base | {
        "foreignPensions": [social_security(10000)], "rentalIncome": rental(0, repairs=8501),
        "t5Slips": [dividends(0, 0, 0, gain=2000)], "netCapitalLosses": net_capital_loss(1000, 1000),
    }, parts + ["rental", "net capital losses"]


def foreign_pension_tax_boundaries():
    parts = ["foreign pension", "foreign pension withholding"]
    base = edge_seed(6500000)
    german = taxed_pension("DEU", 1000000, 325000, 250000, 100000)
    for first in (0, 12000, 12001):
        pensions = [taxed_pension("DEU", 1100000, 125000, first),
                    taxed_pension("NOR", 800000, 81000, 8000), overseas_pension("CHE", 220000)]
        yield f"Pension countries after refunds, tax {first + 8000}", base | {"foreignPensions": pensions}, parts
    for eligible in (149999, 150000, 150001):
        pension = taxed_pension("USA", 1000000, 200000, eligible, 200000)
        yield f"US regular pension gross treaty ceiling {eligible}", base | {"foreignPensions": [pension]}, parts

    exempt = taxed_pension("DEU", 1200000, 70000, 0, 1200000)
    us_social = social_security(1200000) | {"taxPaid": "1200.00", "taxConditions": True}
    same_country = {"foreignIncomeConditions": True, "foreignTaxConditions": True,
                    "foreignIncome": [foreign_position("USA", income=120003, tax=15001)]}
    yield "Exempt pension and withheld Social Security still have zero pension tax", base | same_country | {
        "foreignPensions": [exempt, us_social]}, parts
    yield "Social Security regional tax still stops", base | {
        "foreignPensions": [us_social | {"taxConditions": False}]}, parts
    for title, overrides, omissions in (
        ("withholding fully refunded", {"eligibleTax": "0.00"}, ()),
        ("eligible amount unsure", {"eligibleTax": None}, ()),
        ("source exemption unsure", {"sourceExempt": None}, ()),
        ("unsupported pension kind or treatment", {"meetsConditions": False}, ()),
        ("unconfirmed eligible pension tax", {"taxConditions": False}, ()),
        ("unconfirmed treaty-exempt source pension tax", {"sourceExempt": True, "eligibleTax": "0.00", "taxConditions": False}, ()),
        ("missing eligible amount", {}, ("eligibleTax",)),
        ("missing tax conditions", {}, ("taxConditions",)),
        ("missing pension source tax answer", {}, ("sourceExempt",)),
        ("eligible tax higher than paid", {"eligibleTax": "3250.01"}, ()),
        ("tax recorded on zero pension", {"amount": "0.00", "exemptAmount": "0.00"}, ()),
        ("only withholding recorded on zero pension", {"amount": "0.00", "exemptAmount": "0.00"}, ("eligibleTax",)),
        ("only eligible tax recorded on zero pension", {"amount": "0.00", "exemptAmount": "0.00"}, ("taxPaid",)),
    ):
        pension = {key: value for key, value in (german | overrides).items() if key not in omissions}
        yield title, base | {"foreignPensions": [pension]}, parts

    country = "DEU"
    investments = {
        "foreignIncomeConditions": True, "foreignTaxConditions": True, "t3Conditions": True, "t5013Conditions": True,
        "t3Slips": [trust_slip(foreign=400001, tax=45001, country=country),
                    trust_slip(foreign=100001, country=country, treatyExempt=True)],
        "t5Slips": [foreign_position(country, income=200001, tax=51001, slip=True)],
        "t5013Slips": [t5013_slip(foreign=[t5013_foreign(country, 300003, 36001)])],
        "foreignIncome": [foreign_position(country, income=500001, tax=75001),
                          foreign_position(country, income=90001, tax=0, interest=True, exempt=False)],
    }
    for gain in (0, 85000003):
        yield f"One country pension plus T3, T5, T5013 and direct amounts, gain {gain}", base | investments | {
            "foreignPensions": [german, overseas_pension(country, 300001, source_exempt=True)],
            "capitalGains": share_sale(gain) if gain else None}, parts + ["T3", "T5013", "foreign income"]
    for answer in (False, True, None):
        yield f"Untaxed T3 in new pension credit country, exemption {answer}", base | {
            "foreignPensions": [german], "t3Conditions": True,
            "t3Slips": [trust_slip(foreign=340001, country=country, **(
                {} if answer is None else {"treatyExempt": answer}))]}, parts + ["T3"]
    yield "Zero eligible pension tax needs no answer on untaxed T3", base | {
        "foreignPensions": [german | {"eligibleTax": "0.00"}], "t3Conditions": True,
        "t3Slips": [trust_slip(foreign=340001, country=country)]}, parts + ["T3"]

    couple = base | {"birthYear": 1957, "maritalStatus": "married", "partner": partner(1500000),
                    "t4aOas": oas(840003), "canadaWorkersBenefit": worker() | {"partner": cwb_partner(1500000)}}
    couple["benefits"] = benefit_request(couple, [benefit_child(2017, 5)])
    for gain in (0, 95000000):
        yield f"Couple pension with benefits and OAS recovery, gain {gain}", couple | {
            "foreignPensions": [taxed_pension("NOR", 3600000, 1500000, 1220000, 300000)],
            "capitalGains": share_sale(gain) if gain else None}, parts + ["partner", "OAS", "benefits"]
    for eligible in (250000, 0):
        yield f"Foreign pension split with withholding and eligible tax {eligible}", couple | {
            "foreignPensions": [german | amounts(eligibleTax=eligible)],
            "pensionSplit": split_transferring(200000, 12)}, parts + ["partner"]
    split = couple | {"pensionSplit": split_transferring(200000, 12),
                      "t4aSlips": [t4a(withholding=100003, **amounts(box016=1200000))]}
    for exempt_at_source in (True, False):
        pension = german | {"eligibleTax": "0.00", "sourceExempt": exempt_at_source}
        for investment_tax in (0, 1):
            yield f"Split with source exemption {exempt_at_source} and same-country investment tax {investment_tax} cent", (
                split | {"foreignPensions": [pension], "foreignIncomeConditions": True,
                         "foreignTaxConditions": True, "foreignIncome": [foreign_position(
                             country, income=100000, tax=investment_tax, exempt=False)]}), parts + ["partner"]
    yield "Split with refunded pension and one cent of eligible tax on a second pension in that country", split | {
        "foreignPensions": [german | {"eligibleTax": "0.00"},
                            taxed_pension(country, 700000, 70000, 1)]}, parts + ["partner"]
    yield "Unrelated domestic split received alongside taxed foreign pension", couple | {
        "foreignPensions": [german], "pensionSplit": split_receiving(20100, 100)}, parts + ["partner"]
    overlap = couple | {"foreignPensions": [german], "pensionSplit": split_transferring(200000, 12),
                        "spousalPlan": spousal_plan((0, 450001, 0))}
    for withheld in (0, 70001):
        yield f"Foreign pension split and spousal RRIF withholding {withheld}", overlap | {
            "t4rifSlips": [spousal_rrif(600001, 300001, withheld)]}, parts + ["partner", "spousal plan"]


def foreign_pension_variants():
    base = {"birthYear": 1959, "birthMonth": 6, "foreignPensions": [social_security(45000005)],
            "t4aOas": oas(800001), "capitalGains": share_sale(52500001)}
    yield "Pension entries preserve the annual treaty base", base, {
        "split Social Security": base | {"foreignPensions": [social_security(2), social_security(45000003)]},
        "zero foreign pension": base | {"foreignPensions": [*base["foreignPensions"],
            overseas_pension("GBR", 0, None) | {"meetsConditions": False}]},
    }
    split = {"birthYear": 1958, "birthMonth": 6, "maritalStatus": "married", "partner": partner(1000000),
             "t4aSlips": [t4a(withholding=180000, **amounts(box016=1200000))],
             "pensionSplit": split_transferring(360000)}
    for label, pension, withholding in (
        ("U.S. Social Security", social_security(800000), {}),
        ("exempt in paying country", overseas_pension("ISL", 800000, source_exempt=True), {}),
        ("fully refunded tax", overseas_pension("ISL", 800000), {"eligibleTax": "0.00"}),
    ):
        yield f"Pension split is unchanged by {label} withholding", split | {"foreignPensions": [pension]}, {
            "add withholding": split | {"foreignPensions": [pension | withholding |
                                                           {"taxPaid": "900.00", "taxConditions": True}]},
        }


def foreign_income_boundaries():
    base = {"birthYear": 1988, "birthMonth": 6, "foreignIncomeConditions": True, "foreignTaxConditions": True}
    parts = ["foreign income"]
    gifts = amounts(charities=50003, governments=0, foreignUniversities=0, unitedNationsAndForeignCharities=0,
                    ecologicalAndCultural=0, ecologicalFeb2014To2015=0)
    for domestic in (0, 1612900, 2200000, 4700000):
        for tax in (19999, 20000, 20001):
            for countries in (("USA",), ("VARIOUS",), ("USA", "GBR")):
                slip_tax = tax if len(countries) == 1 else tax - 5000
                inputs = base | {"t5Slips": [dividends(0, 0, domestic),
                    foreign_position(countries[0], income=140003, tax=slip_tax, slip=True)]}
                if len(countries) == 2:
                    inputs["foreignIncome"] = [foreign_position(countries[1], income=200001, tax=tax - slip_tax)]
                yield f"foreign tax {tax} cents, domestic income {domestic}, {countries}", inputs, parts
    for tax in (14999, 15000, 15001):
        for exempt in (True, False, None):
            yield f"foreign property cap {tax} cents, same-country treaty answer {exempt}", base | {
                "t4Slips": [t4(2200000)],
                "t5Slips": [foreign_position("USA", income=100000, tax=tax, slip=True)],
                "foreignIncome": [
                    foreign_position("USA", income=300000, interest=True, exempt=exempt),
                    foreign_position("GBR", income=300000, interest=True),
                ],
            }, parts
    for conditions in (False, True):
        for tax in (0, 1):
            yield f"foreign tax answer {conditions}, paid {tax} cents", base | {
                "foreignTaxConditions": conditions,
                "foreignIncome": [foreign_position("USA", income=100, tax=tax)],
            }, parts
    for net_before_repayment in (9345399, 9345400, 9345401):
        yield f"foreign income and OAS threshold {net_before_repayment}", base | {
            "birthYear": 1955, "t4aOas": oas(700000),
            "t5Slips": [dividends(0, 0, net_before_repayment - 1000000, gain=400000)],
            "foreignIncome": [foreign_position("USA", income=100000, tax=15000)],
            "netCapitalLosses": net_capital_loss(200000, 100000), "donations": gifts,
        }, [*parts, "OAS", "gains", "net capital losses"]
    for tax in (15000, 105000):
        gain = 50000000
        available = times(gain, LIMITS["capital_inclusion"])
        inputs = base | {"t5Slips": [dividends(0, 0, 14992600, gain=gain)],
                         "foreignIncome": [foreign_position("USA", income=tax * 7, tax=tax)],
                         "donations": gifts}
        low, high = 0, available
        while high - low > 1:
            mid = (low + high) // 2
            inputs["netCapitalLosses"] = net_capital_loss(available, mid)
            if minimum_tax_delta(inputs) > 0:
                high = mid
            else:
                low = mid
        found = set()
        for claimed in range(high - 20, high + 21):
            inputs["netCapitalLosses"] = net_capital_loss(available, claimed)
            delta = minimum_tax_delta(inputs)
            if abs(delta) <= 1 and delta not in found:
                found.add(delta)
                yield f"foreign tax {tax} cents with 25300, minimum tax difference {delta:+d} cents", deepcopy(inputs), [
                    *parts, "gains", "net capital losses"]
        if found != {-1, 0, 1}:
            raise ValueError(f"Foreign credit minimum tax sweep missed a cent boundary for {tax} cents of tax")
    # With the taxable gain fully offset, T691 Part 4 row 10 is $700.00,
    # above the $399.88 credit on 40500. The T5 gain changes only the AMT
    # comparison here. Part 5 row 11 is positive on the final return.
    for gain, delta in ((33265009, -1), (33265019, 0), (33265020, 1)):
        loss = times(gain, LIMITS["capital_inclusion"])
        inputs = base | {"t5Slips": [dividends(0, 0, 1800000, gain=gain)],
                         "foreignIncome": [foreign_position("USA", income=735000, tax=105000)],
                         "netCapitalLosses": net_capital_loss(loss, loss)}
        if minimum_tax_delta(inputs) != delta:
            raise ValueError(f"Check T691 Part 5 for gain of {gain} cents")
        yield f"special credit above 40500, minimum tax difference {delta:+d} cents", inputs, [
            *parts, "gains", "net capital losses"]


def t3_boundaries():
    base = {"birthYear": 1988, "birthMonth": 6, "t3Conditions": True}
    parts = ["T3"]
    for tax in (0, 123, 19999, 20000, 20001):
        for country in ("USA", "VARIOUS"):
            # The untaxed fund in the same country has no treaty answer.
            yield f"T3 foreign tax {tax} cents, {country}", base | {
                "t5Slips": [dividends(0, 0, 3800000)],
                "t3Slips": [trust_slip(foreign=72001, tax=tax, country=country),
                            trust_slip(foreign=50001, country=country)],
                "foreignTaxConditions": False,
            }, parts
    for footnote in (5000, 5001, 5002):
        for tax in (0, 2001):
            yield f"T3 footnote {footnote} cents on a $100 gain with tax {tax}", base | {
                "t5Slips": [dividends(0, 0, 3200000)],
                "t3Slips": [trust_slip(gain=10000, taxable_foreign_gain=footnote, tax=tax)],
            }, parts
    for tax in (99, 100, 101):
        yield f"T3 and T5 total foreign tax {19900 + tax} cents", base | {
            "t5Slips": [dividends(0, 0, 3600000),
                        foreign_position("VARIOUS", income=200000, tax=19900, slip=True)],
            "t3Slips": [trust_slip(foreign=50000, tax=tax)],
            "foreignIncomeConditions": True, "foreignTaxConditions": True,
        }, [*parts, "foreign income"]
    for gain in (-200003, -200002, -200001, -200000, 0, 200001):
        slips = [trust_slip(gain=200001, income=10003), trust_slip(other=50003, cost_base=-10001)]
        yield f"T3 Schedule 3 sale result {gain} cents", base | {
            "t3Slips": slips, "t5Slips": [dividends(0, 0, 3600000, gain=1)], "capitalGains": share_sale(gain),
        }, [*parts, "gains"]
    for claim in (0, 100000, 100001, 100002):
        yield f"T3 with line 25300 claim {claim} cents", base | {
            "t3Slips": [trust_slip(gain=200001)], "t5Slips": [dividends(0, 0, 3600000)],
            "netCapitalLosses": net_capital_loss(200000, claim, confirmed=bool(claim)),
        }, [*parts, "net capital losses"]
    for delta in (-1, 0, 1, 4):
        yield f"T3 dividends and OAS threshold {delta:+d} cents", base | {
            "birthYear": 1957, "t4aOas": oas(730000),
            "t5Slips": [dividends(0, 0, 9345400 - 730000 - 1380000 + delta)],
            "t3Slips": [trust_slip(eligible=1000000)],
        }, [*parts, "OAS"]
    for year in (2007, 2008):
        for slip in (trust_slip(eligible=1000), trust_slip(gain=1000), trust_slip(cost_base=-1000)):
            yield f"T3 year {year} with {next(box for box in T3_AMOUNTS if money(slip, box))}", base | {
                "birthYear": year, "t3Slips": [slip],
            }, parts
    for label, slip, confirmed in (
        ("cost base only and answer no", trust_slip(cost_base=-1000), False),
        ("cost base only and answer yes", trust_slip(cost_base=1000), True),
        ("zero slip and answer no", trust_slip(), False),
        ("other boxes", trust_slip(income=1, hasOtherBoxesOrCodes=True), True),
    ):
        yield f"T3 {label}", base | {"t3Slips": [slip], "t3Conditions": confirmed}, parts
    for gain_country, exempt in (("USA", False), ("GBR", False), ("USA", True)):
        def with_gain(gain):
            taxable = times(gain, LIMITS["capital_inclusion"])
            return base | {
                "t5Slips": [dividends(0, 0, 1800000, gain=gain - 1500000)],
                "t3Slips": [trust_slip(foreign=100000, tax=400000),
                            trust_slip(gain=1500000, taxable_foreign_gain=750000, country=gain_country,
                                       treatyExempt=exempt)],
                "netCapitalLosses": net_capital_loss(taxable, taxable),
            }

        low, high = 33000000, 40000000
        while high - low > 1:
            trial = (low + high) // 2
            if minimum_tax_delta(with_gain(trial)) > 0:
                high = trial
            else:
                low = trial
        found = set()
        for gain in range(high - 25, high + 15):
            inputs = with_gain(gain)
            delta = minimum_tax_delta(inputs)
            if abs(delta) <= 1 and delta not in found:
                found.add(delta)
                yield f"T3 AMT foreign gain {gain_country}, exempt {exempt}, delta {delta:+d} cents", inputs, [
                    *parts, "gains", "net capital losses"]
        if found != {-1, 0, 1}:
            raise ValueError(f"Check the minimum-tax boundary for {gain_country}, exemption {exempt}")


def credits_from_partner(rows):
    federal = {"ageAmount": "30100", "pensionIncomeAmount": "31400", "disabilityAmount": "31600",
               "basicPersonalAmount": "30000", "line96": "96", "tuitionUsed": "32300"}
    sk = {"ageAmount": "58080", "seniorSupplementary": "58220", "pensionIncomeAmount": "58360",
          "disabilityAmount": "58440", "basicPersonalAmount": "58040", "line31": "31", "tuitionUsed": "58560"}
    sk_values = {key: rows["SK428", "", row] for key, row in sk.items()}
    fed_values = {key: rows["T1", "", row] for key, row in federal.items()}
    if child_amount := rows.get(("SK428", "", "58210"), 0):
        sk_values["dependentChildren"] = child_amount
    if caregiver := rows.get(("T1", "", "30500"), 0):
        fed_values["childCaregiver"] = caregiver
    return transfers(rows["T1", "", "26000"], fed_values, sk_values)


def before_child_care(rows):
    return max(0, rows["T1", "", "23400"] + rows["T1", "", "21400"])


class LinkedReturnStop(Exception):
    """An intermediate return cannot supply amounts for its partner."""

    def __init__(self, inputs, reason):
        super().__init__(reason)
        self.inputs = inputs


def linked_rows(inputs, **features):
    try:
        rows, refusal = calculate(inputs, **features)
    except Refusal as error:
        raise LinkedReturnStop(inputs, str(error)) from None
    if refusal:
        raise LinkedReturnStop(inputs, refusal)
    return rows


def paired_child_care(people, initial_rows, count, index, disabled=0, **features):
    """Work the higher earner first so the lower earner gets their actual row 8."""
    initial_net = [before_child_care(rows) for rows in initial_rows]
    if index % 4 == 0:
        lower = min(range(2), key=initial_net.__getitem__)
        # Interest changes the comparison income without changing T778 row 6.
        slip = people[lower]["t5Slips"][0]
        slip["box13"] = dollars(money(slip, "box13") + abs(initial_net[0] - initial_net[1]))
        initial_net = [before_child_care(linked_rows(data, **features)) for data in people]

    higher = max(range(2), key=initial_net.__getitem__)
    lower = 1 - higher
    costs = (389999, 800001, 1500000, 2300000)[index // 5 % 4]
    younger = int(count > disabled)
    older = count - younger - disabled
    if initial_net[0] == initial_net[1]:
        people[lower]["childCare"] = care_claim(
            costs, younger, older, care_other_person(initial_net[higher]), disabled=disabled)
        if index % 3:
            care_study(people[lower], (16, 0))
        return tuple(linked_rows(data, **features) for data in people)

    weeks, months = ((0, 0), (9, 0), (0, 4), (10, 3), (38, 1), (49, 1))[index // 3 % 6]
    people[higher]["childCare"] = care_claim(
        costs, younger, older, care_other_person(initial_net[lower], weeks=weeks, months=months), disabled=disabled)
    if index % 3:
        care_study(people[higher], (min(weeks, 16), months))
    higher_rows = linked_rows(people[higher], **features)
    people[lower]["childCare"] = care_claim(
        costs, younger, older, care_other_person(before_child_care(higher_rows), claimed=higher_rows["T1", "", "21400"]),
        disabled=disabled)
    if index % 3 == 1:
        care_study(people[lower], (min(weeks, 16), months))
    lower_rows = linked_rows(people[lower], **features)
    # A school supports claim can change the other person's comparison
    # income. Use the worked return in the upper earner's Part C entry too.
    people[higher]["childCare"]["otherPerson"]["netIncome"] = dollars(before_child_care(lower_rows))
    higher_rows = linked_rows(people[higher], **features)
    return (higher_rows, lower_rows) if higher == 0 else (lower_rows, higher_rows)


def cwb_work(rows):
    return sum(rows["T1", "", row] for row in ("10100", "10400", "13010")) + max(0, rows.get(("T1", "", "27"), 0))


def paired_spousal_plan(people, index, pension, eligible_tax, amount, months, lifetime):
    if index % 5 == 4:
        return
    recipient_index = index % 2
    recipient, contributor = people[recipient_index], people[1 - recipient_index]
    add_spousal_withdrawals(recipient, index, for_couple=True)
    (rrsp, rrif_share), _ = t2205(recipient, Ledger())
    contributor["spousalPlan"] = spousal_plan(rrsp=rrsp, rrif=rrif_share)
    giver, receiver = people
    if giver["birthYear"] > 1960:
        return
    if recipient_index == 0:
        rrif_added = boxes([giver["t4rifSlips"][-1]], "box16") - rrif_share if index % 3 else 0
    else:
        rrif_added = rrif_share
    if not rrif_added:
        return
    tax = times(eligible_tax, amount, pension + rrif_added)
    receiver["pensionSplit"]["taxDeducted"] = dollars(tax)
    eligible = money(receiver["pensionSplit"], "pensionAmountFromSplit")
    gross, exempt, *_ = foreign_pension_income(receiver)
    own = boxes(receiver["t4aSlips"], "box016") + gross - exempt
    if receiver["birthYear"] > 1960 and own < LIMITS["pension_amount_caps"][0] and (
            lifetime < LIMITS["pension_split_note_1_threshold"]):
        _, cap = pension_split_limit(lifetime, months)
        eligible = min(eligible, cap)
    receiver["pensionSplit"]["pensionAmountFromSplit"] = dollars(eligible)


def paired_pension_returns(random, index, *, couple_cwb, partner_transfers, children, child_care, family_cwb,
                           business_vehicle=False, child_disability=False, other_dependants=True,
                           adult_dependants=True, infirm_adults=True, net_capital_losses=True, foreign_income=True,
                           t3_slips=True, business_cca=True, support_payments=True, non_capital_losses=True,
                           vehicle_cca_lease=True, rental_depreciation=True):
    """Prepare one election using each person's independently worked slips."""
    from_year = random.choice((1949, 1955, 1959, 1962))
    to_year = random.choice((1950, 1959, 1961, 1966))
    month = random.choice((1, 6, 11, 12, 12))
    lifetime = random.choice((0, 399999, 400000, 400001, random.randrange(300000, 3600001)))
    rr_income = random.randrange(40000, 9600001) if from_year <= 1960 else 0
    if not (lifetime or rr_income):
        lifetime = 800000
    giver_pensions, receiver_pensions = {}, {}
    sample_foreign_pensions(giver_pensions, [], 2 * index)
    sample_foreign_pensions(receiver_pensions, [], 2 * index + 1)
    for entry in giver_pensions.get("foreignPensions", ()):
        if "sourceExempt" in entry:
            entry["sourceExempt"] = True
    sample_split_pension_withholding(random, giver_pensions, index)
    give_gross, give_exempt, *_ = foreign_pension_income(giver_pensions)
    receive_gross, receive_exempt, *_ = foreign_pension_income(receiver_pensions)
    any_age_eligible = lifetime + give_gross - give_exempt
    raw_eligible = any_age_eligible + rr_income
    _, limit = pension_split_limit(raw_eligible, month)
    amount = random.choice((1, max(1, limit // 2), limit))
    mixed_lump = random.randrange(850000) if lifetime else 0
    tax_life = times(lifetime + mixed_lump, 18)
    tax_rif = times(rr_income, 13)
    tax_eligible = (times(tax_life, lifetime, lifetime + mixed_lump) if lifetime else 0) + tax_rif
    allocated_tax = times(tax_eligible, amount, raw_eligible)
    giver = {**giver_pensions, "birthYear": from_year, "birthMonth": 6,
             "t4aSlips": [t4a(withholding=tax_life, **amounts(box016=lifetime, box018=mixed_lump),
                              box018Plan="no")], "t4rifSlips": [rif(rr_income, withheld=tax_rif)],
             "pensionSplit": split_transferring(amount, month)}
    own = random.choice((0, 199999, 200000, 200001))
    receiver_pension = amount
    if rr_income and to_year > 1960 and own + receive_gross - receive_exempt < LIMITS["pension_amount_caps"][0] and (
            any_age_eligible < LIMITS["pension_split_note_1_threshold"]):
        # T1032 note 1. Rework row 21 without the specified RRIF payments.
        _, limited = pension_split_limit(any_age_eligible, month)
        receiver_pension = min(amount, limited)
    receiver = {**receiver_pensions, "birthYear": to_year, "birthMonth": 6,
                "t4aSlips": [t4a(withholding=times(own, 8), **amounts(box016=own))],
                "pensionSplit": split_receiving(amount, allocated_tax, receiver_pension)}
    status = "married" if index % 2 else "commonLaw"
    with_children = children and index % 5 in (1, 3)
    profile = index // 5
    split_caregiver = profile % 2 == 0
    disabled = 0
    if with_children and child_disability:
        disabled = 1 if split_caregiver and profile % 3 == 0 else 2
    child_count = max(profile % 3 + 1, disabled)
    features = {"business_vehicle": business_vehicle, "child_disability": child_disability,
                "foreign_income": foreign_income, "t3_slips": t3_slips, "business_cca": business_cca,
                "support_payments": support_payments, "non_capital_losses": non_capital_losses,
                "vehicle_cca_lease": vehicle_cca_lease, "rental_depreciation": rental_depreciation}
    for i, data in enumerate((giver, receiver)):
        year = data["birthYear"]
        pay = random.randrange(1, 1400001) if index % 3 == i else 0
        if with_children and child_care:
            pay = random.randrange(950000, 2400001)
            data["dependentChildren"] = [dependent_child(claim="none") for _ in range(child_count)]
            if index % 4 == i:
                data["selfEmployment"] = business(250003, insurance=65002)
            if index % 7 == i:
                data["movingExpenses"] = moving(pay, 140005)
            if index % 6 == i:
                data["rentalIncome"] = rental(230000, repairs=315007)
            if index % 3 == i:
                data["t4eSlips"] = [ei(320003, 320003, rate="30%")]
        if with_children and business_vehicle:
            pay = max(pay, 950000)
            # Keep T2125 profitable after vehicle costs so both returns
            # can supply the filed net incomes for T778 and the transfers.
            data["selfEmployment"] = business(
                (300001, 960005)[i], home={"heat": 100003, "personalPart": 75001, "carriedForward": 60007})
            costs = dict(fuel=318007, maintenance=30001, insurance=76003, licence=9011, other=8005)
            data["businessVehicle"] = vehicle_claim(8000, 18000, parking=16007, **costs)
            data["employmentExpenses"] = employment(vehicle={
                "workKm": "4500", "totalKm": "18000", "reimbursements": "0.00", **amounts(**costs)})
        if rental_depreciation and (index % 8 == i or index % 12 == 4):
            data["rentalIncome"] = rental(320003, repairs=185001 + 33000 * i)
        if index % 5 in (0, 1):
            data["rentalIncome"] = couple_rental(index, i)
        if pay:
            data["t4Slips"] = [t4(pay, withholding=times(pay, 12), cpp_month_count=cpp_months(year, 6, {}))]
        if year <= 1960 and index % 4 == i:
            data["t4aOas"] = oas(730000, withheld=37300)
            if index % 3 != 2:
                data["t4aOas"].update(amounts(box23=4901 + index % 112004))
        data.update(maritalStatus=status, partner=partner(0, claim=False), t5Slips=[
            dividends(random.randrange(80001), random.randrange(97001),
                      random.randrange(200001 if index % 4 < 2 else 5200001))])
        if index % 7 == i:
            data["tuition"] = tuition(200001, 0, 0, 0)
        if net_capital_losses and index % 4 == 1:
            gross_gain = 300001 + (index // 4 % 4 + i) * 200000
            data["t5Slips"][0]["box18"] = dollars(gross_gain)
            taxable_gain = times(gross_gain, LIMITS["capital_inclusion"])
            data["netCapitalLosses"] = net_capital_loss(taxable_gain, taxable_gain // 2 if i else taxable_gain)
        sample_foreign_income(data, index * 2 + i, foreign_income)
        sample_t3(data, index * 2 + i, t3_slips, paired=True)
        if index % 5 in (0, 1):
            add_couple_joint_investments(data, index, i, t3_slips)
        sample_fhsa_supports(data, [], index * 2 + i)
        if index % 4 == 0 or index % 4 == 1 and i == 0:
            # Where both claim days, neither claims additional days. Each
            # uses their own travel standard amount on their own trip.
            data["northernResidents"] = northern_claim(0, 365, extra_b=365 if index % 4 == 1 else 0,
                travellers=[northern_traveller(northern_trip("B", 70001 + i * 15007))])
        sample_farm(data, [], index * 2 + i, paired=True)
        sample_security_options(data, [], index * 2 + i)
        sample_equipment_cca(data, index * 2 + i, business_cca, paired=True)
        sample_depreciation(data, [], index * 2 + i, vehicle_cca_lease, rental_depreciation, paired=True)
        if rental_depreciation and index % 5 in (0, 1) and index % 4 != 3:
            add_couple_rental_sale(data, index, i)
        sample_farm_machinery(data, [], index * 2 + i, paired=True)
        sample_t4_other_amounts(data, [], index * 2 + i, paired=True)
        sample_farm_losses(data, [], index * 2 + i, paired=True)
        sample_agri_programs(data, [], index * 2 + i)
        sample_earlier_t4a_fees(data, [], index * 2 + i)
        sample_business_investment_loss(data, [], index * 2 + i, paired=True)
        if index % 5 in (0, 1):
            data["homeSales"] = [shared_home_sale(index, i)]
        elif index % 5 == 2:
            if i == index % 2:
                data["homeSales"] = sampled_spouse_home(index, 12500001)
            else:
                data["homeSales"] = [land_sale("investmentLand", 2019, 150001, 130007, 403)]
        sample_farm_land(data, [], index * 2 + i, paired=True)
        sample_t5013(data, [], index * 2 + i, paired=True)
        sample_farm_buildings(data, [], index * 2 + i, paired=True)
        sample_farm_structures(data, [], index * 2 + i, paired=True)
        if claim := data.get("netCapitalLosses"):
            claim["claimed"] = dollars(min(money(claim, "claimed"), capital_gain_for_loss_claim(data, data["t5Slips"])))
        sample_support_payments(data, index * 2 + i, support_payments, paired=True)
        sample_non_capital_loss(data, index * 2 + i, non_capital_losses, paired=True)
        sample_clergy_residence(data, [], index * 2 + i)
        sample_rdsp(data, [], index * 2 + i, partner_fields=False)
        sample_equipment_sales(data, [], index * 2 + i)
        sample_minimum_tax(data, [], index * 2 + i, boost=index % 10 == 0 and i == 1, paired=True)
    paired_spousal_plan((giver, receiver), index, raw_eligible, tax_eligible, amount, month, any_age_eligible)
    with_other_claims = other_dependants and (with_children or index % 4 == 1)
    with_adult_claims = adult_dependants and (with_children or index % 3 == 1)
    if with_other_claims or with_adult_claims:
        count = profile % 3 + 1
        household = (list(sampled_other_dependants(random, count)) if with_other_claims
                     else [other_dependant() for _ in range(count)])
        if with_adult_claims:
            assign_sampled_adult_claims(random, household)
        for i, data in enumerate((giver, receiver)):
            # Each roster position describes a different person. The
            # designated tuition and the costs go on one return only.
            claims = household[(index + i) % 2::2]
            if claims:
                if (index + i) % 4 == 1:
                    data["medicalExpenses"] = medical_claim(350035) | {
                        "wageLossPlanIncome": bool(money(data.get("wageLossReplacement"), "payments"))}
                assign_other_dependants(data, claims)
    giver_rows = linked_rows(giver, **features)
    receiver_rows = linked_rows(receiver, **features)
    if with_children and child_care:
        giver_rows, receiver_rows = paired_child_care(
            (giver, receiver), (giver_rows, receiver_rows), child_count, index, disabled, **features)
    giver_net, receiver_net = (rows["T1", "", "23600"] for rows in (giver_rows, receiver_rows))
    # Schedule 5 page 2 permits only one claim per couple for the year.
    giver["partner"] = partner(receiver_net, claim=index % 3 == 0 and giver_net >= receiver_net)
    receiver["partner"] = partner(giver_net, claim=index % 3 == 0 and giver_net < receiver_net)
    for person, spouse in ((giver, receiver), (receiver, giver)):
        income = boxes(spouse.get("t4aSlips") or (), "box131")
        repaid = money(spouse.get("rdspRepayment"), "amount")
        if income or repaid:
            person["partner"].update(amounts(rdspIncome=income, rdspRepayment=repaid))
    if infirm_adults and index % 2 == 0:
        for data in (giver, receiver):
            if data["partner"]["claimPartnerAmount"]:
                data["partner"]["caregiver"] = True
    lower = giver if giver_rows["T1", "", "26000"] <= receiver_rows["T1", "", "26000"] else receiver
    if with_children:
        higher = receiver if lower is giver else giver
        lower["dependentChildren"] = [dependent_child(claim="childAmount") for _ in range(child_count)]
        higher["dependentChildren"] = [dependent_child(claim="none") for _ in range(child_count)]
    if disabled:
        # Both returns describe the same children. Assign each care cent
        # to one worksheet, even when the other parent claims 30500.
        deductions = [rows["T1", "", "21400"] for rows in (giver_rows, receiver_rows)]
        people = giver, receiver
        for child in range(disabled):
            transfer_owner = (child + profile // 2) % 2
            cost = sum(deduction // disabled + (child < deduction % disabled) for deduction in deductions)
            people[transfer_owner]["dependentChildren"][child]["disability"] = disability_claim(
                costs=cost, caregiver=not split_caregiver)
            if split_caregiver:
                people[1 - transfer_owner]["dependentChildren"][child]["disability"] = disability_claim(transfer=False)
    if index % 3 == 0 or with_children:
        # Claiming Schedule 5 leaves less room for the donor's own tuition.
        giver_rows = linked_rows(giver, **features)
        receiver_rows = linked_rows(receiver, **features)
    for data, own_rows, other_rows in ((giver, giver_rows, receiver_rows), (receiver, receiver_rows, giver_rows)):
        if partner_transfers:
            data["partnerTransfers"] = credits_from_partner(other_rows)
            if with_children:
                data["partnerTransfers"]["saskatchewan"].setdefault("dependentChildren", "0.00")
        if couple_cwb and index % 5 != 0 and cwb_work(own_rows) > 0:
            if with_children and not (family_cwb and data is lower):
                continue
            entry = worker(advanced=5300) | {"partner": cwb_partner(cwb_work(other_rows), advanced=2300)}
            if own_rows.get(("T1", "", "10105")):
                entry["includeExemptIncome"] = False
            if with_children:
                entry["hasEligibleDependant"] = True
            data["canadaWorkersBenefit"] = entry
    original_tax = giver_rows["T1032", "", "37"] + receiver_rows["T1032", "", "40"]
    return giver, receiver, original_tax


def minimum_tax_payment_boundaries():
    strict = {"birthYear": 1980, "birthMonth": 6, "questions": {"minimumTaxExceptions": True}}
    yield "Minimum tax exceptions need review", strict, ["minimum tax"]
    for pay in (2100000, 9000000, 20100000):
        base = edge_seed(pay)
        rows, _ = calculate(base)
        room = rows["T691", "Part 8", "11"]
        for available in (1, room + 90001):
            maximum = min(available, room)
            for claim in sorted({0, maximum, maximum + 1}):
                inputs = base | {"minimumTaxCarryover": amt_carryover(available, available // 2, claim)}
                yield f"Part 8 pay {pay}, balance {available}, claim {claim}", inputs, ["minimum tax carryover"]
    inputs = minimum_tax_seed(2)
    inputs["rentalIncome"]["minimumTaxCarryingCharges"] = "24000.00"
    for delta in (-1, 0, 1):
        chosen = next((value for value in minimum_tax_sweep(inputs, 2)
                       if minimum_tax_delta(inputs | {"employmentExpenses": inputs["employmentExpenses"] |
                                                    amounts(otherExpenses=value)}) == delta), None)
        if chosen is None:
            raise ValueError(f"Part 5 did not reach {delta:+d} cents")
        for claimed in (0, 1):
            yield f"Part 5 delta {delta:+d} and carryover claim {claimed} cents", deepcopy(inputs) | {
                "employmentExpenses": inputs["employmentExpenses"] | amounts(otherExpenses=chosen),
                "minimumTaxCarryover": amt_carryover(740005, 73001, claimed)}, ["minimum tax", "minimum tax carryover"]


def equipment_sale_boundaries():
    for form in ("T2125", "T2042", "T1175"):
        classes = LIMITS["equipment_cca"] if form == "T2125" else LIMITS["farm_cca"]
        for number in classes:
            if number == "6":
                continue
            for kind in ("recapture", "terminal", "gain", "trade-in"):
                for with_rental in (False, True):
                    inputs = edge_seed(3000000)
                    if form == "T2125":
                        inputs["selfEmployment"] = business(1200000)
                        key = "businessCca"
                    elif form == "T2042":
                        inputs["farming"] = farm({"9371": 1200000}, stock=farm_stock())
                        key = "farmCca"
                    else:
                        inputs["farming"] = agri_farm({"9950": 1200000}, stock=farm_stock())
                        key = "farmCca"
                    opening, additions, cost, net, retained = {
                        "recapture": (500007, 0, 600009, 500107, True),
                        "terminal": (500007, 0, 600009, 190037, False),
                        "gain": (500007, 0, 600009, 900053, False),
                        "trade-in": (500007, 900003, 600009, 350051, True),
                    }[kind]
                    inputs[key] = cca_entry(farm_cca_class(number, opening, additions,
                        sales=((cost, net + 995, 995),), retained=retained), days=181 if kind == "trade-in" else 365)
                    if with_rental:
                        inputs["rentalIncome"] = rental(800000, interestAndBankCharges=875001)
                        sample_rental_sale(inputs, [], 3)
                        inputs["rentalIncome"]["minimumTaxCarryingCharges"] = "8750.01"
                        inputs["homeSales"] = [home_sale(2019, 15000003, range(2019, 2026)),
                                                land_sale("investmentLand", 2017, 9400001, 10400000, 15000)]
                        inputs["benefits"] = benefit_request(inputs, [benefit_child(2021, 5)])
                        sample_minimum_tax(inputs, [], 5, boost=True)
                    yield f"{form} Class {number} {kind}, mixed rental and home {with_rental}", inputs, ["equipment sale"]


def minimum_tax_profile(profile):
    inputs = minimum_tax_seed(profile)
    parts = list(ORIGINAL_PARTS[:-1])
    if profile == 12:
        inputs["rentalIncome"] = rental(1200000, insurance=1040000)
    if profile == 13:
        del inputs["rentalIncome"]
        parts.remove("rental")
    if profile >= 14:
        parts.append("OAS")
        inputs.update(birthYear=1958, t4aOas=oas(810000, recovered=profile * 10000),
                      t4aP=cpp(retirement=806733), cppElection=cpp_election())
    return inputs, parts


def minimum_tax_delta(inputs, **features):
    rows, _ = calculate(inputs, **features)
    return rows["T691", "Part 5", "3"] - rows["T691", "Part 5", "4"]


def minimum_tax_sweep(inputs, profile, **features):
    low, high = 0, 55000000 + 1000000 * profile
    while high - low > 1:
        middle = (low + high) // 2
        inputs["employmentExpenses"]["otherExpenses"] = dollars(middle)
        # Rounding can move a later cent back to zero. Search a range.
        if minimum_tax_delta(inputs, **features) > 0:
            high = middle
        else:
            low = middle
    return range(high - 12, high + 8)


def sampled_minimum_tax(random):
    profile = random.randrange(18)
    inputs, parts = minimum_tax_profile(profile)
    inputs["donations"]["charities"] = dollars(random.randrange(1, 120001))
    inputs["t4Slips"][0]["box22"] = dollars(random.randrange(1200000))
    inputs["selfEmployment"] = business(random.randrange(10001, 360001))
    parts.append("self-employment")
    desired = random.choice((-1, 0, 1))
    sweep = list(minimum_tax_sweep(inputs, profile))
    random.shuffle(sweep)
    for amount in sweep:
        inputs["employmentExpenses"]["otherExpenses"] = dollars(amount)
        if minimum_tax_delta(inputs) == desired:
            return inputs, parts
    raise ValueError(f"Minimum tax profile {profile} did not reach {desired:+d} cents")


def rental_carrying_case():
    inputs = minimum_tax_seed(2)
    inputs["rentalIncome"] = rental(1200000, interestAndBankCharges=1200001)
    inputs["employmentExpenses"]["otherExpenses"] = "365609.51"
    # No CCA or carrying charges: T691 Part 1 row 7 is zero, and minimum
    # and regular tax are both $61,357.76. The full-loss scenario adds one
    # cent to row 7 and raises minimum tax by one cent at this rounding point.
    return "one-cent rental loss with unknown carrying charges", inputs, list(PARTS)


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
        ("T5007 reporting", "t5007Slips", [{**t5007(73, 27), "box11NeedsReview": True}]),
        ("T4A stopping boxes", "t4aSlips", [{**t4a(100000), "hasOtherBoxes": True}]),
        ("T4RSP stopping boxes", "t4rspSlips", [{**t4rsp(), "hasOtherAmounts": True}]),
        ("T4RSP conditions", "t4rspSlips", [t4rsp(False, box22=1)]),
        ("rental conditions", "rentalIncome", rental(1, meets_conditions=False)),
        ("rental personal portion", "rentalIncome", rental(1, personal=2, insurance=1)),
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
    person = {"birthYear": 1990, "birthMonth": 6}
    # The smallest two positive slips leave T1 23400 at $0.02. The T4E
    # chart is inactive and both slips can be reported.
    yield "two one-cent T4Es at 30%", {**person, "t4eSlips": [ei(1, 1, 0, "30%"),
                                                            ei(1, 1, 0, "30%")]}, ["EI"]
    senior = {"birthYear": 1958, "birthMonth": 6}
    yield "negative OAS pension", {**senior, "t4aOas": oas(-1)}, ["OAS"]
    yield "negative GIS is zero", {**senior, "t4aOas": oas(1, supplement=-1)}, ["OAS"]
    yield "CPP death benefit", {**senior, "t4aP": {**cpp(), **amounts(box18=1, box20=1)}}, []
    yield "CPP disability with pay", {**senior, "t4aP": cpp(disability=1), "t4Slips": [t4(1)]}, []
    yield "CPP pension start with pay", {**senior, "t4aP": cpp(retirement=1),
                                         "t4Slips": [t4(1000000)],
                                         "cppElection": cpp_election(all_year=False)}, []
    yield "CPP pension start without pensionable earnings", {
        **senior, "t4aP": cpp(retirement=1), "t4Slips": [t4(1000000, taxable_cpp=False)],
        "cppElection": cpp_election(all_year=False)}, []
    yield "T4A self-employment", {**person, "t4aSlips": [t4a(other=1)],
                                 "questions": {"selfEmployment": True}}, ["RRSP income"]
    yield "retiring allowance transfer", {**person, "t4Slips": [{**t4(0), "box66": "0.01"}],
                                         "questions": {"rrspTransfer": True}}, ["RRSP income"]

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


def split_t5_dividends(slip, left, right):
    """Keep whole dividend groups when independently rounded splits don't add up."""
    for eligible, keys in ((False, ("box10", "box11", "box12")), (True, ("box24", "box25", "box26"))):
        actual, taxable, credit = (money(slip, box) for box in keys)
        midpoint = actual // 2
        for first in range(max(1, midpoint - 8), min(actual, midpoint + 9)):
            shares = (dividends(amount, 0) if eligible else dividends(0, amount)
                      for amount in (first, actual - first))
            first_slip, second_slip = ({box: share[box] for box in keys} for share in shares)
            if boxes((first_slip, second_slip), keys[1]) == taxable and boxes(
                    (first_slip, second_slip), keys[2]) == credit:
                left.update(first_slip)
                right.update(second_slip)
                break
        else:
            left.update({box: slip.get(box) for box in keys})
            right.update({box: "0.00" if slip.get(box) is not None else None for box in keys})


def variants(inputs, *, partner_transfers=False, foreign_income=True, t3_slips=True, business_cca=True,
             support_payments=True, non_capital_losses=True, vehicle_cca_lease=True, rental_depreciation=True):
    reordered = deepcopy(inputs)
    for key in SLIP_KEYS:
        if key in reordered:
            reordered[key].reverse()
    withdrawal = ((inputs.get("fhsa") or {}).get("withdrawals") or {})
    fhsa_slips = withdrawal.get("slips") or []
    if fhsa_slips:
        reordered["fhsa"]["withdrawals"]["slips"].reverse()
    result = {"slip order": reordered} if (len(fhsa_slips) > 1 or
                                          any(len(inputs.get(key, [])) > 1 for key in SLIP_KEYS)) else {}
    if fhsa_slips:
        split = deepcopy(inputs)
        left = {box: dollars(money(fhsa_slips[0], box) // 2) for box in fhsa_slips[0]}
        right = {box: dollars(money(fhsa_slips[0], box) - money(left, box)) for box in left}
        split["fhsa"]["withdrawals"]["slips"][:1] = [left, right]
        result["split T4FHSA slips"] = split
    empty = deepcopy(inputs)
    zero = deepcopy(inputs)
    if not inputs.get("agriInvest"):
        empty["agriInvest"] = None
        zero["agriInvest"] = amounts(fund2=0)
    if not inputs.get("clergyResidence"):
        empty["clergyResidence"] = None
        zero["clergyResidence"] = clergy_claim(statusConfirmed=False, functionConfirmed=False, amountsConfirmed=False)
    if fhsa_slips:
        zero["fhsa"]["withdrawals"]["slips"].append(amounts(box20=0, box22=0, box26=0, box28=0, box30=0))
    if not inputs.get("disabilitySupports"):
        empty["disabilitySupports"] = None
        zero["disabilitySupports"] = disability_support_claim(0, confirmed=False, uncertain=True)
    if not inputs.get("deferredSecurityOptions"):
        empty["deferredSecurityOptions"] = None
        zero["deferredSecurityOptions"] = deferred_options(confirmed=False)
    for slip in zero.get("t4Slips", ()):
        for code in ("box38", "box39", "box41", "box42", "box43", "box77", "box87", "box90", "box91", "box92"):
            slip.setdefault(code, "0.00")
    if not inputs.get("wageLossReplacement"):
        empty["wageLossReplacement"] = None
        zero["wageLossReplacement"] = wage_replacement(confirmed=False)
    if not inputs.get("northernResidents"):
        empty["northernResidents"] = None
        zero["northernResidents"] = northern_claim()
    if not inputs.get("farming"):
        empty["farming"] = None
    if not inputs.get("restrictedFarmLosses"):
        empty["restrictedFarmLosses"] = None
        zero["restrictedFarmLosses"] = non_capital_loss(0, 0, confirmed=False)
    if not inputs.get("businessInvestmentLoss"):
        empty["businessInvestmentLoss"] = None
        zero["businessInvestmentLoss"] = investment_loss(0, 75001, 23001, confirmed=False, election=True)
    machinery = inputs.get("farmCca")
    if not machinery:
        empty["farmCca"] = None
        zero["farmCca"] = cca_entry(farm_cca_class("16", claim=0, retained=False), confirmed=False)
    elif len(machinery["classes"]) > 1 or any(len(item["dispositions"]) > 1 for item in machinery["classes"]):
        ordered = deepcopy(inputs)
        ordered["farmCca"]["classes"].reverse()
        for item in ordered["farmCca"]["classes"]:
            item["dispositions"].reverse()
        result["farm machinery order"] = ordered
    if not inputs.get("selfEmployment"):
        empty["selfEmployment"] = None
        if not inputs.get("farming"):
            zero["selfEmployment"] = business(confirmed=False)
    for key, blank in (("t4eSlips", ei(rate=None)), ("t5007Slips", t5007()), ("t4aSlips", t4a()),
                       ("t4rspSlips", t4rsp(False)), ("t4rifSlips", rif())):
        if not empty.get(key):
            empty[key] = []
        zero.setdefault(key, []).append(blank)
    for key, blank in (
        ("movingExpenses", moving(oldHomeToNewWorkKm="0", newHomeToNewWorkKm="0", meetsConditions=False)),
        ("otherEmploymentIncome", {"tips": "0.00", "occasionalEarnings": "0.00", "meetsConditions": False}),
        ("capitalGains", {"dispositions": [], "meetsConditions": False}),
        ("employmentExpenses", employment(meetsConditions=False)),
        ("rentalIncome", rental(meets_conditions=False)),
        ("t4aOas", oas()),
        ("t4aP", cpp()),
        ("employeeGstRebate", gst(confirmed=False)),
    ):
        if not inputs.get(key):
            empty[key] = None
            zero[key] = blank
    if partner_transfers and not inputs.get("partnerTransfers"):
        empty["partnerTransfers"] = None
        zero["partnerTransfers"] = transfers()
    if not inputs.get("pensionSplit"):
        empty["pensionSplit"] = None
        zero["pensionSplit"] = split_receiving(0, confirmed=False)
    if not inputs.get("minimumTaxCarryover"):
        empty["minimumTaxCarryover"] = None
        zero["minimumTaxCarryover"] = amt_carryover(confirmed=False)
    if not inputs.get("rdspRepayment"):
        empty["rdspRepayment"] = None
        zero["rdspRepayment"] = {"amount": "0.00", "meetsConditions": False}
    if not inputs.get("spousalPlan"):
        empty["spousalPlan"] = None
        marked_withdrawal = any(slip.get("spousal") and money(slip, field)
                                for key, field in (("t4rspSlips", "box22"), ("t4rifSlips", "box24"))
                                for slip in inputs.get(key, ()))
        if not marked_withdrawal:
            zero["spousalPlan"] = spousal_plan(confirmed=False)
    if foreign_income:
        if not inputs.get("foreignIncome"):
            empty["foreignIncome"] = []
        zero.setdefault("foreignIncome", []).append(foreign_position("USA", income=0))
    if t3_slips:
        if not inputs.get("t3Slips"):
            empty["t3Slips"] = []
        zero.setdefault("t3Slips", []).append(trust_slip())
    if business_cca:
        cca = inputs.get("businessCca")
        if not cca:
            empty["businessCca"] = None
            vehicle = (inputs.get("businessVehicle") or {}).get("cca") or {}
            zero["businessCca"] = cca_entry(cca_class("8", claim=0), days=vehicle.get("days", 365), confirmed=False)
        else:
            class_numbers = [row["class"] for row in cca["classes"]]
            unused = next((number for number in LIMITS["equipment_cca"] if number not in class_numbers), None)
            if unused:
                zero["businessCca"]["classes"].append(cca_class(unused, claim=0))
            if len(class_numbers) > 1:
                result["CCA class order"] = inputs | {"businessCca": cca | {"classes": list(reversed(cca["classes"]))}}
    if support_payments and not inputs.get("supportPayments"):
        empty["supportPayments"] = None
        zero["supportPayments"] = support_entry(paid=support_side(0), received=support_side(0), confirmed=False)
    if non_capital_losses and not inputs.get("nonCapitalLosses"):
        empty["nonCapitalLosses"] = None
        zero["nonCapitalLosses"] = non_capital_loss(500000, 0, confirmed=False, rental_or_resource=True)
    if vehicle_cca_lease and not any((inputs.get("businessVehicle") or {}).get(key) for key in ("cca", "lease")):
        if inputs.get("businessVehicle"):
            empty["businessVehicle"].update(cca=None, lease=None)
            zero["businessVehicle"]["cca"] = vehicle_cca("10", claim=0)
    if rental_depreciation and not (inputs.get("rentalIncome") or {}).get("cca"):
        if empty.get("rentalIncome"):
            empty["rentalIncome"]["cca"] = None
        zero["rentalIncome"]["cca"] = rental_cca_entry(cca_class("8", claim=0), confirmed=False)
    result.update({"empty parts": empty, "all-zero parts": zero})
    split = deepcopy(inputs)
    election = inputs.get("pensionSplit") or {}
    transferring = election.get("role") == "transferring" and money(election, "splitAmount") > 0
    senior = inputs["birthYear"] <= 1960
    eligible_tax = eligible_pension_withholding(inputs, senior) if transferring else 0
    changed = False
    for key in SLIP_KEYS:
        for index, slip in enumerate(split.get(key, [])):
            if key == "t4Slips" and (money(slip, "box14") > 8120000 or
                                     (money(slip, "box42") and
                                      (inputs.get("employmentExpenses") or {}).get("method") == "commission") or
                                     slip.get("box24") is None or slip.get("box26") is None):
                continue
            if key == "t4eSlips" and slip["box7"] == "30%":
                continue
            if key == "t3Slips":
                if not any(money(slip, box) for box in T3_AMOUNTS):
                    continue
            elif not any(value and isinstance(value, str) and value[0].isdigit() for value in slip.values()):
                continue
            left, right = slip.copy(), slip.copy()
            for box, value in slip.items():
                ordinary_box = (box.startswith("box") and box not in ("box7", JOINT_SLIP_CODES.get(key))
                                and isinstance(value, str) and value[0].isdigit())
                if ordinary_box or (key == "t3Slips" and box in T3_AMOUNTS and value is not None):
                    amount = cents(value)
                    left[box] = dollars(amount // 2)
                    right[box] = dollars(amount - amount // 2)
            if key == "t4Slips" and any(
                    money(half, "box39", "box41", "box91", "box92") > money(half, "box38", "box90")
                    or money(half, "box43") > money(half, "box14") for half in (left, right)):
                continue
            if key == "t5Slips":
                if not joint_slip(slip, key):
                    split_t5_dividends(slip, left, right)
                if not all(any(money(half, box) for box in (
                        "box10", "box13", "box14", "box15", "box18", "box24", "box30")) for half in (left, right)):
                    continue
                rate = LIMITS["foreign_tax"][1]
                original_cap, left_cap, right_cap = (
                    min(money(part, "box16"), times(money(part, "box15"), rate)) for part in (slip, left, right))
                if (left_cap + right_cap != original_cap
                        or any(bool(money(half, "box16")) != bool(money(slip, "box16")) for half in (left, right))):
                    continue
            if key == "t3Slips" and any(
                bool(money(half, "box34")) != bool(money(slip, "box34"))
                or money(half, "foreignCapitalGains") > times(money(half, "box21"), LIMITS["capital_inclusion"]) + 1
                or (money(half, "box34") and not money(half, "box25", "foreignCapitalGains"))
                for half in (left, right)
            ):
                continue
            if key in JOINT_SLIP_CODES and any(dividend_box_error(half, key) for half in (left, right)):
                continue
            split[key][index:index + 1] = [left, right]
            # T1032 row 35 rounds per slip. A changed row 35 is a new
            # calculation input, so look for another equivalent split.
            if transferring and eligible_pension_withholding(split, senior) != eligible_tax:
                split[key][index:index + 2] = [slip]
                continue
            changed = True
            break
    if changed:
        result["split slips"] = split
    if inputs.get("t4rifSlips"):
        split_rif = deepcopy(inputs)
        slip, *rest = split_rif["t4rifSlips"]
        left, right = slip.copy(), slip.copy()
        for field in ("box16", "box22", "box24", "box28"):
            if slip.get(field) is not None:
                amount = cents(slip[field])
                left[field], right[field] = dollars(amount // 2), dollars(amount - amount // 2)
        split_rif["t4rifSlips"] = [left, right, *rest]
        result["split RRIF slips"] = split_rif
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
        yield f"{label}, share supplied", {
            **inputs, "movingExpenses": {**inputs["movingExpenses"],
                                         "newWorkExpenses": dollars(fee if same_workplace else 0)},
        }, ["moving", "EI", "employment"], fee if same_workplace else 0, balance

    inputs = {"birthYear": 1990, "birthMonth": 6,
              "t4Slips": [t4(100000, taxable_cpp=False, premiums=False),
                          t4(100000, taxable_cpp=False, premiums=False)],
              "otherEmploymentIncome": confirmation(tips=10000, occasionalEarnings=0),
              "movingExpenses": moving(100000, 10000),
              "employmentExpenses": employment(officeSupplies="100.00")}
    # T1 23400 = $2,100 - $100 move - $100 supplies, below both personal amounts.
    yield "split T4 pay, costs belong to the old workplace", inputs, ["moving", "tips", "employment"], 0, 0
    yield "split T4 pay, old workplace costs declared", {
        **inputs, "movingExpenses": {**inputs["movingExpenses"], **amounts(newWorkExpenses=0, newWorkTips=10000)},
    }, ["moving", "tips", "employment"], 0, 0


def targeted_variants():
    base = edge_seed()
    yield "empty and all-zero farm leave tax unchanged", base, {
        "empty parts": {**base, "farming": None},
        "all-zero parts": {**base, "farming": farm({"9371": 0}, {"9662": 0}, confirmed=False)},
    }
    yield "unqualified northern claim leaves tax unchanged", base, {
        "northern eligibility deferred": {**base, "northernResidents": {"qualifies": False}},
    }
    yield "zero split in both roles", base, {
        "empty parts": {**base, "pensionSplit": split_receiving(0, confirmed=False)},
        "all-zero parts": {**base, "pensionSplit": split_transferring(0, confirmed=False)},
    }
    yield "zero T4E with a repayment code", base, {
        "zero 30% T4E": {**deepcopy(base), "t4eSlips": [*base["t4eSlips"], ei(rate="30%")]},
    }
    senior = {**deepcopy(base), "birthYear": 1957, "t4aOas": oas(500000),
              "t4aP": cpp(retirement=550000), "cppElection": cpp_election()}
    yield "split a low-income 30% T4E with OAS", senior, {
        "split slips": {**senior, "t4eSlips": [ei(100, 100, rate="30%"), ei(100, 100, rate="30%")]},
    }
    # With no EI or OAS income there is no worksheet. Explicit zero boxes
    # cannot create an applicable 5000-D1 worksheet (23500, page 2).
    high_interest = {"birthYear": 1957, "birthMonth": 5,
                     "otherInterest": amounts(creditedNotReceived=0, onTaxRefund=0, noSlip=9345401)}
    yield "zero OAS slip, income one cent over OAS limit", high_interest, {
        "all-zero parts": {**high_interest, "t4aOas": oas()},
    }
    two_slips = {**high_interest, "t4eSlips": [ei(1, 1, rate="30%"), ei(2, 2, rate="30%")]}
    yield "reverse two 30% slips above the limit", two_slips, {
        "slip order": {**two_slips, "t4eSlips": list(reversed(two_slips["t4eSlips"]))},
    }
    yield "zero disposition", base, {"zero disposition": {
        **deepcopy(base), "capitalGains": {"meetsConditions": True, "dispositions": [
            {"type": "shares", **amounts(proceeds=0, adjustedCostBase=0, outlaysAndExpenses=0)},
        ]},
    }}
    base = mixed_edge_seed()
    base["t4rspSlips"][0]["box25"] = "10000.00"
    yield "split RRSP slips at both plan limits", base, {
        "split slips": variants(base)["split slips"],
    }
