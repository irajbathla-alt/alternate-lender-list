import assert from 'node:assert/strict';
import {script,numbers} from '../supabase/functions/vfc-voice-trial/demo.mjs';
import test from 'node:test';
test('Punjabi-English trial intake, corrections and stopping',()=>{

const samples=['ਮੇਰਾ monthly revenue fifteen to twenty thousand ਹੈ ਤੇ ਮੇਰਾ credit score ਹੈਗਾ seven hundred around about','ਪੰਦਰਾਂ ਤੋਂ ਵੀਹ ਹਜ਼ਾਰ ਤੇ ਸਕੋਰ ਸੱਤ ਸੌ','15,000 to 20,000 and credit score is 700','15-20k, 700','between fifteen and twenty thousand. Seven hundred','fifteen thousand to twenty thousand dollars seven hundred','ਮੇਰਾ ਮੰਥਲੀ ਰੈਵਨਿਊ ਪੰਦਰਾਂ ਤੋਂ ਵੀਹ ਹਜ਼ਾਰ ਹੈ ਤੇ ਕ੍ਰੈਡਿਟ ਸਕੋਰ ਸੱਤ ਸੌ','ਮਹੀਨੇ ਦੇ ੧੫੦੦੦ ਤੋਂ ੨੦੦੦੦ ਤੇ ਸਕੋਰ ੭੦੦'];
for(const x of samples) assert.deepEqual(numbers(x),{score:'700',amounts:[15000,20000]});
for(const [step,speech,expected] of [['','','ਸਤਿ ਸ੍ਰੀ'],['business','ਮੇਰਾ ਟਰੱਕਿੰਗ ਦਾ ਕੰਮ ਹੈ ਦੋ ਸਾਲ ਹੋ ਗਏ','step=finance'],['business','I own a pizza shop','step=age'],['business','three years','step=type'],['finance',samples[0],'step=use'],['finance','about 15000','step=credit'],['finance','seven hundred','step=revonly'],['finance','skip','step=use'],['finance','annual sales 180000','step=revenue'],['credit','seven hundred','ਸੱਤ ਸੌ'],['use','a truck','step=truck'],['business','restaurant for two years monthly revenue 20000 credit 700','step=use'],['business','pizza restaurant monthly sales 25000','step=ageCredit'],['finance','15000 actually 20000','ਵੀਹ'],['use','stop','ਧੰਨਵਾਦ']]){
 const xml=script('https://example.org',step,'pa','',speech);assert(xml.includes(expected),step+speech+xml);assert(!/<Dial|<Record/.test(xml));assert(!xml.split('method=')[0].includes('15000'))
}
});
