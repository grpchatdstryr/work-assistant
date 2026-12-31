/* work assistant: quick add: one line parsed into a card */
/* quick add: one line in, parsed into a card. qaParse is pure so it can be tested (run waQATest() in the console) */
const WDA={sun:0,sunday:0,mon:1,monday:1,tue:2,tues:2,tuesday:2,wed:3,weds:3,wednesday:3,thu:4,thur:4,thurs:4,thursday:4,fri:5,friday:5,sat:6,saturday:6};
const WDT=new Set(['monday','tuesday','wednesday','thursday','friday','saturday','sunday','mon','tue','tues','thu','thur','thurs','fri']);
const MOA={jan:0,january:0,feb:1,february:1,mar:2,march:2,apr:3,april:3,may:4,jun:5,june:5,jul:6,july:6,aug:7,august:7,sep:8,sept:8,september:8,oct:9,october:9,nov:10,november:10,dec:11,december:11};
const QCOL={backlog:'backlog',ready:'ready',todo:'ready',progress:'progress',inprogress:'progress',doing:'progress',wip:'progress',blocked:'blocked',review:'review',done:'done'};
const QMED=new Set(['medium','med','p2']),QLOW=new Set(['low','p3','lowpri']),QPRI=new Set(['high','!','!!','!!!','urgent','p1','asap']),QPRIT=new Set(['!','!!','!!!','urgent','p1','asap']);
const mkD=(y,m,d)=>{const x=new Date(y,m,d);return x.getFullYear()===y&&x.getMonth()===m&&x.getDate()===d?x:null};
/* s: one lowercase phrase that must be a date as a whole. strict: rules for the end of a title, where words like "sun" or "3d" mean something else */
function qaDate(s,now,strict){s=s.trim().replace(/\s+/g,' ');const t0=new Date(now.getFullYear(),now.getMonth(),now.getDate());let m;
 const roll=(mo,d,y)=>{if(y){y=+y;if(y<100)y+=2000;return mkD(y,mo,d)}let x=mkD(t0.getFullYear(),mo,d);if(!x||x<t0)x=mkD(t0.getFullYear()+1,mo,d);return x};
 if(s==='today'||(!strict&&s==='tod'))return t0;
 if(s==='tomorrow'||s==='tmr'||s==='tmrw')return addD(t0,1);
 if(s==='next week')return addD(t0,((8-t0.getDay())%7)||7);
 if(s==='next month')return new Date(t0.getFullYear(),t0.getMonth()+1,1);
 if((m=/^(next |this )?([a-z]+)$/.exec(s))&&m[2] in WDA){if(strict&&!m[1]&&!WDT.has(m[2]))return null;let n=(WDA[m[2]]-t0.getDay()+7)%7;if(m[1]==='next ')n+=7;return addD(t0,n)}
 if(m=/^in (\d{1,3}|a|an|one) ?(d|days?|w|wks?|weeks?)$/.exec(s)){const n=/\d/.test(m[1])?+m[1]:1;return addD(t0,m[2][0]==='w'?n*7:n)}
 if(!strict&&(m=/^(\d{1,3})(d|w)$/.exec(s)))return addD(t0,m[2]==='w'?+m[1]*7:+m[1]);
 if(m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))return mkD(+m[1],m[2]-1,+m[3]);
 if(m=/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/.exec(s))return +m[1]>=1&&+m[1]<=12?roll(m[1]-1,+m[2],m[3]):null;
 if((m=/^([a-z]+)\.? (\d{1,2})(?:st|nd|rd|th)?(?: (\d{4}))?$/.exec(s))&&m[1] in MOA)return roll(MOA[m[1]],+m[2],m[3]);
 if((m=/^(\d{1,2})(?:st|nd|rd|th)? ([a-z]+)(?: (\d{4}))?$/.exec(s))&&m[2] in MOA)return roll(MOA[m[2]],+m[1],m[3]);
 return null}
