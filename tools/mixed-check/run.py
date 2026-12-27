#!/usr/bin/env python3
"""Run reproducible mixed 2025 returns through the Python oracle and BrightTax."""

import argparse
from collections import Counter, deque
from concurrent.futures import FIRST_COMPLETED, ProcessPoolExecutor, ThreadPoolExecutor, wait
from fractions import Fraction
from itertools import combinations, count, islice
import json
from os import cpu_count
from pathlib import Path
from random import Random
import subprocess
import sys
from tempfile import TemporaryDirectory
from time import monotonic

sys.dont_write_bytecode = True

from benefits import estimate_benefits
from social_assistance import assistance_cases
from cases import (LinkedReturnStop, adult_dependant_boundaries, agri_boundaries, allocation_cases, benefit_boundaries,
                   business_vehicle_boundaries, child_boundaries, child_care_boundaries,
                   business_investment_loss_boundaries, child_disability_boundaries, child_disability_care_boundaries,
                   child_care_study_boundaries, clergy_boundaries, co_owned_rental_boundaries, couple_boundaries, earlier_t4a_boundaries,
                   cpp_disability_boundaries, cpp_routing_boundaries, family_cwb_boundaries, foreign_income_boundaries, infirm_adult_boundaries,
                   foreign_pension_boundaries, foreign_pension_tax_boundaries, foreign_pension_variants,
                   sample_cpp_disability, sample_foreign_pension_tax,
                   equipment_cca_boundaries, farm_loss_boundaries, farm_machinery_boundaries, farming_boundaries,
                   farm_building_boundaries, farm_building_worked_cases,
                   farm_structure_boundaries, farm_structure_worked_cases,
                   farm_land_boundaries, farm_land_variants, farm_land_worked_cases,
                   fhsa_support_boundaries,
                   net_capital_loss_boundaries,
                   non_capital_loss_boundaries,
                   northern_boundaries, other_dependant_boundaries,
                   couple_joint_issuer_slips, home_sale_boundaries, home_sale_variants, joint_investment_boundaries,
                   spouse_home_boundaries, spouse_home_variant,
                   paired_pension_returns, pension_split_boundaries, pension_stop_boundaries,
                   refusal_probes, rental_carrying_case,
                   COUPLE_RENTAL_SALE, rental_depreciation_boundaries, rental_sale_boundaries, sole_rental_variant,
                   rdsp_boundaries, sample_benefits, sample_equipment_sales, sample_minimum_tax, sample_northern_residents,
                   sample_pension_stops,
                   sampled_return, security_options_boundaries, minimum_tax_payment_boundaries, equipment_sale_boundaries,
                   spousal_plan_boundaries,
                   split_income_boundaries, support_payment_boundaries, t3_boundaries, targeted,
                   t4_amount_boundaries, targeted_variants, variants, vehicle_cca_lease_boundaries,
                   t5013_boundaries, t5013_variants, t5013_worked_cases,
                   zero_capital_loss_variants)
from oracle import (JOINT_SLIP_CODES, LIMITS, ROOT, T3_AMOUNTS, T5_AMOUNTS, Ledger, Refusal, assistance_payment_parts,
                    boxes, calculate,
                    check_fixtures, cpp_disability_period, dividend_box_error, farm_is_building, farm_linked_sales,
                    joint_investment_activity, joint_slip, money, partner_rdsp,
                    printed_minimum_tax, rental_groups, rental_ownership,
                    transferred_amounts, whole_dollars)


BATCH_RUNNER = Path(__file__).with_name("engine-batch.mjs")
REFUSALS = {
    "joint investment conditions": {"JOINT_INVESTMENT_CONDITIONS"},
    "shared investments": {"SHARED_DIVIDENDS"},
    "t5Slips recipient type": {"T5_NOT_AN_INDIVIDUAL"},
    "t3Slips recipient type": {"T3_NOT_AN_INDIVIDUAL"},
    "home sale conditions": {"EARLY_PROPERTY", "HOME_SALE_CONDITIONS"},
    "home sale designation conditions": {"RESIDENCE_DESIGNATION"},
    "home sale flipped property": {"FLIPPED_PROPERTY"},
    "spouse home before birth": {"HOME_BEFORE_BIRTH"},
    "spouse home rollover": {"HOME_ROLLOVER"},
    "spouse home attribution": {"HOME_GAIN_ATTRIBUTION"},
    "FHSA activity": {"FHSA_ACTIVITY"},
    "FHSA withdrawal boxes": {"T4FHSA_OTHER"},
    "FHSA participation ended": {"FHSA_END"},
    "FHSA under 18": {"FHSA_UNDER_18"},
    "FHSA excess": {"FHSA_EXCESS"},
    "FHSA variable B": {"FHSA_EXCESS"},
    "disability supports conditions": {"DISABILITY_SUPPORTS_CONDITIONS"},
    "disability supports other income": {"DISABILITY_SUPPORTS_INCOME"},
    "northern additional residence conditions": {"NORTHERN_ADDITIONAL"},
    "northern travel conditions": {"NORTHERN_TRAVEL"},
    "northern travel benefit conditions": {"NORTHERN_BENEFITS"},
    "northern medical expense overlap": {"NORTHERN_MEDICAL"},
    "farming Agri programs": {"FARM_PROGRAMS"},
    "agri conditions": {"AGRI_CONDITIONS"},
    "negative Fund 2 withdrawal": {"AGRI_INVEST_NEGATIVE"},
    "T5013 conditions": {"T5013_CONDITIONS"},
    "T5013 stopping boxes": {"T5013_OTHER_BOX"},
    "T5013 investment category": {"T5013_INVESTMENT"},
    "T5013 at-risk loss": {"T5013_AT_RISK"},
    "T5013 partner scope": {"T5013_PARTNER"},
    "T5013 recipient": {"T5013_RECIPIENT"},
    "T5013 minor dividends": {"DIVIDENDS_UNDER_18"},
    "T5013 rental CCA charges": {"T5013_RENTAL_CCA"},
    "T5013 minimum tax details": {"T5013_MINIMUM_TAX"},
    "T5013 business loss carry": {"BUSINESS_LOSS_CARRY"},
    "partnership omitted or carryforward": {"LIMITED_PARTNERSHIP"},
    "farm land loss carry": {"FARM_LAND_LOSS_CARRY"},
    "farm land pre-1972": {"FARM_LAND_EARLY"},
    "farm land sale conditions": {"FARM_LAND_CONDITIONS"},
    "farm land qualification unknown": {"FARM_LAND_QUALIFICATION"},
    "farm land use unknown": {"FARM_LAND_USE"},
    "farm land claim conditions": {"FARM_LAND_DEDUCTION"},
    "farm land history unknown": {"FARM_LAND_HISTORY"},
    "other capital gains deduction": {"CAPITAL_GAINS_DEDUCTION"},
    "farming conditions": {"FARM_CONDITIONS"},
    "farming with another business": {"MULTIPLE_BUSINESSES"},
    "farming loss after inventory": {"FARM_LOSS"},
    "farm loss carry": {"FARM_LOSS_CARRY"},
    "business investment loss carry": {"BUSINESS_INVESTMENT_LOSS_CARRY"},
    "business investment loss conditions": {"BUSINESS_INVESTMENT_LOSS_CONDITIONS"},
    "clergy status": {"CLERGY_STATUS"},
    "clergy function": {"CLERGY_FUNCTION"},
    "clergy amounts": {"CLERGY_AMOUNTS"},
    "clergy costs": {"CLERGY_COSTS"},
    "clergy other claims exceed value": {"CLERGY_NO_REMAINDER"},
    "clergy part months": {"CLERGY_PART_MONTHS"},
    "clergy home office": {"CLERGY_HOME_OFFICE"},
    "other line 10400 income": {"OTHER_LINE_10400_INCOME"},
    "personal farm loss": {"FARM_PERSONAL"},
    "restricted farm loss conditions": {"RESTRICTED_FARM_LOSS_CONDITIONS"},
    "farming T4A custom work": {"T4A_048_SALES"},
    "farm CCA conditions": {"FARM_CCA_CONDITIONS"},
    "farm building disposition": {"FARM_BUILDING_SALE"},
    "farm building conditions": {"FARM_BUILDING_CONDITIONS"},
    "farm building class without sale": {"FARM_BUILDING_CLASS"},
    "farm building pre-1972": {"FARM_BUILDING_EARLY"},
    "farm building qualification unknown": {"FARM_BUILDING_QUALIFICATION"},
    "farm building selling expenses": {"FARM_BUILDING_COSTS"},
    "farm building shared parcel allocation": {"FARM_SHARED_LAND"},
    "farm equipment selling expenses": {"FARM_SALE_COSTS"},
    "security options outside scope": {"SECURITY_OPTIONS"},
    "T1212 conditions": {"DEFERRED_OPTIONS_CONDITIONS"},
    "medical wage-loss income": {"MEDICAL_WAGE_LOSS_PLAN"},
    "commission legal fees above cap": {"COMMISSION_LEGAL_FEES"},
    "minimum tax exceptions": {"MINIMUM_TAX_EXCEPTIONS"},
    "minimum tax negative basic": {"MINIMUM_TAX_NEGATIVE_BASIC"},
    "minimum tax negative SK": {"MINIMUM_TAX_NEGATIVE_SK"},
    "minimum tax foreign allocation": {"MINIMUM_TAX_FOREIGN_SPLIT"},
    "minimum tax unconfirmed carryover": {"MINIMUM_TAX_BALANCE"},
    "minimum tax carryover in year owed": {"MINIMUM_TAX_SAME_YEAR"},
    "minimum tax compensation repaid": {"MINIMUM_TAX_REPAYMENT"},
    "rental minimum tax": {"RENTAL_MINIMUM_TAX"},
    "moving deduction allocation": {"MOVING_CPP_ALLOCATION", "MOVING_EXPENSE_ALLOCATION"},
    "T4E stopping boxes": {"T4E_STOPPING_BOXES"},
    "multiple T4Es at 30%": {"T4E_MULTIPLE_REPAYMENTS"},
    "T5007 reporting": {"T5007_BOX11_REVIEW"},
    "T5007 student supports": {"T5007_STUDENT_SUPPORTS"},
    "T4A stopping boxes": {"T4A_OTHER_BOXES"},
    "T4RSP stopping boxes": {"T4RSP_OTHER_AMOUNTS"},
    "T4RSP conditions": {"T4RSP_CONDITIONS"},
    "T4A self-employment": {"SELF_EMPLOYMENT"},
    "retiring allowance transfer": {"RRSP_TRANSFER"},
    "rental conditions": {"RENTAL_CONDITIONS"},
    "rental exceptions": {"RENTAL_EXCEPTIONS"},
    "rental sale conditions": {"RENTAL_SALE_CONDITIONS"},
    "rental sale selling costs": {"RENTAL_SALE_COSTS"},
    "rental sale multiple pooled buildings": {"RENTAL_BUILDING_POOL"},
    "rental sale flipped property": {"FLIPPED_PROPERTY"},
    "rental negative total income": {"RENTAL_LOSS_CARRY"},
    "rental non-capital loss": {"RENTAL_LOSS_CARRY"},
    "moving conditions": {"MOVING_CONDITIONS"},
    "moving distance": {"MOVING_DISTANCE"},
    "moving purchase costs": {"MOVING_PURCHASE"},
    "moving negative net income": {"MOVING_NEGATIVE_INCOME"},
    "vehicle reimbursements": {"NEGATIVE_VEHICLE_EXPENSES"},
    "workers benefit full-time student": {"CWB_STUDY_CONFLICT"},
    "part-time disability exception": {"PART_TIME_DISABILITY"},
    "tips conditions": {"TIPS_CONDITIONS_NOT_MET"},
    "employment expenses conditions": {"EMPLOYMENT_EXPENSE_CONDITIONS"},
    "capital gains conditions": {"CAPITAL_GAINS_CONDITIONS_NOT_MET"},
    "negative OAS pension": {"NEGATIVE_OAS"},
    "CPP disability months missing": {"CPP_QPP_DISABILITY"},
    "CPP disability age": {"CPP_QPP_DISABILITY", "CPP_DISABILITY_AGE"},
    "CPP disability and retirement": {"CPP_DISABILITY_RETIREMENT"},
    "CPP benefits require review": {"CPP_BENEFITS"},
    "CPP retirement start": {"CPP_PENSION_STARTED"},
    "CPP death benefit": {"CPP_DEATH"},
    "high-income federal supplements": {"SUPPLEMENT_DEDUCTION"},
    "business negative total income": {"BUSINESS_LOSS_CARRY"},
    "business non-capital loss": {"BUSINESS_LOSS_CARRY"},
    "business CCA conditions": {"BUSINESS_CCA_CONDITIONS"},
    "self-employment conditions": {"BUSINESS_CONDITIONS"},
    "business CPP election": {"SELF_CPP_ELECTION"},
    "separate business CPP month": {"SELF_CPP_MONTH"},
    "T4A box020 sales": {"T4A_020_SALES"},
    "T4A box048 sales": {"T4A_048_SALES"},
    "pension plan unknown": {"T4A_LUMP_SUM_PLAN"},
    "RRIF box 22 at 65": {"T4RIF_BOX22_CONFLICT"},
    "negative T4A pension": {"NEGATIVE_T4A_PENSION"},
    "negative RRIF": {"NEGATIVE_T4RIF"},
    "pension after death": {"PENSION_SPOUSE_DEATH"},
    "employee GST conditions": {"EMPLOYEE_GST_CONDITIONS"},
    "couple CWB unavailable": {"PARTNER_CWB"},
    "CWB basic without personal work": {"CWB_NO_WORKING_INCOME"},
    "CWB partner death": {"CWB_PARTNER_DIED"},
    "CWB partner exempt income": {"CWB_PARTNER_EXEMPT_INCOME"},
    "couple RC210 allocation": {"CWB_BOX_10_CHOICE"},
    "couple RC210 claimant conflict": {"CWB_BOX_10_CONFLICT"},
    "marital change in 2025": {"PARTNER_STATUS_CHANGED"},
    "partner amount conditions": {"PARTNER_CONDITIONS"},
    "partner apart": {"PARTNER_APART"},
    "partner caregiver": {"PARTNER_INFIRMITY"},
    "other person split income": {"OTHER_PERSON_SPLIT_INCOME"},
    "net capital loss conditions": {"NET_CAPITAL_LOSS_CONDITIONS"},
    "foreign pension conditions": {"FOREIGN_PENSION_CONDITIONS"},
    "foreign pension exemption unknown": {"FOREIGN_PENSION_EXEMPTION"},
    "foreign pension source unknown": {"FOREIGN_PENSION_SOURCE"},
    "foreign pension tax unknown": {"FOREIGN_PENSION_TAX_UNKNOWN"},
    "foreign pension tax conditions": {"FOREIGN_PENSION_TAX_CONDITIONS"},
    "foreign pension split with credit": {"FOREIGN_PENSION_SPLIT"},
    "U.S. Social Security history": {"US_SOCIAL_SECURITY_HISTORY"},
    "foreign income conditions": {"FOREIGN_INCOME_CONDITIONS"},
    "foreign country breakdown": {"FOREIGN_COUNTRY_SPLIT"},
    "T3 conditions": {"T3_CONDITIONS"},
    "T3 stopping boxes": {"T3_OTHER_BOX"},
    "T3 minor dividends": {"DIVIDENDS_UNDER_18"},
    "partner nonresident": {"PARTNER_NON_RESIDENT"},
    "partner social assistance": {"PARTNER_SOCIAL_ASSISTANCE"},
    "partner medical adjustments": {"PARTNER_MEDICAL_ADJUSTMENTS"},
    "partner plan contributions": {"PARTNER_PLAN_CONTRIBUTIONS"},
    "spousal plan income": {"SPOUSAL_PLAN_INCOME"},
    "spousal plan conditions": {"SPOUSAL_PLAN_CONDITIONS"},
    "spousal RRIF split withholding": {"SPOUSAL_RRIF_SPLIT"},
    "RDSP income": {"RDSP_INCOME"},
    "RDSP repayment conditions": {"RDSP_REPAYMENT"},
    "partner RDSP workers benefit": {"RDSP_PARTNER_NET"},
    "partner RDSP medical supplement": {"RDSP_PARTNER_NET"},
    "partner investments": {"PARTNER_INVESTMENTS"},
    "partner receipts": {"PARTNER_RECEIPTS"},
    "partner transfers unavailable": {"PARTNER_TRANSFERS"},
    "deductible support": {"SUPPORT_PAID"},
    "support received needs review": {"SUPPORT_RECEIVED"},
    "support conditions": {"SUPPORT_CONDITIONS"},
    "support received shortfall": {"SUPPORT_RECEIVED_SHORTFALL"},
    "non-capital loss conditions": {"NON_CAPITAL_LOSS_CONDITIONS"},
    "non-capital loss minimum tax": {"NON_CAPITAL_LOSS_MINIMUM_TAX"},
    "other-year losses need review": {"LOSSES_OF_OTHER_YEARS"},
    "bankruptcy": {"BANKRUPTCY"},
    "pension split without partner": {"PENSION_SPLIT_PARTNER"},
    "pension split conditions": {"PENSION_SPLIT_CONDITIONS"},
    "split mixed non-pension withholding": {"PENSION_SPLIT_MIXED_TAX"},
    "eligible dependant with a partner": {"ELIGIBLE_DEPENDANT_PARTNER"},
    "eligible dependant conditions": {"ELIGIBLE_DEPENDANT_CONDITIONS"},
    "workers benefit with children": {"CWB_CHILDREN"},
    "child infirmity": {"CHILD_INFIRMITY"},
    "child support payable": {"CHILD_SUPPORT_PAYABLE"},
    "child care Part D": {"CHILD_CARE_PART_D"},
    "disputed child claim": {"SHARED_CUSTODY_DISAGREEMENT"},
    "SK child claim exceptions": {"CHILD_AMOUNT_EXCEPTIONS"},
}


def earlier_t4a_variants(inputs, ledger, **features):
    results = {}
    for section in ("selfEmployment", "farming"):
        entry = inputs.get(section) or {}
        if "t4aReportedEarlier" not in entry:
            continue
        without = inputs | {section: {key: value for key, value in entry.items() if key != "t4aReportedEarlier"}}
        candidates = {"earlier T4A: omit the entry": without}
        box = "box020" if entry.get("kind") == "commission" else "box048"
        earlier = money(entry, "t4aReportedEarlier")
        if earlier and earlier == boxes(inputs.get("t4aSlips", ()), box):
            # The late slip has no current fees. Retain any withholding
            # and every unrelated box, even on the same slip.
            candidates["earlier T4A: retain withholding with no current fees"] = without | {
                "t4aSlips": [slip | {box: "0.00"} for slip in inputs["t4aSlips"]]}
        for name, candidate in candidates.items():
            try:
                other, refusal = calculate(candidate, **features)
            except Refusal:
                continue
            if not refusal:
                if ledger != other:
                    raise ValueError(f"Oracle amounts changed in {name}")
                results[name] = candidate
    return results


def sole_owner_investment_variant(inputs, ledger, **features):
    active, interest = joint_investment_activity(inputs)
    if not (active or interest):
        return {}

    def unmark(entry, code=None):
        return {key: value for key, value in entry.items() if key not in ("joint", code)}

    variant = {key: value for key, value in inputs.items() if key != "jointInvestmentConditions"}
    all_slip_codes = JOINT_SLIP_CODES | {"t5013Slips": None}
    for collection, code in all_slip_codes.items():
        if slips := inputs.get(collection):
            variant[collection] = [unmark(slip, code) if joint_slip(slip, collection) else slip for slip in slips]
    for section in ("dividendsWithoutSlip", "otherInterest"):
        if entry := inputs.get(section):
            variant[section] = unmark(entry)
    if entries := inputs.get("foreignIncome"):
        variant["foreignIncome"] = [unmark(entry) for entry in entries]
    if gains := inputs.get("capitalGains"):
        variant["capitalGains"] = gains | {"dispositions": [unmark(sale) for sale in gains.get("dispositions", [])]}
    # The marked slip can have one cent of extra rounding room. Some
    # directed shares are valid only when the joint marker is present.
    if any(dividend_box_error(slip, collection) for collection in all_slip_codes
           for slip in variant.get(collection) or ()):
        return {}
    other, refusal = calculate(variant, **features)
    if refusal or ledger != other:
        raise ValueError("The same investment amounts changed the oracle return when the joint markers were removed")
    return {"joint investments as sole-owner shares": variant}


