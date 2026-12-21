import {intent} from '../vfc-voice/dialog.mjs';
const names='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const pa='ਜ਼ੀਰੋ ਇੱਕ ਦੋ ਤਿੰਨ ਚਾਰ ਪੰਜ ਛੇ ਸੱਤ ਅੱਠ ਨੌਂ ਦਸ ਗਿਆਰਾਂ ਬਾਰਾਂ ਤੇਰਾਂ ਚੌਦਾਂ ਪੰਦਰਾਂ ਸੋਲਾਂ ਸਤਾਰਾਂ ਅਠਾਰਾਂ ਉੱਨੀ ਵੀਹ'.split(' ');
const dict=Object.fromEntries([...names.map((s,i)=>[s,i]),...pa.map((s,i)=>[s,i])]);
Object.assign(dict,{thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,'ਇਕ':1,'ਪੰਦਰਾਂ':15,'ਪੰਦਰਾ':15,'ਫਿਫਟੀਨ':15,'ਟਵੰਟੀ':20,'ਸੈਵਨ':7,'ਸੇਵਨ':7,'ਤੀਹ':30,'ਪੰਜਾਹ':50,'ਪੱਚੀ':25,'ਪੰਝੀ':25});
function normal(x){
 return x.toLowerCase().replace(/[੦-੯]/g,d=>String(d.charCodeAt(0)-0xa66)).replace(/(\d),(?=\d{3}\b)/g,'$1').replace(/[–—-]/g,' to ')
 .replace(/(?:ਹਜ਼ਾਰ|ਹਜ਼ਾਰ|ਹਜਾਰ|ਥਾਊਜ਼ੈਂਡ|ਥਾਊਜ਼ੰਡ|ਥਾਊਜੈਂਡ|ਥਾਉਜ਼ੈਂਡ)/g,' thousand ').replace(/ਸੌ|ਹੰਡਰਡ/g,' hundred ')
 .replace(/ਤੋਂ|ਤੋ |ਟੂ /g,' to ').replace(/[\p{L}\p{M}]+/gu,w=>Object.hasOwn(dict,w)?String(dict[w]):w)
 .replace(/\b(\d)\s+hundred(?:\s+(?:and )?(\d{1,2}))?\b/g,(_,a,b)=>Number(a)*100+Number(b||0))
 .replace(/\b([2-9]0)\s+([1-9])\b/g,(_,a,b)=>Number(a)+Number(b))
 .replace(/(\d)\s*(?:thousand\b|k\b)/g,'$1k').replace(/\s+/g,' ').trim();
}
export function numbers(x){
 const v=normal(x);
 const score=v.match(/(?:credit|score|ਕ੍ਰੈਡਿਟ|ਕਰੈਡਿਟ|ਸਕੋਰ)[^0-9]{0,40}([3-8]\d\d|900)(?![\d.k])/u)?.[1]||v.match(/\b([3-8]\d\d|900)\b(?!\s*(?:dollars|to|\.\d))/)?.[1];
 const pair=v.match(/(\d+(?:\.\d+)?)(k?)\s*(?:to|and|between|ਤੇ|ਤੱਕ)\s*\$?(\d+(?:\.\d+)?)(k?)/);
 let amounts=[];
 if(pair){
  const b=Number(pair[3])*(pair[4]?1000:1);
  const a=Number(pair[1])*(pair[2]||(+pair[1]<1000&&b>=1000)?1000:1);
  if(a<=b)amounts=[a,b];
 }else{
  const money=[...v.matchAll(/\b(\d+(?:\.\d+)?)(k?)\b/g)].map(m=>Number(m[1])*(m[2]?1000:1)).filter(n=>n>=1000);
  if(money.length===1)amounts=money;
 }
 if(amounts.some(n=>n<1000||n>1000000)||/annual|yearly|per year|ਸਾਲਾਨਾ|profit|ਮੁਨਾਫਾ/.test(v))amounts=[];
 return {score,amounts};
}
export function script(base,step,lang,key,speech,turn=0){
 const s=speech.toLowerCase().trim();
 const p=lang!=='en'&&key!=='1'&&!/english|ਇੰਗਲਿਸ਼|ਅੰਗਰੇਜ਼ੀ/.test(s)||key==='2'||/ਪੰਜਾਬੀ|punjabi/.test(s);
 const pick=(e,a)=>p?a:e;
 const say=t=>pick('<Say voice="Google.en-US-Chirp3-HD-Aoede" language="en-US">','<Say voice="Google.pa-IN-Wavenet-C" language="pa-IN">')+t+'</Say>';
 const end=t=>'<Response>'+say(t)+'</Response>';
 const bye=pick('Thanks for trying the demo. Take care.','ਬਹੁਤ ਧੰਨਵਾਦ। ਤੁਹਾਡਾ ਦਿਨ ਵਧੀਆ ਲੰਘੇ।');
 const n=Number(turn)||0;
 function ask(next,t){
  const url=base+'?step='+next+'&amp;lang='+(p?'pa':'en')+'&amp;turn='+(n+1);
  return '<Response><Gather input="speech dtmf" language="'+pick('en-US','pa-guru-IN')+'" speechTimeout="1" timeout="7" numDigits="1" action="'+url+'" method="POST">'+say(t)+'</Gather>'+say(bye)+'</Response>';
 }
 const opening=pick('What kind of business do you run?','ਤੁਸੀਂ ਕਿਹੜਾ ਬਿਜ਼ਨਸ ਕਰਦੇ ਹੋ?');
 if(!step)return ask('business',pick('Hello, Sat Sri Akal Ji. My name is Ruksar, Raj’s personal AI assistant. This is a VFC demo. Twilio processes speech. Please use fictional details. ', 'ਹੈਲੋ, ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਜੀ। ਮਾਈ ਨੇਮ ਇਜ਼ ਰੁਖ਼ਸਾਰ, ਰਾਜ ਦੀ ਪਰਸਨਲ ਏ ਆਈ ਅਸਿਸਟੈਂਟ। ਇਹ ਵੀ ਐੱਫ ਸੀ ਦਾ ਡੈਮੋ ਹੈ। ਟਵਿਲੀਓ ਤੁਹਾਡੀ ਆਵਾਜ਼ ਪ੍ਰੋਸੈੱਸ ਕਰਦਾ ਹੈ। ਸਿਰਫ਼ ਮਿਸਾਲ ਦਿਓ। ')+opening);
 if(key==='9'||n>=8||['block','decline'].includes(intent(s))||/goodbye|hang up|ਬੱਸ/.test(s))return end(bye);
 if(key==='1'||key==='2'||/^(english|punjabi|ਪੰਜਾਬੀ|ਅੰਗਰੇਜ਼ੀ|ਇੰਗਲਿਸ਼)[ .!]*$/.test(s))return ask('business',opening);
 const correction=/(?:actually|i meant|sorry,? i mean|correction|ਮੇਰਾ ਮਤਲਬ|ਸੌਰੀ)[ ,:]+/;
 const corrected=s.split(correction).pop();
 const v=normal(corrected);
 if(/what.*rate|interest rate|what.*qualify|how much can i get|guarantee|ਰੇਟ ਕੀ|ਵਿਆਜ|ਕਿੰਨਾ ਮਿਲ/.test(s)&&!/\d/.test(s))
  return ask('use',pick('Only a lender can confirm terms after reviewing the file. What were you planning to use the money for?','ਰੇਟ ਤੇ ਰਕਮ ਤਾਂ ਲੈਂਡਰ ਫਾਈਲ ਦੇਖ ਕੇ ਦੱਸੇਗਾ ਜੀ। ਤੁਹਾਨੂੰ ਪੈਸੇ ਕਿਸ ਕੰਮ ਲਈ ਚਾਹੀਦੇ ਨੇ?'));
 const skip=/skip|rather not|prefer not|don.t know|not sure|ਪਤਾ ਨਹੀਂ|ਨਹੀਂ ਦੱਸ|ਛੱਡ|ਸਕਿੱਪ/.test(s);
 const age=/years?\b|months?\b|weeks?\b|ਸਾਲ|\d+\s*ਮਹੀਨ|ਵਰ੍ਹ|ਯੀਅਰ|ਮੰਥ|since \d{4}|new business|ਹੁਣੇ ਸ਼ੁਰੂ/.test(v);
 const trade=[[/truck|transport|logistic|ਟਰੱਕ|ਟਰਾਂਸਪੋਰਟ|ਟਰਾਂਸਪੋਰਟੇਸ਼ਨ|ਟ੍ਰਕ/,'trucking','ਟਰੱਕਿੰਗ'],[/pizza|ਪੀਜ਼ਾ|ਪੀਜ਼ਾ/,'pizza','ਪੀਜ਼ੇ'],[/restaurant|cafe|ਰੈਸਟੋਰੈਂਟ|ਰੈਸਟੋਰੰਟ|ਰੈਸਟੋਰਾਂ|ਕੈਫੇ/,'restaurant','ਰੈਸਟੋਰੈਂਟ'],[/construction|ਕੰਸਟਰਕਸ਼ਨ/,'construction','ਕੰਸਟਰਕਸ਼ਨ'],[/salon|ਸੈਲੂਨ/,'salon','ਸੈਲੂਨ'],[/store|retail|shop|ਸਟੋਰ|ਦੁਕਾਨ/,'retail','ਦੁਕਾਨ']].find(r=>r[0].test(s));
 const finance=pick('Before expenses, what’s a typical month in sales?','ਆਮ ਤੌਰ ਤੇ ਮਹੀਨੇ ਦੀ ਸੇਲ ਕਿੰਨੀ ਕੁ ਹੋ ਜਾਂਦੀ ਆ?');
 const question=pick('Roughly where’s your personal credit score? You can skip this.','ਤੇ ਤੁਹਾਡਾ ਪਰਸਨਲ ਕ੍ਰੈਡਿਟ ਸਕੋਰ ਲਗਭਗ ਕਿੰਨਾ ਆ? ਜੇ ਨਾ ਦੱਸਣਾ ਚਾਹੋ ਤਾਂ ਕੋਈ ਗੱਲ ਨਹੀਂ।');
 const {amounts,score}=numbers(corrected);
 const sales=/revenue|sales|bring in|per month|a month|monthly|ਸੇਲ|ਰੈਵਨਿਊ|ਮਹੀਨੇ ਦੇ/.test(s);
 const early=amounts.length&&sales;
 if(step==='use'&&correction.test(s)&&amounts.length)step='revonly';
 if(['business','age','type'].includes(step)&&early&&(age||step!=='business'))step='finance';
 if(step==='finance'&&amounts.length&&!sales&&/need|borrow|looking for|ਚਾਹੀਦੇ/.test(s))return ask('revenue',pick('Okay, that’s the amount you need. '+finance,'ਅੱਛਾ, ਇਹ ਰਕਮ ਚਾਹੀਦੀ ਆ। '+finance));
 if(step==='ageCredit'&&!score)return ask('credit',question);
 if(step==='ageDone'||step==='ageCredit')return ask('use',pick('What do you need the money for?','ਤੇ ਫੰਡ ਕਿਸ ਕੰਮ ਲਈ ਚਾਹੀਦੇ ਨੇ ਜੀ?'));
 if(step==='ageSales')return ask('revonly',finance);
 if(['business','age','type'].includes(step)){
  const ack=trade?pick('Got it, you’re in the '+trade[1]+' business. ','ਅੱਛਾ, '+trade[2]+' ਦਾ ਕੰਮ ਹੈ। '):pick('Okay, thanks. ','ਅੱਛਾ ਜੀ। ');
  if(!age&&step==='business'&&!skip)return ask(early?(score?'ageDone':'ageCredit'):score?'ageSales':'age',ack+pick('And how long have you been running it?','ਤੇ ਕਿੰਨਾ ਚਿਰ ਹੋ ਗਿਆ ਤੁਹਾਨੂੰ ਇਹ ਕੰਮ ਕਰਦਿਆਂ?'));
  if(age&&step==='business'&&!trade&&v.replace(/\b(i|we|have|been|it|for|about|around|years?|months?|now|since|in|business)\b|[0-9., ]|ਸਾਲ|ਮਹੀਨੇ|ਹੋ|ਗਏ|ਜੀ|ਨੂੰ|ਮੈਨੂੰ|ਹਨ/g,'').length<3)return ask('type',pick('And what does the business do?','ਤੇ ਕੰਮ ਕਾਹਦਾ ਕਰਦੇ ਹੋ ਜੀ?'));
  return ask(score?'revonly':'finance',ack+finance);
 }
 const illustration=pick('One month’s sales is just a planning example. Approval depends on lender review. ','ਇੱਕ ਮਹੀਨੇ ਦੀ ਸੇਲ ਸਿਰਫ਼ ਮਿਸਾਲ ਆ ਜੀ। ਅਪਰੂਵਲ ਲੈਂਡਰ ਫਾਈਲ ਦੇਖ ਕੇ ਦੱਸੇਗਾ। ');
 const purpose=pick('What would you use the money for?','ਕਿਸ ਕੰਮ ਲਈ ਫੰਡ ਚਾਹੀਦੇ ਨੇ ਜੀ?');
 if(step==='use'&&/truck|ਟਰੱਕ/.test(s))return ask('truck',pick('Are you adding a truck or replacing one?','ਹੋਰ ਟਰੱਕ ਪਾਉਣਾ ਆ ਜਾਂ ਪੁਰਾਣਾ ਬਦਲਣਾ ਆ ਜੀ?'));
 if(step==='truck')return end(pick('I’d start with the dealer quote and mileage. ','ਪਹਿਲਾਂ ਡੀਲਰ ਦਾ ਕੋਟ ਤੇ ਮਾਈਲੇਜ ਦੇਖ ਲੈਂਦੇ ਆਂ ਜੀ। ')+bye);
 if(step==='use'&&/oven|ਓਵਨ|equipment|ਮਸ਼ੀਨ/.test(s))return ask('quote',pick('Have you got a price from the supplier yet?','ਸਪਲਾਇਰ ਤੋਂ ਰੇਟ ਲੈ ਲਿਆ ਜੀ?'));
 if(step==='quote')return end(pick('Check whether delivery and installation are included. ','ਡਿਲੀਵਰੀ ਤੇ ਲਗਾਉਣ ਦਾ ਖਰਚਾ ਵੀ ਪੁੱਛ ਲਿਓ ਜੀ। ')+bye);
 if(step==='use'){
  const idea=/truck|equipment|machine|ਟਰੱਕ|ਮਸ਼ੀਨ|ਇਕੁਇਪਮੈਂਟ/.test(s)?pick('For equipment, I’d start with the supplier’s quote and check what’s included.','ਪਹਿਲਾਂ ਡੀਲਰ ਤੋਂ ਕੋਟ ਲੈ ਕੇ ਦੇਖੀਏ, ਉਸ ਵਿੱਚ ਕੀ ਕੁਝ ਸ਼ਾਮਲ ਹੈ।'):
  /payroll|inventory|cash flow|ਤਨਖਾਹ|ਸਟਾਕ|ਕੈਸ਼/.test(s)?pick('For cash flow, I’d compare when your bills are due with when your customers pay.','ਫਿਰ ਪਹਿਲਾਂ ਦੇਖੀਏ ਜੀ ਕਿ ਬਿੱਲ ਕਦੋਂ ਦੇਣੇ ਨੇ ਤੇ ਪੇਮੈਂਟ ਕਦੋਂ ਆਉਣੀ ਹੈ।'):
  pick('An advisor would review your bank statements and existing payments before discussing options.','ਅੱਗੇ ਆਪਾਂ ਬੈਂਕ ਸਟੇਟਮੈਂਟਾਂ ਤੇ ਚੱਲ ਰਹੀਆਂ ਕਿਸ਼ਤਾਂ ਦੇਖ ਕੇ ਹੀ ਆਪਸ਼ਨ ਦੱਸ ਸਕਾਂਗੇ।');
  return end(idea+' '+bye);
 }

 const credit=score?pick('You said your score is around '+score+'. ','ਤੇ ਸਕੋਰ ਲਗਭਗ '+(score==='700'?'ਸੱਤ ਸੌ':score)+' ਹੈ। '):'';

 if(step==='credit'&&!(amounts.length&&(sales||correction.test(s))))return ask('use',credit+illustration+purpose);
 if(step==='credit')step='revonly';
 if(!amounts.length){
  if(skip||step==='revenue'||step==='revonly')return ask('use',pick('We can leave the estimate open. ','ਕੋਈ ਗੱਲ ਨਹੀਂ ਜੀ, ਹਾਲੇ ਅੰਦਾਜ਼ਾ ਰਹਿਣ ਦਿੰਦੇ ਹਾਂ। ')+purpose);
  return ask(score?'revonly':'revenue',credit+pick('What’s the monthly sales figure before expenses, in dollars?','ਖਰਚੇ ਕੱਢਣ ਤੋਂ ਪਹਿਲਾਂ, ਮਹੀਨੇ ਦੀ ਸੇਲ ਕਿੰਨੇ ਡਾਲਰ ਬਣਦੀ ਹੈ ਜੀ?'));
 }
 const money=p&&amounts.every(x=>x%1000===0)?amounts.map(x=>pa[x/1000]||x/1000).join(' ਤੋਂ ')+' ਹਜ਼ਾਰ':amounts.join(p?' ਤੋਂ ':' to ');
 const summary=pick('About '+money+' a month, got it. ','ਅੱਛਾ, ਮਹੀਨੇ ਦੇ '+money+' ਡਾਲਰ। ')+credit;
 return !score&&!skip&&step!=='revonly'?ask('credit',summary+question):ask('use',summary+illustration+purpose);
}
