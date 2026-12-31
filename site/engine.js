/* Pure time-learning engine, independent of the DOM and network. */
const TimeClub=(()=>{
 'use strict';
 const activities=['analog','digital','mixed','basics'];
 const levels=['easy','medium','challenge'];
 const wrap=(n,limit=720)=>((n%limit)+limit)%limit;
 const pad=n=>String(n).padStart(2,'0');
 const parts=t=>({hour:Math.floor(wrap(t)/60)||12,minute:wrap(t)%60});
 const format=t=>{const {hour,minute}=parts(t);return hour+':'+pad(minute);};
 const period=t=>wrap(t,1440)<720?'AM':'PM';
 const label=(kind,value)=>kind==='time'?format(value):String(value);
 const range=(start,end,step=1)=>Array.from({length:Math.floor((end-start)/step)+1},(_,i)=>start+i*step);
 function shuffle(items,rng=Math.random){const list=[...items];for(let i=list.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;}
 function clockAngles(t){const {hour,minute}=parts(t);return {hour:(hour%12)*30+minute*.5,minute:minute*6};}
 function clockExplanation(t){const {hour,minute}=parts(t);return minute===0?'The long hand points to 12 (00 minutes). The short hand points to '+hour+'.': 'The long hand shows '+minute+' minute'+(minute===1?'':'s')+' past the hour. The short hand is between '+hour+' and '+(hour%12+1)+'.';}
 function word(t){const {hour,minute}=parts(t);if(minute===0)return hour+' o’clock';if(minute===30)return 'Half past '+hour;if(minute===15)return 'Quarter past '+hour;if(minute===45)return 'Quarter to '+(hour%12+1);return minute+' minute'+(minute===1?'':'s')+' past '+hour;}
 function question(id,activity,prompt,kind,answer,explanation,time=null){return {id,activity,prompt,kind,answer,explanation,time};}
 function pool(activity,level){
  if(!activities.includes(activity)||!levels.includes(level))throw Error('Invalid quiz configuration');
  if(activity==='mixed')return [...pool('analog',level),...pool('digital',level)];
  const out=[],minutes=level==='easy'?[0,30]:level==='medium'?range(0,55,5):range(0,59);
  const add=(...args)=>out.push(question(...args));
  if(activity==='analog'){
   for(let h=0;h<12;h++)for(const m of minutes){const t=h*60+m;add('a:'+t,'analog','What time is it?','time',t,clockExplanation(t),t);}
  }else if(activity==='digital'){
   for(let h=0;h<12;h++)for(const m of minutes){const t=h*60+m,{hour}=parts(t);
    if(level==='easy'){
     add('d:h:'+t,'digital','Which hour is shown?','number',hour,'The number before the colon shows the hour.',t);
     add('d:m:'+t,'digital','How many minutes past the hour?','number',m,'The number after the colon shows the minutes.',t);
    }else if(level==='medium'){
     add('d:u:'+t,'digital','How many minutes until the next hour?','number',60-m,'There are 60 minutes in an hour. '+m+' + '+(60-m)+' = 60.',t);
     add('d:m:'+t,'digital','How many minutes past the hour?','number',m,'The number after the colon shows the minutes.',t);
    }else{
     for(const delta of [5,10,15,20,30,45,60]){
      const ans=wrap(t+delta);add('d:f:'+t+':'+delta,'digital','What time will it be in '+delta+' minutes?','time',ans,format(t)+' + '+delta+' minutes = '+format(ans)+'.',t);
     }
     if(m>0)add('d:u:'+t,'digital','How many minutes until the next hour?','number',60-m,m+' + '+(60-m)+' = 60 minutes.',t);
    }
   }
  }else{
   const b=(key,prompt,kind,answer,explanation)=>add('b:'+key,'basics',prompt,kind,answer,explanation);
   if(level==='easy'){
    b('hour','How many minutes make one hour?','number',60,'The minute hand goes all the way around in 60 minutes.');
    b('day','How many hours make one day?','number',24,'There are 24 hours from one midnight to the next.');
    b('half','How many minutes make half an hour?','number',30,'Half of 60 minutes is 30 minutes.');
    b('quarter','How many minutes make a quarter of an hour?','number',15,'60 minutes divided into four equal parts is 15.');
    b('seconds','How many seconds make one minute?','number',60,'60 seconds make one minute.');
    b('clock','How many numbers are on an analog clock face?','number',12,'A standard analog clock has the numbers 1 to 12.');
    b('midday','Is 12 noon AM or PM?','period','PM','Noon is 12:00 PM.');
    b('midnight','Is midnight AM or PM?','period','AM','Midnight is 12:00 AM, the start of a new day.');
    for(const h of range(6,11))b('morning:'+h,'It is '+h+' o’clock in the morning. AM or PM?','period','AM','AM covers the time from midnight up to noon.');
    for(const h of range(1,11))b('after:'+h,'It is '+h+' o’clock in the afternoon or evening. AM or PM?','period','PM','PM covers the time from noon up to midnight.');
   }else{
    for(let h=1;h<=(level==='medium'?6:12);h++){
     b('hour:'+h,'How many minutes are in '+h+' hour'+(h===1?'':'s')+'?','number',h*60,h+' × 60 = '+(h*60)+' minutes.');
     b('minute:'+h,'How many hours are in '+h*60+' minutes?','number',h,h*60+' ÷ 60 = '+h+' hour'+(h===1?'':'s')+'.');
     for(const m of (level==='medium'?[15,30,45]:[5,10,20,35,45,55])){
      b('duration:'+h+':'+m,'How many minutes are in '+h+' hour'+(h===1?'':'s')+' and '+m+' minutes?','number',h*60+m,h*60+' + '+m+' = '+(h*60+m)+' minutes.');
     }
    }
    for(const h of range(6,11)){
     const t=h*60+15,d=level==='medium'?30:75;
     b('start:'+h,'School activity starts at '+format(t)+' AM and ends at '+format(t+d)+' AM. How many minutes long is it?','number',d,'Count forward '+d+' minutes from '+format(t)+' to '+format(t+d)+'.');
    }
    if(level==='challenge'){
     b('noon-cross','Lunch starts at 11:45 AM and lasts 30 minutes. Does it end in AM or PM?','period','PM','It ends at 12:15 PM, after noon.');
     b('noon-duration','A lesson starts at 11:40 AM and ends at 12:10 PM. How many minutes long is it?','number',30,'20 minutes to noon, plus 10 minutes = 30 minutes.');
     b('midnight-cross','It is 11:55 PM. Five minutes later, is it AM or PM?','period','AM','At midnight, the new day begins at 12:00 AM.');
    }
   }
  }
  return out;
 }
 function choices(q,rng=Math.random){
  if(q.kind==='period')return shuffle(['AM','PM'],rng);
  const a=q.answer;
  const candidates=q.kind==='time'?[60,-60,5,-5,15,-15,30,-30].map(d=>wrap(a+d))
   :[a+1,a-1,a+5,a-5,a+10,a-10,a+15,a-15,a*2,Math.floor(a/2)].filter(n=>Number.isInteger(n)&&n>=0);
  const allowed=n=>q.id.startsWith('d:h:')?n>=1&&n<=12:q.id.startsWith('d:m:')?n>=0&&n<=59:q.id.startsWith('d:u:')?n>=1&&n<=60:true;
  const possible=shuffle([...new Set(candidates.filter(n=>n!==a&&allowed(n)))],rng);
  if(q.id.startsWith('d:h:'))for(let n=1;possible.length<3&&n<=12;n++)if(n!==a&&!possible.includes(n))possible.push(n);
  if(q.id.startsWith('d:m:')||q.id.startsWith('d:u:'))for(let n=1;possible.length<3&&n<=59;n++)if(n!==a&&!possible.includes(n))possible.push(n);
  for(let d=1;possible.length<3;d++)if(!possible.includes(a+d))possible.push(a+d);
  return shuffle([a,...possible.slice(0,3)],rng);
 }
 function generate(activity,level,count,rng=Math.random){
  if(!Number.isInteger(count)||count<1||count>30)throw Error('Invalid question count');
  if(activity==='mixed'){
   const a=generate('analog',level,Math.ceil(count/2),rng),d=count>1?generate('digital',level,Math.floor(count/2),rng):[];
   return shuffle([...a,...d],rng);
  }
  const p=pool(activity,level),out=[];
  while(out.length<count){
   const deck=shuffle(p,rng);if(out.length&&deck.length>1&&deck[0].id===out.at(-1).id)[deck[0],deck[1]]=[deck[1],deck[0]];
   for(const q of deck){out.push({...q,choices:choices(q,rng)});if(out.length===count)break;}
  }
  return out;
 }
 function retry(questions,rng=Math.random){return shuffle(questions,rng).map(q=>({...q,choices:choices(q,rng)}));}
 function parse(kind,raw,minuteRaw){
  const s=String(raw??'').trim();
  if(kind==='time'){
   const m=String(minuteRaw??'').trim();
   if(!/^\d{1,2}$/.test(s)||!/^\d{1,2}$/.test(m)||+s<1||+s>12||+m>59)return null;
   return (+s%12)*60+ +m;
  }
  if(kind==='number')return /^\d{1,6}$/.test(s)?+s:null;
  if(kind==='period'){const p=s.toUpperCase().replace(/\./g,'');return p==='AM'||p==='PM'?p:null;}
  return null;
 }
 return {activities,levels,wrap,pad,parts,format,period,label,clockAngles,clockExplanation,word,pool,choices,generate,retry,parse};
})();
if(typeof module!=='undefined')module.exports=TimeClub;
