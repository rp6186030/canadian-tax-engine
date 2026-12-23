"use strict";
const app = document.querySelector("main");
const PICK = 11,
  CLAIMS = 12;
function route() {
  return [
    [1, "About you"],
    [PICK, "Your slips"],
    ...(person.T4 ? [[2, "T4 slips"]] : []),
    ...(person.RRSP ? [[3, "RRSP"]] : []),
    [CLAIMS, "Deductions and credits"],
    [4, "Remaining questions"],
    [9, "Check entries"],
    [10, "Estimate"],
  ];
}
const groups = [
  [
    "Work and income",
    "selfEmployment",
    "employmentIncomeNotOnT4",
    "otherIncome",
    "indianActExemptIncome",
  ],
  [
    "Savings and pensions",
    "fhsaActivity",
    "hbpOrLlpActivity",
    "rrspTransfer",
    "employerPrpp",
  ],
  ["Fees and deductions", "tuitionAmounts", "duesOutsideT4", "otherDeductions"],
  [
    "Credits and payments",
    "advancedCwbPayments",
    "otherFederalCredits",
    "saskatchewanCredits",
    "taxInstalments",
  ],
  [
    "CPP and other details",
    "cppDisabilityPension",
    "cpt30ElectionOrRevocation",
    "cpt20Election",
    "foreignPropertyReporting",
    "diedIn2025",
  ],
];
const months =
  "January February March April May June July August September October November December".split(
    " ",
  );
const boxes = {
  box14: "Employment income",
  box16: "CPP contributions",
  box16A: "Second CPP contributions",
  box18: "EI premiums",
  box20: "Pension plan contributions",
  box22: "Income tax deducted",
  box24: "EI insurable earnings",
  box26: "CPP/QPP pensionable earnings",
  box44: "Union dues",
  box52: "Pension adjustment",
  box55: "PPIP premiums",
};
const rrsp = {
  unusedContributions: [
    "Unused contributions",
    "On your 2024 notice of assessment or reassessment, find unused contributions available to deduct for 2025 in the RRSP section.",
  ],
  contributionsMar4ToDec31of2025: [
    "March 4 to December 31, 2025",
    "Use the total on your RRSP receipts for these dates.",
  ],
  contributionsJan1ToMar2of2026: [
    "January 1 to March 2, 2026",
    "Use your receipts for the first 60 days of 2026.",
  ],
  deductionLimit: [
    "2025 deduction limit",
    "In the same RRSP section of your notice, find your 2025 deduction limit. Use the limit, not the room left to contribute.",
  ],
  amountToDeduct: [
    "Amount to deduct (optional)",
    "You choose this amount. Leave it blank to use the maximum.",
  ],
};
const more = [
  ...scope.INFO_BOXES,
  ...Object.keys(scope.OUT_OF_SCOPE_BOXES),
  "box52",
  "box55",
].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
let page = 0,
  person = {},
  slips = [{}],
  slip = 0,
  errors = {},
  sample = 0,
  reviewing = false;
const escapeText = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const btn = (label, action, style = "link") =>
  `<button type="button" class="${style}" data-go="${action}">${label}</button>`;
const heading = (title, lead = "") =>
  `<h1 tabindex="-1">${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ""}`;
const row = (label, value) =>
  `<div class="row"><span>${label}</span><strong>${value}</strong></div>`;
const source = () => (page === 2 ? slips[slip] : person);
const box = (key) => "Box " + key.slice(3);
const error = (k) =>
  errors[k] ? `<span class="error" id="err-${k}">! ${errors[k]}</span>` : "";
const attrs = (k) =>
  `id="${k}" name="${k}" ${errors[k] ? `aria-invalid="true" aria-describedby="err-${k}"` : ""}`;
