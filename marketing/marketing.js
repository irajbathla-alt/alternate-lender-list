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
      <div class="mk-workspace">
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
          <p role="status" class="mk-status">${saved ? 'Draft loaded from this browser.' : 'Drafts are saved in this browser.'}</p>
        </form>
          <form class="mk-delivery">
            <h3>Send to clients</h3>
            <label>Find a client<input type="search" name="query" placeholder="Name, business or email"></label>
            <div class="mk-clients" aria-label="Newsletter recipients"></div>
            <label>Consent record<input name="consent" required minlength="5" maxlength="500" placeholder="Where and when these clients opted in"></label>
            <label class="mk-check"><input name="confirmed" type="checkbox" required> The selected clients agreed to receive newsletters.</label>
            <button type="submit" disabled>Send newsletter</button>
            <p class="mk-delivery-status" role="status">Loading clients…</p>
          </form></div>
        <section class="mk-preview"><h3>Preview</h3><iframe title="Newsletter preview" sandbox></iframe></section>
      </div>`;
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
    form.addEventListener('submit', event => {
      event.preventDefault();
      try {
        localStorage.setItem(storageKey, JSON.stringify(read()));
        dirty = false;
        status.textContent = 'Draft saved in this browser.';
      } catch {
        status.textContent = 'Browser storage is unavailable. Download the newsletter to keep a copy.';
      }
    });
    const deliveryForm = dialog.querySelector('.mk-delivery');
    const clientsRoot = deliveryForm.querySelector('.mk-clients');
    const send = deliveryForm.querySelector('button');
    const deliveryStatus = deliveryForm.querySelector('[role=status]');
    const recipients = new Set();
    let clients = [];
    let pending = false;
    let priorSend;

    function showClients() {
      const query = deliveryForm.elements.namedItem('query').value.trim().toLowerCase();
      clientsRoot.replaceChildren();
      for (const client of clients) {
        if (query && ![client.name, client.business, client.email].join(' ').toLowerCase().includes(query)) continue;
        const label = document.createElement('label');
        label.className = 'mk-check';
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.value = client.id;
        box.checked = recipients.has(client.id);
        label.append(box, document.createTextNode((client.business || client.name || client.email) + ' · ' + client.email));
        clientsRoot.append(label);
      }
      if (!clientsRoot.childElementCount) clientsRoot.textContent = 'No matching clients.';
      send.disabled = pending || recipients.size === 0;
      send.textContent = recipients.size ? 'Send newsletter (' + recipients.size + ')' : 'Send newsletter';
    }

    deliveryForm.elements.namedItem('query').addEventListener('input', showClients);
    clientsRoot.addEventListener('change', event => {
      const box = event.target;
      if (box.checked && recipients.size === 10) {
        box.checked = false;
        deliveryStatus.textContent = 'Select up to 10 clients at a time.';
        return;
      }
      if (box.checked) recipients.add(box.value);
      else recipients.delete(box.value);
      showClients();
    });
    deliveryForm.addEventListener('submit', async event => {
      event.preventDefault();
      if (pending || !recipients.size || !form.reportValidity()) return;
      const draft = read();
      const applicationIds = [...recipients].sort();
      const consentNote = deliveryForm.elements.namedItem('consent').value.trim();
      const signature = JSON.stringify([draft,applicationIds,consentNote]);
      if (priorSend?.signature !== signature) priorSend = {signature,requestId:crypto.randomUUID()};
      pending = true;
      send.disabled = true;
      deliveryStatus.textContent = 'Sending newsletter…';
      try {
        const {results} = await delivery({action:'send',requestId:priorSend.requestId,draft,applicationIds,consentNote,consentConfirmed:true});
        const accepted = results.filter(item => item.status === 'accepted');
        const remaining = results.filter(item => item.status !== 'accepted');
        deliveryStatus.textContent = accepted.length + ' accepted by the mail server.' +
          (remaining.length ? ' Delivery unconfirmed for ' + remaining.map(item => item.email).join(', ') + '.' : '');
      } catch (error) {
        deliveryStatus.textContent = error.message || 'Could not confirm newsletter delivery.';
      } finally {
        pending = false;
        send.disabled = !recipients.size;
      }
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
    void (async () => {
      try {
        const result = await delivery({action:'clients'});
        if (!dialog.open) return;
        clients = result.clients;
        deliveryStatus.textContent = clients.length ? '' : 'No eligible client addresses are available.';
        showClients();
      } catch (error) {
        deliveryStatus.textContent = error.message || 'Client list unavailable.';
      }
    })();
  }

  window.VFCMarketing = Object.freeze({open});
})();
