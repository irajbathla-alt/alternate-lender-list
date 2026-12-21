export function conversationPractice(root,invoke,current,onLine){
 let active=null;
 const field=id=>root.querySelector('[data-mic="'+id+'"]');
 function stop(message='Practice ended. Microphone off.'){
  const s=active;if(!s)return;
  active=null;
  clearTimeout(s.timer);clearTimeout(s.timeout);clearInterval(s.check);
  document.removeEventListener('visibilitychange',s.onHide);
  window.removeEventListener('pagehide',s.onHide);
  s.stream?.getTracks().forEach(track=>track.stop());
  s.channel?.close();s.pc?.close();
  s.audio.pause();s.audio.srcObject=null;
  if(field('start')){
   field('test').hidden=false;
   if(s.teach&&s.connected&&current()){
    field('review').open=true;
    if(!field('lines').childElementCount)field('notice').textContent='No lines received. Type your example below or try again.';
   }
   field('start').hidden=false;field('end').hidden=true;field('status').textContent=message;
  }
 }
 async function start(teach){
  if(active||!current())return;
  const status=field('status');
  if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection){
   status.textContent='Open the portal in a browser with microphone support.';return;
  }
  if((field('example').value.trim()||field('lines').childElementCount)&&!confirm('Clear the previous practice lines? Saved lessons will stay.'))return;
  field('cancel').click();field('lines').replaceChildren();field('example').value='';field('notice').textContent='';
  field('review').open=false;field('test').hidden=true;
  const s={audio:new Audio(),teach};active=s;
  const alive=()=>active===s;
  const fail=msg=>{if(alive())stop(msg);};
  s.onHide=()=>{if(document.hidden||!root.isConnected)fail('Practice stopped. Microphone off.');};
  document.addEventListener('visibilitychange',s.onHide);
  window.addEventListener('pagehide',s.onHide);
  field('start').hidden=true;field('end').hidden=false;
  status.textContent='Allow microphone access to begin.';
  s.check=setInterval(()=>{if(!current()||!root.isConnected||root.hidden||document.hidden)fail('Practice stopped. Microphone off.');},500);
  s.timeout=setTimeout(()=>fail('Connection timed out. Microphone off.'),45000);
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
   if(!alive()){stream.getTracks().forEach(t=>t.stop());return;}
   s.stream=stream;status.textContent='Connecting to OpenAI…';
   const pc=s.pc=new RTCPeerConnection();
   const track=stream.getAudioTracks()[0];
   track.onended=()=>fail('Microphone disconnected.');pc.addTrack(track,stream);
   pc.onconnectionstatechange=()=>{if(['failed','disconnected','closed'].includes(pc.connectionState))fail('Connection ended. Microphone off.');};
   pc.ontrack=e=>{
    if(!alive())return;
    s.audio.srcObject=e.streams[0]||new MediaStream([e.track]);
    s.audio.play().catch(()=>fail('Audio playback was blocked. Allow audio and retry.'));
   };
   const dc=s.channel=pc.createDataChannel('oai-events');
   dc.onclose=()=>fail('Practice ended. Microphone off.');
   dc.onopen=()=>{
    if(!alive())return;
    clearTimeout(s.timeout);
    s.timer=setTimeout(()=>fail('Three minutes complete. Microphone off.'),180000);
    s.connected=true;
    status.textContent=teach?'Connected · You’re the advisor':'Connected · You’re the customer';
    dc.send(JSON.stringify({type:'response.create'}));
   };
   dc.onmessage=e=>{
    if(!alive())return;
    const {type,transcript}=JSON.parse(e.data);
    if(teach&&type==='conversation.item.input_audio_transcription.completed'&&transcript?.trim()){
     const line=document.createElement('button');
     line.type='button';line.textContent=transcript.trim();
     line.style.cssText='white-space:normal;height:auto;text-align:left;overflow-wrap:anywhere;min-width:0';
     line.onclick=()=>{field('cancel').click();field('example').value=line.textContent.slice(0,320);field('example').focus();};
     field('lines').append(line);onLine(line.textContent,line);
    }
    if(teach&&type==='conversation.item.input_audio_transcription.failed')field('notice').textContent='A line was missed. You can type it after practice.';
    if(type==='input_audio_buffer.speech_started')status.textContent='Listening…';
    if(type==='output_audio_buffer.started')status.textContent='Speaking · You can interrupt';
    if(type==='output_audio_buffer.stopped')status.textContent='Your turn · Microphone on';
    if(type==='error')fail('Voice session ended unexpectedly. Microphone off.');
   };
   const offer=await pc.createOffer();if(!alive())return;
   await pc.setLocalDescription(offer);if(!alive())return;
   const {answer}=await invoke({action:'conversation',mode:teach?'teach':'test',scenario:field('scenario').value,sdp:offer.sdp});
   if(alive())await pc.setRemoteDescription({type:'answer',sdp:answer});
  }catch(e){fail(e.name==='NotAllowedError'?'Microphone permission is off.':e.message||'Could not start voice practice.');}
 }
 return {start,stop};
}
