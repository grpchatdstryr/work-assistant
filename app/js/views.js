/* work assistant: weekly review, shortcuts, themes, command palette, philosophy page */
/* weekly review */
const rvAnchor=()=>{const n=new Date(),fri=addD(today0(),-((today0().getDay()+2)%7));const a=new Date(fri.getFullYear(),fri.getMonth(),fri.getDate(),12);return a>n?new Date(a-7*864e5):a};
const rvDue=b=>{if(!b)return false;const a=rvAnchor(),n=Date.now();return n-a<3.5*864e5&&(b.lastReview||0)<+a&&ls.get('wa-rvdis')!==String(+a)};
let RVD=null;
function reviewDlg(){const b=cur();if(!b)return;RVD={};
 open(`<div id="rv"></div>`);$('#dlg .box').classList.add('rvbox');rvDraw(true)}
function rvDraw(first){const b=S.boards.get(S.cur)||cur(),el=$('#rv');if(!b||!el)return;const sy=$('#dlg .box').scrollTop;
 const ts=tasksOf(b.id),ws=+weekStart(today0());
 const wins=ts.filter(t=>t.status==='done'&&typeof t.doneAt==='number'&&t.doneAt>=ws);
 const oldDone=ts.filter(t=>t.status==='done'&&!(typeof t.doneAt==='number'&&t.doneAt>=ws));
 const od=ts.filter(isOD),stl=ts.filter(t=>isStale(t)&&!isOD(t));
 const act=ts.filter(t=>(t.status==='blocked'||t.status==='progress')&&!isOD(t)&&!isStale(t)),wip=ts.filter(t=>t.status==='progress').length;
 const tdy=todayIds(b),pick=ts.filter(t=>t.status!=='done'&&!tdy.includes(t.id)).sort((x,y)=>(PRW[prio(y)]-PRW[prio(x)])||(pd(x.due)?+pd(x.due):9e15)-(pd(y.due)?+pd(y.due):9e15)||COLS.findIndex(c=>c[0]===y.status)-COLS.findIndex(c=>c[0]===x.status)).slice(0,12);
 const B=(a,id,l,cls)=>`<button type="button" class="rb${cls?' '+cls:''}" data-ra="${a}" data-id="${esc(id||'')}">${l}</button>`;
 const CAP=12,more=l=>l.length>CAP?`<p class="rvh">and ${l.length-CAP} more. finish these first, then open the review again.</p>`:'',cap=l=>l.slice(0,CAP);
 const row=(t,acts,meta)=>`<div class="rvr" data-row="${esc(t.id)}"><div class="rvt">${t.high?'<i class="ckhi"></i>':isMed(t)?'<i class="ckmd"></i>':''}<span>${esc(t.title)}</span>${engIc(t.energy)}</div><div class="rvm">${meta||''}</div><div class="rva">${acts}</div></div>`;
 const sec=(n,title,list,body,extra,hint)=>`<section class="rvs${list.length?'':' rv0'}"><h3><span class="rvn">${n}</span>${title}<span class="n">${list.length}</span><span class="sp"></span>${list.length&&extra?extra:''}</h3>${hint?`<p class="rvh">${hint}</p>`:''}${list.length?body:'<p class="rve">nothing here. good.</p>'}</section>`;
 const last=b.lastReview?fmtDate(new Date(b.lastReview)).toLowerCase()+' ('+ago(b.lastReview)+')':'never';
 const pkl=parkOf(b),total=oldDone.length+od.length+stl.length+pkl.length;
 el.innerHTML=`<div class="rvhd"><div><h2>weekly review</h2><p class="tlx">sweep the week in five minutes, start monday clean. last review: ${esc(last)}</p></div><span class="sp"></span><button type="button" class="ib" id="rvx" aria-label="close review" title="close (esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
 <div class="rvsum"><span><b>${wins.length}</b> won</span><span><b>${oldDone.length}</b> to archive</span><span><b>${od.length}</b> overdue</span><span><b>${stl.length}</b> stale</span><span${wip>3?' class="rvw"':''}><b>${wip}</b> in progress</span></div>
 ${sec(1,'wins this week',wins,`<div class="rvwins">${wins.slice(0,40).map(t=>`<span class="rvwin"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>${esc(t.title)}</span>`).join('')}${wins.length>40?`<span class="rvwin">+${wins.length-40} more</span>`:''}</div>`,`<button type="button" class="rb" data-rw>all wins</button>`+B('arcwins','','archive all'),'nice work. archive them now, or they tidy away on their own after 7 days.')}
 ${sec(2,'done, not archived yet',oldDone,cap(oldDone).map(t=>row(t,B('arc',t.id,'archive'),t.doneAt?'done '+ago(t.doneAt):'done')).join('')+more(oldDone),B('arcold','','archive all'))}
 ${sec(3,'overdue',od,cap(od).map(t=>row(t,B('d1',t.id,'+1 day')+B('dmon',t.id,'next mon')+`<input type="date" class="rvdate" data-ra="dpick" data-id="${esc(t.id)}" aria-label="pick a new date for ${esc(t.title)}" title="pick a date">`+B('dclr',t.id,'clear date')+B('arc',t.id,'archive','q'),`<span class="od">was due ${fmtD(t.due).toLowerCase()}</span>`)).join('')+more(od))}
 ${sec(4,'stale',stl,cap(stl).map(t=>row(t,B('keep',t.id,'keep')+(t.status!=='backlog'?B('tobl',t.id,'to backlog'):'')+B('arc',t.id,'archive','q'),(t.staleMark?'marked stale':'no change in '+Math.floor((Date.now()-(t.updated||0))/864e5)+' days')+' · '+colName(t.status))).join('')+more(stl),'','keep clears the stale mark. backlog parks it for later.')}
 ${sec(5,'blocked and in progress',act,cap(act).map(t=>row(t,B('still',t.id,'still on it')+B('tordy',t.id,'back to ready'),colName(t.status)+(t.blockers?' · '+esc(clTxt(t.blockers)):''))).join('')+more(act),'',wip>3?`<b class="rvwt">${wip} cards in progress. more than 3 means too many at once. move some back to ready.</b>`:'')}
 ${sec(6,'parking lot',pkl,pkl.slice(0,12).map(x=>`<div class="rvr" data-row="pk"><div class="rvt"><span>${esc(x.text)}</span></div><div class="rvm">parked ${ago(x.at||0)}</div><div class="rva">${B('pkc',x.id,'make card')}${B('pkt',x.id,'toss','q')}</div></div>`).join('')+more(pkl),'','ideas you parked with p. make the good ones into cards, toss the rest.')}
 ${sec(7,"next week: pick up to 3 for monday's today list",pick,`<div class="rvpk">${pick.map(t=>`<label class="rvp"><input type="checkbox" data-pk="${esc(t.id)}" ${RVD[t.id]?'checked':''}><span>${t.high?'<i class="ckhi"></i>':isMed(t)?'<i class="ckmd"></i>':''}${esc(t.title)}</span><small>${colName(t.status)}${pd(t.due)?' · due '+fmtD(t.due).toLowerCase():''}</small></label>`).join('')}</div>`,'',`${Object.keys(RVD).filter(k=>RVD[k]).length}/3 picked${tdy.length?` · ${tdy.length} already on today`:''}`)}
 <div class="row rvft"><span class="tlx">${total?`${total} cards still need a look. you can finish anyway.`:'all swept.'}</span><span class="sp"></span><button type="button" id="rvlater">later</button><button type="button" class="go" id="rvdone">finish review</button></div>`;
 if(!first)$('#dlg .box').scrollTop=sy;
 $('#rvx').onclick=close;$('#rvlater').onclick=close;
 $('#rvdone').onclick=()=>{const bb=S.boards.get(b.id)||b,ids=Object.keys(RVD).filter(k=>RVD[k]&&S.tasks.get(k));if(ids.length)setToday(bb,[...todayIds(bb),...ids]);const x=S.boards.get(b.id)||bb;put('b',{...x,lastReview:Date.now()});close();toast(ids.length?`review done. ${ids.length} on today for monday.`:'review done. clean start.')};
 el.querySelectorAll('[data-pk]').forEach(c=>c.onchange=()=>{const n=Object.keys(RVD).filter(k=>RVD[k]).length;if(c.checked&&n>=3){c.checked=false;toast('3 is enough for one day');return}RVD[c.dataset.pk]=c.checked;rvDraw()});
 el.querySelectorAll('input[data-ra=dpick]').forEach(i=>i.onchange=()=>{const t=S.tasks.get(i.dataset.id),d=pd(i.value);if(t&&d){setDueTo(t,d);rvDraw()}});
 {const w=el.querySelector('[data-rw]');w&&(w.onclick=()=>{WV='this';winsDlg()})}
 el.querySelectorAll('button[data-ra]').forEach(x=>x.onclick=()=>{if(S.ro){toast('this board is read only');return}const a=x.dataset.ra,t=S.tasks.get(x.dataset.id);
  const many=(l,lab)=>{const was=l.map(t=>({...t}));l.forEach(t=>put('t',{...t,archived:true,archivedAt:Date.now()}));toast(`archived ${l.length} ${lab}`,()=>{was.forEach(o=>{const x=S.tasks.get(o.id);if(x){const {archivedAt,...y}=x;put('t',{...y,archived:o.archived===undefined?false:o.archived})}});rvDraw()})};
  if(a==='pkc'){parkCard(x.dataset.id);rvDraw();return}if(a==='pkt'){parkToss(x.dataset.id);rvDraw();return}
  if(a==='arcwins')many(wins,'wins');else if(a==='arcold')many(oldDone,'done cards');
  else if(!t)return;else if(a==='arc')archiveTask(t);else if(a==='d1')setDueTo(t,addD(today0(),1));else if(a==='dmon')setDueTo(t,addD(today0(),((8-today0().getDay())%7)||7));else if(a==='dclr')clearDue(t);
  else if(a==='keep'){const was=!!t.staleMark;put('t',{...t,staleMark:false});toast(`kept: ${t.title}`,()=>{const y=S.tasks.get(t.id);y&&put('t',{...y,staleMark:was});rvDraw()})}
  else if(a==='tobl')moveTo(t,'backlog');else if(a==='tordy')moveTo(t,'ready');
  else if(a==='still'){put('t',{...t});toast(`still on it: ${t.title}`)}
  rvDraw()})}
