"""Paired T5007 scenarios, worked from CRA line 14500 and the #287 plan."""

import json
from pathlib import Path
from random import Random

from cases import (amounts, business, care_claim, care_other_person, dependent_child, dollars, medical_claim,
                   disability_support_claim, ei, oas, partner, rdsp_amounts, split_receiving,
                   split_transferring, support_entry, support_side, t4, t4a, t5007)
from oracle import (ROOT, assistance_payment_parts, boxes, calculate, money, partner_rdsp, times)


def line(ledger, row):
    return ledger["T1", "", str(row)]


def slip_payment(shared, earlier=0, exempt=0):
    return amounts(box11=shared + earlier + exempt, together=shared, exempt=exempt)


def set_payments(people, payments):
    for i, person in enumerate(people):
        person["t5007Slips"] = [
            t5007(assistance=money(item, "box11")) | {"box11NeedsReview": True}
            for item in payments[i]
        ]
        person.setdefault("questions", {})["partnerSocialAssistance"] = True
        person["socialAssistance"] = {
            "own": [{key: item[key] for key in ("together", "exempt")} for item in payments[i]],
            "partner": payments[1 - i], "detailsConfirmed": True, "finalAmountsConfirmed": True,
        }


def comparison(person, features):
    rows, _ = calculate(person, assistance_stage="comparison", **features)
    return rows.assistance_comparison


def placed(person, features):
    rows, _ = calculate(person, assistance_stage="placed", **features)
    return rows


def link_household(people, features, *, care_cost=None, delta=None):
    comparisons = [comparison(person, features) for person in people]
    if delta is not None:
        # Tune taxable Canadian interest by exact cents, without changing
        # CPP, the earnings cap for daycare or the pension election.
        change = delta - (comparisons[0] - comparisons[1])
        owner = 0 if change > 0 else 1
        people[owner].setdefault("t5Slips", []).append(
            amounts(box13=abs(change)) | {"hasOtherBoxesOrCodes": False})
        comparisons = [comparison(person, features) for person in people]
        if comparisons[0] - comparisons[1] != delta:
            raise ValueError("The household did not reach its comparison difference.")
    for i, person in enumerate(people):
        person["socialAssistance"]["partnerComparison"] = dollars(comparisons[1 - i])

    returns = [placed(person, features) for person in people]
    if care_cost is not None:
        before_care = [line(rows, 23400) for rows in returns]
        lower = min(range(2), key=before_care.__getitem__)
        for person in people:
            person["dependentChildren"] = [dependent_child(claim="none")]
        people[lower]["childCare"] = care_claim(care_cost, other=care_other_person(before_care[1 - lower]))
        returns[lower] = placed(people[lower], features)
        if features["children"]:
            lower_taxable = min(range(2), key=lambda i: line(returns[i], 23600) - line(returns[i], 14500))
            people[lower_taxable]["dependentChildren"] = [dependent_child(claim="childAmount")]
    for i, person in enumerate(people):
        other = people[1 - i]
        person["partner"]["netIncome"] = dollars(line(returns[1 - i], 23600))
        rdsp, repaid = boxes(other.get("t4aSlips") or (), "box131"), money(other.get("rdspRepayment"), "amount")
        if rdsp or repaid:
            person["partner"].update(amounts(rdspIncome=rdsp, rdspRepayment=repaid))

    allocations = [rows.assistance_allocation for rows in returns]
    if allocations[0] != allocations[1][::-1]:
        raise ValueError("The oracle assigned different amounts on the two sides.")
    if sum(allocations[0]) != sum(sum(part) for part in assistance_payment_parts(people[0])):
        raise ValueError("The oracle dropped or repeated reportable payments.")
    return tuple(dict(comparison=comparisons[i], allocation=allocations[i], net=line(rows, 23600),
                      student_stop=getattr(rows, "assistance_student_stop", False), side=i)
                 for i, rows in enumerate(returns))


