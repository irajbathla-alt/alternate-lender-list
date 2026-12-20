const {test}=require('node:test');
const assert=require('node:assert/strict');
const ops=require('../admin/operations.js');
const now=Date.parse('2026-12-21T18:30:00Z');
const pending=(id,date)=>({kind:'followup',application:{id},date});
const documentTask=(id,due_at)=>({kind:'documents',application:{id},due_at});

test('third weekday after each day of the week, including weekends and month-end',()=>{
  const due=['17','18','21','22','23','23','23'];
  due.forEach((n,i)=>assert.equal(ops.followupDate('2026-12-'+(14+i)),'2026-12-'+n));
  assert.equal(ops.followupDate('2026-12-31'),'2027-01-05');
  assert.equal(ops.followupDate('2024-02-27'),'2024-03-01');
});
test('calendar dates are preserved and timestamps use Vancouver time',()=>{
  assert.equal(ops.day('2026-12-21'),'2026-12-21');
  assert.equal(ops.day('2026-12-22T02:00:00Z'),'2026-12-21');
  assert.equal(ops.day('2026-12-22T09:00:00Z'),'2026-12-22');
  assert.equal(ops.followupDate('2026-03-06'),'2026-03-11');
  for(const value of [null,undefined,'','invalid','2026-02-30'])assert.equal(ops.followupDate(value),'');
});
test('pending updates mature on the correct day, date errors stay reviewable',()=>{
  const items=[pending(1,'2026-12-17'),pending(2,'2026-12-16'),pending(3,null),pending(4,'2026-12-15')];
  const {list}=ops.plan(items,[],now);
  assert.deepEqual(list.map(t=>[t.application.id,t.bucket,t.action]),
    [[3,'verify',true],[4,'followup',true],[2,'followup',true],[1,'upcoming',false]]);
  assert.equal(ops.dueLabel(list[2].due,'2026-12-21'),'Due today');
  assert.match(ops.dueLabel(list[1].due,'2026-12-21'),/Overdue/);
  assert.equal(ops.plan([items[0]],[],now+86400000).list[0].bucket,'followup');
  assert.equal(items[0].due,undefined);
});
test('closed and QA applications never count as active work',()=>{
  const apps=['closed','funded','withdrawn','declined','draft'].map((status,id)=>({id,status}));
  apps.push({id:5,status:'submitted',qa_test:true},{id:6,archived_at:'2026-12-14'});
  const {list}=ops.plan(apps.map(a=>pending(a.id,'2026-12-10')),apps,now);
  assert.equal(list.length,1);assert.equal(list[0].test,true);assert.equal(list[0].action,false);
});
test('separate lender dates and documents for a single file keep their own priorities',()=>{
  const {list}=ops.plan([pending(1,'2026-12-12'),pending(1,'2026-12-19'),
    {kind:'review',application:{id:1}},{kind:'offers',application:{id:2}},
    documentTask(2,'2026-12-22T02:00:00Z'),documentTask(2,'2026-12-22T18:00:00Z'),
    documentTask(3,null),{kind:'funding',application:{id:4}}],[],now);
  assert.deepEqual(list.map(x=>x.bucket),['review','followup','documents','documents','funding','offers','upcoming','upcoming']);
  assert.equal(list.filter(t=>t.action).length,5);
});
test('a failed or old snapshot cannot report a false all-clear',()=>{
  const data={checked_at:new Date(now-60000).toISOString(),followups:1,offers:2,documents:0,funding:0,next_due:'2026-12-23'};
  const result=ops.summary(data,now);
  assert.match(result.text,/1 file due for follow-up/);assert.match(result.text,/2 files with offers/);
  assert.match(result.text,/Dec.*23/);
  for (const s of [null,{}, {...data,funding:-1},{...data,checked_at:new Date(now-31*60000).toISOString()}])assert.equal(ops.summary(s,now),null);
  assert.equal(ops.summary({...data,checked_at:'2026-12-21T06:59:00Z'},Date.parse('2026-12-21T07:01:00Z')),null);
});
test('a fresh approval, ambiguous record, missing history or newer date prevents a draft',()=>{
  const task={...pending(1,'2026-12-16'),title:'Example Lender'};
  const event={lender:task.title,decision_date:task.date,status:'underwriting'};
  assert.equal(ops.stillPending(task,[event]),true);
  for(const events of [null,[],[event,event],[{...event,status:'conditional_approval'}],[{...event,decision_date:'2026-12-17'}]])assert.equal(ops.stillPending(task,events),false);
  for(const status of ['contracts_issued','documents_requested'])assert.doesNotMatch(ops.pendingLabel({...event,status},now),/due/i);
});