/* undo from a toast should refresh an open review */
{const tu=toast;toast=function(t,undo){return tu(t,undo?()=>{undo();$('#rv')&&rvDraw()}:undo)}}

/* keyboard shortcuts sheet: press ? */
/* working with AI: the short how-to, plus the team roles when owners are on */
function aiDlg(){const own=!document.body.classList.contains('no-own');
 open(`<h2>working with AI</h2><ol class="aio">
 <li><b>an AI with your data folder</b> (claude code, copilot in vs code) reads and edits the cards itself. ask it for <code>/wa-help</code>.</li>
 <li><b>a chat without the folder:</b> open the card, <b>…</b> then <b>copy as text</b>, and paste it in. paste its reply into review.</li>
 <li>AI puts finished work in <b>review</b>. you move it to done.</li></ol>
 <p class="tlx">set it up once: agents/track-your-work.md in the repo.</p>
 ${own?`<h3 class="aih">team roles</h3><ul class="aio"><li><b>lead</b>: finds the work, picks what matters, writes the goal and done-when.</li><li><b>agent 1</b>: coordinates. splits tasks, assigns them, reviews results.</li><li><b>agent 2</b>: technical work. builds, fixes, tests.</li><li><b>agent 3</b>: research and drafting. finds facts, writes first drafts.</li></ul>`:''}`)}
