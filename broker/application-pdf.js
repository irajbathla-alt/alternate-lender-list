window.downloadVFCApplication = function (application) {
  if (!window.jspdf) throw Error('PDF engine unavailable');
  const doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'letter' });
  const left = 54;
  const valueColumn = 320;
  const contentWidth = 504;
  const footer = application.id + ' | DRAFT - UNSIGNED';
  const consent = "Each person signing below declares that all information provided in this Business Financing Application is true, accurate, and complete. I/We authorize Vancouver Finance Company Inc., its affiliated companies, partner lenders, funding providers, Authorized Agents, and designated representatives — including, but not limited to, DUCA Financial Credit Union, Merchant Growth, Sheaves Capital, KM Capital, Canacap Funding, Journey Capital, Driven, iCapital, Vancity, and Xuper Funding — to obtain, verify, exchange, and disclose personal, business, financial, banking, and credit information as reasonably required to assess, arrange, obtain, or service financing or other financial products on my/our behalf. I/We authorize Vancouver Finance Company Inc. and its designated representatives to obtain credit bureau reports and, where reasonably required in connection with my/our financing request, additional credit reports or credit-monitoring information for up to 12 months from the date of this consent. I/We also consent to being contacted by Vancouver Finance Company Inc. by email, telephone, text message, or other electronic means regarding my/our application, financing opportunities, products, services, renewals, updates, and related financial information. Marketing consent may be withdrawn at any time, subject to communications otherwise permitted or required by law. I/We agree that an electronic or photocopied version of this consent shall have the same validity as the original. I/We consent to the collection, use, and disclosure of my/our personal and business information in accordance with Vancouver Finance Company Inc.’s Privacy & Consent Policy, available at: https://www.vancouverfinancecompany.com/privacy-and-consent.html";
  let y;
  let section;

  function text(value, x, baseline, family = 'helvetica', style = 'normal', size = 10, options = {}) {
    doc.setFont(family, style);
    doc.setFontSize(size);
    doc.setTextColor(41, 41, 41);
    doc.text(value, x, baseline, options);
  }

  function startPage(title, { first = false, centered = false } = {}) {
    if (!first) doc.addPage();
    section = { title, centered };
    text('Vancouver Finance Company Inc.', 306, 42, 'times', 'normal', 20, { align: 'center' });
    text('Small Business Financing', 306, 60, 'times', 'normal', 12, { align: 'center' });
    text(title, centered ? 306 : left, 144, 'times', 'normal', centered ? 13 : 23,
      centered ? { align: 'center' } : {});
    text(footer, left, 760, 'helvetica', 'normal', 7);
    y = 170;
  }

  function reserve(height) {
    if (y + height <= 732) return;
    const title = section.title.replace(/ \(continued\)$/, '');
    startPage(title + ' (continued)', { centered: section.centered });
  }

  function lines(value, size, width) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    return doc.splitTextToSize(String(value == null || value === '' ? 'Not provided' : value), width);
  }

  function field(label, value) {
    const wrapped = lines(value, 9.4, 230);
    reserve(Math.min(wrapped.length * 14 + 7, 70));
    text(label, left, y, 'helvetica', 'bold', 10.1);
    for (const line of wrapped) {
      reserve(14);
      text(line, valueColumn, y, 'helvetica', 'normal', 9.4);
      y += 14;
    }
    y += 7;
  }

  function heading(title) {
    reserve(42);
    y += 10;
    text(title, left, y, 'times', 'normal', 16);
    y += 24;
  }

  const revenue = application.revenue == null || application.revenue === ''
    ? null : 'CAD $' + Number(application.revenue).toLocaleString('en-CA');
  startPage('Business Information', { first: true });
  for (const [label, value] of [
    ['Legal Business Name', application.business],
    ['Nature of Business', application.nature],
    ['Number of Employees', application.employees],
    ['Annual Revenue (Last 12 Months)', revenue],
    ['Business Address', application.businessAddress],
    ['Business Registration Year', application.registrationYear],
    ['Business Bank Account', application.bank],
  ]) field(label, value);

  heading('Business Owner Information');
  for (const [label, value] of [
    ['Full Legal Name', application.name],
    ['Date of Birth', application.dob],
    ['Phone Number', application.phone],
    ['Email Address', application.email],
    ['Residential Address', application.ownerAddress],
  ]) field(label, value);

  heading('Broker Partner Information');
  for (const [label, value] of [
    ['Broker Name', application.brokerName],
    ['Broker ID', application.brokerId],
    ['Broker Email', application.brokerEmail],
    ['Broker Phone', application.brokerPhone],
  ]) field(label, value);

  startPage('Credit Check & Consent Authorization', { centered: true });
  const consentLines = lines(consent, 8, contentWidth);
  for (let i = 0; i < consentLines.length; i++) {
    reserve(11);
    const line = consentLines[i];
    const words = line.split(' ');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const space = doc.getTextWidth(' ');
    const total = words.reduce((width, word) => width + doc.getTextWidth(word), 0);
    const gap = words.length > 1 ? (contentWidth - total) / (words.length - 1) : 0;
    if (i < consentLines.length - 1 && words.length > 1 && gap >= space && gap <= space * 1.65) {
      let x = left;
      for (const word of words) {
        text(word, x, y, 'helvetica', 'normal', 8);
        x += doc.getTextWidth(word) + gap;
      }
    } else {
      text(line, left, y, 'helvetica', 'normal', 8);
    }
    y += 11;
  }

  reserve(100);
  y += 22;
  text('Signatory:', left, y, 'helvetica', 'bold', 9);
  doc.setDrawColor(102);
  doc.setLineWidth(0.6);
  doc.line(145, y, 300, y);
  y += 17;
  text('Name:', left, y, 'helvetica', 'bold', 9);
  const signerLines = lines(application.name, 9, 400);
  for (const line of signerLines) {
    text(line, 145, y, 'helvetica', 'normal', 9);
    y += 11;
  }
  y += 6;
  text('Date (UTC):', left, y, 'helvetica', 'bold', 9);
  text('Pending signature', 145, y, 'helvetica', 'normal', 9);
  doc.save(application.id + '-Unsigned-Application.pdf');
};
