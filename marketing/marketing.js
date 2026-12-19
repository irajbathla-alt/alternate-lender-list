import { brokerDetails, brokerIssue, newsletterImageUrl, newsletterLayout, newsletterLayouts, renderNewsletter } from "../supabase/functions/vfc-marketing-send/newsletter.js?v=10";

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

  function open({id, broker = null, ai, delivery, approvalDeals = [], loadApprovals}) {
    if (!id || (broker && !broker.name) || document.querySelector('.vfc-marketing[open]')) return;
    const storageKey = 'vfc-newsletter-v1:' + (broker ? 'broker:' : 'admin:') + id;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch {}
    let contactDefaults = broker ? brokerDetails(broker) : {};
    const contactFields = Object.keys(contactDefaults);
    const draft = brokerIssue({...defaults(broker), ...contactDefaults, ...saved}, broker);
    if (saved) draft.layout = newsletterLayout(saved.layout);
    const dialog = document.createElement('dialog');
    dialog.className = 'vfc-marketing mk-studio' + (broker ? ' mk-broker' : '');
    dialog.setAttribute('aria-labelledby', 'vfc-marketing-title');
    dialog.innerHTML = `
      <div class="mk-top"><header><div><h2 id="vfc-marketing-title">Marketing</h2><p>Newsletter · ${escape(broker ? draft.brokerName || 'Broker' : company)}</p></div>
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
            <p class="mk-reference-note">One PDF, PNG, JPEG or WebP up to 3 MB. Tell the AI if the file is a style example or a source for the story. The upload is not saved.</p></details>
            <label class="mk-check"><input name="artwork" type="checkbox" checked> Generate a hero image</label>
            <button type="submit" disabled>Generate newsletter</button>
            <p class="mk-ai-status" role="status">Checking AI availability…</p>
          </form>
          <form class="mk-editor">
          <div class="mk-draft-title"><h3>Newsletter content</h3><span class="mk-draft-state">New draft</span></div>
          ${broker ? `<details class="mk-edit-fields mk-broker-contact">
            <summary>Broker details</summary>
            <label>Display name<input name="brokerName" maxlength="120" autocomplete="off" placeholder="Your name or business name"></label>
            <label>Public contact email<input name="brokerEmail" type="email" maxlength="254" autocomplete="off" placeholder="Your business email"></label>
            <label>Phone (optional)<input name="brokerPhone" type="tel" maxlength="40" autocomplete="off" placeholder="Business phone"></label>
            <label>Mailing address<input name="brokerAddress" maxlength="240" autocomplete="off" placeholder="Business address or PO box"></label>
            <p class="mk-reference-note">Leave the email blank to show no address in the footer. Replies will go to your connected Gmail. For delivery, include a business mailing address where readers can reach you.</p>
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
          <details class="mk-edit-fields"><summary>Edit text and images</summary>
          ${fields.filter(([name]) => !name.startsWith('cta') && !['layout','heroImage','heroAlt'].includes(name)).map(([name,label,max,rows]) => `<label>${label}${rows
            ? `<textarea name="${name}" rows="${rows}" maxlength="${max}" ${name === 'intro' ? 'required' : ''}></textarea>`
            : `<input name="${name}" type="${name.endsWith('Image') ? 'url' : 'text'}" maxlength="${max}" ${name === 'subject' || name === 'title' ? 'required' : ''}>`}</label>`).join('')}
          </details>
          <details class="mk-button-fields"><summary>Customize newsletter button</summary>
          <label>Main website link<select name="ctaTarget">
            <option value="contact">${broker ? 'Contact me' : 'Contact Human Advisor'}</option>
            ${broker ? '' : `
            <option value="apply">Apply Now</option>
            <option value="eligibility">Check Eligibility</option>
            <option value="website">Visit Website</option>`}
            <option value="custom">Custom link</option>
          </select></label>
          <label>Button text<input name="ctaLabel" maxlength="60" placeholder="Use the default button text"></label>
          <label class="mk-custom-link" hidden>Custom button link<input name="ctaUrl" type="url" maxlength="500" placeholder="https://"></label>
          </details>
          <div class="mk-actions"><button type="submit">Save draft</button><button type="button" class="mk-prepare-send">Prepare to send</button></div>
          <p role="status" class="mk-status">${saved ? 'Previous browser draft loaded. Save it to add it to Drafts.' : 'New draft'}</p>
        </form>
        </div><section class="mk-preview" data-proof="wide">
          <div class="mk-proof-head"><h3>Email preview</h3><div class="mk-proof-switch" aria-label="Preview width">
            <button type="button" data-proof-width="wide" aria-pressed="true">Wide</button><button type="button" data-proof-width="phone" aria-pressed="false">Phone</button>
          </div></div>
          <div class="mk-inbox-card"><p class="mk-preview-subject"></p><p class="mk-inbox-snippet"></p></div>
          <details class="mk-design-check"><summary>Design check <span class="mk-check-count"></span></summary><ul></ul></details>
          <div class="mk-proof-frame"><iframe title="Newsletter preview" sandbox></iframe></div>
          <div class="mk-export"><button type="button" class="mk-print">Print / Save PDF</button><button type="button" class="mk-download">Download HTML</button></div>
          <p class="mk-export-status" role="status"></p>
        </section>
      </div>
      <section class="mk-panel" data-panel="send" hidden><form class="mk-delivery">
        <h3>Send newsletter</h3>
        <label>Saved newsletter<select name="draft" required></select></label>
        <p class="mk-sender"></p><div class="mk-send-inbox mk-inbox-card" hidden><p class="mk-preview-subject"></p><p class="mk-inbox-snippet"></p><p class="mk-inbox-review" role="status" hidden></p></div>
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
    const status = form.querySelector('.mk-status');
    const preview = dialog.querySelector('iframe');
    const previewPanel = dialog.querySelector('.mk-preview');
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
    function setContact(details) {
      if (!broker) return;
      for (const key of contactFields) form.elements.namedItem(key).value = details[key] || '';
      brokerPanel.open = !details.brokerName;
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

    function updatePreview() {
      const content = read();
      updateStoryControls(content);
      if (broker) {
        dialog.querySelector('.mk-top header p').textContent = content.brokerName ? 'Newsletter · ' + content.brokerName : 'Broker newsletter';
        const email = form.elements.namedItem('brokerEmail');
        const phone = form.elements.namedItem('brokerPhone');
        const name = form.elements.namedItem('brokerName');
        name.setCustomValidity(name.value.trim() && name.value.trim() !== content.brokerName ? 'Use your own name or business name.' : '');
        phone.setCustomValidity(phone.value.trim() && phone.value.trim() !== content.brokerPhone ? 'Enter a valid business phone number.' : '');
        email.setCustomValidity(email.value.trim() && email.value.trim() !== content.brokerEmail ? 'Use your own business email address.' : '');
        ctaUrl.setCustomValidity(ctaTarget.value==='custom' && ctaUrl.value && content.ctaTarget!=='custom' ? 'Use your own HTTPS link or choose Contact me.' : '');
      }
      previewSubject.textContent = content.subject || 'Email subject';
      inboxSnippet(dialog.querySelector('.mk-preview .mk-inbox-snippet'), content);
      updateDesignCheck(content);
      heroButton.textContent = content.heroImage ? 'Replace hero image' : 'Generate hero image';
      preview.srcdoc = renderNewsletter(content, broker);
    }
    function markEdited() {
      revision++;
      dirty = true;
      draftState.textContent = 'Unsaved changes';
      previewPanel.querySelector('.mk-export-status').textContent = '';
    }
    form.addEventListener('input', event => {
      if (event.target === artScene) return;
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
    let workspace = {drafts:[],audience:[],history:[]};
    let pending = false;
    let priorSend;
    let saving = false;
    let editSession = 0;
    let shownVersion = '';
    const sendPreview = dialog.querySelector('.mk-send-preview');
    const senderLine = dialog.querySelector('.mk-sender');
    if (!broker) senderLine.textContent = 'From ' + company + ' · Replies to ' + companyEmail;
    const editSender = document.createElement('button');
    if (broker) {
      editSender.type = 'button';
      editSender.className = 'mk-clear';
      editSender.textContent = 'Edit broker details';
      editSender.hidden = true;
      senderLine.after(editSender);
      editSender.onclick = () => {
        const selected = workspace.drafts.find(item=>item.id===draftSelect.value);
        if (!selected) return;
        loadDraft(selected);
        if (currentId!==selected.id || dirty) return;
        brokerPanel.open = true;
        const field = ['brokerName','brokerAddress'].find(k=>!selected.content[k]);
        form.elements.namedItem(field || 'brokerEmail').focus();
      };
    }

    function brokerReady(content) {
      return !!(content?.brokerName && content.brokerAddress && (!content.brokerEmail ||
        [broker.email,workspace.brokerSender].some(address=>address?.toLowerCase()===content.brokerEmail.toLowerCase())));
    }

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
      const content = brokerIssue(item?.content || {...defaults(broker), ...contactDefaults},broker);
      setContact(content);
      resetInputs();
      for (const [name] of fields) form.elements.namedItem(name).value = content[name] || '';
      form.elements.namedItem('layout').value = newsletterLayout(content.layout);
      previewPanel.querySelector('.mk-export-status').textContent = '';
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
          subject:title, title, edition:outcome, layout:'spotlight', heroImage:approvalHeroImage,
          preheader:conditional ? 'A recent approval, subject to lender conditions.' : 'A recent business financing approval.',
          intro:'A business client received ' + (conditional ? 'conditional approval' : 'approval') + ' for ' + amountText + ' in financing.',
          firstTitle:'Approval at a glance',
          firstBody:['| Term | Value |', '| --- | --- |', ...rows.map(([key, value]) => `| ${key} | ${value} |`)].join('\n'),
          ctaTarget:ctaTarget.value, ctaLabel:form.elements.namedItem('ctaLabel').value,
          ctaUrl:ctaUrl.value,
        };
        currentId = null;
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
        editSender.hidden = !item;
        const lines = [];
        if (sender) {
          lines.push('From ' + [details.brokerName,sender].filter(Boolean).join(' · '));
          if (details.brokerEmail && details.brokerEmail!==sender) lines.push('Replies to ' + details.brokerEmail);
        } else {
          lines.push('Connect your own Gmail in Broker Settings to send newsletters. You can still save drafts and export PDFs.');
        }
        if (item && !brokerReady(details)) lines.push(!details.brokerName || !details.brokerAddress
          ? 'Add your name and business mailing address before sending.'
          : 'Use your broker account email or linked Gmail for replies, or leave the public email blank.');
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
      send.disabled = pending || !recipients.size || !draftSelect.value || !!(broker && (!workspace.brokerSender ||
        !brokerReady(workspace.drafts.find(item=>item.id===draftSelect.value)?.content)));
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
      if (broker) {
        broker = {...broker,sender:workspace.brokerSender || ''};
        const recent = workspace.drafts.find(item=>item.content.brokerName);
        if (!editSession && !dirty && !saved && (recent || workspace.brokerSender)) {
          contactDefaults = brokerDetails(broker,recent?.content);
          if (!recent && workspace.brokerSender) contactDefaults.brokerEmail=brokerDetails({email:workspace.brokerSender}).brokerEmail;
          setContact(contactDefaults);
          updatePreview();
        }
        workspace.drafts = workspace.drafts.map(item=>({...item,content:brokerIssue(item.content,broker)}));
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
        const {draft:record} = await delivery({action:'save-draft',id:editing,draft:read()});
        if (broker) contactDefaults = brokerDetails(broker,record.content);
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
      if (broker) {
        const selected = workspace.drafts.find(item=>item.id===draftId);
        if (!workspace.brokerSender || !brokerReady(selected?.content)) return;
        if (!confirm('Send this newsletter from '+workspace.brokerSender+' to '+recipients.size+' selected subscriber(s)?')) return;
      }
      const audienceIds = [...recipients].sort();
      const signature = JSON.stringify([shownVersion,audienceIds]);
      if (priorSend?.signature !== signature) priorSend = {signature,requestId:crypto.randomUUID()};
      pending = true;
      draftSelect.disabled = true;
      for (const box of clientsRoot.querySelectorAll('input')) box.disabled = true;
      updateSelection();
      deliveryStatus.textContent = 'Sending newsletter…';
      try {
        const {results} = await delivery({action:'send',requestId:priorSend.requestId,draftId,draftVersion,audienceIds,
          ...(broker ? {brokerSender:workspace.brokerSender} : {})});
        const accepted = results.filter(item=>item.status==='accepted').length;
        const remaining = results.filter(item=>item.status!=='accepted');
        deliveryStatus.textContent = accepted + ' accepted by the mail server.' +
          (remaining.length ? ' Delivery unconfirmed for ' + remaining.map(item=>item.email).join(', ') + '.' : '');
        await refreshWorkspace();
      } catch (error) { deliveryStatus.textContent = error.message || 'Could not confirm newsletter delivery.'; }
      finally { pending = false; draftSelect.disabled = false; showClients(); }
    });
    const printButton = dialog.querySelector('.mk-print');
    const exportStatus = previewPanel.querySelector('.mk-export-status');
    printButton.onclick = () => {
      if (!form.reportValidity()) return;
      // Keep the on-screen preview sandboxed. Print a fresh, script-free copy at paper width.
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