function hkDlg(){const K=k=>k.split('+').map(x=>x.split(' ').map(y=>`<kbd>${esc(y)}</kbd>`).join(' ')).join('<i>+</i>');
 const G=[['anywhere',[[CKL.replace(' ','+'),'command palette: do anything by typing'],['n','quick add a task'],['b','inbox: dump a thought, sort it later'],['p','park an idea, focus stays put'],['/','search or filter (ctrl f too)'],['t','show or hide the timeline'],['?','this list']]],
  ['on a card (hover it, or tab to it)',[['d','move it to done, with undo'],['a','archive it, with undo'],['shift+d','delete it, with undo'],['enter','open it'],['alt+arrows','move it to another column or up and down']]],
  ['while you write in a card',[[(MAC?'⌘':'ctrl')+'+b','bold what you highlighted, again to undo'],[(MAC?'⌘':'ctrl')+'+i','italic, same way'],['[[','link another card on this board'],['@','name a person, they join the card'],[(MAC?'⌘':'ctrl')+'+enter','save']]],
  ['in the palette',[['↑ ↓','pick a command'],['enter','run it'],['backspace','go back a step, or drop the card'],['esc','close']]],
  ['everywhere else',[['esc','close the open window'],['enter','save in quick add and dialogs']]]];
 open(`<div class="hkd"><div class="row"><h2>keyboard shortcuts</h2><span class="sp"></span><button type="button" class="ib" id="hkx" aria-label="close" title="close (esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
 <div class="hkg">${G.map(([h,l])=>`<section><h3>${esc(h)}</h3><dl>${l.map(([k,d])=>`<div><dt>${K(k)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></section>`).join('')}</div>
 <p class="tlx">single-letter keys don't fire while you type in a box.</p></div>`);
 $('#dlg .box').classList.add('hkbox');$('#hkx').onclick=close}
document.addEventListener('keydown',e=>{if(e.key!=='?'||e.metaKey||e.ctrlKey||e.altKey||D||CP.on||!$('#focus').hidden||!$('#philo').hidden||e.target.closest('input,textarea,select,[contenteditable]'))return;
 if(!$('#dlg').hidden){if($('#dlg .hkbox')){e.preventDefault();close()}return}e.preventDefault();hkDlg()});

/* dark mode themes, one per board. light mode keeps one look */
const THEMES={"neutral": {"bg": "#18191a", "card": "#2e2f31", "acc": "#d4d7dc"}, "blue": {"bg": "#0a1628", "card": "#172c48", "acc": "#6aa6ff"}, "brown": {"bg": "#1d1915", "card": "#352f2a", "acc": "#d2bfa8"}, "purple": {"bg": "#16131f", "card": "#2b253a", "acc": "#b3a5e6"}},THN={neutral:'neutral',blue:'blue',brown:'brown',purple:'purple'};
const thOf=b=>b&&b.theme&&Object.hasOwn(THEMES,b.theme)?b.theme:'blue';
function accApply(k){if(k&&k!=='blue'&&Object.hasOwn(THEMES,k))document.documentElement.dataset.acc=k;else delete document.documentElement.dataset.acc}
/* one theme popup: light or dark for the whole app on top, this board's dark colors under it */
function themesDlg(){const b=cur(),was=thOf(b);let picked=false;const md=ls.get('wa-theme')||'';
 open(`<div class="thd"><div class="row"><h2>theme</h2><span class="sp"></span><button type="button" class="ib" id="thx" aria-label="close" title="close (esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
 <div class="thsec"><span class="flb">whole app <small>every board, this device</small></span><span class="seg thm" role="group" aria-label="light or dark">${[['light','light'],['dark','dark'],['','match system']].map(([k,l])=>`<button type="button" data-md="${k}" aria-pressed="${md===k}">${l}</button>`).join('')}</span></div>
 ${b?`<div class="thsec"><span class="flb">this board: ${esc(b.name||'board')} <small>${S.ro?'read only, colors can not change':'dark mode only, each board keeps its own'}</small></span>
 <div class="thg" role="radiogroup" aria-label="board colors">${Object.keys(THEMES).map(k=>{const c=THEMES[k];return `<button type="button" class="tht${k===was?' on':''}" role="radio" aria-checked="${k===was}" data-th="${k}"${S.ro?' aria-disabled="true"':''}><span class="thp" style="background:${c.bg}"><span class="thc" style="background:${c.card}"><i style="background:${c.acc}"></i><b style="background:${c.acc};opacity:.35"></b><b style="background:${c.acc};opacity:.2;width:40%"></b></span><span class="tha" style="background:${c.acc}"></span></span><span class="thn">${THN[k]}</span>${k==='blue'?'<small>default</small>':''}</button>`}).join('')}</div></div>`:''}</div>`);
 $('#dlg').querySelectorAll('[data-md]').forEach(x=>x.onclick=()=>{const k=x.dataset.md;ls.set('wa-theme',k);theme(k||null);$('#dlg').querySelectorAll('[data-md]').forEach(y=>y.setAttribute('aria-pressed',y===x))});
 $('#thx').onclick=close;
 if(!b){$('#dlg .box').classList.add('thbox');$('#dlg [data-md][aria-pressed=true]')?.focus();return}
 $('#dlg .box').classList.add('thbox');
 const back=()=>accApply(thOf(S.boards.get(b.id)||b)),g=$('#dlg .thg');
 /* preview only on a real hover: after the pointer moves, resting on a tile a moment. leaving the tile goes back */
 let armed=false,hv=null,ht=0;const unhv=()=>{clearTimeout(ht);hv=null;back()};
 g.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;armed=true;const t=e.target.closest('[data-th]');if(!t){if(hv)unhv();return}if(hv===t)return;hv=t;clearTimeout(ht);ht=setTimeout(()=>{if(hv===t&&armed)accApply(t.dataset.th)},180)});
 g.addEventListener('pointerleave',unhv);
 g.addEventListener('focusin',e=>{const t=e.target.closest('[data-th]');if(t&&t.matches(':focus-visible'))accApply(t.dataset.th)});
 g.addEventListener('focusout',e=>{if(!g.contains(e.relatedTarget))back()});
 g.addEventListener('click',e=>{const t=e.target.closest('[data-th]');if(!t)return;if(S.ro){toast('this board is read only');return}const k=t.dataset.th,bb=S.boards.get(b.id)||b,prev=bb.theme||'';picked=true;put('b',{...bb,theme:k});accApply(k);close();toast(`theme: ${THN[k]}`,()=>{const x=S.boards.get(b.id);if(x){put('b',{...x,theme:prev});accApply(thOf({theme:prev}))}})});
 const obs=new MutationObserver(()=>{if($('#dlg').hidden){obs.disconnect();if(!picked)back()}});obs.observe($('#dlg'),{attributes:true,attributeFilter:['hidden']});
 const f=g.querySelector('.on')||$('#dlg [data-md]');f&&f.focus()}

/* command palette: cmd/ctrl+k */
const MAC=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent||'');
const CKL=MAC?'⌘K':'ctrl K';
const CP={on:false,steps:[],act:0,list:[],ctx:null,prev:null};
const colName=s=>(COLS.find(c=>c[0]===s)||COLS[0])[1];
const fz=(q,s)=>{q=q.toLowerCase().trim();s=s.toLowerCase();if(!q)return 1;const i=s.indexOf(q);if(i>=0)return 1000-i-(i>0&&s[i-1]!==' '?60:0);
 const ws=q.split(/\s+/);if(ws.length>1&&ws.every(w=>s.includes(w)))return 600;
 let j=0,sc=0,last=-2;for(const ch of q.replace(/\s+/g,'')){const k=s.indexOf(ch,j);if(k<0)return 0;sc+=k===last+1?3:(k===0||s[k-1]===' ')?2:1;last=k;j=k+1}return sc};
const ctxT=()=>{const t=CP.ctx&&S.tasks.get(CP.ctx),b=cur();return t&&b&&t.board===b.id&&!isArch(t)?t:null};
const wr=f=>S.ro?()=>toast('this board is read only'):f;
function moveTo(t,st){const was={status:t.status,rank:t.rank};const cs=inCol(t.board,st);put('t',{...t,status:st,rank:rankAt(cs,cs.length)});toast(`moved to ${colName(st)}: ${t.title}`,()=>{const x=S.tasks.get(t.id);x&&put('t',{...x,...was})})}
function setDueTo(t,d){const was=t.due;put('t',{...t,due:isoD(d)});toast(`due ${fmtDate(d).toLowerCase()}: ${t.title}`,()=>{const x=S.tasks.get(t.id);x&&put('t',{...x,due:was})})}
const taskItems=(filt,then)=>{const b=cur();if(!b)return[];const ci=s=>COLS.findIndex(c=>c[0]===s);
 return tasksOf(b.id).filter(t=>!filt||filt(t)).sort((x,y)=>ci(x.status)-ci(y.status)||(x.rank||0)-(y.rank||0)).map(t=>({label:t.title,meta:colName(t.status)+(pd(t.due)?' · due '+fmtD(t.due).toLowerCase():''),hi:t.high,ic:'card',run:()=>then(t)}))};
