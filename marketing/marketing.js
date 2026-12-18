import { renderNewsletter } from "../supabase/functions/vfc-marketing-send/newsletter.js?v=8";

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
    ['firstImage', 'First section image URL', 500],
    ['secondImage', 'Second section image URL', 500],
    ['ctaTarget', 'Main website link', 20],
    ['ctaLabel', 'Button text', 60],
    ['ctaUrl', 'Custom button link', 500],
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

  function defaults(broker) {
    return {
      subject: broker ? 'Business financing update from ' + broker.name : 'Business financing update from Vancouver Finance Company',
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

  function open({id, broker = null, ai, delivery, approvalDeals = [], loadApprovals}) {
    if (!id || (broker && !broker.name) || document.querySelector('.vfc-marketing[open]')) return;
    const storageKey = 'vfc-newsletter-v1:' + (broker ? 'broker:' : 'admin:') + id;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch {}
    const draft = {...defaults(broker), ...saved};
    const dialog = document.createElement('dialog');
    dialog.className = 'vfc-marketing';
    dialog.setAttribute('aria-labelledby', 'vfc-marketing-title');
    dialog.innerHTML = `
      <div class="mk-top"><header><div><h2 id="vfc-marketing-title">Marketing</h2><p>Newsletter · ${escape(broker?.name || company)}</p></div>
        <button type="button" class="mk-close" aria-label="Close marketing">×</button></header>
      <nav class="mk-tabs" aria-label="Marketing sections">
        <button type="button" data-tab="composer">Composer</button><button type="button" data-tab="send">Send Newsletter</button><button type="button" data-tab="drafts">Drafts</button><button type="button" data-tab="audience">Audience</button><button type="button" data-tab="history">Send History</button>
      </nav></div>
      <div class="mk-workspace" data-panel="composer">
        <div class="mk-view-switch" aria-label="Composer view">
          <button type="button" data-view="edit" aria-pressed="true">Compose</button>
          <button type="button" data-view="preview" aria-pressed="false">Preview</button>
        </div>
        <div class="mk-compose">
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
            <p class="mk-reference-note">One PDF, PNG, JPEG or WebP up to 3 MB. Tell the AI if the file is a style example or a source for the story. VFC does not save the upload.</p></details>
            <label class="mk-check"><input name="artwork" type="checkbox" checked> Generate a hero image</label>
            <button type="submit" disabled>Generate newsletter</button>
            <p class="mk-ai-status" role="status">Checking AI availability…</p>
          </form>
          <form class="mk-editor">
          <div class="mk-draft-title"><h3>Newsletter content</h3><span class="mk-draft-state">New draft</span></div>
          <details class="mk-edit-fields"><summary>Edit text and images</summary>
          ${fields.filter(([name]) => !name.startsWith('cta')).map(([name,label,max,rows]) => `<label>${label}${rows
            ? `<textarea name="${name}" rows="${rows}" maxlength="${max}" ${name === 'intro' ? 'required' : ''}></textarea>`
            : `<input name="${name}" type="${name.endsWith('Image') ? 'url' : 'text'}" maxlength="${max}" ${name === 'subject' || name === 'title' ? 'required' : ''}>`}</label>`).join('')}
          </details>
          <details class="mk-button-fields"><summary>Customize newsletter button</summary>
          <label>Main website link<select name="ctaTarget">
            <option value="contact">Contact Human Advisor</option>
            <option value="apply">Apply Now</option>
            <option value="eligibility">Check Eligibility</option>
            <option value="website">Visit Website</option>
            <option value="custom">Custom link</option>
          </select></label>
          <label>Button text<input name="ctaLabel" maxlength="60" placeholder="Use the default button text"></label>
          <label class="mk-custom-link" hidden>Custom button link<input name="ctaUrl" type="url" maxlength="500" placeholder="https://"></label>
          </details>
          <div class="mk-actions"><button type="submit">Save draft</button><button type="button" class="mk-prepare-send">Prepare to send</button><button type="button" class="mk-download">Download HTML</button></div>
          <p role="status" class="mk-status">${saved ? 'Previous browser draft loaded. Save it to add it to Drafts.' : 'New draft'}</p>
        </form>
        </div><section class="mk-preview"><h3>Email preview</h3><p class="mk-preview-subject"></p><p class="mk-inbox-snippet"></p><iframe title="Newsletter preview" sandbox></iframe></section>
      </div>
      <section class="mk-panel" data-panel="send" hidden><form class="mk-delivery">
        <h3>Send newsletter</h3>
        <label>Saved newsletter<select name="draft" required></select></label>
        <p class="mk-sender"></p><div class="mk-send-inbox" hidden><p class="mk-preview-subject"></p><p class="mk-inbox-snippet"></p><p class="mk-inbox-review" role="status" hidden></p></div>
        <details class="mk-send-preview" hidden><summary>Preview saved newsletter</summary><iframe title="Saved newsletter preview" sandbox loading="lazy"></iframe></details>
        <label>Find a subscriber<input type="search" name="query" placeholder="Name or email"></label>
        <div class="mk-selection"><span role="status">0 selected</span><button type="button" class="mk-clear" disabled>Clear selection</button></div>
        <div class="mk-clients" aria-label="Newsletter recipients"></div>
        <button type="submit" disabled>Send newsletter</button><p class="mk-delivery-status" role="status"></p>
      </form></section>
      <section class="mk-panel" data-panel="drafts" hidden><h3>Saved newsletters</h3><button type="button" class="mk-new">New draft</button><div class="mk-draft-list"></div></section>
      <section class="mk-panel" data-panel="audience" hidden><div class="mk-audience">
        <form class="mk-subscribe"><h3>Add subscriber</h3>
          <label>Contact name<input name="name" maxlength="160" required></label>
          <label>Email address<input name="email" type="email" maxlength="254" required></label>
          <label>Consent date<input name="date" type="date" required></label>
          <label>Consent record or source<textarea name="note" rows="3" minlength="5" maxlength="500" required></textarea></label>
          <label class="mk-check"><input name="confirmed" type="checkbox" required> This contact agreed to receive newsletters.</label>
          <button type="submit">Add subscriber</button>
        </form><div><h3>Active audience</h3><div class="mk-audience-list"></div></div>
      </div></section>
      <section class="mk-panel" data-panel="history" hidden><h3>Send history</h3><div class="mk-history"></div></section>
      <p class="mk-workspace-status" role="status"></p>`;
    const form = dialog.querySelector('.mk-editor');
    const status = form.querySelector('[role=status]');
    const preview = dialog.querySelector('iframe');
    const draftState = dialog.querySelector('.mk-draft-state');
    const previewSubject = dialog.querySelector('.mk-preview-subject');
    form.addEventListener('invalid', event => {
      showComposerView('edit');
      const group = event.target.closest('details');
      if (group) group.open = true;
    }, true);
    for (const [name] of fields) form.elements.namedItem(name).value = draft[name] ?? '';
    const ctaTarget = form.elements.namedItem('ctaTarget');
    const ctaUrl = form.elements.namedItem('ctaUrl');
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
      return Object.fromEntries(fields.map(([name]) => [name, form.elements.namedItem(name).value.trim()]));
    }
    let dirty = false;
    let previewTimer;
    function inboxSnippet(element, content) {
      element.textContent = content.preheader?.trim() || 'No inbox preview text added.';
    }

    function updatePreview() {
      const content = read();
      updateStoryControls(content);
      previewSubject.textContent = content.subject || 'Email subject';
      inboxSnippet(dialog.querySelector('.mk-preview .mk-inbox-snippet'), content);
      preview.srcdoc = renderNewsletter(content, broker);
    }
    function markEdited() {
      revision++;
      dirty = true;
      draftState.textContent = 'Unsaved changes';
    }
    form.addEventListener('input', () => {
      markEdited();
      status.textContent = '';
      clearTimeout(previewTimer);
      previewTimer = setTimeout(updatePreview, 250);
    });
    const aiForm = dialog.querySelector('.mk-ai');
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
    let revision = 0;
    const checkAi = async () => {
      try {
        const {ready} = await ai({action:'status'});
        generate.disabled = !ready;
        aiStatus.textContent = ready ? '' : 'OpenAI is not configured for this portal.';
      } catch {
        aiStatus.textContent = 'AI drafting is currently unavailable.';
      }
    };
    aiForm.addEventListener('submit', async event => {
      event.preventDefault();
      const existing = read();
      const approvalStory = isApprovalStory(existing);
      if (generate.disabled || (!approvalStory && dirty && !confirm('Replace the unsaved newsletter with an AI draft?'))) return;
      const currentRevision = revision;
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
      generate.disabled = true;
      aiStatus.textContent = reference ? 'Reading the reference and writing your newsletter…' : 'Writing your newsletter…';
      try {
        const encoded = reference ? await new Promise((resolve,reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(',',2)[1]);
          reader.onerror = () => reject(Error('Could not read the reference file.'));
          reader.readAsDataURL(reference);
        }) : undefined;
        const {draft: generated, imageWarning} = await ai({
          action:'generate', brief, goal:ctaTarget.value, includeArtwork,
          referencePdf: mime === 'application/pdf' ? encoded : undefined,
          referenceImage: reference && mime !== 'application/pdf' ? {mime, data:encoded} : undefined,
        });
        if (!dialog.open) return;
        if (revision !== currentRevision) {
          aiStatus.textContent = 'The newsletter changed during generation. Generate again to replace it.';
          return;
        }
        if (approvalStory) {
          form.elements.namedItem('intro').value = generated.intro;
        } else {
          for (const [name] of fields) {
            if (!name.startsWith('cta')) form.elements.namedItem(name).value = generated[name] || '';
          }
        }
        markEdited();
        updatePreview();
        if (reference && referenceInput.files[0] === reference) referenceInput.value = '';
        aiStatus.textContent = approvalStory ? 'Approval story added. Review it in the preview.' : imageWarning || (generated.heroImage ? 'Copy and hero image are ready to review.' : 'Newsletter copy is ready to review.');
      } catch (error) {
        aiStatus.textContent = error.message || 'Could not generate a draft.';
      } finally {
        generate.disabled = false;
      }
    });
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
    let workspace = {drafts:[],audience:[],history:[]};
    let pending = false;
    let priorSend;
    let saving = false;
    let editSession = 0;
    let shownVersion = '';
    const sendPreview = dialog.querySelector('.mk-send-preview');
    dialog.querySelector('.mk-sender').textContent = 'From ' + (broker?.name || company) + ' · Replies to ' + (broker?.email || companyEmail);

    const composer = dialog.querySelector('.mk-workspace');
    function showComposerView(view) {
      composer.dataset.view = view;
      for (const button of composer.querySelectorAll('[data-view]')) {
        button.setAttribute('aria-pressed', String(button.dataset.view === view));
      }
    }
    for (const button of composer.querySelectorAll('[data-view]')) {
      button.onclick = () => {
        showComposerView(button.dataset.view);
        if (button.dataset.view === 'preview') updatePreview();
        composer.scrollIntoView({block:'nearest'});
      };
    }

    function tab(name) {
      dialog.scrollTop = 0;
      for (const button of dialog.querySelectorAll('[data-tab]')) button.setAttribute('aria-pressed', String(button.dataset.tab === name));
      for (const panel of dialog.querySelectorAll('[data-panel]')) panel.hidden = panel.dataset.panel !== name;
    }
    for (const button of dialog.querySelectorAll('[data-tab]')) button.onclick = () => tab(button.dataset.tab);

    function loadDraft(item) {
      if (dirty && !confirm('Open another draft without saving your edits?')) return;
      currentId = item?.id || null;
      editSession++;
      revision++;
      dirty = false;
      const content = item?.content || defaults(broker);
      if (isApprovalStory(content) || isApprovalStory(read())) briefInput.value = '';
      for (const [name] of fields) form.elements.namedItem(name).value = content[name] || '';
      status.textContent = '';
      if (!ctaTarget.value) ctaTarget.value = 'contact';
      updateButtonFields();
      draftState.textContent = currentId ? 'Saved draft' : 'New draft';
      updatePreview();
      showComposerView('edit');
      tab('composer');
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
          subject:title, title, edition:outcome, heroImage:approvalHeroImage,
          preheader:conditional ? 'A recent approval, subject to lender conditions.' : 'A recent business financing approval.',
          intro:'A business client received ' + (conditional ? 'conditional approval' : 'approval') + ' for ' + amountText + ' in financing.',
          firstTitle:'Approval at a glance',
          firstBody:['| Term | Value |', '| --- | --- |', ...rows.map(([key, value]) => `| ${key} | ${value} |`)].join('\n'),
          ctaTarget:ctaTarget.value, ctaLabel:form.elements.namedItem('ctaLabel').value,
          ctaUrl:ctaUrl.value,
        };
        currentId = null;
        editSession++;
        for (const [name] of fields) form.elements.namedItem(name).value = content[name] ?? '';
        updateButtonFields();
        markEdited();
        updatePreview();
        status.textContent = 'Approval and hero image added to a new draft.';
        approvalStatus.textContent = 'Approval added. Tell the story in the description box or save this draft.';
        briefInput.value = '';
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
    }

    function clearList(root, items, empty) {
      root.replaceChildren();
      if (!items.length) root.textContent = empty;
    }

    function updateSendPreview() {
      const item = workspace.drafts.find(draft => draft.id === draftSelect.value);
      const version = item ? item.id + ':' + item.updated_at : '';
      sendPreview.hidden = !item;
      const inbox = dialog.querySelector('.mk-send-inbox');
      inbox.hidden = !item;
      if (item) {
        const {content} = item;
        inbox.querySelector('.mk-preview-subject').textContent = content.subject;
        inboxSnippet(inbox.querySelector('.mk-inbox-snippet'), content);
        const subject = content.subject?.trim() || '';
        const snippet = content.preheader?.trim() || '';
        const notes = [];
        if (!snippet) notes.push('Add preview text to control what readers see next to the subject.');
        else if (snippet.toLowerCase() === subject.toLowerCase()) notes.push('Use preview text that adds a detail to the subject.');
        if (subject.length > 60) notes.push('Put the main point first so it is visible on smaller screens.');
        const review = inbox.querySelector('.mk-inbox-review');
        review.textContent = notes.join(' ');
        review.hidden = !notes.length;
      }
      if (version === shownVersion) return;
      shownVersion = version;
      sendPreview.querySelector('iframe').srcdoc = item ? renderNewsletter(item.content, broker) : '';
    }

    function showClients() {
      const query = deliveryForm.elements.namedItem('query').value.trim().toLowerCase();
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
        label.append(box,document.createTextNode(client.name + ' · ' + client.email));
        clientsRoot.append(label);
      }
      if (!clientsRoot.childElementCount) clientsRoot.textContent = 'No matching subscribers. Add a contact from Audience.';
      updateSelection();
    }

    function updateSelection() {
      selectedCount.textContent = recipients.size + ' selected · up to 10';
      clear.disabled = pending || !recipients.size;
      send.disabled = pending || !recipients.size || !draftSelect.value;
      send.textContent = recipients.size ? 'Send newsletter (' + recipients.size + ')' : 'Send newsletter';
    }

    function renderWorkspace() {
      const selected = draftSelect.value || currentId;
      draftSelect.replaceChildren(new Option('Choose a saved newsletter',''));
      for (const item of workspace.drafts) draftSelect.add(new Option(item.content.subject,item.id));
      draftSelect.value = workspace.drafts.some(item => item.id === selected) ? selected : '';
      const active = new Set(workspace.audience.map(contact => contact.id));
      for (const id of recipients) if (!active.has(id)) recipients.delete(id);
      clearList(draftList,workspace.drafts,'No saved newsletters.');
      for (const item of workspace.drafts) addRow(draftList,item.content.subject,new Date(item.updated_at).toLocaleString(),'Open',()=>loadDraft(item));
      clearList(audienceList,workspace.audience,'No active subscribers.');
      for (const contact of workspace.audience) addRow(audienceList,contact.name,contact.email + ' · Consent ' + contact.consent_date,'Remove', async button => {
        if (!confirm('Remove ' + contact.email + ' from this newsletter audience?')) return;
        button.disabled = true;
        try { await delivery({action:'remove-audience',id:contact.id}); await refreshWorkspace(); }
        catch (error) { workspaceStatus.textContent = error.message; }
        finally { button.disabled = false; }
      });
      clearList(history,workspace.history,'No newsletter sends recorded.');
      for (const row of workspace.history) addRow(history,row.subject,
        row.recipient + ' · ' + ({accepted:'Accepted by mail server',failed:'Failed',sending:'Delivery unconfirmed'}[row.status] || row.status) + ' · ' + new Date(row.created_at).toLocaleString());
      showClients();
      updateSendPreview();
    }

    async function refreshWorkspace() {
      workspace = await delivery({action:'workspace'});
      if (dialog.open) renderWorkspace();
    }

    async function saveDraft() {
      if (saving || !form.reportValidity()) return null;
      const button = form.querySelector('button[type=submit]');
      const at = revision;
      const editing = currentId;
      const session = editSession;
      saving = true;
      button.disabled = true;
      try {
        const {draft:record} = await delivery({action:'save-draft',id:editing,draft:read()});
        if (session === editSession) currentId = record.id;
        if (at === revision) {
          dirty = false;
          draftState.textContent = 'Saved draft';
          try { localStorage.removeItem(storageKey); } catch {}
        }
        status.textContent = 'Newsletter saved.';
        workspace.drafts = [record, ...workspace.drafts.filter(item => item.id !== record.id)];
        renderWorkspace();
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

    draftSelect.addEventListener('change',() => { updateSendPreview(); showClients(); });
    deliveryForm.elements.namedItem('query').addEventListener('input',showClients);
    clear.onclick = () => {
      recipients.clear();
      showClients();
      deliveryStatus.textContent = '';
    };
    clientsRoot.addEventListener('change', event => {
      const box = event.target;
      if (box.checked && recipients.size === 10) {
        box.checked = false;
        deliveryStatus.textContent = 'Select up to 10 subscribers at a time.';
        return;
      }
      if (box.checked) recipients.add(box.value);
      else recipients.delete(box.value);
      deliveryStatus.textContent = '';
      updateSelection();
    });
    deliveryForm.addEventListener('submit',async event => {
      event.preventDefault();
      if (pending || !recipients.size || !draftSelect.value) return;
      const draftId = draftSelect.value;
      const draftVersion = workspace.drafts.find(item=>item.id===draftId)?.updated_at;
      if (!draftVersion) return;
      const audienceIds = [...recipients].sort();
      const signature = JSON.stringify([shownVersion,audienceIds]);
      if (priorSend?.signature !== signature) priorSend = {signature,requestId:crypto.randomUUID()};
      pending = true;
      draftSelect.disabled = true;
      for (const box of clientsRoot.querySelectorAll('input')) box.disabled = true;
      updateSelection();
      deliveryStatus.textContent = 'Sending newsletter…';
      try {
        const {results} = await delivery({action:'send',requestId:priorSend.requestId,draftId,draftVersion,audienceIds});
        const accepted = results.filter(item=>item.status==='accepted').length;
        const remaining = results.filter(item=>item.status!=='accepted');
        deliveryStatus.textContent = accepted + ' accepted by the mail server.' +
          (remaining.length ? ' Delivery unconfirmed for ' + remaining.map(item=>item.email).join(', ') + '.' : '');
        await refreshWorkspace();
      } catch (error) { deliveryStatus.textContent = error.message || 'Could not confirm newsletter delivery.'; }
      finally { pending = false; draftSelect.disabled = false; showClients(); }
    });
    dialog.querySelector('.mk-download').addEventListener('click', () => {
      if (!form.reportValidity()) return;
      const file = new Blob([renderNewsletter(read(), broker)], {type:'text/html;charset=utf-8'});
      const link = document.createElement('a');
      const url = URL.createObjectURL(file);
      link.href = url;
      link.download = 'newsletter.html';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Newsletter HTML downloaded.';
    });
    dialog.querySelector('.mk-close').addEventListener('click', () => {
      if (!dirty || confirm('Close without saving your newsletter draft?')) dialog.close();
    });
    dialog.addEventListener('cancel', event => {
      if (dirty && !confirm('Close without saving your newsletter draft?')) event.preventDefault();
    });
    dialog.addEventListener('close', () => {
      clearTimeout(previewTimer);
      dialog.remove();
    }, {once:true});
    document.body.append(dialog);
    updatePreview();
    dialog.showModal();
    void checkAi();
    tab('composer');
    void refreshWorkspace().catch(error => { workspaceStatus.textContent = error.message || 'Marketing workspace unavailable.'; });
  }

  window.VFCMarketing = Object.freeze({open});
})();
