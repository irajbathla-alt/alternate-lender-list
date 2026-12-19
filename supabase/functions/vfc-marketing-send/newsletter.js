  const company = 'Vancouver Finance Company Inc.';
  const website = 'https://vancouverfinancecompany.com/';
  const companyEmail = 'info@vancouverfinancecompany.com';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  function renderBody(value) {
    const lines = String(value ?? '').split(/\r?\n/);
    const cells = line => {
      const text = (line || '').trim().replace(/^\||\|$/g, '');
      return text.includes('|') ? text.split('|').map(cell => cell.trim()) : [];
    };
    const cellStyle = 'padding:8px 10px;border:1px solid #ddd;text-align:left;vertical-align:top;overflow-wrap:anywhere';
    const headerStyle = cellStyle + ';background:#f3f5f7;color:#222';
    const markup = [];
    for (let i = 0; i < lines.length; i++) {
      const columns = cells(lines[i]);
      const divider = cells(lines[i + 1]);
      const firstRow = cells(lines[i + 2]);
      if (columns.length > 1 && divider.length === columns.length &&
          divider.every(cell => /^:?-{3,}:?$/.test(cell)) && firstRow.length === columns.length) {
        const rows = [];
        i += 2;
        while (i < lines.length) {
          const row = cells(lines[i]);
          if (row.length !== columns.length) break;
          if (row.some(Boolean)) rows.push(row);
          i++;
        }
        i--;
        if (!rows.length) continue;
        // A single wide approval record stays readable on phones as a label/value table.
        const content = rows.length === 1 && columns.length > 2
          ? '<tbody>' + columns.map((label, index) =>
            '<tr><th scope="row" style="' + headerStyle + '">' + escape(label) + '</th><td style="' + cellStyle + '">' + escape(rows[0][index]) + '</td></tr>'
          ).join('') + '</tbody>'
          : '<thead><tr>' + columns.map(label => '<th scope="col" style="' + headerStyle + '">' + escape(label) + '</th>').join('') +
            '</tr></thead><tbody>' + rows.map(row => '<tr>' + row.map(cell => '<td style="' + cellStyle + '">' + escape(cell) + '</td>').join('') + '</tr>').join('') + '</tbody>';
        markup.push('<table width="100%" style="width:100%;table-layout:fixed;border-collapse:collapse;margin:8px 0;font-size:14px">' + content + '</table>');
      } else if (lines[i].trim() && !/^\s*\|[\s|:\-]*$/.test(lines[i])) {
        markup.push('<div style="line-height:1.6">' + escape(lines[i]) + '</div>');
      } else if (i > 0 && i < lines.length - 1) {
        markup.push('<br>');
      }
    }
    return markup.join('');
  }