def other_real_estate_sales(inputs):
    """Other land dispositions which share Schedule 3 line 13599."""
    yield from (sale for sale in inputs.get("homeSales") or () if sale["type"] == "investmentLand")
    yield from (parcel for parcel in inputs.get("farmLandSales") or () if parcel["qualified"] == "no")


def rental_sale_check(inputs):
    rental = inputs.get("rentalIncome") or {}
    classes = (rental.get("cca") or {}).get("classes", ())
    sales = [sale for row in classes for sale in row.get("dispositions", ())]
    equipment = [sale for key in ("businessCca", "farmCca") for row in (inputs.get(key) or {}).get("classes", ())
                 for sale in row.get("dispositions") or () if "landSale" not in sale]
    farm_sale = farm_linked_sales(inputs)
    if not sales and not equipment and not farm_sale.classes:
        return None
    net = sum(money(sale, "proceeds") - money(sale, "sellingExpenses")
              + money(sale.get("land"), "proceeds") - money(sale.get("land"), "adjustedCostBase", "sellingExpenses")
              for sale in sales)
    other_sales = (sale for sale in inputs.get("homeSales") or () if sale["type"] == "investmentLand")
    if not farm_sale.classes:
        other_sales = other_real_estate_sales(inputs)
    other_land = sum(money(sale, "proceeds") - money(sale, "adjustedCostBase", "outlaysAndExpenses")
                     for sale in other_sales)
    for sale in equipment:
        proceeds = money(sale, "proceeds") - money(sale, "sellingExpenses")
        net += proceeds
        if (inputs.get("farming") or {}).get("agriPrograms"):
            capped = min(proceeds, money(sale, "capitalCost"))
            net += whole_dollars(capped) - capped
    if farm_sale.classes:
        net += sum(money(parcel, "proceeds") - money(parcel, "adjustedCostBase", "outlaysAndExpenses")
                   for parcel in inputs["farmLandSales"])
        net += sum(money(sale, "proceeds") - money(sale, "sellingExpenses")
                   for row in inputs["farmCca"]["classes"] for sale in row["dispositions"] if "landSale" in sale)
        if (inputs.get("farming") or {}).get("agriPrograms"):
            net += sum(whole_dollars(building.capped) - building.capped
                       for group in farm_sale.classes.values() for building in group)
    return {"netProceedsMinusLandBasis": net, "otherLandGain": other_land, "farmBuildings": bool(farm_sale.classes)}


