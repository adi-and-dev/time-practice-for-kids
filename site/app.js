(()=>{
'use strict';
const $=s=>document.querySelector(s),main=$('#main'),live=$('#offline-status');
const version='v1.0.1';
function status(message){live.textContent=version+' · '+message;}
const labels={analog:'Analog Clock',digital:'Digital Clock',mixed:'Mixed Clocks',basics:'Time Basics'};
const levelLabels={easy:'Easy',medium:'Medium',challenge:'Challenge'};
const icons={analog:'◷',digital:'12:30',mixed:'↔',basics:'⏳'};
const limits={easy:0,medium:45,challenge:30};
const config={activity:'analog',level:'easy',count:10,timed:false,answerMode:'choices'};
let profile=TimeProfile.load(),draftAvatar='boy';
let timerId=null,deadline=0,remaining=0,updateRegistration=null,reloadPending=false;
let screen='home',session=null,pending=null,installPrompt=null,reviewIndex=0,appInstalled=false;
const html=s=>{main.innerHTML=s;queueAnswerViewport();};
function displayProfile(){const name=profile?.nickname;const greeting=$('#home-greeting');if(greeting)greeting.textContent=name?'Hi, '+name+'!':'Hi, time explorer!';$('#profile-avatar').src=profile?.avatar==='girl'?'./avatar-girl.svg':'./avatar-boy.svg';}
const focus=()=>{main.scrollTop=0;main.focus({preventScroll:true});};
// Chrome can resize the layout viewport; Safari and older browsers may only
// resize/pan the visual viewport. Keep the quiz shell inside the visible area.
const viewport=window.visualViewport, root=document.documentElement;
function syncAnswerViewport(){
 const field=document.activeElement;
 // A submit button must not move on pointer-down before the click fires.
 const editing=screen==='quiz'&&field?.closest('#answer-form')&&!field.disabled&&(field.matches('input')||root.classList.contains('answer-keyboard'));
 const h=viewport?.height||window.innerHeight;
 const compact=!!editing&&(!viewport||Math.abs(viewport.scale-1)<.02)&&h<=600;
 const entering=compact&&!root.classList.contains('answer-keyboard');
 root.classList.toggle('answer-keyboard',compact);
 if(entering)main.scrollTop=0;
 if(compact){
  root.style.setProperty('--keyboard-height',Math.floor(h)+'px');
  root.style.setProperty('--keyboard-top',Math.max(0,viewport?.offsetTop||0)+'px');
 }else{
  root.style.removeProperty('--keyboard-height');root.style.removeProperty('--keyboard-top');
 }
}
function queueAnswerViewport(){requestAnimationFrame(syncAnswerViewport);}
document.addEventListener('focusin',syncAnswerViewport);
document.addEventListener('focusout',queueAnswerViewport);
window.addEventListener('resize',syncAnswerViewport);
viewport?.addEventListener('resize',syncAnswerViewport);
viewport?.addEventListener('scroll',syncAnswerViewport);
function navState(){for(const el of document.querySelectorAll('[data-nav]')){if(el.dataset.nav===screen)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');}}
function setScreen(s){stopTimer();screen=s;main.dataset.screen=s;navState();if(s==='home')home();if(s==='quiz'){quiz();startTimer();}if(s==='learn')learn();if(s==='result')result();if(s==='review')review();if(s==='exit')exitScreen();focus();maybeUpdate();}
function btn(text,action,cls='primary',disabled=false){return '<button type="button" class="'+cls+'" data-action="'+action+'" '+(disabled?'disabled':'')+'>'+text+'</button>';}
function home(){
 html('<section class="hero"><h1 id="home-greeting">Hi, time explorer!</h1><p>Let’s learn to tell time.</p></section>'+
 '<section class="field activity"><h2>Practise</h2><div class="choices" role="group" aria-label="Activity">'+TimeClub.activities.map(a=>'<button class="operation" data-activity="'+a+'" aria-pressed="'+(config.activity===a)+'"><span class="symbol symbol-'+a+'" aria-hidden="true">'+icons[a]+'</span><span>'+labels[a]+'</span></button>').join('')+'</div></section>'+
 '<section class="field difficulty"><div class="difficulty-heading"><h2>Difficulty</h2>'+(config.level==='easy'?'<span class="timer-option">No timer</span>':'<button class="timer-option" data-action="toggle-timer" aria-pressed="'+config.timed+'">'+(config.timed?limits[config.level]+'s · Timer on':'Timer off')+'</button>')+'</div><div class="pills" role="group" aria-label="Difficulty">'+TimeClub.levels.map(l=>'<button class="pill" data-level="'+l+'" aria-pressed="'+(config.level===l)+'">'+levelLabels[l]+'</button>').join('')+'</div></section>'+
 '<section class="field number-field"><h2>Questions</h2><div class="pills count" role="group" aria-label="Number of questions">'+[5,10,20,30].map(n=>'<button class="pill" data-count="'+n+'" aria-pressed="'+(config.count===n)+'">'+n+'</button>').join('')+'</div></section>'+
 '<section class="field answer-mode-field"><h2>Answer mode</h2><div class="pills" role="group" aria-label="Answer mode">'+['choices','typed'].map(m=>'<button class="pill" data-answer-mode="'+m+'" aria-pressed="'+(config.answerMode===m)+'">'+(m==='choices'?'Choose answer':'Type answer')+'</button>').join('')+'</div></section>'+
 '<div class="actions start-actions">'+btn('Let’s Start','start')+btn('Learn with a clock','learn','secondary')+'</div>');
 displayProfile();
}
function svgClock(time,interactive=false){
 const {hour,minute}=TimeClub.parts(time),angles=TimeClub.clockAngles(time);
 const aria=interactive?'Interactive clock. Adjust the hands or use the time controls.':('Analog clock: short hand '+(minute===0?'on '+hour:'between '+hour+' and '+(hour%12+1))+', long hand '+(minute%5===0?'on '+(minute/5||12):'at tick '+minute+' clockwise from 12')+'.');
 const marks=Array.from({length:60},(_,i)=>'<line class="'+(i%5===0?'tick major':'tick')+'" x1="120" y1="'+(i%5===0?20:16)+'" x2="120" y2="10" transform="rotate('+(i*6)+' 120 120)"/>').join('');
 const nums=Array.from({length:12},(_,i)=>{const n=i+1,a=n*Math.PI/6;return '<text class="clock-number" x="'+(120+85*Math.sin(a)).toFixed(2)+'" y="'+(120-85*Math.cos(a)+6).toFixed(2)+'">'+n+'</text>';}).join('');
 const hand=(kind,len,angle)=>'<g data-hand="'+kind+'" class="clock-hand '+kind+'" transform="rotate('+angle+' 120 120)"><line class="hand-hit" x1="120" y1="128" x2="120" y2="'+(120-len)+'"/><line class="hand-line" x1="120" y1="126" x2="120" y2="'+(120-len)+'"/></g>';
 return '<svg class="clock-face'+(interactive?' interactive-clock':'')+'" viewBox="0 0 240 240" role="img" aria-label="'+aria+'"><circle class="clock-rim" cx="120" cy="120" r="116"/><circle class="clock-inner" cx="120" cy="120" r="108"/>'+marks+nums+hand('hour',51,angles.hour)+hand('minute',78,angles.minute)+'<circle class="clock-pin" cx="120" cy="120" r="5"/></svg>';
}
function start(questions=null,meta=null,practice=false){
 const m=meta||{...config};
 const q=questions||TimeClub.generate(m.activity,m.level,m.count);
 session={questions:q,index:0,answers:[],score:0,meta:m,selected:null,practice};
 setScreen('quiz');
}
function timeDisplay(q){return q.activity==='analog'?svgClock(q.time):q.activity==='digital'?'<div class="digital-display" aria-label="Digital clock '+TimeClub.format(q.time)+'">'+TimeClub.format(q.time)+'</div>':'';}
function answerControls(s,q,done,timedOut){
 if(s.meta.answerMode==='typed'){
  const hasAnswer=done&&!timedOut;
  const selected=hasAnswer?s.selected:null;
  const state=hasAnswer?(selected===q.answer?' correct':' wrong'):'';
  const input=(id,label,value,max,mode='numeric',placeholder='')=>'<label class="typed-label" for="'+id+'">'+label+'<input id="'+id+'" type="text" inputmode="'+mode+'" maxlength="'+max+'" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="'+placeholder+'" value="'+value+'" aria-describedby="answer-error" '+(done?'disabled':'')+'></label>';
  const time=hasAnswer&&q.kind==='time'?TimeClub.parts(selected):null;
  const fields=q.kind==='time'?'<div class="time-inputs">'+input('typed-hour','Hour',time?time.hour:'',2,'numeric','H')+'<span class="colon" aria-hidden="true">:</span>'+input('typed-minute','Minutes',time?TimeClub.pad(time.minute):'',2,'numeric','MM')+'</div>'
   :input('typed-answer',q.kind==='period'?'AM or PM':'Your answer',hasAnswer?TimeClub.label(q.kind,selected):'',q.kind==='period'?4:6,q.kind==='period'?'text':'numeric','?');
  return '<form class="typed-answer'+state+'" id="answer-form" novalidate>'+fields+'<button class="primary" type="submit" '+(done?'disabled':'')+'>Submit</button><p id="answer-error" class="answer-error" role="alert"></p></form>';
 }
 return '<div class="answer-grid'+(q.kind==='period'?' period-choices':'')+'" aria-label="Answer choices">'+q.choices.map((v,i)=>{
  const c=done&&v===q.answer?'correct':done&&v===s.selected?'wrong':'',mark=c==='correct'?'✓':c==='wrong'?'✕':'';
  return '<button class="answer '+c+'" data-choice="'+i+'" '+(done?'disabled':'')+' aria-label="'+TimeClub.label(q.kind,v)+(c==='correct'?', correct answer':c==='wrong'?', incorrect answer':'')+'">'+TimeClub.label(q.kind,v)+(mark?'<span class="mark" aria-hidden="true">'+mark+'</span>':'')+'</button>';
 }).join('')+'</div>';
}
function quiz(){
 const s=session,q=s.questions[s.index],done=s.selected!==null,correct=done&&s.selected===q.answer,timedOut=s.selected==='timeout',seconds=timerLimit();
 html('<section class="quiz-layout" aria-label="Quiz"><div class="quiz-meta"><span>'+labels[q.activity]+' · '+(s.practice?'Mistakes':levelLabels[s.meta.level])+'</span>'+(seconds?'<span class="timer" id="quiz-timer" role="timer" aria-label="Time remaining">'+(timedOut?'Time up':done?'Done':seconds+'s')+'</span>':'')+'<span class="score">Score: '+s.score+'</span></div>'+
 '<div class="progress-label"><span>Question '+(s.index+1)+' of '+s.questions.length+'</span><span>'+s.answers.length+' answered</span></div><div class="progress"><progress max="'+s.questions.length+'" value="'+s.answers.length+'" aria-label="Quiz progress"></progress></div>'+
 '<div class="question '+q.activity+'-question"><h1 class="prompt">'+q.prompt+'</h1>'+timeDisplay(q)+'</div>'+
 answerControls(s,q,done,timedOut)+
 '<div id="feedback" class="feedback '+(done?(correct?'good':'try'):'')+'" role="status" aria-live="polite">'+(done?(correct?'<strong>Brilliant!</strong><p>'+q.explanation+'</p>':'<strong>'+(timedOut?'Time’s up!':'Good try!')+' The answer is '+TimeClub.label(q.kind,q.answer)+'.</strong><p>'+q.explanation+'</p>'):(s.meta.answerMode==='typed'?'Type your answer and tap Submit.':'Choose one answer.'))+'</div>'+
 '<div class="quiz-next">'+btn(s.index===s.questions.length-1?'See My Results →':'Next Question →','next','primary',!done)+'</div></section>');
}
function timerLimit(){return session&&!session.practice&&session.meta.timed?limits[session.meta.level]||0:0;}
function stopTimer(){if(timerId!==null)clearInterval(timerId);timerId=null;deadline=0;}
function isPaused(){return document.hidden||!!document.querySelector('dialog[open]');}
function drawTimer(){const el=$('#quiz-timer');if(!el)return;el.textContent=Math.ceil(remaining/1000)+'s';el.classList.toggle('urgent',remaining<=5000);}
function showFeedback(){quiz();$('#feedback').setAttribute('tabindex','-1');$('#feedback').focus({preventScroll:true});}
function finishTimeout(){if(screen!=='quiz'||!session||session.selected!==null)return;stopTimer();const q=session.questions[session.index];session.selected='timeout';session.answers.push({question:q,chosen:null,correct:false});showFeedback();}
function tick(){if(screen!=='quiz'||!session||session.selected!==null){stopTimer();return;}if(isPaused()){if(deadline){remaining=Math.max(0,deadline-performance.now());deadline=0;}return;}if(!deadline)deadline=performance.now()+remaining;remaining=Math.max(0,deadline-performance.now());drawTimer();if(remaining<=0)finishTimeout();}
function startTimer(){stopTimer();remaining=timerLimit()*1000;if(!remaining||session.selected!==null)return;drawTimer();if(!isPaused())deadline=performance.now()+remaining;timerId=setInterval(tick,100);}
function pauseTimer(){if(deadline){remaining=Math.max(0,deadline-performance.now());deadline=0;}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseTimer();else if(timerId!==null)tick();});
function answer(value){
 const s=session;if(screen!=='quiz'||!s||s.selected!==null||value===null)return;
 const q=s.questions[s.index];if(s.meta.answerMode==='choices'&&!q.choices.includes(value))return;
 if(timerId!==null&&deadline&&performance.now()>=deadline){finishTimeout();return;}stopTimer();
 s.selected=value;s.answers.push({question:q,chosen:value,correct:value===q.answer});if(value===q.answer)s.score++;showFeedback();
}
function next(){const s=session;if(s.selected===null)return;if(s.index+1===s.questions.length)setScreen('result');else{s.index++;s.selected=null;setScreen('quiz');}}
const lessons=[
 {title:'The clock hands',time:180,step:5,tip:'The short purple hand shows the hour. The long green hand shows the minutes. Move an hour or drag a hand.'},
 {title:'Half and quarter hours',time:210,step:15,tip:'Half past is 30 minutes. Quarter past is 15 minutes. Quarter to means 15 minutes until the next hour.'},
 {title:'Count the minutes',time:445,step:5,tip:'Each big mark means 5 minutes. Count 5, 10, 15, 20… all the way to 60.'},
 {title:'Exact minutes',time:257,step:1,tip:'Each small mark is one minute. The hour hand moves a little with every minute.'},
 {title:'AM, PM and a day',time:420,step:30,tip:'AM is midnight to before noon. PM is noon to before midnight. One day has 24 hours.'},
 {title:'How long does it take?',time:540,step:15,tip:'Elapsed time is how much time passes. Set a start time, then move the clock forward.'}
];
let lessonIndex=0,learnTime=lessons[0].time,durationStart=learnTime;
function options(n,start=0,format=String){return Array.from({length:n},(_,i)=>'<option value="'+(i+start)+'">'+format(i+start)+'</option>').join('');}
function learn(){
 const lesson=lessons[lessonIndex];
 html('<section class="learn-layout"><div class="learn-top"><h1>Learn Time</h1><label class="sr-only" for="lesson-choice">Choose lesson</label><select id="lesson-choice">'+lessons.map((l,i)=>'<option value="'+i+'" '+(i===lessonIndex?'selected':'')+'>'+(i+1)+'. '+l.title+'</option>').join('')+'</select></div>'+
 '<div class="learn-clock-card"><div class="clock-figure" id="learn-clock">'+svgClock(learnTime,true)+'</div><div class="hand-key"><span><i class="hour-dot"></i>Hour hand</span><span><i class="minute-dot"></i>Minute hand</span></div></div>'+
 '<div class="learn-controls"><div class="digital-editor" aria-label="Set digital time"><label><span>Hour</span><select id="learn-hour" aria-label="Set hour">'+options(12,1)+'</select></label><span class="colon" aria-hidden="true">:</span><label><span>Minute</span><select id="learn-minute" aria-label="Set minutes">'+options(60,0,TimeClub.pad)+'</select></label><button type="button" class="period-button" data-action="toggle-period" id="learn-period" aria-label="Toggle AM or PM"></button></div>'+
 '<div class="time-steppers" role="group" aria-label="Move clock time"><button class="pill" data-change="-60" aria-label="Subtract one hour">−1 hr</button><button class="pill" data-change="'+(-lesson.step)+'" aria-label="Move backward '+lesson.step+' minutes">−'+lesson.step+' min</button><button class="pill" data-change="'+lesson.step+'" aria-label="Move forward '+lesson.step+' minutes">+'+lesson.step+' min</button><button class="pill" data-change="60" aria-label="Add one hour">+1 hr</button></div>'+
 '<div class="lesson-tip"><strong id="learn-words"></strong><p>'+lesson.tip+'</p>'+(lessonIndex===5?'<div class="duration-row"><span id="duration-text"></span>'+btn('Set start','duration-start','secondary')+'</div>':'')+'</div></div>'+
 '<div class="lesson-nav"><button class="secondary" data-action="prev-lesson" '+(lessonIndex===0?'disabled':'')+'>‹ Previous</button>'+btn(lessonIndex===lessons.length-1?'Practise →':'Next lesson →',lessonIndex===lessons.length-1?'practise':'next-lesson')+'</div></section>');
 refreshLearn();wireClockDrag();
}
function refreshLearn(){
 if(screen!=='learn')return;
 const clock=$('#learn-clock .clock-face'),{hour,minute}=TimeClub.parts(learnTime),angles=TimeClub.clockAngles(learnTime);
 clock.querySelector('.clock-hand.hour').setAttribute('transform','rotate('+angles.hour+' 120 120)');
 clock.querySelector('.clock-hand.minute').setAttribute('transform','rotate('+angles.minute+' 120 120)');
 $('#learn-hour').value=String(hour);$('#learn-minute').value=String(minute);
 $('#learn-period').textContent=TimeClub.period(learnTime);
 $('#learn-words').textContent=TimeClub.word(learnTime)+' · '+TimeClub.period(learnTime);
 if(lessonIndex===5){
  const elapsed=TimeClub.wrap(learnTime-durationStart,1440);
  $('#duration-text').textContent=TimeClub.format(durationStart)+' '+TimeClub.period(durationStart)+' → '+TimeClub.format(learnTime)+' '+TimeClub.period(learnTime)+' = '+elapsed+' min'+(learnTime<durationStart?' (next day)':'');
 }
}
function changeTime(delta){learnTime=TimeClub.wrap(learnTime+delta,1440);refreshLearn();}
function chooseLesson(n){if(!Number.isInteger(n)||n<0||n>=lessons.length)return;lessonIndex=n;learnTime=lessons[n].time;durationStart=learnTime;learn();focus();}
function wireClockDrag(){
 const clock=$('#learn-clock .clock-face');let drag=null;
 function move(e){
  if(!drag||drag.id!==e.pointerId)return;
  const r=clock.getBoundingClientRect(),x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2);
  if(Math.hypot(x,y)<10)return;
  let a=TimeClub.wrap(Math.atan2(x,-y)*180/Math.PI,360);
  if(drag.hand==='minute'){
   const next=TimeClub.wrap(Math.round(a/6),60),old=TimeClub.parts(learnTime).minute;
   changeTime(TimeClub.wrap(next-old+30,60)-30);
  }else{
   const {hour,minute}=TimeClub.parts(learnTime),next=TimeClub.wrap(Math.round((a-minute*.5)/30),12),old=hour%12;
   changeTime((TimeClub.wrap(next-old+6,12)-6)*60);
  }
 }
 clock.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;const target=e.target.closest('[data-hand]');const hand=target?.dataset.hand||'minute';
  drag={id:e.pointerId,hand};clock.setPointerCapture(e.pointerId);move(e);
 });
 clock.addEventListener('pointermove',move);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])clock.addEventListener(name,e=>{if(drag?.id===e.pointerId)drag=null;});
}
function misses(){return session.answers.filter(a=>!a.correct);}
function result(){
 const s=session,n=s.questions.length,m=misses().length,pct=Math.round(s.score/n*100);
 html('<section class="results"><div class="big-icon" aria-hidden="true">'+(pct===100?'🌟':pct>=50?'🏅':'🌱')+'</div><h1>'+(pct===100?'Amazing!':'Well done!')+'</h1><div class="result-score">'+s.score+' / '+n+'</div><p>'+(pct===100?'You got every answer right!':'Every practice makes you stronger.')+'</p><div class="stats"><div class="stat"><b>'+s.score+'</b>Correct</div><div class="stat"><b>'+m+'</b>To practise</div><div class="stat"><b>'+pct+'%</b>Accuracy</div></div></section><div class="actions">'+(m?btn('Practise My Mistakes','retry')+btn('Review My Mistakes','review','secondary'):'')+btn('Play Again','again',m?'secondary':'primary')+btn('Back to Home','home','secondary')+'</div>');
}
function review(){
 const items=misses();reviewIndex=Math.max(0,Math.min(reviewIndex,items.length-1));const {question:q,chosen}=items[reviewIndex];
 html('<section class="hero"><h1>Review Mistakes</h1><p>Mistake '+(reviewIndex+1)+' of '+items.length+'</p></section><div class="mistake-list"><div class="mistake">'+timeDisplay(q)+'<strong>'+q.prompt+'</strong><p class="incorrect">'+(chosen===null?'Time ran out':'Your answer: '+TimeClub.label(q.kind,chosen))+'</p><p class="right">Correct answer: '+TimeClub.label(q.kind,q.answer)+'</p><p>'+q.explanation+'</p></div></div><div class="review-nav">'+btn('‹ Previous','review-prev','secondary',reviewIndex===0)+btn('Next ›','review-next','secondary',reviewIndex===items.length-1)+'</div><div class="actions">'+btn('Practise My Mistakes','retry')+btn('Back to Results','result','secondary')+'</div>');
}
function exitScreen(){html('<section class="exit"><div class="big-icon">🌷</div><h1>See you soon!</h1><p>Great work learning time today.</p>'+btn('Back to Home','home')+'</section>');}
function navigate(target){if(screen==='quiz'&&session&&target!=='quiz'){pending=target;pauseTimer();$('#leave-dialog').showModal();return;}applyNav(target);}
function applyNav(target){if(['home','exit','learn'].includes(target))session=null;setScreen(target);}
function updateFocus(selector){main.querySelector(selector)?.focus({preventScroll:true});}
main.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(TimeClub.activities.includes(b.dataset.activity)){config.activity=b.dataset.activity;home();updateFocus('[data-activity="'+config.activity+'"]');return;}
 if(TimeClub.levels.includes(b.dataset.level)){config.level=b.dataset.level;home();updateFocus('[data-level="'+config.level+'"]');return;}
 if([5,10,20,30].includes(Number(b.dataset.count))){config.count=Number(b.dataset.count);home();updateFocus('[data-count="'+config.count+'"]');return;}
 if(['choices','typed'].includes(b.dataset.answerMode)){config.answerMode=b.dataset.answerMode;home();updateFocus('[data-answer-mode="'+config.answerMode+'"]');return;}
 if(b.dataset.choice!==undefined&&screen==='quiz'){const q=session.questions[session.index];const i=Number(b.dataset.choice);if(Number.isInteger(i)&&i>=0&&i<q.choices.length)answer(q.choices[i]);return;}
 if(b.dataset.change!==undefined&&screen==='learn'){const v=Number(b.dataset.change);if([60,-60,lessons[lessonIndex].step,-lessons[lessonIndex].step].includes(v))changeTime(v);return;}
 switch(b.dataset.action){
 case 'toggle-timer':config.timed=!config.timed;home();updateFocus('[data-action=toggle-timer]');break;
 case 'start':start();break;case 'next':next();break;
 case 'learn':navigate('learn');break;case 'practise':navigate('home');break;
 case 'toggle-period':changeTime(720);break;case 'duration-start':durationStart=learnTime;refreshLearn();break;
 case 'prev-lesson':chooseLesson(lessonIndex-1);break;case 'next-lesson':chooseLesson(lessonIndex+1);break;
 case 'retry':{const s=session;start(TimeClub.retry(misses().map(a=>a.question)),s.meta,true);break;}
 case 'again':{const s=session;if(s.practice)start(TimeClub.retry(s.questions),s.meta,true);else start(null,s.meta);break;}
 case 'review':reviewIndex=0;setScreen('review');break;
 case 'review-prev':reviewIndex--;review();break;case 'review-next':reviewIndex++;review();break;
 case 'result':setScreen('result');break;case 'home':navigate('home');break;
 }
});
main.addEventListener('submit',e=>{
 if(e.target.id!=='answer-form')return;e.preventDefault();
 if(screen!=='quiz'||session.selected!==null)return;
 const q=session.questions[session.index];
 const inputs=q.kind==='time'?[$('#typed-hour'),$('#typed-minute')]:[$('#typed-answer')];
 const n=TimeClub.parse(q.kind,inputs[0].value,inputs[1]?.value);
 if(n===null){for(const i of inputs)i.setAttribute('aria-invalid','true');$('#answer-error').textContent=q.kind==='time'?'Enter an hour (1–12) and minutes (0–59).':q.kind==='period'?'Type AM or PM.':'Enter a whole number.';inputs[0].focus();return;}
 answer(n);
});
main.addEventListener('input',e=>{if(e.target.matches('#answer-form input')){for(const i of main.querySelectorAll('#answer-form input'))i.removeAttribute('aria-invalid');$('#answer-error').textContent='';}});
main.addEventListener('change',e=>{
 if(e.target.id==='lesson-choice'){chooseLesson(Number(e.target.value));return;}
 if(e.target.id==='learn-hour'||e.target.id==='learn-minute'){
  const h=Number($('#learn-hour').value),m=Number($('#learn-minute').value);
  if(Number.isInteger(h)&&h>=1&&h<=12&&Number.isInteger(m)&&m>=0&&m<=59){learnTime=(learnTime>=720?720:0)+(h%12)*60+m;refreshLearn();}
 }
});
document.querySelector('.top').addEventListener('click',e=>{const b=e.target.closest('[data-nav]');if(b&&['home','learn','exit'].includes(b.dataset.nav))navigate(b.dataset.nav);});
$('#stay').addEventListener('click',()=>{pending=null;$('#leave-dialog').close();if(timerId!==null)tick();});
$('#leave').addEventListener('click',()=>{const target=pending;pending=null;$('#leave-dialog').close();if(target)applyNav(target);});
$('#leave-dialog').addEventListener('cancel',()=>{pending=null;});
const installButton=$('#install-info'), installDlg=$('#install-dialog');
const installed=()=>appInstalled||window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function updateInstall(){installButton.hidden=installed();installButton.textContent=installPrompt?'Install app':'Install';$('#install-native').hidden=!installPrompt;}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;updateInstall();});
window.addEventListener('appinstalled',()=>{appInstalled=true;installPrompt=null;updateInstall();});
const guide={
 android:[['1','Open in Chrome','Use Chrome, not the browser inside a messaging app.'],['⋮','Open the menu','Tap the three dots and choose Install app, Install and create shortcut, or Add to Home screen.'],['✓','Confirm','Tap Install or Add. Open Time Club from your home screen.']],
 ios:[['1','Open in Safari','Open the link in Safari on your iPhone.'],['↑','Tap Share','Tap Share (or Page Menu → Share), then Add to Home Screen.'],['✓','Tap Add','Turn on Open as Web App if shown, then tap Add.']]
};
function showGuide(platform){const valid=platform==='ios'?'ios':'android';for(const b of installDlg.querySelectorAll('[data-platform]'))b.setAttribute('aria-pressed',String(b.dataset.platform===valid));const local=location.protocol==='file:'||location.protocol==='content:'||!window.isSecureContext;$('#install-text').textContent=local?'Open the hosted HTTPS app before installing.':'Wait for Offline ready before closing the browser.';const list=$('#install-steps');list.replaceChildren();for(const [icon,title,detail] of guide[valid]){const li=document.createElement('li'), badge=document.createElement('span'),desc=document.createElement('div'),strong=document.createElement('strong'),p=document.createElement('p');badge.className='guide-icon';badge.textContent=icon;badge.setAttribute('aria-hidden','true');strong.textContent=title;p.textContent=detail;desc.append(strong,p);li.append(badge,desc);list.append(li);}}
installButton.addEventListener('click',()=>{pauseTimer();showGuide(/iPhone|iPad|iPod/.test(navigator.userAgent)?'ios':'android');installDlg.showModal();});
installDlg.addEventListener('click',e=>{const b=e.target.closest('[data-platform]');if(b)showGuide(b.dataset.platform);});
$('#install-native').addEventListener('click',async()=>{if(!installPrompt)return;const p=installPrompt;installPrompt=null;try{await p.prompt();await p.userChoice;}catch{}updateInstall();});
$('#install-dismiss').addEventListener('click',()=>installDlg.close());
updateInstall();
const profileDialog=$('#profile-dialog');
let firstProfile=false;
function pickAvatar(v){draftAvatar=v==='girl'?'girl':'boy';for(const b of profileDialog.querySelectorAll('[data-avatar]'))b.setAttribute('aria-pressed',String(b.dataset.avatar===draftAvatar));}
function openProfile(first=false){
 pauseTimer();firstProfile=first;$('#profile-title').textContent=first?'Welcome to Time Club!':'Your profile';
 $('#profile-name').value=profile?.nickname||'';pickAvatar(profile?.avatar||'boy');$('#profile-message').textContent='';
 $('#profile-skip').textContent=first?'Skip for now':'Cancel';$('#profile-clear').hidden=first;
 profileDialog.showModal();
}
function finishProfile(value){
 const r=TimeProfile.save(value);profile=r.profile;displayProfile();
 if(r.persisted){profileDialog.close();}else{$('#profile-message').textContent='Profile is available for this session only. This browser could not save it.';$('#profile-skip').textContent='Continue';firstProfile=false;}
}
profileDialog.addEventListener('click',e=>{const b=e.target.closest('[data-avatar]');if(b)pickAvatar(b.dataset.avatar);});
$('#profile-open').addEventListener('click',()=>openProfile(false));
$('#profile-save').addEventListener('click',()=>finishProfile({nickname:$('#profile-name').value,avatar:draftAvatar}));
$('#profile-skip').addEventListener('click',()=>{if(firstProfile)finishProfile({nickname:'',avatar:'boy'});else profileDialog.close();});
$('#profile-clear').addEventListener('click',()=>{if(TimeProfile.clear()){profile=null;displayProfile();profileDialog.close();}else{$('#profile-message').textContent='This browser could not remove the saved profile.';}});
profileDialog.addEventListener('cancel',e=>{if(firstProfile){e.preventDefault();finishProfile({nickname:'',avatar:'boy'});}});
function maybeUpdate(){if(screen!=='home'||document.hidden||document.querySelector('dialog[open]'))return;if(reloadPending){location.reload();return;}if(updateRegistration?.waiting)updateRegistration.waiting.postMessage({type:'ACTIVATE_WHEN_IDLE'});}
for(const dlg of document.querySelectorAll('dialog'))dlg.addEventListener('close',()=>{if(timerId!==null)tick();maybeUpdate();});
setScreen('home');displayProfile();if(profile===null)openProfile(true);
if(document.documentElement.dataset.mode==='standalone'||location.protocol==='file:'||location.protocol==='content:'){status('Offline ready · File');}
else if('serviceWorker' in navigator){
 const sw=navigator.serviceWorker;let hadController=!!sw.controller;
 sw.addEventListener('controllerchange',()=>{if(hadController){if(screen==='home'&&!document.querySelector('dialog[open]'))location.reload();else{reloadPending=true;status('Update ready · finishes after practice');}}else{hadController=!!sw.controller;status('Offline ready');}});
 function checkUpdate(){if(!updateRegistration||!navigator.onLine)return;updateRegistration.update().catch(()=>{});maybeUpdate();}
 sw.register('./sw.js',{updateViaCache:'none'}).then(reg=>{updateRegistration=reg;const watch=()=>{const worker=reg.installing;if(worker)worker.addEventListener('statechange',()=>{if(worker.state==='installed'&&sw.controller){status('Update ready · finishes after practice');maybeUpdate();}});};reg.addEventListener('updatefound',watch);watch();maybeUpdate();return sw.ready;}).then(()=>{if(sw.controller)status('Offline ready');}).catch(()=>{status('Offline setup unavailable. Reload online to retry.');});
 window.addEventListener('online',checkUpdate);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate();});setInterval(checkUpdate,300000);
}else{status('Offline setup unavailable in this browser.');}
})();
