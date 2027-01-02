// Uses the Admin portal's authenticated client and submitted file list.
// Opening a file summary only reads saved records. Email analysis is a separate explicit action.
const intelDesk = (() => {
  'use strict';
  const modal = $('intelligenceDialog'), search = $('intelligenceQuery'), results = $('intelligenceResults');
  const snapshot = $('ixSnapshot'), queue = $('workflowRows'), matches = $('ixMatches');
  const el = inboxNode;
  const norm = value => String(value || '').normalize('NFKC').toLowerCase().replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const key = value => norm(value).replace(/\s+(?:incorporated|inc|limited|ltd|corp|corporation|llc)$/,'');
  const reference = n => 'VFC-' + String(n).padStart(4,'0');
  const fileLabel = a => reference(a.application_number) + ' · ' + a.business_name + (a.qa_test ? ' · TEST' : '');
  const time = v => v && Number.isFinite(Date.parse(v)) ? Date.parse(v) : 0;
  const fmtDate = value => {
    if (!time(value)) return '';
    const options = {month:'short',day:'numeric',year:'numeric'};
    if (/^\d{4}-\d\d-\d\d$/.test(value)) options.timeZone='UTC';
    return new Date(value).toLocaleDateString('en-CA',options);
  };
  const when = v => time(v) ? new Date(v).toLocaleString('en-CA',{timeZone:'America/Vancouver',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}) : '';
  function button(text, fn, style = 'ix-link') {
    const b = el('button',text,style); b.type = 'button'; b.onclick = fn; return b;
  }
  function row(title, detail, cls='ix-copy') {
    const n = el('div', null, cls); n.append(el('strong',title));
    if (detail) n.append(el('p',detail));
    return n;
  }
  const views = {search:'intelViewSearch',operations:'intelViewOperations',inbox:'intelViewInbox',settings:'intelViewSettings'};
  const filters = {all:'All files',today:'Needs attention',review:'Alerts',documents:'Documents',followup:'Follow-ups due',upcoming:'Upcoming',offers:'Offers',funding:'Funding',verify:'Needs review'};
  let active='search', focused=null, connected=false, workflow=null, filter='all', shown=12;
  let workSeq=0, alertSeq=0, fileSeq=0, aiSeq=0, aiBusy=false, reviewCount=0;
  const current = owner => owner && uid===owner && modal.open;
  let savedLatest=null, workChecked=0, workError='';
  async function showCheckTime(live) {
    const checkTime=$('ixBotCheck');
    checkTime.textContent='';
    try {
      const snapshot=check(await db.rpc('vfc_admin_operations_brief'));
      const summary=vfcOperations.summary(snapshot);
      if(live() && summary)checkTime.textContent='Last check '+summary.time;
    } catch { /* The live queue is independent of scheduled counts. */ }
  }
  let syncFault=false,syncBusy=false, syncStamp=0, feedKey='', inboxPending=false, syncTimer;
  const toneFor={approvals:'green',declines:'red',documents:'orange',followups:'grey',questions:'orange',review:'grey'};
  function category(kind){
    if(/conflict|revision declined/i.test(kind))return 'review';
    if(/declin/i.test(kind))return 'declines';
    if(/approv|offer/i.test(kind))return 'approvals';
    if(/document/i.test(kind))return 'documents';
    if(/question|contract/i.test(kind))return 'questions';
    return 'review';
  }
  const byLender=value=>norm(intelFullName(String(value||'').replace(/^ccp funding group(?: *\(ccp\))?$/i,'Canacap Funding'))).replace(/^icapital financial$/,'icapital').replace(/^(advance funds network( llc)?|afn bcc|afn)$/,'afn bcc');
  const histories=new Map(),docLists=new Map(),summaries=new Map();
  function recent(cache,id,read,ttl=90000){
    const record=cache.get(id);
    if(record&&Date.now()-record.at<ttl)return record.value;
    const value=Promise.resolve().then(read);
    cache.set(id,{at:Date.now(),value});
    value.catch(()=>{if(cache.get(id)?.value===value)cache.delete(id);});
    return value;
  }
  function historyFor(id){
    return recent(histories,id,async()=>{
      const data=await intelligenceAction({action:'lender_events',application_id:id});
      if(data.application_id!==id||!Array.isArray(data.events))throw Error('Saved decisions unavailable.');
      return [...latestLenderRecords(data.events).values()].map(list=>list[0]);
    });
  }
  function currentDecision(rows,lender){
    const matched=rows.filter(r=>byLender(r.lender)===byLender(lender));
    return matched.length===1?matched[0]:null;
  }
  // Only compare a lender's own latest saved offer on this application.
  function approvalState(saved,v){
    if(!saved||!offerStatus(saved)||!v.lender||/^(other lender|unknown)$/i.test(v.lender)||v.conflict||v.report)return '';
    if(v.hasRequest||v.requested?.length||/requested:|check the lender.s request|attachment identity differs/i.test(v.summary||''))return 'request';
    const received=time(v.received_at), recorded=time(saved.created_at);
    if(!received||!recorded)return 'check';
    if(received<=recorded)return 'saved';
    const fields=v.terms?.fields||[];
    if(v.offerHint&&saved.amount!=null&&!fields.some(f=>f.key==='gross')&&Number(saved.amount)!==v.offerHint)return 'updated';
    if(v.revised||/\b(?:revised|updated|amended|increased) (?:approval|terms|offer)\b/i.test(v.kind+' '+v.summary))return 'updated';
    let comparable=false,unclear=false;
    const numberList=value=>String(value).replace(/,/g,'').match(/\d+(?:\.\d+)?/g)?.map(Number)||[];
    const normalize=value=>String(value).toLowerCase().replace(/\d+(?:\.\d+)?/g,x=>String(Number(x))).replace(/\s+/g,'').replace(/[–—]/g,'-');
    for(const {key,value,label} of fields){
      const name=({gross:'amount',net:'net_funding',fee:'fees'})[key]||key;
      if(!['amount','net_funding','repayment','fees','payment','term','factor','commission'].includes(name))continue;
      if(saved[name]==null||saved[name]===''||fields.filter(x=>x.key===key).length>1){unclear=true;continue;}
      const nums=numberList(value);
      if(!nums.length||/USD/i.test(value)){unclear=true;continue;}
      if(name==='term'||name==='factor'){
        if(normalize(value)!==normalize(saved[name]))return 'updated';
      }else if(name==='amount'){
        if(nums.length>2){unclear=true;continue;}
        if(Math.max(...nums)!==Number(saved.amount)||nums.length===2&&Math.min(...nums)!==Number(saved.amount_min??saved.amount))return 'updated';
      }else if(name==='payment'){
        const periods=(value+' '+label).toLowerCase().match(/\b(daily|weekly|biweekly|monthly)\b/g)||[];
        const ix=periods.indexOf(saved.frequency);
        if(saved.frequency&&periods.length&&ix<0)return 'updated';
        if(nums.length>1&&(ix<0||periods.length!==nums.length)){unclear=true;continue;}
        if(nums[Math.max(0,ix)]!==Number(saved.payment))return 'updated';
      }else if(nums.length!==1||/%/.test(value)){unclear=true;continue;}
      else if(nums[0]!==Number(saved[name]))return 'updated';
      comparable=true;
    }
    if(/attachment/i.test(v.summary||'')||unclear)return 'check';
    return comparable||v.revised===false?'saved':'check';
  }
  function compareDecision(saved,kind){
    if(!saved)return '';
    const next=category(kind);
    if(!['approvals','declines'].includes(next))return 'Saved · '+label(saved.status);
    if(saved.status==='declined'&&next==='declines'||offerStatus(saved)&&next==='approvals')return 'Saved · '+label(saved.status)+' · Compare terms before adding another update.';
    return 'Saved · '+label(saved.status)+' · Review this change.';
  }
  async function documentHints(host,app,requested){
    const needs=[...new Set(requested||[])];if(!needs.length)return;
    const box=el('div','Checking available documents…','ix-docs');host.append(box);
    try{
      const docs=await recent(docLists,app.id,async()=>{
        const files=check(await db.rpc('vfc_admin_document_inbox',{p_application:app.id}));
        return files.filter(f=>String(f.application_number)===String(app.number??app.application_number)&&f.storage_path&&['clean','system-generated'].includes(f.scan_status)).map(f=>({name:f.filename,category:f.category}));
      });
      if(!box.isConnected)return;
      box.replaceChildren();
      for(const need of needs){
        const hit=docs.some(d=>ixDocMatches(d,need));
        const line=el('div',need+' · '+(hit?'Possible file match — verify':'Check for a missing document'));
        line.dataset.tone=hit?'green':'orange';box.append(line);
      }
    }catch{box.textContent='Open the document picker to check available files.';}
  }
  let briefSeq=0,briefAt=0,briefBusy=false,briefRetry=false;
  async function brief(app,force=false){
    if(!app||app.qa_test||app.status==='draft')return;
    const host=$('ixBrief'),seq=++briefSeq,owner=uid;
    const live=()=>seq===briefSeq&&current(owner)&&focused?.id===app.id;
    briefBusy=true;briefAt=Date.now();briefRetry=false;
    if(force){summaries.delete(app.id);histories.delete(app.id);docLists.delete(app.id);}
    if(host.hidden){host.hidden=false;host.textContent='Preparing file summary…';}
    try{
      const [saved,mail]=await Promise.allSettled([historyFor(app.id),recent(summaries,app.id,async()=>{
        const data=await intelligenceAction({action:'summarize',assistant:true,confirm_authorized:true,application_id:app.id});
        if(data.application_id!==app.id||!Array.isArray(data.timeline))throw Error();
        return data;
      },300000)]);
      if(!live())return;
      const records=saved.value||[],data=mail.value,updates=data?.timeline||[];
      briefRetry=!data||!!data.more||saved.status==='rejected';
      if(data)checks.set(app.id,{at:Date.now(),complete:!briefRetry&&data.analyzed_count>0,limited:briefRetry,signals:data.signals||{}});
      const rows=new Map();
      for(const r of records)rows.set(byLender(r.lender),{lender:r.lender,saved:r});
      for(const u of updates)rows.set(byLender(u.lender),{...rows.get(byLender(u.lender)),lender:u.lender,update:u});
      const heading=el('div',null,'ix-bar');heading.append(el('h3','File summary'),el('small',data?.advice?'AI assisted':'Lender updates','ix-info'));host.replaceChildren(heading);
      if(briefRetry)host.append(el('p','Some updates are still being checked. Retrying automatically.','ix-warning'));
      if(!rows.size&&!briefRetry)host.append(el('p','No verified lender update or saved decision found.','ix-info'));
      for(const {lender,saved:r,update:u} of rows.values()){
        const line=el('div',null,'ix-record');
        line.append(el('strong',intelFullName(lender)));
        if(r)line.append(el('p','Saved · '+label(r.status)+(offerStatus(r)&&r.amount!=null?' · '+offerAmount(r):'')));
        if(u){
          if(u.decision&&u.decision.at!==u.at)line.append(el('p','Earlier email · '+u.decision.summary));
          line.append(el('p','Latest email · '+u.summary));
          if(u.decision&&r&&['approvals','declines'].includes(category(u.decision.kind))&&(offerStatus(r)&&category(u.decision.kind)==='declines'||r.status==='declined'&&category(u.decision.kind)==='approvals'))line.append(el('p','Email and saved decision differ. Verify the original.','ix-warning'));
          void documentHints(line,app,u.requested);
        }
        host.append(line);
      }
      const latest=updates[0];
      const next=data?.advice||(latest?.requested?.length?'Verify the requested documents and prepare a reply.':latest?'Review the latest lender email against the saved decision.':records.some(r=>['submitted','underwriting'].includes(r.status))?'Check the follow-up queue for outstanding lender replies.':'');
      if(next)host.append(el('div','Suggested next step · '+next,'ix-next'));
      if(briefRetry)host.append(button('Retry now',()=>brief(app,true)));
      if(!aiBusy&&!$('ixFile').querySelector('textarea,button:disabled'))showFileTasks();
    }finally{if(seq===briefSeq)briefBusy=false;}
  }
  let actionDataFresh=false,activeFilter='',lastWatch=null,actionsBusy=false,actionsTime=0,actionsSeq=0,actionError=false,actionData=null;
  const tileLabels={approvals:'Approvals',declines:'Declines',documents:'Documents',questions:'Questions',followups:'Follow-ups'};
  function refreshOverview(){
    const host=$('ixDaily');if(!host||active!=='operations')return;
    const counts={approvals:0,declines:0,documents:0,questions:0,followups:0};
    const unique=new Set();
    let failed=false,pending=false;
    const all=[...$('reconcileRows').querySelectorAll('article[data-alert]'),...$('ixDue').querySelectorAll('article[data-task]')];
    for(const box of all){
      if(box.dataset.saved){box.hidden=true;continue;}
      const id=box.dataset.group||box.dataset.alert||box.dataset.task;
      if(box.dataset.retry||box.dataset.incomplete)failed=true;
      const cat=box.dataset.category||'review';
      if(!box.dataset.category||box.dataset.loading)pending=true;
      if(!unique.has(id)&&Object.hasOwn(counts,cat))counts[cat]++;
      unique.add(id);
      box.hidden=!!activeFilter&&cat!==activeFilter;
    }
    for(const group of $('reconcileRows').querySelectorAll('details.ix-cluster'))group.hidden=![...group.querySelectorAll('article[data-alert]')].some(box=>!box.hidden);
    for(const [key,title] of Object.entries(tileLabels)){
      let b=host.querySelector('[data-cat="'+key+'"]');
      if(!b){
        b=button('',()=>{activeFilter=activeFilter===key?'':key;refreshOverview();},'ix-total');
        b.dataset.cat=key;b.dataset.tone=toneFor[key];b.append(el('strong'),el('span',title));host.append(b);
      }
      b.querySelector('strong').textContent=String(counts[key]);b.setAttribute('aria-pressed',String(activeFilter===key));
    }
    $('ixAll').hidden=!activeFilter;
    const waiting=actionsBusy||pending||!actionData&&!actionError||!feedKey;
    const watchOK=lastWatch?.enabled&&lastWatch.last_result==='Scan complete'&&Date.now()-time(lastWatch.last_scan_at)<180000;
    const issue=failed||syncFault||actionError||actionData?.limited||!watchOK||$('reconcileStatus').dataset.limited;
    const health=$('ixHealth');
    health.textContent=activeFilter?counts[activeFilter]+' '+tileLabels[activeFilter].toLowerCase()+' to review':actionError?'Some checks failed. Retrying automatically.':waiting?(unique.size?unique.size+' items · Updating details…':'Checking for updates…'):!lastWatch?.enabled?'Alerts paused · Showing saved items':issue?'Some checks are incomplete. Retrying automatically.':unique.size?unique.size+' open '+(unique.size===1?'item':'items')+' · Updated automatically':'Everything is up to date';

    $('reconcileCount').textContent='('+unique.size+')';
    $('intelQueueTop').textContent=String(unique.size);$('intelQueueTop').hidden=!unique.size;
    const blank=$('reconcileRows').querySelector('.ix-empty');if(blank)blank.hidden=true;
  }
  function renderReminders(){
    if(!actionData||active!=='operations')return;
    const root=$('ixDue');
    if(root.querySelector('textarea')||root.contains(document.activeElement))return;
    const {list}=vfcOperations.plan(actionData.tasks||[],apps);
    const notices=[...$('reconcileRows').querySelectorAll('article[data-alert]:not([data-saved])')];
    const used=new Set();root.replaceChildren();
    for(const t of list){
      if(!t.action||!['documents','followup','funding'].includes(t.kind))continue;
      const id=t.application.id,lender=byLender(t.title);
      if(!t.checklist&&notices.some(n=>n.dataset.file===id&&(!n.dataset.lender||n.dataset.lender===lender)))continue;
      const state=t.next?.state;
      const doc=t.kind==='documents'||state==='documents';
      const due=t.kind==='followup'&&t.bucket==='followup'&&(!state||['response','contracts'].includes(state))&&!actionData.limited&&actionDataFresh;
      const type=doc?'documents':due?'followups':'review';
      const unique=[id,lender,type].join('|');if(used.has(unique))continue;used.add(unique);
      const card=el('article',null,'ix-record'),bar=el('div',null,'ix-bar');
      card.dataset.task=unique;card.dataset.category=type;card.dataset.tone=toneFor[type];
      if(state==='unchecked')card.dataset.incomplete='true';
      const note=doc?(t.checklist?'Collect '+t.title:'Documents requested'):due?(state==='contracts'?'Check contract status':'Follow-up due')+' · '+fmtDate(t.due):t.kind==='funding'?'Review contracts':state==='unchecked'?'Checking lender response':'Review latest lender update';
      bar.append(row((t.checklist?'':intelFullName(t.title)+' · ')+t.application.business,note));
      if(due){
        const draft=button('Follow up',async()=>{
          const old=card.nextElementSibling;
          if(old?.classList.contains('ix-followup-draft')){if(old.querySelector('textarea')?.readOnly||confirm('Close the follow-up draft?')){old.remove();draft.textContent='Follow up';renderReminders();refreshOverview();}return;}
          draft.disabled=true;
          try{
            histories.delete(id);const saved=await historyFor(id);
            if(!card.isConnected||active!=='operations')return;
            if(!vfcOperations.stillPending(t,saved)||$('reconcileRows').querySelector('[data-file="'+id+'"][data-lender="'+CSS.escape(lender)+'"]')){draft.textContent='Review file';draft.onclick=()=>select(id);return;}
            toggleDraft(draft,t,card);
          }catch{draft.textContent='Retry';}finally{draft.disabled=false;}
        },'btn secondary ix-cta');
        bar.append(draft);
      }else bar.append(button('Review file',()=>select(id),'btn secondary ix-cta'));
      card.append(bar);root.append(card);
    }
  }
  async function refreshActions(force=false){
    if(actionsBusy||!modal.open||active!=='operations'||!uid)return;
    if(!force&&Date.now()-actionsTime<(actionError?30000:120000))return;
    const request=++actionsSeq,owner=uid;actionsBusy=true;actionsTime=Date.now();
    try{
      const data=await intelligenceAction({action:'workflow_actions'});
      if(!current(owner)||request!==actionsSeq)return;
      if(!Array.isArray(data.tasks))throw Error();
      actionData=data;actionError=data.tasks.some(t=>t.next?.state==='unchecked');actionDataFresh=true;
    }catch{if(request===actionsSeq){actionError=true;actionDataFresh=false;}}
    finally{if(request===actionsSeq){actionsBusy=false;renderReminders();refreshOverview();}}
  }
  function decisionDraft(host,app,v,notice,live){
    const type=category(v.kind);
    if(app.test||!['approvals','declines'].includes(type)||!v.lender||v.lender==='Other lender')return;
    const form=el('form',null,'ix-save');
    const values={},numbers=['amount','amount_min','fees','net_funding','payment','repayment','commission'];
    function add(name,title,value='',options=null){
      const wrap=el('label',title),field=el(options?'select':name==='reason'?'textarea':'input');
      if(options)for(const opt of options)field.append(new Option(opt?label(opt):'Choose…',opt));
      if(numbers.includes(name)){field.type='number';field.min='0';field.max='1000000000000';field.step='0.01';}
      if(name==='decision_date')field.type='date';
      if(name==='reason'){wrap.className='wide';field.maxLength=1000;}
      field.name=name;field.value=value;field.required=['lender','status','decision_date'].includes(name);
      if(name==='lender')field.readOnly=true;
      wrap.append(field);form.append(wrap);values[name]=field;
    }
    const state=el('p','Checking saved decision…','ix-info wide');form.append(state);
    add('lender','Lender',v.lender);
    add('decision_date','Verify decision date',vfcOperations.day(v.received_at)||'');
    add('status','Verify decision',type==='declines'?'declined':/final underwriting pending/i.test(v.summary)?'conditional_approval':'',['','approved','conditional_approval','revised','declined','withdrawn']);
    if(type==='approvals'){
      const map={amount:'Gross amount or upper limit',amount_min:'Lower limit',net_funding:'Net funding',fees:'Fees',term:'Term',factor:'Factor',payment:'Payment',repayment:'Total repayment',commission:'Commission'};
      for(const [name,title] of Object.entries(map))add(name,title);
      add('frequency','Payment frequency','',['','daily','weekly','biweekly','monthly','other']);
      const fields=v.terms?.fields||[];
      for(const {key,value} of fields){
        const name=({gross:'amount',net:'net_funding',fee:'fees'})[key]||key;
        if(!values[name]||fields.filter(f=>f.key===key).length!==1)continue;
        if(name==='factor'||name==='term')values[name].value=value;
        else if(numbers.includes(name)){
          const val=value.replace(/CAD|\$|,/gi,'').trim();
          if(/^\d+(?:\.\d{1,2})?$/.test(val))values[name].value=val;
          const range=name==='amount'&&val.match(/^(\d+(?:\.\d{1,2})?)\s*(?:-|–|to)\s*(\d+(?:\.\d{1,2})?)$/i);
          if(range&&+range[1]<=+range[2]){values.amount_min.value=range[1];values.amount.value=range[2];}
        }
      }
    }
    add('lender_reference','Lender reference');
    add('reason','Conditions or decline reason',type==='declines'&&v.summary.includes(' — ')?v.summary.split(' — ')[1]:'');
    const verify=el('label',null,'wide verify'),checkBox=el('input');checkBox.type='checkbox';checkBox.required=true;
    verify.append(checkBox,el('span','I verified the lender, borrower, terms and date against the original email.'));
    const save=el('button','Save decision','btn wide');save.type='submit';save.disabled=true;
    form.append(verify,save);host.append(form);
    let loaded=false,saving=false,baseline=null,signature='',requestId;
    const id=app.id;
    const read=async()=>{
      histories.delete(id);
      const rows=await historyFor(id);
      if(rows.filter(r=>byLender(r.lender)===byLender(v.lender)).length>1)throw Error('Multiple lender records. Verify the file first.');
      return currentDecision(rows,v.lender);
    };
    const init=async()=>{
      try{
        baseline=await read();if(!live())return;
        if(baseline)values.lender.value=baseline.lender;
        state.textContent=baseline?compareDecision(baseline,v.kind)+' · '+fmtDate(baseline.decision_date):'New decision · '+app.business;
        loaded=true;save.disabled=false;
      }catch(e){state.textContent=e.message;}
    };
    void init();
    form.onsubmit=async e=>{
      e.preventDefault();if(!live()||saving||!loaded||!checkBox.checked)return;
      const event=Object.fromEntries(new FormData(form));
      if(event.amount_min&&(!event.amount||+event.amount_min>+event.amount)){state.textContent='Check the lower and upper amounts.';return;}
      if(baseline&&event.status===baseline.status&&event.decision_date===baseline.decision_date){state.textContent='This decision is already recorded for that date. Check the saved terms or select Revised for a changed offer.';return;}
      if(!confirm('Save '+label(event.status)+' from '+event.lender+' for '+app.business+' on '+event.decision_date+' and mark this alert reviewed? No email will be sent.'))return;
      saving=true;save.disabled=true;
      try{
        const latest=await read();if(!live())return;
        if(latest?.id!==baseline?.id){state.textContent='A decision changed. Reopen this review.';loaded=false;return;}
        const sig=JSON.stringify(event);if(signature!==sig){signature=sig;requestId=crypto.randomUUID();}
        await intelligenceAction({action:'lender_event_save',application_id:id,event:{...event,request_id:requestId},confirm_authorized:true});
        loaded=false;histories.delete(id);summaries.delete(id);actionsTime=0;
        if(!live())return;
        form.replaceChildren(state);state.textContent='Decision saved.';
        try{check(await db.rpc('mark_notification_read',{p_notification:notice}));}catch{state.textContent='Decision saved. Mark the alert reviewed separately.';return;}
        if(live()){feedKey='';void notifications();void refreshActions(true);void syncAlerts();}
      }catch(e){state.textContent=e.message;}finally{saving=false;save.disabled=!loaded;}
    };
  }
  function tick() {
    if(uid&&modal.open&&!document.hidden&&navigator.onLine){
      if(active==='operations')void refreshActions();
      if(active==='search'&&focused&&!briefBusy&&!aiBusy&&Date.now()-briefAt>(briefRetry?60000:300000))void brief(focused,true);
    }
    if(!uid||!modal.open||document.hidden||!navigator.onLine||syncBusy)return;
    if(Date.now()-syncStamp>=14000&&!$('reconcileRefresh').disabled)void syncAlerts();
    if(active!=='search'||focused||search.value||$('workflowRefresh').disabled)return;
    if(!workChecked||Date.now()-workChecked<5*60000||queue.contains(document.activeElement))return;
    void loadWork(true);
  }
  function reflectScan(data){
    if(!data){lastWatch=null;return;}
    lastWatch=data;watch(data);
    if(data.enabled&&(!data.last_scan_at||Date.now()-time(data.last_scan_at)>180000||/unavailable|partial scan/i.test(data.last_result||''))){
      $('intelWatchTop').textContent='Sync delayed';
    }
  }
  function feedSignature(feed){
    return JSON.stringify([feed.count,feed.items.map(x=>x.id),feed.tasks.map(x=>[x.notification_id,x.application.id])]);
  }
  async function syncAlerts(){
    const owner=uid,seq=alertSeq,tab=active;
    syncBusy=true;syncStamp=Date.now();
    try{
      const feed=await intelligenceAction({action:'alert_feed'});
      if(!current(owner)||seq!==alertSeq||tab!==active||!Array.isArray(feed.tasks)||!Array.isArray(feed.items))return;
      syncFault=false;reflectScan(feed.watch);
      const key=feedSignature(feed);
      const changed=key!==feedKey;
      if(changed&&focused&&active==='search'&&!briefBusy&&feed.tasks.some(t=>t.application.id===focused.id))void brief(focused,true);
      if(active==='operations'){
        if(changed)void refreshActions(true);
        if(changed||[...$('reconcileRows').querySelectorAll('[data-compared]')].some(n=>Number(n.dataset.compared)<Date.now()-90000&&n.children[1]?.hidden)||[...$('reconcileRows').querySelectorAll('[data-retry]')].some(n=>Number(n.dataset.retry)<Date.now()&&n.children[1]?.hidden))await loadUnmatched(null,false,feed);
        refreshOverview();return;
      }
      countAlerts(feed.count,feed.tasks.length);
      if(active==='inbox'&&mailFolder!=='lenders')void updateBusinessList();
      if(active==='inbox'&&mailFolder==='lenders'){
        if(changed&&feedKey)inboxPending=true;
        if(inboxPending&&!inboxBusy&&$('inboxPreview').hidden&&!$('ixMessageFilter').value&&opsFilter==='all'&&!inboxPaged){
          inboxPending=false;void loadLenderInbox();
        }
      }
      if(workflow&&changed){
        const section=$('ixFile').querySelector('.ix-file-tasks');
        if($('workflowRefresh').disabled||aiBusy||section?.querySelector('textarea,button:disabled')||section?.contains(document.activeElement)||queue.contains(document.activeElement))return;
        workflow.tasks=[...feed.tasks,...workflow.tasks.filter(t=>t.kind!=='review')];
        workflow.counts={...workflow.counts,review:feed.tasks.length,reconcile:feed.count};
        renderWork();showFileTasks();
      }
      feedKey=key;
    }catch{
      if(current(owner)&&tab===active&&seq===alertSeq){syncFault=true;$('intelWatchTop').textContent='Sync delayed';refreshOverview();}
    }finally{syncBusy=false;}
  }
  let deskBusy=false,deskState=null,deskSeq=0;
  async function loadVoiceDesk(enable=null,number=null) {
    const owner=uid;
    if(!current(owner)||deskBusy)return;
    const seq=++deskSeq;
    deskBusy=true;
    const status=$('ixVoiceDeskStatus'),toggle=$('ixVoiceDeskToggle'),save=$('ixVoiceDeskSave'),select=$('ixVoiceDeskBroker'),phone=$('ixVoiceDeskPhone');
    toggle.disabled=save.disabled=true;
    status.textContent='Checking broker voice desk…';
    try {
      const state=check(await db.rpc('vfc_admin_voice_desk',{p_enable:enable}));
      const brokers=check(await db.rpc('vfc_admin_voice_desk_numbers',number||{p_broker:null,p_number:null}));
      if(!current(owner)||seq!==deskSeq)return;
      deskState=state;
      $('ixVoiceDeskBadge').textContent=state.enabled?'Enabled':'Paused';
      toggle.textContent=state.enabled?'Pause Broker Desk':'Enable Broker Desk';
      const eligible=brokers.filter(b=>b.eligible).length;
      status.textContent=eligible+' of '+brokers.length+' active brokers have unique registered numbers · '+state.requestsToday+' verification requests in the last 24 hours.';
      const selected=select.value;
      select.replaceChildren(new Option('Choose broker',''));
      for(const b of brokers)select.add(new Option((b.name||'Broker')+' · '+(b.eligible?'Ready':'Verify number')+(b.last4?' · •••• '+b.last4:''),b.id));
      if(brokers.some(b=>b.id===selected))select.value=selected;
      if(number)phone.value='';
    } catch(e) {
      if(current(owner))status.textContent=e?.message||'Broker voice desk unavailable.';
    } finally {
      deskBusy=false;
      if(current(owner)){toggle.disabled=!deskState;save.disabled=!deskState;}
    }
  }
  $('ixVoiceDeskToggle').onclick=()=>{
    if(!deskState||deskBusy)return;
    const next=!deskState.enabled;
    if(next&&!confirm('Enable the broker voice desk? Only broker-requested secure callbacks may access published file statuses; Twilio and OpenAI usage applies when the inbound line is active.'))return;
    void loadVoiceDesk(next);
  };
  $('ixVoiceDeskRefresh').onclick=()=>void loadVoiceDesk();
  $('ixVoiceDeskSave').onclick=()=>{
    const id=$('ixVoiceDeskBroker').value,raw=$('ixVoiceDeskPhone').value.replace(/\D/g,'');
    const phone=raw.length===10?'+1'+raw:'+'+raw;
    if(!id||!/^\+1[2-9]\d{2}[2-9]\d{6}$/.test(phone)){$('ixVoiceDeskStatus').textContent='Choose a broker and enter a valid North American phone number.';return;}
    if(!confirm('Confirm you verified this direct number belongs to the selected broker. A verification callback will go only to this number.'))return;
    void loadVoiceDesk(null,{p_broker:id,p_number:phone});
  };
  function view(next, focusId) {
    if (!Object.hasOwn(views,next)) return;
    const previous = active;
    if(previous==='operations'&&next!=='operations'){alertSeq++;$('reconcileRefresh').disabled=false;}
    active=next;
    for (const [name,id] of Object.entries(views)) $(id).hidden = name !== next;
    for (const b of modal.querySelectorAll('[data-intel-view]')) b.setAttribute('aria-pressed',String(b.dataset.intelView===next));
    modal.scrollTop=0;
    if (previous==='inbox' && next!=='inbox') resetLenderInbox();
    if (next==='inbox' && !inboxLoaded && !inboxBusy) void openMailFolder(mailFolder);
    if (next==='operations'){activeFilter='';void loadUnmatched(focusId);void refreshActions(true);}
    if (next==='settings') void loadVoiceDesk();
    if (next==='search' && !workflow) void loadWork();
    else if(next==='search'&&focused&&!$('ixFile').querySelector('textarea'))showFileTasks();
  }
  function open(initialView="operations") {
    if (modal.open) return;
    modal.showModal();
    clearInterval(syncTimer);syncTimer=setInterval(tick,15000);
    view(initialView);
    void intelligenceConnectionAction('status');
    void loadIntelWatch();
  }
  function watch(data) {
    lastWatch=data;
    const b=$('intelWatchTop');
    b.textContent=data.enabled?'Alerts on':'Alerts paused';
    b.dataset.on=String(!!data.enabled);
    b.title=[data.last_result,data.last_scan_at?'Last scan '+when(data.last_scan_at):''].filter(Boolean).join(' · ');
  }
  function connection(ok) {
    connected=ok;
    $('intelConnectHint').hidden=ok;
    if (!ok) {
      invalidate();
      resetLenderInbox();
      if(active==='inbox')$('inboxStatus').textContent='Connect your Admin inbox under Settings.';
    }
    syncAnalyze();
  }
  function countAlerts(count,matched=workflow?.tasks?.filter(t=>t.kind==='review').length||0) {
    reviewCount=Number(count)||0;
    const total=Math.max(0,reviewCount+matched-$('reconcileRows').querySelectorAll('article[data-saved]').length);
    $('intelQueueTop').textContent=String(total);
    $('intelQueueTop').hidden=!total;
    $('reconcileCount').textContent='('+total+')';
  }
  function refreshDesk() {
    if (!modal.open) return;
    if(active==='operations')void loadUnmatched();else void loadWork();
  }
  function invalidate() {
    aiSeq++; aiBusy=false; results.replaceChildren();
    $('ixRun').textContent='AI summary';$('ixProgress').textContent='Check status';
  }
  function resetFile() {
    focused=null; savedLatest=null; fileSeq++; invalidate();
    briefSeq++;briefBusy=false;briefRetry=false;$('ixBrief').hidden=true;$('ixBrief').replaceChildren();
    $('ixFile').hidden=true; $('ixFile').replaceChildren();
    snapshot.replaceChildren(); matches.replaceChildren();
    $('intelligenceAliases').value='';
  }
  function clear() {
    search.value=''; resetFile(); $('ixClear').hidden=true;
    $('ixAnalyze').hidden=true; $('workflowPanel').hidden=false;
    renderWork(); modal.scrollTop=0; search.focus({preventScroll:true});
  }

  // Search by a precise VFC reference, legal name or all of the words in a query.
  // Normalized suggestions never authorize an AI search or change a file association.
  function findFiles(query, list=apps) {
    const text=norm(query), terms=text.split(' ').filter(Boolean);
    const ref=text.match(/^(?:vfc\s*)?0*(\d+)$/);
    const rows=[];
    for(const a of list){
      const name=norm(a.business_name);
      const exactRef=ref && String(a.application_number)===ref[1];
      const exactName=!!key(query) && key(a.business_name)===key(query);
      const words=[name,norm(reference(a.application_number))].join(' ');
      const score=exactRef?0:name===text?1:exactName?2:name.startsWith(text)?3:terms.every(t=>words.includes(t))?4:10;
      if(score<10)rows.push({a,score,exact:!!(exactRef||exactName)});
    }
    return rows.sort((a,b)=>a.score-b.score||time(b.a.submitted_at)-time(a.a.submitted_at));
  }
  function queryState() {
    const value=search.value.trim(), found=focused||!norm(value)?[]:findFiles(value);
    const exact=found.filter(x=>x.exact);
    const referenceOnly=/^(?:vfc[\s#-]*)?\d+$/i.test(value)||/^vfc(?:$|\s*[-#]|\s+\d)/i.test(value);
    const manual=!focused && !referenceOnly && !found.length && value.length<=100 && norm(value).replace(/\s/g,'').length>=3 && /\p{L}/u.test(value) && !value.includes('@');
    return {value,found,exact,manual,referenceOnly};
  }
  function syncAnalyze() {
    const {manual}=queryState();
    const target=focused?.business_name?.trim();
    $('ixAnalyze').hidden=!connected || !(focused ? target?.length>=3 && target.length<=100 : manual);
    $('ixAdvanced').hidden=$('ixAnalyze').hidden;
    if(!focused)$('ixAdvanced').open=!!manual;
    $('ixProgress').hidden=!focused;
    $('ixProgress').disabled=$('ixRun').disabled=aiBusy||intelligenceBusy;
    $('ixTarget').textContent=focused?'Lender updates · '+reference(focused.application_number):'Email search only';
    const days=$('intelligenceDays').selectedOptions[0]?.textContent;
    $('ixRange').textContent=[days,$('intelligenceSender').value.trim()||'All senders',$('intelligenceAliases').value.trim()?'Aliases included':null].filter(Boolean).join(' · ');
  }
  function suggest() {
    resetFile();
    const {value,found,exact,manual,referenceOnly}=queryState();
    $('ixClear').hidden=!value;
    $('workflowPanel').hidden=!!value;
    syncAnalyze();
    if(!value){renderWork();return;}
    let hint=found.length?'Choose a file to see its decisions.':'No matching submitted file.';
    if(exact.length>1)hint='Multiple files match. Choose the correct VFC number before analyzing emails.';
    else if(!found.length&&referenceOnly)hint='No matching VFC number. Check the reference or search by business name.';
    else if(!found.length&&manual)hint+=' Check the full business name before searching email.';
    matches.append(el('p',hint,'ix-info'));
    let limit=0;
    function more() {
      for(const {a} of found.slice(limit,limit+8)){
        const b=button('',()=>select(a.id),'ix-choice');
        b.append(row(a.business_name,[reference(a.application_number),fmtDate(a.submitted_at),label(a.status),a.qa_test?'TEST':''].filter(Boolean).join(' · ')),el('span','Review ›'));
        matches.append(b);
      }
      limit+=8;
      if(found.length>limit)matches.append(button('Show more matches',e=>{e.currentTarget.remove();more();}));
    }
    more();
  }
  async function select(id) {
    const owner=uid, seqNo=++fileSeq;
    if(!apps.some(a=>a.id===id)){
      try{await refreshApplications();}catch{}
      if(!current(owner)||seqNo!==fileSeq)return;
    }
    const app=apps.find(a=>a.id===id);
    if(!app){$('workflowStatus').textContent='This file is unavailable. Refresh the file list.';return;}
    resetFile(); focused=app;$('ixAdvanced').open=false;
    view('search');
    search.value=app.business_name;
    $('ixClear').hidden=false;
    $('workflowPanel').hidden=true;
    const header=$('ixFile'); header.hidden=false;
    const line=el('div',null,'ix-bar');
    line.append(row(app.business_name,[reference(app.application_number),label(app.status),fmtDate(app.submitted_at),app.qa_test?'TEST':''].filter(Boolean).join(' · ')),
      button('Open file',()=>goToFile(app.id,'lenderDecisionDisclosure'),'btn secondary'));
    header.append(line);
    if (apps.filter(a=>key(a.business_name)===key(app.business_name)).length>1){
      header.append(el('p','Multiple files share this name. Email analysis is restricted to this file’s reference.','ix-warning'));
    }
    showFileTasks();
    syncAnalyze();
    void brief(app);
    await loadSaved(app,true);
  }
  async function refreshApplications(){await refresh(false);}
  async function goToFile(id,panelId,entry) {
    const owner=uid;
    if(!apps.some(a=>a.id===id))await refreshApplications();
    if(!current(owner)||!apps.some(a=>a.id===id))return;
    modal.close();
    try{
      await openDeal(id);
      if(uid!==owner||selected!==id)return;
      if(entry && typeof $('lenderDecisionDisclosure')?.reviewEntry==='function'){
        $('lenderDecisionDisclosure').reviewEntry(entry);
        return;
      }
      const panel=$(panelId);
      if(panel){panel.open=true;panel.scrollIntoView({block:'start'});}
    }catch(error){if(uid===owner)$('notice').textContent=error.message;}
  }
  async function showUpdate(b,t) {
    const owner=uid, id=t.application.id;
    const live=()=>current(owner)&&b.isConnected&&focused?.id===id;
    if(!live())return;
    b.disabled=true;b.textContent='Checking update…';
    try{
      const cacheKey=[owner,'linked',t.notification_id,id].join('|');
      const data=alertCache.get(cacheKey)||await intelligenceAction({action:'alert_source',application_id:id,notification_id:t.notification_id});
      if(!live())return;
      if(data.connected===false)throw Error('Connect the admin inbox in Settings.');
      if(!data.lender||data.application_id!==id||data.notification_id!==t.notification_id)throw Error('Update unavailable. Please refresh.');
      alertCache.set(cacheKey,data);
      const note=el('p',[intelFullName(data.lender),data.summary||data.kind].filter(Boolean).join(' · '));
      b.replaceWith(note);if(data.thread)originalConversation(note.parentNode,data.thread);
      if(data.message_id)inlineLenderReply(note.parentNode,data.message_id,id);
    }catch(error){
      if(!live())return;
      b.disabled=false;b.textContent='Retry';
      b.parentNode.querySelector('.ix-lookup-error')?.remove();
      b.before(el('p',error.message,'ix-lookup-error'));
    }
  }
  const checks=new Map();
  function replyFor(t){
    if(t.next)return '';
    const check=checks.get(t.application.id);
    const signal=check?.signals?.[intelFullName(t.title)];
    return signal&&vfcOperations.day(signal.date)>=vfcOperations.day(t.date)?signal.note:'';
  }
  function threadButton(app,lender){
    return button('Reply to package',async e=>{
      const b=e.currentTarget;
      const box=el('div',null,'ix-followup-draft'),area=el('textarea');
      area.rows=5;area.placeholder='Write a reply to the original submission';
      area.setAttribute('aria-label','Reply to '+lender);
      box.append(area);b.disabled=true;
      const host=b.closest('.ix-task')||b.closest('article')||b;
      host.after(box);
      const close=button('Close reply',()=>{if(!area.value.trim()||area.readOnly||confirm('Discard this reply?')){box.remove();b.disabled=false;}});
      box.append(close);
      await prepareAdminReply(box,area,{source:'package',application_id:app.id,lender});
      if(box.isConnected)box.scrollIntoView({block:'nearest'});
    });
  }
  function showFileTasks() {
    $('ixFile').querySelector('.ix-file-tasks')?.remove();
    if(!focused)return;
    const tasks=vfcOperations.plan(workflow?.tasks||[],apps).list.filter(t=>t.application.id===focused.id && t.kind!=='offers');
    if(!tasks.length)return;
    const box=el('div',null,'ix-file-tasks');
    for(const t of tasks){
      const item=el('div',null,'ix-task');
      const copy=row(taskName(t),taskDetail(t));
      item.append(copy);
      if(t.notification_id){
        const viewAlert=button('View alert',e=>showUpdate(e.currentTarget,t));
        copy.append(viewAlert);
        if(['Lender question','Possible document request'].includes(t.title)&&tasks.filter(x=>x.notification_id).indexOf(t)<3)queueMicrotask(()=>{if(viewAlert.isConnected&&active==='search')void showUpdate(viewAlert,t);});
        item.append(button('Mark reviewed',async e=>{
          const b=e.currentTarget,owner=uid;
          b.disabled=true;
          try{
            check(await db.rpc('mark_notification_read',{p_notification:t.notification_id}));
            if(!current(owner))return;
            workflow.tasks=workflow.tasks.filter(task=>task.notification_id!==t.notification_id);
            countAlerts(reviewCount);showFileTasks();renderWork();void notifications();
          }catch{b.disabled=false;b.textContent='Retry review';}
        }));
      }else if(t.next){
        if(t.next.state==='contracts'&&t.bucket==='followup'&&t.action&&!workflow.limited&&!workError&&vfcOperations.stillPending(t,savedLatest)&&!tasks.some(other=>other.kind==='review')){
          item.append(button('Draft follow-up',e=>toggleDraft(e.currentTarget,t,item)));
        }else if(t.next.state==='unchecked')item.append(button('Retry check',()=>loadWork()));
        else item.append(threadButton(t.application,t.title));
      }else if(t.kind==='documents')item.append(button('Documents',()=>goToFile(t.application.id,'adminDocumentDisclosure')));
      else if(t.bucket==='followup'&&t.action&&!workflow.limited&&!workError){
        if(!vfcOperations.stillPending(t,savedLatest))copy.append(el('p',savedLatest?'Check the latest decision first.':'Confirm the latest lender status below.'));
        else if(tasks.some(other=>other.kind==='review'))copy.append(el('p','Review the alert first.'));
        else if(replyFor(t))item.append(threadButton(t.application,t.title));
        else if(checks.get(focused.id)?.limited){
          copy.append(el('p','Check the original thread before following up.'));
          item.append(threadButton(t.application,t.title));
        }else if(!checks.get(focused.id)?.complete||Date.now()-checks.get(focused.id).at>300000){
          item.append(button('Check replies',async e=>{
            if(!connected){copy.append(el('p','Connect the admin inbox in Settings.'));return;}
            const b=e.currentTarget;b.disabled=true;b.textContent='Checking…';
            try{await analyze(e,true,true);}finally{b.disabled=false;b.textContent='Check replies';}
          }));
        }else item.append(button('Draft follow-up',e=>toggleDraft(e.currentTarget,t,item)));
      }
      box.append(item);
    }
    $('ixFile').append(box);
  }
  // Prepare a local draft and independently verify the original Gmail thread.
  function toggleDraft(b,t,item) {
    if(item.nextElementSibling?.classList.contains('ix-followup-draft')){
      item.nextElementSibling.remove();b.textContent='Draft follow-up';b.setAttribute('aria-expanded','false');return;
    }
    const box=el('div',null,'ix-followup-draft'), area=el('textarea');
    const lender=intelFullName(t.title);
    area.setAttribute('aria-label','Follow-up draft for '+lender);
    area.value=['Hello '+lender+' team,',t.next?.state==='contracts'?'Could you please confirm whether the contracts for '+t.application.business+' have been issued for signature? Please let us know if anything is still outstanding.':'Could you please share a status update on the financing application for '+t.application.business+'? Please let us know if you need anything further from us.','Thank you,\nVancouver Finance Company Inc.'].join('\n\n');
    const bar=el('div',null,'ix-bar'), msg=el('p','Check the latest email first.','ix-info');
    msg.setAttribute('role','status');
    bar.append(msg,button('Copy draft',async()=>{
      try {await navigator.clipboard.writeText(area.value);msg.textContent='Draft copied.';}
      catch {area.select();msg.textContent='Text selected. Use Copy on your device.';}
    }));
    msg.textContent='Review your follow-up before sending.';
    box.append(area,bar);item.after(box);
    void prepareAdminReply(box,area,{source:'package',application_id:t.application.id,lender:t.title});
    b.textContent='Close draft';b.setAttribute('aria-expanded','true');
  }
  async function loadSaved(app,reuse=false) {
    const request=++fileSeq, owner=uid;
    savedLatest=null;showFileTasks();
    const live=()=>current(owner)&&request===fileSeq&&focused?.id===app.id;
    snapshot.textContent='Loading saved decisions…';
    try{
      const data=reuse?{application_id:app.id,events:await historyFor(app.id)}:await intelligenceAction({action:'lender_events',application_id:app.id});
      if(!live())return;
      if(data.application_id!==app.id)throw Error('The saved records did not match this file.');
      const rows=[...latestLenderRecords(data.events||[]).values()].map(list=>list[0]);
      savedLatest=rows;histories.set(app.id,{at:Date.now(),value:Promise.resolve(rows)});showFileTasks();
      const head=el('div',null,'ix-bar');
      head.append(el('h3','Saved decisions'),button('Refresh',()=>loadSaved(app)));
      snapshot.replaceChildren(head);
      if(!rows.length){snapshot.append(el('p','No decisions saved yet.','ix-info'));return;}
      if(data.events.length>=200)snapshot.append(el('p','Latest 200 updates only.','ix-info'));
      for (const event of rows) {
        const card=el('article',null,'ix-record'), line=el('div',null,'ix-bar');
        const status=el('span',label(event.status),'ix-tag');
        status.dataset.kind=offerStatus(event)?'offers':event.status;
        line.append(el('strong',intelFullName(event.lender)),status);
        const terms=[fmtDate(event.decision_date)];
        if(offerStatus(event)&&event.amount!=null)terms.push(offerAmount(event));
        if(event.term)terms.push(event.term);
        if(event.payment!=null)terms.push(offerMoney(event.payment)+(event.frequency?' '+event.frequency:' per payment'));
        if(event.net_funding!=null)terms.push('Net '+offerMoney(event.net_funding));
        card.append(line,el('p',terms.filter(Boolean).join(' · ')));
        if(event.reason)card.append(el('p',event.reason,'ix-reason'));
        card.append(threadButton(app,event.lender));
        snapshot.append(card);
      }
    }catch(error){if(live())snapshot.replaceChildren(el('p',error.message,'ix-warning'),button('Retry saved decisions',()=>loadSaved(app)));}
  }
  function taskName(t) {
    if(t.next)return vfcOperations.nextLabel(t.next,t.bucket==='followup')+' · '+intelFullName(t.title);
    if(t.kind==='followup'&&replyFor(t))return replyFor(t)+' · '+intelFullName(t.title);
    if(t.bucket==='verify')return 'Verify date · '+intelFullName(t.title);
    if(t.kind==='review')return t.title||'Lender alert';
    if(t.kind==='documents')return t.checklist?'Collect '+t.title:'Documents requested by '+intelFullName(t.title);
    if(t.kind==='funding')return 'Confirm funding with '+intelFullName(t.title);
    if(t.kind==='followup')return (t.bucket==='upcoming'?'Waiting for ':'Check replies from ')+intelFullName(t.title);
    return intelFullName(t.title)+' · '+t.detail.replace(/^Saved offer [—–-] /i,'');
  }
  function taskDetail(t) {
    if(t.next){
      if(t.due)return [t.next.state==='contracts'?'Proceed confirmation sent':'Reply sent',fmtDate(t.next.at),vfcOperations.dueLabel(t.due,vfcOperations.day(Date.now()))].join(' · ');
      return t.next.state==='unchecked'?'Refresh to check the current conversation.':fmtDate(t.next.at);
    }
    if(t.kind==='review')return '';
    if(t.kind==='followup'&&replyFor(t))return 'Review email';
      if(t.bucket==='verify')return 'Date missing or invalid';
    if(t.due){
      const due=vfcOperations.dueLabel(t.due,vfcOperations.day(Date.now()));
      if(t.kind==='followup'){
        
        const status=t.detail?.includes('underwriting')?'Underwriting':'Submitted';
        return [status+' '+fmtDate(t.date),due].join(' · ');
      }
      return due;
    }
    return fmtDate(t.date);
  }
  function renderWork(){
    const filtersRoot=$('ixFilters');
    if(!workflow)return;
    filtersRoot.replaceChildren();queue.replaceChildren();
    const group=new Map(), counts=new Map();
    const {list,today}=vfcOperations.plan(workflow.tasks,apps);
    for(const t of list)if(t.kind==='followup'&&replyFor(t))t.bucket='verify';
    for(const t of list){
      const categories=['all'];
      if(!t.test || t.kind==='review')categories.push(t.bucket);
      if(t.action)categories.push('today');
      for(const k of categories){
        if(!counts.has(k))counts.set(k,new Set());
        counts.get(k).add(t.application.id);
      }
      if(!categories.includes(filter))continue;
      if(!group.has(t.application.id))group.set(t.application.id,[]);
      group.get(t.application.id).push(t);
    }
    for(const [id,name] of Object.entries(filters)){
      const n=counts.get(id)?.size||0;
      if(!n&&id!=='all'&&id!==filter)continue;
      const b=button(name+' ',()=>{filter=id;shown=12;renderWork();},'ix-filter');
      b.append(el('span',String(n)));b.setAttribute('aria-pressed',String(id===filter));
      filtersRoot.append(b);
    }
    const dueCount=counts.get('today')?.size||0;
    const dayText=new Date(today).toLocaleDateString('en-CA',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
    $('ixDailyLine').textContent=dayText+' · '+dueCount+' '+(dueCount===1?'file needs':'files need')+' attention'+(reviewCount?' · '+reviewCount+' unmatched alert'+(reviewCount===1?'':'s'):'');
    $('ixRule').hidden=!list.some(t=>t.kind==='followup'&&t.due&&(filter==='all'||filter===t.bucket||filter==='today'&&t.action));
    $('workflowStatus').textContent=[workError,workflow.limited?'Recent records only. Search by file number to check other files.':''].filter(Boolean).join(' ');
    for(const tasks of [...group.values()].slice(0,shown)){
      const t=tasks[0], a=t.application;
      const b=button('',()=>select(a.id),'ix-work');
      const meta=el('div',null,'ix-meta');
      const tag=el('span',({review:'Lender alert',offers:'Saved offer',followup:t.next?.state==='contracts'?'Contracts due for review':'Follow-up due'})[t.bucket]||filters[t.bucket],'ix-tag');
      tag.dataset.kind=t.bucket;
      meta.append(tag,el('span',reference(a.number)+(a.test?' · TEST':'')));
      const copy=row(a.business,taskName(t));
      const end=el('div',null,'ix-date');
      end.append(el('span',t.kind==='followup'&&t.due&&!replyFor(t)?vfcOperations.dueLabel(t.due,today):taskDetail(t)));
      if(tasks.length>1)end.append(el('strong','+'+(tasks.length-1)+' more'));
      b.append(meta,copy,end,el('span','›','ix-arrow'));
      queue.append(b);
    }
    if(group.size>shown)queue.append(button('Show more files ('+(group.size-shown)+')',()=>{shown+=12;renderWork();}));
    if(!group.size)queue.append(row(filter==='all'?'No files waiting for review':'No files in this view',reviewCount?'See Alerts for unmatched emails.':'You can still look up a submitted file above.','ix-empty'));
  }
  async function loadWork(quiet=false){
    const req=++workSeq, owner=uid, live=()=>current(owner)&&req===workSeq;
    if(!live())return;
    void showCheckTime(live);
    const b=$('workflowRefresh'), status=$('workflowStatus');
    b.disabled=true;if(!quiet)status.textContent='Checking files and lender replies…';
    try{
      const data=await intelligenceAction({action:'workflow_actions'});
      if(!live())return;
      if(!Array.isArray(data.tasks))throw Error('Review queue unavailable.');
      workChecked=Date.now();workError='';
      workflow=data;
      if(active!=='operations')countAlerts(data.counts?.reconcile);
      renderWork();showFileTasks();return data;
    }catch(error){if(live()){
      workChecked=Date.now();
      workError=error.message+(workflow?' Showing the last loaded records.':' Try Refresh.');
      status.textContent=workError;
      if(workflow)showFileTasks();
    }}
    finally{if(live())b.disabled=false;}
  }

  function report(root,data,business,draft,fileReview=false) {
    if(data.more || data.application_scope_limited){
      const reasons=data.analysis_unavailable?'Full analysis is temporarily unavailable. Try again to check the other lenders.':data.application_scope_limited?'Messages with missing or conflicting file references may have been excluded.':data.coverage==='length'?'Some long emails were shortened. Open the original thread to check the remaining text.':'Some messages may be missing. Check the original thread or narrow the search.';
      root.append(el('p',reasons,'ix-warning'));
    }
    if(typeof data.summary!=='string'||!data.summary.trim()){
      root.append(el('p','No analysis was returned. Check your connection and try again.','ix-warning'));
      return;
    }
    if(data.analyzed_count===0){
      if(fileReview){
        renderIntelligenceReport(root,'REVIEW NOTES\nNo verified update matched this application. Check the file reference and date range.',business,null,false,true);
        return;
      }
      root.append(row('No matching update','Check the business name, file reference and date range.','ix-empty'));
      return;
    }
    renderIntelligenceReport(root,data.summary,data.business||business,draft,data.assisted!==false,fileReview);
  }
  async function analyze(e,statusOnly=false,preflight=false){
    e.preventDefault();
    if(!uid||aiBusy||intelligenceBusy)return;
    const {manual,value,exact,found}=queryState();
    if(!focused&&!manual){
      if(exact.length===1)await select(exact[0].a.id);
      else if(!exact.length && found.length===1)await select(found[0].a.id);
      else matches.querySelector('button')?.focus();
      return;
    }
    if(!connected || $('ixAnalyze').hidden)return;
    const owner=uid, app=focused, business=app?app.business_name.trim():value;
    const aliases=$('intelligenceAliases').value.split(',').map(s=>s.trim()).filter(Boolean);
    if(statusOnly&&!app)return;
    if(!statusOnly&&(aliases.length>8 || aliases.some(s=>s.length<3||s.length>100))){
      results.textContent='Enter up to eight aliases, each 3–100 characters long.';return;
    }
    const target=app?fileLabel(app):business+' (no linked file)';
    if(!statusOnly&&!confirm('Analyze matching lender emails for '+target+' with OpenAI? Confirm VFC is authorized to process this correspondence. No status changes or messages will be sent.'))return;
    const request=++aiSeq, live=()=>current(owner)&&aiSeq===request;
    aiBusy=true;syncAnalyze();
    if(statusOnly)$('ixProgress').textContent='Checking…';else $('ixRun').textContent='Analyzing…';
    results.textContent='Checking lender updates…';
    try{
      const data=await intelligenceAction(statusOnly?{action:'lender_progress',application_id:app.id,days:preflight?0:Number($('intelligenceDays').value)}:{action:'summarize',confirm_authorized:true,query:business,
        ...(app?{application_id:app.id}:{}),aliases,sender:$('intelligenceSender').value.trim(),days:Number($('intelligenceDays').value)});
      if(!live())return;
      if(data.connected===false){connection(false);return;}
      if((data.business && data.business!==business)||(data.application_id||null)!==(app?.id||null)){
        throw Error('The analysis did not match this file. Check the borrower and try again.');
      }
      if(app){
        const prev=checks.get(app.id);
        const complete=statusOnly&&!data.more&&data.analyzed_count>0&&(preflight||Number($('intelligenceDays').value)===0);
        checks.set(app.id,{at:Date.now(),complete,limited:preflight&&!complete,signals:{...prev?.signals,...data.signals}});
        showFileTasks();if(workflow)renderWork();
      }
      results.replaceChildren(el('p',intelCoverage(data),'ix-info'));
      report(results,data,business,app&&!statusOnly?entry=>goToFile(app.id,'lenderDecisionDisclosure',entry):null);
      if(active==='search')results.scrollIntoView({block:'nearest'});
    }catch(error){if(live())results.textContent=error.message;}
    finally{if(live()){aiBusy=false;$('ixRun').textContent='AI summary';$('ixProgress').textContent='Check status';syncAnalyze();}}
  }

  // Never preselect or link an application. Rank exact name/reference evidence for manual verification.
  function picker(parent, names, refs) {
    const identifiers=[...new Set(refs.map(String))], keys=[...new Set(names.map(key).filter(Boolean))];
    const appList=apps.filter(a=>a.submitted_at);
    const candidates=appList.filter(a=>(identifiers.length||keys.length) &&
      identifiers.every(ref=>ref===String(a.application_number))&&keys.every(name=>name===key(a.business_name)));
    const hint=candidates.length===1?'Possible match · '+fileLabel(candidates[0]):
      candidates.length?'Several matches. Check the VFC number.':
      keys.length && identifiers.length?'Name and VFC number don’t match. Check both before linking.':'No exact match. Verify the borrower before linking.';
    parent.append(el('p',hint,candidates.length===1?'ix-info':'ix-warning'));
    const filterInput=el('input');filterInput.type='search';filterInput.autocomplete='off';
    filterInput.placeholder='Find a business or VFC number';filterInput.setAttribute('aria-label','Filter client files');
    const choice=el('select');choice.required=true;choice.setAttribute('aria-label','Choose a client file');
    const ranked=[...candidates,...appList.filter(a=>!candidates.includes(a))];
    function update(){
      const value=filterInput.value.trim();
      const list=value?findFiles(value,ranked).map(x=>x.a):ranked;
      choice.replaceChildren(new Option(list.length?'Choose a client file':'No matching files',''));
      for(const a of list)choice.add(new Option((candidates.length===1&&a===candidates[0]?'Suggested · ':'')+fileLabel(a),a.id));
    }
    filterInput.oninput=update;
    update();parent.append(filterInput,choice);return choice;
  }
  const alertCache=new Map();
  const shortDecision=kind=>({
    'Possible lender approval or offer':'Possible approval or offer',
    'Possible lender decline':'Possible decline',
    'Possible conflicting lender decisions':'Conflicting decisions — verify email',
    'Possible lender revision declined':'Revised terms may have been declined',
    'Possible approval with revision declined':'Possible approval — revision may be declined'
  })[kind]||kind||'Possible lender update';
  const companyName=name=>String(name).replace(/\b\w/g,c=>c.toUpperCase()).replace(/\b(bc|usa|llc|ab|on)\b/gi,c=>c.toUpperCase());
  async function loadUnmatched(focusId,scan=false,feed=null){
    const owner=uid,req=feed?alertSeq:++alertSeq,root=$('reconcileRows');
    const live=()=>current(owner)&&active==='operations'&&req===alertSeq;
    const status=$('reconcileStatus'),refresh=$('reconcileRefresh');
    if(!feed){status.textContent='Loading alerts…';if(scan)root.replaceChildren();$('ixHealth').textContent='Checking for updates…';}refresh.disabled=true;
    try{
      let scanNote='';
      if(scan){
        if($('intelWatchTop').dataset.on==='true'){
          status.textContent='Checking lender email…';
          try{
            const result=await intelligenceAction({action:'watch_scan_now'});
            scanNote=result.skipped?'A scan is already running.':!result.ok?'Scan unavailable. Showing saved alerts.':result.partial?'Some emails still need checking.':result.receipts===false?'Alerts checked. Receipt check incomplete.':(result.count||0)+' new alerts';
            if(live()){void notifications();void loadIntelWatch();}
          }catch{scanNote='Could not scan email. Showing saved alerts.';}
        }else scanNote='Showing saved alerts. Check alert settings to enable scanning.';
        if(!live())return;
      }
      const data=feed||await intelligenceAction({action:'alert_feed'});
      if(!live())return;
      if(!data||!Array.isArray(data.items)||!Array.isArray(data.tasks))throw Error('Could not sync alerts. Retrying automatically.');
      syncFault=false;reflectScan(data.watch);syncStamp=Date.now();feedKey=feedSignature(data);
      const pending=data.items,matched=data.tasks,work=data;
      status.dataset.limited=data.limited||data.count>pending.length?'yes':'';
      if(scan)void refreshActions(true);
      if(workflow){
        workflow.tasks=[...matched,...workflow.tasks.filter(t=>t.kind!=='review')];
        workflow.counts={...workflow.counts,review:matched.length,reconcile:data.count};
      }
      const items=[...pending.map(x=>({...x,created_at:x.lender_received_at||x.created_at})),...matched.map(task=>({id:task.notification_id,created_at:task.date,task}))];
      const old=new Map([...root.querySelectorAll('article[data-alert]')].map(box=>[box.dataset.alert,box]));
      for(const box of old.values())if(!items.some(x=>x.id===box.dataset.alert&&!!x.task===(box.dataset.linked==='true'))) {old.delete(box.dataset.alert);box.remove();}
      for(const blank of root.querySelectorAll('.ix-empty'))blank.remove();
      items.sort((a,b)=>time(b.created_at)-time(a.created_at));
      if(focusId&&!items.some(i=>i.id===focusId))items.unshift({id:focusId});
      countAlerts(data?.count??work?.counts?.reconcile??pending?.length??0,matched.length);
      if(workflow)renderWork();
      const warnings=[];
      if(scanNote&&!/^0 new alerts/.test(scanNote))warnings.push(scanNote);
      if(!pending)warnings.push('Unmatched alerts unavailable. Refresh to retry.');
      if(!work)warnings.push('Linked alerts unavailable. Refresh to retry.');
      if(work?.limited)warnings.push('Recent records only. Check Inbox for older messages.');
      if(pending&&reviewCount>pending.length)warnings.push('Showing '+pending.length+' of '+reviewCount+' unmatched alerts. Review these to see more.');
      status.textContent=warnings.join(' ');

      const jobs=[];
      for(const item of items){
        const t=item.task,app=t?.application;
        const prev=old.get(String(item.id));
        const recheck=prev?.dataset.compared&&prev.children[1]?.hidden&&(!histories.has(prev.dataset.comparedFile)||Number(prev.dataset.compared)<Date.now()-90000);
        if(prev&&!recheck&&!prev.dataset.loading&&(!prev.dataset.retry||Number(prev.dataset.retry)>Date.now()||!prev.children[1].hidden))continue;
        prev?.remove();
        const box=el('article',null,'ix-record'),bar=el('div',null,'ix-bar'),body=el('div');
        box.dataset.alert=String(item.id);box.dataset.linked=String(!!t);box.dataset.received=String(time(item.created_at));
        box.dataset.file=app?.id||'';
        if(t?.title){box.dataset.category=category(t.title);box.dataset.tone=toneFor[box.dataset.category];}
        const heading=el('strong',app?.business||'Checking lender…');
        const summary=el('p',t?.title||'Checking email…');
        const copy=el('div',null,'ix-copy');copy.append(heading,summary);
        bar.append(copy);box.append(bar,body);
        const before=[...root.children].find(n=>+n.dataset.received<+box.dataset.received);
        root.insertBefore(box,before||null);body.hidden=true;
        const cacheKey=[owner,t?'linked':'pending',item.id,app?.id].join('|');
        let preview=null,busy=false;
        body.className='ix-more';
        let cta='Review';
        const review=button('Review',async()=>{
          if(!preview&&!body.childElementCount){await populate();if(!live())return;}
          body.hidden=!body.hidden;review.textContent=body.hidden?cta:'Hide';
          if(body.hidden||body.childElementCount)return;
          if(t)body.append(button('Open file',()=>select(app.id),'btn secondary'));
          if(preview)body.append(el('p',preview.summary||shortDecision(preview.kind||t?.title)));
          if(preview)originalConversation(body,preview.thread);
          if(t&&preview){
            void documentHints(body,app,preview.requested);
            decisionDraft(body,app,preview,item.id,live);
            if(preview.message_id)inlineLenderReply(body,preview.message_id,app.id,['questions','documents'].includes(box.dataset.category));
          }
          body.append(button(t?'Mark reviewed':'Dismiss',()=>resolve(null),'ix-link'));
          if(!preview){body.append(button('Retry',()=>{body.replaceChildren();body.hidden=true;review.click();},'ix-link'));return;}
          if(t)return;
          const names=preview.borrower_keys||[],refs=preview.references||[];
          if(preview.report){
            body.append(el('p','This report covers multiple clients. Review it in Gmail or dismiss this alert.','ix-info'));return;
          }
          const labels=preview.display_names?.length?preview.display_names:names;
          if(labels.length>1)body.append(el('p',labels.map(companyName).join(' / '),'ix-info'));
          if(refs.length)body.append(el('p',refs.map(reference).join(' · ')));
          if(preview.conflict||names.length>1||refs.length>1){
            body.append(el('p',refs.length>1?'The email has more than one VFC number. Check the original thread.':preview.issue||'The details do not agree. Verify the original email before matching.','ix-warning'));return;
          }
          const suggested=preview.suggested_id&&apps.find(a=>a.id===preview.suggested_id&&!a.qa_test);
          if(suggested)body.append(button('Verify & link '+fileLabel(suggested),()=>resolve(suggested),'btn secondary'));
          const choice=picker(body,names,refs);
          body.append(button('Link to file',()=>{
            if(!choice.reportValidity())return;
            const target=apps.find(x=>x.id===choice.value);if(target)void resolve(target);
          },'btn'));
        },'btn secondary');
        async function resolve(target){
          if(!live()||busy)return;
          if(t&&!confirm('Mark this alert for '+app.business+' as reviewed? This does not save a decision.'))return;
          if(!t&&!confirm(target?'Have you verified this email belongs to '+fileLabel(target)+'? Link for review only?':'Dismiss this alert without linking it?'))return;
          busy=true;
          const controls=[...box.querySelectorAll('button,input,select')];
          controls.forEach(b=>b.disabled=true);
          try{
            if(t)check(await db.rpc('mark_notification_read',{p_notification:t.notification_id}));
            else await intelligenceAction({action:'reconcile_resolve',queue_id:item.id,confirm_authorized:true,...(target?{application_id:target.id}:{dismiss:true})});
            if(!live())return;
            alertCache.delete(cacheKey);void notifications();await loadUnmatched();
          }catch(error){
            if(live()){busy=false;controls.forEach(b=>b.disabled=false);status.textContent=error.message||'Unable to update alert. Please retry.';}
          }
        }
        bar.append(review);
        async function populate(){
          if(!live()||busy)return;
          review.disabled=true;
          try{
            const v=alertCache.get(cacheKey)||await intelligenceAction(t?
              {action:'alert_source',application_id:app.id,notification_id:item.id}:
              {action:'reconcile_preview',queue_id:item.id});
            if(!live()||busy)return;
            if(!v||v.connected===false||(t&&(v.application_id!==app.id||v.notification_id!==item.id)))throw Error();
            preview=v;alertCache.set(cacheKey,v);
            const cat=category(v.kind||t?.title);
            box.dataset.category=cat;box.dataset.tone=toneFor[cat];box.dataset.lender=byLender(v.lender);
            cta=!t?'Check match':cat==='documents'?'Attach & reply':cat==='questions'?'Reply':!app.test&&v.lender&&v.lender!=='Other lender'&&['approvals','declines'].includes(cat)?'Review & save':'Review';
            review.textContent=cta;review.classList.add('ix-cta');
            delete box.dataset.retry;
            if(time(v.received_at))box.dataset.received=String(time(v.received_at));

            const names=v.borrower_keys||[];
            const company=app?.business||(v.report?'Inventory report':names.length===1?companyName(names[0]):v.display_names?.length?v.display_names.map(companyName).join(' / '):names.length?'Multiple companies':'Unidentified borrower');
            heading.textContent=(intelFullName(v.lender)||'Lender unknown')+' · '+company+(app?.test?' · TEST':'');
            summary.textContent=(v.summary||shortDecision(v.kind||t?.title)).replace(/^Possible lender /,'Possible ').replace(/^Possible approval or offer/,'Possible approval').replace(/^(Possible decline — [^,]+),.*/,'$1');
            summary.title=v.summary||summary.textContent;
            // A suggested file alone isn't proof. Require an unambiguous reference or exact legal name.
            const suggestion=!t&&cat==='approvals'&&!v.issue&&!v.conflict&&!v.report&&v.suggested_id&&apps.find(a=>a.id===v.suggested_id&&!a.qa_test);
            const exact=suggestion&&((v.references?.length===1&&Number(v.references[0])===Number(suggestion.application_number))||
              (names.length===1&&norm(names[0])===norm(suggestion.business_name)&&apps.filter(a=>norm(a.business_name)===norm(names[0])).length===1));
            const fileId=app?.id||(exact?suggestion.id:null);
            if(fileId&&['approvals','declines'].includes(cat)){
              box.dataset.comparedFile=fileId;
              box.dataset.compared=String(Date.now());
              try{
                const saved=currentDecision(await historyFor(fileId),v.lender);
                if(!live())return;
                if(saved){
                  const same=cat==='approvals'?offerStatus(saved):saved.status==='declined';
                  const state=cat==='approvals'?approvalState(saved,v):'';
                  if(state==='saved'&&item.id!==focusId){
                    box.dataset.saved='true';box.hidden=true;return;
                  }
                  const prefix={updated:'Updated approval',request:'Lender request',check:'Check possible update',saved:'Already saved'}[state];
                  if(state==='request'){box.dataset.category='documents';box.dataset.tone=toneFor.documents;}
                  const detail=prefix?summary.textContent.replace(/^Possible approval(?: · |$)/,''):summary.textContent;
                  const title=prefix||(same?'Compare saved terms':'Saved '+label(saved.status));
                  summary.textContent=detail?title+' · '+detail:title;
                  if(same&&t&&state!=='request'){cta='Compare';review.textContent=cta;}
                }
              }catch{box.dataset.incomplete='true';}
            }
            if(v.thread&&company!=='Unidentified borrower'&&!v.report)box.dataset.group=JSON.stringify([v.thread,heading.textContent,v.summary||v.kind,app?.id||'',!!v.conflict]);
          }catch{
            if(!live()||busy)return;
            box.dataset.retry=String(Date.now()+120000);heading.textContent=app?.business||'Unmatched email';
            summary.textContent=t?.title||'Details unavailable. Retry or check Inbox.';
            review.textContent='Review';
          }finally{if(live()&&!busy)review.disabled=false;}
        }
        review.disabled=true;box.dataset.loading='true';
        const job=async()=>{await populate();delete box.dataset.loading;if(live()&&item.id===focusId&&!t&&preview){review.click();box.scrollIntoView({block:'nearest'});}};
        job.key=cacheKey;job.request={id:item.id,app:app?.id||null};
        if(item.id===focusId)jobs.unshift(job);else jobs.push(job);
      }
      // Bound concurrent mailbox lookups. Switching tabs cancels queued work.
      renderReminders();refreshOverview();
      async function worker(){
        while(live()&&jobs.length){
          const group=jobs.splice(0,5);
          const missing=group.filter(j=>!alertCache.has(j.key));
          if(missing.length>1){
            try{
              const res=await intelligenceAction({action:'alert_batch',items:missing.map(j=>j.request)});
              if(!live())return;
              if(res.results?.length===missing.length)missing.forEach((j,i)=>{if(res.results[i])alertCache.set(j.key,res.results[i]);});
            }catch{/* Individual source checks remain available. */}
          }
          if(!live())return;
          await Promise.all(group.map(job=>job()));
          if(live())refreshOverview();
        }
      }
      await Promise.all([worker(),worker()]);
      if(!live())return;
      const rows=[...root.querySelectorAll('article[data-alert]')].sort((a,b)=>+b.dataset.received-+a.dataset.received);
      if(root.querySelector('.ix-more:not([hidden]),details[open]')||root.contains(document.activeElement))return;
      if(rows.length)root.replaceChildren(...rows);
      else for(const group of root.querySelectorAll('details'))group.remove();
      if(focusId)return;
      const groups=new Map();
      for(const box of [...root.children]){
        if(box.dataset.saved)continue;
        const key=box.dataset.group;
        if(!key)continue;
        if(!groups.has(key)){groups.set(key,{box,count:1});continue;}
        const entry=groups.get(key);
        if(!entry.more){
          entry.more=el('details',null,'ix-cluster');entry.label=el('summary',null,'ix-link');entry.more.append(entry.label);entry.box.after(entry.more);
        }
        entry.label.textContent=(entry.count++)+' more in this thread';
        entry.more.append(box);
      }
    }catch(error){if(live()){feedKey='';status.textContent=error.message;}}
    finally{if(req===alertSeq){refresh.disabled=false;renderReminders();refreshOverview();}}
  }
  modal.querySelectorAll('[data-intel-view]').forEach(b=>b.onclick=()=>view(b.dataset.intelView));
  $('intelWatchTop').onclick=()=>{view('settings');$('intelWatchPanel').open=true;};
  $('intelConnectShortcut').onclick=()=>{view('settings');modal.querySelector('.intel-connection-settings').open=true;};
  search.oninput=suggest;
  $('ixClear').onclick=clear;
  $('workflowRefresh').onclick=()=>loadWork();
  $('ixProgress').onclick=e=>analyze(e,true);
  $('ixAll').onclick=()=>{activeFilter='';refreshOverview();};
  $('reconcileRefresh').onclick=()=>{activeFilter='';histories.clear();alertCache.clear();void loadUnmatched(null,true);};
  $('intelligenceSearchForm').onsubmit=analyze;
  for (const id of ['intelligenceAliases','intelligenceSender','intelligenceDays']){
    $(id).oninput=()=>{invalidate();syncAnalyze();};
  }
  modal.addEventListener('close',()=>{
    resetLenderInbox();mailFolder='inbox';
    actionsSeq++;actionsBusy=false;actionData=null;actionError=false;actionsTime=0;lastWatch=null;activeFilter='';
    histories.clear();docLists.clear();summaries.clear();$('ixDue').replaceChildren();$('ixDaily').replaceChildren();$('ixHealth').textContent='Checking for updates…';
    clearInterval(syncTimer);feedKey='';syncStamp=0;inboxPending=false;
    checks.clear();alertCache.clear();$('reconcileRefresh').disabled=false;
    active='search'; workSeq++;alertSeq++; workflow=null;filter='all';shown=12;connected=false;
    workChecked=0;workError='';$('ixBotCheck').textContent='';$('ixDailyLine').textContent='';$('ixRule').hidden=true;
    $('workflowRefresh').disabled=false;
    resetFile();countAlerts(0);search.value='';$('ixClear').hidden=true;
    $('ixAnalyze').hidden=true;$('workflowPanel').hidden=false;$('intelligenceSearchForm').reset();
    queue.replaceChildren();$('ixFilters').replaceChildren();$('workflowStatus').textContent='';
    $('reconcileRows').replaceChildren();$('reconcileStatus').textContent='';
    $('intelDiagnosticResults').replaceChildren();$('intelWatchTop').removeAttribute('data-on');$('intelWatchTop').title='';
    modal.querySelectorAll('details[open]').forEach(el=>el.open=false);
  });
  function decisionSaved(id){
    histories.delete(id);summaries.delete(id);actionsTime=0;
    if(modal.open&&active==='operations')void loadUnmatched();
  }
  return {decisionSaved,open,view,select,connection,watch,report,picker,norm,syncAnalyze,tick,refresh:refreshDesk,inboxOpen:()=>active==='inbox'};
})();
