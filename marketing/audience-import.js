// The file stays on the device. Only reviewed names, emails and their consent record reach the active marketing audience.
const emailPattern = /^[^\s\u0000-\u001f\u007f<>@,;"]+@[^\s\u0000-\u001f\u007f<>@,;"]+\.[^\s\u0000-\u001f\u007f<>@,;"]+$/;
const clean = value => String(value ?? '').trim().replace(/\s+/g,' ');
const header = value => clean(value).toLowerCase().replace(/[^a-z]/g,'');
const emailHeader = /^(?:e?mail(?:address|id|s)?|primaryemail|contactemail|emailaddress1|email1value|workemail|businessemail)$/;

export function reviewRows(input, audience) {
  const rows = input.filter(row => row.some(cell => clean(cell)));
  const fields = (rows[0] || []).map(header);
  const emailCol = fields.findIndex(field => emailHeader.test(field));
  const nameCol = fields.findIndex(field => /^(?:name|fullname|contactname|displayname|subscribername)$/.test(field));
  const first = fields.findIndex(field => /^(?:firstname|givenname)$/.test(field));
  const last = fields.findIndex(field => /^(?:lastname|surname|familyname)$/.test(field));
  const active = new Set(audience.map(item => item.email.toLowerCase()));
  const seen = new Set();
  const report = {contacts:[],duplicates:0,existing:0,invalid:0};
  function add(value, name) {
    const item = value.match(/^(.*?)\s*<([^<>]+)>$/);
    const email = (item ? item[2].trim() : value).toLowerCase();
    if (!emailPattern.test(email) || email.length > 254 || email.includes('..') || /^[.]|[.]@|@[.]|[.]$/.test(email)) {
      report.invalid++;
      return;
    }
    if (seen.has(email)) { report.duplicates++; return; }
    seen.add(email);
    if (active.has(email)) { report.existing++; return; }
    const label = clean(name || item?.[1]).replace(/^"|"$/g,'');
    report.contacts.push({name:label.slice(0,160),email});
  }
  if (emailCol >= 0) rows.shift();
  for (const row of rows) {
    if (emailCol >= 0) {
      const name = clean(row[nameCol]) || [clean(row[first]),clean(row[last])].filter(Boolean).join(' ');
      add(clean(row[emailCol]),name);
      continue;
    }
    const values = row.map(clean).filter(Boolean);
    const list = values.flatMap(value => {
      // Keep a display name with an address in angle brackets.
      if (value.includes('<')) return value.split(/\s*[;,]\s*/);
      if (value.includes('@')) return value.split(/[\s,;]+/);
      return [value];
    }).filter(Boolean);
    if (list.length === 2 && list.filter(item => item.includes('@')).length === 1) {
      const address = list.find(item => item.includes('@'));
      add(address,list.find(item => item !== address));
    } else {
      for (const entry of list) add(entry,'');
    }
  }
  return report;
}

async function readRows(file, text) {
  if (!file && !text.trim()) throw Error('Paste email addresses or choose a file first.');
  if (file?.size > 2 * 1024 * 1024) throw Error('Choose a file up to 2 MB.');
  if (file && !/\.(xlsx|csv|tsv|txt)$/i.test(file.name)) throw Error('Save your file as .xlsx, CSV or plain text first.');
  const {readSheet,parseTable,unzipSync} = await import('./vendor/contact-reader.js?v=1');
  if (file && /\.xlsx$/i.test(file.name)) {
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let expanded = 0;
      // Inspect the directory without extracting any entries before opening on a phone.
      unzipSync(bytes,{filter(entry) {
        expanded += entry.originalSize;
        return false;
      }});
      if (expanded > 16 * 1024 * 1024) throw Error('Large workbook');
      return await readSheet(bytes,1,{worker:false});
    } catch {
      throw Error('Could not read this workbook. Try an unlocked .xlsx file or save the first sheet as CSV.');
    }
  }
  if (file) text = await file.text();
  text = text.replace(/^\ufeff/,'').replace(/\r\n?/g,'\n').trim();
  if (text.includes('\u0000')) throw Error('Save the file as UTF-8 CSV or Excel (.xlsx).');
  const line = text.split('\n',1)[0];
  const delimiter = line.includes('\t') ? '\t' : line.includes(';') && !line.includes(',') ? ';' : ',';
  const {data,errors} = parseTable(text,{delimiter,skipEmptyLines:'greedy',newline:'\n'});
  if (errors.length) throw Error('Check the quotation marks and separators in your contact list.');
  return data;
}

