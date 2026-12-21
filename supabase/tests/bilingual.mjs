import assert from 'node:assert/strict';
import {script} from '../functions/vfc-voice-trial/demo.mjs';
import {greeting} from '../functions/vfc-voice/dialog.mjs';
import {neutralWording} from '../functions/vfc-voice/conversation.mjs';
const say=(step,speech,lang='pa')=>script('https://example.com',step,lang,'',speech);
assert.equal(greeting,'Hello, Satsrikal. My name is Ruksar, Raj’s personal AI assistant.');
assert.match(say('',''),/ਸਤਸ੍ਰੀਕਾਲ/);
assert.ok(say('','','en').includes(greeting));
assert.match(say('business','ਮੇਰਾ ਰੈਸਟੋਰੈਂਟ ਆ, ਦੋ ਸਾਲ ਹੋ ਗਏ'),/ਥੈਂਕ ਯੂ। ਕੈਨ ਯੂ ਆਲਸੋ ਟੈੱਲ ਮੀ, ਹਰ ਮਹੀਨੇ ਕਿੰਨਾ ਰੈਵਨਿਊ/);
assert.match(say('business','restaurant'),/step=age&/);
assert.match(say('business','two years monthly revenue 18000 credit 700'),/step=use&/);
assert.match(say('business','I need a new oven'),/step=quote&/);
assert.match(say('finance','we need a truck'),/step=truck&/);
assert.match(say('use','new oven'),/ਸਪਲਾਇਰ/);
assert.equal(neutralWording('ਅੱਛਾ ਜੀ, ਭਾਈ ਜੀ, hello').includes('ਅੱਛਾ'),false);
for(const lang of ['pa','en'])for(const step of ['','business','age','type','finance','credit','use','truck','quote'])for(const answer of ['sales','skip','equipment','cash flow','stop','truck','restaurant','monthly 15000 credit 700']){
 const value=say(step,answer,lang);
 assert.doesNotMatch(value,/ਅੱਛਾ|ਭਾਈ|bhai|sat sri akal|ਸਤਿ ਸ੍ਰੀ/i);
 if(step&&answer==='stop')assert.doesNotMatch(value,/<Gather/);
}
assert.match(say('',''),/ਕਿਸ ਚੀਜ਼ ਦਾ ਹੈ[?]/);
assert.match(say('business','restaurant two years'),/ਰੈਵਨਿਊ ਆਉਂਦਾ ਹੈ[?]/);
assert.match(say('finance','monthly 15000'),/ਕਿੰਨਾ ਕੁ ਹੈ[?]/);
console.log('Bilingual phone scenarios passed');
