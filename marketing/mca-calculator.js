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
    + '<p class="mk-status">Estimates exclude separate fees and holidays. Daily and weekly are alternative schedules. A partial week is rounded up for the weekly estimate. Sales-based remittances can vary.</p></form>';
  const form = dialog.querySelector('form');
  const result = dialog.querySelector('.mca-results');
  const format = cents => money.format(cents / 100);
  form.addEventListener('input', () => result.replaceChildren());
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(form);
    const estimate = calculate(Number(fields.get('advance')), Number(fields.get('factor')),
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
    line('Total repayment', format(estimate.total));
    line('Financing cost', format(estimate.cost));
    for (const [label, item] of [['Daily', estimate.daily], ['Weekly', estimate.weekly]]) {
      const payment = item.count === 1 ? item.final : item.regular;
      line(label, format(payment) + ' · ' + item.count + (item.count === 1 ? ' payment' : ' payments') +
        (item.count > 1 && item.final !== payment ? ' (final payment ' + format(item.final) + ')' : ''));
    }
  });
  dialog.querySelector('.mk-close').onclick = () => dialog.close();
  trigger.addEventListener('click', () => { if (!dialog.open) dialog.showModal(); });
  document.body.append(dialog);
}
