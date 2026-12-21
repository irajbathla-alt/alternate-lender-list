import { brokerDetails, brokerIssue, brokerReplyAddress, newsletterImageUrl, newsletterLayout, newsletterLayouts, renderNewsletter } from "../supabase/functions/vfc-marketing-send/newsletter.js?v=14";

(() => {
  'use strict';

  const company = 'Vancouver Finance Company Inc.';
  const fields = [
    ['subject', 'Email subject', 160],
    ['preheader', 'Preview text', 180],
    ['edition', 'Edition', 80],
    ['title', 'Headline', 120],
    ['intro', 'Introduction', 2200, 4],
    ['firstTitle', 'First section heading', 100],
    ['firstBody', 'First section text', 1600, 3],
    ['secondTitle', 'Second section heading', 100],
    ['secondBody', 'Second section text', 1600, 3],
    ['heroImage', 'Hero image URL', 500],
    ['heroAlt', 'Hero image description', 180],
    ['firstImage', 'First section image URL', 500],
    ['secondImage', 'Second section image URL', 500],
    ['layout', 'Layout', 16],
    ['ctaTarget', 'Main website link', 20],
    ['ctaLabel', 'Button text', 60],
    ['ctaUrl', 'Custom button link', 500],
  ];

  // Editable, unsent drafts. No borrower data or lender promises.
  const templates = [
    ['Cash flow','Planning for a gap between invoices and payroll?', 'Map the dates money comes in and payments go out.',
     'When customers pay after payroll is due', 'A profitable month can still leave a gap in your account. Start with the next four weeks and list the dates you expect each invoice to clear.',
     'Find the tightest week','Add payroll, rent and supplier payments to the same calendar. Mark the lowest expected balance and how long it lasts.',
     'Talk through the timing','Reply with the approximate gap and when you expect it to close. We can review whether a credit line or another option fits your payment cycle.'],
    ['Equipment','Buying equipment this year?', 'Three details to include when you ask for a quote.',
     'What will the equipment cost to put to work?', 'A supplier quote is a good starting point. Delivery, installation and training can also affect how much cash you need on day one.',
     'Build a complete estimate','List the purchase price, setup costs and expected delivery date. If you are replacing equipment, include the trade-in estimate.',
     'Compare your options','Tell us what you plan to buy and when you need it. We can help you compare payment schedules with the income you expect the equipment to generate.'],
    ['Seasonal inventory','Planning your next inventory order?', 'Work back from your busy season before placing a deposit.',
     'Make a plan for the weeks before peak sales', 'Inventory often needs to be paid for well before the first sale. A few dates can help you decide how much cash to set aside.',
     'Start with your supplier','Check the deposit, the balance due on shipment and any early payment discounts. Allow time for delivery delays.',
     'Plan for a slower start','What if sales arrive two weeks later than expected? Reply with your order window and we can discuss ways to cover the gap.'],
    ['Business expansion','Ready for a second location?', 'Separate opening costs from the first months of operating expenses.',
     'A budget for opening day and beyond', 'The first rent payment is only part of the cost of expanding. Consider what you will need before opening and while sales build.',
     'Before opening day','List lease deposits, renovations, permits and equipment. Note which expenses have firm quotes and which are still estimates.',
     'After the doors open','Estimate payroll, supplies and rent for the first few months. Share your target opening date and we can discuss financing options for each stage.']
  ];

  const starters = [
    ['Seasonal cash flow', 'Explain how business owners can prepare for a seasonal cash-flow gap. Include two practical steps and an invitation to discuss working capital options.'],
    ['Equipment financing', 'Help business owners plan an equipment purchase. Explain what to prepare before requesting a quote and invite them to discuss financing options.'],
    ['Funding approval story', 'Write a short, anonymized funding approval story using only the confirmed details I provide. Keep approval terms in a compact table and invite readers to explore eligibility.']
  ];

  const approvalHeroImage = 'https://wyejyzxecvvspdruryzh.supabase.co/storage/v1/object/public/vfc-newsletter-images/a1081ecf-d4fb-4b80-a04d-277c4bdac25a.jpg';
  const companyEmail = 'info@vancouverfinancecompany.com';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function designNotes(content) {
    const notes = [];
    const subject = content.subject?.trim() || '';
    const snippet = content.preheader?.trim() || '';
    if (subject.length > 60) notes.push(['subject', 'Put the main point early in the subject so it fits on smaller screens.']);
    if (!snippet) notes.push(['preheader', 'Add inbox preview text.']);
    else if (snippet.toLowerCase() === subject.toLowerCase()) notes.push(['preheader', 'Use preview text that adds a detail to the subject.']);
    if (content.title?.length > 85) notes.push(['title', 'Check how the headline wraps in the phone preview.']);
    const images = [['heroImage','hero image'], ['firstImage','first section image'], ['secondImage','second section image']];
    const seen = new Set();
    for (const [field, label] of images) {
      if (!content[field]) continue;
      const url = newsletterImageUrl(content[field]);
      if (!url) notes.push([field, 'Use a public HTTPS link for your ' + label + '.']);
      else if (seen.has(url)) notes.push([field, 'The ' + label + ' repeats an earlier photo. Consider removing it.']);
      else seen.add(url);
    }
    if (seen.size === 3) notes.push(['secondImage', 'Three photos push the button down. Check the phone preview or remove a section image.']);
    for (const [field,label] of [['intro','introduction'], ['firstBody','first section'], ['secondBody','second section']]) {
      if (content[field]?.split(/\r?\n/).some(line => line.trim().split(/\s+/).length > 65)) {
        notes.push([field, 'Break up the long paragraph in the ' + label + ' for phone readers.']);
      }
    }
    if (content.ctaTarget === 'custom' && !newsletterImageUrl(content.ctaUrl)) notes.push(['ctaUrl', 'Add an HTTPS destination for the custom button.']);
    if (content.ctaLabel?.length > 34) notes.push(['ctaLabel', 'Shorten the button label so it is easier to scan.']);
    return notes;
  }

  function defaults(broker) {
    return {
      layout: 'editorial',
      subject: broker ? 'Business financing update' : 'Business financing update from Vancouver Finance Company',
      preheader: 'Financing options for Canadian businesses.',
      edition: 'Business financing update',
      title: 'Financing for your next step',
      intro: broker
        ? 'If your business needs working capital, equipment or room to grow, I can help you explore financing options for your plans.'
        : 'Vancouver Finance Company helps Canadian businesses explore financing for working capital, equipment and growth.',
      firstTitle: 'Working capital',
      firstBody: 'Explore term financing, a business line of credit or an advance based on future receivables.',
      secondTitle: 'Equipment financing',
      secondBody: 'Discuss financing for business equipment and commercial vehicles.',
    };
  }

  function open({id, broker = null, ai, delivery, approvalDeals = [], loadApprovals, initialCopy = null}) {
    if (!id || (broker && !broker.name) || document.querySelector('.vfc-marketing[open]')) return;
    const storageKey = 'vfc-newsletter-v1:' + (broker ? 'broker:' : 'admin:') + id;
    // A campaign opens as a new, unsent issue. Do not carry over addresses,
    // a previous draft ID, audience selections, or caller-supplied identity.
    const campaignCopy = broker && initialCopy ? Object.fromEntries(
      ['subject','preheader','title','intro','firstTitle','firstBody','secondTitle','secondBody','heroImage','heroAlt']
        .map(key => [key,String(initialCopy[key] || '')])
    ) : null;
    let saved;
    if (!campaignCopy) try { saved = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch {}
    let signup = broker ? brokerDetails(broker) : {};
    let contactDefaults = {...signup};
    const touchedContacts = new Set();
    const contactFields = broker ? ['brokerAddress'] : [];
    const draft = brokerIssue({...defaults(broker), ...contactDefaults, ...saved, ...campaignCopy}, broker);
    if (saved) draft.layout = newsletterLayout(saved.layout);
    const dialog = document.createElement('dialog');
    dialog.className = 'vfc-marketing mk-studio' + (broker ? ' mk-broker' : '');
    dialog.setAttribute('aria-labelledby', 'vfc-marketing-title');
    dialog.innerHTML = `
      <div class="mk-top"><header><div><h2 id="vfc-marketing-title">Marketing</h2>${broker
        ? '<p class="mk-identity"></p>'
        : '<p>Newsletter · '+escape(company)+'</p>'}</div>
        <button type="button" class="mk-close" aria-label="Close marketing">×</button></header>
      <nav class="mk-tabs" aria-label="Marketing sections">
          <button type="button" data-tab="composer">Composer</button><button type="button" data-tab="send">Send<span> Newsletter</span></button><button type="button" data-tab="drafts">Drafts</button><button type="button" data-tab="audience">Audience</button><button type="button" data-tab="history"><span>Send </span>History</button>
      </nav></div>
      <div class="mk-workspace" data-panel="composer">
        <div class="mk-view-switch" aria-label="Composer view">
          <button type="button" data-view="edit" aria-pressed="true">Compose</button>
          <button type="button" data-view="preview" aria-pressed="false">Preview</button>
        </div>
        <div class="mk-compose">
          <details class="mk-edit-fields mk-templates">
            <summary>Start from a template</summary>
            <p>Choose a starting point for a new, editable newsletter.</p>
            <div class="mk-tiles">${templates.map(([topic,subject],i)=>`<button type="button" data-template="${i}"><strong>${escape(topic)}</strong><span>${escape(subject)}</span></button>`).join('')}</div>
          </details>
          ${loadApprovals ? `<details class="mk-edit-fields mk-approval">
            <summary>Use an existing approval</summary>
            <label>Application<select class="mk-approval-deal"><option value="">Choose an application</option>
              ${approvalDeals.map(deal => `<option value="${escape(deal.id)}">${escape(deal.label)}</option>`).join('')}
            </select></label>
            <label class="mk-approval-choice" hidden>Approval<select></select></label>
            <button type="button" class="mk-use-approval" disabled>Use approval in new draft</button>
            <p class="mk-approval-status" role="status">${approvalDeals.length ? '' : 'No eligible applications are available.'}</p>
          </details>` : ''}
          <form class="mk-ai">
            <h3>AI Newsletter Composer</h3>
            <label>Start with an idea
              <select name="starter">
                <option value="">Choose a newsletter idea</option>
                ${starters.map(([label], index) => `<option value="${index}">${label}</option>`).join('')}
              </select>
            </label>
            <label>Describe your newsletter<textarea name="brief" rows="3" maxlength="3000" placeholder="Example: Help small businesses prepare for seasonal cash-flow gaps."></textarea></label>
            <details class="mk-reference"><summary>Attach a PDF or screenshot</summary>
            <label>Reference file <input name="reference" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"></label>
            <p class="mk-reference-note">One PDF, PNG, JPEG or WebP up to 3 MB. Tell the AI if the file is a style example or a source for the story. The upload is not saved.</p></details>
            <label class="mk-check"><input name="artwork" type="checkbox" checked> Generate a hero image</label>
            <button type="submit" disabled>Generate newsletter</button>
            <p class="mk-ai-status" role="status">Checking AI availability…</p>
          </form>
          <form class="mk-editor">
          <div class="mk-draft-title"><h3>Newsletter content</h3><span class="mk-draft-state">New draft</span></div>
          ${broker ? `<details class="mk-edit-fields mk-broker-contact">
            <summary>Broker details</summary>
            <dl>
              <dt>Name</dt><dd data-profile="brokerName"></dd>
              <dt>Email</dt><dd data-profile="brokerEmail"></dd>
              <dt>Phone</dt><dd data-profile="brokerPhone"></dd>
            </dl>
            <p class="mk-reference-note">These details come from your broker account.</p>
            <p class="mk-reply-note mk-reference-note"></p>
          </details>
          <details class="mk-edit-fields mk-mailing">
            <summary>Mailing address</summary>
            <label>Required to send<input name="brokerAddress" maxlength="240" autocomplete="off" placeholder="Business address or PO box"></label>
          </details>` : ''}
          <details class="mk-edit-fields mk-design" open><summary>Layout and artwork</summary>
            <fieldset class="mk-layout"><legend>Layout</legend>
              ${Object.entries(newsletterLayouts).map(([value, label]) => `<label><input type="radio" name="layout" value="${value}"><span class="mk-layout-sample" data-layout="${value}" aria-hidden="true"></span><span>${label}</span></label>`).join('')}
            </fieldset>
            <details class="mk-hero-tools"><summary>Hero image</summary>
              <label>Scene for AI artwork<textarea name="artScene" rows="2" maxlength="600" placeholder="Example: A Canadian shop owner at work in a sunlit storefront."></textarea></label>
              <p class="mk-reference-note">Describe a fictional scene without client details. Only the image changes. The generated photo will have a public link.</p>
              <button type="button" class="mk-generate-art" disabled>Generate hero image</button>
              <p class="mk-art-status" role="status"></p>
              <label>Hero image URL<input name="heroImage" type="url" maxlength="500" placeholder="https://"></label>
              <label>Image description<input name="heroAlt" maxlength="180" placeholder="Optional for a decorative photo"></label>
            </details>
          </details>
          <details class="mk-edit-fields mk-copy"><summary>Edit text and images</summary>
          ${fields.filter(([name]) => !name.startsWith('cta') && !['layout','heroImage','heroAlt'].includes(name)).map(([name,label,max,rows]) => `<label>${label}${rows
            ? `<textarea name="${name}" rows="${rows}" maxlength="${max}" ${name === 'intro' ? 'required' : ''}></textarea>`
            : `<input name="${name}" type="${name.endsWith('Image') ? 'url' : 'text'}" maxlength="${max}" ${name === 'subject' || name === 'title' ? 'required' : ''}>`}</label>`).join('')}
          </details>
          <details class="mk-button-fields"><summary>Customize newsletter button</summary>
          <label>Main website link<select name="ctaTarget">
            <option value="contact">${broker ? 'Contact Us' : 'Contact Human Advisor'}</option>
            ${broker ? '' : `
            <option value="apply">Apply Now</option>
            <option value="eligibility">Check Eligibility</option>
            <option value="website">Visit Website</option>`}
            <option value="custom">Custom link</option>
          </select></label>
          <label>Button text<input name="ctaLabel" maxlength="60" placeholder="Use the default button text"></label>
          <label class="mk-custom-link" hidden>Custom button link<input name="ctaUrl" type="url" maxlength="500" placeholder="https://"></label>
          </details>
          <div class="mk-actions">${broker ? '<button type="button" class="mk-preview-draft">Preview draft</button>' : ''}<button type="submit">Save draft</button><button type="button" class="mk-prepare-send">Prepare to send</button></div>
          <p role="status" class="mk-status">${saved ? 'Previous browser draft loaded. Save it to add it to Drafts.' : 'New draft'}</p>
        </form>
        </div><section class="mk-preview" data-proof="wide">
          <div class="mk-proof-head"><h3>Email preview</h3><div class="mk-proof-switch" aria-label="Preview width">
            <button type="button" data-proof-width="wide" aria-pressed="true">Wide</button><button type="button" data-proof-width="phone" aria-pressed="false">Phone</button>
          </div></div>
          <div class="mk-inbox-card"><p class="mk-preview-subject"></p><p class="mk-inbox-snippet"></p></div>
          <details class="mk-design-check"><summary>Design check <span class="mk-check-count"></span></summary><ul></ul></details>
          <div class="mk-proof-frame">${broker ? '<div class="mk-inline-preview" role="region" aria-label="Newsletter preview" tabindex="0"></div>' : '<iframe title="Newsletter preview" sandbox></iframe>'}</div>
          <div class="mk-export"><button type="button" class="mk-print">Print / Save PDF</button><button type="button" class="mk-download">Download HTML</button></div>
          <p class="mk-export-status" role="status"></p>
        </section>
      </div>
      <section class="mk-panel" data-panel="send" hidden><form class="mk-delivery">
        <h3>Send newsletter</h3>
        <label>Saved newsletter<select name="draft" required></select></label>
        <p class="mk-sender"></p><div class="mk-send-inbox mk-inbox-card" hidden><p class="mk-preview-subject"></p><p class="mk-inbox-snippet"></p><div class="mk-preflight"></div><p class="mk-inbox-review" role="status" hidden></p></div>
        <details class="mk-send-preview" hidden><summary>Preview saved newsletter</summary>${broker ? '<div class="mk-inline-preview" role="region" aria-label="Saved newsletter preview" tabindex="0"></div>' : '<iframe title="Saved newsletter preview" sandbox></iframe>'}</details>
        <label>Find a subscriber<input type="search" name="query" placeholder="Name or email"></label>
        <div class="mk-selection"><span role="status">0 selected</span><button type="button" class="mk-select-all" disabled>Select all</button><button type="button" class="mk-clear" disabled>Clear selection</button></div>
        <p class="mk-selection-note" role="status" hidden></p>
        <div class="mk-clients" aria-label="Newsletter recipients"></div>
        <button type="submit" disabled>Send newsletter</button><button type="button" class="mk-pause" hidden>Pause after this group</button><p class="mk-delivery-status" role="status"></p>
      </form></section>
      <section class="mk-panel" data-panel="drafts" hidden><h3>Saved newsletters</h3><button type="button" class="mk-new">New draft</button><input class="mk-find" type="search" aria-label="Find draft" placeholder="Search subjects or headlines"><div class="mk-draft-list"></div></section>
      <section class="mk-panel" data-panel="audience" hidden><div class="mk-audience">
        <details class="mk-import"><summary>Import contacts <span>Paste emails or upload Excel or CSV</span></summary><div class="mk-import-body"></div></details>
        <form class="mk-subscribe"><h3>Add subscriber</h3>
          <label>Contact name<input name="name" maxlength="160" required></label>
          <label>Email address<input name="email" type="email" maxlength="254" required></label>
          <label>Consent date<input name="date" type="date" required></label>
          <label>Consent record or source<textarea name="note" rows="3" minlength="5" maxlength="500" required></textarea></label>
          <label class="mk-check"><input name="confirmed" type="checkbox" required> This contact agreed to receive newsletters.</label>
          <button type="submit">Add subscriber</button>
        </form><div><h3>Active audience</h3><input class="mk-find" type="search" aria-label="Find subscriber" placeholder="Search names or emails"><div class="mk-audience-list"></div></div>
      </div></section>
      <section class="mk-panel" data-panel="history" hidden><h3>Send history</h3><div class="mk-totals"></div><div class="mk-tools"><input class="mk-find" type="search" aria-label="Search send history" placeholder="Search subjects or recipients"><select class="mk-outcome" aria-label="Delivery status"><option value="">All statuses</option><option value="accepted">Accepted by server</option><option value="other">Needs review</option></select></div><div class="mk-history"></div></section>
      <p class="mk-workspace-status" role="status"></p>`;
    const form = dialog.querySelector('.mk-editor');
    const status = form.querySelector('.mk-status');
    const previewPanel = dialog.querySelector('.mk-preview');
    const preview = previewPanel.querySelector('.mk-inline-preview,iframe');
    const identityLabel = dialog.querySelector('.mk-identity');
    const draftState = dialog.querySelector('.mk-draft-state');
    const previewSubject = dialog.querySelector('.mk-preview-subject');
    form.addEventListener('invalid', event => {
      showComposerView('edit');
      openFieldGroups(event.target);
    }, true);
    for (const [name] of fields) form.elements.namedItem(name).value = draft[name] ?? '';
    const ctaTarget = form.elements.namedItem('ctaTarget');
    const ctaUrl = form.elements.namedItem('ctaUrl');
    const brokerPanel = form.querySelector('.mk-broker-contact');
    function showAddress() {
      showComposerView('edit');
      tab('composer');
      const field = form.elements.namedItem('brokerAddress');
      openFieldGroups(field);
      field.focus({preventScroll:true});
      field.closest('details').scrollIntoView({block:'start'});
    }
    function setContact(details) {
      if (!broker) return;
      for (const key of contactFields) form.elements.namedItem(key).value = details[key] || '';
      brokerPanel.open = !signup.brokerName;
      form.querySelector('.mk-mailing').open = !details.brokerAddress;
    }
    setContact(draft);
    if (!ctaTarget.value) ctaTarget.value = 'contact';
    function updateButtonFields() {
      const custom = ctaTarget.value === 'custom';
      dialog.querySelector('.mk-custom-link').hidden = !custom;
      ctaUrl.required = custom;
      ctaUrl.disabled = !custom;
    }
    ctaTarget.addEventListener('change', updateButtonFields);
    updateButtonFields();

    function read() {
      const content = Object.fromEntries(fields.map(([name]) => [name, form.elements.namedItem(name).value.trim()]));
      for (const key of contactFields) content[key] = form.elements.namedItem(key).value.trim();
      return brokerIssue(content, broker);
    }
    let dirty = false;
    let previewTimer;
    function inboxSnippet(element, content) {
      element.textContent = content.preheader?.trim() || 'No inbox preview text added.';
    }

    function openFieldGroups(field) {
      for (let group = field.closest('details'); group; group = group.parentElement.closest('details')) group.open = true;
    }

    function updateDesignCheck(content) {
      const notes = designNotes(content);
      const list = previewPanel.querySelector('.mk-design-check ul');
      previewPanel.querySelector('.mk-check-count').textContent = notes.length ? '(' + notes.length + ')' : '';
      list.replaceChildren();
      if (!notes.length) {
        const row = document.createElement('li');
        row.textContent = 'No issues found in the layout or inbox text.';
        list.append(row);
      }
      for (const [name, message] of notes) {
        const row = document.createElement('li');
        const link = document.createElement('button');
        link.type = 'button';
        link.textContent = message;
        link.onclick = () => {
          const field = form.elements.namedItem(name);
          showComposerView('edit');
          openFieldGroups(field);
          field.focus();
        };
        row.append(link);
        list.append(row);
      }
    }

    // A saved issue and an unsaved edit use the same email renderer. The broker sees
    // the issue in the popup immediately, without navigating or waiting for a frame.
    const lastPreview = new WeakMap();
    function drawPreview(target, content) {
      if (!broker) {
        target.srcdoc = content ? renderNewsletter(content, null) : '';
        return;
      }
      const root = target.shadowRoot || target.attachShadow?.({mode:'open'}) || target;
      if (!content) { root.replaceChildren(); lastPreview.delete(target); return; }
      try {
        if (root === target) throw Error('Use the text preview');
        const html = renderNewsletter(content,broker);
        if (lastPreview.get(target) === html && !root.querySelector('[data-image-error]')) return;
        const template = document.createElement('template');
        template.innerHTML = html;
        const issue = template.content.querySelector('table.vfc-issue');
        if (!issue) throw Error('Missing newsletter content');
        const css = document.createElement('style');
        css.textContent = (template.content.querySelector('style')?.textContent || '').replaceAll('@media(', '@container (');
        // Import only the renderer's email table. No active links or external documents.
        for (const element of issue.querySelectorAll('*')) {
          if (!/^(?:TABLE|THEAD|TBODY|TR|TH|TD|DIV|SPAN|P|H1|H2|A|IMG|BR|STRONG)$/.test(element.tagName)) {
            element.remove();
            continue;
          }
          for (const attribute of [...element.attributes]) {
            if (!/^(?:class|style|width|height|align|cellpadding|cellspacing|role|scope|src|alt|href)$/.test(attribute.name)) {
              element.removeAttribute(attribute.name);
            }
          }
          if (element.tagName === 'A') {
            element.removeAttribute('href');
            if (!element.classList.contains('vfc-button')) element.style.textDecoration = 'underline';
          }
          if (element.tagName === 'IMG') {
            element.referrerPolicy = 'no-referrer';
            element.decoding = 'async';
            element.addEventListener('error', () => {
              const note = document.createElement('div');
              note.dataset.imageError = 'true';
              note.style.cssText = 'padding:12px;text-align:center;font-size:13px;color:#555;background:#f4f4f2';
              note.textContent = 'Image unavailable. Check the image link before sending.';
              element.replaceWith(note);
            },{once:true});
          }
        }
        root.replaceChildren(css,issue);
        lastPreview.set(target,html);
      } catch {
        lastPreview.delete(target);
        const plain = document.createElement('div');
        plain.style.cssText = 'padding:18px;white-space:pre-wrap;overflow-wrap:anywhere';
        plain.textContent = ['Text preview',content.brokerName,content.title,content.intro,content.firstTitle,
          content.firstBody,content.secondTitle,content.secondBody,content.brokerPhone,content.brokerEmail,content.brokerAddress]
          .filter(Boolean).join('\n\n');
        root.replaceChildren(plain);
      }
    }

    function updatePreview() {
      const content = read();
      updateStoryControls(content);
      if (broker) {
        identityLabel.textContent = content.brokerName || 'Broker details';
        const replies = brokerReplyAddress(content,broker);
        brokerPanel.querySelector('.mk-reply-note').textContent = 'Your connected Gmail sends the newsletter.' +
          (replies ? ' Replies go to '+replies+'.' : '') +
          (content.brokerEmail && content.brokerEmail.toLowerCase() !== replies.toLowerCase()
            ? ' Your public email appears in the newsletter.' : '');
        for (const value of brokerPanel.querySelectorAll('[data-profile]')) {
          value.textContent = content[value.dataset.profile] || 'Not on file';
        }
        ctaUrl.setCustomValidity(ctaTarget.value==='custom' && ctaUrl.value && content.ctaTarget!=='custom' ? 'Use your own HTTPS link or choose Contact Us.' : '');
      }
      previewSubject.textContent = content.subject || 'Email subject';
      inboxSnippet(dialog.querySelector('.mk-preview .mk-inbox-snippet'), content);
      updateDesignCheck(content);
      heroButton.textContent = content.heroImage ? 'Replace hero image' : 'Generate hero image';
      drawPreview(preview, content);
    }
    function markEdited() {
      revision++;
      dirty = true;
      draftState.textContent = 'Unsaved changes';
      previewPanel.querySelector('.mk-export-status').textContent = '';
    }
    form.addEventListener('input', event => {
      if (event.target === artScene) return;
      if (broker && contactFields.includes(event.target.name)) touchedContacts.add(event.target.name);
      markEdited();
      status.textContent = '';
      clearTimeout(previewTimer);
      if (broker && (contactFields.includes(event.target.name) || event.target.name.startsWith('cta'))) updatePreview();
      else previewTimer = setTimeout(updatePreview, 250);
    });
    const aiForm = dialog.querySelector('.mk-ai');
    function resetInputs() {
      aiForm.elements.namedItem('reference').value = '';
      briefInput.value = '';
      artScene.value = '';
      artStatus.textContent = '';
      if (aiReady) aiStatus.textContent = '';
    }
    const generate = aiForm.querySelector('button[type=submit]');
    const starter = aiForm.elements.namedItem('starter');
    const artworkOption = aiForm.elements.namedItem('artwork').closest('label');
    const isApprovalStory = content => ['Funding approval', 'Conditional funding approval', 'Business financing approved'].includes(content.edition);
    function updateStoryControls(content) {
      const approval = isApprovalStory(content);
      starter.closest('label').hidden = approval;
      artworkOption.hidden = approval;
      briefInput.placeholder = approval
        ? 'Tell the story. What did the business need, what made it difficult, and what changed? Leave out names and private details.'
        : 'Example: Help small businesses prepare for seasonal cash-flow gaps.';
      generate.textContent = approval ? 'Write approval story' : 'Generate newsletter';
    }
    const briefInput = aiForm.elements.namedItem('brief');
    starter.addEventListener('change', () => {
      if (!starter.value) return;
      const [, prompt] = starters[Number(starter.value)];
      if (!briefInput.value.trim()) briefInput.value = prompt;
      briefInput.focus();
      starter.value = '';
    });
    const aiStatus = dialog.querySelector('.mk-ai-status');
    const artScene = form.elements.namedItem('artScene');
    const heroInput = form.elements.namedItem('heroImage');
    const heroAlt = form.elements.namedItem('heroAlt');
    const heroButton = form.querySelector('.mk-generate-art');
    const artStatus = form.querySelector('.mk-art-status');
    let aiReady = false;
    let writing = false;
    let creatingArt = false;
    function syncAiButtons() {
      generate.disabled = heroButton.disabled = !aiReady || writing || creatingArt;
    }
    let revision = 0;
    const checkAi = async () => {
      try {
        const {ready} = await ai({action:'status'});
        aiReady = Boolean(ready);
        syncAiButtons();
        aiStatus.textContent = ready ? '' : 'OpenAI is not configured for this portal.';
        artStatus.textContent = ready ? '' : 'AI artwork is unavailable. You can add an image link.';
      } catch {
        aiStatus.textContent = 'AI drafting is currently unavailable.';
        artStatus.textContent = 'AI artwork is unavailable. You can add an image link.';
      }
    };
    aiForm.addEventListener('submit', async event => {
      event.preventDefault();
      const existing = read();
      const approvalStory = isApprovalStory(existing);
      if (generate.disabled || (!approvalStory && dirty && !confirm('Replace the unsaved newsletter with an AI draft?'))) return;
      const currentRevision = revision;
      const requestedSession = editSession;
      const description = briefInput.value.trim();
      if (approvalStory && !description) {
        aiStatus.textContent = 'Add the story behind the approval in the description box.';
        briefInput.focus();
        return;
      }
      const brief = approvalStory
        ? 'Write a warm, plainspoken introduction for an anonymized business financing approval story. Use the notes below to explain what the business needed and why the approval mattered. Use two or three short sentences. Keep the outcome consistent with this verified headline: ' + existing.title.slice(0,120) + '. The terms already appear elsewhere in the email. Avoid repeating numbers, adding facts, or implying that funds were disbursed.\n\nStory notes:\n' + description
        : description;
      if (brief.length > 3000) {
        aiStatus.textContent = 'Shorten the description before generating the story.';
        return;
      }
      const referenceInput = aiForm.elements.namedItem('reference');
      const reference = referenceInput.files[0];
      if (!brief && !reference) {
        aiStatus.textContent = 'Enter your instructions or attach a PDF or screenshot.';
        return;
      }
      const typeByExtension = {pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'};
      const mime = reference ? typeByExtension[reference.name.split('.').pop().toLowerCase()] : '';
      if (reference && (!mime || !reference.size || reference.size > 3 * 1024 * 1024)) {
        aiStatus.textContent = 'Choose a PDF, PNG, JPEG or WebP up to 3 MB.';
        return;
      }
      const includeArtwork = !approvalStory && aiForm.elements.namedItem('artwork').checked;
      writing = true;
      syncAiButtons();
      aiStatus.textContent = reference ? 'Reading the reference and writing your newsletter…' : 'Writing your newsletter…';
      try {
        const encoded = reference ? await new Promise((resolve,reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(',',2)[1]);
          reader.onerror = () => reject(Error('Could not read the reference file.'));
          reader.readAsDataURL(reference);
        }) : undefined;
        const {draft: copy, imageWarning} = await ai({
          action:'generate', brief, goal:ctaTarget.value, includeArtwork,
          referencePdf: mime === 'application/pdf' ? encoded : undefined,
          referenceImage: reference && mime !== 'application/pdf' ? {mime, data:encoded} : undefined,
        });
        if (!dialog.open || editSession !== requestedSession) return;
        if (revision !== currentRevision) {
          aiStatus.textContent = 'The newsletter changed during generation. Generate again to replace it.';
          return;
        }
        const generated = brokerIssue({...copy,...(broker ? brokerDetails(broker, read()) : {})},broker);
        if (approvalStory) {
          form.elements.namedItem('intro').value = generated.intro;
        } else {
          for (const [name] of fields) {
            if (!name.startsWith('cta') && !['layout','heroAlt'].includes(name) && !name.endsWith('Image')) {
              form.elements.namedItem(name).value = generated[name] || '';
            }
          }
          if (generated.heroImage) {
            heroInput.value = generated.heroImage;
            heroAlt.value = '';
          }
        }
        markEdited();
        updatePreview();
        if (reference && referenceInput.files[0] === reference) referenceInput.value = '';
        aiStatus.textContent = approvalStory ? 'Approval story added. Review it in the preview.' : imageWarning || (generated.heroImage ? 'Copy and hero image are ready to review.' : 'Newsletter copy is ready to review.');
      } catch (error) {
        if (dialog.open && editSession === requestedSession) aiStatus.textContent = error.message || 'Could not generate a draft.';
      } finally {
        writing = false;
        syncAiButtons();
      }
    });
    heroButton.onclick = async () => {
      if (heroButton.disabled) return;
      const requestedSession = editSession;
      const requestedImage = heroInput.value;
      const requestedAlt = heroAlt.value;
      creatingArt = true;
      syncAiButtons();
      artStatus.textContent = 'Creating the hero image…';
      try {
        const result = await ai({action:'artwork',scene:artScene.value.trim()});
        if (!dialog.open || requestedSession !== editSession) return;
        if (heroInput.value !== requestedImage) {
          artStatus.textContent = 'The image link changed. Generate again to replace it.';
          return;
        }
        if (!newsletterImageUrl(result?.heroImage)) throw Error('The image was not returned. Try again.');
        heroInput.value = result.heroImage;
        if (heroAlt.value === requestedAlt) heroAlt.value = '';
        markEdited();
        updatePreview();
        artStatus.textContent = 'Hero image added to your draft.';
      } catch (error) {
        if (dialog.open && requestedSession === editSession) artStatus.textContent = error.message || 'Could not generate artwork.';
      } finally {
        creatingArt = false;
        syncAiButtons();
      }
    };
    const workspaceStatus = dialog.querySelector('.mk-workspace-status');
    const draftList = dialog.querySelector('.mk-draft-list');
    const audienceList = dialog.querySelector('.mk-audience-list');
    const history = dialog.querySelector('.mk-history');
    const deliveryForm = dialog.querySelector('.mk-delivery');
    const draftSelect = deliveryForm.elements.namedItem('draft');
    const clientsRoot = dialog.querySelector('.mk-clients');
    const send = deliveryForm.querySelector('button[type=submit]');
    const clear = deliveryForm.querySelector('.mk-clear');
    const selectedCount = deliveryForm.querySelector('.mk-selection span');
    const deliveryStatus = dialog.querySelector('.mk-delivery-status');
    const subscribers = dialog.querySelector('.mk-subscribe');
    const recipients = new Set();
    let currentId = null;
    let currentVersion = null;
    const limit = 200;
    const selectAll = deliveryForm.querySelector('.mk-select-all');
    const selectionNote = deliveryForm.querySelector('.mk-selection-note');
    const queryInput = deliveryForm.elements.namedItem('query');
    let workspace = {drafts:[],audience:[],history:[]};
    let pending = false;
    let priorSend;
    let saving = false;
    let editSession = 0;
    let shownVersion = '';
    const sendPreview = dialog.querySelector('.mk-send-preview');
    const senderLine = dialog.querySelector('.mk-sender');
    if (!broker) senderLine.textContent = 'From ' + company + ' · Replies to ' + companyEmail;
    const addAddress = document.createElement('button');
    if (broker) {
      addAddress.type = 'button';
      addAddress.className = 'mk-clear';
      addAddress.textContent = 'Add mailing address';
      addAddress.hidden = true;
      senderLine.after(addAddress);
      addAddress.onclick = () => {
        const selected = workspace.drafts.find(item=>item.id===draftSelect.value);
        if (!selected) return;
        loadDraft(selected);
        if (currentId!==selected.id || dirty) return;
        showAddress();
      };
    }

    function brokerReady(content) {
      return !!(content?.brokerName && content.brokerAddress);
    }

    const composer = dialog.querySelector('.mk-workspace');
    const copyFields = form.querySelector('.mk-copy');
    const saveButton = form.querySelector('button[type=submit]');
    function setEditorRecord(item) {
      currentId = item?.id || null;
      currentVersion = item?.updated_at || null;
      if (!broker) return;
      composer.classList.toggle('mk-existing', !!currentId);
      saveButton.textContent = currentId ? 'Update draft' : 'Save draft';
      composer.querySelector('button[data-view=edit]').textContent = currentId ? 'Edit draft' : 'Compose';
    }
    function showComposerView(view) {
      composer.dataset.view = view;
      for (const button of composer.querySelectorAll('[data-view]')) {
        button.setAttribute('aria-pressed', String(button.dataset.view === view));
      }
    }
    function previewDraft() {
      clearTimeout(previewTimer);
      showComposerView('preview');
      updatePreview();
      preview.scrollTop = 0;
      dialog.scrollTop = 0;
    }
    if (broker) form.querySelector('.mk-preview-draft').onclick = previewDraft;
    for (const button of composer.querySelectorAll('[data-view]')) {
      button.onclick = () => {
        if (button.dataset.view === 'preview') return previewDraft();
        showComposerView(button.dataset.view);
        if (broker && currentId && button.dataset.view === 'edit') copyFields.open = true;
        dialog.scrollTop = 0;
      };
    }
    for (const button of previewPanel.querySelectorAll('[data-proof-width]')) {
      button.onclick = () => {
        previewPanel.dataset.proof = button.dataset.proofWidth;
        for (const sibling of previewPanel.querySelectorAll('[data-proof-width]')) {
          sibling.setAttribute('aria-pressed', String(sibling === button));
        }
      };
    }

    function tab(name) {
      dialog.scrollTop = 0;
      if (identityLabel) identityLabel.hidden = name !== 'composer';
      for (const button of dialog.querySelectorAll('[data-tab]')) button.setAttribute('aria-pressed', String(button.dataset.tab === name));
      for (const panel of dialog.querySelectorAll('[data-panel]')) panel.hidden = panel.dataset.panel !== name;
      if (name === 'send') updateSelection();
    }
    for (const button of dialog.querySelectorAll('[data-tab]')) button.onclick = () => tab(button.dataset.tab);

    function loadDraft(item, view = 'edit', asCopy = false) {
      if (dirty && !confirm('Open another draft without saving your edits?')) return;
      clearTimeout(previewTimer);
      setEditorRecord(asCopy ? null : item);
      touchedContacts.clear();
      editSession++;
      revision++;
      dirty = false;
      const content = item ? item.content : {...defaults(broker), ...contactDefaults};
      setContact(content);
      resetInputs();
      for (const [name] of fields) form.elements.namedItem(name).value = content[name] || '';
      form.elements.namedItem('layout').value = newsletterLayout(content.layout);
      previewPanel.querySelector('.mk-export-status').textContent = '';
      status.textContent = '';
      if (!ctaTarget.value) ctaTarget.value = 'contact';
      updateButtonFields();
      draftState.textContent = currentId ? 'Saved draft' : 'New draft';
      if (broker) {
        copyFields.open = !!item;
        form.querySelector('.mk-design').open = !item;
        form.querySelector('.mk-button-fields').open = false;
        previewPanel.querySelector('.mk-design-check').open = false;
        if (item && !asCopy) {
          draftSelect.value = currentId;
          updateSendPreview();
        }
      }
      if (asCopy) {
        markEdited();
        copyFields.open = true;
        dialog.querySelector('.mk-templates').open = false;
        draftSelect.value = '';
        recipients.clear();
        queryInput.value = '';
        deliveryStatus.textContent = '';
        updateSendPreview();
        showClients();
        status.textContent = 'Save this new draft to keep your changes.';
      }
      showComposerView(view);
      tab('composer');
      updatePreview();
      preview.scrollTop = 0;
      if (asCopy) copyFields.scrollIntoView({block:'start'});
    }
    for (const button of dialog.querySelectorAll('[data-template]')) {
      button.onclick = () => {
        const [edition,subject,preheader,title,intro,firstTitle,firstBody,secondTitle,secondBody] = templates[button.dataset.template];
        loadDraft({content:{...contactDefaults,edition,subject,preheader,title,intro,firstTitle,firstBody,secondTitle,secondBody,
          layout:'editorial',ctaTarget:'contact'}},'edit',true);
      };
    }
    dialog.querySelector('.mk-new').onclick = () => loadDraft(null);
    if (loadApprovals) {
      const deal = dialog.querySelector('.mk-approval-deal');
      const choice = dialog.querySelector('.mk-approval-choice');
      const offers = choice.querySelector('select');
      const use = dialog.querySelector('.mk-use-approval');
      const approvalStatus = dialog.querySelector('.mk-approval-status');
      const currency = new Intl.NumberFormat('en-CA', {style:'currency', currency:'CAD'});
      let request = 0;
      let approvals = [];
      deal.onchange = async () => {
        const version = ++request;
        approvals = [];
        choice.hidden = true;
        use.disabled = true;
        approvalStatus.textContent = '';
        if (!deal.value) return;
        approvalStatus.textContent = 'Loading approval records…';
        try {
          const records = await loadApprovals(deal.value);
          if (version !== request || !dialog.open) return;
          approvals = records.filter(record => ['approved','conditional_approval'].includes(record.status) &&
            Number.isFinite(Number(record.amount)) && Number(record.amount) > 0);
          offers.replaceChildren(...approvals.map((record, index) => new Option(
            record.label + ' · ' + currency.format(record.amount), String(index)
          )));
          choice.hidden = !approvals.length;
          use.disabled = !approvals.length;
          approvalStatus.textContent = approvals.length ? '' : 'No current approval with a recorded amount for this application.';
        } catch {
          if (version === request) approvalStatus.textContent = 'Could not load approval records. Select the application again to retry.';
        }
      };
      use.onclick = () => {
        const approval = approvals[Number(offers.value)];
        if (!approval || saving || (dirty && !confirm('Replace the unsaved edits with a new approval draft?'))) return;
        const conditional = approval.status === 'conditional_approval';
        const amount = currency.format(approval.amount);
        const min = Number(approval.amountMin);
        const amountText = min > 0 && min < Number(approval.amount) ? currency.format(min) + '–' + amount : amount;
        const rows = [[conditional ? 'Conditionally approved amount' : 'Approved amount', amountText]];
        if (typeof approval.term === 'string' && /^\d{1,3}\s*(days?|weeks?|months?|years?)$/i.test(approval.term.trim())) {
          rows.push(['Term', approval.term.trim()]);
        }
        if (Number.isFinite(Number(approval.payment)) && Number(approval.payment) > 0) {
          const frequency = String(approval.frequency || '').toLowerCase();
          rows.push(['Payment', currency.format(approval.payment) +
            (['daily','weekly','biweekly','monthly'].includes(frequency) ? ' ' + frequency : '')]);
        }
        const outcome = conditional ? 'Conditional funding approval' : 'Business financing approved';
        const title = amountText + ' in business financing ' + (conditional ? 'conditionally approved' : 'approved');
        const content = {
          subject:title, title, edition:outcome, layout:'spotlight', heroImage:approvalHeroImage,
          preheader:conditional ? 'A recent approval, subject to lender conditions.' : 'A recent business financing approval.',
          intro:'A business client received ' + (conditional ? 'conditional approval' : 'approval') + ' for ' + amountText + ' in financing.',
          firstTitle:'Approval at a glance',
          firstBody:['| Term | Value |', '| --- | --- |', ...rows.map(([key, value]) => `| ${key} | ${value} |`)].join('\n'),
          ctaTarget:ctaTarget.value, ctaLabel:form.elements.namedItem('ctaLabel').value,
          ctaUrl:ctaUrl.value,
        };
        setEditorRecord(null);
        editSession++;
        resetInputs();
        for (const [name] of fields) form.elements.namedItem(name).value = content[name] ?? '';
        updateButtonFields();
        markEdited();
        updatePreview();
        status.textContent = 'Approval and hero image added to a new draft.';
        approvalStatus.textContent = 'Approval added. Tell the story in the description box or save this draft.';
        briefInput.focus();
      };
    }

    function addRow(root, heading, detail, actionLabel, action) {
      const row = document.createElement('div');
      row.className = 'mk-record';
      const title = document.createElement('strong');
      title.textContent = heading;
      const caption = document.createElement('p');
      caption.textContent = detail;
      row.append(title,caption);
      if (action) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = actionLabel;
        button.onclick = () => action(button);
        row.append(button);
      }
      root.append(row);
      return row;
    }

    function clearList(root, items, empty) {
      root.replaceChildren();
      if (!items.length) root.textContent = empty;
    }

    function updateSendPreview() {
      const item = workspace.drafts.find(draft => draft.id === draftSelect.value);
      const version = item ? item.id + ':' + item.updated_at : '';
      sendPreview.hidden = !item;
      if (broker) {
        const details = item?.content || contactDefaults;
        const sender = workspace.brokerSender;
        addAddress.hidden = !item || !!details.brokerAddress;
        const lines = [];
        if (sender) {
          lines.push('From ' + [details.brokerName,sender].filter(Boolean).join(' · '));
          const replies = brokerReplyAddress(details,broker);
          if (replies && replies !== sender) lines.push('Replies to ' + replies);
          if (details.brokerEmail && details.brokerEmail.toLowerCase() !== replies.toLowerCase()) lines.push('Public contact ' + details.brokerEmail);
        } else {
          lines.push('Connect your own Gmail in Broker Settings to send newsletters. You can still save drafts and export PDFs.');
        }
        if (item && !details.brokerName) lines.push('Contact the administrator to complete your broker profile.');
        if (item && !details.brokerAddress) lines.push('Add your business mailing address before sending.');
        senderLine.textContent = lines.join(' ');
        updateSelection();
      }
      const inbox = dialog.querySelector('.mk-send-inbox');
      inbox.hidden = !item;
      if (item) {
        const {content} = item;
        inbox.querySelector('.mk-preview-subject').textContent = content.subject;
        inboxSnippet(inbox.querySelector('.mk-inbox-snippet'), content);
        const notes = designNotes(content).map(([,message]) => message);
        // Inspect only the generated button, without opening links or loading images.
        const markup = renderNewsletter(content,broker).match(/<a class="vfc-button" [^>]*>[^<]*<\/a>/);
        const template = document.createElement('template');
        template.innerHTML = markup?.[0] || '';
        const link = template.content.querySelector('a');
        const reviewBox = inbox.querySelector('.mk-preflight');
        const words = [content.title,content.intro,content.firstBody,content.secondBody].join(' ').trim().split(/\s+/).length;
        const heading = document.createElement('strong');
        heading.textContent = newsletterLayouts[newsletterLayout(content.layout)]+' · '+words+' words · '+Math.max(1,Math.ceil(words/200))+' min read';
        const destination = document.createElement('div');
        destination.textContent = link ? link.textContent+' → '+link.getAttribute('href').replace(/^mailto:|^tel:/,'') : 'No contact button. Check sender details.';
        reviewBox.replaceChildren(heading,destination);
        const review = inbox.querySelector('.mk-inbox-review');
        review.textContent = notes.join(' ');
        review.hidden = !notes.length;
      }
      if (version === shownVersion && !broker) return;
      shownVersion = version;
      if (!broker || sendPreview.open) drawPreview(sendPreview.querySelector('.mk-inline-preview,iframe'), item?.content);
    }
    if (broker) sendPreview.ontoggle = () => { if (sendPreview.open) updateSendPreview(); };

    function showClients() {
      const query = queryInput.value.trim().toLowerCase();
      clientsRoot.replaceChildren();
      for (const client of workspace.audience) {
        if (query && ![client.name,client.email].join(' ').toLowerCase().includes(query)) continue;
        const label = document.createElement('label');
        label.className = 'mk-check';
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.value = client.id;
        box.checked = recipients.has(client.id);
        box.disabled = pending;
        const name = client.name && client.name !== client.email ? client.name + ' · ' : '';
        label.append(box,document.createTextNode(name + client.email));
        clientsRoot.append(label);
      }
      if (!clientsRoot.childElementCount) clientsRoot.textContent = 'No matching subscribers. Add a contact from Audience.';
      updateSelection();
    }

    function updateSelection() {
      selectedCount.textContent = recipients.size + ' of ' + limit + ' selected';
      clear.disabled = pending || !recipients.size;
      const unsaved = dirty && currentId && currentId === draftSelect.value;
      const boxes = clientsRoot.querySelectorAll('input');
      const checked = clientsRoot.querySelectorAll('input:checked').length;
      const filtered = !!queryInput.value.trim();
      const room = limit - recipients.size;
      const available = boxes.length - checked;
      selectAll.disabled = pending || !available || !room;
      selectAll.textContent = available > room && room ? 'Select first ' + room : filtered ? 'Select all matches' : 'Select all';
      const notes = [];
      if (filtered) notes.push(boxes.length + ' matching.' + (recipients.size > checked ? ' ' + (recipients.size - checked) + ' selected outside this search.' : ''));
      if (available > room) notes.push(room ? 'Search to narrow the list or select the first '+room+' available.' : 'Selection full. Uncheck someone to add another subscriber.');
      if (unsaved) notes.push('Update this draft in Composer before sending.');
      selectionNote.textContent = notes.join(' ');
      selectionNote.hidden = !notes.length;
      send.disabled = pending || !recipients.size || !draftSelect.value || !!unsaved || !!(broker && (!workspace.brokerSender ||
        !brokerReady(workspace.drafts.find(item=>item.id===draftSelect.value)?.content)));
      send.textContent = pending ? 'Sending…' : recipients.size ? 'Send newsletter (' + recipients.size + ')' : 'Send newsletter';
    }

    const outcome = dialog.querySelector('.mk-outcome');
    function filterList(root) {
      const section = root.parentElement;
      const search = section.querySelector('.mk-find').value.trim().toLowerCase();
      let total = 0, accepted = 0;
      const rows = root.querySelectorAll('.mk-record');
      for (const row of rows) {
        const ok = row.dataset.delivery === 'accepted';
        row.hidden = !(row.dataset.search || row.textContent).toLowerCase().includes(search) ||
          (root === history && outcome.value && (outcome.value === 'accepted') !== ok);
        if (!row.hidden) { total++; if (ok) accepted++; }
      }
      if (root === history) section.querySelector('.mk-totals').textContent =
        total+' of '+rows.length+' recent records · '+accepted+' accepted · '+(total-accepted)+' to review';
      let message = root.querySelector('.mk-no-match');
      if (!message && rows.length) {
        message = document.createElement('p');
        message.className = 'mk-no-match';
        message.textContent = 'No matches. Try a different search or filter.';
        root.append(message);
      }
      if (message) message.hidden = total > 0;
    }
    for (const root of [draftList,audienceList,history]) {
      root.parentElement.querySelector('.mk-find').oninput = () => filterList(root);
    }
    outcome.onchange = () => filterList(history);

    function renderWorkspace() {
      const selected = draftSelect.value || currentId;
      draftSelect.replaceChildren(new Option('Choose a saved newsletter',''));
      for (const item of workspace.drafts) draftSelect.add(new Option(item.content.subject,item.id));
      draftSelect.value = workspace.drafts.some(item => item.id === selected) ? selected : '';
      const active = new Set(workspace.audience.map(contact => contact.id));
      for (const id of recipients) if (!active.has(id)) recipients.delete(id);
      clearList(draftList,workspace.drafts,'No saved newsletters.');
      for (const item of workspace.drafts) {
        const row = addRow(draftList,item.content.subject,new Date(item.updated_at).toLocaleString(),'Open',
          ()=>loadDraft(item, broker ? 'preview' : 'edit'));
        row.dataset.search = [item.content.subject,item.content.title].join(' ');
        {
          const actions = document.createElement('div');
          actions.className = 'mk-draft-actions';
          const edit = document.createElement('button');
          edit.type = 'button';
          edit.textContent = 'Edit draft';
          edit.onclick = () => loadDraft(item);
          const copy = document.createElement('button');
          copy.type = 'button';
          copy.textContent = 'Duplicate';
          copy.onclick = () => loadDraft(item,'edit',true);
          actions.append(row.querySelector('button'),copy);
          if (broker) actions.append(edit);
          row.append(actions);
        }
      }
      clearList(audienceList,workspace.audience,'No active subscribers.');
      for (const contact of workspace.audience) addRow(audienceList,contact.name || contact.email,
        (contact.name && contact.name !== contact.email ? contact.email + ' · ' : '') + 'Consent ' + contact.consent_date,'Remove', async button => {
        if (!confirm('Remove ' + contact.email + ' from this newsletter audience?')) return;
        button.disabled = true;
        try { await delivery({action:'remove-audience',id:contact.id}); await refreshWorkspace(); }
        catch (error) { workspaceStatus.textContent = error.message; }
        finally { button.disabled = false; }
      });
      clearList(history,workspace.history,'No newsletter sends recorded.');
      for (const row of workspace.history) addRow(history,row.subject,
        row.recipient + ' · ' + ({accepted:'Accepted by mail server',failed:'Failed',sending:'Delivery unconfirmed'}[row.status] || row.status) + ' · ' + new Date(row.created_at).toLocaleString()).dataset.delivery = row.status;
      for (const root of [draftList,audienceList,history]) filterList(root);
      showClients();
      updateSendPreview();
    }

    async function refreshWorkspace() {
      workspace = await delivery({action:'workspace'});
      if (broker) {
        broker = {...broker,...workspace.brokerSignup,sender:workspace.brokerSender || ''};
        signup = brokerDetails(broker);
        const recent = workspace.drafts.find(item=>item.content?.brokerAddress);
        contactDefaults = {...signup,brokerAddress:recent?.content.brokerAddress || ''};
        if (!currentId) {
          for (const key of contactFields) {
            if (!touchedContacts.has(key) && (editSession || typeof saved?.[key] !== 'string')) {
              form.elements.namedItem(key).value = contactDefaults[key] || '';
            }
          }
        }
        updatePreview();
        // Always render legacy drafts with the current account identity.
        workspace.drafts = workspace.drafts.map(item=>({...item,content:brokerIssue({
          ...signup,...item.content,layout:newsletterLayout(item.content?.layout)
        },broker)}));
      }
      if (dialog.open) renderWorkspace();
    }

    async function saveDraft() {
      if (saving || !form.reportValidity()) return null;
      if (writing || creatingArt) {
        status.textContent = 'Wait for generation to finish, then save the draft.';
        return null;
      }
      const button = form.querySelector('button[type=submit]');
      const at = revision;
      const editing = currentId;
      const session = editSession;
      saving = true;
      button.disabled = true;
      try {
        clearTimeout(previewTimer);
        updatePreview();
        const {draft:record} = await delivery({action:'save-draft',id:editing,draft:read(),
          ...(broker && editing ? {draftVersion:currentVersion} : {})});
        if (broker) contactDefaults = {...signup,brokerAddress:record.content.brokerAddress || ''};
        if (session === editSession) setEditorRecord(record);
        if (at === revision) {
          dirty = false;
          draftState.textContent = 'Saved draft';
          try { localStorage.removeItem(storageKey); } catch {}
        }
        if (session === editSession) status.textContent = at !== revision ? 'You have newer unsaved edits.' :
          broker && editing ? 'Draft updated.' : 'Newsletter saved.';
        workspace.drafts = [record, ...workspace.drafts.filter(item => item.id !== record.id)];
        renderWorkspace();
        if (broker && session === editSession) {
          draftSelect.value = record.id;
          updateSendPreview();
        }
        return record;
      } catch (error) {
        status.textContent = error.message || 'Could not save the newsletter.';
        return null;
      } finally {
        saving = false;
        button.disabled = false;
      }
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      void saveDraft();
    });
    dialog.querySelector('.mk-prepare-send').onclick = async () => {
      if (saving) return;
      const record = dirty || !currentId ? await saveDraft() : workspace.drafts.find(item => item.id === currentId);
      if (!record || dirty || record.id !== currentId || !dialog.open) return;
      draftSelect.value = record.id;
      updateSendPreview();
      showClients();
      tab('send');
    };

    subscribers.addEventListener('submit', async event => {
      event.preventDefault();
      const button = subscribers.querySelector('button');
      const data = new FormData(subscribers);
      button.disabled = true;
      try {
        await delivery({action:'add-audience',name:data.get('name'),email:data.get('email'),
          consentDate:data.get('date'),consentNote:data.get('note'),confirmed:data.has('confirmed')});
        subscribers.reset();
        await refreshWorkspace();
        workspaceStatus.textContent = 'Subscriber added.';
      } catch (error) { workspaceStatus.textContent = error.message || 'Could not add the subscriber.'; }
      finally { button.disabled = false; }
    });

    {
      const box = dialog.querySelector('.mk-import');
      const root = box.querySelector('.mk-import-body');
      let loading = false;
      box.ontoggle = async () => {
        if (!box.open || loading || root.querySelector('form')) return;
        loading = true;
        root.textContent = 'Loading contact importer…';
        try {
          const {setupImport} = await import('./audience-import.js?v=2');
          setupImport(root,{limit:200,company:!broker,getAudience:()=>workspace.audience,delivery,refreshWorkspace});
        } catch {
          root.textContent = 'Could not load the importer. Check your connection and reopen Import contacts.';
        } finally { loading = false; }
      };
    }
    selectAll.onclick = () => {
      if (pending) return;
      for (const box of clientsRoot.querySelectorAll('input:not(:checked)')) {
        if (recipients.size >= limit) break;
        recipients.add(box.value);
        box.checked = true;
      }
      updateSelection();
      deliveryStatus.textContent = '';
    };
    draftSelect.addEventListener('change',() => { deliveryStatus.textContent = ''; updateSendPreview(); showClients(); });
    queryInput.addEventListener('input',showClients);
    clear.onclick = () => {
      recipients.clear();
      showClients();
      deliveryStatus.textContent = '';
    };
    clientsRoot.addEventListener('change', event => {
      const box = event.target;
      if (box.checked && recipients.size >= limit) {
        box.checked = false;
        deliveryStatus.textContent = 'Select up to ' + limit + ' subscribers at a time.';
        return;
      }
      if (box.checked) recipients.add(box.value);
      else recipients.delete(box.value);
      deliveryStatus.textContent = '';
      updateSelection();
    });
    const pause = deliveryForm.querySelector('.mk-pause');
    const progressKey = storageKey + ':delivery';
    let pauseRequested = false;
    let endWait;
    const restore = document.createElement('button');
    const beforeLeaving = event => { event.preventDefault(); event.returnValue = ''; };
    // Store only opaque IDs and counts for an interrupted campaign in this tab.
    function rememberProgress() {
      try {
        if (priorSend.complete) sessionStorage.removeItem(progressKey);
        else sessionStorage.setItem(progressKey, JSON.stringify(priorSend));
      } catch {}
    }
    pause.onclick = () => {
      pauseRequested = true;
      pause.disabled = true;
      endWait?.();
    };
    try {
      const saved = JSON.parse(sessionStorage.getItem(progressKey) || 'null');
      if (saved?.requestId && Array.isArray(saved.audienceIds) && saved.audienceIds.length <= limit &&
          saved.offset >= 0 && saved.offset < saved.audienceIds.length) priorSend = saved;
    } catch {}
    restore.type = 'button';
    restore.className = 'mk-clear mk-restore';
    restore.hidden = !priorSend;
    restore.textContent = 'Review interrupted send';
    draftSelect.closest('label').before(restore);
    restore.onclick = () => {
      const item = workspace.drafts.find(item=>item.id===priorSend.draftId);
      const active = new Set(workspace.audience.map(row=>row.id));
      if (!item || item.updated_at !== priorSend.draftVersion || priorSend.audienceIds.some(id=>!active.has(id))) {
        deliveryStatus.textContent = 'The saved draft or audience changed. Review Send History before starting again.';
        return;
      }
      draftSelect.value = item.id;
      recipients.clear();
      for (const id of priorSend.audienceIds) recipients.add(id);
      queryInput.value = '';
      showClients();
      updateSendPreview();
      deliveryStatus.textContent = priorSend.offset + ' of ' + recipients.size + ' processed. Confirm the same selection to resume.';
    };

    function lockDelivery(busy) {
      pending = busy;
      queryInput.disabled = draftSelect.disabled = busy;
      if (broker) addAddress.disabled = busy;
      restore.hidden = busy || !priorSend || priorSend.complete;
      pause.hidden = !busy || recipients.size <= 10;
      pause.disabled = false;
      for (const button of dialog.querySelectorAll('.mk-close,[data-tab]')) button.disabled = busy;
      if (busy) window.addEventListener('beforeunload',beforeLeaving);
      else window.removeEventListener('beforeunload',beforeLeaving);
      showClients();
    }

    deliveryForm.addEventListener('submit',async event => {
      event.preventDefault();
      if (pending || send.disabled || !recipients.size || recipients.size > limit || !draftSelect.value) return;
      const draftId = draftSelect.value;
      const selected = workspace.drafts.find(item=>item.id===draftId);
      const draftVersion = selected?.updated_at;
      if (!draftVersion) return;
      const audienceIds = [...recipients].sort();
      const signature = JSON.stringify([draftId,draftVersion,audienceIds]);
      const same = priorSend?.signature === signature;
      const brokerSender = workspace.brokerSender;
      if ((dirty && currentId === draftId) || (broker && (!brokerSender || !brokerReady(selected.content)))) return;
      const sender = broker ? brokerSender : companyEmail;
      if (same && priorSend.complete) {
        deliveryStatus.textContent = 'This selection was already processed. Review Send History.';
        return;
      }
      const warning = priorSend && !same && !priorSend.complete ?
        'A different send is paused. Starting a new send could repeat messages and will replace the paused selection.\n\n' : '';
      const action = same ? 'Resume sending' : 'Send';
      const amount = audienceIds.length - (same ? priorSend.offset : 0);
      if (!confirm(warning + action + ' “' + selected.content.subject + '” from ' + sender + ' to ' + amount +
        (amount === 1 ? ' subscriber?' : ' subscribers?') +
        (amount > 10 ? '\n\nEach gets a separate email. Keep this tab open while sending.' : ''))) return;
      if (!same) priorSend = {signature,requestId:crypto.randomUUID(),draftId,draftVersion,audienceIds,offset:0,accepted:0};
      const campaign = priorSend;
      const total = audienceIds.length;
      const progress = () => campaign.offset+' of '+total+' processed. '+campaign.accepted+' accepted by the mail server.';
      const issues = [];
      pauseRequested = false;
      rememberProgress();
      lockDelivery(true);
      deliveryStatus.textContent = 'Sending newsletter…';
      try {
        while (campaign.offset < total && !pauseRequested) {
          const started = Date.now();
          const {results,nextOffset} = await delivery({action:'send',requestId:campaign.requestId,draftId,draftVersion,audienceIds,
            offset:campaign.offset,...(broker ? {brokerSender} : {})});
          if (!Array.isArray(results) || !results.length || campaign.offset + results.length !== (nextOffset ?? total)) {
            throw Error('Could not verify this group. Check Send History before resuming.');
          }
          campaign.accepted += results.filter(item=>item.status==='accepted').length;
          issues.push(...results.filter(item=>item.status!=='accepted').map(item=>item.email));
          campaign.offset += results.length;
          campaign.complete = campaign.offset === total;
          rememberProgress();
          if (campaign.complete || pauseRequested) break;
          deliveryStatus.textContent = progress() + ' Keep this tab open while sending.';
          // Space out groups to leave capacity for other mail from the same sender.
          await new Promise(resolve => {
            const timer = setTimeout(resolve,Math.max(0,12500 - (Date.now() - started)));
            endWait = () => { clearTimeout(timer); resolve(); };
          });
          endWait = null;
        }
        const remaining = campaign.offset - campaign.accepted;
        deliveryStatus.textContent = (campaign.complete ? '' : 'Paused. Confirm this selection again to resume. ') + progress() +
          (remaining ? ' Check Send History for ' + remaining + ' unconfirmed.' : '') +
          (issues.length && issues.length <= 10 ? ' ' + issues.join(', ') : '');
        if (campaign.complete) recipients.clear();
      } catch (error) {
        deliveryStatus.textContent = (campaign.offset ? progress() + ' ' : '') + (error.message || 'Could not confirm delivery.') +
          ' Keep the same selection to resume.';
      } finally {
        try { await refreshWorkspace(); }
        catch { deliveryStatus.textContent += ' Reopen Marketing to reload Send History.'; }
        lockDelivery(false);
      }
    });
    const printButton = dialog.querySelector('.mk-print');
    const exportStatus = previewPanel.querySelector('.mk-export-status');
    printButton.onclick = () => {
      if (!form.reportValidity()) return;
      // Print a fresh, script-free copy at paper width.
      dialog.querySelector('.mk-print-copy')?.remove();
      const copy = document.createElement('iframe');
      copy.className = 'mk-print-copy';
      copy.title = 'Printable newsletter';
      copy.tabIndex = -1;
      copy.setAttribute('aria-hidden','true');
      copy.setAttribute('sandbox','allow-same-origin allow-modals');
      copy.srcdoc = renderNewsletter(read(), broker);
      printButton.disabled = true;
      exportStatus.textContent = 'Preparing a print copy…';
      const wait = setTimeout(() => {
        copy.remove();
        printButton.disabled = false;
        exportStatus.textContent = 'An image took too long to load. Check the image links or download the HTML to print.';
      }, 20000);
      copy.onload = () => {
        clearTimeout(wait);
        printButton.disabled = false;
        if (!dialog.open || !copy.isConnected) return;
        try {
          exportStatus.textContent = 'Choose Save as PDF in the print dialog if your device supports it.';
          copy.contentWindow.addEventListener('afterprint', () => copy.remove(), {once:true});
          copy.contentWindow.print();
        } catch {
          copy.remove();
          exportStatus.textContent = 'Printing is unavailable here. Open the downloaded HTML in your browser to print.';
        }
      };
      dialog.append(copy);
    };
    dialog.querySelector('.mk-download').addEventListener('click', () => {
      if (!form.reportValidity()) return;
      const file = new Blob([renderNewsletter(read(), broker)], {type:'text/html;charset=utf-8'});
      const link = document.createElement('a');
      const url = URL.createObjectURL(file);
      link.href = url;
      link.download = 'newsletter.html';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      exportStatus.textContent = 'Newsletter HTML downloaded.';
    });
    dialog.querySelector('.mk-close').addEventListener('click', () => {
      if (!dirty || confirm('Close without saving your newsletter draft?')) dialog.close();
    });
    dialog.addEventListener('cancel', event => {
      if (pending || (dirty && !confirm('Close without saving your newsletter draft?'))) event.preventDefault();
    });
    dialog.addEventListener('close', () => {
      clearTimeout(previewTimer);
      dialog.remove();
    }, {once:true});
    document.body.append(dialog);
    updatePreview();
    dialog.showModal();
    if (campaignCopy) {
      markEdited();
      copyFields.open = true;
      status.textContent = 'Review this new issue before saving it to Drafts.';
      previewDraft();
    }
    void checkAi();
    tab('composer');
    void refreshWorkspace().catch(error => { workspaceStatus.textContent = error.message || 'Marketing workspace unavailable.'; });
  }

  window.VFCMarketing = Object.freeze({open});
})();