def prepare(case, invariant_stride, **features):
    kind, name, inputs, parts, *facts = case
    # Compare the engine only with what can be inferred from the same entries.
    # The allocation examples also have separate, known workplace facts.
    if kind == "allocation":
        allocated_expenses, expected_balance = facts
        actual, _ = calculate(inputs, new_work_expenses=allocated_expenses)
        if actual["T1", "", "167"] != expected_balance:
            raise ValueError(f"Check the known workplace balance for {name}")
    alternatives = ()
    try:
        ledger, refusal = calculate(inputs, **features)
    except Refusal as error:
        ledger, refusal = {}, str(error)
        alternatives = error.alternatives
        # A known pay-side Schedule 8 stop can be checked even if another
        # form prevented the oracle from reaching the CPP calculation.
        slips = inputs.get("t4Slips") or ()
        pensionable = any(money(slip, "box14" if slip.get("box26") is None else "box26") for slip in slips)
        pay = bool(boxes(slips, "box14") or pensionable)
        if pay and money(inputs.get("t4aP"), "box16"):
            try:
                cpp_disability_period(inputs, pay, pensionable, False, False, 0)
            except Refusal as cpp_error:
                alternative = str(cpp_error)
                if alternative not in (refusal, *alternatives):
                    alternatives = (*alternatives, alternative)
    if kind == "couple setup stop" and refusal != facts[0]:
        raise ValueError(f"Couple {name} setup stop did not reproduce: {refusal}")
    if kind in ("farm land worked", "T5013 worked", "farm building worked", "farm structure worked"):
        if isinstance(facts[0], str):
            if refusal != facts[0]:
                raise ValueError(f"{name}: expected {facts[0]}, got {refusal}")
        else:
            if refusal:
                raise ValueError(f"Worked case {name} unexpectedly stopped: {refusal}")
            for (form, part), rows in facts[0].items():
                for row, amount in rows.items():
                    key = (form, part, str(row))
                    if ledger.get(key) != amount:
                        raise ValueError(f"{name}: {key} is {ledger.get(key)}, worked amount is {amount}")
    expected = None if refusal else ({"|".join(key): amount for key, amount in ledger.items()
                                      if key[0] != "T691" and not isinstance(amount, Fraction)} |
                                     {"|".join(key): amount for key, amount in printed_minimum_tax(ledger).items()})
    rental_loss = ledger.get(("T1", "", "12600"), 0) < 0
    amt_part = "T691", "Part 5"
    if kind == "rental bound":
        exact, exact_refusal = calculate(inputs, rental_carrying=0)
        if (refusal != "rental minimum tax" or exact_refusal is not None
                or ledger[(*amt_part, "11")] != 1 or exact[(*amt_part, "11")] != 0
                or exact["T1", "", "167"] != 9381414):
            raise ValueError(f"Check the exact and upper-bound results for {name}")
    check_properties = (invariant_stride and kind == "random" and name % invariant_stride == 0
                        and refusal is None)
    transformed = variants(inputs, partner_transfers=features.get("partner_transfers", True),
                           foreign_income=features.get("foreign_income", True),
                           t3_slips=features.get("t3_slips", True),
                           business_cca=features.get("business_cca", True),
                           support_payments=features.get("support_payments", True),
                           non_capital_losses=features.get("non_capital_losses", True),
                           vehicle_cca_lease=features.get("vehicle_cca_lease", True),
                           rental_depreciation=features.get("rental_depreciation", True)) if check_properties else {}
    if kind == "property":
        transformed = facts[0]
    if not refusal:
        transformed.update(earlier_t4a_variants(inputs, ledger, **features))
        transformed.update(sole_owner_investment_variant(inputs, ledger, **features))
    if ledger:
        amt = ledger[(*amt_part, "3")] - ledger[(*amt_part, "4")]
        repayment = inputs.get("rrspRepayments")
        shortfall = any(money(repayment, f"{plan}Required") > money(repayment, f"{plan}Designated")
                        for plan in ("hbp", "llp"))
        withdrawals = boxes(inputs.get("t4rspSlips", []), "box16", "box22", "box26", "box28")
        ei_chart = ledger.get(("T4E", "Repayment chart", "4"), 0)
        oas_chart = ledger.get(("5000-D1", "Line 23500 worksheet", "19"), 0)
        net, before = (ledger["T1", "", key] for key in ("23600", "23400"))
        active_oas = bool(money(inputs.get("t4aOas"), "box18") or ledger["T1", "", "14600"])
        federal_age = LIMITS["federal_age"]
        sk_age = LIMITS["sk_age"]
        age = 2025 - inputs["birthYear"]
        months = ledger.get(("S8", "Part 2", "A"))
        senior = age >= 65
        business = ledger.get(("T1", "", "27"), 0)
        business_cpp = ledger["T1", "", "42100"]
        employment = ledger["T1", "", "10100"]
        pension_credit = ledger["T1", "", "31400"]
        gst = ledger["T1", "", "45700"]
        partner = inputs.get("partner")
        family_med = ledger.get(("5000-D1", "Line 45200 worksheet", "6"), net + money(partner, "netIncome"))
        threshold_signals = {
            "minimum tax within one cent": abs(amt) <= 1 and ledger[(*amt_part, "1")] > 0,
            "minimum tax owed and calculated": not refusal and ledger.get(("T691", "Part 6", "14"), 0) > 0,
            "minimum tax carryover claimed": ledger.get(("T1", "", "40427"), 0) > 0,
            "minimum tax carryover expires in 2025": getattr(ledger, "amt_visible", False)
                and ledger.get(("T691", "Part 8", "16"), 0) > 0,
            "EI repayment chart": ("T4E", "Repayment chart", "4") in ledger,
            "EI repayment positive": ei_chart > 0,
            "OAS repayment positive": oas_chart > 0,
            "both EI and OAS repayments positive": ei_chart > 0 and oas_chart > 0,
            "OAS repayment limited by benefits": oas_chart > 0 and oas_chart ==
                ledger.get(("5000-D1", "Line 23500 worksheet", "5")),
            "OAS recovery on 23200": money(inputs.get("t4aOas"), "box20") > 0,
            "CPP election omitted on zero pensionable earnings": ledger.cpp_election_omitted,
            "GIS deducted": ledger["T1", "", "14600"] > 0 and ledger["T1", "", "25000"] > 0,
            "OAS within four cents of $93,454 before EI": active_oas and abs(before - LIMITS["oas_repayment"][0]) <= 4,
            "OAS within four cents of $93,454 after EI": active_oas and abs(before - ei_chart - LIMITS["oas_repayment"][0]) <= 4,
            "federal age amount full": senior and ledger["T1", "", "30100"] == federal_age[0],
            "federal age amount partial": senior and 0 < ledger["T1", "", "30100"] < federal_age[0],
            "federal age amount zero": senior and ledger["T1", "", "30100"] == 0,
            "SK age amount full": senior and ledger["SK428", "", "58080"] == sk_age[0],
            "SK age amount partial": senior and 0 < ledger["SK428", "", "58080"] < sk_age[0],
            "SK age amount zero": senior and ledger["SK428", "", "58080"] == 0,
            **{f"{name} age {bound}, within four cents": senior and abs(net - limits[index]) <= 4
               for name, limits in (("federal", federal_age), ("SK", sk_age))
               for bound, index in (("phase-out start", 1), ("cut-off", 2))},
            "explicit moving expenses share": inputs.get("movingExpenses", {}).get("newWorkExpenses") is not None
                if inputs.get("movingExpenses") else False,
            "explicit moving tips share": inputs.get("movingExpenses", {}).get("newWorkTips") is not None
                if inputs.get("movingExpenses") else False,
            "EI repayment within two cents of $82,125": abs(ledger["T1", "", "23400"] - LIMITS["ei_repayment"][0]) <= 2
                and any(slip.get("box7") == "30%" for slip in inputs.get("t4eSlips", [])),
            "rental loss with nonnegative income after deductions": rental_loss,
            "RRSP shortfall with taxable withdrawal": bool(withdrawals and shortfall),
            "basic personal reduced": ledger["T1", "", "30000"] < 1612900,
            "donation limit reached": ledger.get(("Schedule 9", "", "5"), 0) > ledger.get(("Schedule 9", "", "9"), 0),
            "medical supplement positive": ledger["T1", "", "45200"] > 0,
            "medical supplement maximum": ledger["T1", "", "45200"] == 150400,
            "CWB positive": ledger["T1", "", "45300"] > 0,
            "moving costs carry forward": ledger.get(("T1-M", "", "30"), 0) > 0,
            "home office costs carry forward": ledger.get(("T777", "", "55"), 0) > 0,
            "CPP first band maximum": bool(months) and ledger.get(("S8", "Part 3", "5")) == ledger["S8", "Part 2", "B"],
            "CPP second band maximum": bool(months) and ledger.get(("S8", "Part 3", "4")) == ledger["S8", "Part 2", "C"],
            "EI earnings maximum": ledger.get(("T2204", "", "3")) == 6570000,
            "federal bracket " + str(ledger["T1", "", "71"] // 100): True,
            "SK bracket " + str(ledger["SK428", "", "3"] // 100): True,
            "positive self-employment with T4 pay": business > 0 and employment > 0,
            "Part 4 CPP payable": business_cpp > 0 and not employment,
            "Part 5 CPP payable": business_cpp > 0 and employment > 0,
            "Part 5 CPP with overpayment": ("S8", "Part 5", "50") in ledger and ledger["T1", "", "44800"] > 0,
            "both enhanced CPP deductions": ledger["T1", "", "22200"] > 0 and ledger["T1", "", "22215"] > 0,
            "business profit with EI repayment": business > 0 and ei_chart > 0,
            "business profit with OAS repayment": business > 0 and oas_chart > 0,
            "business profit with both repayments": business > 0 and ei_chart > 0 and oas_chart > 0,
            "business profit with CWB": business > 0 and ledger["T1", "", "45300"] > 0,
            "business loss with CWB": business < 0 and ledger["T1", "", "45300"] > 0,
            "business profit at minimum tax boundary": business > 0 and abs(amt) <= 1 and ledger[(*amt_part, "1")] > 0,
            "federal pension amount maximum": pension_credit == LIMITS["pension_amount_caps"][0],
            "SK pension amount maximum": ledger["SK428", "", "58360"] == LIMITS["pension_amount_caps"][1],
            "pension and federal age amounts": pension_credit > 0 and ledger["T1", "", "30100"] > 0,
            "pension and SK age amounts": pension_credit > 0 and ledger["SK428", "", "58080"] > 0,
            "GST370 with employment expenses": gst > 0 and ledger["T1", "", "22900"] > 0,
            "GST370 with dues": gst > 0 and ledger["T1", "", "21200"] > 0,
            "GST370 with moving deduction": gst > 0 and ledger["T1", "", "21900"] > 0,
            "federal partner amount positive": ledger["T1", "", "30300"] > 0,
            "federal partner amount with reduced BPA": ledger["T1", "", "30300"] > 0 and ledger["T1", "", "30000"] < 1612900,
            "SK partner amount positive": ledger.get(("SK428", "", "58120"), 0) > 0,
            "SK partner amount at cap": ledger.get(("SK428", "", "58120")) == LIMITS["sk_partner"][1],
            "SK partner amount only": ledger.get(("SK428", "", "58120"), 0) > 0 and not ledger["T1", "", "30300"],
            "partner medical supplement": bool(partner) and ledger["T1", "", "45200"] > 0,
            "partner medical family income near phase-out start": bool(partner) and abs(family_med - LIMITS["medical"][4]) <= 1,
            "partner medical family income near upper limit": bool(partner) and abs(family_med - LIMITS["medical"][3]) <= 1,
            "partner medical credit": bool(partner) and ledger["T1", "", "33200"] > 0,
            "partner both age and federal partner amounts": ledger["T1", "", "30300"] > 0 and ledger["T1", "", "30100"] > 0,
            "partner minimum tax within one cent": bool(partner) and abs(amt) <= 1 and ledger[(*amt_part, "1")] > 0,
            "positive couple CWB": bool(partner) and ledger["T1", "", "45300"] > 0,
            "positive couple CWB advance": bool(partner) and ledger["T1", "", "41500"] > 0,
            "positive federal transfer": ledger["T1", "", "32600"] > 0,
            "positive SK transfer": ledger["SK428", "", "58640"] > 0,
            "couple CWB and transfer": bool(partner) and ledger["T1", "", "45300"] > 0
                and (ledger["T1", "", "32600"] > 0 or ledger["SK428", "", "58640"] > 0),
            "medical supplement and transfer": ledger["T1", "", "45200"] > 0
                and (ledger["T1", "", "32600"] > 0 or ledger["SK428", "", "58640"] > 0),
            "positive eligible dependant amount 30400": ledger["T1", "", "30400"] > 0,
            "positive SK eligible dependant amount 58160": ledger.get(("SK428", "", "58160"), 0) > 0,
            "positive SK child amount 58210": ledger.get(("SK428", "", "58210"), 0) > 0,
            "positive SK child transfer entry 59010": ledger.get(("Schedule SK(S2)", "", "59010"), 0) > 0,
        }
        if money(inputs.get("t4aOas"), "box23"):
            threshold_signals.update({
                "OAS Quebec withholding": True,
                "OAS Quebec withholding without box 22": not money(inputs["t4aOas"], "box22"),
                "OAS Quebec withholding with prior OAS recovery": money(inputs["t4aOas"], "box20") > 0,
                "OAS Quebec withholding with supplements": ledger["T1", "", "14600"] > 0,
                "OAS Quebec withholding with current OAS repayment": oas_chart > 0,
                "OAS Quebec withholding with pension split": bool(ledger["T1", "", "21000"] or ledger["T1", "", "11600"]),
            })
        support_paid = ledger["T1", "", "22000"]
        support_received = ledger["T1", "", "12800"]
        if inputs.get("supportPayments"):
            threshold_signals.update({
                "taxable support received": support_received > 0,
                "deductible support paid": support_paid > 0,
                "both support amounts affect net income": support_paid > 0 and support_received > 0,
                "support with workers benefit": ledger["T1", "", "45300"] > 0,
                "support with positive OAS repayment": oas_chart > 0,
                "support with eligible dependant": ledger["T1", "", "30400"] > 0,
                "support with child care deduction": ledger["T1", "", "21400"] > 0,
                "support with partner": bool(partner),
                "support with minimum tax within one cent": threshold_signals["minimum tax within one cent"],
            })
        prior_loss = ledger.get(("T1", "", "25200"), 0)
        if prior_loss:
            upper_delta = ledger.prior_loss_amt_upper_delta
            threshold_signals.update({
                "25200 with positive 25300": ledger.get(("T1", "", "25300"), 0) > 0,
                "25200 with support affecting net income": support_paid > 0 or support_received > 0,
                "25200 with business loss": business < 0,
                "25200 with rental loss": rental_loss,
                "25200 with positive OAS repayment": oas_chart > 0,
                "25200 with workers benefit": ledger["T1", "", "45300"] > 0,
                "25200 with positive foreign tax credit": ledger.get(("T1", "", "40500"), 0) > 0,
                "25200 with partner": bool(partner),
                "25200 with minimum tax within one cent": threshold_signals["minimum tax within one cent"],
                "25200 worst case within one cent": upper_delta is not None and abs(upper_delta) <= 1,
                "25200 minimum tax worst-case refusal": refusal == "non-capital loss minimum tax",
            })
        if cca := inputs.get("businessCca"):
            claim = sum(ledger.get(("T2125", f'Area A, Class {row["class"]}', "21"), 0) for row in cca["classes"])
            claimed_classes = {row["class"] for row in cca["classes"]
                               if ledger.get(("T2125", f'Area A, Class {row["class"]}', "21"), 0) > 0}
            threshold_signals.update({
                **{f"positive equipment CCA, class {number}": number in claimed_classes
                   for number in LIMITS["equipment_cca"]},
                "positive equipment CCA in all three classes": len(claimed_classes) == 3,
                "equipment CCA in a short fiscal period": claim > 0 and cca["days"] < 365,
                "equipment CCA with chosen amount": claim > 0 and any(
                    row.get("claim") is not None and money(row, "claim") > 0 for row in cca["classes"]),
                "equipment CCA with business vehicle": claim > 0 and ledger.get(("T2125", "", "9281"), 0) > 0,
                "equipment CCA with home office": claim > 0 and ledger.get(("T2125", "", "7M"), 0) > 0,
                "equipment CCA with home office carryforward": claim > 0 and ledger.get(("T2125", "", "7O"), 0) > 0,
                "equipment CCA with employment": claim > 0 and employment > 0,
                "equipment CCA with earnings near $3,500": claim > 0
                    and abs(employment + business - LIMITS["cpp"][2]) <= 25,
                "equipment CCA with business loss": claim > 0 and business < 0,
                "equipment CCA with partner": claim > 0 and bool(partner),
                "equipment CCA with workers benefit": claim > 0 and ledger["T1", "", "45300"] > 0,
                "equipment CCA with OAS repayment": claim > 0 and oas_chart > 0,
                "equipment CCA with minimum tax within one cent": claim > 0
                    and threshold_signals["minimum tax within one cent"],
                "equipment CCA with T3": claim > 0 and bool(inputs.get("t3Slips")),
            })
        vehicle = inputs.get("businessVehicle") or {}
        vehicle_cca = vehicle.get("cca")
        lease = vehicle.get("lease")
        rental_cca = (inputs.get("rentalIncome") or {}).get("cca")
        rental_claim = ledger.get(("T776", "Area A", "ii"), 0)
        joint_sources, joint_interest = joint_investment_activity(inputs)
        if joint_sources or joint_interest:
            threshold_signals.update({f"joint source {label}": True for label in joint_sources | joint_interest})
            threshold_signals.update({
                "joint interest only without confirmation": bool(joint_interest) and not joint_sources
                    and inputs.get("jointInvestmentConditions") is None,
                "joint investments with benefits requested": bool(inputs.get("benefits")),
                "joint investments with minimum tax within one cent": threshold_signals["minimum tax within one cent"],
                "joint investments with OAS repayment": oas_chart > 0,
            })
        if inputs.get("homeSales"):
            designation = ledger.get(("Schedule 3", "", "17900"))
            holding = ledger.get(("Schedule 3", "", "17905"))
            threshold_signals.update({
                **{f"home sale designation box {box}": box == designation for box in (1, 2, 3)},
                "home sale 17905 yes": holding == 1, "home sale 17905 no": holding == 0,
                "home sale with investment land loss": ledger.get(("Schedule 3", "", "13800"), 0) < 0,
                "home sale with adjusted proceeds and basis": any(sale["type"] == "personalLand"
                    and money(sale, "proceeds") < 100000 and money(sale, "adjustedCostBase") < 100000
                    for sale in inputs["homeSales"]),
                "home sale with positive 15800": ledger.get(("Schedule 3", "", "15800"), 0) > 0,
                "home sale with OAS repayment": oas_chart > 0,
                "home sale with benefits requested": bool(inputs.get("benefits")),
                "home sale with minimum tax within one cent": threshold_signals["minimum tax within one cent"],
            })
            transfers = [(sale, sale["spouseTransfer"]) for sale in inputs["homeSales"] if sale.get("spouseTransfer")]
            if transfers:
                threshold_signals.update({f"home rollover designation box {box}": box == designation for box in (1, 2, 3)})
                threshold_signals.update({
                    "home rollover after death": any(transfer["kind"] == "death" for _, transfer in transfers),
                    "home rollover during life": any(transfer["kind"] == "living" for _, transfer in transfers),
                    "home rollover originally joint": any(transfer["joint"] for _, transfer in transfers),
                    "home rollover originally sole": any(not transfer["joint"] for _, transfer in transfers),
                    "home rollover with both costs": any(money(sale, "adjustedCostBase") and money(transfer, "adjustedCostBase")
                                                         for sale, transfer in transfers),
                    "home rollover with short ownership": holding == 1,
                    "home rollover with another sale": len(inputs["homeSales"]) > 1,
                    "home rollover with benefits requested": bool(inputs.get("benefits")),
                    "home rollover with OAS repayment": oas_chart > 0,
                    "home rollover with minimum tax within one cent": threshold_signals["minimum tax within one cent"],
                })
        shared_rentals = [part for form, part, row in ledger if form == "T776" and row == "2"
                          and (not part or part.startswith("Rental "))]
        if shared_rentals:
            group_nets = [value for (form, part, row), value in ledger.items()
                          if form == "T776" and part.startswith("Rental ") and row == "5"]
            threshold_signals.update({
                "shared rental with own expenses": any(ledger["T776", part, "9945"] > 0 for part in shared_rentals),
                "shared rental with profit reversed by own expenses": any(
                    ledger["T776", part, "2"] > 0 > ledger["T776", part, "5"] for part in shared_rentals),
                "shared rental with both profitable and loss groups": min(group_nets, default=0) < 0 < max(group_nets, default=0),
                "shared rental CCA reaches combined amount 5": rental_claim > 0 and not ledger.get(("T1", "", "12600"), 0),
                "shared rental with benefits requested": bool(inputs.get("benefits")),
                "shared rental minimum tax within one cent": threshold_signals["minimum tax within one cent"],
                "shared rental positive T691 row 7 bound": ledger["T691", "Part 1", "7"] > 0,
            })
        vehicle_claim = ledger.get(("T2125", f"Area A, Class {(vehicle_cca or {}).get('class')}", "21"), 0)
        lease_claim = ledger.get(("T2125", "Chart C", "28"), 0)
        for feature_name, active in (("vehicle CCA", vehicle_claim), ("vehicle lease", lease_claim),
                                     ("rental CCA", rental_claim)):
            if active:
                threshold_signals.update({
                    f"positive {feature_name}": True,
                    f"{feature_name} with equipment CCA": bool(inputs.get("businessCca")),
                    f"{feature_name} with business loss": business < 0,
                    f"{feature_name} with line 25200": ledger.get(("T1", "", "25200"), 0) > 0,
                    f"{feature_name} with support": any(
                        ledger.get(("T1", "", row), 0) > 0 for row in ("12800", "22000")),
                    f"{feature_name} with partner": bool(partner),
                    f"{feature_name} with workers benefit": ledger["T1", "", "45300"] > 0,
                    f"{feature_name} with OAS repayment": oas_chart > 0,
                    f"{feature_name} with minimum tax within one cent": threshold_signals["minimum tax within one cent"],
                })
        if vehicle_cca:
            threshold_signals[f"positive vehicle CCA Class {vehicle_cca['class']}"] = vehicle_claim > 0
        if lease:
            threshold_signals[f"positive vehicle lease started {lease['year']}"] = lease_claim > 0
            for row in ("26", "27"):
                threshold_signals[f"vehicle lease limited by Chart C row {row}"] = (
                    lease_claim > 0 and lease_claim == ledger["T2125", "Chart C", row])
        own_rdsp = ledger["T1", "", "12500"]
        own_rdsp_repayment = money(inputs.get("rdspRepayment"), "amount")
        spouse_rdsp, spouse_rdsp_repayment = partner_rdsp(partner)
        if own_rdsp or own_rdsp_repayment or spouse_rdsp or spouse_rdsp_repayment:
            adjusted = before - own_rdsp + own_rdsp_repayment
            thresholds = [LIMITS["ei_repayment"][0]] if ledger["T1", "", "11900"] else []
            if active_oas:
                thresholds.append(LIMITS["oas_repayment"][0])
            threshold_signals.update({
                "RDSP person income": own_rdsp > 0, "RDSP person repayment": own_rdsp_repayment > 0,
                "RDSP partner income": spouse_rdsp > 0, "RDSP partner repayment": spouse_rdsp_repayment > 0,
                "RDSP on both returns": bool((own_rdsp or own_rdsp_repayment) and (spouse_rdsp or spouse_rdsp_repayment)),
                "RDSP and only printed 23500 test": any(before > limit >= adjusted for limit in thresholds),
                "RDSP and only adjusted 23500 test": any(adjusted > limit >= before for limit in thresholds),
                "RDSP and line 25000 deduction": ledger["T1", "", "25000"] > 0,
                "RDSP and positive CWB": ledger["T1", "", "45300"] > 0,
                "RDSP and medical supplement": ledger["T1", "", "45200"] > 0,
                "RDSP and benefits requested": inputs.get("benefits") is not None,
            })
        spousal = any(slip.get("spousal") for key in ("t4rspSlips", "t4rifSlips") for slip in inputs.get(key) or ())
        if spousal or inputs.get("spousalPlan"):
            part1 = ("T2205", "", "1") in ledger
            part2 = ("T2205", "", "13") in ledger
            threshold_signals.update({
                "spousal plan Part 1 only": part1 and not part2,
                "spousal plan Part 2 only": part2 and not part1,
                "spousal plan both parts": part1 and part2,
                "spousal plan past amounts at row 7": ledger.get(("T2205", "", "7"), 0) > 0,
                "spousal plan copied attribution": money(inputs.get("spousalPlan"), "line10", "line21") > 0,
                "spousal slip without partner": spousal and not partner,
                "spousal plan with pension splitting": bool(ledger["T1", "", "11600"] or ledger["T1", "", "21000"]),
                "spousal plan with RDSP": bool(own_rdsp or own_rdsp_repayment or spouse_rdsp or spouse_rdsp_repayment),
            })
        if rental_cca:
            threshold_signals.update({
                f"positive rental CCA Class {part.removeprefix('Area A, Class ').split(',')[0]}": True
                for form, part, row in ledger
                if form == "T776" and part.startswith("Area A, Class ") and row == "21"
                and ledger[form, part, row] > 0
            })
            threshold_signals.update({
                "positive vehicle and rental CCA": bool(vehicle_claim and rental_claim),
                "positive vehicle lease and rental CCA": bool(lease_claim and rental_claim),
                "rental CCA reaches net rental income": rental_claim > 0 and not ledger.get(("T1", "", "12600"), 0),
                "rental CCA on T691 row 5 with zero row 7": rental_claim > 0
                    and ledger["T691", "Part 1", "5"] >= rental_claim and not ledger["T691", "Part 1", "7"],
            })
            sold_classes = [row for row in rental_cca["classes"] if row.get("dispositions")]
            for row in sold_classes:
                threshold_signals[f"rental sale Class {row['class']}"] = True
            if sold_classes:
                rental_lines = [(row, amount) for (form, _, row), amount in ledger.items() if form == "T776"]
                threshold_signals.update({
                    "rental sale has recapture": any(row == "9947" and amount > 0 for row, amount in rental_lines),
                    "rental sale has terminal loss": any(row == "9948" and amount > 0 for row, amount in rental_lines),
                    "rental sale leaves property": any(row["hasPropertyAtYearEnd"] for row in sold_classes),
                    "rental sale has additions": any(money(row, "additions") for row in sold_classes),
                    "rental sale with another rental kept": len(rental_groups(inputs["rentalIncome"])) > 1,
                    "rental sale with home or land sale": bool(inputs.get("homeSales")),
                    "rental sale with separate farm land": bool(inputs.get("farmLandSales")),
                    "rental sale with operating farm": bool(inputs.get("farming")),
                    "rental sale with OAS repayment": oas_chart,
                    "rental sale with benefits": inputs.get("benefits") is not None,
                })
                for form, part, row in ledger:
                    if form == "T776" and part.startswith("Calculation A,") and row == "13":
                        label = "changes" if ledger[form, part, row] != ledger[form, part, "1"] else "leaves"
                        threshold_signals[f"rental Calculation A {label} building proceeds"] = True
                        if label == "changes":
                            number = part.split("Class ", 1)[1].split(",", 1)[0]
                            for sale_class in sold_classes:
                                if sale_class["class"] != number:
                                    continue
                                sale = sale_class["dispositions"][0]
                                fees = money(sale, "sellingExpenses")
                                if fees:
                                    threshold_signals["moved rental price with building selling costs"] = True
                                if fees > money(sale, "proceeds"):
                                    threshold_signals["accepted rental building costs above raw price"] = True
        trusts = inputs.get("t3Slips") or []
        t3_tax = boxes(trusts, "box34")
        if trusts:
            threshold_signals.update({
                "T3 with T5": bool(inputs.get("t5Slips")),
                "T3 with direct or T5 foreign income": bool(inputs.get("foreignIncome"))
                    or boxes(inputs.get("t5Slips", []), "box15") > 0,
                "T3 with sale gain": ledger.get(("Schedule 3", "", "11"), 0) > 0,
                "T3 with sale loss": ledger.get(("Schedule 3", "", "11"), 0) < 0,
                "T3 with positive 25300": ledger.get(("T1", "", "25300"), 0) > 0,
                "T3 with OAS repayment": oas_chart > 0,
                "T3 with positive age amount": ledger["T1", "", "30100"] > 0,
                "T3 with donations": ledger["T1", "", "34900"] > 0,
                "T3 with more than one slip": len(trusts) > 1,
                "T3 foreign tax": t3_tax > 0,
                "T3 foreign gain footnote": boxes(trusts, "foreignCapitalGains") > 0,
                "T3 with minimum tax within one cent": threshold_signals["minimum tax within one cent"],
                "T3 with partner": bool(partner),
            })
        foreign_slip_tax = boxes(inputs.get("t5Slips", []), "box16") + t3_tax
        foreign_direct_tax = boxes(inputs.get("foreignIncome", []), "taxPaid")
        if inputs.get("t5013Slips"):
            partnership_net = ledger.get(("T1", "", "12200"), 0)
            threshold_signals.update({
                "T5013 partnership net income": partnership_net > 0,
                "T5013 partnership net loss": partnership_net < 0,
                "T5013 with several slips": len(inputs["t5013Slips"]) > 1,
                "T5013 with own business or farm": ("T2125", "", "9946") in ledger
                    or ("T2042", "", "9946") in ledger or ("T1163", "", "9946") in ledger,
                "T5013 with own rental CCA": ledger.get(("T776", "", "9936"), 0) > 0,
                "T5013 with T657 deduction": ledger.get(("T1", "", "25400"), 0) > 0,
                "T5013 with foreign pension and credit": bool(inputs.get("foreignPensions"))
                    and ledger.get(("T1", "", "40500"), 0) > 0,
                "T5013 with visible T691 acquisition charges": getattr(ledger, "amt_visible", False)
                    and ("T691", "Part 1", "10") in ledger,
                "T5013 with tax owed on T691": threshold_signals["minimum tax owed and calculated"],
                "T5013 with benefits": inputs.get("benefits") is not None,
            })
        if parcels := inputs.get("farmLandSales"):
            annual = ledger.get(("T657", "Step 1", "21"))
            cumulative = ledger.get(("T657", "Step 2", "19"))
            lifetime = ledger.get(("T657", "Chart 2025 Part 2", "P"))
            plot_use = {sale["use"] for sale in parcels}
            bounds_complete = None not in (annual, cumulative, lifetime)
            threshold_signals.update({
                "farm land sale with annual limit binding": bounds_complete and annual <= min(cumulative, lifetime),
                "farm land sale with cumulative limit binding": bounds_complete and cumulative <= min(annual, lifetime),
                "farm land sale with lifetime limit binding": bounds_complete and lifetime <= min(annual, cumulative),
                "farm land sale with positive deduction": ledger.get(("T1", "", "25400"), 0) > 0,
                "farm land sale with a treaty pension deduction": ledger.get(("T1", "", "25600"), 0) > 0,
                "farm land sale with rental loss": rental_loss,
                "farm land sale with T691 row 87": getattr(ledger, "amt_visible", False)
                    and ledger.get(("T691", "Part 1", "87"), 0) > 0,
                "farm land sale with tax owed on T691": threshold_signals["minimum tax owed and calculated"],
                "farm land sale rented at sale": "rental" in plot_use,
                "farm land sale with running farm": "farm" in plot_use and bool(inputs.get("farming")),
                "farm land sale with OAS repayment": oas_chart > 0,
                "farm land sale with benefits": inputs.get("benefits") is not None,
            })
        building_form = "T1175" if (inputs.get("farming") or {}).get("agriPrograms") else "T2042"
        if (building_form, "Area E", "9928") in ledger:
            farm_form = "T1163" if building_form == "T1175" else building_form
            recapture_line, terminal_line = ("9575", "9896") if farm_form == "T1163" else ("9600", "9790")
            allocations = [part for form, part, row in ledger
                           if form == building_form and row == "13" and part.startswith("Calculation A, Class ")]
            dispositions = [sale for row in (inputs.get("farmCca") or {}).get("classes", ())
                            for sale in row.get("dispositions") or ()]
            for asset, present in (("building", any(farm_is_building(sale) for sale in dispositions)),
                                   ("structure", any(sale.get("structure") for sale in dispositions))):
                if not present:
                    continue
                prefix = f"farm {asset} sale"
                threshold_signals.update({
                    f"{prefix} on {building_form}": True,
                    f"{prefix} with recapture": ledger.get((farm_form, "", recapture_line), 0) > 0,
                    f"{prefix} with terminal loss": ledger.get((farm_form, "", terminal_line), 0) > 0,
                    f"{prefix} with Calculation A": bool(allocations),
                    f"{prefix} with proceeds moved": any(
                        ledger[building_form, part, "13"] != ledger[building_form, part, "1"] for part in allocations),
                    f"{prefix} with equipment disposal": (building_form, "Area D", "9926") in ledger,
                    f"{prefix} with OAS repayment": oas_chart > 0,
                    f"{prefix} with T5013": bool(inputs.get("t5013Slips")),
                    f"{prefix} with farm loss": ledger.get(("T1", "", "14100"), 0) < 0,
                    f"{prefix} with benefits": bool(inputs.get("benefits")),
                    f"{prefix} with tax owed on T691": threshold_signals["minimum tax owed and calculated"],
                })
        pensions = [entry for entry in inputs.get("foreignPensions", ()) if money(entry, "amount")]
        if pensions:
            treaty = ledger.get(("T1", "", "25600"), 0)
            tax_countries = {entry["country"] for entry in inputs.get("foreignIncome", ()) if money(entry, "taxPaid")}
            tax_countries.update(slip["foreignCountry"] for slips, field in ((inputs.get("t5Slips", ()), "box16"),
                (trusts, "box34")) for slip in slips if money(slip, field))
            pension_countries = {entry["country"] for entry in pensions}
            withheld = [entry for entry in pensions if money(entry, "taxPaid")]
            eligible = [entry for entry in withheld if money(entry, "eligibleTax")]
            if withheld:
                threshold_signals.update({
                    "foreign pension with tax withheld": True,
                    "foreign pension with withholding and no eligible tax": not eligible,
                    "foreign pension with withholding and a treaty deduction": treaty > 0,
                    "foreign pension with withholding and a partner": partner is not None,
                    "foreign pension with withholding and benefits": inputs.get("benefits") is not None,
                    "foreign pension with withholding and OAS repayment": oas_chart > 0,
                    "foreign pension with withholding and tax owed on T691": threshold_signals[
                        "minimum tax owed and calculated"],
                    "foreign pension with withholding and no minimum tax owed": not threshold_signals[
                        "minimum tax owed and calculated"],
                    "foreign pension with withholding on U.S. Social Security": any(
                        entry["kind"] == "socialSecurity" and entry["country"] == "USA" for entry in withheld),
                    "foreign pension with eligible tax in multiple countries": len({
                        entry["country"] for entry in eligible}) > 1,
                    "foreign pension with eligible tax and separate country sheets": bool(eligible)
                        and ("T2209", "Country 2", "43100") in ledger,
                })
            threshold_signals.update({
                "foreign pension with OAS repayment": oas_chart > 0,
                "foreign pension with age amount": ledger["T1", "", "30100"] > 0,
                "foreign pension with pension amount": pension_credit > 0,
                "foreign pension with medical expenses": bool(inputs.get("medicalExpenses")),
                "foreign pension with same-country investment tax": bool(tax_countries & pension_countries),
                "foreign pension with another country's investment tax": bool(tax_countries - pension_countries),
                "foreign pension with positive regular foreign tax credit": ledger.get(("T1", "", "40500"), 0) > 0,
                "foreign pension with tax owed on T691": threshold_signals["minimum tax owed and calculated"],
                "foreign pension with carryover used": ledger.get(("T1", "", "40427"), 0) > 0,
                "foreign pension with treaty deduction exceeding net income": treaty > net,
                "foreign pension with benefits": inputs.get("benefits") is not None,
                "foreign pension with positive workers benefit": ledger.get(("T1", "", "45300"), 0) > 0,
                "foreign pension with giving split": ledger["T1", "", "21000"] > 0,
                "foreign pension with receiving split": ledger["T1", "", "11600"] > 0,
            })
        if foreign_slip_tax or foreign_direct_tax or boxes(inputs.get("t5Slips", []), "box15") or boxes(
                trusts, "box25", "foreignCapitalGains") or any(
                money(entry, "interest", "dividends") for entry in inputs.get("foreignIncome", [])):
            paid_foreign_tax = foreign_slip_tax + foreign_direct_tax
            federal_foreign = ledger.get(("T1", "", "40500"), 0)
            provincial_foreign = ledger.get(("SK428", "", "70"), 0)
            threshold_signals.update({
                "foreign income on T5": boxes(inputs.get("t5Slips", []), "box15") > 0,
                "foreign income without T5": bool(inputs.get("foreignIncome")),
                "foreign income with T5 box 18": boxes(inputs.get("t5Slips", []), "box18") > 0,
                "foreign income with positive 25300": ledger.get(("T1", "", "25300"), 0) > 0,
                "foreign income with OAS repayment": oas_chart > 0,
                "foreign income with donations": ledger["T1", "", "34900"] > 0,
                "foreign income with partner transfer": ledger["T1", "", "32600"] > 0
                    or ledger["SK428", "", "58640"] > 0,
                "foreign tax, no basic federal tax": paid_foreign_tax > 0 and ledger["T1", "", "42900"] == 0,
                "foreign tax $200.00": paid_foreign_tax == 20000,
                "foreign tax $200.01": paid_foreign_tax == 20001,
                "foreign tax with separate country sheets": ("T2209", "Country 2", "43100") in ledger,
                "positive federal foreign tax credit": federal_foreign > 0,
                "positive Saskatchewan foreign tax credit": provincial_foreign > 0,
                "special foreign tax credit exceeds 40500": ledger[(*amt_part, "2")] > federal_foreign,
                "foreign tax and minimum tax within one cent": paid_foreign_tax > 0
                    and threshold_signals["minimum tax within one cent"],
            })
        if loss_entry := inputs.get("netCapitalLosses"):
            loss_claim = ledger.get(("T1", "", "25300"), 0)
            threshold_signals.update({
                "positive 25300": loss_claim > 0,
                "25300 equals taxable gain": loss_claim > 0 and loss_claim == ledger["T1", "", "12700"],
                "25300 equals assessed balance": loss_claim > 0 and loss_claim == money(loss_entry, "available"),
                "25300 with gains only from T5 box 18": loss_claim > 0 and not inputs.get("capitalGains")
                    and boxes(inputs.get("t5Slips") or [], "box18") > 0,
                "25300 with OAS repayment": loss_claim > 0 and oas_chart > 0,
                "25300 with donations credit": loss_claim > 0 and ledger["T1", "", "34900"] > 0,
                "25300 with partner": loss_claim > 0 and partner is not None,
                "25300 with partner transfer": loss_claim > 0 and ledger["T1", "", "32600"] > 0,
                "25300 with zero taxable income": loss_claim > 0 and not ledger["T1", "", "26000"],
                "zero 25300 with confirmed conditions": not loss_claim and loss_entry["meetsConditions"],
                "zero 25300 with unconfirmed conditions": not loss_claim and not loss_entry["meetsConditions"],
            })
        spouse_caregiver = ledger.get(("Schedule 5", "Line 30300", "51090"), 0) > 0
        adult_caregiver = ledger.get(("Schedule 5", "Line 30400", "51100"), 0) > 0
        if spouse_caregiver or adult_caregiver:
            supplement = ledger["T1", "", "30425"] > 0
            threshold_signals.update({
                "spouse caregiver addition 51090": spouse_caregiver,
                "adult eligible dependant caregiver addition 51100": adult_caregiver,
                "positive 30425": supplement,
                "30425 with zero ordinary amount": supplement and not (
                    ledger["T1", "", "30300"] or ledger["T1", "", "30400"]),
                "caregiver addition with a reduced line 30000": ledger["T1", "", "30000"] < sum(LIMITS["bpa"][:2]),
                "infirm spouse with positive Schedule 2 transfer": spouse_caregiver and ledger["T1", "", "32600"] > 0,
            })
        if inputs.get("otherDependants"):
            receiving_tuition = ledger["T1", "", "32400"] > 0
            dependant_medical = ledger["T1", "", "33199"] > 0
            own_medical = ledger.get(("T1", "", "33099"), 0)
            threshold_signals.update({
                f"{len(inputs['otherDependants'])} other dependants": True,
                "32400 at least one student designation at the cap": any(
                    money(claim, "tuitionTransferred") == LIMITS["federal_tuition_transfer_cap"]
                    for claim in inputs["otherDependants"]),
                "32400 with own tuition 32300": receiving_tuition and ledger["T1", "", "32300"] > 0,
                "32400 with partner transfer 32600": receiving_tuition and ledger["T1", "", "32600"] > 0,
                "33199 with own expenses 33099": dependant_medical and own_medical > 0,
                "33199 without own expenses 33099": dependant_medical and not own_medical,
                "33199 with positive medical supplement": dependant_medical and ledger["T1", "", "45200"] > 0,
                "other dependant credit with child care": (receiving_tuition or dependant_medical)
                    and ledger["T1", "", "21400"] > 0,
                "other dependant credit with child disability transfer": (receiving_tuition or dependant_medical)
                    and ledger["T1", "", "31800"] > 0,
                "other dependant credit with donations": (receiving_tuition or dependant_medical)
                    and ledger["T1", "", "34900"] > 0,
            })
            adults = [(index, entry) for index, entry in enumerate(inputs["otherDependants"], 1) if entry.get("care")]
            if adults:
                federal = ledger["T1", "", "30450"] > 0
                infirm = ledger["SK428", "", "58200"] > 0
                caregiver = ledger["SK428", "", "58400"] > 0
                adult_transfer = any(ledger.get(("5000-D1", f"Dependant {index}", "13"), 0) > 0
                                     for index, _ in adults)
                threshold_signals.update({
                    f"{len(adults)} adult care entries": True,
                    "positive adult caregiver amount 30450": federal,
                    "positive SK infirm dependant amount 58200": infirm,
                    "positive SK caregiver amount 58400": caregiver,
                    "both SK adult choices across different people": infirm and caregiver,
                    "positive adult federal disability transfer": adult_transfer,
                    "adult and child federal disability transfers": adult_transfer and any(
                        ledger.get(("5000-D1", f"Child {index}", "13"), 0) > 0
                        for index, _ in enumerate(inputs.get("dependentChildren") or [], 1)),
                    "adult caregiver or disability transfer with partner": bool(partner) and
                        (federal or infirm or caregiver or adult_transfer),
                    "provincial adult worksheet reduces for the same person's 58160": any(
                        ledger.get(("5008-D", f"Line {line} worksheet, Dependant {index}", "4"), 0) > 0
                        for index, _ in adults for line in ("58200", "58400")),
                })
                for index, entry in adults:
                    medical = ledger.get(("5000-D1", f"Line 33199 worksheet, dependant {index}", "3"), 0)
                    if not money(entry, "tuitionTransferred") or medical <= 0:
                        continue
                    part = f"Dependant {index}"
                    care_rows = (("Schedule 5", f"Line 30450, {part}", "3"), ("5000-D1", part, "13"),
                                 ("5008-D", part, "12"), ("5008-D", f"Line 58200 worksheet, {part}", "5"),
                                 ("5008-D", f"Line 58400 worksheet, {part}", "5"))
                    if any(ledger.get(row, 0) > 0 for row in care_rows):
                        threshold_signals["tuition, medical and care for one adult"] = True
                        break
        if split := inputs.get("pensionSplit"):
            role = split["role"]
            threshold_signals.update({
                f"split {role} with positive transfer": ledger["T1", "", "32600"] > 0
                    or ledger["SK428", "", "58640"] > 0,
                f"split {role} with positive CWB": ledger["T1", "", "45300"] > 0,
                f"split {role} with positive OAS repayment": oas_chart > 0,
                f"split {role} with positive EI repayment": ei_chart > 0,
                f"split {role} with minimum tax within one cent": abs(amt) <= 1 and ledger[(*amt_part, "1")] > 0,
            })
        if ledger["T1", "", "23100"]:
            threshold_signals.update({f"clergy residence with {name}": bool(active) for name, active in (
                ("part months counted", (inputs["clergyResidence"].get("ownedOrRented") or {}).get("partMonthsCount") is True),
                ("moving deduction", ledger["T1", "", "21900"]),
                ("T777 home office", ledger.get(("T777", "", "54"))),
                ("T2125 home office", ledger.get(("T2125", "", "9945"))),
                ("T2042 home office", ledger.get(("T2042", "", "9945"))),
                ("medical supplement", ledger["T1", "", "45200"]),
                ("workers benefit", ledger["T1", "", "45300"]),
                ("OAS repayment", oas_chart), ("EI repayment", ei_chart),
                ("child care", ledger["T1", "", "21400"]),
                ("T929 deduction", ledger["T1", "", "21500"]),
                ("northern deduction", ledger.get(("T1", "", "25500"))),
                ("farm loss", ledger["T1", "", "14100"] < 0),
                ("business investment loss", ledger.get(("T1", "", "21700"))),
                ("benefits requested", inputs.get("benefits")),
                ("minimum tax within one cent", abs(amt) <= 1 and ledger[(*amt_part, "1")] > 0),
            )})
        if ("T778", "", "25") in ledger:
            care_extra = ledger["T778", "", "23"]
            care_limits = {"18" if row == "67990" else row: ledger["T778", "", row]
                           for row in ("67990", "19", "20", "21", "22") if ("T778", "", row) in ledger}
            smallest = [row for row, amount in care_limits.items() if amount == care_extra]
            if len(smallest) == 1:
                threshold_signals[f"T778 Part D row {smallest[0]} alone limits"] = True
            threshold_signals.update({f"T778 Part D with {name}": bool(active) for name, active in (
                ("an additional deduction", care_extra), ("a partner", inputs["childCare"].get("otherPerson")),
                ("a child with a disability", ledger.get(("T778", "", "67960"))),
                ("a taxable scholarship", ledger["T1", "", "13010"]),
                ("tuition", inputs.get("tuition")), ("disability supports", ledger["T1", "", "21500"]),
                ("farm program income", ledger.get(("T1163", "", "9946"))),
                ("clergy residence", ledger["T1", "", "23100"]), ("EI repayment", ei_chart),
                ("OAS repayment", oas_chart), ("positive CWB", ledger["T1", "", "45300"]),
                ("benefits requested", inputs.get("benefits")),
                ("minimum tax within one cent", abs(amt) <= 1 and ledger[(*amt_part, "1")] > 0),
            )})
        if ("T1163", "", "9946") in ledger:
            def agri(row):
                return ledger.get(("T1163", "", row), 0)

            threshold_signals.update({f"T1163 with {name}": bool(active) for name, active in (
                ("cash method", inputs["farming"]["method"] == "cash"),
                ("accrual method", inputs["farming"]["method"] == "accrual"),
                ("negative Total A", agri("9950") < 0), ("negative Total C", agri("9960") < 0),
                ("home expense before inventory", agri("9942") and ledger.get(("T1175", "", "9"))),
                ("home expense add-back", agri("9934")), ("mandatory inventory", agri("9942")),
                ("optional inventory", agri("9941")), ("vehicle running costs", agri("9819")),
                ("loan interest on 9829", agri("9829") and (inputs.get("businessVehicle") or {}).get("interest")),
                ("lease costs on 9829", agri("9829") and (inputs.get("businessVehicle") or {}).get("lease")),
                ("positive CCA", agri("9936")), ("recapture", agri("9575") > whole_dollars(money(inputs["farming"]["income"], "9575"))),
                ("terminal loss", agri("9896") > whole_dollars(money(inputs["farming"]["expenses"], "9896"))
                 + ledger.get(("T1175", "", "9"), 0)),
                ("main loss", ledger["T1", "", "14100"] < 0 and inputs["farming"].get("lossType") == "main"),
                ("restricted loss", ledger.get(("T1A", "Part 4", "P"))),
                ("earlier restricted loss", money(inputs.get("restrictedFarmLosses"), "claimed")),
                ("Fund 2", money(inputs.get("agriInvest"), "fund2")),
                ("T4A box 048", boxes(inputs.get("t4aSlips", ()), "box048")),
                ("farm CPP", ledger["T1", "", "42100"]),
                ("CPP on a job", employment), ("partner", inputs.get("partner")),
                ("positive child care", ledger["T1", "", "21400"]), ("positive CWB", ledger["T1", "", "45300"]),
                ("clergy deduction", ledger["T1", "", "23100"]), ("T929", ledger["T1", "", "21500"]),
                ("ABIL", ledger.get(("T1", "", "21700"))), ("benefits requested", inputs.get("benefits")),
                ("OAS repayment", oas_chart), ("EI repayment", ei_chart),
                ("minimum tax within one cent", abs(amt) <= 1 and ledger[(*amt_part, "1")] > 0),
            )})
        elif money(inputs.get("agriInvest"), "fund2") > 0:
            threshold_signals["Fund 2 without T1163"] = True
        for section, form in (("selfEmployment", "T2125"), ("farming", "T2042")):
            activity = inputs.get(section) or {}
            earlier = money(activity, "t4aReportedEarlier")
            if not earlier:
                continue
            box = "box020" if activity.get("kind") == "commission" else "box048"
            threshold_signals.update({f"earlier T4A fees with {label}": bool(active) for label, active in (
                (box, True), (form, True), ("all matching fees reported earlier",
                                           earlier == boxes(inputs.get("t4aSlips", ()), box)),
                ("no activity form", (form, "", "9946") not in ledger),
                ("a partner", inputs.get("partner")), ("benefits requested", inputs.get("benefits")),
                ("child care", ledger["T1", "", "21400"]), ("a study child care claim", ("T778", "", "25") in ledger),
                ("an OAS or EI repayment", oas_chart or ei_chart), ("CWB", ledger["T1", "", "45300"]),
            )})
        if months is not None and 65 <= age <= 70:
            threshold_signals[f"CPP months {months}, age 65–70"] = True
            if money(inputs.get("t4aP"), "box14"):
                threshold_signals[f"CPP months {months} with retirement pension, age 65–70"] = True
            if business > 0 and employment:
                threshold_signals[f"CPP months {months} with business and pay, age 65–70"] = True
    else:
        amt, threshold_signals = None, {}
    metadata = {"kind": kind, "name": name, "input": inputs, "parts": parts, "refusal": refusal,
                "amt_delta": amt, "thresholds": [key for key, active in threshold_signals.items() if active],
                "child_disability_care_reminder": not refusal and ledger.child_disability_care_reminder,
                "t3_cost_base_reminder": not refusal and any(
                    money(slip, "box42") for slip in inputs.get("t3Slips", []))}
    if alternatives:
        metadata["alternative_refusals"] = alternatives
    if not refusal and ledger.cpp_disability_rounding_profit is not None:
        metadata["cpp_disability_rounding_profit"] = ledger.cpp_disability_rounding_profit
        metadata["cpp_disability_t1_cents"] = {
            row: ledger["T1", "", row] for row in ("167", "30800", "31000", "22200", "22215", "42100", "44800")}

    if kind == "allocation":
        metadata["new_work_expenses"] = allocated_expenses
    if kind == "couple":
        metadata["original_tax"] = facts[0]
    supports = inputs.get("disabilitySupports") or {}
    metadata["disability_income_reminder"] = bool(not refusal and supports.get("otherEarnedIncome")
                                                 and ("T929", "", "12") in ledger)
    metadata["northern_later_reminder"] = not refusal and (inputs.get("northernResidents") or {}).get("qualifies") is False
    metadata["step4_loss_reminder"] = not refusal and ledger.step4_payments_excess
    farm = inputs.get("farming") or {}
    metadata["earlier_t4a_fees_reminder"] = bool(
        not refusal and (money(farm, "t4aReportedEarlier") or money(inputs.get("selfEmployment"), "t4aReportedEarlier")))
    metadata["agri_accrued_fees_reminder"] = bool(not refusal and farm.get("agriPrograms")
                                                 and farm.get("method") == "accrual"
                                                 and boxes(inputs.get("t4aSlips", ()), "box048"))
    tuition_study = inputs.get("tuition") or {}
    metadata["child_care_study_reminder"] = bool(
        not refusal and money(inputs.get("childCare"), "expenses") and not (inputs.get("questions") or {}).get("childCareStudy")
        and (tuition_study.get("monthsPartTime") or tuition_study.get("monthsFullTime")
             or money(inputs.get("scholarships"), "fullTimeExempt", "partTimeAwards")))
    if not refusal and ledger:
        has_fhsa = bool(ledger["T1", "", "12905"] or ledger["T1", "", "12906"] or
                        ("Schedule 15", "Step 4", "68960") in ledger)
        has_supports = ("T929", "", "12") in ledger
        for title, active in (("FHSA withdrawal", has_fhsa), ("T929", has_supports)):
            if active:
                metadata["thresholds"].extend(f"{title} with {interaction}" for interaction, present in (
                    ("partner", inputs.get("partner")), ("EI or OAS repayment", ledger["T1", "", "23500"] > 0),
                    ("child care", ledger["T1", "", "21400"] > 0), ("benefits requested", inputs.get("benefits")),
                    ("workers benefit", ledger["T1", "", "45300"] > 0), ("business loss", ledger.get(("T1", "", "27"), 0) < 0),
                    ("tuition", inputs.get("tuition")), ("medical costs and supports",
                                                       ledger["T1", "", "33200"] > 0 and ledger["T1", "", "21500"] > 0),
                    ("student row 5", ("T929", "", "5") in ledger),
                ) if present)
        if has_fhsa and has_supports:
            metadata["thresholds"].append("FHSA withdrawal and T929")
        if ledger.get(("T1", "", "25500"), 0):
            metadata["thresholds"].append("positive northern deduction")
            metadata["thresholds"].extend(f"northern deduction with {interaction}" for interaction, present in (
                ("FHSA withdrawals", has_fhsa), ("T929", has_supports), ("FHSA withdrawals and T929", has_fhsa and has_supports),
                ("T929 student row 5", ("T929", "", "5") in ledger), ("OAS repayment", oas_chart > 0),
                ("EI repayment", ei_chart > 0), ("CWB", ledger["T1", "", "45300"] > 0),
                ("partner", inputs.get("partner")), ("rental loss", rental_loss), ("business loss", business < 0),
                ("tuition", inputs.get("tuition")), ("benefits requested", inputs.get("benefits")),
                ("minimum tax within one cent", abs(amt) <= 1 and ledger["T691", "Part 1", "1"] > 0),
            ) if present)
        if ("T2222", "", "19") in ledger:
            metadata["thresholds"].extend(label for label, present in (
                ("T2222 row 12 within one cent of row 11", abs(ledger["T2222", "", "12"] - ledger["T2222", "", "11"]) <= 1),
                ("T2222 residency cap binds", ledger["T2222", "", "13"] < ledger["T2222", "", "11"]),
                ("T2222 both zones", ledger["T2222", "", "67490"] > 0 and ledger["T2222", "", "67520"] > 0),
                ("T2222 taxable travel allowance", any(t["method"] == "benefit" for t in inputs["northernResidents"]["travellers"])),
                ("T2222 medical travel", any(trip["medical"] for traveller in inputs["northernResidents"]["travellers"]
                                            for trip in traveller["trips"])),
            ) if present)
        if ("T2042", "", "9946") in ledger:
            metadata["thresholds"].extend(label for label, present in (
                ("farm profit", ledger["T1", "", "14100"] > 0), ("farm with a job", employment > 0),
                ("farm with job and self-employment CPP payable", employment > 0 and business_cpp > 0),
                ("farm with northern deduction", ledger.get(("T1", "", "25500"), 0) > 0),
                ("farm with northern residency cap", ledger.get(("T2222", "", "13"), 0) < ledger.get(("T2222", "", "11"), 0)),
                ("farm with T929 row 4", has_supports), ("farm with T929 row 5", ("T929", "", "5") in ledger),
                ("farm with child care", ledger["T1", "", "21400"] > 0), ("farm with CWB", ledger["T1", "", "45300"] > 0),
                ("farm with OAS repayment", oas_chart > 0), ("farm with partner", inputs.get("partner")),
                ("farm with benefits requested", inputs.get("benefits")), ("farm with rental loss", rental_loss),
                ("farm with prior losses", any(ledger.get(("T1", "", str(row)), 0) for row in (25200, 25300))),
                ("farm with vehicle expenses", ledger.get(("T2042", "", "9819"), 0) > 0),
                ("farm with home expenses", ledger.get(("T2042", "", "9945"), 0) > 0),
                ("farm with CCA", ledger.get(("T2042", "", "9936"), 0) > 0),
                ("farm with T4A custom work", boxes(inputs.get("t4aSlips", ()), "box048") > 0),
                ("farm with loss before inventory", ledger["T2042", "", "9899"] < 0),
                ("farm breaks even after inventory", ledger["T2042", "", "9899"] < 0 and ledger["T2042", "", "4C"] == 0),
                ("farm near minimum tax payable", abs(amt) <= 1 and ledger["T691", "Part 5", "3"] > 0),
            ) if present)
            if ledger["T1", "", "14100"] < 0:
                loss_type = inputs["farming"].get("lossType")
                metadata["thresholds"].append(f"current farm loss {loss_type}")
                metadata["thresholds"].extend(f"current farm loss with {label}" for label, present in (
                    ("restricted balance on T1A P", ledger.get(("T1A", "Part 4", "P"), 0)),
                    ("wages and Part 5", ("S8", "Part 5", "1") in ledger),
                    ("interest", ledger["T1", "", "12100"]), ("rental loss", rental_loss),
                    ("machinery", inputs.get("farmCca")), ("home office", ("T2042", "", "7O") in ledger),
                    ("inventory", any(ledger.get(("T2042", "", row), 0) for row in ("9941", "9942"))),
                    ("stock option deduction", ledger.get(("T1", "", "24900"), 0)),
                    ("northern deduction", ledger.get(("T1", "", "25500"), 0)),
                    ("T929 row 4", has_supports), ("T929 row 5", ("T929", "", "5") in ledger),
                    ("child care", ledger["T1", "", "21400"]), ("workers benefit", ledger["T1", "", "45300"]),
                    ("OAS repayment", oas_chart), ("partner", inputs.get("partner")),
                    ("box 77", boxes(inputs.get("t4Slips", ()), "box77")),
                    ("box 87", boxes(inputs.get("t4Slips", ()), "box87")),
                    ("wage-loss contributions", ledger.get(("T1", "", "10130"), 0)),
                    ("moving deduction", ledger["T1", "", "21900"]),
                    ("GST rebate", ledger["T1", "", "45700"]),
                    ("deducted commission costs on T691 row 70", ledger["T691", "Part 1", "70"]),
                    ("minimum tax within one cent", abs(amt) <= 1 and ledger["T691", "Part 5", "3"] > 0),
                ) if present)
        if money(inputs.get("restrictedFarmLosses"), "claimed"):
            metadata["thresholds"].append("earlier restricted farm loss on line 25200")
            if money(inputs.get("nonCapitalLosses"), "claimed"):
                metadata["thresholds"].append("line 25200 with both kinds of earlier losses")
        if ledger.get(("T1", "", "21699"), 0):
            gross_loss = ledger["T1", "", "21699"]
            reduction = ledger["T1436", "Line 21700", "17"]
            metadata["thresholds"].extend(f"business investment loss with {label}" for label, present in (
                ("no prior deduction", not money(inputs["businessInvestmentLoss"], "priorDeductions")),
                ("partial reduction", 0 < reduction < gross_loss),
                ("full reduction", reduction == gross_loss),
                ("odd cents at T1436 row 18", (gross_loss - reduction) % 2),
                ("Schedule 3 net capital loss", ledger.get(("Schedule 3", "", "19900"), 0) < 0),
                ("Schedule 3 disposition", (inputs.get("capitalGains") or {}).get("dispositions")),
                ("T3 gains", boxes(inputs.get("t3Slips", ()), "box21")),
                ("T5 gains", boxes(inputs.get("t5Slips", ()), "box18")),
                ("capital loss claim on 25300", ledger.get(("T1", "", "25300"), 0)),
                ("main farm loss", (inputs.get("farming") or {}).get("lossType") == "main"
                 and ledger["T1", "", "14100"] < 0),
                ("restricted farm loss", (inputs.get("farming") or {}).get("lossType") == "restricted"
                 and ledger["T1", "", "14100"] < 0),
                ("earlier farm loss", money(inputs.get("restrictedFarmLosses"), "claimed")),
                ("business income", any(ledger["T1", "", row] for row in ("13500", "13700", "13900"))),
                ("rental loss", rental_loss), ("stock options", ledger.get(("T1", "", "24900"), 0)),
                ("commissions and job expenses", boxes(inputs.get("t4Slips", ()), "box42")
                 and ledger.get(("T777", "", "17"), 0)),
                ("northern deduction", ledger.get(("T1", "", "25500"), 0)),
                ("T929 row 4", has_supports), ("T929 row 5", ("T929", "", "5") in ledger),
                ("child care", ledger["T1", "", "21400"]), ("workers benefit", ledger["T1", "", "45300"]),
                ("OAS repayment", oas_chart), ("EI repayment", ei_chart), ("partner", inputs.get("partner")),
                ("minimum tax within one cent", abs(amt) <= 1 and ledger["T691", "Part 5", "3"] > 0),
            ) if present)
        machinery = (inputs.get("farmCca") or {}).get("classes", [])
        if machinery:
            classes = {item["class"]: ledger.get(("T2042", f'Area A, Class {item["class"]}', "21"), 0)
                       for item in machinery}
            modeled = any(("T2042", f"Area A, Class {number}", "7") in ledger for number in classes)
            if modeled:
                if any(classes.values()):
                    metadata["thresholds"].append("positive farm machinery CCA")
                farm = inputs.get("farming") or {}
                metadata["thresholds"].extend(f"farm machinery Class {number} with positive CCA"
                                              for number, claim in classes.items() if claim)
                metadata["thresholds"].extend(f"farm machinery with {label}" for label, present in (
                    ("several classes", len(classes) > 1),
                    ("sale or trade-in", any(row["dispositions"] for row in machinery)),
                    ("trade-in basis", any(money(row, "additions") and row["dispositions"] for row in machinery)),
                    ("recapture", ledger.get(("T2042", "", "9600"), 0) > money(farm.get("income"), "9600")),
                    ("terminal loss", ledger.get(("T2042", "", "9790"), 0) > money(farm.get("expenses"), "9790")),
                    ("short year and positive CCA", inputs["farmCca"]["days"] < 365 and any(classes.values())),
                    ("positive chosen CCA", any(money(row, "claim") for row in machinery)),
                    ("farm vehicle", ledger.get(("T2042", "", "9819"), 0)),
                    ("farm vehicle CCA", (inputs.get("businessVehicle") or {}).get("cca")),
                    ("equipment CCA", inputs.get("businessCca")),
                    ("farm home office", ledger.get(("T2042", "", "9945"), 0)),
                    ("inventory adjustment", any(ledger.get(("T2042", "", row), 0) for row in ("9941", "9942"))),
                    ("rental loss", rental_loss),
                    ("stock options", ledger.get(("T1", "", "24900"), 0)),
                    ("northern deduction", ledger.get(("T1", "", "25500"), 0)),
                    ("T929 row 4", has_supports), ("T929 row 5", ("T929", "", "5") in ledger),
                    ("child care", ledger["T1", "", "21400"] > 0),
                    ("CWB", ledger["T1", "", "45300"] > 0),
                    ("OAS repayment", oas_chart > 0),
                    ("partner", inputs.get("partner")),
                    ("near minimum tax payable", abs(amt) <= 1 and ledger["T691", "Part 5", "3"] > 0),
                ) if present)
        mission = ledger.get(("T1", "", "24400"), 0)
        options = ledger.get(("T1", "", "24900"), 0)
        deferred_options = ledger.get(("T1212", "", "65210"), 0)
        if mission or options or deferred_options or ("T1212", "", "1") in ledger:
            is_farm = ("T2042", "", "9946") in ledger
            metadata["thresholds"].extend(label for label, present in (
                ("positive 24400", mission), ("positive 24900", options), ("T1212 amount released", deferred_options),
                ("T1212 carried balance with no release", ledger.get(("T1212", "", "65220"), 0) and not deferred_options),
                ("T1212 released without T4 pay", deferred_options and not boxes(inputs.get("t4Slips", ()), "box14")),
                ("options and mission pay", options and mission), ("options or mission pay with farm", is_farm),
                ("options or mission pay with farm inventory adjustment", is_farm and any(
                    ledger.get(("T2042", "", row), 0) for row in ("9941", "9942"))),
                ("options or mission pay with farm home office", ledger.get(("T2042", "", "9945"), 0)),
                ("options or mission pay with farm vehicle", ledger.get(("T2042", "", "9819"), 0)),
                ("options or mission pay with farm CCA", ledger.get(("T2042", "", "9936"), 0)),
                ("options or mission pay with northern deduction", ledger.get(("T1", "", "25500"), 0)),
                ("options or mission pay with T929 row 4", has_supports),
                ("options or mission pay with T929 row 5", ("T929", "", "5") in ledger),
                ("options or mission pay with CWB", ledger["T1", "", "45300"] > 0),
                ("options or mission pay with OAS repayment", oas_chart > 0),
                ("options or mission pay with EI repayment", ei_chart > 0),
                ("options or mission pay with foreign tax credit", ledger.get(("T1", "", "40500"), 0) > 0),
                ("options or mission pay with prior losses", any(ledger.get(("T1", "", row), 0) for row in ("25200", "25300"))),
                ("options or mission pay with partner", inputs.get("partner")),
                ("options or mission pay near minimum tax payable", abs(amt) <= 1 and ledger["T691", "Part 5", "3"] > 0),
            ) if present)
        t4 = inputs.get("t4Slips", ())
        commission, repaid, volunteer_pay = (boxes(t4, box) for box in ("box42", "box77", "box87"))
        plan = inputs.get("wageLossReplacement")
        if commission or repaid or volunteer_pay or plan:
            t777_total = ledger.get(("T777", "", "17"), 0)
            commission_method = (inputs.get("employmentExpenses") or {}).get("method") == "commission"
            deducted = ledger["T1", "", "22900"] - repaid
            metadata["thresholds"].extend(f"T4 amounts with {label}" for label, present in (
                ("commissions and no costs", commission and not t777_total),
                ("commission method", commission_method and deducted),
                ("salary method and commissions", commission and not commission_method and deducted),
                ("commission cap binds", commission_method and t777_total > deducted),
                ("commission cap within one cent", commission_method and abs(t777_total - commission) <= 1),
                ("home office", ledger.get(("T777", "", "54"), 0)),
                ("job vehicle", ledger.get(("T777", "", "32"), 0)),
                ("meals or entertainment", ledger.get(("T777", "", "4"), 0)),
                ("workers compensation repayment", repaid),
                ("volunteer exemption", ledger.get(("T1", "", "10105"), 0)),
                ("federal volunteer credit and taxable pay", volunteer_pay and (
                    ledger["T1", "", "31220"] or ledger["T1", "", "31240"])),
                ("provincial first responder and exemption", ledger.get(("T1", "", "10105"), 0)
                 and ledger["SK428", "", "58317"]),
                ("CWB includes exempt pay", ledger.get(("Schedule 6", "", "38105")) == 1),
                ("CWB excludes exempt pay", ledger.get(("Schedule 6", "", "38105")) == 2),
                ("wage-loss contributions", ledger.get(("T1", "", "10130"), 0)),
                ("wage-loss contributions and medical supplement", plan and ledger["T1", "", "45200"]),
                ("farm machinery", inputs.get("farmCca") and ("T2042", "", "9936") in ledger),
                ("stock options", options),
                ("northern deduction", ledger.get(("T1", "", "25500"), 0)),
                ("T929 row 4", has_supports), ("T929 row 5", ("T929", "", "5") in ledger),
                ("child care", ledger["T1", "", "21400"]),
                ("workers benefit", ledger["T1", "", "45300"]), ("OAS repayment", oas_chart),
                ("partner", inputs.get("partner")),
                ("minimum tax within one cent", abs(amt) <= 1 and ledger["T691", "Part 5", "3"] > 0),
            ) if present)
    if not refusal and "CPP disability" in parts:
        cpp_slip = inputs.get("t4aP") or {}
        excluded = cpp_slip.get("box21")
        months = ledger.get(("S8", "Part 2", "A"))
        if months is not None and excluded is not None:
            metadata["thresholds"].append(f"CPP disability Schedule 8 A = {months}")
        metadata["thresholds"].extend(f"CPP disability with {label}" for label, present in (
            ("Part 3", ("S8", "Part 3", "50339") in ledger),
            ("Part 4", ("S8", "Part 4", "14") in ledger),
            ("Part 5", ("S8", "Part 5", "30") in ledger),
            ("farm profit", ledger["T1", "", "14100"] > 0),
            ("partnership profit", ledger.get(("T1", "", "12200"), 0) > 0),
            ("blank box 26", any(slip.get("box26") is None for slip in inputs.get("t4Slips") or ())),
            ("printed zero box 26", any(slip.get("box26") is not None and not money(slip, "box26")
                                        for slip in inputs.get("t4Slips") or ())),
            ("both CPP boxes refunded", months == 0 and ledger.get(("S8", "Part 3", "50340"))
             and ledger.get(("S8", "Part 3", "50341"))),
            ("months omitted", ledger.cpp_disability_months_omitted),
            ("positive child care", ledger["T1", "", "21400"] > 0),
            ("positive disability supports", ledger["T1", "", "21500"] > 0),
            ("positive medical supplement", ledger["T1", "", "45200"] > 0),
            ("positive workers benefit", ledger["T1", "", "45300"] > 0),
        ) if present)
    expected_benefits = None
    if not refusal and inputs.get("benefits") is not None:
        expected_benefits = estimate_benefits(inputs, ledger["T1", "", "23600"], money(inputs.get("partner"), "netIncome"))
        metadata["benefit_outcomes"] = {
            kind: item["status"] for kind in ("ccb", "cgeb") if (item := expected_benefits.get(kind))}
        metadata["benefit_outcomes"]["overall"] = expected_benefits["status"]
        if expected_benefits.get("rows"):
            if "CPP disability" in parts:
                metadata["thresholds"].append("CPP disability with separate benefit rows")
            metadata["thresholds"].extend(label for label, present in (
                ("benefits with partner", inputs.get("partner")),
                ("benefits with EI or OAS repayment", ledger.get(("T1", "", "23500"), 0) > 0),
                ("benefits with child care", ledger.get(("T1", "", "21400"), 0) > 0),
                ("benefits with rental loss", rental_loss),
                ("benefits with business loss", ledger.get(("T1", "", "27"), 0) < 0),
                ("benefits with prior losses", any(ledger.get(("T1", "", row), 0) > 0 for row in ("25200", "25300"))),
            ) if present)
    counts = ("S8|Part 2|A", "T777||18", "T777||19", "Schedule 11||32005",
              "Schedule 11||32010", "Schedule 11||32020", "SK428||58209", "T1032||20",
              "Schedule 6||38100", "Schedule 6||38105", "T929||8",
              "T2125||Chart A 1", "T2125||Chart A 2", "T2125|Chart C|22", "T2042||Chart A 1", "T2042||Chart A 2",
              "T2042|Chart C|22", "T1163||Chart A 1", "T1163||Chart A 2", "T1163|Chart C|22",
              "T1||30499", "Schedule 5|Line 30450|51120", "T1223||monthsOccupied", "T1223||3")
    counts += tuple("|".join(key) for key in ledger if
                    (key[0] == "Schedule 3" and key[2] in {"17900", "17905", "17906"}) or
                    (key[0] == "T2091(IND)" and key[2] in {"1", "4", "5", "7", "20", "22", "9955", "9956"}))
    sale_check = (rental_sale_check(inputs) if not refusal and features.get("rental_depreciation", True) else None)
    check_assistance = kind.startswith("assistance ")
    if check_assistance:
        metadata["assistance"] = facts[0]
    return metadata, {"input": inputs, "expected": expected, "counts": counts, "variants": transformed,
                      "cppMonthsOmitted": not refusal and (ledger.cpp_election_omitted or ledger.cpp_disability_months_omitted),
                      "joint": kind == "couple", "expectedBenefits": expected_benefits, "rentalSaleCheck": sale_check,
                      "checkAssistance": check_assistance}


def build_batch_runner(directory, engine_node="node"):
    vite = ROOT / "node_modules" / "vite" / "bin" / "vite.js"
    subprocess.run([engine_node, str(vite), "build", "--ssr", str(BATCH_RUNNER), "--outDir", directory,
                    "--logLevel", "error"], cwd=ROOT, check=True)
    bundle = Path(directory) / BATCH_RUNNER.with_suffix(".js").name
    return bundle.rename(bundle.with_suffix(".mjs"))


def run_batch(cases, invariant_stride, features, batch_runner, engine_node="node"):
    prepared = [prepare(case, invariant_stride, **features) for case in cases]
    stream = "".join(json.dumps(payload, separators=(",", ":")) + "\n" for _, payload in prepared)
    response = subprocess.run([engine_node, str(batch_runner)], input=stream, capture_output=True, text=True,
                              cwd=ROOT)
    if response.returncode:
        raise RuntimeError(f"Node engine batch failed with exit {response.returncode}. {response.stderr}")
    results = response.stdout.splitlines()
    if len(results) != len(prepared):
        raise RuntimeError(f"Expected {len(prepared)} results, got {len(results)}. {response.stderr}")
    return [(metadata, json.loads(result)) for (metadata, _), result in zip(prepared, results)]


INVALID_FIELDS = {
    "CPP disability box 21 range": {"t4aP.box21"},
    "CPP disability box 21 without benefit": {"t4aP.box21"},
    "missing employment CPP election": {"cppElection"},
    "foreign pension missing exemption": {"foreignPensions[0].exemptAmount"},
    "foreign pension exemption exceeds payment": {"foreignPensions[0].exemptAmount"},
    "foreign pension missing source answer": {"foreignPensions[0].sourceExempt"},
    "farm land claim missing": {"capitalGainsDeduction"},
    "farm land claim exceeds limit": {"capitalGainsDeduction.claimed"},
    "farm land ownership before birth": {"farmLandSales[0].yearAcquired"},
    "farm land 1985 loss limit": {"capitalGainsDeduction.history.loss1985"},
    "farm land earlier deduction limit": {"capitalGainsDeduction.history.deductions"},
    "farm land T1436 history mismatch": {"capitalGainsDeduction.history"},
    "minimum tax 2018 balance": {"minimumTaxCarryover.from2018"},
    "minimum tax carryover balance": {"minimumTaxCarryover.claimed"},
    "minimum tax carryover above limit": {"minimumTaxCarryover.claimed"},
    "minimum tax rental charges invalid": {"rentalIncome.minimumTaxCarryingCharges"},
    "spousal contributions needed": {"spousalPlan.received"},
    "spousal plan without partner": {"spousalPlan"},
    "spousal prior attribution 2023": {"spousalPlan.received.prior.attributed2023"},
    "spousal prior attribution 2024": {"spousalPlan.received.prior.attributed2024"},
    "spousal RRIF missing excess": {"t4rifSlips[0].box24"},
    "spousal RRIF excess": {"t4rifSlips[0].box24"},
    "rental sale group": {"rentalIncome.cca.classes[0].rentalGroup"},
    "rental sale property left": {"rentalIncome.cca.classes[0].hasPropertyAtYearEnd"},
    "rental sale holding period": {"rentalIncome.cca.classes[0].dispositions[0].held365Days"},
    "rental sale pooled cost": {"rentalIncome.cca.classes[0].classCapitalCost"},
    "rental sale land": {"rentalIncome.cca.classes[0].dispositions[0].land"},
    "joint investment conditions": {"jointInvestmentConditions"},
    "home sale acquisition year": {"homeSales[0].yearAcquired"},
    "home sale holding period": {"homeSales[0].held365Days"},
    "home sale missing costs": {"homeSales[0].adjustedCostBase", "homeSales[0].outlaysAndExpenses"},
    "home sale designation years": {"homeSales[0].designatedYears[1]", "homeSales[1].designatedYears[0]",
                                    "homeSales[1].spouseTransfer.principalYears[2]"},
    "home purchase before birth": {"homeSales[0].yearAcquired"},
    "spouse home death status change": {"statusChangedIn2025"},
    "spouse home transfer year": {"homeSales[0].spouseTransfer.yearTransferred"},
    "spouse home prior years": {"homeSales[0].spouseTransfer.principalYears[0]", "homeSales[0].spouseTransfer.principalYears[1]"},
    "spouse home later years": {"homeSales[0].designatedYears[0]"},
    "spouse home missing carried cost": {"homeSales[0].spouseTransfer.adjustedCostBase"},
    "spouse home inapplicable attribution": {"homeSales[0].spouseTransfer.gainIsMine"},
    "earlier T4A fees exceed matching slips": {"selfEmployment.t4aReportedEarlier", "farming.t4aReportedEarlier"},
    "earlier T4A fees require accrual": {"selfEmployment.commissionMethod", "selfEmployment.t4aReportedEarlier",
                                        "farming.t4aReportedEarlier"},
    "earlier T4A fees on T1163": {"farming.t4aReportedEarlier"},
    "commission method outside commission business": {"selfEmployment.commissionMethod"},
    "FHSA after qualifying": {"fhsa.withdrawals.contributionsAfterFirstQualifying"},
    "FHSA deduction exceeds limit": {"fhsa.amountToDeduct"},
    "disability supports reimbursement": {"disabilitySupports.reimbursed"},
    "northern residence days": {"northernResidents.daysB", "northernResidents.additionalDaysA", "northernResidents.additionalDaysB"},
    "northern board allocation missing": {"northernResidents.board"},
    "northern board allocation exceeds benefit": {"northernResidents.board"},
    "northern board without residency": {"northernResidents.board"},
    "northern travel allocation exceeds benefit": {"northernResidents.travellers"},
    "northern standard amount limit": {"northernResidents.travellers[0].othersStandard"},
    "northern nonmedical trips": {"northernResidents.travellers[0].trips"},
    "northern mixed travel methods": {"northernResidents.travellers[0].method"},
    "northern duplicate traveller": {"northernResidents.travellers[1].person"},
    "farming inventory required": {"farming.inventory"},
    "restricted farm loss exceeds balance": {"restrictedFarmLosses.claimed"},
    "business investment loss prior reductions": {"businessInvestmentLoss.priorReductions"},
    "restricted farm loss exceeds profit": {"restrictedFarmLosses.claimed"},
    "farming optional inventory limit": {"farming.inventory.optional"},
    "farming accrual inventory": {"farming"},
    "farming costs need a statement": {"farming"},
    "farm CCA without farm": {"farmCca"},
    "farm CCA fiscal periods differ": {"farmCca.days"},
    "T1212 benefits exceed opening balance": {"deferredSecurityOptions.benefitsNoLongerDeferred"},
    "T4 option deduction exceeds benefit": {"t4Slips[0].box39"},
    "T4 mission deduction exceeds pay": {"t4Slips[0].box43"},
    "vehicle claim exceeds maximum": {"businessVehicle.cca.claim"},
    "vehicle earlier lease deductions exceed limit": {"businessVehicle.lease.deductedBefore"},
    "rental CCA exceeds net rent": {"rentalIncome.cca.classes[0].claim"},
    "rental CCA exceeds class maximum": {"rentalIncome.cca.classes[0].claim"},
    "non-capital loss exceeds balance": {"nonCapitalLosses.claimed"},
    "support shortfall answer missing": {"supportPayments.received.ownSupportDue"},
    "business CCA without business": {"businessCca"},
    "T3 foreign gain exceeds taxable half": {"t3Slips[0].foreignCapitalGains"},
    "foreign treaty answer": {"foreignIncome[0].treatyExempt", "t5Slips[0].treatyExempt", "t3Slips[0].treatyExempt"},
    "net capital loss exceeds balance": {"netCapitalLosses.claimed"},
    "net capital loss exceeds gains": {"netCapitalLosses.claimed"},
    "partner caregiver without partner claim": {"partner.caregiver"},
    "child disability care expenses below claims for the child": {"dependentChildren"},
    "medical wage-loss entry": {"medicalExpenses"},
    "CWB volunteer income choice": {"canadaWorkersBenefit.includeExemptIncome"},
    "CWB eligible dependant missing": {"canadaWorkersBenefit.hasEligibleDependant"},
    "CWB eligible dependant answer missing": {"canadaWorkersBenefit.hasEligibleDependant"},
    "child care other claim exceeds costs": {"childCare.otherPerson.claimed"},
    "child care study without yes": {"childCare.study"},
    "child care period limits": {"childCare.otherPerson.situation"},
    "child care shared study weeks": {"childCare.study.fullTimeWeeks"},
    "child care study period limits": {"childCare.study", "childCare.study.fullTimeWeeks", "childCare.study.months"},
    "multiple eligible dependants": {"dependentChildren[1].claim"},
    "partner child transfer entries": {"partnerTransfers.saskatchewan.dependentChildren"},
    "split exceeds election limit": {"pensionSplit.splitAmount"},
    "split pension amount for recipient": {"pensionSplit.pensionAmountFromSplit"},
    "missing partner": {"partner"},
    "missing CWB partner details": {"canadaWorkersBenefit.partner"},
    "partner federal tuition room": {"partnerTransfers.federal.tuitionUsed"},
    "partner SK tuition room": {"partnerTransfers.saskatchewan.tuitionUsed"},
    "unexpected partner": {"partner"},
    "employee GST exceeds deduction": {"employeeGstRebate"},
    "business home personal part": {"selfEmployment.homeOffice.personalPart"},
    "moving income or deductions": {"movingExpenses.newWorkIncome", "movingExpenses.newWorkDeductions"},
    "moving workplace expenses": {"movingExpenses.newWorkExpenses"},
    "moving workplace tips": {"movingExpenses.newWorkTips"},
    "clergy housing exceeds T4 income": {"clergyResidence.clergyBox30"},
    "clergy benefit exceeds housing": {"clergyResidence.providedBenefit"},
    "clergy residence missing": {"clergyResidence.ownedOrRented"},
    "clergy qualifying income exceeds T4 income": {"clergyResidence.ownedOrRented.qualifyingIncome"},
    "clergy qualifying months total": {"clergyResidence.ownedOrRented.qualifyingMonths"},
    "clergy workplace deduction exceeds claim": {"clergyResidence.newWorkplaceDeduction"},
    "clergy moving allocation": {"clergyResidence.newWorkplaceDeduction"},
    "scholarship allocation": {"scholarships"},
    "home office income": {"employmentExpenses.homeOffice.relatedIncome"},
    "home office deductions": {"employmentExpenses.homeOffice.relatedDeductions"},
    "rental personal portion": {"rentalIncome.personalPortion"},
    "rental ownership percentage": {"rentalIncome.ownershipPercent"},
    "rental co-owner expenses": {"rentalIncome.coOwnerExpenses"},
    "HBP withdrawal limit": {"t4rspSlips[1].box27"},
    "LLP withdrawal limit": {"t4rspSlips[1].box25"},
}


def match_refusal(oracle, answer, alternatives=()):
    if oracle is None:
        return answer["status"] == "estimate"
    reasons = (oracle, *alternatives)
    if answer["status"] == "unsupported":
        return any(reason.get("code") in REFUSALS.get(expected, ())
                   for reason in answer.get("reasons", ()) for expected in reasons)
    if answer["status"] == "invalid":
        return any(
            reason.get("field") in INVALID_FIELDS.get(expected, ())
            or (expected.startswith(("otherDependants[", "farmCca.classes[", "businessCca.classes[", "t4Slips[", "t5Slips[", "t3Slips[", "t5013Slips[", "foreignPensions[", "farming.income.",
                                     "farming.expenses.")) and reason.get("field") == expected)
            for reason in answer.get("reasons", ()) for expected in reasons
        )
    return False


def reconcile_assistance(halves, coverage):
    first, second = halves
    facts = first[0]["assistance"], second[0]["assistance"]
    people = first[0]["input"], second[0]["input"]
    parts = assistance_payment_parts(people[0])
    together = tuple(part[1] for part in parts)
    differences = []

    def reconcile(label, expected, actual):
        if expected != actual:
            differences.append((label, expected, actual))

    for (case, answer), fact in zip(halves, facts, strict=True):
        preview = answer["assistance"]
        reconcile("preview comparison", fact["comparison"], preview["first"].get("comparison"))
        if fact["student_stop"]:
            reconcile("allocation preview stops for T929 row 5", ["T5007_STUDENT_SUPPORTS"],
                      [reason.get("code") for reason in preview["second"].get("reasons", ())])
            continue
        amounts = preview["second"]
        reconcile("allocation preview status", "allocation", amounts["status"])
        reconcile("allocation preview own and partner line 14500", list(fact["allocation"]),
                  [amounts.get("own14500"), amounts.get("partner14500")])
        reconcile("allocation preview line 23600", fact["net"], amounts.get("own23600"))
        if lines := preview.get("lines"):
            reconcile("T1 14500", fact["allocation"][0], lines["14500"])
            reconcile("T1 25000", fact["allocation"][0] + boxes(case["input"].get("t5007Slips", ()), "box10"),
                      lines["25000"])
            reconcile("T1 23600", fact["net"], lines["23600"])

    previews = [answer["assistance"]["second"] for _, answer in halves]
    total = sum(sum(part) for part in parts)
    available = [preview for preview in previews if preview["status"] == "allocation"]
    for preview in available:
        reconcile("combined reportable payments counted once", total, preview["own14500"] + preview["partner14500"])
    if len(available) == 2:
        reconcile("one person's receipts equal the other's partner receipts",
                  [previews[0]["own14500"], previews[0]["partner14500"]],
                  [previews[1]["partner14500"], previews[1]["own14500"]])
        if all(answer["assistance"].get("lines") for _, answer in halves):
            tax_lines = [answer["assistance"]["lines"] for _, answer in halves]
            reconcile("both filed lines 14500 count the payments once", total, sum(row["14500"] for row in tax_lines))
            reconcile("split pension received equals the amount deducted",
                      sum(row["21000"] for row in tax_lines), sum(row["11600"] for row in tax_lines))
            coverage["two estimated returns"] += 1
    coverage["households"] += 1
    if not differences:
        coverage["reconciled"] += 1
    gap = facts[0]["comparison"] - facts[1]["comparison"]
    if abs(gap) <= 1:
        coverage[f"comparison difference {gap:+d} cent"] += 1
    coverage["slips in both names"] += all(together)
    coverage["slips in one name"] += not all(together)
    coverage["with pre-marriage payments"] += any(part[0] for part in parts)
    coverage["with exempt payments"] += any(money(entry, "exempt") for person in people
                                            for entry in person["socialAssistance"]["own"])
    coverage["T929 row 5 decides allocation"] += any(fact["student_stop"] for fact in facts)
    coverage["T929 student control"] += (
        any(person.get("disabilitySupports") for person in people) and not any(fact["student_stop"] for fact in facts))
    for label, field in (("jobs", "t4Slips"), ("business", "selfEmployment"), ("child care", "childCare"),
                         ("pension split", "pensionSplit"), ("support", "supportPayments")):
        coverage[f"with {label}"] += any(person.get(field) for person in people)
    for (case, answer), person in zip(halves, people, strict=True):
        lines = answer["assistance"].get("lines") or {}
        coverage["with business profit"] += lines.get("13500", 0) > 0
        coverage["with business loss"] += lines.get("13500", 0) < 0
        if lines.get("23500"):
            coverage["with EI repayment" if person.get("t4eSlips") else "with OAS recovery"] += 1
        if boxes(person.get("t4aSlips") or (), "box131") or person.get("rdspRepayment"):
            coverage["with RDSP amount"] += 1
    return differences


def couple_differences(giver, receiver):
    """Reconcile the two public ledgers to the same filed election."""
    give_case, give = giver
    receive_case, receive = receiver
    differences = []

    def reconcile(label, left, right):
        if left != right:
            differences.append((label, left, right))

    partnerships = tuple(case["input"].get("t5013Slips", ()) for case in (give_case, receive_case))
    if any(partnerships):
        reconcile("couple carries T5013 business income to T1 12200",
                  sum(boxes(slips, "box104", "box116") for slips in partnerships),
                  give.get("T1||12200", 0) + receive.get("T1||12200", 0))

    if give_case["name"] % 5 in (0, 1):
        dividend_rows = "5000-D1|Lines 12000 and 12010 worksheet|"
        credit_rows = "5000-D1|Line 40425 worksheet|"
        fields_by_collection = (T5_AMOUNTS, T3_AMOUNTS)
        carry_rows = (
            ((dividend_rows + "3", ("box11",)), (dividend_rows + "8", ("box11", "box25")),
             (credit_rows + "3", ("box12", "box26")), ("Schedule 3||17400", ("box18",))),
            ((dividend_rows + "1", ("box32",)), (dividend_rows + "6", ("box32", "box50")),
             (credit_rows + "1", ("box39", "box51")), ("Schedule 3||17600", ("box21",))),
        )
        for collection, original, fields, rows in zip(
                JOINT_SLIP_CODES, couple_joint_issuer_slips(give_case["name"]), fields_by_collection, carry_rows):
            slips = [tuple(case["input"].get(collection, ())) for case in (give_case, receive_case)]
            joint = [[slip for slip in entries if joint_slip(slip, collection)] for entries in slips]
            if collection == "t3Slips" and not any(joint):
                continue
            reconcile(f"{collection} owners have one share each", [1, 1], [len(shares) for shares in joint])
            for box in fields:
                reconcile(f"{collection} owners' shares of {box}", money(original, box),
                          sum(boxes(shares, box) for shares in joint))
            unmarked = [slip for entries in slips for slip in entries if not joint_slip(slip, collection)]
            for row, fields in rows:
                distributed = boxes([original, *unmarked], *fields)
                if row == "Schedule 3||17400":
                    distributed += sum(boxes(entries, "box151") for entries in partnerships)
                reconcile(f"couple carries its slip amounts to {row}", distributed,
                          give.get(row, 0) + receive.get(row, 0))

    reconcile("T1 21000 and 11600", give.get("T1||21000"), receive.get("T1||11600"))
    reconcile("T1032 row 36", give.get("T1032||36"), receive.get("T1032||36"))
    reconcile("T1032 rows 38 and 41", give.get("T1032||38"), receive.get("T1032||41"))
    reconcile("T1 43700 before and after the split", give_case["original_tax"],
              give["T1||43700"] + receive["T1||43700"])
    if any("spousal plan" in case["parts"] for case in (give_case, receive_case)):
        people = (give_case["input"], receive_case["input"])
        for plan, rows, other in ((people[0], give, receive), (people[1], receive, give)):
            for slip_key, box, copied, kept in (("t4rspSlips", "box22", "10", "11"),
                                                ("t4rifSlips", "box16", "21", "22")):
                reconcile(f"copied T2205 row {copied}", other.get(f"T2205||{copied}", 0),
                          money(plan.get("spousalPlan"), f"line{copied}"))
                if f"T2205||{kept}" in rows:
                    reconcile(f"plan shares on T2205 rows {copied} and {kept}",
                              boxes((slip for slip in plan.get(slip_key, ()) if slip.get("spousal")), box),
                              rows[f"T2205||{copied}"] + rows[f"T2205||{kept}"])
        reconcile("shared RRSP slip income on both T1 returns",
                  sum(boxes(person.get("t4rspSlips", ()), "box16", "box22", "box26", "box28") for person in people),
                  give.get("T1||12900", 0) + receive.get("T1||12900", 0))
        private_receipts = sum(boxes(person.get("t4rifSlips", ()), "box16", "box22")
                              + boxes(person.get("t4aSlips", ()), "box016", "box018", "box024", "box028", "box042", "box130")
                              + boxes(person.get("t4Slips", ()), "box66", "box67")
                              + boxes(person.get("t3Slips", ()), "box26") + money(person.get("agriInvest"), "fund2")
                              + boxes(person.get("foreignPensions", ()), "amount")
                              for person in people)
        reconcile("shared RRIF and other slips on T1 11500 and 13000", private_receipts,
                  sum(rows.get(f"T1||{row}", 0) for rows in (give, receive) for row in ("11500", "13000")))
    if give_case["name"] % 5 in (0, 1):
        for code in ("1", "9955", "9956", "54"):
            key = f"T2091(IND)|Property 1|{code}"
            reconcile(f"shared home T2091 line {code}", give.get(key), receive.get(key))
        reconcile("shared-home proceeds reconcile to the whole", 25000001,
                  give.get("T2091(IND)|Property 1|9954", 0) + receive.get("T2091(IND)|Property 1|9954", 0))
    if "co-owned rental" in give_case["parts"] and "co-owned rental" in receive_case["parts"]:
        groups = [rental_groups(case["input"]["rentalIncome"]) for case in (give_case, receive_case)]
        reconcile("shared rental group count", len(groups[0]), len(groups[1]))
        existing_rents = [rows.get("T1||12599", 0) - boxes(slips, "box117")
                          for rows, slips in zip((give, receive), partnerships)]
        reconcile("shared gross rent reported on both returns", *existing_rents)
        combined_net = 0
        for index, (left, right) in enumerate(zip(*groups), 1):
            part = f"Rental {index}" if len(groups[0]) > 1 else ""
            prefix = f"T776|{part}|"
            whole_net = give.get(prefix + "9369", 0)
            reconcile(f"shared rental {index} whole gross", give.get(prefix + "8299"), receive.get(prefix + "8299"))
            reconcile(f"shared rental {index} whole net", give.get(prefix + "9369"), receive.get(prefix + "9369"))
            reconcile(f"shared rental {index} ownership totals 100%", rental_ownership(left) + rental_ownership(right), 1)
            shares = give.get(prefix + "2", 0) + receive.get(prefix + "2", 0)
            if abs(shares - whole_net) > 1:
                differences.append((f"shared rental {index} rounded shares", shares, whole_net))
            combined_net += shares - give.get(prefix + "9945", 0) - receive.get(prefix + "9945", 0)
            combined_net += give.get(prefix + "9947", 0) + receive.get(prefix + "9947", 0)
            combined_net -= give.get(prefix + "9948", 0) + receive.get(prefix + "9948", 0)
        combined_net -= give.get("T776||9936", 0) + receive.get("T776||9936", 0)
        combined_net += sum(boxes(slips, "box107", "box110") for slips in partnerships)
        reconcile("combined rent including T5013 shares after expenses and CCA",
                  combined_net, give.get("T1||12600", 0) + receive.get("T1||12600", 0))
        if all("rental sale" in case["parts"] for case in (give_case, receive_case)):
            other_gross = sum(money(sale, "proceeds") for case in (give_case, receive_case)
                              for sale in other_real_estate_sales(case["input"]))
            other_gross += sum(money(sale, "proceeds") for case in (give_case, receive_case)
                               for sale in case["input"].get("farmLandSales") or () if sale["qualified"] == "yes")
            other_gross += sum(boxes(row.get("dispositions") or (), "proceeds")
                               for case in (give_case, receive_case) for key in ("businessCca", "farmCca")
                               for row in (case["input"].get(key) or {}).get("classes", ()))
            classified = sum(rows.get(f"Schedule 3||{line}", 0) for rows in (give, receive) for line in (10999, 13599))
            reconcile("shared rental-sale proceeds and other real estate on Schedule 3",
                      COUPLE_RENTAL_SALE[1] + COUPLE_RENTAL_SALE[4] + other_gross, classified)
    care_total = give.get("T1||21400", 0) + receive.get("T1||21400", 0)
    disability_care = [value for rows in (give, receive) for row, value in rows.items()
                       if row.startswith("5000-D1|Child ") and row.endswith("|3")]
    if disability_care:
        # Each generated disability worksheet covers a distinct child,
        # and the pair assigns all of its child care deductions to them.
        reconcile("combined disability worksheet row 3 and T1 21400", care_total, sum(disability_care))
    for recipient, recipient_rows, donor in ((give_case, give, receive), (receive_case, receive, give)):
        inputs = recipient["input"]
        reconcile("partner net income", money(inputs["partner"], "netIncome"), donor["T1||23600"])
        if care := inputs.get("childCare"):
            other = care["otherPerson"]
            own_before = max(0, recipient_rows["T1||23400"] + recipient_rows.get("T1||21400", 0))
            other_before = max(0, donor["T1||23400"] + donor.get("T1||21400", 0))
            reconcile("T778 other income before 21400 and 23500", money(other, "netIncome"), other_before)
            if "T778||25" in recipient_rows:
                reconcile("T778 Part D recipient has the higher income", True, own_before > other_before)
                reconcile("T778 Part C claim carried to Part D", recipient_rows.get("T778||14"), recipient_rows.get("T778||24"))
                reconcile("T778 Part C and Part D total", recipient_rows.get("T778||24", 0) + recipient_rows.get("T778||23", 0),
                          recipient_rows["T1||21400"])
            elif "T778||14" in recipient_rows:
                reconcile("T778 Part C transferred to T1", recipient_rows["T778||14"], recipient_rows["T1||21400"])
            if own_before < other_before:
                reconcile("T778 row 8 and higher earner's T1 21400", recipient_rows.get("T778||8", 0),
                          donor.get("T1||21400", 0))
                reconcile("T778 entered other claim and higher earner's T1 21400", money(other, "claimed"),
                          donor.get("T1||21400", 0))
            annual = sum(care[field] * cap for field, cap in zip(
                ("childrenBorn2019OrLater", "childrenBorn2009To2018"), LIMITS["child_care_annual"]))
            annual += care.get("childrenWithDisability", 0) * LIMITS["child_care_disability_annual"]
            bounds = min(money(care, "expenses"), annual)
            if care_total > bounds:
                differences.append(("combined T1 21400 exceeds T778 costs or annual limit", bounds, care_total))
        if (inputs.get("canadaWorkersBenefit") or {}).get("claimBasic"):
            donor_work = sum(donor.get(f"T1||{row}", 0) for row in (10100, 10400, 13010)) + max(0, donor.get("T1||27", 0))
            reconcile("Schedule 6 partner working income", donor_work,
                      recipient_rows.get("Schedule 6|Column 2|38108"))
            income, repaid = partner_rdsp(inputs["partner"])
            reconcile("Schedule 6 partner adjusted net income", max(0, donor["T1||23600"] + repaid - income),
                      recipient_rows.get("Schedule 6|Column 2|38110"))
        claim = inputs.get("partnerTransfers")
        if not claim:
            continue
        reconcile("partner taxable income", money(claim, "taxableIncome"), donor["T1||26000"])
        for region, form, fields in (
            ("federal", "T1", {"basicPersonalAmount": "30000", "ageAmount": "30100", "pensionIncomeAmount": "31400",
                               "disabilityAmount": "31600", "line96": "96", "tuitionUsed": "32300"}),
            ("saskatchewan", "SK428", {"basicPersonalAmount": "58040", "ageAmount": "58080",
                                      "pensionIncomeAmount": "58360", "seniorSupplementary": "58220",
                                      "disabilityAmount": "58440", "line31": "31", "tuitionUsed": "58560"}),
        ):
            for field, row in fields.items():
                reconcile(f"partner {form} {row}", money(claim[region], field), donor.get(f"{form}||{row}", 0))
        reconcile("partner SK428 58210", money(claim["saskatchewan"], "dependentChildren"),
                  donor.get("SK428||58210", 0))
        caregiver = money(claim["federal"], "childCaregiver")
        reconcile("partner T1 30500", caregiver, donor.get("T1||30500", 0))
        federal, sk = transferred_amounts(
            inputs, donor["T1||23600"], Ledger(), True, True, child_disability=bool(caregiver))
        reconcile("T1 32600", federal, recipient_rows.get("T1||32600", 0))
        reconcile("SK428 58640", sk, recipient_rows.get("SK428||58640", 0))
    return differences


def random_cases(args, features, split_rng):
    rng = Random(args.seed)
    pension_rng = Random(args.seed)
    pension_stops_rng = Random(args.seed + 43)
    disability_rng = Random(args.seed + 44)
    for index in range(args.count):
        inputs, parts = sampled_return(rng, index, **features, split_random=split_rng)
        sample_equipment_sales(inputs, parts, index)
        if args.foreign_income:
            sample_foreign_pension_tax(pension_rng, inputs, parts, index)
        sample_minimum_tax(inputs, parts, index)
        sample_northern_residents(inputs, parts, index)
        sample_pension_stops(pension_stops_rng, inputs, parts, index)
        sample_cpp_disability(disability_rng, inputs, parts, index)
        if args.benefits:
            sample_benefits(inputs, parts, index)
        yield ("random", index, inputs, parts)


def directed_cases(args):
    if args.benefits:
        yield from (("targeted", *case) for case in benefit_boundaries())
        for path in sorted((ROOT / "tests" / "returns" / "benefits").glob("*.json")):
            yield ("benefit fixture", path.name, json.loads(path.read_text())["input"], ["benefits"])
    yield from (("targeted", *case) for case in fhsa_support_boundaries())
    yield from (("targeted", *case) for case in northern_boundaries())
    yield from (("targeted", *case) for case in farming_boundaries())
    yield from (("targeted", *case) for case in security_options_boundaries())
    yield from (("targeted", *case) for case in farm_machinery_boundaries())
    yield from (("targeted", *case) for case in farm_loss_boundaries())
    yield from (("targeted", *case) for case in business_investment_loss_boundaries())
    yield from (("targeted", *case) for case in clergy_boundaries())
    yield from (("targeted", *case) for case in agri_boundaries())
    yield from (("targeted", *case) for case in earlier_t4a_boundaries())
    yield from (("targeted", *case) for case in t4_amount_boundaries())
    yield from (("targeted", *case) for case in co_owned_rental_boundaries())
    yield from (("targeted", *case) for case in home_sale_boundaries())
    yield from (("targeted", *case) for case in spouse_home_boundaries())
    yield from (("targeted", *case) for case in spousal_plan_boundaries())
    yield from (("targeted", *case) for case in rdsp_boundaries())
    yield from (("targeted", *case) for case in minimum_tax_payment_boundaries())
    yield from (("targeted", *case) for case in equipment_sale_boundaries())
    yield from (("targeted", *case) for case in t5013_boundaries())
    yield from (("T5013 worked", *case) for case in t5013_worked_cases())
    yield from (("property", name, inputs, ["T5013"], transformed)
                for name, inputs, transformed in t5013_variants())
    yield from (("targeted", *case) for case in farm_land_boundaries())
    yield from (("farm land worked", *case) for case in farm_land_worked_cases())
    yield from (("targeted", *case) for case in farm_building_boundaries())
    yield from (("farm building worked", *case) for case in farm_building_worked_cases())
    yield from (("targeted", *case) for case in farm_structure_boundaries())
    yield from (("farm structure worked", *case) for case in farm_structure_worked_cases())
    yield from (("property", name, inputs, ["farm land sale"], transformed)
                for name, inputs, transformed in farm_land_variants())
    yield from (("targeted", *case) for case in foreign_pension_boundaries())
    if args.foreign_income:
        yield from (("targeted", *case) for case in foreign_pension_tax_boundaries())
    yield from (("property", name, inputs, ["foreign pension"], transformed)
                for name, inputs, transformed in foreign_pension_variants())
    yield ("property", *spouse_home_variant())
    yield from (("targeted", *case) for case in joint_investment_boundaries())
    yield from (("property", *case) for case in home_sale_variants())
    yield ("property", *sole_rental_variant())
    for directory in ("fhsa-withdrawals", "disability-supports", "northern-residents", "farming", "security-options",
                      "farm-cca", "t4-amounts", "farm-loss", "business-investment-loss", "child-care-study",
                      "co-owned-rental", "home-sale", "joint-investments", "home-from-spouse", "rental-sale",
                      "spousal-plan", "rdsp-income", "minimum-tax-owed", "equipment-sale", "foreign-pension",
                      "farm-land", "partnership-slip", "farm-building", "farm-structure", "rental-price"):
        for path in sorted((ROOT / "tests" / "returns" / directory).glob("*.json")):
            yield ("new fixture", path.name, json.loads(path.read_text())["input"], [directory])
    yield from (("targeted", *case) for case in targeted())
    yield from (("targeted", *case) for case in cpp_routing_boundaries())
    yield from (("targeted", *case) for case in cpp_disability_boundaries())
    yield from (("targeted", *case) for case in couple_boundaries(
        couple_cwb=args.couple_cwb, partner_transfers=args.partner_transfers, infirm_adults=args.infirm_adults))
    yield from (("targeted", *case) for case in pension_split_boundaries())
    yield from (("targeted", *case) for case in pension_stop_boundaries())
    if args.children:
        yield from (("targeted", *case) for case in child_boundaries())
    if args.child_care:
        yield from (("targeted", *case) for case in child_care_boundaries())
        yield from (("targeted", *case) for case in child_care_study_boundaries())
    if args.family_cwb:
        yield from (("targeted", *case) for case in family_cwb_boundaries())
    if args.business_vehicle:
        yield from (("targeted", *case) for case in business_vehicle_boundaries())
    if args.child_disability:
        yield from (("targeted", *case) for case in child_disability_boundaries())
    if args.child_disability and args.child_care:
        yield from (("child disability care", *case) for case in child_disability_care_boundaries())
    if args.other_dependants:
        yield from (("targeted", *case) for case in other_dependant_boundaries())
    if args.adult_dependants:
        yield from (("targeted", *case) for case in adult_dependant_boundaries())
    if args.infirm_adults:
        yield from (("split income", *case) for case in split_income_boundaries())
        if args.adult_dependants:
            yield from (("targeted", *case) for case in infirm_adult_boundaries())
    if args.net_capital_losses:
        yield from (("targeted", *case) for case in net_capital_loss_boundaries())
        yield from (("property", name, inputs, ["net capital losses"], transformed)
                    for name, inputs, transformed in zero_capital_loss_variants())
    if args.foreign_income:
        yield from (("targeted", *case) for case in foreign_income_boundaries())
    if args.t3_slips:
        yield from (("targeted", *case) for case in t3_boundaries())
    if args.business_cca:
        yield from (("targeted", *case) for case in equipment_cca_boundaries())
    if args.support_payments:
        yield from (("targeted", *case) for case in support_payment_boundaries())
    if args.non_capital_losses:
        yield from (("targeted", *case) for case in non_capital_loss_boundaries())
    if args.vehicle_cca_lease:
        yield from (("targeted", *case) for case in vehicle_cca_lease_boundaries())
    if args.rental_depreciation:
        yield from (("targeted", *case) for case in rental_depreciation_boundaries(
            vehicle_cca_lease=args.vehicle_cca_lease))
        yield from (("targeted", *case) for case in rental_sale_boundaries())
    yield from (("probe", *case) for case in refusal_probes())
    yield from (("allocation", *case) for case in allocation_cases())
    yield from (("property", name, inputs, [], transformed) for name, inputs, transformed in targeted_variants())
    yield ("rental bound", *rental_carrying_case())


def couple_cases(args, features, split_rng):
    prepared = 0
    for index in count():
        if prepared == args.couples:
            break
        try:
            give, receive, tax = paired_pension_returns(split_rng, index, **features)
        except LinkedReturnStop as stop:
            role = stop.inputs["pensionSplit"]["role"]
            yield ("couple setup stop", index, stop.inputs, ["partner", f"pension split {role}"], str(stop))
            continue
        prepared += 1
        for role, inputs in (("transferring", give), ("receiving", receive)):
            parts = ["partner", f"pension split {role}"]
            if inputs.get("t5013Slips"):
                parts.append("T5013")
            if inputs.get("foreignPensions"):
                parts.append("foreign pension")
            if inputs.get("farmLandSales"):
                parts.append("farm land sale")
            dispositions = [sale for row in (inputs.get("farmCca") or {}).get("classes", ())
                            for sale in row.get("dispositions") or ()]
            if any(farm_is_building(sale) for sale in dispositions):
                parts.append("farm building sale")
            if any(sale.get("structure") for sale in dispositions):
                parts.append("farm structure sale")
            if inputs.get("spousalPlan"):
                parts.append("spousal plan")
            if boxes(inputs.get("t4aSlips", ()), "box131") or inputs.get("rdspRepayment") or any(partner_rdsp(inputs["partner"])):
                parts.append("RDSP")
            if any(joint_investment_activity(inputs)):
                parts.append("joint investments")
            if inputs.get("homeSales"):
                parts.append("home sale")
                if any(sale.get("spouseTransfer") for sale in inputs["homeSales"]):
                    parts.append("home from spouse")
            if inputs.get("clergyResidence"):
                parts.append("clergy residence")
            if any(money(inputs.get(section), "t4aReportedEarlier") for section in ("selfEmployment", "farming")):
                parts.append("earlier T4A fees")
            if (inputs.get("questions") or {}).get("childCareStudy"):
                parts.append("child care study")
            if inputs.get("otherDependants"):
                parts.append("other dependants")
                if any(entry.get("care") for entry in inputs["otherDependants"]):
                    parts.append("adult dependants")
            if inputs.get("netCapitalLosses"):
                parts.append("net capital losses")
            if inputs.get("foreignIncomeConditions"):
                parts.append("foreign income")
            if inputs.get("t3Slips"):
                parts.append("T3")
            if inputs.get("businessCca"):
                parts.append("equipment CCA")
            if inputs.get("supportPayments"):
                parts.append("support payments")
            if inputs.get("nonCapitalLosses"):
                parts.append("non-capital losses")
            vehicle = inputs.get("businessVehicle") or {}
            if vehicle.get("cca"):
                parts.append("vehicle CCA")
            if vehicle.get("lease"):
                parts.append("vehicle lease")
            if (inputs.get("rentalIncome") or {}).get("cca"):
                parts.append("rental CCA")
                if any(row.get("dispositions") for row in inputs["rentalIncome"]["cca"]["classes"]):
                    parts.append("rental sale")
            if any(rental_ownership(group) < 1 for group in rental_groups(inputs.get("rentalIncome"))):
                parts.append("co-owned rental")
            if args.benefits:
                sample_benefits(inputs, parts, index)
            if (inputs.get("fhsa") or {}).get("withdrawals"):
                parts.append("FHSA withdrawals")
            if inputs.get("disabilitySupports"):
                parts.append("disability supports")
            if inputs.get("northernResidents"):
                parts.append("northern residents")
            if inputs.get("farming"):
                parts.append("farming")
                if inputs["farming"].get("agriPrograms"):
                    parts.append("farm programs")
            if inputs.get("agriInvest"):
                parts.append("AgriInvest Fund 2")
            if inputs.get("farmCca"):
                parts.append("farm machinery")
            if (inputs.get("farming") or {}).get("lossType"):
                parts.append("farm loss")
            if inputs.get("restrictedFarmLosses"):
                parts.append("earlier restricted farm loss")
            if inputs.get("businessInvestmentLoss"):
                parts.append("business investment loss")
            if inputs.get("deferredSecurityOptions") or boxes(inputs.get("t4Slips", ()), "box38", "box90"):
                parts.append("security options")
            if boxes(inputs.get("t4Slips", ()), "box43"):
                parts.append("Forces or police")
            if boxes(inputs.get("t4Slips", ()), "box42"):
                parts.append("T4 commissions")
            if (inputs.get("employmentExpenses") or {}).get("method") == "commission":
                parts.append("commission expenses")
            if boxes(inputs.get("t4Slips", ()), "box77"):
                parts.append("workers compensation repayment")
            if boxes(inputs.get("t4Slips", ()), "box87"):
                parts.append("emergency volunteer pay")
            if inputs.get("wageLossReplacement"):
                parts.append("wage-loss replacement")
            yield ("couple", index, inputs, parts, tax)


def compared_batches(workers, args, features, batch_runner):
    """Schedule independent case streams, then report them in their original order."""
    split_rng = Random(args.seed + 1)
    sources = deque(((0, random_cases(args, features, split_rng)), (1, directed_cases(args)),
                     (3, assistance_cases(args.seed, args.assistance_couples, features))))
    pending = {}
    finished = set()
    submitted = [0, 0, 0, 0]
    emitted = [0, 0, 0, 0]
    ready = [{}, {}, {}, {}]
    capacity = 2 * args.workers

    def submit_next():
        for _ in range(len(sources)):
            section, cases = sources.popleft()
            if submitted[section] - emitted[section] >= capacity:
                sources.append((section, cases))
                continue
            batch = list(islice(cases, args.batch_size))
            if batch:
                future = workers.submit(run_batch, batch, args.invariant_stride, features, batch_runner, args.engine_node)
                pending[future] = section, submitted[section]
                submitted[section] += 1
                sources.append((section, cases))
                return
            finished.add(section)
            if section == 0:
                # Couples start from the RNG state left by the random returns.
                sources.append((2, couple_cases(args, features, split_rng)))

    report_section = 0
    while report_section < len(ready):
        while emitted[report_section] in ready[report_section]:
            batch = ready[report_section].pop(emitted[report_section])
            emitted[report_section] += 1
            yield batch
        if report_section in finished and emitted[report_section] == submitted[report_section]:
            report_section += 1
            continue
        # Refill on completion, even when an earlier batch is still running.
        # The per-section window bounds completed results waiting for output.
        for _ in range(capacity - len(pending)):
            submit_next()
        if pending:
            done, _ = wait(pending, return_when=FIRST_COMPLETED)
            for future in done:
                section, sequence = pending.pop(future)
                ready[section][sequence] = future.result()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--count", type=int, default=12000, help="number of random returns")
    parser.add_argument("--seed", type=int, default=20251223)
    parser.add_argument("--engine-ref", default="origin/main", help="revision whose engine is under review")
    parser.add_argument("--workers", type=int, default=min(8, cpu_count() or 1))
    parser.add_argument("--engine-node", default="node", help="Node executable for the engine bundle and comparisons")
    parser.add_argument("--benefits", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--worker-mode", choices=("process", "thread"), default="process",
                        help="parallelize oracle preparation in processes or threads")
    parser.add_argument("--batch-size", type=int, default=750)
    parser.add_argument("--report", type=Path, help="write summary and reproducible discrepancy inputs to JSON")
    parser.add_argument("--invariant-stride", type=int, default=10,
                        help="check slip and empty-part properties every N random returns (0 skips them)")
    parser.add_argument("--couple-cwb", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--partner-transfers", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--children", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--child-care", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--family-cwb", action=argparse.BooleanOptionalAction, default=True)
    parser.add_argument("--business-vehicle", action=argparse.BooleanOptionalAction, default=True,
                        help="include #136 on a supporting engine revision")
    parser.add_argument("--child-disability", action=argparse.BooleanOptionalAction, default=True,
                        help="include #139 on a supporting engine revision")
    parser.add_argument("--other-dependants", action=argparse.BooleanOptionalAction, default=True,
                        help="include #142 on a supporting engine revision")
    parser.add_argument("--adult-dependants", action=argparse.BooleanOptionalAction, default=True,
                        help="include #144 on a supporting engine revision")
    parser.add_argument("--infirm-adults", action=argparse.BooleanOptionalAction, default=True,
                        help="include #148 on a supporting engine revision")
    parser.add_argument("--net-capital-losses", action=argparse.BooleanOptionalAction, default=True,
                        help="include #153 on a supporting engine revision")
    parser.add_argument("--foreign-income", action=argparse.BooleanOptionalAction, default=True,
                        help="include #152 on a supporting engine revision")
    parser.add_argument("--t3-slips", action=argparse.BooleanOptionalAction, default=True,
                        help="include #154 on a supporting engine revision")
    parser.add_argument("--business-cca", action=argparse.BooleanOptionalAction, default=True,
                        help="include #159 on a supporting engine revision")
    parser.add_argument("--support-payments", action=argparse.BooleanOptionalAction, default=True,
                        help="include #162 on a supporting engine revision")
    parser.add_argument("--non-capital-losses", action=argparse.BooleanOptionalAction, default=True,
                        help="include #164 on a supporting engine revision")
    parser.add_argument("--vehicle-cca-lease", action=argparse.BooleanOptionalAction, default=True,
                        help="include #166 on a supporting engine revision")
    parser.add_argument("--rental-depreciation", action=argparse.BooleanOptionalAction, default=True,
                        help="include #169 on a supporting engine revision")
    parser.add_argument("--couples", type=int, default=1200, help="number of two-return pension elections to reconcile")
    parser.add_argument("--assistance-couples", type=int, default=480,
                        help="number of random T5007 couples in addition to the five worked households")
    args = parser.parse_args()
    if (args.count < 0 or args.workers < 1 or args.batch_size < 1 or args.invariant_stride < 0
            or args.couples < 0 or args.assistance_couples < 0):
        parser.error("Return and couple counts and invariant stride must be non-negative. Workers and batch size must be positive.")
    start = monotonic()
    node_version = subprocess.check_output([args.engine_node, "--version"], cwd=ROOT, text=True).strip()
    revision = subprocess.check_output(["git", "rev-parse", args.engine_ref], cwd=ROOT, text=True).strip()
    if subprocess.run(["git", "diff", "--quiet", revision, "--", "engine", "data"], cwd=ROOT).returncode:
        parser.error("the checked-out engine and data must match --engine-ref")
    features = {"couple_cwb": args.couple_cwb, "partner_transfers": args.partner_transfers,
                "children": args.children, "child_care": args.child_care, "family_cwb": args.family_cwb,
                "business_vehicle": args.business_vehicle, "child_disability": args.child_disability,
                "other_dependants": args.other_dependants, "adult_dependants": args.adult_dependants,
                "infirm_adults": args.infirm_adults, "net_capital_losses": args.net_capital_losses,
                "foreign_income": args.foreign_income, "t3_slips": args.t3_slips, "business_cca": args.business_cca,
                "support_payments": args.support_payments, "non_capital_losses": args.non_capital_losses,
                "vehicle_cca_lease": args.vehicle_cca_lease, "rental_depreciation": args.rental_depreciation}
    counts, parts, pairs, ages, thresholds = Counter(), Counter(), Counter(), Counter(), Counter()
    statuses = Counter()
    refusals, refusal_judgments, checks, check_failures = Counter(), Counter(), Counter(), Counter()
    zero_cases, zero_rows = Counter(), Counter()
    engine_only, oracle_only, mismatched_rows = Counter(), Counter(), Counter()
    discrepancy_cases, coverage_examples = [], {}
    cpp_disability_rounding_stops = []
    pair_checks, pair_differences = Counter(), []
    previous_half = None
    assistance_checks, assistance_differences = Counter(), []
    assistance_probes, assistance_baselines = [], {}
    previous_assistance = None
    compared = 0
    executor = ProcessPoolExecutor if args.worker_mode == "process" else ThreadPoolExecutor
    with TemporaryDirectory(prefix="brighttax-mixed-") as directory, executor(max_workers=args.workers) as workers:
        fixtures = workers.submit(check_fixtures, **features)
        batch_runner = build_batch_runner(directory, args.engine_node)
        fixture_count, fixture_rows, fixture_only, fixture_diffs = fixtures.result()
        print(f"Hand-worked returns: {fixture_count}, comparisons: {fixture_rows}, differences: {len(fixture_diffs)}",
              flush=True)
        if fixture_only or fixture_diffs:
            for difference in fixture_diffs:
                print(*difference)
            print("Unimplemented fixture rows:", sorted(fixture_only))
            return 2
        results = compared_batches(workers, args, features, batch_runner)
        for batch in results:
            for case, answer in batch:
                kind = case["kind"]
                counts[f"{kind} cases"] += 1
                counts[f"{kind} {answer['status']}"] += 1
                counts["shared rows"] += answer["shared"]
                counts["shared T691 rows"] += answer["minimumTaxRows"]
                benefit_check = answer["benefitCheck"]
                counts["benefit row comparisons"] += benefit_check["rowComparisons"]
                counts["benefit discrepancies"] += bool(benefit_check["differences"])
                if case["input"].get("benefits") is not None:
                    counts["benefit requests"] += 1
                    outcomes = case.get("benefit_outcomes", {"overall": "no tax estimate"})
                    counts.update(f"benefits {section} {status}" for section, status in outcomes.items())
                if (case["input"].get("questions") or {}).get("otherPersonSplitIncome"):
                    counts[f"T1206 other-person answer yes, {answer['status']}"] += 1
                if kind == "random":
                    counts["random owed minimum tax"] += "minimum tax owed and calculated" in case["thresholds"]
                    parts.update(case["parts"])
                    pairs.update(" + ".join(pair) for pair in combinations(case["parts"], 2))
                    ages[2025 - case["input"]["birthYear"]] += 1
                    status = case["input"].get("maritalStatus", "single")
                    statuses[status] += 1
                    counts[f"random {status} {answer['status']}"] += 1
                thresholds.update(case["thresholds"])
                for name in case["thresholds"]:
                    if name not in coverage_examples:
                        coverage_examples[name] = case["name"]
                for reason in answer.get("reasons", ()):
                    code = reason.get("code") or reason["message"]
                    refusals[code] += 1
                    refusal_judgments[f"{case['refusal']} -> {code}"] += 1
                # #285: This is a known over-cautious engine stop, not a CRA
                # rule. The oracle calculates the estimate and still compares
                # all amounts if the engine gives an estimate.
                codes = {reason.get("code") for reason in answer.get("reasons", ())}
                slip = case["input"].get("t4aP") or {}
                no_count = slip.get("box21") is None
                unknown_with_both = not no_count and bool(money(slip, "box14"))
                rounding_stop = (case["refusal"] is None and "cpp_disability_rounding_profit" in case
                                 and answer["status"] == "unsupported"
                                 and ((no_count and codes == {"CPP_QPP_DISABILITY"})
                                      or (unknown_with_both and codes == {"CPP_DISABILITY_RETIREMENT"})))
                if rounding_stop:
                    counts["approved CPP disability rounding stops"] += 1
                    counts[f"approved CPP disability rounding stops: {next(iter(codes))}"] += 1
                    cpp_disability_rounding_stops.append({**case, "engine_reasons": answer["reasons"]})
                mismatch = not rounding_stop and not match_refusal(
                    case["refusal"], answer, case.get("alternative_refusals", ()))
                counts["status discrepancies"] += mismatch
                reminder_mismatch = case["child_disability_care_reminder"] != answer["childDisabilityCareReminder"]
                counts["child disability care reminder discrepancies"] += reminder_mismatch
                counts["child disability care reminders"] += answer["childDisabilityCareReminder"]
                t3_reminder_mismatch = case["t3_cost_base_reminder"] != answer["t3CostBaseReminder"]
                counts["T3 cost base reminder discrepancies"] += t3_reminder_mismatch
                counts["T3 cost base reminders"] += answer["t3CostBaseReminder"]
                disability_mismatch = case["disability_income_reminder"] != answer["disabilityIncomeReminder"]
                counts["T929 income reminder discrepancies"] += disability_mismatch
                counts["T929 income reminders"] += answer["disabilityIncomeReminder"]
                northern_mismatch = case["northern_later_reminder"] != answer["northernLaterReminder"]
                counts["northern later reminder discrepancies"] += northern_mismatch
                counts["northern later reminders"] += answer["northernLaterReminder"]
                step4_mismatch = case["step4_loss_reminder"] != answer["step4LossReminder"]
                counts["employment deduction loss reminder discrepancies"] += step4_mismatch
                counts["employment deduction loss reminders"] += answer["step4LossReminder"]
                accrued_fees_mismatch = case["agri_accrued_fees_reminder"] != answer["agriAccruedFeesReminder"]
                counts["Agri accrued fees reminder discrepancies"] += accrued_fees_mismatch
                counts["Agri accrued fees reminders"] += answer["agriAccruedFeesReminder"]
                earlier_fee_mismatch = case["earlier_t4a_fees_reminder"] != answer["earlierT4aFeesReminder"]
                counts["earlier T4A fees reminder discrepancies"] += earlier_fee_mismatch
                counts["earlier T4A fees reminders"] += answer["earlierT4aFeesReminder"]
                study_reminder_mismatch = case["child_care_study_reminder"] != answer["childCareStudyReminder"]
                counts["child care study reminder discrepancies"] += study_reminder_mismatch
                counts["child care study reminders"] += answer["childCareStudyReminder"]
                counts["numeric discrepancies"] += bool(answer["differences"])
                counts[f"{kind} numeric discrepancies"] += bool(answer["differences"])
                split_role = (case["input"].get("pensionSplit") or {}).get("role")
                if split_role:
                    counts[f"{kind} {split_role} {answer['status']}"] += 1
                if kind == "couple setup stop":
                    pair_checks["couples redrawn after an oracle stop"] += 1
                    pair_checks[f"setup stop: {case['refusal']}"] += 1
                if kind == "assistance pair":
                    side = case["assistance"]["side"]
                    half = (case, answer)
                    assistance_baselines[side] = answer["assistance"]
                    if side == 0:
                        previous_assistance = half
                    else:
                        if previous_assistance[0]["name"] != case["name"]:
                            raise ValueError("T5007 household halves arrived out of order.")
                        if differences := reconcile_assistance((previous_assistance, half), assistance_checks):
                            assistance_differences.append({"household": case["name"], "differences": differences,
                                "inputs": [previous_assistance[0]["input"], case["input"]]})
                            print(f"T5007 household {case['name']}: {differences}", flush=True)
                elif kind.startswith("assistance wrong "):
                    baseline = assistance_baselines[case["assistance"]["side"]]
                    observed = answer["assistance"]
                    assistance_probes.append({
                        "household": case["name"], "probe": kind, "input": case["input"],
                        "status": answer["status"], "reasons": answer.get("reasons"),
                        "correct": baseline, "submitted": observed,
                    })
                    assistance_checks[f"{kind}: {answer['status']}"] += 1
                    if "lines" in baseline and "lines" in observed:
                        for row in ("14500", "23600", "30300", "167"):
                            if baseline["lines"][row] != observed["lines"][row]:
                                assistance_checks[f"{kind}: different T1 {row}"] += 1
                if kind.startswith("assistance ") and (mismatch or answer["differences"]):
                    print(f"T5007 {case['name']} side {case['assistance']['side']}: "
                          f"oracle stop {case['refusal']}, engine {answer['status']} {answer.get('reasons')}, "
                          f"rows {answer['differences']}", flush=True)
                if kind == "couple":
                    half = (case, answer.pop("jointRows", None))
                    if split_role == "transferring":
                        previous_half = half
                    else:
                        pair_checks["couples attempted"] += 1
                        if previous_half[1] is None or half[1] is None:
                            pair_checks["one or both estimates unavailable"] += 1
                        else:
                            pair_checks["both estimates available"] += 1
                            for row in ("T1||21400", "T778||8", "T778||14", "T1||32600", "SK428||58640", "T1||31800",
                                        "T1||25300", "T1||25500", "T1||32400", "T1||33199", "T1||30425", "T1||30450",
                                        "SK428||58200", "SK428||58400",
                                        "T1||41500", "T1||45300", "T1||23500", "T1||23100",
                                        "SK428||58210", "Schedule SK(S2)||59010", "Schedule 2||35300"):
                                if any(ledger.get(row, 0) > 0 for ledger in (previous_half[1], half[1])):
                                    pair_checks[f"positive {row} on at least one return"] += 1
                            pair_rows = (previous_half[1], half[1])
                            if case["name"] % 5 in (0, 1):
                                pair_checks["couples with a shared home sale"] += 1
                                pair_checks["couples with reconciled joint slips"] += 1
                            if any("home from spouse" in person[0]["parts"] for person in (previous_half, half)):
                                pair_checks["couples with a transferred home"] += 1
                            if all("co-owned rental" in person[0]["parts"] for person in (previous_half, half)):
                                pair_checks["couples with a shared rental"] += 1
                                if all("rental sale" in person[0]["parts"] for person in (previous_half, half)):
                                    pair_checks["couples with a shared rental sale"] += 1
                                if "T776|Rental 2|2" in half[1]:
                                    pair_checks["couples with several shared rental groups"] += 1
                            if all("spousal plan" in person[0]["parts"] for person in (previous_half, half)):
                                pair_checks["couples with reconciled spousal plan"] += 1
                            pension_filers = sum("foreign pension" in person[0]["parts"] for person in (previous_half, half))
                            if pension_filers:
                                pair_checks["couples with a foreign pension"] += 1
                                if pension_filers == 2:
                                    pair_checks["couples with two foreign pensions"] += 1
                            pensions = previous_half[0]["input"].get("foreignPensions", ())
                            for pension in (entry for entry in pensions if money(entry, "taxPaid")):
                                if pension["country"] == "USA" and pension["kind"] == "socialSecurity":
                                    pair_checks["transferor with U.S. Social Security withholding"] += 1
                                elif pension.get("sourceExempt"):
                                    pair_checks["transferor with source-exempt pension withholding"] += 1
                                elif not money(pension, "eligibleTax"):
                                    pair_checks["transferor with fully refunded pension withholding"] += 1
                            if any("farm building sale" in person[0]["parts"] for person in (previous_half, half)):
                                pair_checks["couples with a farm building sale"] += 1
                            if any("farm structure sale" in person[0]["parts"] for person in (previous_half, half)):
                                pair_checks["couples with a farm structure sale"] += 1
                            if all("RDSP" in person[0]["parts"] for person in (previous_half, half)):
                                pair_checks["couples with RDSP"] += 1
                            if any("T778||25" in rows for rows in pair_rows):
                                pair_checks["couples compared with Part C and Part D"] += 1
                                if any(rows.get("T778||23", 0) > 0 for rows in pair_rows):
                                    pair_checks["couples with an additional Part D deduction"] += 1
                            agri_filers = sum("T1163||9946" in rows for rows in pair_rows)
                            if agri_filers:
                                pair_checks["couples with at least one T1163"] += 1
                            if agri_filers == 2:
                                pair_checks["couples with two T1163 returns"] += 1
                            if any(person[0]["earlier_t4a_fees_reminder"] for person in (previous_half, half)):
                                pair_checks["couples with earlier T4A fees"] += 1
                                if agri_filers:
                                    pair_checks["couples with earlier T4A fees and T1163"] += 1
                            for feature_name in ("vehicle CCA", "vehicle lease", "rental CCA", "farm machinery CCA"):
                                if any(f"positive {feature_name}" in half_case["thresholds"]
                                       for half_case in (previous_half[0], half[0])):
                                    pair_checks[f"couples with positive {feature_name}"] += 1
                            if all("positive farm machinery CCA" in half_case["thresholds"]
                                   for half_case in (previous_half[0], half[0])):
                                pair_checks["both partners claim their own farm machinery CCA"] += 1
                            if all(rows.get("T776||9936", 0) for rows in pair_rows):
                                pair_checks["both partners claim their own rental CCA"] += 1
                            if all(rows.get("T1||25300", 0) for rows in pair_rows):
                                pair_checks["both partners claim their own net capital losses"] += 1
                            if all(rows.get("T1||21700", 0) for rows in pair_rows):
                                pair_checks["both partners claim their own ABIL"] += 1
                            if all(rows.get("T1||23100", 0) for rows in pair_rows):
                                pair_checks["both partners claim a clergy residence deduction"] += 1
                            if all(rows.get("T1||25500", 0) for rows in pair_rows):
                                pair_checks["both partners claim northern deductions"] += 1
                            if any(rows.get("T1||14100", 0) for rows in pair_rows):
                                pair_checks["couples with farm profit"] += 1
                            if all(rows.get("T1||32400", 0) or rows.get("T1||33199", 0) for rows in pair_rows):
                                pair_checks["both partners claim for different other dependants"] += 1
                            if any(
                                ledger.get(f"5000-D1|Child {index}|13", 0) > 0
                                and (child.get("disability") or {}).get("caregiverAmount")
                                for ledger, other in ((previous_half[1], half[0]), (half[1], previous_half[0]))
                                for index, child in enumerate(other["input"].get("dependentChildren") or [], 1)
                            ):
                                pair_checks["caregiver and disability transfer split for the same child"] += 1
                            deductions = [rows.get("T1||21400", 0) for rows in pair_rows]
                            if all(deductions):
                                pair_checks["both partners have a positive child care deduction"] += 1
                            if any(deductions) and (pair_rows[0]["T1||23400"] + deductions[0]
                                                    == pair_rows[1]["T1||23400"] + deductions[1]):
                                pair_checks["equal incomes with child care"] += 1
                            if any(deductions) and any(rows.get("T1||45300", 0) for rows in pair_rows):
                                pair_checks["couples with child care and CWB"] += 1
                            if differences := couple_differences(previous_half, half):
                                pair_differences.append({"couple": case["name"], "differences": differences,
                                                         "inputs": [previous_half[0]["input"], case["input"]]})
                            else:
                                pair_checks["both estimates reconciled"] += 1
                mismatched_rows.update(row for row, _, _ in answer["differences"])
                engine_only.update(row for row, amount in answer["onlyEngine"] if amount)
                oracle_only.update(row for row, _ in answer["onlyOracle"])
                checks.update(answer["checks"].keys())
                zero_cases.update(answer["zeroRows"].keys())
                for rows in answer["zeroRows"].values():
                    zero_rows.update(rows)
                for name, changes in answer["checks"].items():
                    if changes:
                        check_failures[name] += 1
                if (mismatch or reminder_mismatch or t3_reminder_mismatch or disability_mismatch or northern_mismatch
                        or step4_mismatch or accrued_fees_mismatch or study_reminder_mismatch or earlier_fee_mismatch
                        or answer["differences"]
                        or benefit_check["differences"] or any(answer["checks"].values())):
                    # Preserve input and differences but drop rows that are merely not displayed.
                    actual = {key: value for key, value in answer.items()
                              if key not in ("onlyEngine", "onlyOracle")}
                    discrepancy_cases.append({**case, "actual": actual})
                if kind == "targeted" and case["name"].startswith("minimum tax profile"):
                    counts[f"AMT delta {case['amt_delta']} cents"] += 1
                if kind == "targeted" and case["name"].startswith("business AMT with pay"):
                    counts[f"business CPP AMT delta {case['amt_delta']} cents"] += 1
                if kind == "random" and "minimum tax within one cent" in case["thresholds"]:
                    counts[f"random AMT delta {case['amt_delta']} cents"] += 1
            compared += len(batch)
            print(f"Compared {compared} base returns", flush=True)

    report = {"revision": revision, "seed": args.seed, "engine_node_version": node_version,
              "counts": dict(sorted(counts.items())),
              "fixtures": {"returns": fixture_count, "values": fixture_rows},
              "parts": dict(parts), "pairs": dict(pairs), "random_ages": dict(ages), "thresholds": dict(thresholds),
              "random_marital_statuses": dict(statuses), "features": features | {"benefits": args.benefits},
              "coverage_examples": coverage_examples, "refusals": dict(refusals),
              "refusal_judgments": dict(refusal_judgments), "invariants": dict(checks),
              "blank_zero_cases": dict(zero_cases), "blank_zero_rows": dict(zero_rows),
              "couple_checks": dict(pair_checks), "couple_discrepancies": pair_differences,
              "assistance_checks": dict(assistance_checks), "assistance_discrepancies": assistance_differences,
              "invariant_failures": dict(check_failures), "mismatched_rows": dict(mismatched_rows),
              "nonzero_engine_only": dict(engine_only), "nonzero_oracle_only": dict(oracle_only),
              "approved_cpp_disability_rounding_stops": cpp_disability_rounding_stops,
              "invariant_stride": args.invariant_stride, "worker_mode": args.worker_mode,
              "workers": args.workers, "elapsed_seconds": round(monotonic() - start, 2)}
    print(json.dumps(report, indent=2, sort_keys=True))
    if args.report:
        args.report.write_text(json.dumps({**report, "discrepancies": discrepancy_cases,
                                          "assistance_probes": assistance_probes}, indent=2) + "\n")
    return bool(discrepancy_cases or pair_differences or assistance_differences)


if __name__ == "__main__":
    raise SystemExit(main())
