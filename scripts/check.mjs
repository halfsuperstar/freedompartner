// Opens every page and tries every tool in a simulated browser. Run npm install, then npm run check.
import { JSDOM, VirtualConsole } from 'jsdom';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const root=new URL('../',import.meta.url).pathname;
const vc=new VirtualConsole(); vc.on('jsdomError',e=>console.log('JSDOM',e.message));
const dom=new JSDOM(readFileSync(root+'index.html','utf8'),{url:'https://hub.test/',virtualConsole:vc,pretendToBeVisual:true});
const w=dom.window; const errs=[]; 
for(const k of ['window','document','location','localStorage','FormData','Blob','Event','navigator','HTMLElement','MouseEvent'])Object.defineProperty(globalThis,k,{value:k==='window'?w:w[k],configurable:true,writable:true});
globalThis.addEventListener=w.addEventListener.bind(w);globalThis.scrollTo=()=>{};globalThis.scrollY=0;globalThis.innerWidth=390;w.HTMLElement.prototype.scrollIntoView=()=>{};
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
globalThis.fetch=async u=>({ok:true,json:async()=>JSON.parse(readFileSync(root+u,'utf8'))});
let clip='';Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async t=>{clip=t}}});
const ce=console.error;console.error=(...a)=>{errs.push(a.map(String).join(' '));ce(...a)};
await import(pathToFileURL(root+'js/app.js'));
const wait=(ms=30)=>new Promise(r=>setTimeout(r,ms)); await wait(200);
const V=()=>w.document.querySelector('#view'); const $=s=>w.document.querySelector(s);
let n=0,bad=0; const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}};
const go=async h=>{w.location.hash=h;await wait(15)};
const click=async s=>{const e=typeof s==='string'?$(s):s;if(!e){ok(0,'no element '+s);return}e.click();await wait(10)};
const submit=async(name,vals={})=>{const f=$(`[data-form="${name}"]`);if(!f){ok(0,'no form '+name);return}for(const[k,v]of Object.entries(vals)){const el=f.elements[k];if(el.type==='checkbox')el.checked=v;else el.value=v}f.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait(20)};
const snaps={};const snap=k=>{snaps[k]=w.document.documentElement.outerHTML};
export {w,V,$,ok,go,click,submit,wait,snap,snaps,errs};
const D=(await import(pathToFileURL(root+'js/util.js'))).D;
snap('home');
ok(V().querySelector('.hero h2')?.textContent===D.stories[0].headline,'hero is newest story');
// every link on every page resolves to a real page
const seen=new Set(['#home']),q=['#home'];
while(q.length){const h=q.shift();await go(h);ok(!/didn't open|not found/i.test(V().textContent),'page '+h);
 ok(V().querySelectorAll('h1').length===1,'one h1 on '+h+' '+V().querySelectorAll('h1').length);
 ok(!/undefined|NaN|\[object|null/.test(V().textContent),'junk text on '+h);
 for(const e of V().querySelectorAll('button,a'))ok((e.textContent.trim()||e.getAttribute('aria-label')),'unnamed control on '+h);
 for(const e of V().querySelectorAll('input:not([type=hidden]):not([hidden]),select,textarea'))ok(e.labels?.length||e.getAttribute('aria-label'),'unlabelled field on '+h+' '+e.id);
 for(const a of w.document.querySelectorAll('a[href^="#"]')){const x=a.getAttribute('href');if(!seen.has(x)){seen.add(x);q.push(x)}}}
console.log('pages crawled',seen.size);
const {store}=await import(pathToFileURL(root+'js/store.js'));
const txt=()=>V().textContent; const pickAns=async v=>{for(const e of [...w.document.querySelectorAll(`input[value=${v}]`)]){e.checked=true;e.dispatchEvent(new w.Event('change',{bubbles:true}));await wait(1)}};
// the four tabs, in order, on phone and computer
for(const id of ['tabs','side']){const t=[...$('#'+id).querySelectorAll('a[href^="#"]:not(.logo)')].map(a=>a.textContent+a.getAttribute('href')).join();ok(t==='Home#home,News#news,Watch#watch,Tools#tools',id+' '+t)}
for(const [h,t] of [['pov-housing','news'],['papers','news'],['course-voter-contact','watch'],['ideas','tools'],['checklists','tools'],['saved','home']]){await go('#'+h);ok($('#tabs [aria-current]')?.getAttribute('href')==='#'+t,h+' sits under '+t)}
await go('#tools');await go('#calendar');ok($('.back a').getAttribute('href')==='#tools','back to the tab it came from');await go('#home');await go('#calendar');ok($('.back a').getAttribute('href')==='#home','back home');
{await go('#home');const t=txt();ok(t.indexOf('Coming Up')>0&&t.indexOf('Coming Up')<t.indexOf('Headlines')&&!/Staff Tools|Event Ideas/.test(t),'Home starts with the calendar, then headlines, no tools')}
for(const h of ['#profile','#explore']){await go(h);ok(/^Good /.test(V().querySelector('h1').textContent),'old link lands home '+h)}ok(!/My Profile|Add your name/.test(w.document.body.textContent),'no profile');
for(const h of ['#home','#news','#watch','#tools'])ok(seen.has(h),'reachable '+h);for(const h of ['#calendar','#learn','#povs','#papers','#saved','#install','#scores','#assess-venue','#search','#alerts'])ok(seen.has(h),'still reachable '+h);
await go('#pov-housing');await click('[data-act=save]');await go('#saved');ok(/Housing/.test(txt()),'saved list');
// calendar
await go('#calendar');await click('[data-act="new-event"]');
await submit('event',{title:'Staff training',type:'training',date:'2026-12-29',end:'2026-12-28'});ok($('#ev-err').textContent,'end before start refused');
await submit('event',{title:'Staff training',type:'training',date:'2026-12-29',end:'',start:'09:00',finish:'11:30',location:'Room 2'});
ok(txt().includes('Staff training'),'event shows');snap('calendar');
await click('[data-act="cal-type"][data-v="deadline"]');ok(!txt().includes('Staff training'),'filter');await click('[data-act="cal-type"][data-v="all"]');
await click('[data-act="cal-move"][data-n="1"]');ok(/January 2027/.test(txt())&&/Martin Luther King/.test(txt()),'next month');await click('[data-act="cal-today"]');
await go('#home');ok(txt().includes('Staff training')&&$('.round .dot'),'home shows event');await go('#alerts');ok(txt().includes('Staff training'),'alerts');
const {ics}=await import(pathToFileURL(root+'js/calendar.js'));const I=ics([{id:'a',title:'A, b; c',date:'2026-12-31',start:'09:00',finish:'10:00'},{id:'b',title:'All',date:'2026-12-31'}]);ok(I.includes('SUMMARY:A\\, b\\; c')&&I.includes('DTEND;VALUE=DATE:20270101'),'ics');
// checklist
await go('#checklists');await click('[data-act="new-checklist"]');await submit('checklist',{name:'Town hall',date:'2027-02-10',outdoor:true});
ok(/^#checklist-/.test(w.location.hash),'opens');ok(/weather/.test(txt())&&!/Order food/.test(txt()),'only what applies');ok(/Event day/.test(txt())&&/After the event/.test(txt()),'grouped by when');
{const heads=[...V().querySelectorAll('section h2')].map(x=>x.textContent);ok(heads.indexOf('Coming up')<heads.indexOf('Event day')&&heads.indexOf('Event day')<heads.indexOf('After the event'),'order '+heads)}
let c=$('[data-change=tick]');const nm=c.closest('label').textContent;c.checked=true;c.dispatchEvent(new w.Event('change',{bubbles:true}));await wait(10);ok(/1 of \d+ done/.test(txt())&&!txt().includes(nm),'ticked task leaves to-do');await click('[data-v=done]');ok(txt().includes(nm),'and shows in done');await click('[data-v=todo]');
await click('[data-act="add-task"]');await submit('task',{t:'Bring flags',owner:'Sam'});ok(/Bring flags/.test(txt())&&/Sam/.test(txt()),'own task');snap('checklist');await click('[data-act="copy-checklist"]');ok(/\[x\]/.test(clip)&&/Bring flags \(Sam\)/.test(clip),'copy');
await click('[data-act="task"]');await submit('task',{owner:'Lee',due:'2027-01-02'});ok(/Lee/.test(txt())&&/Jan 2/.test(txt()),'edit task');
// venue and office
for(const k of ['venue','office']){await go('#assess-'+k);await submit('assess',{name:'Main site'});ok(/^#assessment-/.test(w.location.hash)&&/1 of \d/.test(txt()),'starts '+k);snap('part-'+k);
 await click('input[value=no]');{const n=$('input[value=no]');n.checked=true;n.dispatchEvent(new w.Event('change',{bubbles:true}));await wait(3)}ok($('.tip'),'fix shows');const note=$('[data-change=note]');note.value='Sam by Friday';note.dispatchEvent(new w.Event('change',{bubbles:true}));
 let g=0;while($('[data-act=part][data-n="1"]')&&g++<12)await click('[data-act=part][data-n="1"]');ok(/questions left/.test(txt()),'unfinished says so');await click('[data-act="part-go"]');
 g=0;while($('[data-act=part][data-n="1"]')&&g++<12){for(const q of w.document.querySelectorAll('[data-q]'))if(![...q.querySelectorAll('input[type=radio]')].some(x=>x.checked)){const y=q.querySelector('input[value=yes]');y.checked=true;y.dispatchEvent(new w.Event('change',{bubbles:true}));await wait(1)}await click('[data-act=part][data-n="1"]')}
 ok(/1 thing to fix/.test(txt())&&/Sam by Friday/.test(txt()),'result '+k);snap('result-'+k);await click('[data-act="copy-assess"]');ok(/Sam by Friday/.test(clip)&&!/Not answered/.test(clip),'report '+k)}
// event security level rules
const T=await import(pathToFileURL(root+'js/tools.js'));const Q=T.questions('event');ok(Q.length===16,'16 questions');
const lv=(yes,skip)=>T.riskLevel({kind:'event',ans:Object.fromEntries(Q.filter((q,i)=>i!==skip).map(q=>[q.k,{v:yes.includes(q.t)?'yes':'no'}]))});
const pl=Q.filter(q=>!q.floor).map(q=>q.t),dis=Q.find(q=>q.floor==='High').t,med=Q.filter(q=>q.floor==='Medium').map(q=>q.t);ok(/disrupting/.test(dis)&&med.length===2,'floors');
ok(lv([],3)===null,'no level until all answered');ok(lv([]).level==='Low','0 low');ok(lv(pl.slice(0,2)).level==='Low','2 low');ok(lv(pl.slice(0,3)).level==='Medium','3 medium');ok(lv(pl.slice(0,6)).level==='High','6 high');ok(lv(pl.slice(0,9)).level==='Critical','9 critical');
ok(lv([dis]).level==='High','planned disruption is High');for(const m of med)ok(lv([m]).level==='Medium','medium floor');ok(lv([dis,...pl.slice(0,8)]).level==='Critical','floor never lowers');ok(lv([dis]).actions.length===12,'actions add up '+lv([dis]).actions.length);
await go('#assess-event');ok(/are a draft/.test(txt()),'draft notice');snap('assess');await submit('assess',{name:'Gala'});snap('part');
{let g=0;while($('[data-act=part][data-n="1"]')&&g++<9){ok(!/Risk level/.test(txt()),'no level while answering');for(const q of w.document.querySelectorAll('[data-q]')){const t=q.querySelector('legend').textContent,e=q.querySelector(`input[value=${t===dis?'yes':'no'}]`);e.checked=true;e.dispatchEvent(new w.Event('change',{bubbles:true}));await wait(1)}await click('[data-act=part][data-n="1"]')}}
ok($('.pov .big').textContent==='High'&&txt().includes(dis),'level and reason');snap('risk');await click('[data-act="copy-assess"]');ok(/Risk level: High/.test(clip),'risk report');
// event ideas
await go('#ideas');snap('ideas');ok(/1 of 4/.test(txt()),'step 1');await click('[data-act="idea-set"][data-v="Homeowners"]');ok(w.location.hash==='#ideas-2'&&$('.pill.big').textContent==='Property taxes','best topics first');snap('ideas2');
await click('[data-act="idea-set"][data-v="housing"]');ok(/Home builder/.test(txt())&&!/Doctor or nurse/.test(txt()),'speakers fit');await click('[data-act="idea-own"]');await submit('idea-own',{v:'Our mayor'});ok(w.location.hash==='#ideas-4','own answer');await click('[data-act="idea-set"][data-v="Outdoors"]');
ok(w.location.hash==='#ideas-pick'&&/Homeowners, Housing, Our mayor, Outdoors/.test(txt()),'choices kept');ok(V().querySelectorAll('.card').length===4,'four events');snap('ideaspick');
await go(V().querySelector('.card').getAttribute('href'));snap('format');await click('[data-act="idea-keep"]');ok(/^#plan-/.test(w.location.hash),'kept');const planHash=w.location.hash;
await click('[data-act="plan-edit"]');await submit('plan',{title:'Housing talk',date:'2027-03-10',start:'18:00',location:'Library',count:'40'});ok(/Mar 10/.test(txt())&&/Library/.test(txt()),'details');snap('plan');
await click('[data-act="plan-check"]');ok($('#c-name').value==='Housing talk'&&$('#c-date').value==='2027-03-10','prefilled');await submit('checklist',{});ok(/^#checklist-/.test(w.location.hash),'linked');
await go(planHash);await click('[data-act="plan-edit"]');await submit('plan',{date:'2027-03-17'});{const k=store.list('checklists').find(x=>x.plan);ok(k.date==='2027-03-17'&&k.items[0].due==='2027-02-03','dates move')}
await click('[data-act="plan-assess"][data-k="event"]');ok(/Housing talk/.test(txt()),'security prefilled');await go(planHash);
await click('[data-act="plan-prompt"]');await click('[data-act="prompt-copy"][data-v="Quick Brief"]');ok(/2-paragraph overview/.test(clip)&&!/^8\. /m.test(clip)&&/let owners build more/.test(clip),'quick brief stays quick, position included');
await click('[data-act="plan-crm"]');ok(/Issue focus: Housing/.test(clip),'i360 copy');
const seenT=new Set();for(let i=0;i<60;i++){await go('#ideas');await click('[data-act="idea-any"]');const m=$('.sub').textContent;const a=D.planner.audiences.find(x=>m.startsWith(x.name)),t=D.planner.teachers.find(x=>m.includes(', '+x.name+', ')),I=D.issues.find(x=>m.includes(', '+x.short+', '));seenT.add(m);ok(a&&t&&I&&a.issues.includes(I.id)&&t.issues.includes(I.id),'surprise fits: '+m)}ok(seenT.size>15,'variety');
await go('#ideas-housing');await click('[data-act="idea-skip"]');ok($('[data-v="housing"]').getAttribute('aria-pressed')==='true','issue carried in');
// quizzes
const play=async()=>{let n=0;while($('[data-act="quiz-pick"]')&&n<40){await click('[data-act="quiz-pick"]');ok($('.opt.right'),'right shown');ok([...w.document.querySelectorAll('.opt span')].map(x=>x.textContent).every((x,i,a)=>a.indexOf(x)===i),'distinct options');if(!n)snap('quiz');n++;await click('#quiz-next')}return n};
await go('#learn');snap('learn');ok(w.document.querySelectorAll('.deck').length===12,'12 decks');await click('[data-v="daily"]');ok(await play()===5,'daily five');snap('score');await click('[data-act="quiz-missed"]')&&0;if($('[data-act="quiz-pick"]'))ok(await play()>0,'missed again');
for(const d of D.decks){await go('#learn');const b=$(`[data-act=deck][data-v="${d.id}"]`);if(b.disabled){ok(d.id==='libre','only LIBRE waits');continue}b.click();await wait(10);const n=await play();ok(n>=5&&n<=10,'round '+d.id+' '+n)}
await go('#scores');snap('scores');ok(V().querySelectorAll('.mast').length,'practice list');await click('.mast');ok(await play()>0,'issue quiz');
for(const c of D.courses){await go('#course-'+c.id);await click('[data-act="course-quiz"]');const N=D.questions.filter(q=>q.quiz===c.quiz).length;ok(await play()===N,'course quiz '+c.id);ok(/pass/i.test(txt()),'pass mark')}
for(const q of D.questions)ok(q.options[q.answer]!==undefined&&q.why,'answer and reason: '+q.q);
await go('#game-stance');await click('[data-act="stance-go"]');await click('[data-act=stance]');await click('[data-act=stance]');snap('stance');
await go('#game-match');for(const i of [...w.document.querySelectorAll('[data-act=match-a]')].map(x=>x.dataset.v)){await click(`[data-act=match-a][data-v="${i}"]`);await click(`[data-act=match-b][data-v="${i}"]`)}ok(/You matched all five/.test(txt()),'match done');
await go('#game-cards');await click('.flash');snap('cards');await click('[data-act="card-next"]');ok(/2 of/.test(txt()),'cards');
// videos: all 11 lessons play the right YouTube video, in order
await go('#watch');snap('watch');ok([...V().querySelectorAll('h2')].map(x=>x.textContent).join()===D.courses.map(c=>c.title).join()&&!V().querySelector('[href^="#video-"]'),'only series on Learning Videos');
for(const c of D.courses){await go('#course-'+c.id);const t=txt();ok(c.about&&c.end&&t.indexOf(c.about)<t.indexOf(c.lessons[0].about)&&t.indexOf(c.end)>t.indexOf(c.lessons.at(-1).about)&&c.lessons.every(l=>l.about&&t.includes(l.title)&&t.includes(l.about)),'series page '+c.id)}
await go('#course-voter-contact');snap('course');ok(V().querySelectorAll('.card').length===11&&!/Coming soon/.test(txt()),'11 lessons ready');
const ids=['GFyYTTouq3c','L_2wF3IfD80','yMIjD5aEolQ','15VR-I4U1Lo','mVqNmORkzLs','_BFGTRm_6fo','HoWv5sI5z-w','JUDC8CxEECg','Wb9IYj48jnw','w0iuSpDK6Ps','g4pqPOQkdsE'];
for(let i=0;i<11;i++){await go('#video-voter-contact-'+(i+1));ok($('#yt')?.src.startsWith('https://www.youtube-nocookie.com/embed/'+ids[i]+'?'),'lesson '+(i+1));ok(!/[?&](list|source_ve_path|embeds)/.test($('#yt').src),'no tracking')}
snap('video');await submit('vnote',{t:'Ask first'});ok(/Ask first/.test(txt()),'note');
{const f=$('#yt');const send=(info,origin='https://www.youtube-nocookie.com')=>w.dispatchEvent(new w.MessageEvent('message',{data:JSON.stringify({info}),origin,source:f.contentWindow}));
 send({playerState:0},'https://evil.example');ok(!store.get('watch','voter-contact-11')?.seen,'other sites ignored');send({currentTime:42});ok(store.get('watch','voter-contact-11').at===42,'place kept');send({playerState:0});ok(store.get('watch','voter-contact-11').seen,'marks itself watched')}
await go('#video-onboarding-1');ok(/Video coming soon/.test(txt())&&!$('iframe'),'unrecorded lesson never plays');
// story, issues, search
await go('#story-'+D.stories[0].id);ok(txt().includes('To dive deeper, please contact your Policy POC on this issue.')&&!/hot take/i.test(txt()),'POC line');snap('story');
await go('#pov-housing');snap('pov');await go('#povs');snap('povs');await go('#papers');snap('papers');await go('#news');snap('news');await go('#tools');snap('tools');
await go('#search');{const i=$('#q');i.value='tariff';i.dispatchEvent(new w.Event('input',{bubbles:true}));await wait(5);ok(/Tariffs, trade/.test($('#results').textContent),'search')}snap('search');
await go('#home');snap('home');await click('#fab');ok($('#sheet').open,'create sheet');
ok(store.restore(store.dump())>5,'backup round trip');
// headline photos: the article's own picture, its credit, and the drawing when it can't load
for(const s of D.stories){await go('#story-'+s.id);const im=V().querySelector('.hero img.cover'),a=V().querySelector('a.hero');ok(a?.getAttribute('href')===s.url&&a.target==='_blank','story picture opens the article '+s.id);if(!s.image){ok(!im&&$('.hero svg.cover'),'drawing '+s.id);continue}ok(im?.getAttribute('src')===s.image&&txt().includes('Photo: '+s.credit),'photo and credit '+s.id);im.dispatchEvent(new w.Event('error'));ok(!V().querySelector('.hero img')&&$('.hero svg.cover'),'falls back '+s.id)}
// no login, and the phone steps
await go('#install');ok(/Safari/.test(txt())&&/Chrome/.test(txt())&&/no login/.test(txt()),'phone steps');
{const e=new w.Event('beforeinstallprompt',{cancelable:true});let asked=0;e.prompt=()=>asked++;Object.defineProperty(e,'userChoice',{value:Promise.resolve({outcome:'accepted'})});w.dispatchEvent(e);await wait(10);await click('[data-act=install]');ok(asked===1&&e.defaultPrevented,'one tap install')}
for(const h of seen){await go(h);ok(!w.document.querySelector('input[type=password]')&&!/\b(log ?in to|sign in to|create an account)\b/i.test(txt()),'no login on '+h)}
{const m=JSON.parse(readFileSync(root+'manifest.webmanifest','utf8'));for(const i of m.icons)ok(existsSync(root+i.src),'icon '+i.src);const list=JSON.parse(/FILES = (.*);/.exec(readFileSync(root+'sw.js','utf8'))[1]);for(const f of list.slice(1))ok(existsSync(root+f),'kept file '+f)}
// one look: every page heading and wording rule
for(const h of seen){await go(h);const s=txt();ok(!/[—–]/.test(s.replace(/\s+/g,' ').slice(0,1e5))||h.startsWith('#story')||h.startsWith('#paper'),'dash on '+h);ok(V().querySelectorAll('.btn:not(.alt):not(.danger)').length<=2,'one main button on '+h)}
ok(!errs.length,'console errors '+errs.length);
console.log(`${n-bad}/${n} checks passed`);process.exit(bad?1:0);
