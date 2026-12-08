(() => {
const template={"fields":[[0,59.29,137.88,313.8,155.88,"Name",null],[0,320.84,137.88,392.84,155.88,"Date of birth yyyymmdd",null],[0,446.48,137.88,547.28,155.88,"Social Insurance Number",null],[0,59.72,170.52,179.28,188.52,"Primary Financial Institution",null],[0,185.88,170.52,271.01,188.52,"Relationship Number",null],[0,320.72,170.52,399.92,188.52,"HomeCell Phone",null],[0,446.87,170.52,526.07,188.52,"Business Phone",null],[0,137.46,208.59,148.26,219.39,"Residence Status","Owner"],[0,181.85,208.58,192.65,219.39,"Residence Status","Renter"],[0,229.13,208.59,239.93,219.39,"Residence Status","Other"],[0,266.46,206.59,360.12,223.15,"Other Residence Status",null],[0,446.92,206.69,470.87,223.25,"Years at Address",null],[0,498.74,206.74,522.68,223.3,"Months at Address",null],[0,135.49,224.1,179.73,239.94,"Apt  Unit Number",null],[0,247.49,223.94,556.61,239.78,"Street Address",null],[0,108.06,241.23,314.13,256.35,"City  Town",null],[0,359.01,241.2,440.28,256.32,"Province",null],[0,497.18,241.2,557.16,256.32,"Postal Code",null],[0,55.39,274.28,556.8,289.4,"Previous Address",null],[0,126.65,307.2,440.16,322.56,"Employer Name",null],[0,151.69,323.64,440.16,339.12,"Current Position  Title",null],[0,446.86,322.51,470.81,339.07,"Years at Employer",null],[0,508.83,322.59,532.77,339.15,"Months at Employer",null],[0,126.22,356.88,440.16,372.12,"Previous Employer Name",null],[0,118.3,373.2,440.16,388.68,"Position  Title",null],[0,446.86,372.12,470.81,388.68,"Years at Previous Employer",null],[0,508.83,372.04,532.77,388.6,"Months at Previous Employer",null],[0,121.4,408.6,132.2,419.4,"Marital Status","Single"],[0,165.79,408.6,176.59,419.4,"Marital Status","Married"],[0,216.07,408.6,226.87,419.4,"Marital Status","Sep#20Div"],[0,488.31,406.44,512.07,423.12,"Number of Dependents",null],[0,59.77,437.76,313.8,455.76,"Spouse Name",null],[0,320.73,437.76,392.73,455.76,"Date of Birth yyyymmdd",null],[0,446.73,437.76,547.53,455.76,"Social Insurance Number_2",null],[0,59.24,470.4,313.8,488.4,"Spouse Employer Name",null],[0,320.84,470.4,400.04,488.4,"Business Telephone",null],[0,446.01,471.88,469.96,488.44,"Spouse Years at Employer",null],[0,507.98,471.88,531.92,488.44,"Spouse Months at Employer",null],[0,54.96,582.48,179.4,599.16,"Type Salary or wages Spousal salary or wages Other incomeRow1",null],[0,180.96,582.48,305.28,599.16,"Monthly AmountRow1",null],[0,306.84,582.48,431.28,599.16,"Type Rent  Heat  Hydro  Other eg alimony tax installmentsRow1",null],[0,432.84,582.48,557.16,599.16,"Monthly AmountRow1_2",null],[0,54.96,600.24,179.4,616.8,"Type Salary or wages Spousal salary or wages Other incomeRow2",null],[0,180.96,600.24,305.28,616.8,"Monthly AmountRow2",null],[0,306.84,600.24,431.28,616.8,"Type Rent  Heat  Hydro  Other eg alimony tax installmentsRow2",null],[0,432.84,600.24,557.16,616.8,"Monthly AmountRow2_2",null],[0,54.96,617.88,179.4,634.56,"Type Salary or wages Spousal salary or wages Other incomeRow3",null],[0,180.96,617.88,305.28,634.56,"Monthly AmountRow3",null],[0,306.84,617.88,431.28,634.56,"Type Rent  Heat  Hydro  Other eg alimony tax installmentsRow3",null],[0,432.84,617.88,557.16,634.56,"Monthly AmountRow3_2",null],[0,54.96,635.64,179.4,652.2,"Type Salary or wages Spousal salary or wages Other incomeRow4",null],[0,180.96,635.64,305.28,652.2,"Monthly AmountRow4",null],[0,306.84,635.64,431.28,652.2,"Type Rent  Heat  Hydro  Other eg alimony tax installmentsRow4",null],[0,432.84,635.64,557.16,652.2,"Monthly AmountRow4_2",null],[0,54.96,653.28,179.4,669.96,"Type Salary or wages Spousal salary or wages Other incomeRow5",null],[0,180.96,653.28,305.28,669.96,"Monthly AmountRow5",null],[0,306.84,653.28,431.28,669.96,"Type Rent  Heat  Hydro  Other eg alimony tax installmentsRow5",null],[0,432.84,653.28,557.16,669.96,"Monthly AmountRow5_2",null],[0,54.96,671.04,179.4,687.6,"Type Salary or wages Spousal salary or wages Other incomeRow6",null],[0,180.96,671.04,305.28,687.6,"Monthly AmountRow6",null],[0,306.84,671.04,431.28,687.6,"Type Rent  Heat  Hydro  Other eg alimony tax installmentsRow6",null],[0,432.84,671.04,557.16,687.6,"Monthly AmountRow6_2",null],[0,54.96,688.68,179.4,705.36,"Type Salary or wages Spousal salary or wages Other incomeRow7",null],[0,180.96,688.68,305.28,705.36,"Monthly AmountRow7",null],[0,306.84,688.68,431.28,705.36,"Type Rent  Heat  Hydro  Other eg alimony tax installmentsRow7",null],[0,432.84,688.68,557.16,705.36,"Monthly AmountRow7_2",null],[0,54.96,706.44,179.4,723,"Type Salary or wages Spousal salary or wages Other incomeRow8",null],[0,180.96,706.44,305.28,723,"Monthly AmountRow8",null],[0,306.84,706.44,431.28,723,"Type Rent  Heat  Hydro  Other eg alimony tax installmentsRow8",null],[0,432.84,706.44,557.16,723,"Monthly AmountRow8_2",null],[1,180.72,124.56,260.16,141.12,"Current ValueCash Accounts",null],[1,181.08,142.52,259.8,159.08,"Current ValueTerm DepositsGICs",null],[1,180.72,173.76,260.16,190.32,"Current ValueStocksBondsMutual Funds",null],[1,180.72,191.52,260.16,208.08,"Current ValueRegistered Funds",null],[1,180.72,209.16,260.16,225.72,"Current ValueTFSA Funds",null],[1,180.72,226.8,260.16,243.48,"Current ValueAutomobile make  year",null],[1,180.96,253.8,259.92,270.36,"Current ValueCanadian real estate refer to Section 4",null],[1,54.96,288.12,179.16,304.56,"Other Asset",null],[1,180.72,288.12,260.16,304.56,"Other Asset Value",null],[1,54.96,305.64,179.16,322.32,"Other Asset2",null],[1,180.72,305.64,260.16,322.32,"Other Asset Value2",null],[1,54.96,323.4,179.16,339.96,"Other Asset3",null],[1,180.72,323.4,260.16,339.96,"Other Asset Value3",null],[1,54.96,341.04,179.16,357.72,"Other Asset4",null],[1,180.72,341.04,260.16,357.72,"Other Asset Value4",null],[1,349.75,124.48,408.6,141.04,"LOC Limit",null],[1,410.28,124.56,489.72,141.12,"Current BalanceLines of credit limit",null],[1,491.28,124.56,557.16,141.12,"Monthly PaymentsLines of credit limit",null],[1,285.53,156.11,408.46,172.67,"Mortage Secured LOC Limit",null],[1,410.64,156.09,489.36,172.65,"Current BalanceMortgage secured Lines of credit limit",null],[1,491.39,156.09,557.13,172.65,"Monthly PaymentsMortgage secured Lines of credit limit",null],[1,341,173.85,408.35,190.41,"Credit Card Limit",null],[1,410.28,173.76,489.72,190.32,"Current BalanceCredit cards limit",null],[1,491.28,173.76,557.16,190.32,"Monthly PaymentsCredit cards limit",null],[1,341.11,191.52,408.46,208.08,"Credit Card Limit_2",null],[1,410.28,191.52,489.72,208.08,"Current BalanceCredit cards limit_2",null],[1,491.28,191.52,557.16,208.08,"Monthly PaymentsCredit cards limit_2",null],[1,410.28,209.16,489.72,225.72,"Current BalancePersonal loans",null],[1,491.28,209.16,557.16,225.72,"Monthly PaymentsPersonal loans",null],[1,410.28,226.92,489.72,243.48,"Current BalanceAuto loans  leases",null],[1,491.28,226.92,557.16,243.48,"Monthly PaymentsAuto loans  leases",null],[1,410.52,253.8,489.48,270.36,"Current BalanceMortgage on Canadian real estate refer to Section 4",null],[1,491.52,253.8,556.92,270.36,"Monthly PaymentsMortgage on Canadian real estate refer to Section 4",null],[1,261.72,288.12,408.72,304.56,"Other Liability",null],[1,410.28,288.12,489.72,304.56,"Other Liability Balance",null],[1,491.28,288.12,557.16,304.56,"Other Liability Payments",null],[1,261.72,305.64,408.72,322.32,"Other Liability2",null],[1,410.28,305.64,489.72,322.32,"Other Liability Balance2",null],[1,491.28,305.64,557.16,322.32,"Other Liability Payments2",null],[1,261.72,323.4,408.72,339.96,"Other Liability3",null],[1,410.28,323.4,489.72,339.96,"Other Liability Balance3",null],[1,491.28,323.4,557.16,339.96,"Other Liability Payments3",null],[1,261.72,341.04,408.72,357.72,"Other Liability4",null],[1,410.28,341.04,489.72,357.72,"Other Liability Balance4",null],[1,491.28,341.04,557.16,357.72,"Other Liability Payments4",null],[1,180.72,358.8,260.16,375.36,"TotalAssets",null],[1,410.28,358.8,489.72,375.36,"TotalLiabilities",null],[1,491.33,358.76,557.19,375.32,"TotalPayments",null],[1,490.14,376.48,557.79,393.05,"Net Worth",null],[1,172.68,442.08,268.56,493.68,"Property AAddress",null],[1,271.44,442.08,367.56,493.68,"Property BAddress",null],[1,370.44,442.08,462.36,493.68,"Property CAddress",null],[1,465.24,442.08,556.8,493.68,"Property DAddress",null],[1,172.08,494.88,269.16,511.44,"Property AProperty type",null],[1,270.84,494.88,368.16,511.44,"Property BProperty type",null],[1,369.84,494.88,462.96,511.44,"Property CProperty type",null],[1,464.64,494.88,557.4,511.44,"Property DProperty type",null],[1,172.08,512.64,269.16,529.2,"Property ARegistered Owners",null],[1,270.84,512.64,368.16,529.2,"Property BRegistered Owners",null],[1,369.84,512.64,462.96,529.2,"Property CRegistered Owners",null],[1,464.64,512.64,557.4,529.2,"Property DRegistered Owners",null],[1,172.08,530.4,259.92,547.2,"Property APercent ownership",null],[1,270.84,530.4,358.68,547.2,"Property BPercent ownership",null],[1,369.84,530.4,454.08,547.2,"Property CPercent ownership",null],[1,464.64,530.4,548.16,547.2,"Property DPercent ownership",null],[1,172.08,548.4,269.16,565.2,"Property ABeneficial Owners",null],[1,270.84,548.4,368.16,565.2,"Property BBeneficial Owners",null],[1,369.84,548.4,462.96,565.2,"Property CBeneficial Owners",null],[1,464.64,548.4,557.4,565.2,"Property DBeneficial Owners",null],[1,172.08,566.4,269.16,583.2,"Property APresent market value",null],[1,270.84,566.4,368.16,583.2,"Property BPresent market value",null],[1,369.84,566.4,462.96,583.2,"Property CPresent market value",null],[1,464.64,566.4,557.4,583.2,"Property DPresent market value",null],[1,172.08,584.4,269.16,601.2,"Property AMortgage holder bank",null],[1,270.84,584.4,368.16,601.2,"Property BMortgage holder bank",null],[1,369.84,584.4,462.96,601.2,"Property CMortgage holder bank",null],[1,464.64,584.4,557.4,601.2,"Property DMortgage holder bank",null],[1,172.08,602.4,269.16,619.2,"Property AMortgage balance",null],[1,270.84,602.4,368.16,619.2,"Property BMortgage balance",null],[1,369.84,602.4,462.96,619.2,"Property CMortgage balance",null],[1,464.64,602.4,557.4,619.2,"Property DMortgage balance",null],[1,172.08,620.4,269.16,637.2,"Property AMortgage payment",null],[1,270.84,620.4,368.16,637.2,"Property BMortgage payment",null],[1,369.84,620.4,462.96,637.2,"Property CMortgage payment",null],[1,464.64,620.4,557.4,637.2,"Property DMortgage payment",null],[1,172.08,638.4,269.16,655.2,"Property AProperty Taxes",null],[1,270.84,638.4,368.16,655.2,"Property BProperty Taxes",null],[1,369.84,638.4,462.96,655.2,"Property CProperty Taxes",null],[1,464.64,638.4,557.4,655.2,"Property DProperty Taxes",null],[1,172.08,656.4,269.16,673.2,"Property AStrata Fees",null],[1,270.84,656.4,368.16,673.2,"Property BStrata Fees",null],[1,369.84,656.4,462.96,673.2,"Property CStrata Fees",null],[1,464.64,656.4,557.4,673.2,"Property DStrata Fees",null],[1,172.08,674.4,269.16,691.2,"Property ARental income",null],[1,270.84,674.4,368.16,691.2,"Property BRental income",null],[1,369.84,674.4,462.96,691.2,"Property CRental income",null],[1,464.64,674.4,557.4,691.2,"Property DRental income",null],[2,406.04,82.91,420.43,97.31,"Bankruptcy","No"],[2,365.45,82.91,379.85,97.31,"Bankruptcy","Yes"],[2,453.36,98.32,525.36,116.32,"Bankruptcy Date",null],[2,365.4,118.47,379.8,132.87,"Income Tax","Yes"],[2,405.98,118.47,420.38,132.87,"Income Tax","No"],[2,453.42,133.44,556.39,151.44,"Income Tax Owed",null],[2,365.73,152.84,380.13,167.24,"Claims Suits","Yes"],[2,406.31,152.84,420.71,167.24,"Claims Suits","No"],[2,365.56,183.92,379.96,198.32,"Property Taxes","Yes"],[2,406.14,183.92,420.54,198.32,"Property Taxes","No"],[2,454.11,197.04,557.07,215.04,"Property Taxes Deferred",null],[2,366.09,216.65,380.49,231.05,"Repossession","Yes"],[2,406.67,216.65,421.07,231.05,"Repossession","No"],[2,454.46,231.75,526.46,249.75,"Repossession Date",null],[2,365.73,253.31,380.13,267.71,"Liabilities","Yes"],[2,406.31,253.31,420.71,267.71,"Liabilities","No"]]};
const consent="I certify that this statement is true, correct, and complete. I agree to sign it electronically.\n\nEach person signing below declares that all information provided in this Business Financing Application is true, accurate, and complete.\nI/We authorize Vancouver Finance Company Inc., its affiliated companies, partner lenders, funding providers, Authorized Agents, and designated representatives — including, but not limited to, Merchant Growth, Sheaves Capital, KM Capital, Canacap Funding, Journey Capital, iCapital, Vancity, and Xuper Funding — to obtain, verify, exchange, and disclose personal, business, financial, banking, and credit information as reasonably required to assess, arrange, obtain, or service financing or other financial products on my/our behalf.\nI/We authorize Vancouver Finance Company Inc. and its designated representatives to obtain credit bureau reports and, where reasonably required in connection with my/our financing request, additional credit reports or credit-monitoring information for up to 12 months from the date of this consent. I/We also consent to being contacted by Vancouver Finance Company Inc. by email, telephone, text message, or other electronic means regarding my/our application, financing opportunities, products, services, renewals, updates, and related financial information. Marketing consent may be withdrawn at any time, subject to communications otherwise permitted or required by law. I/We agree that an electronic or photocopied version of this consent shall have the same validity as the original.\nI/We acknowledge and authorize Vancouver Finance Company Inc. to use the information and documents provided for AI-assisted financial assessment and the development, testing, and improvement of its artificial intelligence models using appropriately anonymized information, subject to applicable privacy laws and data protection safeguards.\nI/We consent to the collection, use, and disclosure of my/our personal and business information in accordance with Vancouver Finance Company Inc.’s Privacy & Consent Policy, available at https://vancouverfinancecompany.com/privacy-and-consent";
const oldFields=['Name',null,'Date of birth yyyymmdd','HomeCell Phone','Street Address',null,'Years at Address','Previous Address','Employer Name','Current Position  Title','Years at Employer','Previous Employer Name','Primary Financial Institution','Number of Dependents','Monthly AmountRow1','Monthly AmountRow3','Monthly AmountRow1_2','Monthly AmountRow2_2','Current ValueCash Accounts','Current ValueStocksBondsMutual Funds','Current ValueAutomobile make  year','Current ValueCanadian real estate refer to Section 4','Other Asset Value','TotalAssets','Current BalanceCredit cards limit','Current BalanceLines of credit limit','Current BalancePersonal loans','Current BalanceAuto loans  leases','Current BalanceMortgage on Canadian real estate refer to Section 4','Other Liability Balance','TotalLiabilities','TotalPayments','Net Worth','Property AAddress','Property APresent market value','Property AMortgage payment','Property BAddress','Property BPresent market value','Property BMortgage payment','Bankruptcy Date','Income Tax Owed',null,'Property Taxes Deferred','Repossession Date',null,null];
function valuesForTemplate(values){
 if(values?.length===template.fields.length)return values;
 const byName=new Map(oldFields.flatMap((name,index)=>name?[[name,values?.[index]||'']]:[]));
 return template.fields.map(field=>byName.get(field[5])||'');
}
 function labelFor(index){
  const [, , , , ,name,choice]=template.fields[index];
  if(choice)return name+' - '+(choice==='Sep#20Div'?'Separated or Divorced':choice);
  const incomeRow=index>=38&&index<70?Math.floor((index-38)/4)+1:null;
  if(incomeRow)return ['Income Type','Monthly Income','Expense Type','Monthly Expense'][(index-38)%4]+' - Row '+incomeRow;
  return name.replace(/^Current Value(?=\S)/,'Current Value - ')
   .replace(/^Current Balance(?=\S)/,'Current Balance - ')
   .replace(/^Monthly Payments(?=\S)/,'Monthly Payments - ')
   .replace(/^(Property [A-D])(?=\S)/,'$1 - ')
   .replace(/^(Total)(Assets|Liabilities|Payments)$/,'$1 $2')
   .replace(/HomeCell/,'Home / Cell').replace(/yyyymmdd/gi,' (YYYY-MM-DD)')
   .replace(/_2$/,' - 2')
   .replace(/([a-z])([A-Z])/g,'$1 $2')
   .replace(/(\D)([2-9])$/,'$1 $2')
   .replace(/ {2,}/g,' ');
 }
function mount(container,values){
 const initial=valuesForTemplate(values).map(v=>String(v||'')),controls=new Map(),generated=new Map(),moneyInputs=new Map(); const parts=[13,14,15,16,17].map(i=>initial[i].trim()).filter(Boolean);if(parts.join(', ').length<=180){initial[14]=parts.join(', ');[13,15,16,17].forEach(i=>initial[i]='');}
 const create=(tag,cls,txt)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(txt!==undefined)node.textContent=txt;return node;};
 const range=(a,b)=>Array.from({length:b-a},(_,i)=>a+i);
 const populated=ids=>ids.some(i=>initial[i].trim());
 function section(title,description){const el=create('fieldset','pnw-section');el.append(create('legend','',title));if(description)el.append(create('p','pnw-help',description));container.append(el);return el;}
 function grid(parent,columns=2){const g=create('div','pnw-grid pnw-cols-'+columns);parent.append(g);return g;}
 function field(parent,i,title,opts={}){if(controls.has(i))throw Error('Duplicate PNW control '+i);const row=create('label','pnw-field'+(opts.full?' pnw-full':'')),cap=create('span','',title||labelFor(i)),input=create('input');input.type='text';input.maxLength=180;input.value=initial[i];input.autocomplete='off';input.required=i===0;if(opts.money){input.inputMode='decimal';moneyInputs.set(i,input);}if(opts.placeholder)input.placeholder=opts.placeholder;controls.set(i,()=>input.value);row.append(cap,input);parent.append(row);return input;}
 function details(parent,title,ids=[]){const d=create('details','pnw-extra');d.open=populated(ids);d.append(create('summary','',title));const body=create('div','pnw-extra-body');d.append(body);parent.append(d);return {d,body};}
 function options(parent,title,choices,detailId=null,detailLabel=''){const row=create('div','pnw-question'),group=create('div','pnw-options');group.setAttribute('role','radiogroup');group.setAttribute('aria-label',title);row.append(create('span','pnw-question-label',title),group);const radios=[];for(const [i,name] of choices){if(controls.has(i))throw Error('Duplicate choice '+i);const l=create('label','pnw-option'),input=create('input');input.type='radio';input.name='pnw-choice-'+choices[0][0];input.value='X';input.checked=initial[i]==='X';radios.push(input);controls.set(i,()=>input.checked?'X':'');l.append(input,create('span','',name));group.append(l);}parent.append(row);if(detailId!==null){const detail=create('div','pnw-conditional');const input=field(detail,detailId,detailLabel);parent.append(detail);const show=()=>{detail.hidden=!radios[0].checked&&!input.value.trim()&&!(title==='Residence status'&&radios[2]?.checked);};if(title==='Residence status'){const toggle=()=>{detail.hidden=!radios[2].checked&&!input.value.trim();};radios.forEach(r=>r.addEventListener('change',toggle));toggle();}else{radios.forEach(r=>r.addEventListener('change',show));show();}}}
 const personal=section('Personal Information','Complete the fields that apply to you.');
 let g=grid(personal);field(g,0,'Full legal name',{full:true});field(g,1,'Date of birth',{placeholder:'YYYY-MM-DD'});field(g,2,'Social insurance number (if provided)');field(g,5,'Home / cell phone');field(g,6,'Business phone');
 const bank=details(personal,'Banking details (if applicable)',[3,4]);g=grid(bank.body);field(g,3,'Primary financial institution');field(g,4,'Relationship number');
 const address=section('Address & residence');
 options(address,'Residence status',[[7,'Owner'],[8,'Renter'],[9,'Other']],10,'Other residence status');
 g=grid(address);field(g,14,'Full residential address (including postal code)',{full:true});if(populated([13,15,16,17,11,12,18])){const prior=details(address,'Previously provided address details',[13,15,16,17,11,12,18]);const pg=grid(prior.body);[13,15,16,17,11,12,18].filter(i=>initial[i]).forEach(i=>field(pg,i,labelFor(i)));}
 const employment=section('Employment');
 g=grid(employment);field(g,19,'Employer / business name');field(g,20,'Current position');field(g,21,'Years at employer');field(g,22,'Additional months');
 const prev=details(employment,'Previous employment (if applicable)',range(23,27));g=grid(prev.body);field(g,23,'Previous employer');field(g,24,'Previous position');field(g,25,'Years');field(g,26,'Additional months');
 const household=section('Household');options(household,'Marital status',[[27,'Single'],[28,'Married'],[29,'Separated / divorced']]);field(household,30,'Number of dependents');
 const spouse=details(household,'Spouse information (if applicable)',range(31,38));g=grid(spouse.body);field(g,31,'Spouse name',{full:true});field(g,32,'Date of birth');field(g,33,'Social insurance number (if provided)');field(g,34,'Employer');field(g,35,'Business phone');field(g,36,'Years at employer');field(g,37,'Additional months');
 const income=section('Monthly Income & Expenses','Enter monthly amounts in Canadian dollars.');
 const legacyIncome=populated([38,40,...range(42,70)]);
 if(!legacyIncome){g=grid(income);const inc=field(g,39,'Monthly income ($)',{money:true});const exp=field(g,41,'Monthly expenses ($)',{money:true});generated.set(38,()=>inc.value.trim()?'Total monthly income':'');generated.set(40,()=>exp.value.trim()?'Total monthly expenses':'');}
 else{const first=grid(income);field(first,38,'Income source');field(first,39,'Monthly income ($)',{money:true});field(first,40,'Expense type');field(first,41,'Monthly expense ($)',{money:true});const extra=details(income,'Previously entered additional income / expenses',range(42,70));for(let i=42;i<70;i+=4){if(!populated(range(i,i+4)))continue;const entry=grid(extra.body);field(entry,i,'Income source');field(entry,i+1,'Monthly income ($)',{money:true});field(entry,i+2,'Expense type');field(entry,i+3,'Monthly expense ($)',{money:true});}}
 const finances=section('Assets & Liabilities','Enter amounts in Canadian dollars. Leave non-applicable fields blank.');
 const columns=create('div','pnw-finance-columns');finances.append(columns);
 const assets=create('div','pnw-finance-pane'),liabs=create('div','pnw-finance-pane');columns.append(assets,liabs);
 assets.append(create('h3','','Assets'));liabs.append(create('h3','','Liabilities'));
 ['Cash & bank accounts','Term deposits / GICs','Stocks, bonds & mutual funds','Registered funds','TFSA','Vehicles','Total property value owned'].forEach((name,i)=>field(assets,70+i,name+' ($)',{money:true}));
 const otherAssets=details(assets,'Other assets',range(77,85));for(let i=77;i<85;i+=2){if(i!==77&&!populated([i,i+1]))continue;const row=grid(otherAssets.body);field(row,i,'Description');field(row,i+1,'Value ($)',{money:true});}
 const debts=[['Lines of credit',86],['Secured lines of credit (excluding mortgages)',89],['Credit cards',92],['Personal loans',97],['Vehicle loans / leases',99],['Total mortgage balance',101]];
 for(const [name,i] of debts)field(liabs,i,name+' ($)',{money:true});
 if(initial[95].trim())field(liabs,95,'Other credit card balance ($)',{money:true});
 const otherLiabs=details(liabs,'Other liabilities',range(103,115));for(let i=103;i<115;i+=3){if(i!==103&&!populated([i,i+1,i+2]))continue;const row=grid(otherLiabs.body);field(row,i,'Description',{full:true});field(row,i+1,'Balance ($)',{money:true});if(initial[i+2].trim())field(row,i+2,'Monthly payment ($)',{money:true});}
 const legacyDebt=[85,87,88,90,91,93,94,96,98,100,102,117].filter(i=>initial[i].trim());if(legacyDebt.length){const old=details(liabs,'Previously provided lending details',legacyDebt);const lg=grid(old.body);legacyDebt.forEach(i=>field(lg,i,labelFor(i),{money:true}));}
 const summary=section('Net Worth','Total assets minus total liabilities.');g=grid(summary);
 const totalFields=[115,116,118].map((i,j)=>{const input=field(g,i,['Total assets ($)','Total liabilities ($)','Net worth ($)'][j],{money:true,full:j===2});input.readOnly=true;return input;});
 const assetIds=[70,71,72,73,74,75,76,78,80,82,84],debtIds=[86,89,92,95,97,99,101,104,107,110,113];
 const parseMoney=v=>{const t=String(v||'').trim().replace(/[$, ]/g,'');if(!t)return 0;return /^\d+(\.\d{1,2})?$/.test(t)&&Number(t)<=1e12?Math.round(Number(t)*100):NaN;};
 let totalsEdited=false;const originalTotals=[115,116,118].map(i=>initial[i]);const originallyItemized=[...assetIds,...debtIds].some(i=>initial[i].trim());if(!originallyItemized&&originalTotals.some(Boolean))summary.append(create('p','pnw-help','Previously supplied totals are shown until you enter individual balances. Review the amounts before signing.'));function updateTotals(){const sum=ids=>ids.reduce((n,i)=>n+parseMoney(controls.has(i)?controls.get(i)():initial[i]),0);const A=sum(assetIds),B=sum(debtIds);const any=[...assetIds,...debtIds].some(i=>String(controls.has(i)?controls.get(i)():initial[i]).trim());[A,B,A-B].forEach((n,j)=>{totalFields[j].value=any&&Number.isFinite(n)?(n/100).toFixed(2):!any&&!totalsEdited&&!originallyItemized?originalTotals[j]:'';});for(const i of [...assetIds,...debtIds]){const input=moneyInputs.get(i);if(input)input.setCustomValidity(Number.isFinite(parseMoney(input.value))?'':'Enter a valid non-negative dollar amount.');}}
 for(const i of [...assetIds,...debtIds])moneyInputs.get(i)?.addEventListener('input',()=>{totalsEdited=true;updateTotals();});updateTotals();
 const prop=section('Canadian Real Estate','List up to two properties.');
 for(const [n,addr,val] of [[1,119,139],[2,120,140]]){const row=create('div','pnw-property');row.append(create('h3','','Property '+n));const pair=grid(row);field(pair,addr,'Property address',{full:true});field(pair,val,'Estimated market value ($)',{money:true});prop.append(row);}
 const propertyLegacy=range(119,167).filter(i=>![119,120,139,140].includes(i)&&initial[i].trim());if(propertyLegacy.length){const old=details(prop,'Previously entered property details',propertyLegacy);g=grid(old.body);propertyLegacy.forEach(i=>field(g,i,labelFor(i)));}
 const declarations=section('Personal Declarations','Select Yes or No once for each question.');
 for(const [title,yes,no,detail,label] of [['Bankruptcy',168,167,169,'Bankruptcy date'],['Outstanding income taxes',170,171,172,'Amount owed ($)'],['Claims or lawsuits',173,174,null,''],['Deferred property taxes',175,176,177,'Amount deferred ($)'],['Repossession',178,179,180,'Repossession date'],['Other liabilities / guarantees',181,182,null,'']])options(declarations,title,[[yes,'Yes'],[no,'No']],detail,label);
 return ()=>{updateTotals();return template.fields.map((_,i)=>controls.has(i)?controls.get(i)():generated.has(i)?generated.get(i)():initial[i]||'');};
}
function drawPnwSignature(doc,signed,x,y,w=155){const pts=signed?.signature_strokes;if(Array.isArray(pts)&&pts.length>1){const aspect=600/190,xs=pts.map(p=>p[0]*aspect),ys=pts.map(p=>p[1]),minX=Math.min(...xs),minY=Math.min(...ys),spanX=Math.max(1,Math.max(...xs)-minX),spanY=Math.max(1,Math.max(...ys)-minY),scale=Math.min(w/spanX,24/spanY);doc.setDrawColor(41);doc.setLineWidth(1);for(let i=1;i<pts.length;i++){if(pts[i][2]===1)doc.line(x+(pts[i-1][0]*aspect-minX)*scale,y-26+(pts[i-1][1]-minY)*scale,x+(pts[i][0]*aspect-minX)*scale,y-26+(pts[i][1]-minY)*scale);}return true;}return false;}
function compactClientPdf(values,signed){
 const doc=new window.jspdf.jsPDF({unit:'pt',format:'letter'}), data=valuesForTemplate(values), L=42,R=570,W=528, seen=new Set();
 function text(x,y,t,size=9,bold=false,gray=false){doc.setTextColor(gray?102:36);doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.text(String(t),x,y);}
 function line(x,y,w){doc.setDrawColor(199);doc.setLineWidth(.5);doc.line(x,y,x+w,y);}
 function title(n,sub){if(n>1)doc.addPage();doc.setTextColor(36);doc.setFont('times','normal');doc.setFontSize(21);doc.text('Vancouver Finance Company Inc.',L,43);text(L,61,'PERSONAL NET WORTH STATEMENT',10,true);text(L,77,sub,9,false,true);line(L,88,W);}
 function foot(n){line(L,748,W);text(L,763,'VFC | PERSONAL NET WORTH STATEMENT',7,false,true);}
 function sec(y,t){doc.setFillColor(244);doc.rect(L,y,W,18,'F');text(L+7,y+12,t,9,true);return y+20;}
 function box(i,x,y,w,h=16){if(seen.has(i))throw Error('Duplicate PNW field '+i);seen.add(i);doc.setDrawColor(199);doc.setLineWidth(.5);doc.rect(x,y,w,h);if(signed){const v=String(data[i]||'');doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(36);let lines=doc.splitTextToSize(v,w-4);if(lines.length*9>h-2){doc.setFontSize(6);lines=doc.splitTextToSize(v,w-4);if(lines.length*7>h-2)throw Error('Compact signed layout requires continuation');}if(v)doc.text(lines,x+2,y+7,{lineHeightFactor:1.05});}else{const f=new doc.AcroFormTextField();f.fieldName='pnw_'+i;f.Rect=[x,y,w,h];f.fontSize=8;f.maxLength=180;f.value=String(data[i]||'');doc.addField(f);}}
 function row(y,items){let x=L;for(const [i,label,w] of items){text(x,y+8,label,7.5,false,true);box(i,x,y+10,w-7,15);x+=w;}return y+27;}
 function choice(i,x,y,label){box(i,x,y,12,12);text(x+16,y+9,label,8);}
 function table(y,headers,widths,rows,height=20){let x=L;headers.forEach((t,j)=>{text(x+3,y+10,t,8,true);x+=widths[j];});y+=15;for(const [label,ids] of rows){x=L;let ws=widths;if(label!==null){text(x+3,y+11,label,8);x+=widths[0];ws=widths.slice(1);}ids.forEach((i,j)=>{const w=ws[j];if(i!==null)box(i,x+2,y,w-4,height-3);else text(x+8,y+11,'—',8,false,true);x+=w;});y+=height;}return y;}
 const range=(a,b,step=1)=>Array.from({length:Math.ceil((b-a)/step)},(_,i)=>a+i*step);
 title(1,'01 / Personal details, real estate & declarations');
 let y=sec(94,'Personal information');
 y=row(y,[[0,'Full legal name',240],[1,'Date of birth',143],[2,'Social insurance number (optional)',145]]);
 y=row(y,[[5,'Home / cell phone',132],[6,'Business phone',132],[3,'Primary financial institution',154],[4,'Relationship number',110]]);
 y=sec(y,'Address & residence');
 text(L,y+9,'Residence status (mark X)',8,false,true);choice(7,L+113,y,'Owner');choice(8,L+180,y,'Renter');choice(9,L+248,y,'Other');text(L+315,y+9,'Other status:',7.5,false,true);box(10,L+378,y-1,150,15);y+=20;
 y=row(y,[[14,'Full residential address (including postal code)',528]]);
 y=sec(y,'Employment');
 y=row(y,[[19,'Employer / business name',196],[20,'Current position',180],[21,'Years',76],[22,'Additional months',76]]);
 y=row(y,[[23,'Previous employer',196],[24,'Previous position',180],[25,'Years',76],[26,'Additional months',76]]);
 y=sec(y,'Household');
 text(L,y+9,'Marital status (mark X)',8,false,true);choice(27,L+115,y,'Single');choice(28,L+190,y,'Married');choice(29,L+272,y,'Separated / divorced');y+=20;
 y=row(y,[[30,'Number of dependents',132],[31,'Spouse name (if applicable)',210],[32,'Spouse date of birth',186]]);
 y=row(y,[[33,'Spouse SIN (optional)',142],[34,'Spouse employer',154],[35,'Spouse business phone',112],[36,'Years',60],[37,'Months',60]]);
 y=sec(y,'Monthly income & expenses (CAD $)');
 y=row(y,[[39,'Monthly income ($)',264],[41,'Monthly expenses ($)',264]]);
 y=sec(y+5,'Canadian real estate');
 y=table(y,['Property','Address','Estimated market value ($)'],[85,303,140],[['Property 1',[119,139]],['Property 2',[120,140]]],24);
 y=sec(y+7,'Personal declarations (mark X; add details if applicable)');
 for(const [label,yes,no,detail,detailLabel] of [['Bankruptcy',168,167,169,'Bankruptcy date'],['Income tax owing',170,171,172,'Amount owed ($)'],['Claims / suits',173,174,null,''],['Property taxes deferred',175,176,177,'Amount deferred ($)'],['Repossession',178,179,180,'Repossession date'],['Other liabilities',181,182,null,'']]){
  text(L+3,y+12,label,8.5);choice(yes,L+170,y+2,'Yes');choice(no,L+225,y+2,'No');if(detail!==null){text(L+283,y+11,detailLabel,7.5,false,true);box(detail,L+388,y,140,17);}y+=22;
 }if(y>=740)throw Error('Page 1 layout overflow');foot(1);
 title(2,'02 / Assets, liabilities, net worth & consent');
 y=sec(94,'Assets & liabilities');
 const assetRows=[['Cash & bank accounts',70],['Term deposits / GICs',71],['Stocks, bonds & mutual funds',72],['Registered funds',73],['TFSA',74],['Vehicles',75],['Total property value owned',76]];
 const debtRows=[['Lines of credit',86],['Secured lines of credit (excl. mortgages)',89],['Credit cards',92],['Personal loans',97],['Vehicle loans / leases',99],['Total mortgage balance',101]];
 text(L,y+10,'Assets',10,true);text(L+268,y+10,'Liabilities',10,true);y+=17;
 for(let i=0;i<7;i++){const [al,ai]=assetRows[i];text(L,y+11,al,8);box(ai,L+150,y,110,17);if(debtRows[i]){const [dl,di]=debtRows[i];text(L+268,y+11,dl,7);box(di,L+418,y,110,17);}else if(String(data[95]||'').trim()){text(L+268,y+11,'Other credit card',8);box(95,L+418,y,110,17);}y+=20;}
 y+=6;y=sec(y,'Other assets / liabilities');
 for(let j=0;j<4;j++){const ai=77+j*2,di=103+j*3;if(j>0&&![ai,ai+1,di,di+1].some(i=>String(data[i]||'').trim()))continue;y=row(y,[[ai,'Asset description',148],[ai+1,'Value ($)',116],[di,'Liability description',148],[di+1,'Balance ($)',116]]);}
 y=sec(y+5,'Net worth — total assets less total liabilities');
 y=row(y,[[115,'Total assets ($)',176],[116,'Total liabilities ($)',176],[118,'Net worth ($)',176]]);
 
 doc.setFont('helvetica','normal');doc.setFontSize(8);
 const consentText=String(signed?.consent||consent).replace(/\s+/g,' ').trim(),consentX=L+7,consentWidth=W-14;const lines=doc.splitTextToSize(consentText,consentWidth);
 // Start consent below the financial summary when it fits; continue on a separate page only if necessary.
 if(y+8+20+9+lines.length*10+23+34>=710){foot(2);title(3,'03 / Consent & signature');y=103;}else{y+=8;}
 y=sec(y,'Credit Check & Consent Authorization');y+=9;
 doc.setFont('helvetica','normal');doc.setFontSize(8);
 for(let i=0;i<lines.length;i++){const t=lines[i],words=t.split(' '),normal=doc.getTextWidth(' '),total=words.reduce((n,w)=>n+doc.getTextWidth(w),0),gap=words.length>1?(consentWidth-total)/(words.length-1):0;if(i<lines.length-1&&words.length>1&&gap>=normal&&gap<=normal*1.35){let x=consentX;for(const w of words){doc.text(w,x,y);x+=doc.getTextWidth(w)+gap;}}else doc.text(t,consentX,y);y+=10;}
 y+=23;if(signed){text(54,y,'Signatory:',9,true);doc.setFont('times','italic');doc.setFontSize(12);const name=String(signed.signature||'');const width=doc.getTextWidth(name);if(width>155)doc.setFontSize(12*155/width);if(!drawPnwSignature(doc,signed,145,y))doc.text(name,145,y-2);line(145,y,155);text(54,y+17,'Name:',9,true);text(145,y+17,name,9);text(54,y+34,'Date (UTC):',9,true);text(145,y+34,new Date(signed.signed_at).toISOString(),9);if(/^[a-f0-9-]{36}$/i.test(signed.id||'')&&/^[a-f0-9]{64}$/.test(signed.record_sha256||'')){text(54,724,'Record ID: '+signed.id,7);text(54,736,'Signed record SHA-256: '+signed.record_sha256,7);}}else{['Signatory:','Name:','Date (UTC):'].forEach((label,i)=>{text(54,y+17*i,label,9,true);line(145,y+17*i,155);});}if(y+34>=710)throw Error('Consent layout overflow');const pages=doc.getNumberOfPages();foot(pages);for(let n=1;n<=pages;n++){doc.setPage(n);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(102);doc.text(n+' / '+pages,R,763,{align:'right'});}
 const extra=template.fields.map((_,i)=>i).filter(i=>!seen.has(i)&&String(data[i]||'').trim()&&!(i===38&&data[i]==='Total monthly income')&&!(i===40&&data[i]==='Total monthly expenses'));if(extra.length)throw Error('Previously entered details require continuation');return doc;
}

function buildPdf(values,signed){
 if(!signed){try{return compactClientPdf(values);}catch{/* use complete legacy layout when needed */}} const normalized=valuesForTemplate(values);const extraProperty=normalized.slice(119,167).some((v,i)=>![119,120,139,140].includes(i+119)&&String(v||'').trim());if(signed&&!extraProperty&&String(signed.signature||'').length<=70){try{return compactClientPdf(values,signed);}catch{/* preserve full signed data in the existing continuation layout */}}
 const doc=new window.jspdf.jsPDF({unit:'pt',format:'letter'});
 const data=valuesForTemplate(values);
 const left=54, width=504, labelWidth=216, gap=16, valueWidth=width-labelWidth-gap, fieldSize=9;
 let y;
 function startPage(title,first=false){
  if(!first)doc.addPage();
  doc.setFillColor(38);
  doc.rect(0,0,612,104,'F');
  doc.setTextColor(245);
  doc.setFont('helvetica','normal');doc.setFontSize(9);
  doc.text('VANCOUVER FINANCE COMPANY INC.',left,32);
  doc.setFont('times','normal');doc.setFontSize(27);
  doc.text(title,left,65);
  doc.setFont('helvetica','normal');doc.setFontSize(8);
  doc.text(signed?'SIGNED STATEMENT':'FILLABLE STATEMENT',left,86);
  doc.setTextColor(38);
  y=132;
 }
 function drawSection(name,indices){
  const shown=signed?indices.filter(index=>String(data[index]||'').trim()):indices;
  function heading(title){
   if(y>665)startPage('Personal Net Worth Statement');
   doc.setFillColor(244,244,245);doc.roundedRect(left,y-12,width,23,4,4,'F');
   doc.setTextColor(38);doc.setFont('times','normal');doc.setFontSize(14);
   doc.text(title,left+10,y+3);
   y+=27;
  }
  heading(name);
  if(!shown.length){
   doc.setTextColor(100);doc.setFont('helvetica','normal');doc.setFontSize(9);
   doc.text('No information provided',left+8,y);
   doc.setTextColor(38);y+=23;
   return;
  }
  for(const index of shown){
   const choice=template.fields[index][6];
   const value=signed&&choice?choice.replace('Sep#20Div','Separated or Divorced'):data[index];
   doc.setFont('helvetica','normal');doc.setFontSize(fieldSize);
   const labels=doc.splitTextToSize(signed&&choice?template.fields[index][5]:labelFor(index),labelWidth-8);
   const lines=doc.splitTextToSize(value||' ',valueWidth-8);
   const height=Math.max(labels.length*11,signed?lines.length*11:16)+9;
   if(y+height>725){startPage('Personal Net Worth Statement');heading(name+' (continued)');}
   const valueX=left+labelWidth+gap;
   doc.setTextColor(82);
   doc.text(labels,left+8,y,{lineHeightFactor:11/fieldSize});
   doc.setTextColor(38);
   if(signed)doc.text(lines,valueX,y,{lineHeightFactor:11/fieldSize});
   else{
    const field=new doc.AcroFormTextField();
    field.fieldName='pnw_'+index;field.Rect=[valueX,y-9,valueWidth-8,16];
    field.fontSize=fieldSize;field.maxLength=180;field.value=data[index]||'';
    doc.addField(field);
   }
   doc.setDrawColor(224);doc.line(left+8,y+height-12,left+width-8,y+height-12);
   y+=height;
  }
  y+=8;
 }
 const range=(start,end)=>Array.from({length:end-start},(_,i)=>start+i);
 startPage('Personal Net Worth Statement',true);
 for(const [title,start,end] of [
  ['Personal Information',0,38],['Monthly Income and Expenses',38,70],
  ['Assets, Liabilities and Net Worth',70,119],['Canadian Real Estate',119,167],
  ['Personal Declarations',167,template.fields.length],
 ])drawSection(title,range(start,end));
 // Match the Business Financing consent page: letter, 54pt margins, 8pt Helvetica,
 // 11pt baseline spacing, centered Times Roman heading, and aligned signature rows.
 const consentPages=[];
 function startConsentPage(continued=false){
  doc.addPage();consentPages.push(doc.getNumberOfPages());
  doc.setTextColor(41);doc.setFont('times','normal');doc.setFontSize(20);
  doc.text('Vancouver Finance Company Inc.',306,42,{align:'center'});
  doc.setFontSize(12);doc.text('Small Business Financing',306,60,{align:'center'});
  doc.setFontSize(13);doc.text('Credit Check & Consent Authorization'+(continued?' (continued)':''),306,144,{align:'center'});
  doc.setFont('helvetica','normal');doc.setFontSize(8);y=170;
 }
 startConsentPage();
 const consentText=String(signed?.consent||consent).replace(/\s+/g,' ').trim();
 const consentLines=doc.splitTextToSize(consentText,504);
 for(let i=0;i<consentLines.length;i++){
  if(y>704)startConsentPage(true);
  const line=consentLines[i],words=line.split(' '),normal=doc.getTextWidth(' '),total=words.reduce((n,w)=>n+doc.getTextWidth(w),0),spacing=words.length>1?(504-total)/(words.length-1):0;
  if(i<consentLines.length-1&&words.length>1&&spacing>=normal&&spacing<=normal*1.35){
   let x=54;for(const word of words){doc.text(word,x,y);x+=doc.getTextWidth(word)+spacing;}
  }else doc.text(line,54,y);
  y+=11;
 }
 y+=26;if(y+78>726)startConsentPage(true);
 const sx=145,sy=y,sw=155;
 doc.setFont('helvetica','bold');doc.setFontSize(9);doc.text('Signatory:',54,sy);
 if(signed){
  const name=String(signed.signature||'');
  doc.setFont('times','italic');doc.setFontSize(12);const natural=doc.getTextWidth(name);
  if(natural>sw)doc.setFontSize(Math.max(4,12*sw/natural));
  if(!drawPnwSignature(doc,signed,sx,sy,sw))doc.text(name,sx,sy-2);
 }
 doc.setDrawColor(102);doc.setLineWidth(.6);doc.line(sx,sy,sx+sw,sy);
 doc.setFont('helvetica','bold');doc.setFontSize(9);doc.text('Name:',54,sy+17);doc.text('Date (UTC):',54,sy+34);
 doc.setFont('helvetica','normal');
 if(signed){
  const printed=String(signed.signature||'');
  const printedSize=Math.min(9,9*413/Math.max(1,doc.getTextWidth(printed)));
  doc.setFontSize(printedSize);doc.text(printed,sx,sy+17);
  doc.setFontSize(9);doc.text(new Date(signed.signed_at).toISOString(),sx,sy+34);
  if(/^[a-f0-9-]{36}$/i.test(signed.id||'')&&/^[a-f0-9]{64}$/.test(signed.record_sha256||'')){
   doc.setFontSize(7);doc.text('Record ID: '+signed.id,54,724);
   doc.text('Signed record SHA-256: '+signed.record_sha256,54,736);
  }
 }else{doc.line(sx,sy+17,sx+sw,sy+17);doc.line(sx,sy+34,sx+sw,sy+34);}
 const pages=doc.getNumberOfPages();
 for(let page=1;page<=pages;page++){
  doc.setPage(page);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(90);
  doc.text(signed?'VFC | SIGNED PERSONAL STATEMENT':'VFC | PERSONAL NET WORTH STATEMENT',left,760);
  doc.text('Page '+page+' of '+pages,left+width,760,{align:'right'});
 }
 return doc;
}
function download(values,signed){
 buildPdf(values,signed).save(signed?'VFC-Personal-Net-Worth-Signed.pdf':'VFC-Personal-Net-Worth.pdf');
}
window.vfcPnwTemplate={mount,download,buildPdf,consent};
})();
