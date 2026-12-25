// Opens every page and tries every tool in a simulated browser. Needs jsdom: npm install --no-save jsdom, then node scripts/check.mjs
import { JSDOM, VirtualConsole } from 'jsdom';
import { readFileSync } from 'node:fs';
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
// profile
await go('#profile');await submit('profile',{name:'Kennedy <b>x</b>',role:'Director',team:'State'});ok(!V().querySelector('h1 b'),'escaped name');snap('profile');
await submit('profile',{name:'Sample Name',role:'Director',team:'State'});
// calendar
await go('#calendar');await click('[data-act="new-event"]');
await submit('event',{title:'Staff training',type:'training',date:'2026-12-29',end:'2026-12-28'});ok($('#ev-err').textContent,'end before start refused');
await submit('event',{title:'Staff training',type:'training',date:'2026-12-29',end:'',start:'09:00',finish:'11:30',location:'Room 2'});
ok(V().textContent.includes('Staff training'),'event shows');ok(V().textContent.includes('Christmas Day'),'holiday');snap('calendar');
await click('[data-act="cal-move"][data-n="1"]');ok(V().querySelector('h1').textContent==='January 2027','next month');ok(/Martin Luther King/.test(V().textContent),'MLK Jan');
await click('[data-act="cal-today"]');await click('[data-act="cal-type"][data-v="training"]');ok(!V().textContent.includes('Staff training'),'filter');await click('[data-act="cal-type"][data-v="training"]');
await go('#home');ok(V().textContent.includes('Staff training'),'home shows event');ok($('.round .dot'),'bell dot');
await go('#alerts');ok(V().textContent.includes('Staff training'),'alerts');
const {ics}=await import(pathToFileURL(root+'js/calendar.js'));const I=ics([{id:'a',title:'A, b; c',date:'2026-12-31',start:'09:00',finish:'10:00'},{id:'b',title:'All',date:'2026-12-31'}]);ok(I.includes('SUMMARY:A\\, b\\; c')&&I.includes('DTEND;VALUE=DATE:20270101'),'ics');
// checklist
await go('#checklists');await click('[data-act="new-checklist"]');await submit('checklist',{name:'Town hall',date:'2027-02-10',outdoor:true});
ok(/^#checklist-/.test(w.location.hash),'checklist opens');ok(V().textContent.includes('weather call'),'conditional item');ok(!V().textContent.includes('Order food'),'no food items');
let c=$('[data-change=tick]');c.checked=true;c.dispatchEvent(new w.Event('change',{bubbles:true}));await wait(10);ok(/1 of \d+ done/.test(V().textContent),'tick saved');
await submit('add-item',{t:'Bring flags'});ok(V().textContent.includes('Bring flags'),'own item');await click('[data-act="cl-task"]');await submit('cl-task',{owner:'Sam'});ok(/Sam/.test(V().textContent),'owner');await click('[data-act="cl-view"][data-v="soon"]');await click('[data-act="cl-view"][data-v="all"]');snap('checklist');await click('[data-act="copy-checklist"]');ok(clip.includes('[x]')&&clip.includes('Bring flags'),'copy');
// assessments
for(const k of ['venue','office']){await go('#assess-'+k);await submit('assess',{name:'Main site',date:'2026-12-25',by:'K'});ok(/^#assessment-/.test(w.location.hash),'assess opens '+k);
 const no=$('input[value=no]');no.checked=true;no.dispatchEvent(new w.Event('change',{bubbles:true}));await wait(5);ok($('.fix'),'fix shows');
 const note=$('[data-change=note]');note.value='Sam by Friday';note.dispatchEvent(new w.Event('change',{bubbles:true}));await wait(5);
 await click('[data-act="copy-assess"]');ok(clip.includes('Sam by Friday')&&/1 open gap\b/.test(clip),'report '+k);snap('assess-'+k)}
await go('#tools');snap('tools');ok(/Town hall/.test(V().textContent),'saved work');
// event security level rules
const T=await import(pathToFileURL(root+'js/tools.js'));const Q=T.questions('event');ok(Q.length===16,'16 questions');
const lv=(yes,skip)=>T.riskLevel({kind:'event',ans:Object.fromEntries(Q.filter((q,i)=>i!==skip).map(q=>[q.k,{v:yes.includes(q.t)?'yes':'no'}]))});
const pl=Q.filter(q=>!q.floor).map(q=>q.t),dis='Social media activity indicating planned disruption';
ok(lv([],3)===null,'no level until all answered');ok(lv([]).level==='Low','0 low');ok(lv(pl.slice(0,2)).level==='Low','2 low');ok(lv(pl.slice(0,3)).level==='Medium','3 medium');ok(lv(pl.slice(0,6)).level==='High','6 high');ok(lv(pl.slice(0,9)).level==='Critical','9 critical');
ok(lv([dis]).level==='High','planned disruption is High');ok(lv(['Known opposition groups active in this area']).level==='Medium','opposition medium');ok(lv([dis,...pl.slice(0,8)]).level==='Critical','floor never lowers');
await go('#assess-event');ok(/hasn't approved/.test(V().textContent),'draft notice');await submit('assess',{name:'Gala',date:'2026-12-25',count:'120'});
ok(/shows after the last question/.test(V().textContent),'no level at start');snap('risk0');
for(const q of Q){const e=$(`input[name="q${q.k}"][value="${q.t===dis?'yes':'no'}"]`);e.checked=true;e.dispatchEvent(new w.Event('change',{bubbles:true}));await wait(1)}
ok($('#a-sum .pov h2').textContent==='High','level shown');ok(/Raised to High/.test($('#a-sum').textContent),'reason shown');snap('risk');await click('[data-act="copy-assess"]');ok(/RISK LEVEL: High/.test(clip)&&/120 expected/.test(clip),'risk report');
// planner
const P=await import(pathToFileURL(root+'js/planner.js'));
await go('#planner');snap('planner0');for(let i=0;i<60;i++){await click('[data-act="t-all"]');const g=k=>$('#t-'+k).value;const a=D.planner.audiences.find(x=>x.name===g('audience')),t=D.planner.teachers.find(x=>x.name===g('teacher'));ok(a&&t&&a.issues.includes(g('topic'))&&t.issues.includes(g('topic')),'four Ts fit '+g('audience')+g('topic')+g('teacher'))}
snap('planner');$('#t-type').value='';await submit('planner',{audience:'Homeowners',topic:'housing',teacher:'Home builder or realtor',type:'',setting:'Outdoors',budget:'0'});ok(V().querySelectorAll('#plan-out article').length===3,'three formats '+V().querySelectorAll('#plan-out article').length);
await click('[data-act="t-keep"]');ok(/^#plan-/.test(w.location.hash),'event kept');const planHash=w.location.hash;
await submit('plan',{title:'Housing talk',date:'2027-03-10',start:'18:00',location:'Library',count:'40'});ok(/Mar 10|March 10/.test(V().textContent),'date saved');snap('plan');
await click('[data-act="plan-check"]');ok($('#c-name').value==='Housing talk'&&$('#c-date').value==='2027-03-10','checklist prefilled');await submit('checklist',{});ok(/^#checklist-/.test(w.location.hash),'linked checklist');
await go(planHash);await submit('plan',{date:'2027-03-17'});{const {store}=await import(pathToFileURL(root+'js/store.js'));const c=store.list('checklists').find(x=>x.plan);ok(c.date==='2027-03-17'&&c.items[0].due==='2027-02-03','due dates move '+c.items[0].due)}
await click('[data-act="plan-assess"][data-k="event"]');ok(/Housing talk/.test(V().textContent),'assessment prefilled');await go(planHash);
await click('[data-act="plan-prompt"]');const sty=$('#pr-style');sty.value='Quick Brief';sty.dispatchEvent(new w.Event('change',{bubbles:true}));await wait(5);await submit('prompt',{});ok(/2-paragraph overview/.test(clip)&&!/^8\. /m.test(clip)&&/let owners build more/.test(clip),'quick brief stays quick, position included');
await click('[data-act="plan-crm"]');ok(/Issue focus: Housing/.test(clip),'i360 copy');
// quiz
await go('#quiz-housing');ok($('#z-issue').value==='housing','preselect');snap('quizpage');
ok([...w.document.querySelectorAll('.deck')].length===12,'12 decks');
const play=async()=>{let n=0;while($('[data-act="quiz-pick"]')&&n<40){await click('[data-act="quiz-pick"]');ok($('.opt.right'),'right shown');ok([...w.document.querySelectorAll('.opt span')].map(x=>x.textContent).every((x,i,a)=>a.indexOf(x)===i),'distinct options');if(!n)snap('quiz');n++;await click('#quiz-next')}return n};
await submit('quiz',{issue:'',n:'20'});ok(w.location.hash==='#play','play');ok(await play()===20,'20 asked');ok(/of 20 right/.test(V().textContent),'score');snap('score');
await click('[data-act="quiz-missed"]');ok(await play()>0,'practice missed');
for(const d of D.decks){await go('#quiz');const b=$(`[data-act=deck][data-v="${d.id}"]`);if(b.disabled){ok(d.id==='libre','only LIBRE waits');continue}b.click();await wait(10);const n=await play();ok(n===10||n<10&&n>=5,'round '+d.id+' '+n)}
await go('#quiz');await click('[data-v="daily"]');ok(await play()===5,'daily five');await go('#quiz');ok(/Done today/.test(V().textContent),'daily recorded');snap('quizpage');
for(const c of D.courses){await go('#course-'+c.id);ok(/coming soon/i.test(V().textContent),'lessons wait');await click('[data-act="course-quiz"]');const N=D.questions.filter(q=>q.quiz===c.quiz).length;ok(await play()===N,'course quiz '+c.id);ok(/pass/i.test(V().textContent),'pass mark')}
for(const q of D.questions)ok(q.options[q.answer]!==undefined&&q.why,'answer and reason: '+q.q);
await go('#course-voter-contact');snap('course');await go('#video-voter-contact-1');ok(/Video coming soon/.test(V().textContent)&&!$('iframe'),'placeholder never plays');snap('lesson');
// quiz answers check: guide questions have distinct options
await go('#learn');snap('learn');
await go('#game-stance');await click('[data-act="stance-go"]');await click('[data-act=stance]');await click('[data-act=stance]');snap('stance');
await go('#game-match');for(const i of [...w.document.querySelectorAll('[data-act=match-a]')].map(x=>x.dataset.v)){await click(`[data-act=match-a][data-v="${i}"]`);await click(`[data-act=match-b][data-v="${i}"]`)}ok(/All five matched in 5 tries/.test(V().textContent),'match done');
await go('#game-cards');snap('cards');await click('.flash');snap('cardback');await click('[data-act="card-next"]');ok(/Card 2/.test(V().textContent),'cards');
// video
await go('#watch');await click('[data-act="new-video"]');await submit('video',{title:'Voter contact basics',url:'javascript:alert(1)',category:'Training'});ok($('#v-err').textContent,'bad link refused');
await submit('video',{title:'Voter contact basics',url:'https://youtu.be/abcdefghijk',category:'Training'});ok(V().querySelector('.reel'),'video listed');snap('watch');
await go([...V().querySelectorAll('.reel')].at(-1).getAttribute('href'));ok($('iframe')?.src.includes('youtube-nocookie.com/embed/abcdefghijk'),'embed');await submit('vnote',{t:'Ask first, talk second'});ok(V().textContent.includes('Ask first'),'note');await click('[data-act=vseen]');snap('video');
// story, search
await go('#story-'+D.stories[0].id);ok(V().textContent.includes('To dive deeper, please contact your Policy POC on this issue.'),'POC line');ok(!/hot take/i.test(V().textContent),'no hot take');snap('story');
await go('#pov-housing');snap('pov');await go('#povs');snap('povs');await go('#papers');snap('papers');await go('#explore');snap('explore');
await go('#search');const i=$('#q');i.value='tariff';i.dispatchEvent(new w.Event('input',{bubbles:true}));await wait(5);ok(/Tariffs, trade/.test($('#results').textContent),'search');snap('search');
await go('#home');snap('home');await click('#fab');ok($('#sheet').open,'create sheet');
const {store}=await import(pathToFileURL(root+'js/store.js'));const dump=store.dump();ok(store.restore(dump)>5,'backup round trip');
ok(!errs.length,'console errors '+errs.length);

console.log(`${n-bad}/${n} checks passed`);process.exit(bad?1:0);
