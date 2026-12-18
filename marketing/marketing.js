(() => {
  'use strict';

  const company = 'Vancouver Finance Company Inc.';
  const website = 'https://vancouverfinancecompany.com/';
  const companyEmail = 'info@vancouverfinancecompany.com';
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
  ];

  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const paragraphs = value => escape(value).replace(/\r?\n/g, '<br>');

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

  function renderNewsletter(draft, broker) {
    const sender = broker?.name || company;
    const email = broker?.email || companyEmail;
    const contact = email ? 'mailto:' + encodeURIComponent(email).replace(/%40/g, '@') : website;
    const edition = escape(draft.edition || 'Business financing update');
    const section = (title, body) => title || body ? `
      <tr><td style="padding:18px 24px;border-top:1px solid #ddd">
        <h2 style="font:normal 24px Georgia,serif;margin:0 0 7px">${escape(title)}</h2>
        <p style="margin:0;line-height:1.6">${paragraphs(body)}</p>
      </td></tr>` : '';
    return `<!doctype html><html lang="en"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>${escape(draft.subject)}</title>
      <body style="margin:0;background:#efefef;color:#202020;font:15px Arial,sans-serif">
        <div style="display:none;max-height:0;overflow:hidden">${escape(draft.preheader)}</div>
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;margin:auto;background:#fff">
          <tr><td style="background:#222;color:#fff;padding:24px;border-bottom:4px solid #8197a9">
            <p style="margin:0;font-size:12px;letter-spacing:1px;text-transform:uppercase">${escape(sender)}</p>
            ${broker ? `<p style="margin:5px 0 0;font-size:12px;color:#ddd">${company}</p>` : ''}
            <p style="margin:26px 0 8px;font-size:12px;color:#ddd">${edition}</p>
            <h1 style="margin:0;font:normal 34px Georgia,serif">${escape(draft.title)}</h1>
          </td></tr>
          <tr><td style="padding:22px 24px;line-height:1.65">${paragraphs(draft.intro)}</td></tr>
          ${section(draft.firstTitle, draft.firstBody)}
          ${section(draft.secondTitle, draft.secondBody)}
          <tr><td style="padding:8px 24px 24px">
            <a href="${escape(contact)}" style="display:inline-block;padding:12px 17px;background:#222;color:#fff;border-radius:5px;text-decoration:none">${broker && email ? 'Contact ' + escape(sender) : 'Contact Vancouver Finance Company'}</a>
          </td></tr>
          <tr><td style="background:#e9e9e9;padding:16px 24px;font-size:12px;line-height:1.5">
            <strong>${escape(sender)}</strong>${email ? `<br><a href="${escape(contact)}" style="color:#222">${escape(email)}</a>` : ''}
            <br><a href="${website}" style="color:#222">vancouverfinancecompany.com</a>
            <p style="margin:8px 0 0">All approvals are subject to lender discretion and due diligence.</p>
          </td></tr>
        </table>
      </body></html>`;
  }

  function open({id, broker = null, ai}) {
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
            : `<input name="${name}" maxlength="${max}" ${name === 'subject' || name === 'title' ? 'required' : ''}>`}</label>`).join('')}
          <div class="mk-actions"><button type="submit">Save draft</button><button type="button" class="mk-download">Download HTML</button></div>
          <p role="status" class="mk-status">${saved ? 'Draft loaded from this browser.' : 'Drafts are saved in this browser.'}</p>
        </form></div>
        <section class="mk-preview"><h3>Preview</h3><iframe title="Newsletter preview" sandbox></iframe></section>
      </div>`;
    const form = dialog.querySelector('.mk-editor');
    const status = form.querySelector('[role=status]');
    const preview = dialog.querySelector('iframe');
    for (const [name] of fields) form.elements.namedItem(name).value = draft[name];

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
        for (const [name] of fields) form.elements.namedItem(name).value = generated[name] || '';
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
  }

  window.VFCMarketing = Object.freeze({open});
})();
