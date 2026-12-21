import {conversationPractice} from './conversation.js?v=ruksar1';
export function voicePanel(root,db,esc,leads,current){
 const topics=['Opening','Business History','Revenue','Credit','Funding Needs','Objections','Next Steps','Random Dialogue'];
 const choices=topics.map(t=>'<option>'+t+'</option>').join('');
 let editing=null,epoch=0;
 let state,selected='',demo={},busy=false;
 const get=s=>root.querySelector(s);
 const format=d=>new Date(d).toLocaleString('en-CA',{timeZone:'America/Vancouver',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' PT';
 async function invoke(body){
  const {data,error}=await db.functions.invoke('vfc-voice',{body});
  if(error)throw Error((await error.context?.json?.().catch(()=>null))?.error||'Voice service unavailable.');
  if(!current()||!data)throw Error('Please sign in again.');
  return data;
 }
 let pending=0;
 const mic=conversationPractice(root,invoke,current,async(text,line)=>{
  const progress=part('auto'),stamp=epoch;
  pending++;
  progress.textContent='Sorting and saving your answer…';
  let message='Review this line manually.';
  try{
   const result=await invoke({action:'learnTurn',mode:'teach',text});
   if(stamp!==epoch||!progress.isConnected)return;
   const added=result.added||[];
   const known=new Set((state.lessons||[]).map(l=>l.id));
   state.lessons=[...added.filter(l=>!known.has(l.id)),...(state.lessons||[])];
   showLessons();
   message=added.length?'Saved · '+added.map(l=>l.topic).join(', '):result.duplicates?'Already saved.':'No suitable example. Review the line if needed.';
  }catch{message='Auto-save failed. Choose this line to save manually.';}
  finally{
   pending--;
   if(stamp===epoch&&line.isConnected){
    const note=document.createElement('small');note.textContent=message;line.after(note);
    progress.textContent=message+(pending?' · Saving more…':'');
   }
  }
 });
 function render(){
  const list=leads().filter(r=>r.stage!=='archived');
  const s=state;
  root.innerHTML=`<div class="vv-card"><div class="vv-line"><strong>AI Receptionist</strong><button data-v="refresh">Refresh</button></div>
  <p>${s.live?'Inbound Enabled':'Phone Line Off'} · ${s.outbound?'Callbacks Enabled':'Callbacks Off'} · ${s.transfer&&s.live?'Transfer Configured':'Transfer Off'}</p>
  ${s.live?'':'<p>Business calls remain off. Practice and personal test calls work independently.</p>'}
  ${s.testAvailable?`<div class="vg-actions"><button class="vg-primary" data-v="testCall">Call Me</button></div><p>One Ruksar test call to your number ending ${esc(s.testLast4)}. Up to two minutes. Twilio and OpenAI usage applies.</p><p class="vv-test-msg" role="status"></p>`:''}
  <div style="display:grid;gap:10px;min-width:0"><strong>Voice Training</strong>
  <label>Training Scenario<select data-mic="scenario"><option>Restaurant</option><option>Trucking</option><option>Construction</option><option>Retail</option><option>Startup</option><option value="Random" selected>Random Dialogue</option></select></label>
  <p>You’re the advisor. The AI plays a customer and keeps asking new questions. Speak Punjabi, English or both. Use fictional details only.</p>
  <p>Both modes send audio to OpenAI and use paid API time for up to three minutes. Train Voice automatically transcribes, sorts and saves suitable advisor lines to your private library as you speak. They guide Test AI and phone wording. Uploaded clips still require review. No calls or lead updates.</p>
  <div class="vg-actions"><button class="vg-primary" data-v="talk" data-mic="start">Train Voice</button><button data-v="test" data-mic="test">Test AI</button><button data-v="end" data-mic="end" hidden>End Session</button></div>
  <p role="status" data-mic="auto"></p>
  <p role="status" data-mic="status">Choose Test AI to speak with Ruksar, Raj’s personal AI assistant.</p>
  <details data-mic="import"><summary>Add a Conversation Recording</summary>
  <div style="display:grid;gap:10px;min-width:0">
  <p>Choose a de-identified clip up to 12 MB (MP3, M4A, MP4, WAV, OGG, FLAC or WebM). Transcription and automatic topic suggestions send the clip and transcript through VFC to OpenAI and use paid API time. VFC does not store the audio or full transcript.</p>
  <input aria-label="Conversation recording" style="min-width:0;max-width:100%" type="file" data-mic="file" accept=".mp3,.m4a,.mp4,.wav,.webm,.ogg,.flac,.mpga,.mpeg">
  <label class="vv-check"><input type="checkbox" data-mic="permit">Everyone agreed to recording, AI processing and training. I removed identifying details.</label>
  <div class="vg-actions"><button data-v="transcribe">Transcribe Clip</button><button data-v="clearClip">Clear Clip</button></div>
  <p role="status" data-mic="progress"></p>
  <div hidden data-mic="clip"><label>Transcript<textarea rows="6" data-mic="transcript" readonly></textarea></label>
  <p>Select only your words, up to 320 characters. Review for accuracy and privacy before saving.</p>
  <button data-v="excerpt">Use Selected Text</button></div></div></details>
  <details><summary>Paste a Conversation</summary>
  <p>Paste an authorized, de-identified transcript. Label speakers Advisor and Customer when possible. Finding examples sends text to OpenAI and uses paid API time.</p>
  <textarea data-mic="paste" aria-label="Conversation transcript" rows="5" maxlength="48000" placeholder="Advisor: How long have you been in business?"></textarea>
  <div class="vg-actions"><button data-v="sortText">Find Examples</button><button data-v="clearText">Clear Text</button></div></details>
  <section data-mic="suggest" hidden style="min-width:0">
  <b>Suggested Examples</b>
  <p data-mic="feedback" role="status"></p>
  <div data-mic="cards" style="max-height:300px;overflow:auto;overflow-wrap:anywhere"></div>
  <div class="vg-actions"><button data-v="clearSuggestions">Dismiss All</button></div></section>
  <details data-mic="review"><summary>Review Your Lines</summary>
  <div style="display:grid;gap:10px">
  <p>Choose a line or type one. Correct the wording and remove personal details before saving. Unsaved lines clear when you leave or start again.</p>
  <div data-mic="lines" style="display:grid;gap:6px;max-height:180px;overflow:auto"></div>
  <label>Topic<select data-mic="topic">${choices}</select></label>
  <label>Your Example<textarea maxlength="320" rows="3" data-mic="example" placeholder="How would you ask this question?"></textarea></label>
  <button data-mic="save" data-v="saveLesson" class="vg-primary">Approve &amp; Add Example</button>
  <button data-mic="cancel" type="button" hidden>Cancel Edit</button></div></details>
  <p role="status" data-mic="notice"></p>
  <details><summary>Training Library (<span data-mic="count"></span>)</summary>
  <p>Test AI samples one example per topic each session. Add different ways to say the same thing.</p>
  <label>Filter by Topic<select data-mic="filter"><option value="">All Topics</option>${choices}</select></label>
  <div data-mic="saved" style="max-height:360px;overflow:auto"></div></details></div>
  <details><summary>Practice a Call</summary>
  <p>Use the keypad or type a fictional reply. No calls, bookings or changes to leads. Speech classification may use OpenAI.</p>
  <p class="vv-response" aria-live="polite"></p>
  <div class="vg-actions"><button data-v="hear">Listen</button><button data-v="reset">Restart</button></div>
  <form data-vform="practice"><label>Your Reply<input name="answer" required maxlength="200" placeholder="Enter 1 to begin or 2 for Punjabi"></label><button>Reply</button></form></details></div>
  <div class="vv-card"><strong>Advisor Appointments</strong><p>Offer a 30-minute phone appointment. Enter your device’s local time. Saved times display in Vancouver time. This calendar is separate from your personal calendar.</p>
  <form data-vform="slot"><label>Available Time<input type="datetime-local" name="starts" step="1800" required></label><button>Add Time</button></form>
  ${s.times.map(t=>`<div class="vv-line">${format(t.starts)} ${t.booked?esc(t.vfc_voice_calls?.phone)+' · Booked':'<button data-v="remove" data-time="'+esc(t.starts)+'">Remove</button>'}</div>`).join('')}
  </div>
  <div class="vv-card"><strong>Lead Callbacks</strong>
  <p>One confirmed call per permission record. Weekdays from 10 AM to 2 PM Vancouver time. Check local calling hours and consent first.</p>
  <label>Saved Business<select id="vv-lead"><option value="">Choose a Business</option>${list.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.business)+' · '+esc(r.city)+'</option>').join('')}</select></label>
  <div id="vv-records"></div>
  <details><summary>Record Express Permission</summary>
  <form data-vform="consent">
  <label>Authorized Canadian Number<input type="tel" required name="phone" placeholder="+1"></label>
  <label>Date Granted<input type="date" name="granted" required></label>
  <label>Evidence Reference<input name="evidence" required minlength="12" maxlength="400" placeholder="Source and reference to saved authorization"></label>
  <label class="vv-check"><input required type="checkbox" name="express">I verified express permission for Vancouver Finance Company Inc. to make automated AI marketing calls to this specific number. A public listing or newsletter opt-in is insufficient.</label>
  <button>Save Permission</button></form></details>
  <details><summary>Do Not Call</summary><form data-vform="block"><label>Block Number Across Voice Callbacks<input name="phone" type="tel" required placeholder="+1"></label><button>Block Number</button></form></details></div>
  <div class="vv-card"><strong>Recent Calls</strong>
  ${s.calls.map(c=>`<div class="vv-row"><b>${esc(leads().find(l=>l.id===c.lead)?.business||c.phone)}</b> · ${format(c.created_at)}<p>${c.inbound?'Inbound':'Outbound'} · ${esc(c.phone)} · ${esc(c.status)}</p><p>${esc([c.topic,c.outcome,s.blocks.some(x=>x.phone===c.phone)?'Blocked':''].filter(Boolean).join(' · '))}</p>${!s.blocks.some(x=>x.phone===c.phone)?'<button data-v="block" data-phone="'+esc(c.phone)+'">Do Not Call</button>':''}</div>`).join('')||'<p>No calls yet.</p>'}</div>
  <p class="vv-msg" role="status"></p>`;
  get('#vv-lead').value=selected;
  get('#vv-lead').onchange=e=>{selected=e.target.value;get('[data-vform=consent]').reset();records();};
  records();reset();editing=null;showLessons();
  part('filter').onchange=showLessons;
  part('cancel').onclick=()=>draft();
  part('file').onchange=()=>clearClip(false);
 }
 const part=k=>get('[data-mic="'+k+'"]');
 let generation=0,chosen=null;
 function dismiss(){
  generation++;chosen=null;
  if(part('cards')){part('cards').replaceChildren();part('suggest').hidden=true;}
 }
 async function suggest(text){
  dismiss();
  const token=generation;
  const feedback=part('feedback'),box=part('cards');
  part('suggest').hidden=false;
  if(!text||text.trim().length<3){feedback.textContent='Enter a conversation first.';return;}
  feedback.textContent='Finding advisor lines and matching topics…';
  try{
   const result=await invoke({action:'suggestLessons',text});
   if(token!==generation||!current()||!box.isConnected)return;
   if(!Array.isArray(result.suggestions))throw Error('Refresh to enable suggestions.');
   const normalize=s=>s.trim().replace(/\s+/gu,' ').toLowerCase();
   for(const {topic,example} of result.suggestions){
    if(!topics.includes(topic)||(state.lessons||[]).some(l=>l.topic===topic&&normalize(l.example)===normalize(example)))continue;
    const row=document.createElement('div');
    row.style.cssText='padding:10px 0;border-bottom:1px solid #ddd';
    row.innerHTML='<b></b><p></p><div class="vg-actions"><button type="button">Review</button><button type="button">Skip</button></div>';
    row.querySelector('b').textContent=topic;
    row.querySelector('p').textContent=example;
    const [review,skip]=row.querySelectorAll('button');
    review.onclick=()=>{
     if(part('example').value.trim()&&!confirm('Discard your unsaved draft?'))return;
     part('topic').value=topic;draft(example);chosen=row;
    };
    skip.onclick=()=>{if(chosen===row)draft();row.remove();if(!box.childElementCount)dismiss();};
    box.append(row);
   }
   feedback.textContent=box.childElementCount?'Check the speaker and topic. Save only your own de-identified lines. Up to 20 suggestions per conversation.':'No new advisor examples found. You can still choose a line manually.';
  }catch(e){if(generation===token)feedback.textContent=e.message;}
 }
 function draft(example='',id=null){
  chosen=null;editing=id;
  part('save').textContent=id?'Update This Example':'Approve & Add Example';
  part('cancel').hidden=!id;part('example').value=example;
  if(example){part('review').open=true;part('example').focus();}
 }
 function clearClip(clearFile=true){
  if(!part('file'))return;
  dismiss();
  if(clearFile)part('file').value='';
  part('permit').checked=false;part('clip').hidden=true;
  part('transcript').value='';part('progress').textContent='';
 }
 async function recording(action){
  if(busy||!current())return;
  if(action==='clearClip')return clearClip();
  const field=part('transcript'),status=part('progress'),stamp=epoch;
  if(action==='excerpt'){
   const line=field.value.slice(field.selectionStart,field.selectionEnd).trim();
   if(line.length<3||line.length>320){status.textContent='Select 3–320 characters from the transcript.';return;}
   status.textContent='Review your selection below.';draft(line);return;
  }
  const file=part('file').files[0];
  if(!file?.size||file.size>12000000){status.textContent='Select a clip up to 12 MB.';return;}
  if(!part('permit').checked){status.textContent='Confirm permission before sending a recording.';return;}
  const data=new FormData();data.set('consent','yes');data.set('action','transcribe');
  data.set('audio',file,'sample.'+file.name.split('.').pop());
  busy=true;root.inert=true;status.textContent='Transcribing…';
  try{
   const result=await invoke(data);
   if(stamp!==epoch)return;
   if(!result.transcript)throw Error('No speech detected.');
   clearClip();field.value=result.transcript;part('clip').hidden=false;
   status.textContent='Review suggestions below or select your own line.';suggest(result.transcript);
  }catch(e){status.textContent=e.message;}
  finally{busy=false;root.inert=false;}
 }
 function showLessons(){
  const list=state.lessons||[],filter=part('filter').value;
  part('count').textContent=list.length;
  part('saved').innerHTML=list.map((l,i)=>filter&&filter!==l.topic?'':`<div style="overflow-wrap:anywhere;padding:12px 0"><b>${esc(l.topic)}</b><p>${esc(l.example)}</p><div class="vg-actions"><button data-v="editLesson" data-i="${i}">Edit</button><button data-v="forgetLesson" data-i="${i}">Remove</button></div></div>`).join('')||'<p>No examples here yet.</p>';
 }
 async function lesson(action,i){
  if(busy||!current())return;
  const old=state.lessons?.[i];
  if(action==='editLesson'){
   part('topic').value=old.topic;draft(old.example,old.id);return;
  }
  const saving=action==='saveLesson',topic=saving?part('topic').value:old.topic;
  const example=saving?part('example').value.trim():undefined;
  if(saving&&example.length<3){part('notice').textContent='Choose or enter a line first.';return;}
  if(!saving&&!confirm('Remove only this '+topic+' example?'))return;
  const id=saving?editing:old.id;
  if(saving&&id)action='updateLesson';
  busy=true;root.inert=true;
  try{
   const result=await invoke({action,id,topic,example,confirm:true});
   if(!Array.isArray(result.lessons))throw Error('Could not verify your changes.');
   state.lessons=result.lessons;
   if(saving)part('filter').value='';
   showLessons();
   if(saving&&chosen){
    chosen.remove();if(!part('cards').childElementCount)dismiss();
   }
   if(saving||editing===id)draft();
   part('notice').textContent=saving?topic+(id?' updated.':' added. Choose Test AI to try it.'):'Example removed.';
  }catch(e){if(part('notice'))part('notice').textContent=e.message;}
  finally{busy=false;root.inert=false;}
 }
 function records(){
  get('#vv-records').innerHTML=state.permissions.filter(r=>r.lead===selected).map(r=>{
   const label=state.blocks.some(b=>b.phone===r.phone)?'Blocked':state.calls.some(c=>c.permission===r.id)?'Used':!state.outbound?'Calling Off':!state.open?'Outside Hours':'';
   return '<div class="vv-line">'+esc(r.phone)+' · '+esc(r.granted)+' '+(label||'<button data-v="dial" data-id="'+esc(r.id)+'">Call Now</button>')+'</div>';
  }).join('');
 }
 function reset(){demo={lang:'en',phase:'welcome',text:state.welcome};get('.vv-response').textContent=demo.text;get('[data-vform=practice]').hidden=false;}
 function stop(){mic.stop();if(window.speechSynthesis?.speaking)window.speechSynthesis.cancel();}
 async function perform(body){
  if(busy||!current())return;
  busy=true;root.setAttribute('aria-busy','true');root.inert=true;
  try{
   if(body.action==='practice'){
    const r=await invoke(body);
    demo={...demo,...r};get('.vv-response').textContent=demo.text;
    get('[data-vform=practice]').reset();get('[data-vform=practice]').hidden=r.phase==='end';
    return;
   }
   if(body.action!=='refresh')await invoke(body);
   state=await invoke({action:'status'});render();
   if(body.action==='testCall'&&get('.vv-test-msg'))get('.vv-test-msg').textContent='Test call requested. Check your phone.';
   if(body.action!=='refresh')get('.vv-msg').textContent=['dial','testCall'].includes(body.action)?'Call requested. Check your phone.':'Saved.';
  }catch(e){
   if(!get('.vv-msg'))root.innerHTML='<button data-v="refresh">Retry</button><p class="vv-msg"></p>';
   get('.vv-msg').textContent=e.message;
  }finally{root.inert=false;root.removeAttribute('aria-busy');busy=false;}
 }
 root.onsubmit=e=>{
  e.preventDefault();stop();
  const action=e.target.dataset.vform, b=Object.fromEntries(new FormData(e.target));
  if(action==='practice')return perform({action,lang:demo.lang,phase:demo.phase,key:/^[0-9]$/.test(b.answer)?b.answer:'',speech:b.answer});
  if(action==='slot')return perform({action,starts:new Date(b.starts).toISOString()});
  const phone='+1'+b.phone.replace(/\D/g,'').replace(/^1/,'');
  if(action==='block'&&!confirm('Block all voice callbacks to '+phone+'?'))return;
  if(action==='consent'&&!selected){get('.vv-msg').textContent='Choose a saved business first.';return;}
  perform({...b,action,lead:selected,phone,express:b.express==='on'});
 };
 root.onclick=e=>{
  const button=e.target.closest('[data-v]');if(!button)return;
  stop();const {v:action,id,time,phone}=button.dataset;
  if(action==='sortText')return suggest(part('paste').value);
  if(action==='clearText')part('paste').value='';
  if(action==='clearText'||action==='clearSuggestions')return dismiss();
  if(['clearClip','transcribe','excerpt'].includes(action))return recording(action);
  if(action.endsWith('Lesson'))return lesson(action,button.dataset.i);
  if(action==='talk'||action==='test'){
   if(pending){part('auto').textContent='Finishing the last answer. Try again shortly.';return;}
   part('auto').textContent='';dismiss();return mic.start(action==='talk');

  }
  if(action==='end')return;
  if(action==='reset')return reset();
  if(action==='hear'){
   if(!window.speechSynthesis){get('.vv-msg').textContent='Speech unavailable on this device.';return;}
   const u=new SpeechSynthesisUtterance(demo.text);u.lang=demo.lang==='pa'?'pa-IN':'en-CA';speechSynthesis.speak(u);return;
  }
  if(action==='testCall'){
   if(!state.testAvailable||!confirm('Place one Ruksar test call to your phone ending '+state.testLast4+'? Up to two minutes of paid Twilio and OpenAI usage. No business calls.'))return;
   return perform({action,confirm:true});
  }
  if(action==='dial'){
   const r=state.permissions.find(p=>p.id===id&&p.lead===selected);
   if(!r||!confirm('Place a live AI financing call now to '+r.phone+'? Confirm current consent, Canadian location and local calling hours. Carrier charges apply.'))return;
   return perform({action,phone:r.phone,lead:selected,permission:id,confirm:true});
  }
  if(action==='block'&&!confirm('Block all voice callbacks to '+phone+'?'))return;
  perform({action,starts:time,phone});
 };
 return {stop(){epoch++;stop();clearClip();if(part('example')){draft();part('paste').value='';part('lines').replaceChildren();}},open(id=''){if(busy)return;selected=id;root.textContent='Loading Voice…';return perform({action:'refresh'});}};
}