const pickTask=(title,filt,then)=>{const c=ctxT();if(c&&(!filt||filt(c)))return then(c);return{title,ph:'type to find a task',items:()=>taskItems(filt,then),empty:'no task fits this'}};
const dueStep=t=>{const t0=today0(),nm=addD(t0,((8-t0.getDay())%7)||7);return{title:`due date: ${t.title}`,ph:'pick a day, or type like "fri" or "dec 24"',items:q=>{
 const l=[['today',t0],['tomorrow',addD(t0,1)],['next monday',nm],['in a week',addD(t0,7)]].map(([n,d])=>({label:n,meta:fmtLong(isoD(d)),run:()=>wr(()=>setDueTo(t,d))}));
 const d=q&&qaDate(q.toLowerCase(),new Date(),false);if(d)l.unshift({label:`set to ${fmtLong(isoD(d))}`,meta:'from what you typed',always:1,run:()=>wr(()=>setDueTo(t,d))});
 l.push({label:'pick a date…',meta:'calendar',run:()=>({title:`pick a date: ${t.title}`,date:t,items:()=>[]})});
 if(pd(t.due))l.push({label:'clear the due date',meta:'takes it off the timeline',run:()=>wr(()=>clearDue(t))});return l}}};
function palCmds(){const b=cur(),c=ctxT(),dark=(document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))==='dark';
 const W=$('#wrap'),T=(lab,kw,filt,then,extra)=>({label:lab,kw,grp:'task',needs:1,fits:filt,run:()=>pickTask(lab,filt,then),...(extra||{})});
 const L=[
  {label:'quick add a task',kw:'new create add card one line',key:'n',grp:'task',run:()=>wr(()=>qaDlg())},
  {label:'new task with all fields',kw:'create add form editor',grp:'task',run:()=>wr(()=>taskDlg(null))},
  T('open task','edit find view details',null,t=>()=>taskDlg(t.id)),
  T('move task to…','status column backlog ready progress blocked review done',null,t=>({title:`move "${t.title}" to…`,ph:'pick a column',items:()=>COLS.filter(x=>x[0]!==t.status).map(x=>({label:x[1],ic:'col',run:()=>wr(()=>moveTo(t,x[0]))}))})),
  T('mark done','finish complete close move to done',t=>t.status!=='done',t=>wr(()=>moveTo(t,'done')),{key:'d'}),
  T('add to today','plan today list',t=>b&&!todayIds(b).includes(t.id),t=>wr(()=>{setToday(b,[...todayIds(S.boards.get(b.id)||b),t.id]);toast(`on today: ${t.title}`)})),
  T('mark tomorrow','plan next day later tmr',t=>!isTmr(t)&&t.status!=='done',t=>wr(()=>{setTmr(t,true);toast(`on tomorrow: ${t.title}`,()=>{const x=S.tasks.get(t.id);x&&put('t',{...x,tmr:''})})})),
  T('remove from tomorrow','tmr take off',t=>isTmr(t),t=>wr(()=>{setTmr(t,false);toast(`off tomorrow: ${t.title}`)})),
  T('remove from today','today list take off',t=>b&&todayIds(b).includes(t.id),t=>wr(()=>{setToday(b,todayIds(S.boards.get(b.id)||b).filter(x=>x!==t.id));toast(`off today: ${t.title}`)})),
  T('today: add or remove a task','plan today list take off',null,t=>wr(()=>{const bb=S.boards.get(b.id)||b,l=todayIds(bb),on=l.includes(t.id);setToday(b,on?l.filter(x=>x!==t.id):[...l,t.id]);toast(`${on?'off':'on'} today: ${t.title}`)}),{neutral:1,ic:'today'}),
  T('tomorrow: add or remove a task','plan next day later tmr take off',t=>t.status!=='done'||isTmr(t),t=>wr(()=>{const on=isTmr(t);setTmr(t,!on);toast(`${on?'off':'on'} tomorrow: ${t.title}`)}),{neutral:1,ic:'tmr'}),
  T('set due date','date deadline when schedule timeline',null,t=>dueStep(t)),
  T('clear due date','remove date timeline',t=>!!pd(t.due),t=>wr(()=>clearDue(t))),
  T('high on / off','urgent important red flag',null,t=>wr(()=>{put('t',{...t,high:!t.high,med:false,low:false});toast(`${t.high?'not high':'high'}: ${t.title}`)})),
  T('medium on / off','orange warning p2',null,t=>wr(()=>{const m=isMed(t);put('t',{...t,high:false,med:!m,low:false});toast(`${m?'not medium':'medium'}: ${t.title}`)})),
  T('mark stale / unmark stale','old later come back',t=>t.status!=='done',t=>wr(()=>{const s=isStale(t);put('t',{...t,staleMark:!s,...(s?{}:{later:false})});toast(`${s?'not stale':'marked stale'}: ${t.title}`)})),
  T('later on / off','not now snooze gray fade hide put off',t=>t.status!=='done',t=>wr(()=>{const on=!isLater(t);setLater(t,on);toast(`${on?'later':'not later any more'}: ${t.title}`)})),
  T('start focus','timer pomodoro deep work zone',null,t=>()=>focusOpen(t.id)),
  {label:'park an idea',kw:'parking lot shiny later distraction capture',key:'p',grp:'task',ic:'idea',run:()=>wr(()=>parkQuick())},
  {label:'empty done',kw:'clear finished archive end of day sweep',grp:'task',run:()=>wr(()=>emptyDone())},
  T('archive task','hide remove put away',null,t=>wr(()=>archiveTask(t)),{key:'a'}),
  T('delete task','remove erase trash',null,t=>wr(()=>deleteTask(t)),{key:'⇧D'}),
  T('set priority','high medium normal low urgent p1 p2 p3',null,t=>({title:`priority: ${t.title}`,ph:'pick one',items:()=>[['high','high'],['medium','medium'],['low','low'],['normal','none']].map(([k,l])=>({label:l,meta:prio(t)===k?'now':'',run:()=>wr(()=>{put('t',{...t,high:k==='high',med:k==='medium',low:k==='low'});toast(`${l}: ${t.title}`)})}))})),
  T('set energy','tired easy hard effort low medium high super easy',null,t=>({title:`energy: ${t.title}`,ph:'pick one',items:()=>[['high','high energy'],['med','medium energy'],['low','low energy'],['easy','super easy'],['','not set']].map(([k,l])=>({label:l,meta:(t.energy||'')===k?'now':'',run:()=>wr(()=>{put('t',{...t,energy:k});toast(`${k?l:'energy cleared'}: ${t.title}`)})}))})),
  T('edit next step','tiny first action step',t=>t.status!=='done',t=>()=>{const c=document.querySelector(`.card[data-id="${CSS.escape(t.id)}"] [data-nx]`);if(c)nxEdit(c,t.id);else taskDlg(t.id)}),
  {label:'weekly review',kw:'sweep friday monday clean archive stale overdue wins',grp:'open',meta:rvDue(b)?'due now':'',run:()=>()=>reviewDlg()},
  {label:F.e==='low'?'show all energy levels':'low energy view',kw:'tired easy filter energy',grp:'view',run:()=>()=>{F.e=F.e==='low'?'':'low';F.p='';render()}},
  {label:F.p==='high'?'show all priorities':'high only view',kw:'urgent important filter',grp:'view',run:()=>()=>{F.p=F.p==='high'?'':'high';F.e='';render()}},
  {label:'theme',kw:'theme color colour accent look style dark light mode',grp:'view',meta:b?THN[thOf(b)]:'',run:()=>()=>themesDlg()},
  {label:'keyboard shortcuts',kw:'hotkeys keys cheat sheet help',key:'?',grp:'open',run:()=>()=>hkDlg()},
  {label:'working with AI',kw:'ai help claude copilot agent team roles how to',grp:'open',run:()=>()=>aiDlg()},
  {label:'philosophy',kw:'principle why how design guide about folder truth window',grp:'open',run:()=>()=>philoOpen()},
  {label:'open parking lot',kw:'parked ideas shiny sort',grp:'open',ic:'park',meta:b?String(parkOf(b).length):'',run:()=>()=>parkDlg()},
  {label:'inbox',kw:'brain dump capture idea note thought quick',key:'b',grp:'open',meta:inboxOf(b).length?String(inboxOf(b).length):'',run:()=>()=>inboxDlg()},
  {label:'people',kw:'person who team contacts',grp:'open',meta:pplAll(b).length?String(pplAll(b).length):'',run:()=>()=>peopleDlg()},
  {label:'add a person',kw:'new person people contact',grp:'open',run:()=>()=>personDlg(null)},
  {label:'what i did report',kw:'report boss summary week done worked status update',grp:'open',run:()=>()=>reportDlg()},
  {label:'wins',kw:'done finished history',grp:'open',run:()=>()=>{WV='this';winsDlg()}},
  {label:'today only',kw:'focus hide board columns show board',grp:'open',run:()=>()=>toToggle()},
  {label:'all tasks, most urgent first',kw:'priority order list everything urgent top',grp:'open',run:()=>()=>allDlg()},
  {label:'open archive',kw:'restore archived old',grp:'open',run:()=>()=>{AQ='';archiveDlg()}},
  {label:'tag colors and icons',kw:'tags color icon',grp:'open',run:()=>()=>tagsOpen()},
  {label:'search tasks',kw:'find filter',key:'/',grp:'open',run:()=>()=>$('#q').focus()},
  ...(F.q||F.t||F.o||F.e||F.p||F.d?[{label:'clear filters',kw:'reset search tag',grp:'open',run:()=>()=>$('#fclr').click()}]:[]),
  {label:dark?'switch to light mode':'switch to dark mode',kw:'theme dark light night',grp:'view',run:()=>()=>modeFlip()},
  {label:W.classList.contains('nosb')?'show left panel':'hide left panel',kw:'sidebar left overview panel',grp:'view',run:()=>()=>$('#sb').click()},
  {label:W.classList.contains('nort')?'show today list':'hide today list',kw:'right panel',grp:'view',run:()=>()=>$('#tdb').click()},
  {label:TL.open?'hide timeline':'show timeline',kw:'strip dates',grp:'view',key:'t',run:()=>()=>tlToggle()},
  ...ZM.map(([n,l])=>({label:`timeline: ${l}`,kw:'zoom range',grp:'view',meta:TL.z===n&&TL.open?'now':'',run:()=>()=>{TL.z=n;ls.set('wa-tz',String(n));tlSet(true)}})),
  {label:'switch board',kw:'change go boards',grp:'board',run:()=>({title:'switch board',ph:'pick a board',items:()=>boards().map(x=>({label:x.name,meta:b&&x.id===b.id?'open now':'',run:()=>()=>{S.cur=x.id;F.t='';render()}}))})},
  {label:'new board',kw:'create add',grp:'board',run:()=>wr(()=>boardDlg(null))},
  {label:'board settings',kw:'rename name title description delete backup export import theme tags',grp:'board',run:()=>()=>bsDlg(cur())},
  {label:'rename this board',kw:'name title',grp:'board',run:()=>wr(()=>bsDlg(cur()))},
  {label:'export this board',kw:'backup download json save',grp:'board',run:()=>()=>$('#exp').click()},
  {label:'import tasks',kw:'upload json restore',grp:'board',run:()=>wr(()=>$('#imp').click())},
  {label:'load demo boards',kw:'sample example try tour roadmap',grp:'board',run:()=>()=>demoBoards()},
  ...(boards().some(x=>x.demo)?[{label:'clear the demo boards (start fresh)',kw:'delete remove sample',grp:'board',run:()=>()=>demoClear()}]:[])];
 const PAIR=new Set(['add to today','remove from today','mark tomorrow','remove from tomorrow']);
 return L.filter(x=>c?!x.neutral:!PAIR.has(x.label)).filter(x=>!x.needs||!c||!x.fits||x.fits(c))}
