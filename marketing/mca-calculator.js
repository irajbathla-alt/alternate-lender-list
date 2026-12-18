const money = new Intl.NumberFormat('en-CA', {style: 'currency', currency: 'CAD'});

function calculate(advance, factor, term, unit, daysPerWeek) {
  const principal = Math.round(advance * 100);
  const total = Math.round(principal * Math.round(factor * 10000) / 10000);
  const dailyCount = unit === 'weeks' ? term * daysPerWeek : term;
  const weeklyCount = Math.ceil(dailyCount / daysPerWeek);
  const schedule = count => {
    const regular = Math.min(Math.round(total / count), Math.floor((total - 1) / Math.max(1, count - 1)));
    return {count, regular, final: total - regular * (count - 1)};
  };
  return {total, cost: total - principal, daily: schedule(dailyCount), weekly: schedule(weeklyCount)};
}

const trigger = document.getElementById('openMcaCalculator');
if (trigger) {
  const brokerSide = trigger.dataset.mode === 'broker';
  let estimate = null;
  const dialog = document.createElement('dialog');
  dialog.className = 'vfc-marketing';
  dialog.setAttribute('aria-labelledby', 'mcaCalculatorTitle');
  dialog.innerHTML = '<header><div><h2 id="mcaCalculatorTitle">Cash Advance Calculator</h2><p>Fixed-payment estimate in CAD</p></div><button type="button" class="mk-close" aria-label="Close calculator">×</button></header>'
    + '<form class="mk-panel mk-editor"><label>Advance amount ($)<input name="advance" type="number" min="1" max="10000000" step="0.01" required></label>'
    + '<label>Factor rate<input name="factor" type="number" min="1" max="10" step="0.0001" placeholder="1.25" required></label>'
    + '<label>Term unit<select name="unit"><option value="weeks">Weeks</option><option value="days">Daily payment days</option></select></label>'
    + '<label>Term length<input name="term" type="number" min="1" max="3650" step="1" required></label>'
    + '<label>Payment days per week<select name="days"><option value="5">5 business days</option><option value="6">6 days</option><option value="7">7 calendar days</option></select></label>'
    + '<button type="submit">Calculate</button><div class="mca-results" aria-live="polite"></div>'
    + (brokerSide ? '<fieldset class="mca-print" hidden><legend>Broker copy</legend>'
      + '<label>Brokerage or brand name <input name="brand" maxlength="100" placeholder="Optional"></label>'
      + '<label>Schedule to print<select name="schedule"><option value="daily">Daily</option><option value="weekly">Weekly</option></select></label>'
      + '<button type="button" class="mca-print-button">Print / Save as PDF</button></fieldset>' : '')
    + '<p class="mk-status">Estimates exclude separate fees and holidays. Daily and weekly are alternative schedules. A partial week is rounded up for the weekly estimate. Sales-based remittances can vary.</p></form>';
  const form = dialog.querySelector('form');
  const result = dialog.querySelector('.mca-results');
  const format = cents => money.format(cents / 100);
  const printTools = dialog.querySelector('.mca-print');
  form.addEventListener('input', event => {
    if (printTools?.contains(event.target)) return;
    estimate = null;
    result.replaceChildren();
    if (printTools) printTools.hidden = true;
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(form);
    estimate = calculate(Number(fields.get('advance')), Number(fields.get('factor')),
      Number(fields.get('term')), fields.get('unit'), Number(fields.get('days')));
    result.replaceChildren();
    if (estimate.daily.count > estimate.total) {
      result.textContent = 'The daily payment count exceeds the total number of cents. Shorten the term or increase the advance.';
      return;
    }
    const line = (label, value) => {
      const row = document.createElement('p');
      const title = document.createElement('strong');
      title.textContent = label + ' ';
      row.append(title, value);
      result.append(row);
    };
    if (printTools) printTools.hidden = false;
    line('Total repayment', format(estimate.total));
    line('Financing cost', format(estimate.cost));
    for (const [label, item] of [['Daily', estimate.daily], ['Weekly', estimate.weekly]]) {
      const payment = item.count === 1 ? item.final : item.regular;
      line(label, format(payment) + ' · ' + item.count + (item.count === 1 ? ' payment' : ' payments') +
        (item.count > 1 && item.final !== payment ? ' (final payment ' + format(item.final) + ')' : ''));
    }
  });
  if (printTools) dialog.querySelector('.mca-print-button').onclick = () => {
    if (!estimate || !trigger.dataset.brokerName) return;
    const fields = new FormData(form);
    const selected = fields.get('schedule');
    const item = estimate[selected];
    const rows = [
      ['Advance amount', money.format(Number(fields.get('advance')))],
      ['Factor rate', String(Number(fields.get('factor')))],
      ['Total repayment', format(estimate.total)],
      ['Financing cost', format(estimate.cost)],
      ['Payment frequency', selected === 'daily' ? 'Daily' : 'Weekly'],
      ['Estimated term', item.count + (selected === 'daily' ? ' payment days' : ' weeks')],
      ['Scheduled payment', format(item.count === 1 ? item.final : item.regular)],
    ];
    if (item.count > 1 && item.final !== item.regular) rows.push(['Final payment', format(item.final)]);
    const page = window.open('', '_blank');
    if (!page) {
      result.append(document.createTextNode(' Allow pop-ups to print this estimate.'));
      return;
    }
    page.opener = null;
    const doc = page.document;
    doc.title = 'Cash Advance Estimate';
    const add = (tag, content, parent = doc.body) => {
      const element = doc.createElement(tag);
      element.textContent = content;
      parent.append(element);
      return element;
    };
    add('style', 'body{margin:46px auto;padding:0 24px;max-width:680px;font:15px Arial,sans-serif;color:#202020}h1{font-size:30px;margin-top:30px}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:11px;border-bottom:1px solid #ddd}th{width:52%}small{display:block;margin-top:22px;line-height:1.5}', doc.head);
    const brand = String(fields.get('brand') || '').trim();
    if (brand) add('h2', brand);
    add('p', trigger.dataset.brokerName + (trigger.dataset.brokerEmail ? ' · ' + trigger.dataset.brokerEmail : ''));
    add('h1', 'Cash Advance Estimate');
    const table = add('table', '');
    for (const [label, value] of rows) {
      const row = table.insertRow();
      add('th', label, row).scope = 'row';
      add('td', value, row);
    }
    add('small', 'Illustrative estimate. Separate fees and holidays are excluded. Sales-based remittances can vary. Final terms are subject to the financing agreement.');
    page.focus();
    page.print();
  };
  dialog.querySelector('.mk-close').onclick = () => dialog.close();
  let brokerOwner;
  trigger.addEventListener('click', () => {
    if (dialog.open || (brokerSide && !trigger.dataset.brokerName)) return;
    if (brokerSide && brokerOwner !== trigger.dataset.brokerId) {
      brokerOwner = trigger.dataset.brokerId;
      form.reset();
      estimate = null;
      result.replaceChildren();
      printTools.hidden = true;
    }
    dialog.showModal();
  });
  document.body.append(dialog);
}
