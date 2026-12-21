export const validPhone=p=>/^\+1[2-9]\d\d[2-9]\d{6}$/.test(p);
export function office(date){
 const [day,hour]=new Intl.DateTimeFormat('en-US',{timeZone:'America/Vancouver',weekday:'short',hour:'2-digit',hourCycle:'h23'}).format(date).split(/,? /);
 return !['Sat','Sun'].includes(day)&&Number(hour)>=10&&Number(hour)<14;
}
export const when=d=>new Date(d).toLocaleString('en-CA',{timeZone:'America/Vancouver',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'})+' Pacific time';
export function intent(s){
 const v=s.toLowerCase();
 if(/\b(stop|unsubscribe|remove|never call|do not call|don’t call|don't call|dont call|do not contact|don't contact|no calls|take me off|wrong number|no more calls|opt out|take me off|quit)\b|ਨਾ ਕਰੋ|ਨਾ ਕਰਨਾ|ਬੰਦ|ਹਟਾ/.test(v))return 'block';
 if(/not interested|no thanks|no thank|ਦਿਲਚਸਪੀ ਨਹੀਂ/.test(v))return 'decline';
 if(/punjabi|ਪੰਜਾਬੀ/.test(v))return 'pa';
 if(/human|transfer|speak (to|with)|ਗੱਲ ਕਰ/.test(v))return 'transfer';
 if(/book|appointment|schedule|ਮੁਲਾਕਾਤ/.test(v))return 'book';
 if(/call me back|callback|call back|ਵਾਪਸ/.test(v))return 'advisor';
 if(/equipment|machinery|truck|ਮਸ਼ੀਨ/.test(v))return 'equipment';
 if(/working capital|cash flow|inventory|ਪੂੰਜੀ/.test(v))return 'capital';
 if(/expansion|renovat|ਵਿਸਥਾਰ/.test(v))return 'growth';
 if(/interest rate|fees|approval|qualify|ਵਿਆਜ/.test(v))return 'terms';
 return '';
}
export const greeting="Hello, Sat Sri Akal Ji. My name is Ruksar, Raj’s personal AI assistant.";
export const messages={
 welcome:[greeting+' I help with business financing at Vancouver Finance Company Inc. Speech is processed by Twilio and OpenAI. We save a short summary. Please do not share private details. For Punjabi press 2. To stop calls press 9. To continue press 1, or press 0 for an advisor.',
 'ਹੈਲੋ, ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਜੀ। ਮੇਰਾ ਨਾਮ ਰੁਖ਼ਸਾਰ ਹੈ। ਮੈਂ ਰਾਜ ਦੀ ਪਰਸਨਲ ਏ ਆਈ ਅਸਿਸਟੈਂਟ ਹਾਂ। ਮੈਂ ਵੈਨਕੂਵਰ ਫਾਇਨੈਂਸ ਕੰਪਨੀ ਤੋਂ ਬੋਲ ਰਹੀ ਹਾਂ। ਟਵਿਲੀਓ ਅਤੇ ਓਪਨ ਏ ਆਈ ਤੁਹਾਡੀ ਆਵਾਜ਼ ਤੇ ਕਾਰਵਾਈ ਕਰਦੇ ਹਨ। ਅਸੀਂ ਛੋਟਾ ਸਾਰ ਰੱਖਦੇ ਹਾਂ। ਨਿੱਜੀ ਜਾਣਕਾਰੀ ਨਾ ਦਿਓ। ਅੱਗੇ ਵਧਣ ਲਈ ਇੱਕ, ਸਲਾਹਕਾਰ ਲਈ ਸਿਫਰ, ਕਾਲਾਂ ਬੰਦ ਕਰਨ ਲਈ ਨੌਂ ਦਬਾਓ।'],
 need:['What are you financing? Say equipment, working capital or expansion, or press 1, 2 or 3. Press 4 to book, 0 for an advisor or 9 to stop calls.',
 'ਤੁਹਾਨੂੰ ਕਿਸ ਲਈ ਪੈਸੇ ਚਾਹੀਦੇ ਹਨ? ਮਸ਼ੀਨਾਂ ਲਈ ਇੱਕ, ਕਾਰੋਬਾਰੀ ਖਰਚਿਆਂ ਲਈ ਦੋ, ਵਾਧੇ ਲਈ ਤਿੰਨ, ਮੁਲਾਕਾਤ ਲਈ ਚਾਰ, ਸਲਾਹਕਾਰ ਲਈ ਸਿਫਰ ਜਾਂ ਕਾਲਾਂ ਬੰਦ ਕਰਨ ਲਈ ਨੌਂ ਦਬਾਓ।'],
 equipment:['A supplier quote helps an advisor review equipment financing.','ਮਸ਼ੀਨ ਦੀ ਕੀਮਤ ਦਾ ਕੋਟ ਸਲਾਹਕਾਰ ਦੀ ਮਦਦ ਕਰਦਾ ਹੈ।'],
 capital:['An advisor can compare a line of credit with other working capital options.','ਸਲਾਹਕਾਰ ਕਾਰੋਬਾਰੀ ਖਰਚਿਆਂ ਲਈ ਲਾਈਨ ਆਫ਼ ਕ੍ਰੈਡਿਟ ਬਾਰੇ ਦੱਸ ਸਕਦਾ ਹੈ।'],
 growth:['An advisor can review a project budget and timing for your expansion.','ਸਲਾਹਕਾਰ ਤੁਹਾਡੇ ਕਾਰੋਬਾਰ ਦੇ ਵਾਧੇ ਦਾ ਬਜਟ ਦੇਖ ਸਕਦਾ ਹੈ।'],
 terms:['Rates and approval depend on lender review. I cannot quote or promise an approval.','ਵਿਆਜ ਅਤੇ ਮਨਜ਼ੂਰੀ ਕਰਜ਼ਾ ਦੇਣ ਵਾਲੇ ਦੇ ਫੈਸਲੇ ਤੇ ਨਿਰਭਰ ਹਨ।'],
 next:['Say book or press 4 for an appointment, press 5 for a human callback request, 0 to transfer, or 9 to stop calls.',
 'ਮੁਲਾਕਾਤ ਲਈ ਚਾਰ, ਸਲਾਹਕਾਰ ਦੀ ਕਾਲ ਲਈ ਪੰਜ, ਹੁਣੇ ਗੱਲ ਕਰਨ ਲਈ ਸਿਫਰ ਜਾਂ ਕਾਲਾਂ ਬੰਦ ਕਰਨ ਲਈ ਨੌਂ ਦਬਾਓ।'],
 confirm:['For an advisor call at this number on DATE press 1 to confirm, 2 to decline, or 9 to stop calls.',
 'ਇਸ ਨੰਬਰ ਤੇ ਸਲਾਹਕਾਰ ਦੀ ਕਾਲ ਲਈ DATE ਦੀ ਪੁਸ਼ਟੀ ਲਈ ਇੱਕ, ਇਨਕਾਰ ਲਈ ਦੋ ਜਾਂ ਕਾਲਾਂ ਬੰਦ ਕਰਨ ਲਈ ਨੌਂ ਦਬਾਓ।'],
 booked:['Your phone appointment is booked.','ਤੁਹਾਡੀ ਮੁਲਾਕਾਤ ਬੁੱਕ ਹੋ ਗਈ ਹੈ।'],
 unavailable:['That option is unavailable right now.','ਇਹ ਚੋਣ ਇਸ ਸਮੇਂ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।'],
 advisor:['Your request for an advisor call at this number has been saved.','ਸਲਾਹਕਾਰ ਦੀ ਕਾਲ ਲਈ ਬੇਨਤੀ ਦਰਜ ਹੋ ਗਈ ਹੈ।'],
 transfer:['Connecting you to an advisor.','ਤੁਹਾਨੂੰ ਸਲਾਹਕਾਰ ਨਾਲ ਜੋੜ ਰਹੇ ਹਾਂ।'],
 block:['This number is on our do not call list.','ਇਸ ਨੰਬਰ ਤੇ ਹੋਰ ਕਾਲਾਂ ਨਹੀਂ ਆਉਣਗੀਆਂ।'],
 end:['Thank you. Goodbye.','ਧੰਨਵਾਦ। ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ।']
};
export async function turn(call,key,speech,ai,slot,transfer){
 const p=call.phase;
 const say=k=>messages[k][call.lang==='pa'?1:0];
 const done=(k,outcome)=>({text:say(k),phase:'end',outcome});
 const ask=(k,prefix='')=>({text:prefix+say(k),phase:k});
 if(key==='9'||intent(speech)==='block')return done('block','Do not call');
 if(call.step>=10||(!speech&&!key))return done('end','Ended');
 let i=key==='0'?'transfer':p==='welcome'?({'1':'start','2':'pa'})[key]:
 p==='confirm'?({'1':'accept','2':'decline'})[key]:
 ({'1':'equipment','2':'capital','3':'growth','4':'book','5':'advisor'})[key];
 if(!key&&speech&&p!=='welcome'&&p!=='confirm')i=intent(speech)||await ai(speech);
 if(i==='block')return done('block','Do not call');
 if(i==='decline')return done('end',p==='confirm'?'Slot declined':'Not interested');
 if(i==='pa')return {lang:'pa',text:messages.welcome[1],phase:'welcome'};
 if(i==='transfer'&&transfer)return done('transfer','Transfer requested');
 if(i==='advisor')return done('advisor','Advisor requested');
 if(i==='accept'&&call.offer)return done('booked','Appointment booked');
 if(i==='book'&&slot)return {text:say('confirm').replace('DATE',when(slot)),phase:'confirm',offer:slot};
 if(i==='book'||i==='transfer')return ask('next',say('unavailable')+' ');
 if(['equipment','growth','capital','terms'].includes(i))return {...ask('next',say(i)+' '),topic:i==='terms'?call.topic:i};
 return ask(p==='welcome'&&i!=='start'?'welcome':'need');
}