export function setupImport(root, {limit,company=false,getAudience,delivery,refreshWorkspace}) {
  root.innerHTML = [
    '<p>Import up to '+limit+' contacts at a time'+(company ? ' into the VFC company audience' : '')+'. Use an Email column and an optional Name column. For Excel, use the first sheet.</p>',
    '<form class="mk-import-source">',
    '<label>Paste email addresses or rows<textarea name="paste" rows="3" maxlength="120000" placeholder="One per line, or separate with commas" spellcheck="false"></textarea></label>',
    '<label>Or choose a file up to 2 MB<input type="file" name="upload" accept=".xlsx,.csv,.tsv,.txt"></label>',
    '<button type="submit">Review contacts</button></form>',
    '<p class="mk-import-status" role="status"></p>',
    '<form class="mk-import-confirm" hidden>',
    '<div class="mk-import-preview" tabindex="0" aria-label="Contacts to import"></div>',
    '<p class="mk-reference-note">Only import contacts who agreed to newsletters. Use a separate import for each consent date and source. Unsubscribed and removed addresses stay excluded.</p>',
    '<label>Consent date<input type="date" name="date" required></label>',
    '<label>Consent record or source<input name="note" minlength="5" maxlength="500" required></label>',
    '<label class="mk-check"><input type="checkbox" name="confirmed" required>Everyone listed above agreed to receive '+(company ? 'VFC' : 'my')+' newsletters.</label>',
    '<button type="submit">Import contacts</button>',
    '<p class="mk-reference-note">This only adds subscribers. No email will be sent.</p>',
    '<p role="status" class="mk-import-result"></p></form>'
  ].join('');
  const source = root.querySelector('.mk-import-source');
  const confirm = root.querySelector('.mk-import-confirm');
  const paste = source.elements.namedItem('paste');
  const upload = source.elements.namedItem('upload');
  const review = source.querySelector('button');
  const save = confirm.querySelector('button');
  const status = root.querySelector('.mk-import-status');
  const result = root.querySelector('.mk-import-result');
  const preview = root.querySelector('.mk-import-preview');
  confirm.elements.namedItem('date').max = new Date().toISOString().slice(0,10);
  let contacts = [];
  function clear() {
    confirm.reset();
    confirm.hidden = true;
    contacts = [];
    preview.replaceChildren();
    status.textContent = result.textContent = '';
  }
  upload.onchange = () => { if (upload.files.length) paste.value = ''; clear(); };
  paste.oninput = () => { if (paste.value) upload.value = ''; clear(); };
  function lock(busy) {
    for (const field of [...source.elements,...confirm.elements]) field.disabled = busy;
  }
  source.onsubmit = async event => {
    event.preventDefault();
    if (review.disabled) return;
    clear();
    lock(true);
    status.textContent = 'Reading contacts…';
    try {
      const rows = await readRows(upload.files[0],paste.value);
      const report = reviewRows(rows,getAudience());
      const count = report.contacts.length;
      const summary = [count+' new',report.existing+' already subscribed',report.duplicates+(report.duplicates === 1 ? ' duplicate' : ' duplicates'),report.invalid+' invalid'].join(' · ');
      status.textContent = summary;
      if (!count) { status.textContent += '. No new contacts to import.'; return; }
      if (count > limit) { status.textContent += '. Split the list into groups of '+limit+' or fewer. No contacts were imported.'; return; }
      contacts = report.contacts;
      for (const contact of contacts) {
        const line = document.createElement('div');
        if (contact.name) line.textContent = contact.name;
        const address = document.createElement('span');
        address.textContent = contact.email;
        line.append(address);
        preview.append(line);
      }
      confirm.hidden = false;
      save.textContent = 'Import '+count+(count === 1 ? ' contact' : ' contacts');
    } catch (error) {
      status.textContent = error.message || 'Could not read contacts. Try a different file.';
    } finally {
      lock(false);
    }
  };
  confirm.onsubmit = async event => {
    event.preventDefault();
    if (!contacts.length || save.disabled) return;
    const data = new FormData(confirm);
    lock(true);
    result.textContent = 'Saving contacts…';
    try {
      const {added,skipped} = await delivery({action:'import-audience',contacts,consentDate:data.get('date'),
        consentNote:data.get('note'),confirmed:data.has('confirmed')});
      clear();
      source.reset();
      status.textContent = added+' added. '+skipped+' skipped. No email was sent.';
      try { await refreshWorkspace(); }
      catch { status.textContent += ' Reopen Marketing to refresh your audience.'; }
    } catch (error) {
      result.textContent = error.message || 'Could not save contacts. Try again.';
    } finally {
      lock(false);
    }
  };
}
