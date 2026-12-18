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
  dialog.className = 'vfc-marketing vfc-mca';
  dialog.setAttribute('aria-labelledby', 'mcaCalculatorTitle');
  dialog.innerHTML = '<header><div><h2 id="mcaCalculatorTitle">Cash Advance Calculator</h2><p>Fixed-payment estimate in CAD</p></div><button type="button" class="mk-close" aria-label="Close calculator">×</button></header>'
    + '<form class="mk-panel mk-editor"><fieldset class="mca-frequency"><legend>Payment schedule</legend>'
    + '<div class="mca-options"><label><input type="radio" name="schedule" value="daily"><span><strong>Daily</strong><small>Each payment day</small></span></label>'
    + '<label><input type="radio" name="schedule" value="weekly" checked><span><strong>Weekly</strong><small>One payment per week</small></span></label></div></fieldset>'
    + '<div class="mca-inputs"><div class="mca-range-field"><label>Advance amount ($)<input name="advance" type="number" min="1" max="10000000" step="0.01" value="10000" required></label><input type="range" name="advanceSlider" aria-label="Advance amount in dollars" min="1000" max="500000" step="1000" value="10000"><div class="mca-scale"><span>$1,000</span><span>$500,000</span></div></div>'
    + '<label>Factor rate<input name="factor" type="number" min="1" max="10" step="0.0001" placeholder="1.25" required></label>'
    + '<label>Term unit<select name="unit"><option value="weeks">Weeks</option><option value="days">Daily payment days</option></select></label>'
    + '<div class="mca-range-field"><label>Term length<input name="term" type="number" min="1" max="3650" step="1" value="12" required></label><input type="range" name="termSlider" aria-label="Term in weeks" min="1" max="104" step="1" value="12"><div class="mca-scale"><span class="mca-term-min">1 week</span><span class="mca-term-max">104 weeks</span></div></div>'
    + '<label>Payment days per week<select name="days"><option value="5">5 business days</option><option value="6">6 days</option><option value="7">7 calendar days</option></select></label></div>'
    + '<button type="submit">Calculate payment</button><div class="mca-results" hidden aria-live="polite"></div>'
    + (brokerSide ? '<fieldset class="mca-print" hidden><legend>Broker copy</legend>'
      + '<label>Broker phone <input name="brokerPhone" type="tel" maxlength="40" autocomplete="tel" placeholder="Optional"></label>'
      + '<button type="button" class="mca-print-button">Print / Save as PDF</button></fieldset>' : '')
    + '<p class="mk-status">Estimates exclude separate fees and holidays. Weekly estimates round a partial week up. Sales-based remittances can vary.</p></form>';
  const form = dialog.querySelector('form');
  const result = dialog.querySelector('.mca-results');
  const format = cents => money.format(cents / 100);
  const printTools = dialog.querySelector('.mca-print');
  const selectedSchedule = () => form.elements.namedItem('schedule').value;
  function renderEstimate() {
    result.replaceChildren();
    result.hidden = !estimate;
    if (printTools) printTools.hidden = !estimate;
    if (!estimate) return;
    const selected = selectedSchedule();
    const item = estimate[selected];
    const label = selected === 'daily' ? 'Daily' : 'Weekly';
    const card = (name, value, primary = false) => {
      const row = document.createElement('div');
      row.className = primary ? 'mca-result mca-primary' : 'mca-result';
      const caption = document.createElement('span');
      caption.textContent = name;
      const amount = document.createElement('strong');
      amount.textContent = value;
      row.append(caption, amount);
      result.append(row);
    };
    card(label + ' payment', format(item.count === 1 ? item.final : item.regular), true);
    card('Total repayment', format(estimate.total));
    card('Financing cost', format(estimate.cost));
    card('Number of payments', String(item.count));
    if (item.count > 1 && item.final !== item.regular) card('Final payment', format(item.final));
  }
  const advanceSlider = form.elements.namedItem('advanceSlider');
  const termSlider = form.elements.namedItem('termSlider');
  function syncSliders() {
    const days = form.elements.namedItem('unit').value === 'days';
    termSlider.max = days ? 728 : 104;
    termSlider.setAttribute('aria-label', days ? 'Term in daily payment days' : 'Term in weeks');
    dialog.querySelector('.mca-term-min').textContent = days ? '1 day' : '1 week';
    dialog.querySelector('.mca-term-max').textContent = days ? '728 days' : '104 weeks';
    advanceSlider.value = form.elements.namedItem('advance').value || advanceSlider.min;
    termSlider.value = form.elements.namedItem('term').value || termSlider.min;
    for (const slider of [advanceSlider, termSlider]) {
      const progress = (Number(slider.value) - Number(slider.min)) / (Number(slider.max) - Number(slider.min));
      slider.style.setProperty('--mca-progress', (Math.max(0, Math.min(1, progress)) * 100) + '%');
    }
  }
  form.addEventListener('input', event => {
    if (printTools?.contains(event.target)) return;
    if (event.target === advanceSlider) form.elements.namedItem('advance').value = advanceSlider.value;
    if (event.target === termSlider) form.elements.namedItem('term').value = termSlider.value;
    syncSliders();
    if (event.target.name !== 'schedule') estimate = null;
    renderEstimate();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(form);
    estimate = calculate(Number(fields.get('advance')), Number(fields.get('factor')),
      Number(fields.get('term')), fields.get('unit'), Number(fields.get('days')));
    if (estimate.daily.count > estimate.total) {
      estimate = null;
      renderEstimate();
      result.hidden = false;
      result.textContent = 'Shorten the term or increase the advance to calculate payments of at least one cent.';
      return;
    }
    renderEstimate();
  });
  if (printTools) dialog.querySelector('.mca-print-button').onclick = () => {
    if (!estimate || !trigger.dataset.brokerName) return;
    const fields = new FormData(form);
    const selected = selectedSchedule();
    const item = estimate[selected];
    const rows = [
      ['Advance amount', money.format(Number(fields.get('advance')))],
      ['Factor rate', String(Number(fields.get('factor')))],
      ['Financing cost', format(estimate.cost)],
      ['Payment frequency', selected === 'daily' ? 'Daily' : 'Weekly'],
      ['Estimated term', item.count + (selected === 'daily' ? ' payment days' : ' weeks')],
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
    add('style', `
      @page{size:letter;margin:.6in}
      *{box-sizing:border-box}
      body{max-width:690px;margin:36px auto;padding:0 20px;font:14px/1.45 Arial,sans-serif;color:#222}
      header{border-top:4px solid #252525;padding-top:16px}
      h1{font:32px/1.12 Georgia,serif;margin:14px 0 20px}
      h2{font:21px Georgia,serif;margin:0 0 6px}
      p{margin:0}
      .contact,small,.caption{color:#4a4a4a;overflow-wrap:anywhere}
      .summary,.signatures{display:grid;grid-template-columns:1fr 1fr;gap:12px}
      .summary div{border:1px solid #b7b7b7;border-radius:7px;padding:12px}
      .summary strong{display:block;font:27px Georgia,serif;margin-top:4px}
      table{border-collapse:collapse;width:100%;margin:15px 0}
      th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #dedede}
      th{width:52%;font-weight:600}
      small{display:block;font-size:11px}
      .ack{margin-top:23px;padding-top:13px;border-top:1px solid #777;break-inside:avoid}
      .ack p{font-size:12px}
      .signatures{grid-template-columns:1fr 1fr .6fr;gap:16px;margin-top:28px}
      .broker-signature{margin-top:22px;break-inside:avoid}
      .broker-name{font:22px Georgia,serif;margin-bottom:4px}
      .broker-line{width:min(260px,100%);border-top:1px solid #444;margin-top:24px;padding-top:5px;font-size:11px}
      .signatures div{border-top:1px solid #444;padding-top:5px;font-size:11px}
      @media print{body{margin:0;padding:0;max-width:none}}
    `, doc.head);
    const heading = add('header', '');
    add('h1', 'Cash Advance Estimate', heading);
    const summary = add('div', '');
    summary.className = 'summary';
    for (const [label, value] of [
      ['Total repayment', format(estimate.total)],
      [selected === 'daily' ? 'Daily payment' : 'Weekly payment', format(item.count === 1 ? item.final : item.regular)],
    ]) {
      const card = add('div', '', summary);
      add('span', label, card).className = 'caption';
      add('strong', value, card);
    }
    const table = add('table', '');
    for (const [label, value] of rows) {
      const row = table.insertRow();
      add('th', label, row).scope = 'row';
      add('td', value, row);
    }
    add('small', 'Illustrative estimate. Separate fees and holidays are excluded. Sales-based remittances can vary. Final terms are subject to the financing agreement.');
    const acknowledgement = add('section', '');
    acknowledgement.className = 'ack';
    add('h2', 'Client acknowledgment', acknowledgement);
    add('p', 'I acknowledge receipt of this estimate for review. Any financing agreement is signed separately.', acknowledgement);
    const signatures = add('div', '', acknowledgement);
    signatures.className = 'signatures';
    for (const label of ['Client name', 'Client signature', 'Date']) add('div', label, signatures);
    const brokerBlock = add('section', '');
    brokerBlock.className = 'broker-signature';
    add('p', trigger.dataset.brokerName, brokerBlock).className = 'broker-name';
    const phone = String(fields.get('brokerPhone') || '').trim();
    for (const contact of [phone, trigger.dataset.brokerEmail].filter(Boolean)) {
      add('p', contact, brokerBlock).className = 'contact';
    }
    add('div', 'Broker signature', brokerBlock).className = 'broker-line';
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
      syncSliders();
      form.elements.namedItem('brokerPhone').value = trigger.dataset.brokerPhone || '';
      estimate = null;
      renderEstimate();
    }
    dialog.showModal();
  });
  document.body.append(dialog);
  syncSliders();
}