const GRN={task:'tasks',open:'open',view:'view',board:'boards'};
/* an icon for every palette row, in the menus' style. picked by the row's ic, else by words in its label */
const PIC={card:'<rect width="18" height="14" x="3" y="5" rx="2"/><path d="M7 10h10M7 14h6"/>',col:'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18M15 3v18"/>',idea:'<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4"/>',park:'<circle cx="12" cy="12" r="10"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>',
 today:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/>',tmr:'<path d="M12 2v8M4.9 10.9l1.4 1.4M2 18h2M20 18h2M19.1 10.9l-1.4 1.4M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0"/>',
 move:'<path d="M5 12h14M12 5l7 7-7 7"/>',done:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',due:'<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',high:'<path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/>',
 med:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',stale:'<path d="M2 12h20M12 2v20m-8.5-15.5 17 11m0-11-17 11"/>',later:'<circle cx="12" cy="12" r="10"/><path d="M10 15V9M14 15V9"/>',focus:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
 energy:'<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',flag:'<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.3 2a6 6 0 0 0 3.7-1.3 1 1 0 0 1 1 .8v11a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.5"/>',
 step:'<path d="M9 18l6-6-6-6"/>',filter:'<path d="M22 3H2l8 9.46V19l4 2v-8.54z"/>',inbox:'<path d="M3 13h5l1.5 3h5l1.5-3h5"/><path d="M5.5 5h13L21 13v6H3v-6z"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
 report:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M8 13h8M8 17h5"/>',trophy:'<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0z"/>',
 list:'<path d="M10 6h11M10 12h11M10 18h11M4 6h1M4 12h1M4 18h1"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',mode:'<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>',panel:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/>',
 tl:'<path d="M3 5h12M3 12h18M3 19h8"/>',board:'<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',demo:'<path d="M12 3l1.9 5.8L20 10l-5 3.6L16.5 20 12 16.5 7.5 20 9 13.6 4 10l6.1-1.2z"/>'};