export function newsletterImageUrl(value) {
  if (typeof value !== 'string' || value.length > 500) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

const buttonOptions = {
  apply: { url: "https://na4.documents.adobe.com/public/esignWidget?wid=CBFCIBAA3AAABLblqZhD-Y0hMf-j1ObJDT2g4od_O2eQksWeqmJMwWM2orkPVRUfXjPsdMDSKLK40Zmr9IJE*", label: 'Apply Now' },
  eligibility: { url: website + 'eligibility/', label: 'Check Eligibility' },
  website: { url: website, label: 'Visit Website' },
};

export const newsletterLayouts = Object.freeze({
  editorial: 'Editorial',
  spotlight: 'Approval spotlight',
  classic: 'Classic',
});

export function newsletterLayout(value) {
  return typeof value === 'string' && Object.hasOwn(newsletterLayouts, value) ? value : 'classic';
}

function renderDesignedNewsletter(draft, layout, header, picture, footer, button) {
  const spotlight = layout === 'spotlight';
  const headline = `<p style="margin:0 0 9px;font-size:12px;line-height:1.35;color:${spotlight ? '#e5e5e5' : '#595959'}">${escape(draft.edition || 'Business financing update')}</p>
    <h1 class="vfc-headline" style="font:normal 38px/1.12 Georgia,serif;margin:0;overflow-wrap:anywhere">${escape(draft.title)}</h1>`;
  const storySection = (title, body, image) => title || body || image ? `
    <tr><td class="vfc-inset" style="padding:22px 32px;border-top:1px solid #e1e1dd;color:#292929;line-height:1.65">
      ${title ? `<h2 style="font:normal 24px/1.2 Georgia,serif;margin:0 0 9px">${escape(title)}</h2>` : ''}
      ${picture(image, '')}
      ${renderBody(body)}
    </td></tr>` : '';
  const intro = `<tr><td class="vfc-inset" style="padding:22px 32px;background:${spotlight ? '#f4f4f1' : '#ffffff'};font-size:16px;line-height:1.65">
    ${renderBody(draft.intro)}
  </td></tr>`;
  const hero = picture(draft.heroImage, draft.heroAlt || '', true);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escape(draft.subject)}</title>
    <style>
      @media(max-width:440px){
        .vfc-inset{padding-left:20px!important;padding-right:20px!important}
        .vfc-headline{font-size:30px!important}
      }
      @media print{
        body{background:#fff!important}
        .vfc-issue{max-width:100%!important}
        tr{break-inside:avoid}
        .vfc-masthead,.vfc-button{print-color-adjust:exact;-webkit-print-color-adjust:exact}
      }
    </style></head>
    <body style="margin:0;background:#ececea;color:#242424;font:15px Arial,sans-serif">
      <div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${escape(draft.preheader)}</div>
      <table role="presentation" class="vfc-issue" width="100%" align="center" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;margin:auto;background:#fff">
        <tr><td class="vfc-inset vfc-masthead" style="padding:${spotlight ? '26px 32px 24px' : '18px 32px'};background:${spotlight ? '#272727' : '#fff'};color:${spotlight ? '#fff' : '#242424'};border-top:5px solid #272727">
          ${header}
          ${spotlight ? `<div style="margin-top:22px;border-top:1px solid #727272;padding-top:16px">${headline}</div>` : ''}
        </td></tr>
        ${hero ? `<tr><td>${hero}</td></tr>` : ''}
        ${spotlight ? '' : `<tr><td class="vfc-inset" style="padding:24px 32px 0;border-top:1px solid #e1e1dd">${headline}</td></tr>`}
        ${intro}
        ${storySection(draft.firstTitle, draft.firstBody, draft.firstImage)}
        ${storySection(draft.secondTitle, draft.secondBody, draft.secondImage)}
        <tr><td class="vfc-inset" style="padding:8px 32px 28px">${button}</td></tr>
        ${footer}
      </table>
    </body></html>`;
}

export function renderNewsletter(draft, broker, unsubscribe = "") {
    const sender = broker?.name || company;
    const email = broker?.email || companyEmail;
    const contact = email ? 'mailto:' + encodeURIComponent(email).replace(/%40/g, '@') : website;
    const preset = Object.hasOwn(buttonOptions, draft.ctaTarget) ? buttonOptions[draft.ctaTarget] : null;
    const buttonUrl = draft.ctaTarget === 'custom' ? newsletterImageUrl(draft.ctaUrl) || contact : preset?.url || contact;
    const buttonText = draft.ctaLabel || preset?.label || (draft.ctaTarget === 'custom' ? 'Learn More' :
      'Contact Human Advisor');
    const edition = escape(draft.edition || 'Business financing update');
    const picture = (value, alt, fullWidth = false) => {
      const src = newsletterImageUrl(value);
      const width = fullWidth ? 600 : 552;
      const spacing = fullWidth ? 'margin:0' : 'margin:0 0 14px;border-radius:8px';
      return src ? `<img src="${escape(src)}" alt="${escape(alt)}" width="${width}" style="display:block;width:100%;max-width:${width}px;height:auto;border:0;${spacing}">` : '';
    };
    const button = `<a class="vfc-button" href="${escape(buttonUrl)}" style="display:inline-block;padding:13px 17px;background:#222;color:#fff;border-radius:5px;text-decoration:none;overflow-wrap:anywhere">${escape(buttonText)}</a>`;
    const footer = `<tr><td class="vfc-inset" style="background:#e9e9e9;padding:16px 24px;font-size:12px;line-height:1.5">
      <strong>${escape(sender)}</strong>${email ? `<br><a href="${escape(contact)}" style="color:#222">${escape(email)}</a>` : ''}
      <br><a href="${website}" style="color:#222">vancouverfinancecompany.com</a><br>Unit 306, 15300 54A Ave, Surrey, BC V3S 5J9
      <p style="margin:8px 0 0">All approvals are subject to lender discretion and due diligence.</p>
      <p style="margin:12px 0 0">${unsubscribe ? `<a href="${escape(unsubscribe)}" style="color:#222;text-decoration:underline">Unsubscribe from VFC newsletters</a>` : '<span style="color:#555">Unsubscribe from VFC newsletters</span>'}</p>
    </td></tr>`;
    const layout = newsletterLayout(draft.layout);
    if (layout !== 'classic') {
      const header = `<p style="margin:0;font-size:13px;letter-spacing:.065em;line-height:1.4;text-transform:uppercase;font-weight:bold">${escape(sender)}</p>
        ${broker ? `<p style="margin:4px 0 0;font-size:12px">${company}</p>` : ''}`;
      return renderDesignedNewsletter(draft, layout, header, picture, footer, button);
    }
    const section = (title, body, image) => title || body || image ? `
      <tr><td style="padding:18px 24px;border-top:1px solid #ddd">
        ${picture(image, title || 'Business financing resource')}
        ${title ? `<h2 style="font:normal 24px Georgia,serif;margin:0 0 7px">${escape(title)}</h2>` : ''}
        ${renderBody(body)}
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
          <tr><td style="padding:22px 24px;line-height:1.65;background:#f3f5f7">${picture(draft.heroImage, draft.heroAlt || '')}${renderBody(draft.intro)}</td></tr>
          ${section(draft.firstTitle, draft.firstBody, draft.firstImage)}
          ${section(draft.secondTitle, draft.secondBody, draft.secondImage)}
          <tr><td style="padding:8px 24px 24px">
            ${button}
          </td></tr>
          ${footer}
        </table>
      </body></html>`;
  }
