  const company = 'Vancouver Finance Company Inc.';
  const website = 'https://vancouverfinancecompany.com/';
  const companyEmail = 'info@vancouverfinancecompany.com';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const paragraphs = value => escape(value).replace(/\r?\n/g, '<br>');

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

export function renderNewsletter(draft, broker, unsubscribe = "") {
    const sender = broker?.name || company;
    const email = broker?.email || companyEmail;
    const contact = email ? 'mailto:' + encodeURIComponent(email).replace(/%40/g, '@') : website;
    const preset = Object.hasOwn(buttonOptions, draft.ctaTarget) ? buttonOptions[draft.ctaTarget] : null;
    const buttonUrl = draft.ctaTarget === 'custom' ? newsletterImageUrl(draft.ctaUrl) || contact : preset?.url || contact;
    const buttonText = draft.ctaLabel || preset?.label || (draft.ctaTarget === 'custom' ? 'Learn More' :
      broker && email ? 'Contact ' + sender : 'Contact Vancouver Finance Company');
    const edition = escape(draft.edition || 'Business financing update');
    const picture = (value, alt) => {
      const src = newsletterImageUrl(value);
      return src ? `<img src="${escape(src)}" alt="${escape(alt)}" width="552" style="display:block;width:100%;max-width:552px;height:auto;border:0;margin:0 0 14px;border-radius:8px">` : '';
    };
    const section = (title, body, image) => title || body || image ? `
      <tr><td style="padding:18px 24px;border-top:1px solid #ddd">
        ${picture(image, title || 'Business financing resource')}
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
          <tr><td style="padding:22px 24px;line-height:1.65;background:#f3f5f7">${picture(draft.heroImage, draft.title)}${paragraphs(draft.intro)}</td></tr>
          ${section(draft.firstTitle, draft.firstBody, draft.firstImage)}
          ${section(draft.secondTitle, draft.secondBody, draft.secondImage)}
          <tr><td style="padding:8px 24px 24px">
            <a href="${escape(buttonUrl)}" style="display:inline-block;padding:12px 17px;background:#222;color:#fff;border-radius:5px;text-decoration:none">${escape(buttonText)}</a>
          </td></tr>
          <tr><td style="background:#e9e9e9;padding:16px 24px;font-size:12px;line-height:1.5">
            <strong>${escape(sender)}</strong>${email ? `<br><a href="${escape(contact)}" style="color:#222">${escape(email)}</a>` : ''}
            <br><a href="${website}" style="color:#222">vancouverfinancecompany.com</a><br>Unit 306, 15300 54A Ave, Surrey, BC V3S 5J9
            ${unsubscribe ? `<p style="margin:12px 0 0"><a href="${escape(unsubscribe)}" style="color:#222;text-decoration:underline">Unsubscribe from VFC newsletters</a></p>` : ""}
            <p style="margin:8px 0 0">All approvals are subject to lender discretion and due diligence.</p>
          </td></tr>
        </table>
      </body></html>`;
  }