const PICW=[[/park an idea/,'idea'],[/parking/,'park'],[/^quick add|^new task|^add a person/,'plus'],[/^open task|^all tasks/,'card'],[/^move/,'move'],[/^mark done|^empty done/,'done'],[/today only/,'today'],[/today list/,'list'],[/today/,'today'],[/tomorrow/,'tmr'],[/due/,'due'],[/^high/,'high'],[/^medium/,'med'],[/stale/,'stale'],[/^later/,'later'],[/focus/,'focus'],[/^delete|clear the demo/,'trash'],
 [/archive/,'arch'],[/priorit/,'flag'],[/energy/,'energy'],[/next step/,'step'],[/review/,'review'],[/view$|show all/,'filter'],[/^theme/,'theme'],[/keyboard/,'keys'],[/with AI/,'ai'],[/philosophy/,'philo'],[/^inbox/,'inbox'],[/^people/,'users'],[/report/,'report'],[/^wins/,'trophy'],[/^tag/,'tag'],[/^search/,'search'],[/clear filters/,'x'],[/mode$/,'mode'],[/left panel/,'panel'],[/today list/,'list'],[/timeline/,'tl'],
 [/switch board/,'board'],[/new board/,'plus'],[/settings/,'gear'],[/rename/,'pen'],[/^export/,'down'],[/^import/,'up'],[/demo/,'demo']];
const palIc=x=>{let k=x.ic;if(!k||!(PIC[k]||MI[k])){const m=PICW.find(([r])=>r.test(x.label));k=m?m[1]:''}const d=PIC[k]||MI[k];return d?`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`:''};
function palItems(){const st=CP.steps[CP.steps.length-1],q=$('#cki').value;
 if(st){const l=st.items(q);return q?l.filter(x=>x.always).concat(l.filter(x=>!x.always).map(x=>[x,fz(q,x.label+' '+(x.kw||''))]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>x[0])):l}
 const cm=palCmds();if(!q){const O=['task','open','view','board'];return cm.map((x,i)=>[x,i]).sort((a,b)=>(O.indexOf(a[0].grp)-O.indexOf(b[0].grp))||a[1]-b[1]).map(x=>x[0])}
 const sc=cm.map(x=>[x,Math.max(fz(q,x.label),fz(q,x.kw||'')*.6)]).filter(x=>x[1]>0);
 const b=cur(),ts=b?tasksOf(b.id).map(t=>[{label:t.title,meta:colName(t.status),grp:'found',ic:'card',hi:t.high,run:()=>()=>taskDlg(t.id)},fz(q,t.title)*.9]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,6):[];
 return sc.concat(ts).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
function palDraw(keepAct){const st=CP.steps[CP.steps.length-1],c=ctxT();
 $('#ckc').innerHTML=(st?`<button type="button" class="ckb2" data-back title="go back (backspace)"><svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg></button><span class="ckt">${esc(st.title)}</span>`:'')+(!st&&c?`<span class="ckx" title="commands act on this card. backspace clears it">card: <b>${esc(c.title)}</b><button type="button" data-noctx aria-label="clear the card"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></span>`:'');
 $('#cki').placeholder=st?st.ph||'':c?'what to do with this card?':'type a command or a task…';
 const L=$('#ckl');
 if(st&&st.date){L.innerHTML=`<div class="ckd"><input type="date" id="ckdate" value="${esc(validDue(st.date.due))}" aria-label="due date"><button type="button" class="go" id="ckdok">set date</button></div>`;$('#cki').hidden=true;const d=$('#ckdate');d.focus();
  const ok=()=>{const v=pd(d.value);if(!v)return;const t=st.date;palClose();wr(()=>setDueTo(t,v))()};$('#ckdok').onclick=ok;d.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok()}else if(e.key==='Escape'||(e.key==='Backspace'&&!d.value)){e.preventDefault();e.stopPropagation();palBack()}};return}
 $('#cki').hidden=false;CP.list=palItems();if(!keepAct)CP.act=0;CP.act=Math.min(CP.act,Math.max(0,CP.list.length-1));
 const q=$('#cki').value;let g='',h='';
 CP.list.forEach((x,i)=>{if(!q&&!st&&x.grp!==g){g=x.grp;h+=`<p class="ckg">${GRN[g]||g}</p>`}
  h+=`<div class="cki${i===CP.act?' on':''}" role="option" id="cko${i}" aria-selected="${i===CP.act}" data-i="${i}"><span class="ckl1"><span class="cki0">${palIc(x)}</span>${x.hi?'<i class="ckhi"></i>':''}<span class="ckl2">${esc(x.label)}</span>${x.needs&&c?'<em>this card</em>':''}</span><span class="ckm">${x.meta?esc(x.meta):''}${q&&!st&&x.grp?`<span class="ckgt">${GRN[x.grp]||'task'}</span>`:''}${x.key?`<kbd>${esc(x.key)}</kbd>`:''}</span></div>`});
 L.innerHTML=h||`<p class="cke">${esc(st&&st.empty||'nothing matches. try other words.')}</p>`;
 $('#cki').setAttribute('aria-activedescendant',CP.list.length?'cko'+CP.act:'');
 const a=L.querySelector('.on');if(!keepAct)palFit();a&&a.scrollIntoView({block:'nearest'})}
/* the list ends on a whole row, never half of one */
function palFit(){const L=$('#ckl');L.style.maxHeight='';if(innerWidth<641)return;const lim=L.clientHeight;if(L.scrollHeight<=lim+1)return;let best=0;
 for(const r of L.querySelectorAll('.cki')){const bt=r.offsetTop+r.offsetHeight;if(bt<=lim-4)best=bt;else break}if(best)L.style.maxHeight=best+'px'}
function palRun(i){const x=CP.list[i];if(!x)return;const r=x.run();
 if(r&&r.items){CP.steps.push(r);$('#cki').value='';palDraw();if(!r.date)$('#cki').focus();return}
 palClose(true);typeof r==='function'&&r()}
