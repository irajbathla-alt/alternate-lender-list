import { renderNewsletter } from "../supabase/functions/vfc-marketing-send/newsletter.js?v=2";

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
  ];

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

  function open({id, broker = null, ai, delivery}) {
    if (!id || (broker && !broker.name) || document.querySelector('.vfc-marketing[open]')) return;
    const storageKey = 'vfc-newsletter-v1:' + (broker ? 'broker:' : 'admin:') + id;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch {}
    const draft = {...defaults(broker), ...saved};
    const dialog = document.createElement('dialog');
    dialog.className = 'vfc-marketing';
    dialog.setAttribute('aria-labelledby', 'vfc-marketing-title');
    dialog.innerHTML = `
      <header><div><h2 id="vfc-marketing-title">Marketing</h2><p>Newsletter · ${escape(broker?.name || company)}</p></div>
        <button type="button" class="mk-close" aria-label="Close marketing">×</button></header>
      <nav class="mk-tabs" aria-label="Marketing sections">
        <button type="button" data-tab="composer">Composer</button><button type="button" data-tab="send">Send Newsletter</button><button type="button" data-tab="drafts">Drafts</button><button type="button" data-tab="audience">Audience</button><button type="button" data-tab="history">Send History</button>
      </nav>
      <div class="mk-workspace" data-panel="composer">
        <div>
          <form class="mk-ai">
            <h3>Draft with AI</h3>
            <label>Newsletter brief<textarea name="brief" rows="3" minlength="12" maxlength="3000" required></textarea></label>
            <label>Goal<select name="goal"><option value="financing">Business financing</option><option value="equipment">Equipment financing</option><option value="contact">Contact your advisor</option></select></label>
            <button type="submit" disabled>Generate draft</button>
            <p class="mk-ai-status" role="status">Checking AI availability…</p>
          </form>
          <form class="mk-editor">
          ${fields.map(([name,label,max,rows]) => `<label>${label}${rows
            ? `<textarea name="${name}" rows="${rows}" maxlength="${max}" ${name === 'intro' ? 'required' : ''}></textarea>`
            : `<input name="${name}" type="${name.endsWith('Image') ? 'url' : 'text'}" maxlength="${max}" ${name === 'subject' || name === 'title' ? 'required' : ''}>`}</label>`).join('')}
          <div class="mk-actions"><button type="submit">Save draft</button><button type="button" class="mk-download">Download HTML</button></div>
          <p role="status" class="mk-status">${saved ? 'Previous browser draft loaded. Save it to add it to Drafts.' : 'New draft'}</p>
        </form>
        </div><section class="mk-preview"><h3>Email preview</h3><iframe title="Newsletter preview" sandbox></iframe></section>
      </div>
      <section class="mk-panel" data-panel="send" hidden><form class="mk-delivery">
        <h3>Send newsletter</h3>
        <label>Saved newsletter<select name="draft" required></select></label>
        <label>Find a subscriber<input type="search" name="query" placeholder="Name or email"></label>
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
    for (const [name] of fields) form.elements.namedItem(name).value = draft[name] ?? '';

    function read() {
      return Object.fromEntries(fields.map(([name]) => [name, form.elements.namedItem(name).value.trim()]));
    }
    let dirty = false;
    let previewTimer;
    function updatePreview() { preview.srcdoc = renderNewsletter(read(), broker); }
    form.addEventListener('input', () => {
      dirty = true;
      status.textContent = '';
      clearTimeout(previewTimer);
      previewTimer = setTimeout(updatePreview, 250);
    });
    const aiForm = dialog.querySelector('.mk-ai');
    const generate = aiForm.querySelector('button');
    const aiStatus = dialog.querySelector('.mk-ai-status');
    let revision = 0;
    form.addEventListener('input', () => { revision++; });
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
      if (generate.disabled || (dirty && !confirm('Replace the unsaved newsletter with an AI draft?'))) return;
      const currentRevision = revision;
      const brief = aiForm.elements.namedItem('brief').value.trim();
      const goal = aiForm.elements.namedItem('goal').value;
      generate.disabled = true;
      aiStatus.textContent = 'Creating the newsletter draft…';
      try {
        const {draft: generated} = await ai({action:'generate',brief,goal});
        if (!dialog.open) return;
        if (revision !== currentRevision) {
          aiStatus.textContent = 'The newsletter changed during generation. Generate again to replace it.';
          return;
        }
        for (const [name] of fields) {
          if (!name.endsWith('Image')) form.elements.namedItem(name).value = generated[name] || '';
        }
        dirty = true;
        updatePreview();
        aiStatus.textContent = 'Draft ready. Review and edit it before saving.';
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
    const send = deliveryForm.querySelector('button');
    const deliveryStatus = dialog.querySelector('.mk-delivery-status');
    const subscribers = dialog.querySelector('.mk-subscribe');
    const recipients = new Set();
    let currentId = null;
    let workspace = {drafts:[],audience:[],history:[]};
    let pending = false;
    let priorSend;

    function tab(name) {
      for (const button of dialog.querySelectorAll('[data-tab]')) button.setAttribute('aria-pressed', String(button.dataset.tab === name));
      for (const panel of dialog.querySelectorAll('[data-panel]')) panel.hidden = panel.dataset.panel !== name;
    }
    for (const button of dialog.querySelectorAll('[data-tab]')) button.onclick = () => tab(button.dataset.tab);

    function loadDraft(item) {
      if (dirty && !confirm('Open another draft without saving your edits?')) return;
      currentId = item?.id || null;
      revision++;
      dirty = false;
      const content = item?.content || defaults(broker);
      for (const [name] of fields) form.elements.namedItem(name).value = content[name] || '';
      status.textContent = currentId ? 'Saved draft' : 'New draft';
      updatePreview();
      tab('composer');
    }
    dialog.querySelector('.mk-new').onclick = () => loadDraft(null);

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
        label.append(box,document.createTextNode(client.name + ' · ' + client.email));
        clientsRoot.append(label);
      }
      if (!clientsRoot.childElementCount) clientsRoot.textContent = 'No matching subscribers. Add a contact from Audience.';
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
    }

    async function refreshWorkspace() {
      workspace = await delivery({action:'workspace'});
      if (dialog.open) renderWorkspace();
    }

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button[type=submit]');
      button.disabled = true;
      const at = revision;
      try {
        const {draft:record} = await delivery({action:'save-draft',id:currentId,draft:read()});
        currentId = record.id;
        if (at === revision) dirty = false;
        status.textContent = 'Newsletter saved.';
        try { localStorage.removeItem(storageKey); } catch {}
        await refreshWorkspace();
      } catch (error) { status.textContent = error.message || 'Could not save the newsletter.'; }
      finally { button.disabled = false; }
    });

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

    draftSelect.addEventListener('change',showClients);
    deliveryForm.elements.namedItem('query').addEventListener('input',showClients);
    clientsRoot.addEventListener('change',event => {
      const box = event.target;
      if (box.checked && recipients.size === 10) {
        box.checked = false;
        deliveryStatus.textContent = 'Select up to 10 subscribers at a time.';
        return;
      }
      if (box.checked) recipients.add(box.value);
      else recipients.delete(box.value);
      showClients();
    });
    deliveryForm.addEventListener('submit',async event => {
      event.preventDefault();
      if (pending || !recipients.size || !draftSelect.value) return;
      const draftId = draftSelect.value;
      const audienceIds = [...recipients].sort();
      const signature = JSON.stringify([draftId,audienceIds]);
      if (priorSend?.signature !== signature) priorSend = {signature,requestId:crypto.randomUUID()};
      pending = true;
      send.disabled = true;
      deliveryStatus.textContent = 'Sending newsletter…';
      try {
        const {results} = await delivery({action:'send',requestId:priorSend.requestId,draftId,audienceIds});
        const accepted = results.filter(item=>item.status==='accepted').length;
        const remaining = results.filter(item=>item.status!=='accepted');
        deliveryStatus.textContent = accepted + ' accepted by the mail server.' +
          (remaining.length ? ' Delivery unconfirmed for ' + remaining.map(item=>item.email).join(', ') + '.' : '');
        await refreshWorkspace();
      } catch (error) { deliveryStatus.textContent = error.message || 'Could not confirm newsletter delivery.'; }
      finally { pending = false; showClients(); }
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