def sampled_household(random, index, features):
    profile = index % 12
    parts = ["partner", "social assistance"]
    people = tuple({"birthYear": random.randrange(1973, 1998), "birthMonth": 6, "maritalStatus": "married",
                    "partner": partner(0, claim=False),
                    "t4Slips": [t4(random.randrange(1450000, 4350001), withholding=random.randrange(25000, 530001))]}
                   for _ in range(2))
    claimed_care, delta = None, None
    if profile < 3:
        delta = profile - 1
        parts.append("T5007 comparison within one cent")
    elif profile == 3 and features["child_care"]:
        claimed_care = random.randrange(210001, 810001)
        parts.append("child care")
    elif profile == 4:
        people[0]["t4Slips"] = [t4(random.randrange(7200000, 7800001), withholding=1265034)]
        people[0]["t4eSlips"] = [ei(1320007, 1320007, withholding=130003, rate="30%")]
        parts.append("EI")
    elif profile == 5:
        people[0].update(birthYear=1953, t4Slips=[],
                         t4aOas=oas(random.randrange(810001, 870001), withheld=150003),
                         t4aSlips=[t4a(withholding=1547253, **amounts(box016=random.randrange(8400000, 9000001)))])
        parts.append("OAS")
    elif profile == 6:
        people[0]["selfEmployment"] = business(random.randrange(300000, 2000001), supplies=140003)
        people[1]["selfEmployment"] = business(400000, supplies=random.randrange(490001, 870001))
        parts += ["self-employment", "business loss"]
    elif profile == 7:
        rdsp_amounts(people[0], income=random.randrange(99001, 650001))
        rdsp_amounts(people[1], repaid=random.randrange(10001, 99001))
        parts.append("RDSP")
        if features["support_payments"]:
            people[0]["supportPayments"] = support_entry(received=support_side(137105, 70003))
            people[1]["supportPayments"] = support_entry(paid=support_side(170003, 72001))
            parts.append("support payments")
    elif profile in (8, 9):
        lifetime = random.randrange(1500000, 5400001)
        election = lifetime // random.choice((2, 3, 4))
        withholding = random.randrange(150001, 700001)
        people[0]["t4aSlips"] = [t4a(withholding=withholding, **amounts(box016=lifetime))]
        people[0]["pensionSplit"] = split_transferring(election)
        people[1]["pensionSplit"] = split_receiving(election, times(withholding, election, lifetime))
        if profile == 9 and features["child_care"]:
            claimed_care = random.randrange(210001, 700001)
            parts.append("child care")
        parts.append("pension split")
    elif profile in (10, 11):
        # With project row 5 the first spouse deducts all comparison income.
        # Using the ordinary row 5 reduces T929 by the pre-21500 OAS recovery.
        # The second spouse is either inside or safely outside that interval.
        people[0].update(birthYear=1958, t4Slips=[t4(random.randrange(8800000, 9100001), withholding=1500000)],
                         t4aOas=oas(872027), disabilitySupports=disability_support_claim(11000001, weeks=40),
                         medicalExpenses=medical_claim(0))
        people[1].update(t4Slips=[], t5Slips=[amounts(box13=99 if profile == 10 else 799901) |
                                              {"hasOtherBoxesOrCodes": False}])
        parts += ["OAS", "disability supports"]

    # Fixed-by-record cents from each state, with only some slips named to
    # each spouse. A second slip exercises multiple payments to one person.
    named = index // 12 % 3
    payments = [[], []]
    for i in range(2):
        if named == 2 or named == i:
            payments[i].append(slip_payment(random.randrange(50501, 450001),
                earlier=random.randrange(50101, 535003) if (index + i) % 3 == 0 else 0,
                exempt=random.randrange(50201, 350001) if (index + i) % 5 == 0 else 0))
            if (index + i) % 7 == 0:
                payments[i].append(slip_payment(random.randrange(50001, 260001)))
    set_payments(people, payments)
    facts = link_household(people, features, care_cost=claimed_care, delta=delta)
    lower = min(range(2), key=lambda i: facts[i]["net"])
    if index % 4 != 1 and facts[lower]["net"] < 2144000:
        people[1 - lower]["partner"]["claimPartnerAmount"] = True
    return people, parts, facts


def assistance_cases(seed, count, features):
    # Do not consume the random streams for any existing tests.
    random = Random(seed + 46)
    for index in range(count):
        people, parts, facts = sampled_household(random, index, features)
        yield from (("assistance pair", f"random {index}", person, parts, fact)
                    for person, fact in zip(people, facts, strict=True))
        if index % 7 == 0 and not any(fact["student_stop"] for fact in facts):
            # Supply the spouse's net income as the comparison, or their
            # comparison income as the final net, when the two differ.
            for i in sorted(range(2), key=lambda i: not people[i]["partner"]["claimPartnerAmount"]):
                person = people[i]
                own, other = facts[i], facts[1 - i]
                if other["comparison"] == other["net"]:
                    continue
                yield ("assistance wrong comparison", f"random {index}", person | {
                    "socialAssistance": person["socialAssistance"] | {"partnerComparison": dollars(other["net"])}
                }, parts, own)
                yield ("assistance wrong final", f"random {index}", person | {
                    "partner": person["partner"] | {"netIncome": dollars(other["comparison"])}
                }, parts, own)
                break

    directory = ROOT / "tests" / "returns" / "couples-social-assistance"
    fixtures = sorted(directory.glob("*.json"))
    for first, second in zip(fixtures[::2], fixtures[1::2], strict=True):
        people = [json.loads(path.read_text())["input"] for path in (first, second)]
        supplied = [(person["socialAssistance"]["partnerComparison"], person["partner"]["netIncome"]) for person in people]
        facts = link_household(people, features)
        for person, fact, supplied_pair in zip(people, facts, supplied, strict=True):
            if supplied_pair != (person["socialAssistance"]["partnerComparison"], person["partner"]["netIncome"]):
                raise ValueError(f"Worked household {first.name} failed to reconcile its supplied figures.")
            yield "assistance pair", f"fixture {first.name[:2]}/{second.name[:2]}", person, ["partner", "social assistance"], fact