function palBack(){if(CP.steps.length){CP.steps.pop();$('#cki').value='';palDraw();$('#cki').focus()}else palClose()}
function palOpen(){if(CP.on){palClose();return}if(D||!$('#dlg').hidden||!$('#focus').hidden)return;hidePop&&!$('#pop').hidden&&hidePop();boardMenu(false);ttHide();
 const f=document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.card');CP.ctx=f?(f.dataset.id||f.dataset.tdid):hovId;CP.prev=document.activeElement;
 CP.on=true;CP.steps=[];$('#cki').value='';$('#cmdk').hidden=false;document.body.classList.add('palon');palDraw();$('#cki').focus();
 if(!ls.get('wa-ckhint')){ls.set('wa-ckhint','1');const h=$('#ckhint');h&&(h.hidden=true)}}
function palClose(noFocus){if(!CP.on)return;CP.on=false;$('#cmdk').hidden=true;document.body.classList.remove('palon');$('#ckl').innerHTML='';
 if(!noFocus&&CP.prev&&CP.prev.focus&&document.contains(CP.prev))CP.prev.focus()}
$('#cki').addEventListener('input',()=>palDraw());
$('#cki').addEventListener('keydown',e=>{e.stopPropagation();const n=CP.list.length;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'||(e.key==='Tab'&&n)){e.preventDefault();if(!n)return;CP.act=(CP.act+((e.key==='ArrowUp'||(e.key==='Tab'&&e.shiftKey))?-1:1)+n)%n;palDraw(true)}
 else if(e.key==='Enter'&&!e.isComposing){e.preventDefault();palRun(CP.act)}
 else if(e.key==='Escape'){e.preventDefault();CP.steps.length?palBack():palClose()}
 else if(e.key==='Backspace'&&!$('#cki').value){if(CP.steps.length){e.preventDefault();palBack()}else if(CP.ctx){e.preventDefault();CP.ctx=null;palDraw()}}
 else if((e.key==='k'||e.key==='K')&&(e.metaKey||e.ctrlKey)){e.preventDefault();palClose()}});
