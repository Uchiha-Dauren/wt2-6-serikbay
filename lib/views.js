'use strict';



const { FIELDS } = require('./validate');
const { BUDGET_LIMIT, EXPENSIVE_LIMIT } = require('./calculator');

const STUDENT_NAME = 'Dauren Serikbay';
const STUDENT_ID = '<YOUR_STUDENT_ID>';
const VARIANT = '6';
const DOMAIN = 'Travel Planner';


const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
}

const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

function fillTemplate(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) =>
    Object.hasOwn(vars, key) ? vars[key] : match
  );
}


const CATEGORIES = {
  budget: { label: 'Budget trip', note: `Total cost is under ${whole.format(BUDGET_LIMIT)} KZT` },
  standard: {
    label: 'Standard trip',
    note: `Total cost is ${whole.format(BUDGET_LIMIT)} to ${whole.format(EXPENSIVE_LIMIT)} KZT`,
  },
  expensive: { label: 'Expensive trip', note: `Total cost is over ${whole.format(EXPENSIVE_LIMIT)} KZT` },
};

function badge(category) {
  const info = CATEGORIES[category];
  return `<span class="badge badge--${escapeHtml(category)}">${escapeHtml(info.label)}</span>`;
}


function layout(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} | Road-Trip Cost Calculator</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <header class="site-header">
    <a class="brand" href="/">Road-Trip Cost Calculator</a>
    <nav aria-label="Main">
      <a href="/">Calculator</a>
      <a href="/about">About</a>
      <a href="/api/history">History (JSON)</a>
    </nav>
  </header>
  <main>
${bodyHtml}
  </main>
  <footer class="site-footer">
    <p>${escapeHtml(STUDENT_NAME)} — Student ID: ${escapeHtml(STUDENT_ID)}</p>
  </footer>
</body>
</html>
`;
}



function renderForm(template, raw = {}, errors = {}) {
  const vars = {};

  for (const name of Object.keys(FIELDS)) {
    vars[name] = escapeHtml(raw[name] ?? ''); // goes inside value="..."
    vars[`${name}Error`] = errors[name]
      ? `<p class="field-error" id="${name}-error">${escapeHtml(errors[name])}</p>`
      : '';
  }

  const count = Object.keys(errors).length;
  vars.errorSummary = count
    ? `<div class="alert" role="alert">Please fix the ${count} field${count === 1 ? '' : 's'} below and calculate again.</div>`
    : '';

  return fillTemplate(template, vars);
}


function renderResult(input, result, recent) {
  const info = CATEGORIES[result.category];

  const rows = recent
    .map(
      (entry) => `
          <tr>
            <td>${escapeHtml(entry.createdAt.slice(0, 19).replace('T', ' '))}</td>
            <td class="num">${escapeHtml(entry.input.distance)}</td>
            <td class="num">${escapeHtml(entry.input.passengers)}</td>
            <td class="num">${money.format(entry.result.totalCost)}</td>
            <td>${badge(entry.result.category)}</td>
          </tr>`
    )
    .join('');

  const body = `
    <h1>Your trip cost</h1>

    <section class="sign" aria-labelledby="total-heading">
      <h2 id="total-heading">Total cost, one way</h2>
      <p class="sign-amount">${money.format(result.totalCost)} <span class="sign-unit">KZT</span></p>
      <p>${badge(result.category)} <span class="badge-note">${escapeHtml(info.note)}</span></p>
    </section>

    <dl class="figures">
      <div><dt>Fuel needed</dt><dd>${money.format(result.fuelNeeded)} L</dd></div>
      <div><dt>Cost per passenger</dt><dd>${money.format(result.costPerPassenger)} KZT</dd></div>
      <div><dt>Round-trip cost</dt><dd>${money.format(result.roundTripCost)} KZT</dd></div>
    </dl>

    <h2>What you entered</h2>
    <dl class="figures">
      <div><dt>Distance</dt><dd>${escapeHtml(input.distance)} km</dd></div>
      <div><dt>Fuel consumption</dt><dd>${escapeHtml(input.consumption)} L/100 km</dd></div>
      <div><dt>Fuel price</dt><dd>${escapeHtml(input.fuelPrice)} KZT/L</dd></div>
      <div><dt>Passengers</dt><dd>${escapeHtml(input.passengers)}</dd></div>
      <div><dt>Toll costs</dt><dd>${escapeHtml(input.tollCosts)} KZT</dd></div>
    </dl>

    <p><a class="button" href="/">Calculate again</a></p>

    <h2>Last 10 calculations</h2>
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>Time (UTC)</th><th class="num">Distance, km</th><th class="num">Passengers</th><th class="num">Total, KZT</th><th>Category</th></tr>
        </thead>
        <tbody>${rows}
        </tbody>
      </table>
    </div>`;

  return layout('Trip cost', body);
}

// ---- Page 3: about ----------------------------------------------------------

function renderAbout() {
  const body = `
    <h1>About this project</h1>
    <dl class="figures">
      <div><dt>Full name</dt><dd>${escapeHtml(STUDENT_NAME)}</dd></div>
      <div><dt>Student ID</dt><dd>${escapeHtml(STUDENT_ID)}</dd></div>
      <div><dt>Variant</dt><dd>${escapeHtml(VARIANT)}</dd></div>
      <div><dt>Domain</dt><dd>${escapeHtml(DOMAIN)}</dd></div>
      <div><dt>Course</dt><dd>Web Technologies 2 (Back End), Assignment 1</dd></div>
    </dl>
    <p><a class="button" href="/">Back to the calculator</a></p>`;

  return layout('About', body);
}


function renderError(status, title, message) {
  const body = `
    <h1>${escapeHtml(status)} ${escapeHtml(title)}</h1>
    <p>${escapeHtml(message)}</p>
    <p><a class="button" href="/">Back to the calculator</a></p>`;

  return layout(`${status} ${title}`, body);
}

module.exports = { renderForm, renderResult, renderAbout, renderError, escapeHtml };
