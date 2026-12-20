CREATE OR REPLACE FUNCTION public.vfc_broker_lender_directory()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
begin
 if (select auth.uid()) is null or not exists(select 1 from public.profiles where id=(select auth.uid()) and role='broker' and active and archived_at is null) then raise exception 'Active broker access required' using errcode='42501'; end if;
 return $catalog$
{
  "version": "2026-12-19.1",
  "lenders": [
    {
      "key": "arbutus",
      "name": "Arbutus Capital",
      "products": [
        "Equipment financing",
        "Commercial vehicle leasing"
      ],
      "tags": [
        "equipment"
      ],
      "amount": "$10,000–$500,000",
      "revenue": "No fixed minimum stated",
      "time": "No fixed minimum stated",
      "credit": "Personal guarantee focused",
      "summary": "Commercial equipment and vehicle leases in BC, AB, SK, MB and ON.",
      "criteria": [
        "Commercial equipment financing across most industries. Agriculture is reviewed case by case.",
        "Larger or weaker files may need property equity, a down payment or cross-collateral.",
        "DocuSign is generally available up to $100,000, with larger deals considered by exception."
      ],
      "docs": [
        "Signed commercial and personal credit applications",
        "Signed personal credit application and personal net worth statement for each personal co-lessee",
        "Deal write-up with the equipment and request details",
        "Truck or trailer: current registration for private sales, or NVIS / Certificate of Origin for new vehicles",
        "Financials, bank statements or proof of income if requested"
      ],
      "pricing": [
        "Standard pricing example uses a 10% end-of-term purchase option. Confirm current terms with the lender."
      ],
      "restrictions": [
        "Sale-leaseback requests receive additional review and generally need the original bill of sale and proof of payment. Registered equipment also requires current registration."
      ],
      "source": "Arbutus Capital lender correspondence, September–December 2026."
    },
    {
      "key": "bizcap",
      "name": "Bizcap Funding",
      "products": [
        "Line of Capital",
        "Revenue-based financing"
      ],
      "tags": [
        "loc",
        "advance",
        "working"
      ],
      "amount": "Confirm with Bizcap",
      "revenue": "Confirm with Bizcap",
      "time": "Confirm with Bizcap",
      "credit": "Confirm with Bizcap",
      "summary": "Business financing options include a reusable line of capital and revenue-based financing.",
      "criteria": [],
      "docs": [],
      "pricing": [],
      "restrictions": [],
      "source": "Bizcap partner materials supplied by VFC."
    },
    {
      "key": "elect",
      "name": "Elect Capital",
      "products": [
        "Unsecured business funding",
        "Revenue-based financing"
      ],
      "tags": [
        "working",
        "advance"
      ],
      "amount": "$10,000–$1,000,000",
      "revenue": "$15,000/mo standard",
      "time": "10 months",
      "credit": "500+",
      "summary": "Short-term working capital, including second through fifth position files.",
      "criteria": [
        "Revenue-generating operations for at least 10 months; all business structures accepted.",
        "Standard $15,000/month; transportation and contracting/construction $50,000/month, consistently for 8 months per submission guide.",
        "Up to 100% of average monthly revenue over last 6 months; 1st–5th position, target 2nd.",
        "Daily or weekly payments; maximum 12 months. Minimum described as “3 months (60 days)” in both guides — confirm exact duration.",
        "Soft credit inquiry at submission only; 51% ownership representation on final contracts.",
        "All 10 Canadian provinces; territories excluded.",
        "Renewal after 50% of total buyback repaid. Same-day underwriting/funding may be available before 3 p.m. ET; confirm timing."
      ],
      "docs": [
        "Completed merchant application",
        "3 months of business bank statements",
        "Contact and personal information of 51% majority owner"
      ],
      "pricing": [
        "Factor range 1.32–1.49; merchant arrangement fee 3%, subject to current confirmation."
      ],
      "restrictions": [
        "Transportation and construction have higher revenue thresholds. No territory coverage."
      ],
      "source": "Elect Capital Canadian Submission Requirements pp. 1–2; Offer Guidelines p. 1 (Nov. 2026)."
    },
    {
      "key": "icapital",
      "name": "iCapital",
      "products": [
        "Small business loans"
      ],
      "tags": [
        "working"
      ],
      "amount": "$5,000–$250,000",
      "revenue": "Over $10,000 each month",
      "time": "6 months of sales history",
      "credit": "Over 600 preferred",
      "summary": "Small business loans across Canada except Quebec.",
      "criteria": [
        "Available across Canada except Quebec.",
        "Sales must exceed $10,000 in each of six consecutive months. A credit score above 600 is preferred.",
        "A business may qualify for a top-up after repaying 50% of the loan."
      ],
      "docs": [
        "Complete and sign the application. Include email addresses, phone numbers and whether the business owner owns a home.",
        "Submit documents in PDF format. Bank statements must show the company name. Screenshots are not accepted."
      ],
      "pricing": [],
      "restrictions": [
        "Excluded industries include trucking, cannabis, staffing and construction.",
        "iCapital does not lend behind a competitor or pay off a competitor’s loan."
      ],
      "source": "iCapital Underwriting Guidelines (2026), page 1."
    },
    {
      "key": "journey",
      "name": "Journey Capital",
      "products": [
        "Business Term Loan",
        "Flex Funds Advance",
        "Business Line of Credit"
      ],
      "tags": [
        "term",
        "advance",
        "loc",
        "working"
      ],
      "amount": "$5,000–$500,000",
      "revenue": "$120,000/yr checklist",
      "time": "6 months",
      "credit": "550+",
      "summary": "Three product options with fixed or flexible repayment.",
      "criteria": [
        "At least 6 months in business and personal credit score 550+.",
        "Checklist requires $120,000 gross annual revenue; target customer page states $100,000. Use $120,000 as the conservative screening reference; confirm lower threshold with Admin.",
        "Guide lists 6–18 months overall, typically up to 100% of average monthly sales; funding in as fast as 24 hours, not guaranteed.",
        "At least 3 deposits per month; more than 5 NSFs in any month may be automatic decline.",
        "No bankruptcy, foreclosure, collection account or civil judgment in the last 2 years."
      ],
      "docs": [
        "Signed, dated application; audit trail for digital signature",
        "3 months of bank statements",
        "Void cheque and government-issued ID for funding",
        "Existing alternate lender balances: confirmation for 1–2; statements for 3+",
        "Over $150,000: accountant-prepared financials or 12 months of bank statements"
      ],
      "pricing": [],
      "restrictions": [
        "Financial services, mortgage lenders, property managers, travel agencies, ticket brokers, payroll companies, non-profits, pawn shops, farming, arms/ammunition dealers, new auto/boat dealers, motor home/camper dealers, adult entertainment/materials, gambling and escort services."
      ],
      "source": "Journey Capital Small Business Financing Application Checklist p. 1; Guide to Funding p. 2 (© 2025)."
    },
    {
      "key": "km",
      "name": "KM Capital",
      "products": [
        "Short-term business funding"
      ],
      "tags": [
        "working"
      ],
      "amount": "$5,000–$300,000",
      "revenue": "$10,000/mo standard",
      "time": "12 months",
      "credit": "450+ Equifax",
      "summary": "Position-based short-term financing with detailed cash-flow requirements.",
      "criteria": [
        "Normally 1 year in operation; 6 months may be considered for serial entrepreneurs with successful ventures.",
        "General businesses $10,000/month; construction $100,000/month; trucking $500,000/month.",
        "Average daily closing balance at least $400; at least 5 deposits/month (8 construction/trucking).",
        "Up to 3 NSFs/month and 9 negative days or fewer in past 3 months.",
        "Terms: first position up to 6 months; 2nd–4th up to 5 months; fifth up to 3 months. Guide labels “5th position & above” on p. 2 but caps funding at 5th on p. 4; confirm before proceeding.",
        "Fifth position requires strong daily balances, minimal overdraft use and no NSFs on other lenders.",
        "Daily/weekly debits at underwriter discretion; final approvals by 4 p.m. EST for stated same-day funding policy."
      ],
      "docs": [
        "Confirm initial submission package with VFC Admin; guide does not specify a complete document list.",
        "Proof of repayment for business debts in collections, if applicable."
      ],
      "pricing": [
        "Factor 1.37–1.50; processing fee minimum $349, otherwise 4% of loan amount (guide wording).",
        "Early repayment discounts: 15% off borrowing cost within 30 days; 10% within 60 days."
      ],
      "restrictions": [
        "Cash withdrawals above 20% of net revenue may cause decline on first funding; restaurants/retail up to 30%.",
        "Common declines: excessive NSFs, defaults, leverage, low credit, low revenue/deposits, heavy overdraft/LOC use, no employees, invalid address, owner-operator or suspicious bank activity.",
        "Typically ineligible: banks, credit unions, mortgage lenders, non-bank finance, money services, bail bonds, factoring/purchase-order finance, debt/tax reduction, credit repair, payment processing, collections/debt buyers, churches and securities/commodities dealers or brokers."
      ],
      "source": "KM Capital Funding Guidelines 2025, pp. 2–5."
    },
    {
      "key": "merchant",
      "name": "Merchant Growth",
      "products": [
        "Business financing (product type not specified in guide)"
      ],
      "tags": [
        "working"
      ],
      "amount": "Up to $800,000",
      "revenue": "$10,000/mo typical",
      "time": "6 months*",
      "credit": "600+ ideal",
      "summary": "Established businesses with regular deposits; selected exceptions considered.",
      "criteria": [
        "Guide asks for more than 6 months of operations, with explanatory minimum of at least 6 months; confirm exact boundary.",
        "$10,000 monthly revenue typical; at least $5,000 may be considered as an alternative.",
        "4–5 or more deposits per month preferred; fewer deposits reviewed case by case.",
        "600+ ideal credit; 500+ may be reviewed case by case without guarantee."
      ],
      "docs": [
        "Initial document list is not specified in the supplied referral guide; confirm with VFC Admin."
      ],
      "pricing": [],
      "restrictions": [
        "Travel agencies, property brokerages, financial services, agriculture, gas stations, small mall kiosks and owner-operator trucking are listed as ineligible."
      ],
      "source": "Merchant Growth Partner Referral Guide, visual decision tree pp. 1–2 (undated)."
    },
    {
      "key": "sheaves",
      "name": "Sheaves Capital",
      "products": [
        "Business advance / additional capital"
      ],
      "tags": [
        "working",
        "advance"
      ],
      "amount": "Not specified",
      "revenue": "$20,000/mo typical",
      "time": "6 months",
      "credit": "500+ first position",
      "summary": "Flexible position review and cash-flow-based assessment.",
      "criteria": [
        "Typically minimum average $20,000/month over most recent 3 months.",
        "Minimum 6 months; younger businesses may be reviewed with strong statements.",
        "First position minimum score 500; lower may be considered for subsequent positions based on payment history.",
        "No stated position limit where cash flow supports it; recently funded businesses welcomed.",
        "Additional capital after 60% of original advance paid down.",
        "Quebec accepted with some term restrictions. Offers and funding within hours may be possible; not guaranteed."
      ],
      "docs": [
        "Completed application",
        "3 most recent bank statements"
      ],
      "pricing": [],
      "restrictions": [
        "Industry restrictions and funding range not provided; confirm with Admin."
      ],
      "source": "Sheaves Capital partnership email (Apr. 24, 2026), p. 1."
    },
    {
      "key": "xuper",
      "name": "Xuper Funding",
      "products": [
        "Merchant Cash Advance (MCA) / RBF"
      ],
      "tags": [
        "working",
        "advance"
      ],
      "amount": "$4,000–$250,000",
      "revenue": "$15,000/mo standard",
      "time": "6 months",
      "credit": "550+ FICO",
      "summary": "MCA only, daily or weekly payments, multiple positions considered.",
      "criteria": [
        "A/B paper; up to $750,000 total exposure for strong merchants, $250,000 per deal.",
        "Minimum $15,000/month, at least 7 monthly deposits, FICO 550+, 51% ownership, 6 months in business.",
        "Fewer than 5 monthly overdrafts/NSFs; no judgments, collections, bankruptcies or felony records per guide.",
        "Maximum term 52 weeks; daily/weekly remittances. First, second, third or higher positions case by case.",
        "Renewal at 50% paid-in; additional advance after at least one month. Early payoff discounts available; confirm specifics.",
        "Decisions within 24 hours or faster on urgent files per guide; not guaranteed. Canada and US."
      ],
      "docs": [
        "Completed MCA application",
        "3 months of bank statements"
      ],
      "pricing": [],
      "restrictions": [
        "Restricted industries: construction/contractors/developers, consulting, trucking/logistics/transportation/limo. Guide gives $50,000+ monthly generally plus separate constant-sales figures: construction 400k, consulting 100k, trucking 40k (period not clearly stated); trucking credit minimum 600. Confirm thresholds with Admin.",
        "Prohibited: attorneys/law offices, modeling, money laundering, mortgage modification, non-profits, pawn/payday, political groups, prepaid phone cards, seminars, software downloads/subscriptions, telemarketing, ticket brokers, credit/risk, investment/insurance, adult entertainment, bail bonds, brokers, cashing services, CBD, collections, credit repair, crypto, debt consolidation, drug paraphernalia, firearms, finance, free trials, gambling, grants, illegal activities and kiosks.",
        "No line of credit; lender confirmed MCA/RBF only."
      ],
      "source": "Xuper Funding ISO partnership email Aug. 3, 2026, pp. 1–3."
    }
  ]
}
$catalog$::jsonb;
end $function$;