function field(k, label, options, hint = "") {
  const v = source()[k] ?? "";
  const control = options
    ? `<select ${attrs(k)}><option value="">Choose…</option>${options.map((x) => `<option ${v === x ? "selected" : ""}>${x}</option>`).join("")}</select>`
    : `<span class="input">${k === "year" ? "" : "$"}<input ${attrs(k)} inputmode="${k === "year" ? "numeric" : "decimal"}" value="${escapeText(v)}"></span>`;
  return `<label class="field"><b>${label}</b>${hint ? `<small>${hint}</small>` : ""}${control}${error(k)}</label>`;
}
function ask(k, label) {
  return `<fieldset><legend>${label}</legend>${["Yes", "No"].map((x) => `<label class="choice"><input type="radio" name="${k}" id="${k}${x}" value="${x}" ${source()[k] === x ? "checked" : ""} ${errors[k] ? `aria-describedby="err-${k}" aria-invalid="true"\u0020` : ""}>${x}</label>`).join("")}${error(k)}</fieldset>`;
}
function start() {
  return `<section class="hero"><div><div class="kicker">Personal tax estimate</div>
 ${heading("Will you get money back or owe?", "See a sample refund or balance owing, follow the math line by line and check what you might have missed.")}
 <div class="actions">${btn("Get started &nbsp; →", 1, "primary")}${btn("View sample result", "result0")}</div></div>
 <img src="desk.svg" alt=""></section>
 <div class="intro"><section><h2>What works today?</h2><p>Estimates are available today for people who lived in Saskatchewan all year. Other provinces and territories will come later. For now, you must be single, under 65 and have no dependants. We cover T4 income and RRSP contributions.</p>
 <details><summary>What’s outside this estimate?</summary><p>Work in Quebec, other income, FHSA activity, tuition, medical costs, gifts to charity and most other credits and benefits are outside this version.</p></details></section>
 <section><h2>What to have ready</h2><ul><li>One T4 slip from each job in 2025</li><li>RRSP receipts, if you have any</li><li>Your 2024 notice of assessment for RRSP details</li></ul></section></div>
 <p class="notice"><b>Design preview.</b> Use made-up entries. This preview shows fixed examples only. It cannot calculate or file a return.</p>`;
}
function about() {
  return (
    heading(
      "About you",
      "First, check if this estimate covers your situation in 2025.",
    ) +
    `<div class="grid">${field("year", "Birth year")}${field("month", "Birth month", months)}</div>` +
    field("status", "Marital status on December 31", [
      "Single",
      "Married",
      "Common-law",
      "Widowed",
      "Divorced",
      "Separated",
    ]) +
    ask("deps", "Did you have any dependants?") +
    field(
      "province",
      "Where did you live on December 31, 2025?",
      provinces,
      "Only Saskatchewan is ready. Other provinces and territories are not ready yet.",
    ) +
    '<div id="region" role="alert"></div>' +
    ask("sk", "Did you live there all year?")
  );
}
function t4() {
  const amount = (k) => field(k, `<em>${box(k)}</em> ${boxes[k] || ""}`);
  return (
    heading(
      "T4 slip " + (slip + 1),
      "Match each box to your slip. Leave empty boxes blank. For boxes 24 and 26, type 0 only if the slip shows zero.",
    ) +
    `<div class="actions">${slips.map((_, i) => btn("T4 " + (i + 1), "slip" + i, i === slip ? "primary" : "outline")).join("")}${slips.length > 1 ? btn("Remove this slip", "remove") : ""}</div>
 <div class="grid">${field("box10", "<em>Box 10</em> Province of employment", "AB BC MB NB NL NT NS NU ON PE QC SK YT US ZZ".split(" "))}${Object.keys(boxes).slice(0, 9).map(amount).join("")}</div>
 <details ${more.some((k) => errors[k]) ? "open" : ""}><summary>My slip shows other boxes</summary>
 <fieldset><legend>Box 28 · Exempt</legend>${["CPP/QPP", "EI", "PPIP"].map((k) => `<label class="choice"><input type="checkbox" name="${k}" ${source()[k] ? "checked" : ""}>${k}</label>`).join("")}</fieldset>
 <div class="grid">${field("box45", "Box 45 · Dental code", ["1", "2", "3", "4", "5"])}${more.map(amount).join("")}</div></details>` +
    ask("other", scope.OTHER_BOX_QUESTION) +
    btn("+ Add another T4", "add")
  );
}
function savings() {
  return (
    heading(
      "RRSP contributions",
      "Use the totals from all your receipts for each period. Enter 0 if you have none for a period.",
    ) +
    Object.entries(rrsp)
      .map(([k, [label, hint]]) => field(k, label, null, hint))
      .join("")
  );
}
function questions() {
  const [title, ...ids] = groups[page - 4];
  return (
    `<div class="kicker">Group ${page - 3} of 5</div>` +
    heading(title, "Answer each question for 2025.") +
    ids.map((k) => ask(k, scope.QUESTIONS[k].ask)).join("")
  );
}
function review() {
  const section = (title, n, body) =>
    `<section><div class="row"><h2>${title}</h2>${btn("Edit " + title, n)}</div>${body}</section>`;
  return (
    heading(
      "Check your entries",
      "Compare these entries with your slips before you view the sample.",
    ) +
    section(
      "About you",
      1,
      row("Born", person.month + " " + person.year) +
        row("Status", person.status) +
        row("Dependants", person.deps) +
        row("Province or territory", person.province) +
        row("All year", person.sk),
    ) +
    section(
      "Your slips",
      PICK,
      row("T4", slips.length) +
        (person.RRSP ? row("RRSP", person.qtyRRSP || 1) : ""),
    ) +
    slips
      .map((s, i) =>
        section(
          "T4 " + (i + 1),
          "slip" + i,
          [
            ...new Set([
              "box10",
              ...Object.keys(boxes).slice(0, 9),
              ...Object.keys(s),
            ]),
          ]
            .filter((k) => s[k] || ["box24", "box26"].includes(k))
            .map((k) =>
              row(
                k === "other"
                  ? "Other unlisted boxes"
                  : k.startsWith("box")
                    ? box(k) + " " + (boxes[k] || "")
                    : "Box 28 · " + k,
                s[k] === true ? "Exempt" : escapeText(s[k]) || "Blank",
              ),
            )
            .join(""),
        ),
      )
      .join("") +
    (person.RRSP
      ? section(
          "RRSP",
          3,
          Object.keys(rrsp)
            .map((k) => row(rrsp[k][0], escapeText(person[k]) || "Maximum"))
            .join(""),
        )
      : "") +
    section(
      "Deductions and credits",
      CLAIMS,
      claims
        .filter(([k]) => person[k])
        .map(([, title]) => title)
        .join(", ") || "None selected",
    ) +
    "<h2>Questions</h2>" +
    groups
      .map(
        ([title, ...ids], i) =>
          `<details><summary>${title} · All no</summary>${ids.map((k) => row(scope.QUESTIONS[k].ask, person[k])).join("")}${btn("Edit " + title, i + 4)}</details>`,
      )
      .join("") +
    '<p class="notice">The next screen shows a fixed example. Your entries do not change the numbers.</p>'
  );
}
const forms = {
  T1: "Personal tax return",
  SK428: "Saskatchewan tax",
  S7: "RRSP contributions",
  S8: "CPP contributions",
  T2204: "EI overpayment",
  "5000-D1": "Federal worksheet",
};
const labels = {
  10100: "Employment income",
  15000: "Total income",
  20800: "RRSP deduction",
  22215: "Enhanced CPP deduction",
  23600: "Net income",
  26000: "Taxable income",
  30000: "Basic personal amount",
  42000: "Federal tax",
  42800: "Saskatchewan tax",
  43500: "Total payable",
  43700: "Tax deducted from pay",
  44800: "CPP overpayment",
  45000: "EI overpayment",
  48200: "Total credits",
  167: "Refund or balance owing",
  48400: "Refund",
  48500: "Balance owing",
};
const dollars = (s) => "$" + s.replace(/\B(?=(\d{3})+\.)/g, ",");
function result() {
  const { lines } = examples[sample];
  const amount = (line, form = "T1") =>
    dollars(lines.find((l) => l.form === form && l.line === line).amount);
  const checks = [
    sample === 2 && "No income tax is entered for this slip. Check box 22.",
    "Check that you entered a T4 from every employer you had in 2025.",
    sample === 0
      ? amount("23", "S7") +
        " of RRSP contributions is not deducted for 2025. Include Schedule 7 when you file, so it is on record for a later year."
      : "No RRSP is entered. Add it if you contributed from March 4, 2025, to March 2, 2026, or have unused contributions from earlier years.",
    "The Canada workers benefit is not included. If you worked and your income was low, check Schedule 6, because you may get more money back than shown.",
    "The GST/HST credit and the Saskatchewan low-income tax credit are not in this estimate. The CRA works them out after you file.",
    sample === 1 && "The due date for a 2025 balance owing is April 30, 2026.",
  ];
  return `<div class="kicker">Fixed example · 2025</div>
 ${heading(["Estimated refund", "Estimated balance owing", "No refund or balance owing"][sample])}
 <div class="total">${dollars(lines.at(-1).amount)}</div>
 <p>This is an estimate, not a filed return. BrightTax is not certified by the CRA and cannot file. Check every amount before you file with certified software.</p>
 <div class="actions screen">${["Refund", "Owing", "Zero"].map((s, i) => (i === sample ? `<b>${s}</b>` : btn(s, "result" + i))).join("")}</div>
 <h2>How it adds up</h2>
 ${[
   ["", "42000"],
   ["+ ", "42800"],
   ["= ", "43500"],
   ["− ", "43700"],
   ["− ", "44800"],
   ["− ", "45000"],
 ]
   .filter(([, id]) => lines.some((l) => l.form === "T1" && l.line === id))
   .map(([sign, id]) => row(sign + labels[id] + " · " + id, amount(id)))
   .join("")}
 <div class="answer">${row("= " + ["Refund", "Balance owing", "No amount due"][sample], amount("167").replace("$-", "−$"))}</div>
 ${sample === 0 ? "<p>The minus sign means you paid more than you owed. You get the difference back.</p>" : ""}
 <h2>Benefits and credits · Not included</h2><p>The Canada workers benefit, GST/HST credit and Saskatchewan low-income tax credit are outside this estimate.</p>
 <h2>Before you file</h2>${checks
   .filter(Boolean)
   .map((s) => `<label class="check"><input type="checkbox">${s}</label>`)
   .join("")}
 <section class="screen print-options" aria-labelledby="print-title"><h2 id="print-title">Print your estimate</h2><p>The summary fits on one page.</p><label class="check"><input id="full" type="checkbox"> Include full line-by-line workings</label>${btn("Print summary", "print", "outline")}</section>
 <div class="workings"><h2>Line by line</h2><p class="screen">Open a form, then choose a line to see where it came from.</p>
 ${Object.entries(forms)
   .map(([form, title]) => {
     const list = lines.filter((l) => l.form === form);
     return !list.length
       ? ""
       : `<details class="form"><summary>${form} · ${title}</summary>${list.map((l) => `<details><summary><span>${l.part ? l.part + " · " : ""}Line ${l.line} ${form === "T1" ? labels[l.line] || "" : ""}</span><strong>${l.amount ? dollars(l.amount) : l.count}</strong></summary><p>${escapeText(l.working)}</p></details>`).join("")}</details>`;
   })
   .join("")}</div>`;
}
function draw(stop, focus) {
  const path = route(),
    steps = path.map((x) => x[1]);
  const current =
    path.findIndex(([id]) => id === (page >= 4 && page <= 8 ? 4 : page)) + 1;
  const back = page > 4 && page <= 8 ? page - 1 : (path[current - 2]?.[0] ?? 0);
  const next =
    page === 9
      ? "View sample result"
      : reviewing && page !== PICK
        ? "Back to review"
        : "Continue";
  const summary = Object.keys(errors).length
    ? `<div class="mistakes" tabindex="-1"><b>Check these entries</b>${Object.entries(
        errors,
      )
        .map(([key, msg]) => btn(msg, "focus:" + key))
        .join("")}</div>`
    : "";
  const body = stop
    ? heading("This situation isn’t covered yet") +
      `<h2>${stop[0]}</h2><p>${stop[1].message}</p><p>We can’t show an estimate because a missing part could make the amount wrong. Check your entry or use certified software that covers your situation.</p>${btn("Check my entry", page, "primary")}`
    : (page === 0
        ? start
        : page === 1
          ? about
          : page === 2
            ? t4
            : page === 3
              ? savings
              : page === PICK
                ? picker
                : page === CLAIMS
                  ? deductions
                  : page <= 8
                    ? questions
                    : page === 9
                      ? review
                      : result)();
  app.innerHTML =
    page === 0
      ? body
      : `<div class="layout"><aside><div class="kicker">2025 estimate</div>${steps.map((s, i) => `<div class="step" ${current === i + 1 ? 'aria-current="step"' : ""}><span>${i + 1}</span>${s}</div>`).join("")}</aside>
 <form autocomplete="off" novalidate><div class="mobile">Step ${current} of ${steps.length} · ${steps[current - 1]}</div>${summary}${body}
 ${stop ? "" : `<div class="bottom screen">${reviewing && page !== 10 && page !== 9 && page !== PICK ? "<span></span>" : btn("← Back", page === 10 ? (reviewing ? 9 : 0) : back)}${page === 10 ? btn("Start again", "reset", "outline") : btn(next + " &nbsp; →", "next", "primary")}</div>`}</form></div>`;
  if (!stop && page === 1) regionNotice();
  document.title = app.querySelector("h1").textContent + " · BrightTax";
  if (focus) {
    document.getElementById(focus)?.focus();
    return;
  }
  window.scrollTo(0, 0);
  app.querySelector(".mistakes,h1").focus({ preventScroll: true });
}
function validate() {
  const s = source();
  const required = (k, label) => {
    if (!s[k]) errors[k] = label;
  };
  const money = (k) => {
    const v = s[k];
    if (
      (v && !/^-?\d+(\.\d{1,2})?$/.test(v)) ||
      (v?.startsWith("-") && k !== "deductionLimit")
    )
      errors[k] =
        (rrsp[k]?.[0] || box(k)) +
        " — enter dollars with up to two decimal places, without commas or a dollar sign.";
  };
  if (page === 1) {
    if (!/^[1-9]\d{3}$/.test(s.year) || s.year > 2025)
      errors.year = "Enter a four-digit birth year no later than 2025.";
    required("month", "Choose a birth month.");
    required("status", "Choose your marital status.");
    required("deps", "Answer the question about dependants.");
    required("province", "Choose your province or territory.");
    required("sk", "Answer the question about living there all year.");
    if (s.province && s.province !== "Saskatchewan")
      return [s.province + " · Not ready yet", scope.RESIDENCY_REASON];
    if (!errors.year && s.year <= 1960) return ["Birth year", scope.AGE_REASON];
    if (s.status && s.status !== "Single")
      return ["Marital status · " + s.status, scope.MARITAL_REASON];
    if (s.deps === "Yes") return ["Dependants · Yes", scope.DEPENDANTS_REASON];
    if (s.sk === "No")
      return ["Saskatchewan all year · No", scope.RESIDENCY_REASON];
  } else if (page === PICK || page === CLAIMS) {
    const items = page === PICK ? Object.values(catalog).flat() : claims;
    for (const [id, title] of items) {
      if (!person[id]) continue;
      if (!ready.includes(id))
        return [
          title + " · Not ready yet",
          {
            message:
              "No estimate can be shown. Leaving this out could give you the wrong amount.",
          },
        ];
      if (page === PICK && !/^[1-9]\d{0,2}$/.test(person["qty" + id] ?? 1))
        errors["qty" + id] = "Enter a count from 1 to 999 for " + id + ".";
    }
    if (page === PICK && !s.T4)
      return [
        "No T4 selected",
        {
          message:
            "This version needs employment income from a T4 to show an estimate.",
        },
      ];
  } else if (page === 2) {
    required("box10", "Choose the province in box 10.");
    required("other", "Answer the question about other boxes.");
    [...new Set([...Object.keys(boxes), ...more])].forEach(money);
    if (s.box10 === "QC") return ["Box 10 · QC", scope.QUEBEC_PROVINCE_REASON];
    if (["US", "ZZ"].includes(s.box10))
      return ["Box 10 · " + s.box10, scope.OUTSIDE_CANADA_REASON];
    for (const [k, reason] of Object.entries({
      ...scope.OUT_OF_SCOPE_BOXES,
      box55: scope.BOX55_REASON,
    })) {
      if (!errors[k] && /[1-9]/.test(s[k])) return [box(k), reason];
    }
    for (const k of ["box16", "box16A"])
      if (!errors[k] && /[1-9]/.test(s[k])) {
        if (person.year > 2007) return [box(k), scope.UNDER_18_CPP_REASON];
        if (person.year === "2007" && person.month === "December")
          return [box(k), scope.TURNED_18_IN_DECEMBER_CPP_REASON];
      }
    if (s.other === "Yes")
      return ["Other boxes or codes", scope.OTHER_BOX_REASON];
  } else if (page === 3) {
    if (s.RRSP) {
      for (const k in rrsp) {
        if (k !== "amountToDeduct")
          required(k, "Enter an amount for " + rrsp[k][0] + ".");
        money(k);
      }
      if (
        !errors.deductionLimit &&
        s.deductionLimit?.startsWith("-") &&
        /[1-9]/.test(s.deductionLimit)
      )
        return ["2025 deduction limit", scope.NEGATIVE_LIMIT_REASON];
    }
  } else if (page <= 8) {
    const ids = groups[page - 4].slice(1);
    for (const [i, k] of ids.entries()) {
      required(k, "Answer question " + (i + 1) + " in this group.");
      if (s[k] === "Yes") return [scope.QUESTIONS[k].ask, scope.QUESTIONS[k]];
    }
  }
}
function regionNotice() {
  const unavailable =
    (person.province && person.province !== "Saskatchewan") ||
    person.sk === "No";
  document.getElementById("region").innerHTML = unavailable
    ? '<p class="notice">Not ready yet. No estimate can be shown. Without full provincial or territorial tax, the amount could be wrong.</p>'
    : "";
}
app.oninput = ({ target: t }) => {
  if (t.id === "search") {
    filterSlips(t.value);
    return;
  }
  if (t.id === "full") {
    app.querySelector('[data-go="print"]').textContent = t.checked
      ? "Print full workings"
      : "Print summary";
    return;
  }
  if (!t.name) return;
  if (
    page === PICK &&
    t.type === "checkbox" &&
    !t.checked &&
    errors["qty" + t.name]
  ) {
    delete errors["qty" + t.name];
    app.querySelector('[data-go="focus:qty' + t.name + '"]')?.remove();
    if (!Object.keys(errors).length) app.querySelector(".mistakes")?.remove();
  }
  source()[t.name] = t.type === "checkbox" ? t.checked : t.value;
  if (errors[t.name]) {
    delete errors[t.name];
    document.getElementById("err-" + t.name)?.remove();
    app.querySelector('[data-go="focus:' + t.name + '"]')?.remove();
    app.querySelectorAll('[name="' + t.name + '"]').forEach((el) => {
      el.removeAttribute("aria-invalid");
      el.removeAttribute("aria-describedby");
    });
    if (!Object.keys(errors).length) app.querySelector(".mistakes")?.remove();
  }
  if (page === 1) regionNotice();
  if (page >= 4 && page <= 8 && scope.QUESTIONS[t.name]) {
    const group = t.closest("fieldset");
    group.querySelector(".notice")?.remove();
    if (t.value === "Yes")
      group.insertAdjacentHTML(
        "beforeend",
        `<p class="notice" role="alert">Not ready yet. ${scope.QUESTIONS[t.name].message} We can’t show an estimate because leaving this out could make it wrong.</p>`,
      );
  }
  if ((page === PICK || page === CLAIMS) && t.type === "checkbox") {
    const item = t.closest(".item");
    const data = (page === PICK ? Object.values(catalog).flat() : claims).find(
      ([id]) => id === t.name,
    );
    item.outerHTML = option(data, page === PICK);
    document.getElementById(t.name).focus({ preventScroll: true });
    const list = route();
    app.querySelector("aside").innerHTML =
      '<div class="kicker">2025 estimate</div>' +
      list
        .map(
          ([id, title], i) =>
            `<div class="step" ${id === page ? 'aria-current="step"' : ""}><span>${i + 1}</span>${title}</div>`,
        )
        .join("");
    app.querySelector(".mobile").textContent =
      "Step " +
      (list.findIndex(([id]) => id === page) + 1) +
      " of " +
      list.length +
      " · " +
      list.find(([id]) => id === page)[1];
  }
};
app.onsubmit = (e) => {
  e.preventDefault();
  app.querySelector('[data-go="next"]')?.click();
};
app.onclick = (e) => {
  const action = e.target.closest("button")?.dataset.go;
  if (!action) return;
  if (action.startsWith("focus:")) {
    const target = app.querySelector('[name="' + action.slice(6) + '"]');
    if (!target) return;
    const details = target.closest("details");
    if (details) details.open = true;
    target.focus();
    return;
  }
  if (action === "print") {
    window.print();
    return;
  }
  errors = {};
  if (
    action === "next" ||
    action === "add" ||
    (action.startsWith("slip") && page === 2)
  ) {
    let stop = validate();
    if (
      page === 2 &&
      action === "next" &&
      !stop &&
      !Object.keys(errors).length
    ) {
      const active = slip;
      for (let i = 0; i < slips.length; i++) {
        slip = i;
        stop = validate();
        if (stop || Object.keys(errors).length) break;
        slip = active;
      }
    }
    if (stop) {
      errors = {};
      draw(stop);
      return;
    }
    if (Object.keys(errors).length) {
      draw();
      return;
    }
  }
  if (action === "remove") {
    slips.splice(slip, 1);
    person.qtyT4 = slips.length;
    slip = 0;
  } else if (action === "add") {
    slip = slips.push({}) - 1;
    person.qtyT4 = slips.length;
  } else if (action.startsWith("slip")) {
    page = 2;
    slip = Number(action.slice(4));
  } else if (action.startsWith("result")) {
    page = 10;
    sample = Number(action.slice(6));
  } else if (action === "reset") {
    location.reload();
    return;
  } else if (action === "next") {
    if (page === 9) {
      page = 10;
      sample = 0;
    } else if (page === PICK) {
      reviewing = false;
      slips = Array.from(
        { length: Number(person.qtyT4 ?? 1) },
        (_, i) => slips[i] || {},
      );
      slip = 0;
      page = 2;
    } else if (reviewing) page = 9;
    else if (page >= 4 && page <= 8) page++;
    else {
      const path = route();
      page = path[path.findIndex(([id]) => id === page) + 1][0];
    }
  } else page = Number(action);
  if (page === 9) reviewing = true;
  if (page === 0) {
    reviewing = false;
    slip = 0;
  }
  draw();
};
let closed = [];
window.onbeforeprint = () => {
  const full = document.getElementById("full")?.checked;
  document.body.classList.toggle("full", !!full);
  if (!full) return;
  closed = [...app.querySelectorAll("details:not([open])")];
  closed.forEach((d) => (d.open = true));
};
window.onafterprint = () => {
  closed.forEach((d) => (d.open = false));
  closed = [];
  document.body.classList.remove("full");
};
draw();
