// VFC Admin. Calendar rules are shared by the live queue and the inbox metrics.
// The scheduled count uses the same third-weekday rule in vfc_refresh_operations_brief.
const vfcOperations = (() => {
  'use strict';
  const zone = 'America/Vancouver';
  const calendar = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const shortDate = new Intl.DateTimeFormat('en-CA', {timeZone:'UTC', month:'short', day:'numeric'});
  const clock = new Intl.DateTimeFormat('en-CA', {timeZone:zone, hour:'numeric', minute:'2-digit'});
  const dateOnly = /^\d{4}-\d\d-\d\d$/;
  const closed = new Set(['funded','withdrawn','declined','closed','draft','cancelled','rejected']);

  // Dates in the lender log are calendar dates. Checklist timestamps are instants.
  function day(value) {
    if (value == null || value === '') return '';
    const d = new Date(value);
    if (!Number.isFinite(d.getTime())) return '';
    if (typeof value === 'string' && dateOnly.test(value))
      return d.toISOString().slice(0,10) === value ? value : '';
    const parts = Object.fromEntries(calendar.formatToParts(d).map(p => [p.type,p.value]));
    return [parts.year,parts.month,parts.day].join('-');
  }
  function followupDate(value) {
    const start = day(value);
    if (!start) return '';
    const date = new Date(start + 'T00:00:00Z');
    for (let weekdays=0; weekdays<3; ) {
      date.setUTCDate(date.getUTCDate()+1);
      if (date.getUTCDay() % 6 !== 0) weekdays++;
    }
    return date.toISOString().slice(0,10);
  }
  function dueLabel(due, today) {
    if (!due) return 'Check date';
    if (due === today) return 'Due today';
    return (due < today ? 'Overdue · ' : 'Due ') + shortDate.format(new Date(due));
  }
  function nextLabel(next,due=false){
    return ({contracts:due?'Check contract status':'Awaiting contracts',response:due?'Check lender response':'Awaiting lender response',issued:'Review contract notice',contract_reply:'Review lender reply about contracts',review:'Review lender update',documents:'Review document request',unchecked:'Check email · scan incomplete'})[next?.state]||'';
  }
  function pendingLabel(event,now=Date.now()){
    if(event.next){
      const waiting=['contracts','response'].includes(event.next.state);
      const due=waiting?followupDate(event.next.at):'',today=day(now);
      return [nextLabel(event.next,!!due&&due<=today),due?dueLabel(due,today):''].filter(Boolean).join(' · ');
    }
    const status=String(event.status||'').replaceAll('_',' ');
    const display=status.charAt(0).toUpperCase()+status.slice(1);
    if(!['submitted','underwriting'].includes(event.status))
      return [display,event.decision_date].filter(Boolean).join(' · ');
    return display+' · '+dueLabel(followupDate(event.decision_date),day(now));
  }
  function stillPending(task,latest){
    if(!latest||task.kind!=='followup')return false;
    const matches=latest.filter(e=>e.lender===task.title);
    return matches.length===1 && ['submitted','underwriting'].includes(matches[0].status) &&
      !!day(task.date) && day(matches[0].decision_date)===day(task.date);
  }
  function plan(tasks, apps, now=Date.now()) {
    const today=day(now), files=new Map(apps.map(a=>[a.id,a]));
    const list=[];
    for (const t of tasks) {
      const file=files.get(t.application.id);
      const inactive=closed.has(file?.status) || !!file?.archived_at;
      // A genuine unread alert remains reviewable even if the file was closed.
      if (inactive && t.kind!=='review') continue;
      const test=!!(t.application.test || file?.qa_test);
      const reviewEmail=t.next&&!['contracts','response'].includes(t.next.state);
      const due=reviewEmail?'':t.kind==='followup' ? followupDate(t.next?.at||t.date) : day(t.due_at);
      const verify=!due && (t.kind==='followup' || !!t.due_at);
      const bucket=t.next?.state==='documents'?'documents':verify?'verify':due>today?'upcoming':t.kind;
      const action=!test && !inactive && !['upcoming','offers'].includes(bucket);
      const priority=test||inactive?9:
        bucket==='review'?0:verify?1:due && due<=today?2:
        ({documents:3,funding:4,offers:5,upcoming:6}[bucket] ?? 7);
      list.push({...t,bucket,due,action,priority,test});
    }
    list.sort((a,b)=>{
      if(a.priority!==b.priority)return a.priority-b.priority;
      const newest=['review','offers'].includes(a.kind) && a.kind===b.kind;
      const dateA=Date.parse(a.due||a.date)||0, dateB=Date.parse(b.due||b.date)||0;
      return newest ? dateB-dateA : dateA-dateB;
    });
    return {today,list};
  }
  function summary(brief, now=Date.now()) {
    const checked=Date.parse(brief?.checked_at);
    if (!Number.isFinite(checked) || now-checked>30*60000 || checked-now>5*60000 ||
        day(checked)!==day(now) || !['followups','documents','funding','offers']
          .every(k=>Number.isSafeInteger(brief[k]) && brief[k]>=0)) return null;
    const fileCount=(n,description)=>n+' file'+(n===1?'':'s')+' '+description;
    const parts=[brief.followups?fileCount(brief.followups,'due for follow-up'):'No follow-ups due'];
    if(brief.documents)parts.push(fileCount(brief.documents,'awaiting documents'));
    if(brief.funding)parts.push(fileCount(brief.funding,'to check for funding'));
    if(brief.offers)parts.push(fileCount(brief.offers,'with offers'));
    const next=day(brief.next_due);
    if(next>day(now))parts.push('Next follow-up '+shortDate.format(new Date(next)));
    return {text:parts.join(' · '),time:clock.format(new Date(checked))+' PT'};
  }
  return Object.freeze({nextLabel,day,followupDate,dueLabel,pendingLabel,stillPending,plan,summary});
})();
if (typeof module!=='undefined' && module.exports) module.exports=vfcOperations;
