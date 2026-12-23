// Names from the CRA tax slips index. See README for sources.
const provinces = [
  "Alberta",
  "British Columbia",
  "Manitoba",
  "New Brunswick",
  "Newfoundland and Labrador",
  "Northwest Territories",
  "Nova Scotia",
  "Nunavut",
  "Ontario",
  "Prince Edward Island",
  "Quebec",
  "Saskatchewan",
  "Yukon",
];
const catalog = {
  Work: [
    [
      "T4",
      "Statement of Remuneration Paid",
      "You earned pay from an employer.",
    ],
    [
      "T5018",
      "Statement of Contract Payments",
      "You worked as a construction subcontractor.",
    ],
    [
      "T1204",
      "Government Services Contract Payments",
      "You supplied services under a government contract.",
    ],
  ],
  "Benefits and pensions": [
    [
      "T4A",
      "Statement of Pension, Retirement, Annuity, and Other Income",
      "You received a pension, scholarship or other payment.",
    ],
    [
      "T4A(OAS)",
      "Statement of Old Age Security",
      "You received Old Age Security.",
    ],
    [
      "T4A(P)",
      "Statement of Canada Pension Plan Benefits",
      "You received CPP benefits.",
    ],
    [
      "T4E",
      "Statement of Employment Insurance and Other Benefits",
      "You received EI or related benefits.",
    ],
    [
      "T5007",
      "Statement of Benefits",
      "You received social assistance or workers’ compensation.",
    ],
    [
      "RC210",
      "Advanced Canada workers benefit (ACWB) statement",
      "You received advance payments of the benefit.",
    ],
  ],
  "Savings and investments": [
    [
      "RRSP",
      "RRSP contribution receipt",
      "You put money in an RRSP or have unused contributions.",
    ],
    ["T4RSP", "Statement of RRSP Income", "You took money out of an RRSP."],
    [
      "T4RIF",
      "Statement of income from a Registered Retirement Income Fund",
      "You received money from a RRIF.",
    ],
    [
      "T4FHSA",
      "First Home Savings Account Statement",
      "You had activity in a first home savings account.",
    ],
    [
      "PRPP",
      "PRPP contribution receipt",
      "You paid into a pooled registered pension plan.",
    ],
    [
      "T5",
      "Statement of Investment Income",
      "You earned interest or dividends.",
    ],
    [
      "T3",
      "Statement of Trust Income Allocations and Designations",
      "You received income from a trust or mutual fund.",
    ],
    ["T5008", "Statement of Securities Transactions", "You sold investments."],
  ],
  School: [
    [
      "T2202",
      "Tuition and Enrolment Certificate",
      "You attended a college, university or other eligible school.",
    ],
  ],
  Other: [
    [
      "T5013",
      "Statement of Partnership Income",
      "You received a share of partnership income.",
    ],
    ["Unknown", "Another slip", "Your slip is missing from this list."],
  ],
};
const claims = [
  ["dues", "Union dues", "Check the amount in box 44 of each T4."],
  ["pension", "Pension contributions", "Check box 20 of each T4."],
  ["child", "Child care", "You paid for care for a child."],
  ["medical", "Medical expenses", "You paid for health care."],
  ["donations", "Donations", "You gave money to charity."],
  ["tuition", "Tuition", "You paid fees or have unused amounts."],
  ["moving", "Moving expenses", "You moved for work or school."],
  ["home", "Home buyers’ amount", "You bought a home."],
  [
    "otherClaim",
    "Another deduction or credit",
    "You have something else to claim.",
  ],
];
const ready = ["T4", "RRSP", "dues", "pension"];
function option([id, title, help], isSlip) {
  const selected = person[id],
    available = ready.includes(id);
  const count =
    isSlip && id !== "Unknown" && selected
      ? `<label class="quantity">How many? <input ${attrs("qty" + id)} type="number" min="1" inputmode="numeric" value="${escapeText(person["qty" + id] ?? 1)}">${error("qty" + id)}</label>`
      : "";
  return `<div class="item" data-code="${id}"><label class="check"><input type="checkbox" id="${id}" name="${id}" ${selected ? "checked" : ""}><span>${isSlip && id !== "Unknown" ? `<em>${id}</em> ` : ""}<b>${title}</b><small>${help}</small>${available ? "" : '<strong class="pending">Not ready yet</strong>'}</span></label>${count}
 ${selected && !available ? '<p class="notice" role="alert">No estimate can be shown. Leaving this out could give you the wrong amount.</p>' : ""}
 ${
   selected && available && !isSlip
     ? `<p>Already included from your T4 entries. Check the box on your slip before you continue.</p>${slips
         .map((s, i) => {
           const k = id === "dues" ? "box44" : "box20";
           return row(
             "T4 " + (i + 1) + " · " + box(k),
             escapeText(s[k]) || "Blank",
           );
         })
         .join("")}`
     : ""
 }</div>`;
}
function picker() {
  return (
    heading(
      "Your slips",
      "Select every slip and receipt you have. Include RRSP amounts left over from earlier years.",
    ) +
    `<details><summary>I’m not sure what I have</summary><p>Look near the top of each slip for a code like T4 or T5. Check your pay records, bank documents and CRA account. Ask the issuer if a slip is missing. For a scholarship, look for T4A.</p></details>
 <label class="field"><b>Find a slip by code</b><input type="search" placeholder="Try T4 or RRSP" id="search"></label>
 <p id="matches" role="status"></p><div id="list">${Object.entries(catalog)
   .map(
     ([group, items]) =>
       `<details ${group === "Work" || items.some(([id]) => person[id]) ? "open" : ""}><summary>${group} · ${items.length}</summary>${items.map((x) => option(x, true)).join("")}</details>`,
   )
   .join("")}</div>
 <p>Only T4 pay and RRSP contributions are ready. Without a T4, we can’t show an estimate.</p>`
  );
}
function deductions() {
  return (
    heading(
      "Deductions and credits",
      "Select what applies. If none apply, continue without selecting anything.",
    ) +
    (person.RRSP
      ? '<p class="notice">Your RRSP deduction is already in the RRSP step.</p>'
      : "") +
    claims.map((x) => option(x, false)).join("")
  );
}
function filterSlips(value) {
  const normalize = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  let count = 0;
  for (const group of app.querySelectorAll("#list details")) {
    let found = false;
    for (const item of group.querySelectorAll(".item")) {
      item.hidden = !normalize(item.dataset.code).includes(normalize(value));
      if (!item.hidden) {
        found = true;
        count++;
      }
    }
    group.hidden = !found;
    group.open = found;
  }
  document.getElementById("matches").textContent = count
    ? count + " matches"
    : "No match. Clear the search and choose Another slip under Other.";
}