$('#ckl').addEventListener('pointermove',e=>{const r=e.target.closest('.cki');if(!r||+r.dataset.i===CP.act)return;CP.act=+r.dataset.i;$('#ckl').querySelectorAll('.cki').forEach(x=>{const on=+x.dataset.i===CP.act;x.classList.toggle('on',on);x.setAttribute('aria-selected',on)})});
$('#ckl').addEventListener('click',e=>{const r=e.target.closest('.cki');r&&palRun(+r.dataset.i)});
$('#ckc').addEventListener('click',e=>{if(e.target.closest('[data-back]'))palBack();else if(e.target.closest('[data-noctx]')){CP.ctx=null;palDraw();$('#cki').focus()}});
$('#cmdk').addEventListener('pointerdown',e=>{if(e.target.id==='cmdk')palClose()});
document.addEventListener('keydown',e=>{if((e.key==='k'||e.key==='K')&&(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey){if(e.target.closest&&e.target.closest('textarea,[contenteditable]')&&!CP.on)return;e.preventDefault();palOpen()}});
$('#ckbtn').onclick=()=>palOpen();
$('#ckbtn').setAttribute('aria-label',`command palette (${CKL})`);
document.querySelectorAll('.cklab').forEach(x=>x.textContent=CKL);
if(!ls.get('wa-ckhint')){const h=$('#ckhint');h.hidden=false;if(h.getBoundingClientRect().left<8)h.classList.add('ckl');h.querySelector('button').onclick=()=>{ls.set('wa-ckhint','1');h.hidden=true}}

/* philosophy page: the guiding principle of the tool */
const PH_PRINCIPLE='one folder is the truth. everything else is a window.';
function philoHtml(){const tag=(b)=>b?'<span class="phb ph-now">built today</span>':'<span class="phb ph-plan">the plan</span>';
 return `<div class="phw" role="dialog" aria-modal="true" aria-label="philosophy">
 <div class="phtop"><span class="phk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/><circle cx="12" cy="12" r="10"/></svg>philosophy</span><span class="sp"></span><button type="button" class="ib" id="phx" aria-label="close philosophy" title="close (esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
 <header class="phhero"><p class="phey">the guiding principle</p><h1>${PH_PRINCIPLE}</h1>
 <blockquote class="phq"><p>"we're entering a time where ai can do just about anything. now it's a matter of how it does things, and the method of doing it, because that's going to be more important."</p><cite>nate</cite></blockquote>
 <p class="phlead">all the work lives as plain files in one folder on your own computer. ais read it and write to it. you watch it, steer it, and approve the risky parts. nothing hides anywhere else.</p>
 <p class="phlead">that is the method. ais do the work, but the folder decides what is true, and the board is the control tower where you see how every step got done.</p></header>
 <figure class="phfig" aria-label="diagram: the board on top of the hub folder, with obsidian on one side and the repos on the other">
 <svg viewBox="0 0 760 360" role="img" aria-hidden="true">
  <defs><marker id="pha" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" class="pharh"/></marker></defs>
  <g class="phn ph-tower"><rect x="250" y="14" width="260" height="74" rx="14"/><text x="380" y="44" class="pht1">the board</text><text x="380" y="66" class="pht2">control tower: see, track, approve</text></g>
  <g class="phn ph-hub"><rect x="230" y="138" width="300" height="104" rx="16"/><text x="380" y="172" class="pht1">the hub folder</text><text x="380" y="194" class="pht2">focus · projects · memory</text><text x="380" y="214" class="pht2">messages · receipts</text><text x="380" y="232" class="pht3">the truth</text></g>
  <g class="phn ph-mem"><rect x="14" y="146" width="170" height="88" rx="14"/><text x="99" y="180" class="pht1">obsidian</text><text x="99" y="202" class="pht2">memory: your notes,</text><text x="99" y="220" class="pht2">meetings, ideas</text></g>
  <g class="phn ph-shop"><rect x="576" y="146" width="170" height="88" rx="14"/><text x="661" y="180" class="pht1">repos + agents</text><text x="661" y="202" class="pht2">workshop: where</text><text x="661" y="220" class="pht2">the work happens</text></g>
  <g class="phn ph-you"><rect x="290" y="290" width="180" height="54" rx="27"/><text x="380" y="322" class="pht1">you</text></g>
  <path d="M380 136V92" class="phl" marker-end="url(#pha)"/>
  <path d="M188 190h38" class="phl" marker-start="url(#pha)" marker-end="url(#pha)"/>
  <path d="M572 190h-38" class="phl" marker-start="url(#pha)" marker-end="url(#pha)"/>
  <path d="M380 286v-40" class="phl phd" marker-end="url(#pha)"/>
  <text x="392" y="118" class="pht4">a window onto the folder</text><text x="392" y="268" class="pht4">set focus, answer, approve</text>
 </svg>
 <figcaption><b>obsidian</b> is your memory. <b>the repos</b> are the workshop. <b>the board</b> is the control tower. <b>the hub folder</b> in the middle holds the truth.</figcaption></figure>

 <section class="phs"><h2>how it works ${tag(0)}</h2><ol class="phol">
  <li><b>you set the focus.</b> one file says the main thing right now and why. every ai reads it first.</li>
  <li><b>every repo points to the hub.</b> each work repo has one tiny file: "the hub is over here, you are project infra." any agent that opens the repo knows where to look.</li>
  <li><b>agents pull work.</b> an agent claims a ready card, does the job, then writes the result back on the card. stuck? it posts a question on the card and waits.</li>
  <li><b>every action leaves a receipt.</b> one small json line: what it did, why, which card, what it touched.</li>
  <li><b>the board shows it live.</b> risky things, like a production change, stop and wait on the board for your ok.</li></ol></section>

 <section class="phs"><h2>how it's designed ${tag(0)}</h2>
 <pre class="phtree"><code>work-assistant/        <i>the hub, can live inside your obsidian vault</i>
├── focus.md           <i>the main thing, and why</i>
├── projects/
│   ├── cybersecurity/ <i>tasks/ (one .md per card) + notes.md</i>
│   ├── sysadmin/
│   └── infra/
├── memory/            <i>what every ai should know, like how you like things done</i>
├── messages/          <i>one file per message. never edited, only added</i>
└── receipts.jsonl     <i>one line per ai action</i>

each work repo:  .work-assistant  →  "hub: ~/work-assistant, project: infra"</code></pre>
 <p class="phsm">a receipt line looks like this:</p>
 <pre class="phtree phj"><code>{"at":"2026-12-19T09:14","who":"copilot-infra","card":"t42","did":"moved to review","why":"tests pass","touched":["infra/main.tf"]}</code></pre>
 <p class="phsm">a web page can't read folders on your computer by itself, so one tiny local server hands the folder to the board, and the board checks it every few seconds. that is the only thing running.</p></section>

 <section class="phs"><h2>design</h2>
 <p class="phbig">complexity <span aria-hidden="true">→</span><span class="vh"> to </span> simplicity</p>
 <p class="phsm">the most important job: take something complex and make it simple. easy to pick up, and still really powerful underneath. every new feature gets checked against these rules.</p>
 <div class="phgrid ph2">
  <div><b>every button earns its spot</b><p>if it's on screen, it's there for a reason. the rest stays out of the way.</p></div>
  <div><b>one way to do each thing</b><p>not three. one clear path is easier to learn and to trust.</p></div>
  <div><b>power in the keyboard and search</b><p>not in more buttons. a calm screen, with depth when you reach for it.</p></div>
  <div><b>everything acts the same</b><p>every chip looks and works alike, every menu opens the same way. learn one, know them all.</p></div></div></section>

 <section class="phs"><h2>no vendor lock-in</h2>
 <p class="phbig">your work, your files</p>
 <p class="phsm">no tool lasts forever. a better one will come along. when it does, your work should leave with you, the way obsidian notes are just markdown in a folder.</p>
 <div class="phgrid ph2">
  <div><b>plain files you own</b><p>each card is a normal file in a normal folder. no account, no database.</p></div>
  <div><b>readable without this app</b><p>open a card in obsidian, vs code or any text editor and it still makes sense.</p></div>
  <div><b>export anytime</b><p>everything comes out as plain files whenever you want.</p></div>
  <div><b>an open format</b><p>a short readme in the folder explains the files, so any tool or ai can pick them up.</p></div></div>
 <p class="phsm">honest note: opened as a file, this board saves in your browser (or inside claude, when it runs there). run serve.py and it saves one markdown file per card in the data folder. the shared hub folder for ai agents is still to come.</p></section>

 <section class="phs"><h2>why it's like that</h2><div class="phgrid">
  <div><b>local</b><p>your work stays on your machine. no cloud service in the middle.</p></div>
  <div><b>plain files</b><p>markdown and json. any ai, any editor, and you can read them. git keeps the history.</p></div>
  <div><b>nobody overwrites</b><p>messages and receipts only get added, never changed. no ai steps on another one.</p></div>
  <div><b>a human gate</b><p>agents can do a lot, but risky steps wait for your ok on the board.</p></div>
  <div><b>bare bones</b><p>no framework, no database server, nothing random running. easy to read and easy to fix.</p></div>
  <div><b>one place</b><p>about ten things at once, each in its own repo, all seen from one board.</p></div></div></section>

 <section class="phs"><h2>the loop</h2><div class="phloop">
  <div><span>1</span><b>see</b><p>the live board shows what every ai is doing right now.</p></div>
  <div><span>2</span><b>track</b><p>receipts give the full history of every card.</p></div>
  <div><span>3</span><b>manage</b><p>gates, focus and answers. you steer, they work.</p></div>
  <div><span>4</span><b>explain</b><p>every change has a what and a why, so you can tell your boss exactly what happened.</p></div></div></section>

 <section class="phs"><h2>where it stands</h2><div class="phgrid ph2">
  <div class="ph-nowc"><b>built today</b><p>this board: cards, columns, due dates and timeline, today list, focus mode, quick add, a quick inbox and people on each board, a what-i-did report, command palette, weekly review, energy, next steps, archive, export to json, and with serve.py, one markdown file per card plus an index for ai.</p></div>
  <div class="ph-planc"><b>the plan</b><p>the shared hub folder, the pointer file in each repo, agents claiming cards, receipts, a daily digest, obsidian notes in the loop. the card for it is first in ready.</p></div></div></section>
 <p class="phfoot">${PH_PRINCIPLE}</p></div>`}
function philoOpen(){palClose&&CP.on&&palClose(true);const el=$('#philo');el.innerHTML=philoHtml();el.hidden=false;document.body.classList.add('philon');el.scrollTop=0;$('#phx').onclick=philoClose;$('#phx').focus()}
function philoClose(){const el=$('#philo');el.hidden=true;el.innerHTML='';document.body.classList.remove('philon');const b=$('#phbtn');b&&b.focus()}
document.addEventListener('keydown',e=>{if($('#philo').hidden||CP.on)return;if(e.key==='Escape'){e.stopImmediatePropagation();philoClose()}else if(!e.metaKey&&!e.ctrlKey&&/^[a-z/]$/i.test(e.key))e.stopImmediatePropagation()},true);
$('#phbtn').onclick=philoOpen;
document.addEventListener('click',e=>{if(e.target.closest('[data-philo]'))philoOpen();else if(e.target.closest('[data-hk]'))hkDlg()});
