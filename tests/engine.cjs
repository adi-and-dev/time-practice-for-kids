'use strict';
const assert=require('node:assert/strict'),T=require('../site/engine.js');
let checks=0,questions=0;
const check=(v,msg)=>{assert(v,msg);checks++;};
const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++;};
for(let t=0;t<720;t++){
 const p=T.parts(t),a=T.clockAngles(t);
 eq(p.hour,Math.floor(t/60)||12);eq(p.minute,t%60);
 eq(a.minute,p.minute*6);eq(a.hour,(p.hour%12)*30+p.minute/2);
 eq(T.parse('time',String(p.hour),String(p.minute)),t);
}
eq(T.format(0),'12:00');eq(T.format(719),'11:59');eq(T.format(720),'12:00');
eq(T.period(0),'AM');eq(T.period(719),'AM');eq(T.period(720),'PM');eq(T.period(1439),'PM');eq(T.period(1440),'AM');
eq(T.word(195),'Quarter past 3');eq(T.word(225),'Quarter to 4');eq(T.word(690),'Half past 11');
for(const [kind,raw,min] of [['time','0','00'],['time','13','00'],['time','4','60'],['time','4',''],['time','-1','15'],['time','x','15'],['number',''],['number','x'],['number','1.5'],['number','-2'],['number','<img>'],['number','9999999'],['period','morning'],['period','']])eq(T.parse(kind,raw,min),null,'invalid answer');
eq(T.parse('number','0'),0);eq(T.parse('number','001'),1);eq(T.parse('period',' a.m. '),'AM');eq(T.parse('period','pm'),'PM');
const seeded=()=>{let n=163185;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/2**32);};const rng=seeded();
for(const level of T.levels)for(const activity of T.activities){
 const pool=T.pool(activity,level);check(pool.length>0,'nonempty pool');eq(new Set(pool.map(q=>q.id)).size,pool.length,'unique question identifiers');
 for(const q of pool){
  questions++;
  check(q.prompt.length>0&&q.explanation.length>0,'question content');
  if(q.kind==='time')check(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<720,'time range');
  if(q.kind==='number')check(Number.isInteger(q.answer)&&q.answer>=0,'numeric answer');
  if(q.kind==='period')check(['AM','PM'].includes(q.answer),'period answer');
  if(q.activity==='analog'){eq(q.answer,q.time);check(level==='easy'?[0,30].includes(q.time%60):level==='medium'?q.time%5===0:true,'analog difficulty');}
  if(q.id.startsWith('d:f:')){const [, ,t,delta]=q.id.split(':');eq(q.answer,(+t+ +delta)%720,'elapsed time');}
  if(q.id.startsWith('d:u:'))eq(q.answer,60-q.time%60,'until next hour');
  if(q.id.startsWith('d:m:'))eq(q.answer,q.time%60,'minute reading');
  if(q.id.startsWith('d:h:'))eq(q.answer,Math.floor(q.time/60)||12,'hour reading');
  const choices=T.choices(q,rng);eq(choices.length,q.kind==='period'?2:4);eq(new Set(choices).size,choices.length);check(choices.includes(q.answer));
  if(q.kind==='time')check(choices.every(n=>n>=0&&n<720),'valid time choices');
  if(q.id.startsWith('d:h:'))check(choices.every(n=>n>=1&&n<=12),'valid hour choices');
 }
 for(const n of [5,10,20,30]){
  const quiz=T.generate(activity,level,n,rng);eq(quiz.length,n);check(quiz.every(q=>q.choices.includes(q.answer)));if(activity==='mixed'){eq(quiz.filter(q=>q.activity==='analog').length,Math.ceil(n/2));eq(quiz.filter(q=>q.activity==='digital').length,Math.floor(n/2));}
  if(pool.length>=n)eq(new Set(quiz.map(q=>q.id)).size,n,'no repeated items');
  else check(quiz.every((q,i)=>i===0||q.id!==quiz[i-1].id),'no adjacent repeated items');
  eq(T.retry(quiz,rng).map(q=>q.id).sort(),quiz.map(q=>q.id).sort());
 }
}
for(const args of [['foo','easy',5],['analog','hard',5],['analog','easy',0],['analog','easy',31]])assert.throws(()=>T.generate(...args));
console.log(JSON.stringify({checks,questions,status:'PASS'}));