/* a time as a whole: 3pm, 3:30 pm, 15:00, noon. "at" in front is fine. gives "15:00" */
const qaTime=s=>{const m=/^(?:at )?(?:(noon)|(\d{1,2})(?::(\d{2}))? ?(am|pm)|(\d{1,2}):(\d{2}))$/.exec(s.trim());if(!m)return '';if(m[1])return '12:00';
 let h=+(m[2]||m[5]);const mi=+(m[3]||m[6]||0);if(m[4]){if(h<1||h>12)return '';h=h%12+(m[4]==='pm'?12:0)}return h>23||mi>59?'':String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0')};
/* a day, a day with a time ("fri 3pm", "3pm fri"), or (not strict) a time alone: that is on the day in was, else the next time it's that late.
   gives the due value for the card. with a time next to it a word like "sat" is a day for sure, so strict only counts without one */
function qaDue(s,now,strict,was){s=s.trim().replace(/\s+/g,' ');const d=qaDate(s,now,strict);if(d)return dueOn(isoD(d),was);
 const w=s.split(' ');for(let n=1;n<=Math.min(3,w.length-1);n++)for(const [a,b] of [[w.slice(-n),w.slice(0,-n)],[w.slice(0,n),w.slice(n)]]){const at=qaTime(a.join(' ')),x=at&&qaDate(b.join(' '),now,false);if(x)return isoD(x)+'T'+at}
 const at=!strict&&qaTime(s);if(!at)return '';const p=dueP(was);if(p)return p.day+'T'+at;
 const t=new Date(now.getFullYear(),now.getMonth(),now.getDate()),v=isoD(t)+'T'+at;return dueMs(v)<+now?isoD(addD(t,1))+'T'+at:v}
function qaParse(raw,o){o=o||{};const now=o.now||new Date(),known=new Set((o.tags||[]).map(x=>String(x).toLowerCase())),ppl=new Map((o.people||[]).map(p=>[String(p.id).toLowerCase(),p])),keep=o.keep||new Set();
 const toks=[];let due=null,high=false,med=false,low=false,status='',today=false,tmr=false,energy='',time='';const tags=[],people=[];
 const Q=[];const s=String(raw||'').replace(/"([^"]*)"?/g,(_,x)=>{Q.push(x);return '\u0001'+(Q.length-1)+'\u0002'});
 const unq=x=>x.replace(/\u0001(\d+)\u0002/g,(_,i)=>Q[+i]);
 const kid=(k,r)=>k+':'+r.toLowerCase();
 /* a token is [kind,rawText,value]. ok() says whether it can be taken now; take() records it */
 const ok=(t,st)=>{if(keep.has(kid(t[0],t[1])))return false;if(t[0]==='due')return !st.due&&!(st.time&&t[2].includes('T'));if(t[0]==='time')return !st.time&&!String(st.due||'').includes('T');if(t[0]==='col')return !st.status;if(t[0]==='energy')return !st.energy;if(t[0]==='high'||t[0]==='low'||t[0]==='med')return !st.pri||st.pri===t[0];return true};
 const take=t=>{const[k,r,v]=t;toks.push({k,raw:r,v,id:kid(k,r)});if(k==='due')due=v;else if(k==='time')time=v;else if(k==='col')status=v;else if(k==='high')high=true;else if(k==='med')med=true;else if(k==='low')low=true;else if(k==='today')today=true;else if(k==='tmr')tmr=true;else if(k==='energy')energy=v;else if(k==='ppl'){if(!people.includes(v))people.push(v)}else if(k==='tag'&&!tags.includes(v))tags.push(v)};
 const st=()=>({due,time,status,energy,pri:high?'high':med?'med':low?'low':''});
 const sigil=w=>{let m;if(m=/^#([a-z][\w\-\/.]*)$/i.exec(w))return['tag',w,m[1].toLowerCase().replace(/[.]+$/,'')];if((m=/^@([a-z]+)$/i.exec(w))&&QCOL[m[1].toLowerCase()])return['col',w,QCOL[m[1].toLowerCase()]];if((m=/^@([a-z0-9][\w\-]*)$/i.exec(w))&&ppl.has(m[1].toLowerCase()))return['ppl',w,ppl.get(m[1].toLowerCase()).id];if(/^\+today$/i.test(w))return['today',w,true];if(/^\+(tomorrow|tmr|tmrw)$/i.test(w))return['tmr',w,true];if(/^!{1,3}$/.test(w))return['high',w,true];if(m=/^~(low|lo|med|medium|mid|high|hi|easy|ez)$/i.exec(w)){const e=m[1].toLowerCase();return['energy',w,e[0]==='l'?'low':e[0]==='h'?'high':e[0]==='e'?'easy':'med']}return null};
 /* longest date phrase at the end of words[], up to 6 words ("in 3 days at 3 pm"); strict for title ends */
 const tailDate=(ws,strict)=>{for(let n=Math.min(6,ws.length);n>=1;n--){const ph=ws.slice(-n).join(' '),d=qaDue(ph.toLowerCase(),now,strict);if(d)return{n,ph,d}}return null};
 const stripTail=ws=>{ws=ws.slice();let g=0;
  while(ws.length&&g++<4){const last=ws[ws.length-1].toLowerCase();
   if(last==='p2'&&ws.length>1){const t=['med',ws[ws.length-1],true];if(ok(t,st())){take(t);ws.splice(-1);continue}break}
   if(ws.length>2&&last==='priority'&&/^(medium|med)$/i.test(ws[ws.length-2])){const t=['med',ws.slice(-2).join(' '),true];if(ok(t,st())){take(t);ws.splice(-2);continue}break}
   if(last==='p3'&&ws.length>1){const t=['low',ws[ws.length-1],true];if(ok(t,st())){take(t);ws.splice(-1);continue}break}
   if(QPRIT.has(last)||(ws.length>1&&last==='priority'&&ws[ws.length-2].toLowerCase()==='high')){const n=last==='priority'?2:1,t=['high',ws.slice(-n).join(' '),true];if(ok(t,st())&&ws.length>n){take(t);ws.splice(-n);continue}break}
   const td=tailDate(ws,true);if(td){const t=['due',td.ph,td.d];let n=td.n;if(ws.length>n&&/^(by|due)$/i.test(ws[ws.length-n-1]))n++;if(ok(t,st())&&ws.length>n){take(t);ws.splice(-n);continue}}
   break}
  return ws};
 /* a later segment: every word must be a known token, else it is text */
 const planSeg=ws=>{const plan=[],sim=st();if(!ws.length)return plan;
  const whole=ws.join(' '),wl=whole.toLowerCase();
  const tryT=t=>{if(!ok(t,sim))return false;plan.push(t);if(t[0]==='due')sim.due=t[2];if(t[0]==='time')sim.time=t[2];if(t[0]==='col')sim.status=1;if(t[0]==='high'||t[0]==='low'||t[0]==='med')sim.pri=t[0];if(t[0]==='energy')sim.energy=1;return true};
  if(known.has(wl)&&ws.length>1)return tryT(['tag',whole,wl])?plan:null;
  if(wl==='high priority')return tryT(['high',whole,true])?plan:null;
  if(wl==='low priority')return tryT(['low',whole,true])?plan:null;
  if(wl==='medium priority'||wl==='med priority')return tryT(['med',whole,true])?plan:null;
  for(let i=0;i<ws.length;){let hit=false;
   for(let n=Math.min(6,ws.length-i);n>=1&&!hit;n--){const ph=ws.slice(i,i+n).join(' '),l=ph.toLowerCase(),at=qaTime(l),d=!at&&qaDue(l,now,false);if(at?tryT(['time',ph,at]):d&&tryT(['due',ph,d])){i+=n;hit=true}}
   if(hit)continue;const w=ws[i],l=w.toLowerCase();
   if(QPRI.has(l)&&tryT(['high',w,true])){i++;continue}
   if(QLOW.has(l)&&tryT(['low',w,true])){i++;continue}
   if(QMED.has(l)&&tryT(['med',w,true])){i++;continue}
   if(known.has(l)&&tryT(['tag',w,l])){i++;continue}
   if(QCOL[l]&&l!=='todo'&&tryT(['col',w,QCOL[l]])){i++;continue}
   return null}
  return plan};
 const segs=s.split(',').map(x=>x.trim()),parts=[];
 segs.forEach((seg,si)=>{let ws=seg.split(/\s+/).filter(Boolean);
  /* a person at the end is only linked. in the middle of a sentence the name stays: "ask @mike-jones about it" */
  ws=ws.flatMap((w,i)=>{const t=sigil(w);if(t&&ok(t,st())){take(t);return t[0]==='ppl'&&ws.slice(i+1).some(x=>!sigil(x))?[String(ppl.get(t[2].toLowerCase()).name||t[2])]:[]}return[w]});
  if(si===0){const before=ws.slice(),n0=toks.length,keepD=due,keepH=high;const out=stripTail(ws);
   if(!out.length&&before.length){toks.splice(n0);due=keepD;high=keepH;parts.push(before.join(' '))}else if(out.length)parts.push(out.join(' '));else parts.push('');return}
  if(!ws.length)return;const plan=planSeg(ws);if(plan){plan.forEach(take);return}
  const out=stripTail(ws);if(out.length)parts.push(out.join(' '))});
 /* "fri, 3pm": the two make one due date. a time alone is the next time it's that late */
 if(time)due=due?due+'T'+time:qaDue(time,now,false);
 let title=unq(parts.filter((p,i)=>i===0||p).join(', ')).replace(/\s+/g,' ').replace(/^[\s,;:\-]+|[\s,;:\-]+$/g,'');
 return{title,due:due||'',tags,people,high,med:!high&&med,low:!high&&!med&&low,status:status||'backlog',today:today&&!tmr,tmr,energy,toks,newTags:tags.filter(t=>!known.has(t))}}

/* console test table: waQATest() */
function waQATest(){const W=new Date(2026,11,16),F=new Date(2026,11,18),tags=['bug','money','work-assistant'];
 const C=[
  ['fix vpn fri, bug, high',W,{title:'fix vpn',due:'2026-12-18',tags:['bug'],high:true}],
  ['call mom tomorrow !',W,{title:'call mom',due:'2026-12-17',high:true}],
  ['fix friday bug',W,{title:'fix friday bug',due:''}],
  ['taxes 4/15 #money',W,{title:'taxes',due:'2027-04-15',tags:['money']}],
  ['review PR @review +today',W,{title:'review PR',status:'review',today:true}],
  ['plan trip +tomorrow',W,{title:'plan trip',tmr:true,today:false,due:''}],
  ['call mom tomorrow',W,{title:'call mom',tmr:false,due:'2026-12-17'}],
  ['plan trip +tmr +today',W,{tmr:true,today:false}],
  ['fix vpn, medium',W,{title:'fix vpn',med:true,high:false,low:false}],
  ['fix vpn p2',W,{title:'fix vpn',med:true}],
  ['fix vpn medium priority',W,{title:'fix vpn',med:true}],
  ['write docs, med, fri',W,{title:'write docs',med:true,due:'2026-12-18'}],
  ['take med',W,{title:'take med',med:false}],
  ['clean desk, med ~low',W,{title:'clean desk',med:true,energy:'low'}],
  ['bug, high, medium',W,{title:'bug, medium',high:true,med:false}],
  ['buy milk, eggs',W,{title:'buy milk, eggs',tags:[]}],
  ['',W,{title:''}],
  [', fri',W,{title:'',due:'2026-12-18'}],
  ['fri',W,{title:'fri',due:''}],
  ['plan sprint next fri',W,{title:'plan sprint',due:'2026-12-25'}],
  ['pay rent 1/2',W,{title:'pay rent',due:'2027-01-02'}],
  ['ship it fri',F,{title:'ship it',due:'2026-12-18'}],
  ['ship it, next week',W,{title:'ship it',due:'2026-12-21'}],
  ['ship it, next week',new Date(2026,11,21),{title:'ship it',due:'2026-12-28'}],
  ['renew passport, in 3 days',W,{title:'renew passport',due:'2026-12-19'}],
  ['renew passport, 2w',W,{title:'renew passport',due:'2026-12-30'}],
  ['print 3d benchy',W,{title:'print 3d benchy',due:''}],
  ['print the 3d',W,{title:'print the 3d',due:''}],
  ['get some sun',W,{title:'get some sun',due:''}],
  ['party, sun',W,{title:'party',due:'2026-12-20'}],
  ['xmas dinner dec 24',W,{title:'xmas dinner',due:'2026-12-24'}],
  ['xmas dinner, 24 dec',W,{title:'xmas dinner',due:'2026-12-24'}],
  ['launch 2026-12-24',W,{title:'launch',due:'2026-12-24'}],
  ['bday may 5',W,{title:'bday',due:'2027-05-05'}],
  ['"meet on friday" notes',W,{title:'meet on friday notes',due:''}],
  ['book "next fri"',W,{title:'book next fri',due:''}],
  ['fix it, urgent',W,{title:'fix it',high:true}],
  ['fix it p1',W,{title:'fix it',high:true}],
  ['read about high',W,{title:'read about high',high:false}],
  ['fix it, Bug',W,{title:'fix it',tags:['bug']}],
  ['learn rust #learning @doing',W,{title:'learn rust',tags:['learning'],status:'progress'}],
  ['email bob@x.com about it',W,{title:'email bob@x.com about it'}],
  ['ask @sam about it',W,{title:'ask @sam about it',status:'backlog',people:[]}],
  ['ask @mike-jones about it',W,{title:'ask Mike Jones about it',people:['mike-jones']}],
  ['order the switch fri @mike-jones #bug',W,{title:'order the switch',due:'2026-12-18',people:['mike-jones'],tags:['bug']}],
  ['#1 priority item',W,{title:'#1 priority item',tags:[]}],
  ['report due fri',W,{title:'report',due:'2026-12-18'}],
  ['report by thursday',W,{title:'report',due:'2026-12-17'}],
  ['report, fri, mon',W,{title:'report, mon',due:'2026-12-18'}],
  ['bad date 2/30',W,{title:'bad date 2/30',due:''}],
  ['old 13/1',W,{title:'old 13/1',due:''}],
  ['wed thing today',W,{title:'wed thing',due:'2026-12-16'}],
  ['fix vpn fri, bug, high',W,{title:'fix vpn, bug',tags:[],high:true},new Set(['tag:bug'])],
  ['fix vpn fri',W,{title:'fix vpn fri',due:''},new Set(['due:fri'])],
  ['deploy, tmr, @done, !!',W,{title:'deploy',due:'2026-12-17',status:'done',high:true}],
  ['file taxes ~low',W,{title:'file taxes',energy:'low'}],
  ['big refactor ~high, @ready',W,{title:'big refactor',energy:'high',status:'ready'}],
  ['tidy desk ~med ~low',W,{title:'tidy desk ~low',energy:'med'}],
  ['cost ~$5 lunch',W,{title:'cost ~$5 lunch',energy:''}],
  ['call mom fri 3pm',W,{title:'call mom',due:'2026-12-18T15:00'}],
  ['call mom at 3:30 pm tomorrow',W,{title:'call mom',due:'2026-12-17T15:30'}],
  ['ship it, fri at 15:00, high',W,{title:'ship it',due:'2026-12-18T15:00',high:true}],
  ['ship it, fri, 3pm',W,{title:'ship it',due:'2026-12-18T15:00'}],
  ['ship it, 9 am, fri',W,{title:'ship it',due:'2026-12-18T09:00'}],
  ['ship it fri, noon',W,{title:'ship it',due:'2026-12-18T12:00'}],
  ['party sat 12am',W,{title:'party',due:'2026-12-19T00:00'}],
  ['report by thursday 5pm',W,{title:'report',due:'2026-12-17T17:00'}],
  ['renew passport, in 3 days at 3 pm',W,{title:'renew passport',due:'2026-12-19T15:00'}],
  ['stand up, 3pm',W,{title:'stand up',due:'2026-12-16T15:00'}],
  ['stand up, 3pm',new Date(2026,11,16,16),{title:'stand up',due:'2026-12-17T15:00'}],
  ['notes from the 3pm',W,{title:'notes from the 3pm',due:''}],
  ['move the 3pm call',W,{title:'move the 3pm call',due:''}],
  ['fix the 25:00 bug, 13pm',W,{title:'fix the 25:00 bug, 13pm',due:''}],
  ['ratio is 16:09',W,{title:'ratio is 16:09',due:''}],
  ['nap ~LO tod',W,{title:'nap tod',energy:'low',due:''}],
  ['clean garage, low',W,{title:'clean garage',low:true,high:false}],
  ['clean garage p3',W,{title:'clean garage',low:true}],
  ['clean garage, low priority, sat',W,{title:'clean garage',low:true,due:'2026-12-19'}],
  ['fix it, high, low',W,{title:'fix it, low',high:true,low:false}],
  ['turn the music low',W,{title:'turn the music low',low:false}],
  ['p3',W,{title:'p3',low:false}],
  ['tidy, low, ~low',W,{title:'tidy',low:true,energy:'low'}],
  ['water plants ~easy',W,{title:'water plants',energy:'easy'}]];
 const rows=C.map(([inp,now,exp,keep])=>{const r=qaParse(inp,{now,tags,keep,people:[{id:'mike-jones',name:'Mike Jones'}]});const bad=Object.keys(exp).filter(k=>JSON.stringify(r[k])!==JSON.stringify(exp[k]));
  return{input:inp,today:isoD(now),title:r.title,due:r.due,tags:r.tags.join(' '),high:r.high,col:r.status,today_list:r.today,pass:!bad.length,wrong:bad.map(k=>k+'='+JSON.stringify(r[k])).join(' ')}});
 try{console.table(rows)}catch(e){}const p=rows.filter(r=>r.pass).length;console.log(`quick add tests: ${p}/${rows.length} pass`);return{pass:p,total:rows.length,rows}}
window.waQATest=waQATest;

let QAK=new Set();
const fmtLong=s=>{const d=dd(s);if(!d)return '';const n=ddiff(d,today0());return `${['sun','mon','tue','wed','thu','fri','sat'][d.getDay()]} ${dueTxt(s)}${n===0?' · today':n===1?' · tomorrow':n>1&&n<14?` · in ${n} days`:''}`};
function qaDlg(){const b=cur();if(!b||S.ro)return;QAK=new Set();
 open(`<div class="qa"><h2>quick add</h2>
 <div class="qai"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><input id="qa-in" maxlength="300" autocomplete="off" data-1p-ignore data-lpignore="true" data-bwignore="true" data-form-type="other" spellcheck="false" placeholder="fix vpn fri, bug, high" aria-label="quick add a task" aria-describedby="qa-hint"></div>
 <div id="qa-pv" class="qapv" aria-live="polite"></div>
 <div id="qa-tg" class="tgs"></div>
 <p class="qah qahs">try: <b>fri</b> <b>#tag</b> <b>@person</b> <b>high</b> <b>+today</b> <b>@ready</b> <button type="button" id="qa-tips" class="lnk" aria-expanded="false">all tricks</button></p>
 <p id="qa-hint" class="qah" hidden>commas split it up. date: <b>fri</b> <b>tmr</b> <b>dec 24</b> <b>in 3d</b> · with a time: <b>fri 3pm</b> · tag: <b>#tag</b> or a tag you have · person: <b>@name</b> · <b>high</b> or <b>!</b> · <b>medium</b> · <b>low</b> · column: <b>@ready</b> · energy: <b>~high</b> <b>~med</b> <b>~low</b> <b>~easy</b> · <b>+today</b> <b>+tomorrow</b> · "quotes" stay as typed</p>
 <div class="edf qaf"><button type="button" id="qa-more" class="lnk">more fields</button><label class="qak"><input type="checkbox" id="qa-keep">add another</label><div class="edp">${xBtn('qa-x','cancel')}<button type="button" id="qa-go" class="go fb">add task<kbd>enter</kbd></button></div></div></div>`);
 $('#dlg .box').classList.add('qbox');
 const inp=$('#qa-in'),tags=()=>[...new Set(allTasksOf(b.id).flatMap(t=>t.tags||[]))];
 const parse=()=>qaParse(inp.value,{tags:tags(),people:pplAll(b),keep:QAK});
 const draw=()=>{const r=parse(),seen=new Set();let h=`<span class="qc qt${r.title?'':' qe'}"><small>title</small>${r.title?esc(r.title):'type a title'}</span>`;
  r.toks.forEach(t=>{const key=t.k+(t.k==='tag'||t.k==='ppl'?t.v:'');if(seen.has(key))return;seen.add(key);const ids=r.toks.filter(x=>x.k+(x.k==='tag'||x.k==='ppl'?x.v:'')===key).map(x=>x.id).join('|');
   const lab=t.k==='due'?`<small>due</small>${esc(fmtLong(t.v))}`:t.k==='time'?`<small>${r.toks.some(x=>x.k==='due')?'at':'due'}</small>${esc(r.toks.some(x=>x.k==='due')?fmtAt(t.v):fmtLong(r.due))}`:t.k==='tag'?`<small>tag</small>#${esc(t.v)}${r.newTags.includes(t.v)?' <i>new</i>':''}`:t.k==='ppl'?`<small>person</small>${esc(pplName(t.v,b))}`:t.k==='high'?'<small>priority</small>high':t.k==='med'?'<small>priority</small>medium':t.k==='low'?'<small>priority</small>low':t.k==='col'?`<small>column</small>${esc(COLS.find(c=>c[0]===t.v)[1])}`:t.k==='energy'?`<small>energy</small>${esc(t.v==='med'?'medium':t.v==='easy'?'super easy':t.v)}`:t.k==='tmr'?'<small>list</small>tomorrow':'<small>list</small>on today';
   h+=`<span class="qc q-${t.k}">${lab}<button type="button" class="qcx" data-keep="${esc(ids)}" aria-label="keep &quot;${esc(t.raw)}&quot; in the title instead" title="keep &quot;${esc(t.raw)}&quot; as text"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></span>`});
  if(!r.toks.some(t=>t.k==='col'))h+=`<span class="qc qd"><small>column</small>${esc(COLS.find(c=>c[0]===r.status)[1])}</span>`;
  $('#qa-pv').innerHTML=h;$('#qa-go').disabled=!r.title;
  {const m=/(^|[\s,])([#@])([^\s,#@]*)$/.exec(inp.value),k=m?m[3].toLowerCase():'',l=!m?[]:m[2]==='#'?tagSugg(b.id,k,r.tags).filter(g=>g!==k).map(g=>['#'+g,'#'+g]):pplAll(b).filter(p=>!r.people.includes(p.id)&&(p.id.includes(k)||String(p.name||'').toLowerCase().includes(k))).slice(0,8).map(p=>['@'+p.id,'@'+(p.name||p.id)]);
   if(QTG.at!==inp.value){QTG.at=inp.value;QTG.i=0}QTG.l=l.map(x=>x[0]);if(QTG.i>=l.length)QTG.i=0;
   $('#qa-tg').innerHTML=l.map(([v,n],i)=>`<button type="button" class="tgo${i===QTG.i?' on':''}" data-qtg="${esc(v)}" tabindex="-1">${esc(n)}${i===QTG.i?'<kbd>tab</kbd>':''}</button>`).join('')}};
 const QTG={l:[],i:0,at:null},qtPick=v=>{inp.value=inp.value.replace(/[#@][^\s,#@]*$/,()=>v+' ');draw();inp.focus()};
 const go=()=>{const r=parse();if(!r.title){inp.focus();return}const cs=inCol(b.id,r.status),id=nid('t');
  put('t',{id,board:b.id,title:r.title.slice(0,160),status:r.status,owner:'Unassigned',due:r.due,summary:'',goal:'',done:'',next:'',blockers:'',review:'',from:'Lead',to:'Unassigned',tags:r.tags,people:r.people,high:r.high,med:r.med,low:r.low,energy:r.energy,staleMark:false,...(r.tmr?{tmr:tmrDay()}:{}),rank:rankAt(cs,0)});
  if(r.today){const bb=S.boards.get(b.id)||b;setToday(bb,[...todayIds(bb),id])}
  const keep=$('#qa-keep').checked;if(keep){inp.value='';QAK=new Set();draw();if(!TOUCH())inp.focus()}else close();toast(`added: ${r.title}`,()=>{drop('t',id);const bb=S.boards.get(b.id);if(bb&&(bb.today||[]).includes(id))setToday(bb,todayIds(bb).filter(x=>x!==id))})};
 inp.addEventListener('input',draw);
 inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go()}
  else if(QTG.l.length&&!e.isComposing){if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();qtPick(QTG.l[QTG.i])}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();QTG.i=(QTG.i+(e.key==='ArrowDown'?1:-1)+QTG.l.length)%QTG.l.length;draw()}}});
 $('#qa-pv').addEventListener('click',e=>{const x=e.target.closest('[data-keep]');if(!x)return;x.dataset.keep.split('|').forEach(i=>QAK.add(i));draw();inp.focus()});
 $('#qa-go').onclick=go;
 $('#qa-keep').checked=ls.get('wa-qkeep')==='1';$('#qa-keep').onchange=e=>ls.set('wa-qkeep',e.target.checked?'1':'0');
 $('#qa-tips').onclick=()=>{const h=$('#qa-hint'),on=h.hidden;h.hidden=!on;$('#qa-tips').setAttribute('aria-expanded',on);$('#qa-tips').textContent=on?'fewer tricks':'all tricks';ls.set('wa-qtips',on?'1':'0')};if(ls.get('wa-qtips')==='1')$('#qa-tips').click();
 $('#qa-tg').addEventListener('click',e=>{const x=e.target.closest('[data-qtg]');if(x)qtPick(x.dataset.qtg)});$('#qa-x').onclick=()=>tryClose();DIRTY=()=>inp.value.trim()!=='';
 /* phones: no keyboard until you tap the box */
 if(matchMedia('(hover: none) and (pointer: coarse)').matches)document.activeElement&&document.activeElement.blur();else inp.focus();
 $('#qa-more').onclick=()=>{const r=parse();close();taskDlg(null,{title:r.title,t:{due:r.due,tags:r.tags,people:r.people,high:r.high,med:r.med,low:r.low,status:r.status,energy:r.energy},today:r.today})};
 draw()}
/* energy: low, med, high per card. lucide battery-low, battery-medium, zap */
const ENG={easy:['super easy','<path d="M12.67 19a2 2 0 0 0 1.416-.588l6.154-6.172a6 6 0 0 0-8.49-8.49L5.586 9.914A2 2 0 0 0 5 11.328V18a1 1 0 0 0 1 1z"/><path d="M16 8 2 22M17.5 15H9"/>'],low:['low energy','<rect width="16" height="10" x="2" y="7" rx="2"/><path d="M22 11v2M6 11v2"/>'],med:['medium energy','<rect width="16" height="10" x="2" y="7" rx="2"/><path d="M22 11v2M6 11v2M10 11v2"/>'],high:['high energy','<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>']};
const ENGO=['high','med','low','easy'];
const egRow=t=>ENG[t.energy]?`<div class="meta erow"><span class="pill egp" title="energy it takes"><svg viewBox="0 0 24 24" aria-hidden="true">${ENG[t.energy][1]}</svg>${ENG[t.energy][0]}</span></div>`:'';
const engIc=e=>ENG[e]?`<span class="eg eg-${e}" title="${ENG[e][0]}" aria-label="${ENG[e][0]}"><svg viewBox="0 0 24 24">${ENG[e][1]}</svg></span>`:'';
const OBRE=/obsidian:\/\/[^\s<>"'`]+/gi;
const obName=u=>{try{const x=new URL(u),f=x.searchParams.get('file')||x.searchParams.get('path')||'';const n=f.split('/').filter(Boolean).pop()||'';return n.replace(/\.md$/i,'')||x.searchParams.get('vault')||'note'}catch(e){return 'note'}};
const obLinks=t=>{const seen=new Set(),out=[];['title','summary','goal','done','next','blockers','review'].forEach(k=>{String(t[k]||'').replace(OBRE,m=>{const u=m.replace(/[.,;:!?)\]}]+$/,'');let x=null;try{x=new URL(u)}catch(e){}if(x&&x.protocol==='obsidian:'&&!seen.has(x.href)){seen.add(x.href);out.push(x.href)}return m})});return out.slice(0,6)};
/* microsoft links inside the card's notes (goal, done when, review, next step) also show as chips on the card */
const msLinks=t=>{const seen=new Set(),out=[];['goal','done','review','next'].forEach(k=>{String(t[k]||'').replace(/https?:\/\/[^\s<>"'`)\]]+/gi,m=>{const u=m.replace(/[.,;:!?)\]}]+$/,'');let x=null;try{x=new URL(u)}catch(e){}if(x&&msInfo(x)&&!seen.has(x.href)){seen.add(x.href);out.push(x)}return m})});return out.slice(0,4)};
const obChips=t=>{const l=obLinks(t),ms=msLinks(t);return l.length||ms.length?`<div class="obs">${ms.map(x=>msA(x,' msc')).join('')}${l.map(u=>`<a class="obc" href="${esc(u)}" title="open in obsidian: ${esc(obName(u))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/></svg><span>${esc(obName(u))}</span></a>`).join('')}</div>`:''};
/* card preview when there is no summary: the first lines of goal / context, markdown marks dropped */
const goalPv=t=>clTxt(t.goal,t.board).replace(OBRE,'').split(/\n+/).map(l=>l.replace(/^\s*(#{1,6}\s+|[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+|>\s*)/,'').replace(/\*\*|__|`/g,'').replace(/(^|[^\w*])\*(?!\s)([^*]+?)\*(?!\w)/g,'$1$2').trim()).filter(Boolean).slice(0,4).join(' · ').slice(0,240);
const noOb=s=>String(s||'').replace(OBRE,'').replace(/\s{2,}/g,' ').trim();
const nxLine=t=>t.next?`<p class="nx" data-nx title="next step. click to change it"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg><span>${lnk(noOb(t.next)||t.next)}</span></p>`:`<p class="nx nxe" data-nx title="add one tiny first step"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg><span>add a next step</span></p>`;
function nxEdit(el,id){const t=S.tasks.get(id);if(!t||S.ro)return;
 el.outerHTML=`<p class="nx nxed"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg><input class="nxi" maxlength="200" placeholder="first tiny step, like 'open the file'" aria-label="next step for ${esc(t.title)}" value="${esc(t.next||'')}"></p>`;
 const i=document.querySelector('.nxi');if(!i)return;i.focus();i.select();let done=false;
 const save=ok=>{if(done)return;done=true;const x=S.tasks.get(id),v=i.value.trim().slice(0,200);if(ok&&x&&v!==(x.next||'')){const was=x.next||'';put('t',{...x,next:v,people:atAdd(x,was,v)});toast(v?'next step saved':'next step cleared',()=>{const y=S.tasks.get(id);y&&put('t',{...y,next:was})})}else render()};
 ['pointerdown','click','dblclick'].forEach(k=>i.addEventListener(k,e=>e.stopPropagation()));
 i.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();save(true)}else if(e.key==='Escape'){e.preventDefault();save(false)}});
 i.addEventListener('blur',()=>save(true))}
document.addEventListener('click',e=>{const g=e.target.closest('.pill.tg[data-tag]');if(!g||Date.now()<noClickUntil||!g.closest('.card,.tdlist,#today,main'))return;if(g.closest('#dlg'))return;e.stopPropagation();e.preventDefault();if(S.ro){toast('this board is read only');return}tagsOpen(g.dataset.tag)},true);
document.addEventListener('click',e=>{if(e.target.closest('a.lk:not(.cl),a.obc'))e.stopPropagation()},true);
document.addEventListener('click',e=>{const n=e.target.closest('[data-nx]');if(!n||Date.now()<noClickUntil)return;const c=n.closest('.card');if(!c)return;e.stopPropagation();e.preventDefault();nxEdit(n,c.dataset.id||c.dataset.tdid)},true);
