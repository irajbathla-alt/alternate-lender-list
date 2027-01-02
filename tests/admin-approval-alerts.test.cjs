const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const code=fs.readFileSync(require.resolve('../admin/intelligence.js'),'utf8');
const html=fs.readFileSync(require.resolve('../admin/index.html'),'utf8');
const one=(source,marker)=>source.split('\n').find(l=>l.trim().startsWith(marker));
const {approvalState,currentDecision}=new Function([
  one(code,'const time ='),one(code,'const norm ='),one(html,'const offerStatus='),
  html.slice(html.indexOf('function intelFullName('),html.indexOf('function intelSummaryLine(')),
  one(code,'const byLender='),code.slice(code.indexOf('  function currentDecision('),code.indexOf('  function compareDecision(')),
  'return {approvalState,currentDecision}'
].join('\n'))();
const saved={status:'approved',lender:'Canacap Funding',amount:9616,amount_min:8500,payment:122,frequency:'daily',term:'105 days',created_at:'2027-01-01T12:00Z'};
const view={lender:'CCP Funding Group (CCP)',received_at:'2027-01-02T12:00Z',terms:{fields:[{key:'gross',value:'$8,500 to $9,616'},{key:'payment',value:'$122 Daily / $610 Weekly'}]}};
test('only one unambiguous matching lender can suppress an approval',()=>{
 assert.equal(currentDecision([saved],view.lender),saved);
 assert.equal(currentDecision([saved],'Another lender'),null);
 assert.equal(currentDecision([saved,saved],view.lender),null);
 assert.equal(approvalState(null,view),'');
 assert.equal(approvalState({...saved,status:'declined'},view),'');
});
test('old and repeated approvals are hidden without hiding separate actions',()=>{
 assert.equal(approvalState(saved,view),'saved');
 assert.equal(approvalState(saved,{...view,revised:true,received_at:'2026-12-31T10:00Z'}),'saved');
 assert.equal(approvalState(saved,{...view,hasRequest:true}),'request');
 assert.equal(approvalState(saved,{...view,conflict:true}),'');
 assert.equal(approvalState(saved,{...view,received_at:null}),'check');
});
test('revisions include amounts, term and payment even if other terms are unchanged',()=>{
 for(const [key,value] of [['term','120 days'],['gross','$10,500'],['payment','$123 daily'],['payment','$122 weekly']])
   assert.equal(approvalState(saved,{...view,terms:{fields:[{key,value}]}}),'updated');
 assert.equal(approvalState(saved,{...view,revised:true}),'updated');
 assert.equal(approvalState(saved,{...view,terms:null,offerHint:12000}),'updated');
});
