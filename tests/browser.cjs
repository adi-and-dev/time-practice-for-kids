'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const site=path.join(__dirname,'../site'),prefix='/time-practice-for-kids/';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'};
(async()=>{
 let launch={headless:true,args:['--no-sandbox']};
 if(process.env.CHROME_PACKAGE){const c=(await import(process.env.CHROME_PACKAGE)).default;launch={...launch,executablePath:await c.executablePath(),args:[...c.args,'--no-sandbox']};}
 else if(process.env.CHROME_PATH)launch.executablePath=process.env.CHROME_PATH;
 const browser=await chromium.launch(launch);
 const remote=process.env.TEST_URL;let server,simulateUpdate=false;
 if(!remote){
  server=http.createServer((req,res)=>{
   const u=new URL(req.url,'http://localhost');
   if(u.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'});return res.end('<!doctype html><title>Test origin</title>');}
   if(u.pathname==='/math-practice-for-kids/test.txt'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('Math Club sibling');}
   const f=u.pathname===prefix?'index.html':u.pathname.startsWith(prefix)?u.pathname.slice(prefix.length):'';
   if(!f||f.includes('/')||!fs.existsSync(path.join(site,f))||!fs.statSync(path.join(site,f)).isFile()){res.writeHead(404);return res.end('not found');}
   res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(f==='sw.js'&&simulateUpdate?fs.readFileSync(path.join(site,f),'utf8').replace('1.0.1','1.0.2-test'):fs.readFileSync(path.join(site,f)));
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 }
 const url=remote||'http://127.0.0.1:'+server.address().port+prefix,origin=new URL(url).origin;
 const context=await browser.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
 const errors=[],external=[];let checks=0;
 const check=(condition,label)=>{assert(condition,label);checks++;};
 await context.addInitScript(()=>{window.__csp=[];document.addEventListener('securitypolicyviolation',e=>window.__csp.push(e.violatedDirective));});
 context.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url());});
 const pg=await context.newPage();pg.on('pageerror',e=>errors.push(e.message));
 try{
  if(!remote){await pg.goto(origin+'/');await pg.evaluate(async()=>{const c=await caches.open('math-club::sibling::1.5.0');await c.put('/math-practice-for-kids/test.txt',new Response('cached sibling'));});}
  await pg.goto(url+'?q=%3Cscript%3Ealert(1)%3C/script%3E#%3Cimg%3E');await pg.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  await pg.waitForFunction(()=>document.querySelector('#offline-status').textContent.includes('Offline ready'));
  check((await pg.locator('#offline-status').innerText()).includes('v1.0.1'),'visible release');
  check((await pg.locator('#home-greeting').innerText())==='Hi, time explorer!','URL injection inert');
  check(await pg.locator('#profile-dialog').isVisible(),'first profile');
  await pg.locator('#profile-name').fill('Time Star');await pg.locator('[data-avatar=girl]').click();await pg.locator('#profile-save').click();await pg.reload();
  check((await pg.locator('#home-greeting').innerText())==='Hi, Time Star!','nickname persisted');
  check(await pg.locator('#profile-avatar').getAttribute('src')==='./avatar-girl.svg','avatar persisted');
  await pg.locator('#profile-open').click();await pg.locator('#profile-name').fill('<img onerror=alert(1)>');await pg.locator('#profile-save').click();
  check(await pg.locator('#home-greeting img').count()===0,'nickname safely text');
  await pg.locator('#profile-open').click();await pg.locator('#profile-clear').click();check((await pg.locator('#home-greeting').innerText())==='Hi, time explorer!','remove profile');
  await pg.locator('#profile-open').click();await pg.locator('#profile-name').fill('Time Star');await pg.locator('[data-avatar=girl]').click();await pg.locator('#profile-save').click();
  const cached=await pg.evaluate(async()=>{const keys=await caches.keys(),scope=(await navigator.serviceWorker.getRegistration()).scope,name='time-club::'+encodeURIComponent(scope)+'::1.0.1';const c=await caches.open(name);return{keys,scope,assets:(await c.keys()).map(r=>r.url)};});
  check(cached.scope===url,'project path service worker');check(cached.assets.length===10&&cached.assets.every(a=>a.startsWith(url)),'scoped cache assets');
  if(!remote){check(cached.keys.includes('math-club::sibling::1.5.0'),'Math Club cache preserved');check(await pg.evaluate(()=>fetch('/math-practice-for-kids/test.txt').then(r=>r.text()))==='Math Club sibling','Math Club path not intercepted');const unknown=await context.newPage();check((await unknown.goto(url+'unknown')).status()===404,'unknown path 404');await unknown.close();}
  const devtools=await context.newCDPSession(pg);const manifest=await devtools.send('Page.getAppManifest'),install=await devtools.send('Page.getInstallabilityErrors');
  check(!manifest.errors.some(e=>e.critical),'valid manifest');check(install.installabilityErrors.length===0,JSON.stringify(install.installabilityErrors));
  check((await pg.evaluate(()=>window.__csp)).length===0,'no normal CSP violation');
  await pg.evaluate(()=>{const s=document.createElement('script');s.textContent='window.__unsafeRan=true';document.body.append(s);});
  check(!(await pg.evaluate(()=>window.__unsafeRan===true)),'CSP blocks inline script');await pg.waitForFunction(()=>window.__csp.some(v=>v.startsWith('script-src')));await pg.evaluate(()=>window.__csp=[]);
  const click=s=>pg.locator(s).click(),goHome=async()=>{await click('[data-nav=home]');if(await pg.locator('#leave-dialog').isVisible())await click('#leave');};
  const fit=async(label)=>{
   const problems=await pg.evaluate(()=>{const main=document.querySelector('main'),r=main.getBoundingClientRect();const out=[];if(main.scrollWidth>main.clientWidth+2)out.push('main horizontal scroll');for(const el of main.querySelectorAll('button,input,select,.clock-face,.question,.feedback,.typed-answer,.answer-grid')){const b=el.getBoundingClientRect();if(b.width===0||b.height===0||b.left<r.left-1||b.right>r.right+1||el.scrollWidth>el.clientWidth+4)out.push(el.className||el.id||el.tagName);}for(const face of main.querySelectorAll('.clock-face')){const b=face.getBoundingClientRect(),card=face.closest('.question,.learn-clock-card'),c=card.getBoundingClientRect(),prompt=card.querySelector('.prompt'),key=card.querySelector('.hand-key');if(b.top<c.top-1||b.bottom>c.bottom+1||b.left<c.left-1||b.right>c.right+1)out.push('clock outside card');if(prompt&&b.top<prompt.getBoundingClientRect().bottom-1)out.push('clock overlaps prompt');if(key&&b.bottom>key.getBoundingClientRect().top+1)out.push('clock overlaps legend');}return out;});
   check(problems.length===0,label+' overflow '+problems.join(', '));
  };
  const clockTime=async()=>pg.locator('.question .clock-face').evaluate(svg=>{const angle=e=>Number(e.getAttribute('transform').match(/rotate\(([\d.]+)/)[1]);const m=Math.round(angle(svg.querySelector('.clock-hand.minute'))/6);const h=Math.round((angle(svg.querySelector('.clock-hand.hour'))-m*.5)/30)||12;return{h,m,label:h+':'+String(m).padStart(2,'0')};});
  check(await pg.locator('[data-answer-mode=choices]').getAttribute('aria-pressed')==='true','choice mode default');
  for(const [w,h] of [[320,480],[360,568],[390,650],[360,800],[390,844],[768,1024],[640,360],[844,390]]){
   await pg.setViewportSize({width:w,height:h});await goHome();await click('[data-activity=analog]');await click('[data-level=easy]');await click('[data-count="5"]');await click('[data-answer-mode=choices]');await fit(w+' home');
   await click('[data-action=start]');await fit(w+' quiz');check(await pg.locator('.clock-number').count()===12,'clock numbers');check(await pg.locator('.tick').count()===60,'60 marks');check(await pg.locator('[data-answer-mode]').count()===0,'mode never shown during quiz');
   const t=await clockTime();await pg.locator('.answer').filter({hasText:new RegExp('^'+t.label+'$')}).click();check((await pg.locator('#feedback').innerText()).includes('Brilliant'),'analog clock choice right');check(await pg.locator('.answer:disabled').count()===4,'locked choices');await fit(w+' feedback');
   await goHome();await click('[data-answer-mode=typed]');await click('[data-action=start]');await fit(w+' typed quiz');check(await pg.locator('.answer-grid').count()===0,'no choices rendered');check(await pg.locator('[data-answer-mode]').count()===0,'no mode selector rendered');

   if(w===390&&h===844){
    // Simulate Android's resized layout viewport, and Safari's visual-only resize/pan.
    await pg.locator('#typed-hour').focus();await pg.setViewportSize({width:390,height:340});
    await pg.waitForFunction(()=>document.documentElement.classList.contains('answer-keyboard'));
    const visible=async(top,bottom)=>pg.evaluate(([top,bottom,q])=>['.top','.quiz-meta',q,'#answer-form input','#answer-form button'].every(s=>Array.from(document.querySelectorAll(s)).every(e=>{const r=e.getBoundingClientRect();return r.top>=top-1&&r.bottom<=bottom+1&&r.height>0;})),[top,bottom,'.clock-face']);
    check(await visible(0,340),'question, header and submit remain above resized keyboard');
    await pg.setViewportSize({width:390,height:844});
    await pg.evaluate(()=>{const v=window.visualViewport;Object.defineProperty(v,'height',{configurable:true,value:340});Object.defineProperty(v,'offsetTop',{configurable:true,value:160});v.dispatchEvent(new Event('resize'));v.dispatchEvent(new Event('scroll'));});
    await pg.waitForFunction(()=>document.querySelector('.shell').getBoundingClientRect().top===160);
    check(await visible(160,500),'question, header and submit remain in panned visual viewport');
    await pg.evaluate(()=>{const v=window.visualViewport;delete v.height;delete v.offsetTop;v.dispatchEvent(new Event('resize'));document.activeElement.blur();});
    await pg.waitForFunction(()=>!document.documentElement.classList.contains('answer-keyboard'));
    check(await pg.locator('.footer').isVisible(),'normal layout restores after keyboard');
   }
   await pg.locator('#typed-hour').fill('13');await pg.locator('#typed-minute').fill('61');await click('#answer-form button');check((await pg.locator('#answer-error').innerText()).includes('Enter an hour'),'invalid time rejected');check((await pg.locator('.score').innerText())==='Score: 0','invalid input did not score');
   const time=await clockTime();await pg.locator('#typed-hour').fill(String(time.h));await pg.locator('#typed-minute').fill(String(time.m));await pg.locator('#typed-minute').press('Enter');check((await pg.locator('#feedback').innerText()).includes('Brilliant'),'typed analog time correct');check(await pg.locator('#typed-hour').isDisabled(),'typed submit locked');await fit(w+' typed feedback');await click('[data-action=next]');check(await pg.locator('#typed-hour').inputValue()==='','new input cleared');
   await goHome();await click('[data-nav=learn]');await fit(w+' learn');check(await pg.locator('.clock-face').count()===1,'learning clock');check(await pg.locator('#learn-hour').count()===1,'editable digital hour');
  }
  await pg.setViewportSize({width:360,height:640});await pg.selectOption('#lesson-choice','3');await pg.selectOption('#learn-hour','11');await pg.selectOption('#learn-minute','59');
  check(await pg.locator('.clock-hand.hour').getAttribute('transform')==='rotate(359.5 120 120)','minute moves hour hand accurately');
  await click('[data-change="1"]');check(await pg.locator('#learn-hour').inputValue()==='12'&&await pg.locator('#learn-minute').inputValue()==='0','minute rollover');check(await pg.locator('#learn-period').innerText()==='PM','noon period rollover');await click('[data-action=toggle-period]');check(await pg.locator('#learn-period').innerText()==='AM','AM PM toggle');
  await pg.selectOption('#learn-hour','4');await pg.selectOption('#learn-minute','0');
  const r=await pg.locator('.clock-face').boundingBox();
  await pg.mouse.move(r.x+r.width/2,r.y+r.height/2-r.height*78/240);await pg.mouse.down();await pg.mouse.move(r.x+r.width/2+r.width*78/240,r.y+r.height/2,{steps:8});await pg.mouse.up();
  check(await pg.locator('#learn-minute').inputValue()==='15','drag minute hand updates digital');check(await pg.locator('#learn-hour').inputValue()==='4','drag preserves hour before rollover');
  await pg.selectOption('#lesson-choice','5');await click('[data-action=duration-start]');await click('[data-change="15"]');check((await pg.locator('#duration-text').innerText()).includes('15 min'),'elapsed time explorer');await click('[data-action=practise]');
  // Complete a typed quiz with deliberate mistakes, then review, retry and replay.
  await click('[data-activity=analog]');await click('[data-level=challenge]');await click('[data-answer-mode=typed]');await click('[data-action=start]');
  for(let i=0;i<5;i++){const t=await clockTime();await pg.locator('#typed-hour').fill(String(i===0?t.h%12+1:t.h));await pg.locator('#typed-minute').fill(String(t.m));await click('#answer-form button');check((await pg.locator('#feedback').innerText()).includes(i===0?'The answer is':'Brilliant'),'typed feedback');await click('[data-action=next]');}
  check((await pg.locator('.result-score').innerText())==='4 / 5','typed score');await click('[data-action=review]');check((await pg.locator('.incorrect').innerText()).includes('Your answer:'),'review chosen time');await click('[data-action=retry]');check(await pg.locator('.answer-grid').count()===0,'retry keeps typed mode');check(await pg.locator('#quiz-timer').count()===0,'retry untimed');const retry=await clockTime();await pg.locator('#typed-hour').fill(String(retry.h));await pg.locator('#typed-minute').fill(String(retry.m));await click('#answer-form button');await click('[data-action=next]');await click('[data-action=again]');check(await pg.locator('#typed-hour').count()===1,'replay typed');await goHome();
  // Digital, mixed, and fundamentals, with no answer choices in typed mode.
  await click('[data-activity=digital]');await click('[data-level=easy]');await click('[data-action=start]');
  for(let i=0;i<5;i++){check(await pg.locator('.answer-grid').count()===0,'digital no choices');const [h,m]=(await pg.locator('.digital-display').innerText()).split(':').map(Number);const prompt=await pg.locator('.prompt').innerText();await pg.locator('#typed-answer').fill(String(prompt.startsWith('Which hour')?h:m));await click('#answer-form button');check((await pg.locator('#feedback').innerText()).includes('Brilliant'),'digital comprehension');await click('[data-action=next]');}check((await pg.locator('.result-score').innerText())==='5 / 5','digital score');await goHome();
  await click('[data-activity=mixed]');await click('[data-level=medium]');await click('[data-action=start]');let analog=0,digital=0;for(let i=0;i<5;i++){check(await pg.locator('.answer-grid').count()===0,'mixed typed has no choices');if(await pg.locator('.clock-face').count()){analog++;const t=await clockTime();await pg.locator('#typed-hour').fill(String(t.h));await pg.locator('#typed-minute').fill(String(t.m));}else{digital++;const m=Number((await pg.locator('.digital-display').innerText()).split(':')[1]);const text=await pg.locator('.prompt').innerText();await pg.locator('#typed-answer').fill(String(text.includes('until')?60-m:m));}await click('#answer-form button');check((await pg.locator('#feedback').innerText()).includes('Brilliant'),'mixed correct');await click('[data-action=next]');}check(analog===3&&digital===2,'balanced mixed');await goHome();
  await click('[data-activity=basics]');await click('[data-level=easy]');await click('[data-count="30"]');await click('[data-action=start]');let periods=0,numerics=0;
  for(let i=0;i<30;i++){
   check(await pg.locator('.answer-grid').count()===0,'fundamentals typed has no choices');const p=await pg.locator('.prompt').innerText();
   let v=p.includes('AM or PM')?((p.includes('morning')||p.includes('midnight'))?'a.m.':'PM'):p.includes('one hour')?60:p.includes('one day')?24:p.includes('half')?30:p.includes('quarter')?15:p.includes('seconds')?60:12;
   if(p.includes('AM or PM'))periods++;else numerics++;
   await pg.locator('#typed-answer').fill(String(v));await click('#answer-form button');check((await pg.locator('#feedback').innerText()).includes('Brilliant'),'basic quiz correct: '+p);await click('[data-action=next]');
  }check(periods>0&&numerics>0,'typed AM/PM and numeric basics');check((await pg.locator('.result-score').innerText())==='30 / 30','basic score');await goHome();
  // Optional timers and pause, and install guidance.
  await pg.setViewportSize({width:320,height:480});await click('#install-info');for(const platform of ['android','ios']){await click('[data-platform='+platform+']');check(await pg.locator('#install-steps li').count()===3,'install guide '+platform);}await click('#install-dismiss');
  await click('[data-activity=analog]');await click('[data-count="5"]');await click('[data-level=challenge]');await click('[data-answer-mode=typed]');await pg.clock.install();
  check((await pg.locator('.timer-option').innerText())==='Timer off','timer optional off by default');await click('[data-action=toggle-timer]');await click('[data-action=start]');check((await pg.locator('#quiz-timer').innerText())==='30s','timer starts');await pg.clock.fastForward(2000);
  await click('[data-nav=home]');await pg.clock.fastForward(50000);check(await pg.locator('#typed-hour').isEnabled(),'leave dialog pauses timer');await click('#stay');await pg.clock.fastForward(29000);check((await pg.locator('#feedback').innerText()).includes('Time’s up!'),'timeout');check(await pg.locator('#typed-hour').isDisabled(),'timeout locks typed');
  await goHome();await click('[data-action=toggle-timer]');await click('[data-action=start]');check(await pg.locator('#quiz-timer').count()===0,'timer disabled');
  if(!remote){simulateUpdate=true;await pg.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});await pg.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting);check(await pg.locator('#typed-hour').isEnabled(),'update waits while practising');await goHome();await pg.waitForFunction(async()=> (await caches.keys()).some(k=>k.endsWith('1.0.2-test'))&&!(await caches.keys()).some(k=>k.startsWith('time-club::')&&k.endsWith('::1.0.1')));await pg.waitForFunction(()=>document.querySelector('#home-greeting')?.textContent==='Hi, Time Star!');check(await pg.evaluate(async()=> (await caches.keys()).includes('math-club::sibling::1.5.0')),'update preserves Math Club cache');}else await goHome();
  check((await pg.evaluate(()=>window.__csp)).length===0,'normal CSP');check(errors.length===0,'runtime errors '+errors.join(';'));check(external.length===0,'external requests '+external.join(';'));
  await context.setOffline(true);await pg.close();const offline=await context.newPage();await offline.goto(url);check((await offline.locator('#home-greeting').innerText())==='Hi, Time Star!','offline relaunch and profile');await offline.locator('[data-nav=learn]').click();check(await offline.locator('.clock-face').count()===1,'offline learn');await offline.locator('[data-nav=home]').click();await offline.locator('[data-answer-mode=typed]').click();await offline.locator('[data-action=start]').click();check(await offline.locator('#typed-hour').count()===1,'offline typed quiz');check(await offline.locator('.answer-grid').count()===0,'offline typed no options');
  console.log(JSON.stringify({checks,assets:cached.assets.length,installabilityErrors:install.installabilityErrors,runtimeErrors:errors,status:'PASS',target:remote?'HTTPS deployment':'local Pages subpath'}));
 }finally{await context.close();await browser.close();if(server)server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
