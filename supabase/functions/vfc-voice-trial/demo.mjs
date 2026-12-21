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
 const bye=pick('Thanks for your time. Take care.','ਥੈਂਕ ਯੂ। ਟੇਕ ਕੇਅਰ।');
 const n=Number(turn)||0;
 function ask(next,t){
  const url=base+'?step='+next+'&amp;lang='+(p?'pa':'en')+'&amp;turn='+(n+1);
  return '<Response><Gather input="speech dtmf" language="'+pick('en-US','pa-guru-IN')+'" speechTimeout="1" timeout="7" numDigits="1" action="'+url+'" method="POST">'+say(t)+'</Gather>'+say(bye)+'</Response>';
 }
 const opening=pick('Can you tell me a little about your business?','ਕੈਨ ਯੂ ਟੈੱਲ ਮੀ, ਤੁਹਾਡਾ ਬਿਜ਼ਨਸ ਕਿਸ ਚੀਜ਼ ਦਾ ਹੈ?');
 if(!step)return ask('business',pick('Hello, Satsrikal. My name is Ruksar, Raj’s personal AI assistant. Twilio processes speech for this demo. Please use made-up details. ', 'ਹੈਲੋ, ਸਤਸ੍ਰੀਕਾਲ। ਮਾਈ ਨੇਮ ਇਜ਼ ਰੁਖ਼ਸਾਰ, ਰਾਜ ਦੀ ਪਰਸਨਲ ਏ ਆਈ ਅਸਿਸਟੈਂਟ। ਟਵਿਲੀਓ ਇਸ ਡੈਮੋ ਦੀ ਸਪੀਚ ਪ੍ਰੋਸੈੱਸ ਕਰਦਾ ਹੈ। ਪਲੀਜ਼ ਯੂਜ਼ ਮੇਡ ਅੱਪ ਡੀਟੇਲਜ਼। ')+opening);
 if(key==='9'||n>=8||['block','decline'].includes(intent(s))||/goodbye|hang up|ਬੱਸ/.test(s))return end(bye);
 if(key==='1'||key==='2'||/^(english|punjabi|ਪੰਜਾਬੀ|ਅੰਗਰੇਜ਼ੀ|ਇੰਗਲਿਸ਼)[ .!]*$/.test(s))return ask('business',opening);
 const correction=/(?:actually|i meant|sorry,? i mean|correction|ਮੇਰਾ ਮਤਲਬ|ਸੌਰੀ)[ ,:]+/;
 const corrected=s.split(correction).pop();
 const v=normal(corrected);
 if(/what.*rate|interest rate|what.*qualify|how much can i get|guarantee|ਰੇਟ ਕੀ|ਵਿਆਜ|ਕਿੰਨਾ ਮਿਲ/.test(s)&&!/\d/.test(s))
  return ask('use',pick('Only a lender can confirm terms after reviewing the file. What were you planning to use the money for?','ਰੇਟ ਤੇ ਅਮਾਊਂਟ ਲੈਂਡਰ ਹੀ ਕਨਫਰਮ ਕਰੇਗਾ। ਤੁਹਾਨੂੰ ਪੈਸੇ ਕਿਸ ਕੰਮ ਲਈ ਚਾਹੀਦੇ ਨੇ?'));
 const skip=/skip|rather not|prefer not|don.t know|not sure|ਪਤਾ ਨਹੀਂ|ਨਹੀਂ ਦੱਸ|ਛੱਡ|ਸਕਿੱਪ/.test(s);
 const age=/years?\b|months?\b|weeks?\b|ਸਾਲ|\d+\s*ਮਹੀਨ|ਵਰ੍ਹ|ਯੀਅਰ|ਮੰਥ|since \d{4}|new business|ਹੁਣੇ ਸ਼ੁਰੂ/.test(v);
 const trade=[[/truck|transport|logistic|ਟਰੱਕ|ਟਰਾਂਸਪੋਰਟ|ਟਰਾਂਸਪੋਰਟੇਸ਼ਨ|ਟ੍ਰਕ/,'trucking','ਟਰੱਕਿੰਗ'],[/pizza|ਪੀਜ਼ਾ|ਪੀਜ਼ਾ/,'pizza','ਪੀਜ਼ੇ'],[/restaurant|cafe|ਰੈਸਟੋਰੈਂਟ|ਰੈਸਟੋਰੰਟ|ਰੈਸਟੋਰਾਂ|ਕੈਫੇ/,'restaurant','ਰੈਸਟੋਰੈਂਟ'],[/construction|ਕੰਸਟਰਕਸ਼ਨ/,'construction','ਕੰਸਟਰਕਸ਼ਨ'],[/salon|ਸੈਲੂਨ/,'salon','ਸੈਲੂਨ'],[/store|retail|shop|ਸਟੋਰ|ਦੁਕਾਨ/,'retail','ਦੁਕਾਨ']].find(r=>r[0].test(s));
 const finance=pick('Can you also tell me roughly how much revenue you bring in each month?', 'ਕੈਨ ਯੂ ਆਲਸੋ ਟੈੱਲ ਮੀ, ਹਰ ਮਹੀਨੇ ਕਿੰਨਾ ਰੈਵਨਿਊ ਆਉਂਦਾ ਹੈ?');
 const question=pick('Roughly where’s your personal credit score? You can skip this.', 'ਐਂਡ ਤੁਹਾਡਾ ਪਰਸਨਲ ਕ੍ਰੈਡਿਟ ਸਕੋਰ ਕਿੰਨਾ ਕੁ ਹੈ? ਯੂ ਕੈਨ ਸਕਿੱਪ ਦਿਸ।');
 const {amounts,score}=numbers(corrected);
 const sales=/revenue|sales|bring in|per month|a month|monthly|ਸੇਲ|ਰੈਵਨਿਊ|ਰੇਵੇਨਿਊ|ਮੰਥਲੀ|ਹਰ ਮਹੀਨੇ|ਮਹੀਨੇ ਦੇ/.test(s);
 const early=amounts.length&&sales;
 if(step==='use'&&correction.test(s)&&amounts.length)step='revonly';
 if(['business','age','type'].includes(step)&&early&&(age||step!=='business'))step='finance';
 if(step==='finance'&&amounts.length&&!/truck\b|ਓਵਨ|oven|equipment|ਮਸ਼ੀਨ|ਟਰੱਕ/.test(s)&&!sales&&/need|borrow|looking for|ਚਾਹੀਦੇ/.test(s))return ask('revenue',pick('Okay, that’s the amount you need. '+finance,'ਥੈਂਕ ਯੂ। ਇਹ ਤੁਹਾਡੀ ਫੰਡਿੰਗ ਅਮਾਊਂਟ ਹੈ। '+finance));
 if(step==='ageCredit'&&!score)return ask('credit',question);
 if(step==='ageDone'||step==='ageCredit')return ask('use',pick('What do you need the money for?','ਤੇ ਫੰਡਿੰਗ ਕਿਸ ਲਈ ਚਾਹੀਦੀ ਹੈ?'));
 if(step==='ageSales')return ask('revonly',finance);
 if(['business','age','finance','credit','revonly'].includes(step)&&/need|buy|replace|adding|ਖਰੀਦ|ਲੈਣਾ|ਚਾਹੀਦ|ਰਿਪਲੇਸ/.test(s)&&/truck\b|ਓਵਨ|oven|equipment|ਮਸ਼ੀਨ|ਟਰੱਕ(?!ਿੰਗ)/.test(s))step='use';
 if(['business','age','type'].includes(step)){
  const ack=pick('Thank you. ','ਥੈਂਕ ਯੂ। ');
  if(!age&&step==='business'&&!skip)return ask(early?(score?'ageDone':'ageCredit'):score?'ageSales':'age',ack+pick('And how long have you been running it?','ਤੇ ਬਿਜ਼ਨਸ ਸਟਾਰਟ ਕੀਤੇ ਕਿੰਨਾ ਟਾਈਮ ਹੋ ਗਿਆ ਹੈ?'));
  if(age&&step==='business'&&!trade&&v.replace(/\b(i|we|have|been|it|for|about|around|years?|months?|now|since|in|business)\b|[0-9., ]|ਸਾਲ|ਮਹੀਨੇ|ਹੋ|ਗਏ|ਜੀ|ਨੂੰ|ਮੈਨੂੰ|ਹਨ/g,'').length<3)return ask('type',pick('And what does the business do?','ਐਂਡ ਵੱਟ ਟਾਈਪ ਆਫ਼ ਬਿਜ਼ਨਸ ਹੈ?'));
  return ask(score?'revonly':'finance',ack+finance);
 }
 const illustration=pick('Only the lender can confirm an offer. ', 'ਫਾਈਨਲ ਆਫਰ ਲੈਂਡਰ ਹੀ ਕਨਫਰਮ ਕਰੇਗਾ। ');
 const purpose=pick('What would you like the funds for?', 'ਫੰਡਿੰਗ ਤੁਹਾਨੂੰ ਕਾਹਦੇ ਲਈ ਚਾਹੀਦੀ ਹੈ?');

 if(step==='use'&&/truck|ਟਰੱਕ/.test(s))return ask('truck',pick('Are you adding a truck or replacing one?','ਟਰੱਕ ਰਿਪਲੇਸ ਕਰਨਾ ਹੈ ਜਾਂ ਇੱਕ ਹੋਰ ਐਡ ਕਰਨਾ ਹੈ?'));
 if(step==='truck')return end(pick('I’d start with the dealer quote and mileage. ','ਨੈਕਸਟ ਸਟੈੱਪ, ਡੀਲਰ ਦਾ ਕੋਟ ਤੇ ਮਾਈਲੇਜ ਚੈੱਕ ਕਰ ਲਓ। ')+bye);
 if(step==='use'&&/oven|ਓਵਨ|equipment|ਮਸ਼ੀਨ/.test(s))return ask('quote',pick('Have you got a price from the supplier yet?','ਸਪਲਾਇਰ ਤੋਂ ਕੋਟ ਮਿਲ ਗਿਆ ਜਾਂ ਹਾਲੇ ਪ੍ਰਾਈਸ ਚੈੱਕ ਕਰ ਰਹੇ ਹੋ?'));
 if(step==='quote')return end(pick('Check whether delivery and installation are included. ','ਚੈੱਕ ਕਰ ਲਿਓ, ਡਿਲਿਵਰੀ ਤੇ ਇੰਸਟਾਲੇਸ਼ਨ ਇਨਕਲੂਡਿਡ ਨੇ ਕਿ ਨਹੀਂ। ')+bye);
 if(step==='use'){
  const idea=/truck|equipment|machine|ਟਰੱਕ|ਮਸ਼ੀਨ|ਇਕੁਇਪਮੈਂਟ/.test(s)?pick('For equipment, I’d start with the supplier’s quote and check what’s included.','ਪਹਿਲਾਂ ਡੀਲਰ ਤੋਂ ਕੋਟ ਲੈ ਕੇ ਦੇਖੀਏ, ਉਸ ਵਿੱਚ ਕੀ ਕੁਝ ਸ਼ਾਮਲ ਹੈ।'):
  /payroll|inventory|cash flow|ਤਨਖਾਹ|ਸਟਾਕ|ਕੈਸ਼/.test(s)?pick('For cash flow, I’d compare when your bills are due with when your customers pay.','ਕੈਸ਼ ਫਲੋ ਲਈ ਪੇਮੈਂਟ ਡੇਟਸ ਤੇ ਬਿੱਲਾਂ ਦੀਆਂ ਡਿਊ ਡੇਟਸ ਕੰਪੇਅਰ ਕਰੀਏ।'):
  pick('An advisor would review your bank statements and existing payments before discussing options.','ਅੱਗੇ ਆਪਾਂ ਬੈਂਕ ਸਟੇਟਮੈਂਟਾਂ ਤੇ ਚੱਲ ਰਹੀਆਂ ਕਿਸ਼ਤਾਂ ਦੇਖ ਕੇ ਹੀ ਆਪਸ਼ਨ ਦੱਸ ਸਕਾਂਗੇ।');
  return end(idea+' '+bye);
 }

 const credit=score?pick('You said your score is around '+score+'. ','ਤੇ ਸਕੋਰ ਲਗਭਗ '+(score==='700'?'ਸੱਤ ਸੌ':score)+' ਹੈ। '):'';

 if(step==='credit'&&!(amounts.length&&(sales||correction.test(s))))return ask('use',credit+illustration+purpose);
 if(step==='credit')step='revonly';
 if(!amounts.length){
  if(skip||step==='revenue'||step==='revonly')return ask('use',pick('We can leave the estimate open. ','ਨੋ ਪ੍ਰੌਬਲਮ, ਇਹ ਸਕਿੱਪ ਕਰ ਲੈਂਦੇ ਆਂ। ')+purpose);
  return ask(score?'revonly':'revenue',credit+pick('What’s the monthly sales figure before expenses, in dollars?','ਮੈਨੂੰ ਬੱਸ ਰਫ਼ ਆਈਡੀਆ ਦੇ ਦਿਓ, ਐਕਸਪੈਂਸਿਜ਼ ਤੋਂ ਪਹਿਲਾਂ ਮੰਥਲੀ ਰੈਵਨਿਊ ਕਿੰਨਾ ਹੈ?'));
 }
 const money=p&&amounts.every(x=>x%1000===0)?amounts.map(x=>pa[x/1000]||x/1000).join(' ਤੋਂ ')+' ਹਜ਼ਾਰ':amounts.join(p?' ਤੋਂ ':' to ');
 const summary=pick('So about '+money+' a month. ','ਸੋ, ਹਰ ਮਹੀਨੇ '+money+' ਡਾਲਰ। ')+credit;
 return !score&&!skip&&step!=='revonly'?ask('credit',summary+question):ask('use',summary+illustration+purpose);
}
