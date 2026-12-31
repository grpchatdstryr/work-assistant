/* work assistant: board: render, columns, demo boards, menu, search, drag, today, focus */
const boards=()=>[...S.boards.values()].sort((a,b)=>(a.created||0)-(b.created||0));
const cur=()=>S.boards.get(S.cur)||boards()[0];
const isArch=t=>t.archived===true||(t.archived!==false&&t.status==='done'&&typeof t.doneAt==='number'&&Date.now()-t.doneAt>7*864e5);
const allTasksOf=bid=>[...S.tasks.values()].filter(t=>t.board===bid);
const tasksOf=bid=>allTasksOf(bid).filter(t=>!isArch(t));
const stOf=t=>CN[t.status]?t.status:'backlog';
const inCol=(bid,c)=>tasksOf(bid).filter(t=>stOf(t)===c).sort((a,b)=>(a.rank||0)-(b.rank||0));
const match=t=>{const q=F.q.trim().toLowerCase();return(!F.e||t.energy===F.e)&&(!F.p||prio(t)===F.p)&&(!F.d||dueIs(t,F.d))&&(!F.o||t.owner===F.o)&&(!F.t||(t.tags||[]).includes(F.t))&&(!q||[t.title,t.summary,t.next,t.blockers,t.goal,t.handoff,(t.tags||[]).join(' '),pplOf(t).map(k=>pplName(k,t.board)).join(' ')].join(' ').toLowerCase().includes(q))};

/* timeline shown or hidden, remembered per board */
function tlGet(b){const v=b&&ls.get('wa-tl:'+b.id);return v===null||v===undefined||v===''?ls.get('wa-tl')!=='0':v!=='0'}
function tlSet(on){const b=cur();if(b)ls.set('wa-tl:'+b.id,on?'1':'0');else ls.set('wa-tl',on?'1':'0');render()}
function tlToggle(){tlSet(!tlGet(cur()))}
/* phone only: hide the backlog column, per board. search and filters still show it. */
function hcGet(b){if(!b)return new Set();let a=[];try{a=JSON.parse(ls.get('wa-hc:'+b.id)||'[]')}catch(e){}if(!Array.isArray(a))a=[];if(ls.get('wa-hbl:'+b.id)==='1'&&!a.includes('backlog'))a.push('backlog');return new Set(a.filter(c=>COLS.some(x=>x[0]===c)))}
function hcSet(b,set){ls.set('wa-hc:'+b.id,JSON.stringify([...set]));ls.set('wa-hbl:'+b.id,'0')}
function hcToggle(col){const b=cur();if(!b)return;const h=hcGet(b);if(col==='all')h.clear();else if(h.has(col))h.delete(col);else h.add(col);hcSet(b,h);boardMenu(false);render();
 if(col!=='all')toast(h.has(col)?colName(col)+' hidden':colName(col)+' shown')}
/* today only: hide every column, keep just today. per board. search brings the board back. */
let TONLY=false;
function toGet(b){return !!b&&ls.get('wa-to:'+b.id)==='1'}
function toToggle(){const b=cur();if(!b)return;const on=!toGet(b);ls.set('wa-to:'+b.id,on?'1':'0');boardMenu(false);render();toast(on?'today only. tap again for the board.':'board is back')}
document.addEventListener('toggle',e=>{const d=e.target;if(!d.matches||!d.matches('details[data-bd]'))return;const b=cur();b&&ls.set('wa-bdc:'+b.id,d.open?'0':'1')},true);
document.addEventListener('click',e=>{if(e.target.closest('[data-bdedit]')){e.preventDefault();bsDlg(cur(),'desc');return}},true);
document.addEventListener('click',e=>{if(e.target.closest('[data-demox]')){demoClear();return}if(e.target.closest('[data-lnh]')){ls.set('wa-localnote','1');render();return}if(Date.now()<noClickUntil)return;const h=e.target.closest('[data-hcol],[data-hcs]');if(h){e.preventDefault();hcToggle(h.dataset.hcol||h.dataset.hcs);return}if(e.target.closest('[data-tob]')){e.preventDefault();toToggle()}});
/* demo boards: a "welcome" board, where every card shows one feature by using it, and a "roadmap" board.
 made by themselves only on the very first visit in a browser with no saved data (BrowserStore),
 and again whenever someone picks "load demo boards". they never touch other boards.
 both carry demo:true so "start fresh" knows what to clear. */
const DEMO_BASE={owner:'Unassigned',due:'',summary:'',goal:'',done:'',next:'',blockers:'',review:'',from:'Lead',to:'Unassigned',tags:[],high:false,low:false,energy:'',staleMark:false};
function demoMake(name,L,extra){const bid=nid('b'),now=Date.now(),day=864e5,ids=L.map((_,i)=>nid('t')+i);
 L.forEach(([st,title,x],i)=>put('t',{...DEMO_BASE,created:now-(8-(i%8))*day,...(typeof x==='function'?x(ids):x),_imp:1,id:ids[i],board:bid,title,status:st,rank:1000*(i+1)}));
 const ex=extra(ids,now,day);put('b',{id:bid,name,demo:true,created:now,...ex});return bid}
function demoBoards(){if(S.ro)return;const d=n=>isoD(addD(today0(),n)),day=864e5,now=Date.now();
 const road=demoMake('roadmap',[
  ['backlog','obsidian plugin',{summary:'use the board right inside obsidian, on the same files.',tags:['later']}],
  ['backlog','a homepage you can play with',{summary:'workassistant.org: a live board to try, nothing to install.',tags:['later']}],
  ['backlog','read-only calendar',{summary:'see your meetings next to your tasks.',tags:['later']}],
  ['ready','windows and linux apps',{summary:'the same app and the same files, on every computer.',tags:['next']}],
  ['ready','custom themes',{summary:'make your own colors, plus a few new presets.',tags:['next']}],
  ['progress','how agents work',{summary:'collect, sort, work, check: your AI helpers hand work to each other on the card.',tags:['now']}],
  ['progress','bible links',{summary:'a pasted bible.com link shows the passage, like John 3:16.',tags:['now']}],
  ['done','swipe to close on phones',{summary:'pull a popup down to close it.',doneAt:now-day/4}],
  ['done','links between cards',{summary:'type [[ in a card, pick another card. its name shows, click to open it.',doneAt:now-day/4}],
  ['done','tag and people autofill',{summary:'type a few letters, press enter to pick the match.',doneAt:now-day/4}],
  ['done','mac app',{summary:'one download, pick a folder, no browser needed.',doneAt:now-day/4}],
  ['done','tasks as markdown files',{summary:'one plain .md file per card with serve.py, plus an index an ai reads first.',doneAt:now-day/4}],
  ['done','quick inbox',{summary:'dump a thought on any board, sort it later. press b.',doneAt:now-day/4}],
  ['done','people and what-i-did report',{summary:'who you work with on each board, linked to cards. a summary of your week for your boss.',doneAt:now-day/4}],
  ['done','today only button',{summary:'hide the board, just see today.',doneAt:now-day/2}],
  ['done','smart search',{summary:'search and filter by tag, priority, energy or due date.',doneAt:now-day}],
  ['done','blocked reason',{summary:'say what a card waits on.',doneAt:now-day}],
  ['done','zoomable timeline',{summary:'due dates from one week to one year.',doneAt:now-2*day}],
  ['done','focus mode and wins',{summary:'one card at a time, and a look back at what got done.',doneAt:now-2*day}]],
  ()=>({created:Date.now()+1,tagStyle:{now:{c:'green',i:'rocket'},next:{c:'blue',i:'flag'},later:{c:'purple',i:'sparkles'}}}));
 /* every step on these cards has to match the real app. change a menu, a key or quick add? read them again */
 const isNew={created:now},START=3;
 const demo=demoMake('welcome',[
  ['backlog','welcome to work assistant!',{...isNew,summary:'a calm board for your work. every card here shows one thing it can do.',next:'click a card to open it',tags:['start']}],
  ['backlog','not now? press later',{...isNew,later:true,summary:'the card fades and stops nagging you.'}],
  ['backlog','cards get dusty after a week',{...isNew,staleMark:true,summary:'so old work never hides. keep it or drop it.'}],
  ['ready','getting started',{...isNew,high:true,energy:'easy',tags:['start'],summary:'four small steps, two minutes.',goal:'- [ ] drag a card to another column\n- [ ] press **n** (or **new task**) and type `call sam fri #work`\n- [ ] open this card and tick a box\n- [ ] make your own board: board name, then new board'}],
  ['ready','learn 3 keys',{...isNew,med:true,tags:['tips'],summary:'n = new task. b = inbox. / = search. press ? to see them all.'}],
  ['ready','get the mac app',{...isNew,low:true,tags:['tips'],summary:'pick a folder, done. your cards are plain files you own.',goal:'[download it from github](https://github.com/grpchatdstryr/work-assistant/releases/latest)'}],
  ['progress','drag me to done',{...isNew,due:d(1),tags:['start'],summary:'my due date shows on the timeline up top.'}],
  ['progress','work with people',{...isNew,people:['sam'],summary:'type @ in a card. @sam joins it.'}],
  ['blocked','see the other panels',ids=>({...isNew,blockers:`waiting on [[${ids[START]}|getting started]]`,summary:'open view to show or hide the left panel, today and the timeline. cards can wait on other cards too.'})],
  ['review','want to see what is next?',{...isNew,review:'open the board menu, pick roadmap',tags:['tips'],summary:'switch to the roadmap board.'}],
  ['done','open work assistant for the first time',{...isNew,doneAt:now,summary:'look, one done already.'}]],
  ids=>({people:[{id:'sam',name:'Sam',role:'example person'}],today:[ids[0],ids[START],ids[6]],tagStyle:{start:{c:'green',i:'rocket'},tips:{c:'purple',i:'sparkles'}}}));
 S.cur=demo;render();toast('welcome! "start fresh" in board settings clears these boards any time.')}
/* delete boards and their cards, with undo. with files on disk the folder moves to trash/, and undo moves that same folder back,
 so nothing in it is lost. in the browser there is no trash, so undo puts back what was on screen. */
function boardsGone(bs,said){const ts=bs.flatMap(b=>allTasksOf(b.id)),was=S.cur;bs.forEach(b=>{if(STORE===ServerStore)delete ServerStore.gone[b.id]});
 ts.forEach(t=>drop('t',t.id));bs.forEach(b=>drop('b',b.id));S.cur=(boards()[0]||{}).id||null;render();
 toast(said,async()=>{for(const b of bs){let ok=false;
   if(STORE===ServerStore){const q=ServerStore.q[b.id];try{await (q&&q.p)}catch(e){}const k=ServerStore.gone[b.id];if(k)try{await ServerStore.restore(k);ok=true}catch(e){toast('could not undo: '+e.message);continue}}
   if(!ok){put('b',b);ts.filter(t=>t.board===b.id).forEach(t=>put('t',{...t,_imp:1}))}}
  if(S.boards.has(was))S.cur=was;render()})}
/* start fresh: delete the demo boards and their tasks, with undo. real boards are never touched. */
function demoClear(){if(S.ro)return;const bs=boards().filter(b=>b.demo);if(bs.length)boardsGone(bs,'demo cleared')}
function render(){
 if(D&&D.on){D.pend=true;return}
 sharedMove();pplPanel();
 TONLY=false;$('#wrap').classList.remove('tonly');
 tmrRoll();const b=cur();if(b)S.cur=b.id,ls.set('wa-board',b.id);
 TL.open=tlGet(b);{const x=$('#tlb');if(x){x.setAttribute('aria-pressed',TL.open);x.setAttribute('aria-label',TL.open?'hide timeline':'show timeline')}}
 if((b||S.loaded.b)&&!document.querySelector('#dlg .thbox'))accApply(thOf(b));/* while boards load, keep the look js/first.js set */
 $('#bmn').textContent=b?b.name:'no boards yet';$('#bmn').title=b&&b.demo?(b.name==='roadmap'?'where work assistant is going: in progress = now, ready = next, backlog = later, done = shipped':'a board to learn on. "start fresh" in board settings clears it'):'';if(!$('#bmm').hidden)boardMenu(true,true);
 const ts=b?tasksOf(b.id):[];const tags=[...new Set(ts.flatMap(t=>t.tags||[]))].sort();
 if(F.t&&!tags.includes(F.t))F.t='';
 $('#fo').innerHTML='<option value="">any owner</option>'+OWNERS.map(o=>`<option ${o===F.o?'selected':''}>${o}</option>`).join('');
   $('#fclr').hidden=!(F.q.trim()||F.o||F.t||F.e||F.p||F.d);$('#qx').hidden=$('#fclr').hidden;qpDraw();
 $('#fo').classList.toggle('on',!!F.o);
 ['#tnew','#exp','#ibx'].forEach(s=>$(s).disabled=!b);
 {const n=inboxOf(b).length,e=$('#ibn');e.hidden=!n;e.textContent=n>99?'99+':n;$('#ibx').setAttribute('aria-label',n?`inbox, ${n} unsorted`:'inbox')}
 {const n=parkOf(b).length,e=$('#pkn');$('#pkb').hidden=!n;e.textContent=n>99?'99+':n;$('#pkb').setAttribute('aria-label',`parking lot, ${n} parked`)}
 const notes=(S.mode==='local'&&ls.get('wa-localnote')!=='1'&&!(b&&b.demo)?'<p class="note">saved in this browser, on this device only. use export in board settings (board menu) to keep a backup. <button type="button" class="lnk" data-lnh>got it</button></p>':'')+(S.err?`<p class="note err" role="alert">${esc(S.err)}</p>`:'');
 TDS=new Set(b?todayIds(b):[]);
 const rvb=b&&!b.demo&&rvDue(b)?`<p class="note rvbn" role="status"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg><span>weekly review time. five minutes to sweep the week and start monday clean.</span><button type="button" class="go" data-rvgo>start review</button><button type="button" class="ib" data-rvno aria-label="hide until next week" title="hide until next week"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></p>`:'';
 if(S.mode==='wait'&&!S.err){$('#main').innerHTML='<p class="note">loading boards…</p>';overview(null);renderToday(null);return}
 if(!b){$('#main').innerHTML=notes+`<div class="hero"><h2>no boards yet</h2><p>make a board for a project, then add tasks and hand them between the lead and agents.</p><button class="go" type="button" id="first">+ create a board</button> <button type="button" id="sample">try the demo</button></div>`;$('#first').onclick=()=>boardDlg(null);$('#sample').onclick=demoBoards;overview(null);renderToday(null);return}
 const fon=!!(F.q.trim()||F.o||F.t||F.e||F.p||F.d),hc=fon?new Set():hcGet(b);TONLY=toGet(b)&&!fon;$('#wrap').classList.toggle('tonly',TONLY);{const x=$('#tob');x.setAttribute('aria-pressed',TONLY);$('#toc').hidden=!TONLY;$('#moreb').classList.toggle('vwon',TONLY);x.setAttribute('aria-label',TONLY?'show the board':'today only')}
 const bdo=ls.get('wa-bdc:'+b.id)!=='1',bdesc=String(b.desc||'').trim()?`<details class="bdesc" data-bd${bdo?' open':''}><summary>about this board<button type="button" class="lnk" data-bdedit>edit</button></summary><div class="mdv">${mdHtml(b.desc)}</div></details>`:'';
 $('#main').innerHTML=notes+rvb+bdesc+timeline(b)+(hc.size?`<p class="hblnote"><span>hidden:</span>${COLS.filter(([c])=>hc.has(c)).map(([c,n])=>`<button type="button" data-hcol="${c}" title="show ${n}">${n} (${inCol(b.id,c).length})</button>`).join('')}${hc.size>1?'<button type="button" data-hcs="all">show all</button>':''}</p>`:'')+`<div class="board" style="--nc:${Math.max(1,6-hc.size)}" id="board">${COLS.map(([c,n])=>{const cs=inCol(b.id,c);const vis=cs.filter(match);
  return `<section class="col c-${c}${hc.has(c)?' hc':''}" data-col="${c}"><h3 class="ph"><span>${n}</span>${c==='done'&&cs.length&&!S.ro?'<button type="button" class="edn" data-edone title="move every done card to the archive, with undo">empty done</button>':''}<span class="n">${cs.length}</span><button type="button" class="ib hblb" data-hcol="${c}" aria-label="hide ${n}" title="hide this column"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg></button></h3><ol class="list">${vis.map(t=>card(t,cs)).join('')||`<li class="empty">${cs.length?'no matches':'nothing here'}</li>`}</ol></section>`}).join('')}</div>`;
 overview(b);renderToday(b);
}
function timeline(b){
 const N=TL.z,before=Math.round(N*.25),start=addD(today0(),-before),end=addD(start,N-1);
 const all=tasksOf(b.id).filter(t=>dd(t.due)),vis=all.filter(match),od=all.filter(isOD).length;
 const X=i=>((i+.5)/N*100).toFixed(3)+'%';
 const head=`<div class="tlh"><h3 class="ph">timeline</h3><span class="tlx">${all.length?`${all.length} with a due date${od?` · <b class="odt">${od} overdue</b>`:''}`:'no due dates yet'}</span><span class="sp"></span><span class="tlc">${TL.open?`<div class="seg" role="group" aria-label="timeline zoom">${ZM.map(([z,l])=>`<button type="button" data-tz="${z}" aria-pressed="${z===N}" aria-label="${l}"><span class="lf">${l}</span><span class="lsh">${l.replace(/(\d+) (\w).*/,'$1$2')}</span></button>`).join('')}</div>`:''}</span></div>`;
 if(!TL.open)return '';
 let ticks='';
 for(let i=0;i<N;i++){const d=addD(start,i),m=d.getDate()===1,w=d.getDay()===1;
  if(N===365&&!m&&!w)continue;
  ticks+=`<i class="tk${m?' m':w?' w':''}" style="left:${X(i)}"></i>`;
  let lab='';
  if(N===7)lab=WD[d.getDay()]+' '+d.getDate();
  else if(N===14)lab=m?MON[d.getMonth()]+' 1':String(d.getDate());
  else if(N===30){if(w)lab=fmtDate(d)}
  else if(m)lab=d.getMonth()===0?String(d.getFullYear()):MON[d.getMonth()];
  if(lab)ticks+=`<span class="tll${m?' m':''}" style="left:${X(i)}">${lab}</span>`;
 }
 TLR={start,N};
 const W=Math.max(200,($('#main').clientWidth||600)-60),gap=26/W*100;
 const inR=[],lo=[],hi=[];
 vis.forEach(t=>{const i=ddiff(dd(t.due),start);(i<0?lo:i>=N?hi:inR).push([i,t])});
 inR.sort((a,c)=>a[0]-c[0]||(PRW[prio(c[1])]-PRW[prio(a[1])])||dueMs(a[1].due)-dueMs(c[1].due));
 const lanes=[],items=[];let dots='';
 inR.forEach(([i,t])=>{const p=(i+.5)/N*100;let L=lanes.findIndex(x=>x<p-gap);if(L<0)L=lanes.length<4?lanes.length:lanes.indexOf(Math.min(...lanes));lanes[L]=p;
  const o=isOD(t),dn=t.status==='done';
  const lbl=`${t.title}, due ${dueTxt(t.due)}${o?', overdue':''}${t.high?', high priority':isMed(t)?', medium priority':''}${dn?', done':''}${TDS.has(t.id)?', on today':''}`;
  items.push([L,`<button type="button" class="dot${t.high?' hi':isMed(t)?' md':''}${o?' od':''}${dn?' dn':''}${isLater(t)?' ltd':''}${TDS.has(t.id)?' tdy':''}" data-tid="${esc(t.id)}" style="left:${p.toFixed(3)}%;top:${L*28+2}px;--s:STEMpx" title="${esc(lbl)}" aria-label="${esc(lbl)}"></button>`])});
 const H=Math.max(1,lanes.length)*28+2;
 items.forEach(([L,h])=>dots+=h.replace('STEM',H-(L*28+2)-24+1));
 const zi=ZM.findIndex(z=>z[0]===N),nz=ZM[zi+1];
 const edge=(n,s)=>{if(!n)return '';const t=s==='l'?'← '+n:n+' →',a=`${n} more ${s==='l'?'before':'after'} this range`;
  return nz?`<button type="button" class="tle ${s}" data-tz="${nz[0]}" aria-label="${a}, zoom out" title="${a}, tap to zoom out">${t}</button>`:`<span class="tle ${s}" title="${a}">${t}</span>`};
 return `<section class="tl" aria-label="timeline">${head}
 <div class="tls" data-tlz><div class="tltop">${edge(lo.length,'l')}${edge(hi.length,'r')}</div>
 <div class="tlm" style="height:${H}px">${dots}${!all.length?'<p class="tlempty">drag a card onto a day to set its due date</p>':vis.length?'':'<p class="tlempty">no dated tasks match your filters</p>'}</div>
 <div class="tla">${ticks}</div>
 <div class="now" style="left:${X(before)}"><span>here</span></div></div>
 <div class="tlf tlx"><span>${fmtDate(start)} – ${fmtDate(end)}${end.getFullYear()!==start.getFullYear()?', '+end.getFullYear():''}</span><span class="lgs"><span><i class="lg b"></i>due</span><span><i class="lg r"></i>high</span><span><i class="lg a"></i>overdue</span><span><i class="lg g"></i>done</span><span><i class="lg t"></i>on today</span></span></div></section>`;
}
function renderToday(b){
 const el=$('#today');if(!b){el.innerHTML='';return}
 const ids=todayIds(b),dn=ids.filter(id=>S.tasks.get(id).status==='done').length;
 el.innerHTML=`<section class="panel"><div class="tdh"><h2 class="ph">today</h2><span class="n">${ids.length}</span><span class="sp"></span>${dn?'<button type="button" data-tdclear>clear done</button>':''}<button type="button" data-alv title="every open task, most urgent first">all tasks</button>${TONLY?'<button type="button" data-tob>show board</button>':''}</div>
 <div class="tdz" data-tdz><ol class="list tdl">${ids.map(id=>tdItem(S.tasks.get(id))).join('')}</ol>${ids.length?'':`<p class="tdempty">${TONLY?'nothing on today yet. tap show board to pick some.':'drag cards here to plan your day'}</p>`}</div>
 <p class="tlx tdn">cards stay in their column. this list only points to them. tap the target to focus on one.</p></section>`;
}
function tdItem(t){const od=isOD(t);
 return `<li class="card td${t.high?' hi':isMed(t)?' md':''}${t.status==='done'?' dn':''}" tabindex="0" data-tdid="${esc(t.id)}" aria-label="${esc(t.title)}, ${CN[t.status]}">
 <div class="ct">${esc(noOb(t.title)||t.title)}</div><button type="button" class="ib" data-focus aria-label="focus on ${esc(t.title)}" title="focus on this"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/></svg></button>${t.status!=='done'?`<button type="button" class="ib" data-tmrb aria-label="move ${esc(t.title)} to tomorrow" title="move to tomorrow"><svg viewBox="0 0 24 24"><path d="m15 17 5-5-5-5"/><path d="M4 18v-2a4 4 0 0 1 4-4h12"/></svg></button>`:''}<button type="button" class="ib rm" data-rm aria-label="remove ${esc(t.title)} from today" title="remove from today"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
 <div class="meta"><select class="pill st st-${esc(t.status)} tdst" data-tdst aria-label="column for ${esc(t.title)}" title="change column"${S.ro?' disabled':''}>${COLS.map(([k,l])=>`<option value="${k}"${k===t.status?' selected':''}>${l}</option>`).join('')}</select><span class="pill own${t.owner==='Unassigned'||!t.owner?' u':''}">${esc(t.owner||'Unassigned')}</span>${dd(t.due)?`<span class="pill due${od?' od':''}">${od?'overdue':'due'} ${dueTxt(t.due)}</span>`:''}</div>${egRow(t)}${t.next&&t.status!=='done'?nxLine(t):''}${obChips(t)}</li>`;
}
function card(t,cs){
 const od=isOD(t);
 return `<li class="card${t.high?' hi':''}${isMed(t)?' md':''}${isLow(t)?' lo':''}${isLater(t)?' later':isStale(t)?' stale':''}" tabindex="0" data-id="${esc(t.id)}"${dtsTip(t)?` data-tt="${esc(dtsTip(t))}"`:''} aria-label="${esc(t.title)}${t.high?', high priority':isMed(t)?', medium priority':isLow(t)?', low priority':''}${isLater(t)?', later':''}">
 <div class="meta">${t.high?'<span class="pill hb">high</span>':''}${isMed(t)?'<span class="pill mdb">medium</span>':''}${isLow(t)?'<span class="pill lob" title="low priority">low</span>':''}${(p=>p?`<span class="pill ckp${p.d===p.a?' all':''}" title="checklist: ${p.d} of ${p.a} done">${p.d}/${p.a}</span>`:'')(mdProg(t))}<span class="pill own${t.owner==='Unassigned'||!t.owner?' u':''}">${esc(t.owner||'Unassigned')}</span>${hasDone(t)?donePill(t):dd(t.due)?`<span class="pill due${od?' od':''}">${od?'overdue':'due'} ${dueTxt(t.due)}</span>`:''}${aiPill(t)}${TDS.has(t.id)?'<span class="pill tdp">today</span>':isTmr(t)?'<span class="pill tmp" title="moves to today tomorrow morning">tomorrow</span>':''}${isLater(t)?'<span class="pill ltr" title="not now. you marked it later">later</span>':isStale(t)?`<span class="pill stl" title="${t.staleMark?'you marked this stale':'not changed in 7+ days'}">stale</span>`:''}</div>${egRow(t)}
 <div class="ct">${esc(noOb(t.title)||t.title)}</div>
 ${noOb(t.summary)?`<p class="sm">${lnk(t.summary)}</p>`:goalPv(t)?`<p class="sm gpv" title="from goal / context">${esc(goalPv(t))}</p>`:''}
 ${t.status==='done'?'':nxLine(t)}
 ${t.blockers?`<p class="bl">blocked: ${lnk(t.blockers)}</p>`:''}${obChips(t)}
 ${(t.tags||[]).length||pplOf(t).length?`<div class="meta">${(t.tags||[]).map(g=>tagPill(g)).join('')}${pplOf(t).slice(0,3).map(k=>pplPill(k,t.board)).join('')}${pplOf(t).length>3?`<span class="pill ppl">+${pplOf(t).length-3}</span>`:''}</div>`:''}
</li>`;
}
function overview(b){
 if(!b){$('#ovh').textContent='board overview';$('#ov').innerHTML='<p>no boards yet.</p>';return}
 const ts=tasksOf(b.id),max=Math.max(1,...COLS.map(([c])=>ts.filter(t=>t.status===c).length));
 const hi=ts.filter(t=>t.high&&t.status!=='done').length,bl=ts.filter(t=>t.status==='blocked'||(t.blockers&&t.status!=='done')).length,odn=ts.filter(isOD).length;
 const own=OWNERS.map(o=>[o,ts.filter(t=>t.owner===o&&t.status!=='done').length]).filter(x=>x[1]);
 $('#ovh').textContent=b.name;
 $('#ov').innerHTML=`<div class="chips"><span class="stat"><b>${ts.length}</b>tasks</span><span class="stat"><b>${hi}</b>high</span><span class="stat"><b>${bl}</b>blocked</span><span class="stat"><b>${odn}</b>overdue</span></div>`+
 COLS.map(([c,n])=>{const k=ts.filter(t=>t.status===c).length;return `<div class="ovr"><span>${n}</span><span class="ovb"><i style="width:${Math.round(k/max*100)}%"></i></span><span>${k}</span></div>`}).join('')+
 (own.length?`<p class="own-f" style="margin-top:6px">open by owner: ${own.map(([o,k])=>`${o} ${k}`).join(' · ')}</p>`:'');
}

/* ordering */
function rankAt(list,idx){const a=list[idx-1],b=list[idx];if(!a&&!b)return 1000;if(!a)return (b.rank||0)-1000;if(!b)return (a.rank||0)+1000;return ((a.rank||0)+(b.rank||0))/2}
async function move(id,dir){
 if(S.ro)return;const t=S.tasks.get(id);if(!t)return;
 if(dir==='up'||dir==='down'){const cs=inCol(t.board,t.status),i=cs.indexOf(t),j=dir==='up'?i-1:i+1;const o=cs[j];if(!o)return;
  const r1=t.rank,r2=o.rank;const r=r1===r2?[r2-1,r2]:[r2,r1];
  await put('t',{...t,rank:r[0]});await put('t',{...o,rank:r[1]})}
 else{const ci=COLS.findIndex(c=>c[0]===t.status)+(dir==='left'?-1:1);if(ci<0||ci>5)return;const st=COLS[ci][0];const cs=inCol(t.board,st);await put('t',{...t,status:st,rank:rankAt(cs,cs.length)})}
 requestAnimationFrame(()=>{const e=document.querySelector(`.card[data-id="${CSS.escape(id)}"]`);e&&e.focus()});
}

/* events */
/* small icons for menus: one look in every menu */
const MI={folder:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',sum:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M8 13h8M8 17h5"/>',plus:'<path d="M12 5v14M5 12h14"/>',review:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',arch:'<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
 gear:'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
 theme:'<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.56-2.5 5.56-5.55C21.97 6.01 17.46 2 12 2z"/>',
 tag:'<path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.41l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5"/>',
 eye:'<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
 down:'<path d="M12 15V3M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5"/>',up:'<path d="M12 3v12M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5"/>',
 fresh:'<path d="M3 6h18M8 6V4h8v2M10 11v6M14 11v6M5 6l1 14h12l1-14"/>',chev:'<path d="m9 6 6 6-6 6"/>',
 ai:'<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>',keys:'<path d="M10 8h.01M12 12h.01M14 8h.01M16 12h.01M18 8h.01M6 8h.01M7 16h10M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/>',
 philo:'<path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/><circle cx="12" cy="12" r="10"/>'};
const mi=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${MI[k]}</svg>`;
/* board menu: this board. switch, new, review, archive, settings */
function boardMenu(on,keep){const m=$('#bmm'),btn=$('#bmb');
 if(!on){m.hidden=true;btn.setAttribute('aria-expanded','false');return}
 const b=cur(),ck='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
 const dot=x=>`<i class="bdot" style="background:${THEMES[thOf(x)].acc}"></i>`;
 m.innerHTML=`<p class="mh">boards</p>${boards().map(x=>`<button type="button" role="menuitemradio" aria-checked="${!!b&&x.id===b.id}" data-bsw="${esc(x.id)}">${dot(x)}<span>${esc(x.name)}</span>${b&&x.id===b.id?ck:''}</button>`).join('')||'<p class="mh">no boards yet</p>'}
 <hr><button type="button" role="menuitem" data-bact="new">${mi('plus')}<span>new board</span></button>${STORE===ServerStore&&ServerStore.nTrash?`<button type="button" role="menuitem" data-bact="trash">${mi('fresh')}<span>deleted boards</span><span class="n">${ServerStore.nTrash}</span></button>`:''}${b?`<button type="button" role="menuitem" data-bact="day">${mi('sum')}<span>daily summary</span></button><button type="button" role="menuitem" data-bact="review">${mi('review')}<span>weekly review</span>${rvDue(b)?'<span class="n">due</span>':''}</button><button type="button" role="menuitem" data-bact="archive">${mi('arch')}<span>archive</span><span class="n">${allTasksOf(b.id).filter(isArch).length}</span></button><button type="button" role="menuitem" data-bact="settings">${mi('gear')}<span>board settings</span></button>`:''}`;
 m.hidden=false;btn.setAttribute('aria-expanded','true');if(!keep){const f=m.querySelector('[aria-checked=true]')||m.querySelector('button');f&&f.focus()}}
$('#bmb').onclick=e=>{e.stopPropagation();boardMenu($('#bmm').hidden)};
$('#bmm').addEventListener('click',e=>{const x=e.target.closest('button');if(!x)return;e.stopPropagation();
 boardMenu(false);
 if(x.dataset.bsw){S.cur=x.dataset.bsw;F.t='';render();return}
 const a=x.dataset.bact;if(a==='new')boardDlg(null);else if(a==='trash')trashDlg();else if(a==='rename')boardDlg(cur());else if(a==='export')$('#exp').click();else if(a==='import')$('#imp').click();else if(a==='delete')delBoardDlg(cur());else if(a==='archive')archiveDlg();else if(a==='review')reviewDlg();else if(a==='day')dayDlg();else if(a==='theme')themesDlg();else if(a==='tags')tagsOpen();else if(a==='desc'){boardMenu(false);boardDlg(cur());setTimeout(()=>{const d=$('#bdesc');d&&d.focus()},50)}else if(a==='hbl')hcToggle('all');else if(a==='demox')demoClear();else if(a==='settings')bsDlg(cur())});
$('#bmm').addEventListener('keydown',e=>{if(menuKeys($('#bmm'),e))return;
 if(e.key==='Escape'){e.stopPropagation();boardMenu(false);$('#bmb').focus()}else if(e.key==='Tab')boardMenu(false)});
document.addEventListener('click',e=>{if(!$('#bmm').hidden&&!e.target.closest('.bm'))boardMenu(false)});
function delBoardDlg(b){if(!b)return;const n=allTasksOf(b.id).length;
 open(`<h2>delete "${esc(b.name)}"?</h2><p class="sm">${STORE===ServerStore?`the board and its ${n} task${n===1?'':'s'} move to the trash folder. get them back any time: board menu, deleted boards.`:`this deletes the board and its ${n} task${n===1?'':'s'}. you can undo right after, but this browser keeps no trash. export the board first if you want a backup.`}</p>${bar('',`${xBtn('dx','cancel',' data-safe')}<button type="button" id="dok" class="fb del">delete board</button>`)}`,'sm');
 $('#dx').onclick=close;$('#dok').onclick=()=>{close();boardsGone([S.boards.get(b.id)||b],'board deleted')}}
/* deleted boards: what waits in trash/, newest first, each with a restore button. only when boards are files on disk */
async function trashDlg(){if(STORE!==ServerStore)return;let l;try{l=await ServerStore.trash()}catch(e){toast('could not read the trash: '+e.message);return}
 open(`<h2>deleted boards</h2><p class="tlx">deleting a board only moves its folder to trash/ in your data folder. restore puts the board back with all its cards.</p>
 ${l.length?`<ul class="ibl">${l.map(x=>`<li><div><div class="ibt">${esc(x.name)}</div><div class="tlx">deleted ${esc(fmtD(x.day)||x.day)} · ${x.cards} card${x.cards===1?'':'s'}</div></div><button type="button" data-tr="${esc(x.key)}" aria-label="restore ${esc(x.name)}">restore</button></li>`).join('')}</ul>`:'<p class="tdempty">no deleted boards.</p>'}
 ${bar('',xBtn('trx'))}`);
 $('#trx').onclick=close;
 $('#dlg').querySelectorAll('[data-tr]').forEach(x=>x.onclick=async()=>{x.disabled=true;
  try{const id=await ServerStore.restore(x.dataset.tr);S.cur=id;F.t='';close();render();toast('board is back: '+((S.boards.get(id)||{}).name||''))}
  catch(e){x.disabled=false;toast('not restored: '+e.message)}})}
$('#tnew').onclick=()=>qaDlg();
document.addEventListener('keydown',e=>{if((e.key!=='n'&&e.key!=='N')||e.metaKey||e.ctrlKey||e.altKey||D||!$('#dlg').hidden||!$('#focus').hidden||e.target.closest('input,textarea,select,[contenteditable]')||!cur()||S.ro)return;e.preventDefault();qaDlg()});
$('#qx').onclick=e=>{e.preventDefault();e.stopPropagation();$('#fclr').click();if(TOUCH())$('#q').blur()};
$('#fclr').onclick=()=>{F.q='';F.o='';F.t='';F.e='';F.p='';F.d='';$('#q').value='';render();$('#q').focus()};
document.addEventListener('keydown',e=>{if(e.key!=='/'||e.metaKey||e.ctrlKey||e.altKey||D||!$('#dlg').hidden||!$('#focus').hidden||e.target.closest('input,textarea,select,[contenteditable]'))return;e.preventDefault();$('#q').focus()});

/* smart search: one bar. plain words search the card text; pick a filter (tag, energy, priority, due) and it becomes a pill. */
const dueIs=(t,k)=>{const d=dd(t.due),t0=today0();if(k==='overdue')return isOD(t);if(!d)return false;const n=ddiff(d,t0);if(k==='today')return n===0;if(k==='tomorrow')return n===1;if(k==='week')return n>=0&&n<=((7-t0.getDay())%7);return false};
const QK={t:'tag',e:'energy',p:'priority',d:'due'};
const QV={e:[['high','high energy'],['med','medium energy'],['low','low energy'],['easy','super easy']],p:[['high','high'],['medium','medium'],['low','low']],d:[['today','due today'],['tomorrow','due tomorrow'],['overdue','overdue'],['week','due this week']]};
const qLabel=(k,v)=>k==='t'?'#'+v:((QV[k]||[]).find(x=>x[0]===v)||[,v])[1];
let QS={i:-1,items:[],order:[]};
function qpDraw(){const el=$('#qp');if(!el)return;const ks=['t','p','e','d'].filter(k=>F[k]);QS.order=QS.order.filter(k=>F[k]);ks.forEach(k=>{if(!QS.order.includes(k))QS.order.push(k)});
 el.innerHTML=QS.order.map(k=>`<span class="qpl" data-k="${k}" title="${QK[k]} filter">${esc(qLabel(k,F[k])+(k==='p'?' priority':''))}<button type="button" data-qx="${k}" aria-label="remove ${QK[k]} filter" tabindex="-1">×</button></span>`).join('');$('.qsw').classList.toggle('haspl',!!QS.order.length);const w=QS.order.length?el.getBoundingClientRect().width:0;$('#q').style.paddingLeft=(w?Math.round(36+w+6):36)+'px'}
function qTags(){const b=cur();return b?[...new Set(tasksOf(b.id).flatMap(t=>t.tags||[]))].sort():[]}
function qSaved(){const b=cur();return b&&Array.isArray(b.saved)?b.saved.filter(x=>x&&x.name&&x.f):[]}
function qItems(word){const w=word.toLowerCase().trim(),out=[];
 const opt=(k,v,l)=>({kind:'f',k,v,label:l,grp:QK[k]});
 const all=[...qTags().map(t=>opt('t',t,'#'+t)),...['p','e','d'].flatMap(k=>QV[k].map(([v,l])=>opt(k,v,l)))];
 if(!w){const sv=qSaved();sv.forEach(x=>out.push({kind:'s',id:x.id,label:x.name,grp:'saved'}));
  [opt('d','today','due today'),opt('p','high','high'),opt('e','low','low energy'),opt('e','easy','super easy'),opt('d','overdue','overdue')].forEach(x=>out.push({...x,grp:'try'}));
  if(F.q.trim()||F.t||F.e||F.p||F.d)out.push({kind:'save',label:'save this search',grp:'saved'});
  return out}
 let kw=w,val='';const m=/^(tag|energy|en|priority|pri|due)\s*:\s*(.*)$/.exec(w);if(m){kw=m[1];val=m[2]}
 const kOf={tag:'t',energy:'e',en:'e',priority:'p',pri:'p',due:'d'};
 all.forEach(x=>{const kn=QK[x.k];if(m){if(x.k===kOf[kw]&&x.label.toLowerCase().replace('#','').includes(val))out.push(x)}else if(kn.startsWith(w)||x.label.toLowerCase().replace('#','').startsWith(w)||(w.length>2&&x.label.toLowerCase().includes(w)))out.push(x)});
 return out.slice(0,12)}
function qWord(){const i=$('#q'),v=i.value,pos=i.selectionStart??v.length,pre=v.slice(0,pos),m=/(\S*)$/.exec(pre);return{word:m[1],start:pos-m[1].length,end:pos}}
function qOpen(){const d=$('#qd'),i=$('#q');const {word}=qWord();QS.items=qItems(word);QS.i=word&&QS.items.length?0:-1;
 if(!QS.items.length){d.hidden=true;i.setAttribute('aria-expanded','false');return}
 let g='';d.innerHTML=QS.items.map((x,n)=>{const h=x.grp!==g?`<div class="qdg">${esc(x.grp==='try'?'try':x.grp)}</div>`:'';g=x.grp;return h+`<div class="qdi${n===QS.i?' on':''}" role="option" id="qdo${n}" aria-selected="${n===QS.i}" data-n="${n}"><span>${esc(x.label)}</span>${x.kind==='s'?`<button type="button" class="qdx" data-sx="${esc(x.id)}" aria-label="delete saved search ${esc(x.label)}" tabindex="-1">×</button>`:x.kind==='f'?`<small>${esc(QK[x.k])}</small>`:''}</div>`}).join('');
 d.hidden=false;i.setAttribute('aria-expanded','true');i.setAttribute('aria-activedescendant',QS.i>=0?'qdo'+QS.i:'')}
function qClose(){$('#qd').hidden=true;$('#q').setAttribute('aria-expanded','false');QS.i=-1}
function qPick(n){const x=QS.items[n];if(!x)return;const i=$('#q');
 if(x.kind==='f'){const {start,end}=qWord();const w=i.value.slice(start,end);if(w)i.value=(i.value.slice(0,start)+i.value.slice(end)).replace(/\s{2,}/g,' ').trimStart();F[x.k]=x.v;if(x.k==='e'||x.k==='p'){}F.q=i.value;render();i.focus();qOpen();return}
 if(x.kind==='s'){const sv=qSaved().find(y=>y.id===x.id);if(!sv)return;['t','e','p','d'].forEach(k=>F[k]=typeof sv.f[k]==='string'?sv.f[k]:'');F.q=String(sv.f.q||'');i.value=F.q;render();qClose();return}
 if(x.kind==='save'){const b=cur();if(!b||S.ro)return;const parts=QS.order.map(k=>qLabel(k,F[k]));if(F.q.trim())parts.push('"'+F.q.trim()+'"');const name=parts.join(' · ').slice(0,60)||'search';const bb=S.boards.get(b.id)||b,id=nid('s');
  put('b',{...bb,saved:[...qSaved(),{id,name,f:{q:F.q,t:F.t,e:F.e,p:F.p,d:F.d}}].slice(-12)});toast(`saved: ${name}`,()=>{const y=S.boards.get(b.id);y&&put('b',{...y,saved:qSaved().filter(z=>z.id!==id)})});qClose()}}
{const i=$('#q'),d=$('#qd');
 i.addEventListener('focus',()=>qOpen());
 i.addEventListener('input',()=>{F.q=i.value;render();qOpen()});
 i.addEventListener('blur',()=>setTimeout(()=>{if(!$('.qsw').contains(document.activeElement))qClose()},150));
 i.addEventListener('keydown',e=>{const open=!d.hidden;
  if(e.key==='ArrowDown'&&QS.items.length){e.preventDefault();if(!open)qOpen();QS.i=(QS.i+1)%QS.items.length;qOpenKeep()}
  else if(e.key==='ArrowUp'&&open){e.preventDefault();QS.i=QS.i<=0?QS.items.length-1:QS.i-1;qOpenKeep()}
  else if(e.key==='Enter'){if(open&&QS.i>=0){e.preventDefault();qPick(QS.i)}else{qClose()}}
  else if(e.key==='Backspace'&&!i.value&&QS.order.length){e.preventDefault();F[QS.order[QS.order.length-1]]='';render();qOpen()}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(open&&(i.value||QS.order.length)){qClose();return}if(i.value||QS.order.length){i.value='';F.q='';F.t='';F.e='';F.p='';F.d='';render()}qClose();i.blur()}});
 d.addEventListener('mousedown',e=>e.preventDefault());
 d.addEventListener('click',e=>{const sx=e.target.closest('[data-sx]');if(sx){const b=cur();if(b&&!S.ro){const bb=S.boards.get(b.id)||b;put('b',{...bb,saved:qSaved().filter(z=>z.id!==sx.dataset.sx)})}qOpen();return}const o=e.target.closest('[data-n]');if(o)qPick(+o.dataset.n)});
 $('#qp').addEventListener('mousedown',e=>{if(!e.target.closest('[data-qx]')){e.preventDefault();i.focus()}});
 $('#qp').addEventListener('click',e=>{const x=e.target.closest('[data-qx]');if(!x){i.focus();return}F[x.dataset.qx]='';render();i.focus()})}
function qOpenKeep(){const d=$('#qd');d.querySelectorAll('.qdi').forEach(x=>{const on=+x.dataset.n===QS.i;x.classList.toggle('on',on);x.setAttribute('aria-selected',on);on&&x.scrollIntoView({block:'nearest'})});$('#q').setAttribute('aria-activedescendant',QS.i>=0?'qdo'+QS.i:'')}
document.addEventListener('keydown',e=>{if(e.key!=='f'&&e.key!=='F')return;if(!(e.metaKey||e.ctrlKey)||e.shiftKey||e.altKey||!$('#dlg').hidden||!$('#focus').hidden||!$('#philo').hidden||CP.on)return;e.preventDefault();$('#q').focus()});

$('#fo').onchange=e=>{F.o=e.target.value;render()};
const main=$('#main');
main.addEventListener('click',e=>{
 if(Date.now()<noClickUntil)return;
 if(e.target.closest('[data-rvgo]')){reviewDlg();return}if(e.target.closest('[data-rvno]')){ls.set('wa-rvdis',String(+rvAnchor()));render();return}
 const z=e.target.closest('[data-tz]');if(z){TL.z=+z.dataset.tz;ls.set('wa-tz',String(TL.z));render();const f=$(`.tlh [data-tz="${TL.z}"]`);f&&f.focus();return}
 
 const d=e.target.closest('[data-tid]');if(d){showPop(d,true);return}
 const c=e.target.closest('.card');if(!c)return;taskDlg(c.dataset.id)});
main.addEventListener('keydown',e=>{const c=e.target.closest('.card');if(!c||e.target!==c)return;
 if(e.key==='Enter'||e.key===' '){e.preventDefault();taskDlg(c.dataset.id)}
 else if(e.altKey&&e.key.startsWith('Arrow')){e.preventDefault();move(c.dataset.id,e.key.slice(5).toLowerCase())}});
/* drag: cards, today items and timeline dots. mouse drags after a small move, touch after a short hold.
   drop on a column = move it, on today = add a link to it, on a timeline day = set its due date */
$('#wrap').addEventListener('pointerdown',e=>{
 if(S.ro||e.button>0||D)return;const c=e.target.closest('.card,.dot');if(!c)return;
 if(c.classList.contains('card')&&e.target.closest('button,a,input,select,textarea'))return;
 const src=c.classList.contains('dot')?'dot':c.dataset.tdid?'today':'board';
 D={id:c.dataset.id||c.dataset.tdid||c.dataset.tid,src,el:c,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse',on:false,pid:e.pointerId};
 if(D.touch)D.timer=setTimeout(()=>{if(D&&!D.on)dragStart()},240);
});
addEventListener('pointermove',e=>{if(!D||e.pointerId!==D.pid)return;D.x=e.clientX;D.y=e.clientY;
 if(!D.on){const far=Math.hypot(D.x-D.x0,D.y-D.y0);if(D.touch){if(far>12){clearTimeout(D.timer);D=null}}else if(far>5)dragStart();return}
 if(D.mt&&Math.hypot(D.x-D.hx,D.y-D.hy)>=9){clearTimeout(D.mt);D.mt=0}
 e.preventDefault()},{passive:false});
addEventListener('pointerup',e=>{if(!D||e.pointerId!==D.pid)return;if(D.on)dragEnd(true);else{clearTimeout(D.timer);D=null}});
addEventListener('pointercancel',e=>{if(!D||e.pointerId!==D.pid)return;if(D.on)dragEnd(false);else{clearTimeout(D.timer);D=null}});
document.addEventListener('touchmove',e=>{if(D&&D.on)e.preventDefault()},{passive:false});
$('#wrap').addEventListener('contextmenu',e=>{if(D)e.preventDefault()});
const getId=x=>x.dataset.id||x.dataset.tdid;
function dragStart(){
 if(!D.el.isConnected){D=null;return}
 const r=D.el.getBoundingClientRect(),t=S.tasks.get(D.id);if(!t){D=null;return}
 hidePop();D.on=true;D.dx=Math.min(D.x0-r.left,40);
 let g;
 if(D.src==='dot'){g=document.createElement('div');g.className='ghost gpill';g.textContent=t.title;D.dx=-12}
 else{g=D.el.cloneNode(true);g.className+=' ghost';g.removeAttribute('tabindex');g.style.width=r.width+'px';D.dx=D.x0-r.left}
 g.setAttribute('aria-hidden','true');document.body.appendChild(g);D.g=g;
 D.el.classList.add('drag');D.line=document.createElement('li');D.line.className='dropline';
 D.hl=document.createElement('div');D.hl.className='tlhl';D.hl.innerHTML='<span></span>';
 document.body.classList.add('dragging');
 if(D.touch){haptic();if(D.src!=='dot'){D.hx=D.x;D.hy=D.y;D.mt=setTimeout(()=>{if(D&&D.on&&D.mt&&Math.hypot(D.x-D.hx,D.y-D.hy)<9){const id=D.id;dragEnd(false);cardMenu(id)}},400)}}
 dragMove();D.raf=requestAnimationFrame(autoScroll);
}
function dragMove(){
 D.g.style.transform=D.src==='dot'?`translate(${D.x+14}px,${D.y-34}px)`:`translate(${D.x-D.dx}px,${D.y+14}px) rotate(1.5deg)`;
 const el=document.elementFromPoint(D.x,D.y);let zone=el&&el.closest('.col,[data-tdz],[data-tlz]');
 const kind=!zone?null:zone.hasAttribute('data-tdz')?'today':zone.hasAttribute('data-tlz')?'tl':'col';
 if(kind==='col'&&D.src!=='board')zone=null;
 if(D.src==='dot'&&kind!=='today'&&kind!=='tl'){const st=$('.tls'),r=st&&st.getBoundingClientRect();if(r&&(D.y<r.top-24||D.y>r.bottom+24)){D.off=true;D.g.classList.add('clr');D.g.dataset.t=D.g.dataset.t||D.g.textContent;D.g.textContent='drop to clear date'}else{D.off=false;D.g.classList.remove('clr');if(D.g.dataset.t)D.g.textContent=D.g.dataset.t}}
 else if(D.src==='dot'){D.off=false;D.g.classList.remove('clr');if(D.g.dataset.t)D.g.textContent=D.g.dataset.t}
 if(D.zEl!==zone){document.querySelectorAll('.over').forEach(x=>x!==zone&&x.classList.remove('over'));D.zEl=zone}
 D.zone=zone?kind:null;
 if(D.zone!=='tl')D.hl.remove();
 if(!zone||kind==='tl')D.line.remove();
 if(!zone)return;
 zone.classList.add('over');
 if(kind==='tl'){const r=zone.getBoundingClientRect(),N=TLR.N,i=Math.max(0,Math.min(N-1,Math.floor((D.x-r.left)/r.width*N))),d=addD(TLR.start,i);
  D.day=isoD(d);D.hl.style.left=(i/N*100)+'%';D.hl.style.width=(100/N)+'%';D.hl.firstChild.textContent=WD[d.getDay()]+' '+fmtDate(d);
  if(D.hl.parentNode!==zone)zone.appendChild(D.hl);return}
 const list=zone.querySelector('.list'),sel=kind==='today'?'.td':'.card',items=[...list.querySelectorAll(sel)].filter(x=>x!==D.el&&getId(x)!==D.id);
 let i=items.findIndex(x=>{const r=x.getBoundingClientRect();return D.y<r.top+r.height/2});if(i<0)i=items.length;
 D.col=kind==='col'?zone.dataset.col:null;D.before=items[i]?getId(items[i]):null;D.after=items[i-1]?getId(items[i-1]):null;
 const ref=items[i]||list.querySelector('.empty');if(ref){if(D.line.nextSibling!==ref||D.line.parentNode!==list)list.insertBefore(D.line,ref)}else if(D.line.parentNode!==list||D.line.nextSibling)list.appendChild(D.line);
}
function autoScroll(){
 if(!D||!D.on)return;const hd=$('.top'),top=getComputedStyle(hd).position==='sticky'?Math.max(0,hd.getBoundingClientRect().bottom):0;
 const sy=D.y<top+50?-12:D.y>innerHeight-50?12:0;if(sy)scrollBy(0,sy);
 const bd=$('#board');if(bd&&D.src==='board'){const r=bd.getBoundingClientRect();if(D.y>r.top&&D.y<r.bottom){if(D.x<r.left+50)bd.scrollLeft-=14;else if(D.x>r.right-50)bd.scrollLeft+=14}}
 dragMove();D.raf=requestAnimationFrame(autoScroll);
}
function dragEnd(ok){
 const d=D;D=null;clearTimeout(d.timer);clearTimeout(d.mt);cancelAnimationFrame(d.raf);d.g&&d.g.remove();d.line&&d.line.remove();d.hl&&d.hl.remove();d.el.classList.remove('drag');
 document.body.classList.remove('dragging');document.querySelectorAll('.over').forEach(x=>x.classList.remove('over'));noClickUntil=Date.now()+400;
 const t=S.tasks.get(d.id),b=cur();let moved=false;
 if(ok&&t&&b&&d.src==='dot'&&d.off&&!d.zone){moved=true;clearDue(t)}
 else if(ok&&t&&b&&d.zone==='tl'&&d.day){const p=dueP(t.due);if(!p||p.day!==d.day){const due=dueOn(d.day,t.due);moved=true;put('t',{...t,due});toast(`due ${dueTxt(due)}: ${t.title}`)}}
 else if(ok&&t&&b&&d.zone==='today'){
  const was=todayIds(b),l=was.filter(x=>x!==d.id);
  let idx=d.before&&l.indexOf(d.before)>=0?l.indexOf(d.before):d.after&&l.indexOf(d.after)>=0?l.indexOf(d.after)+1:l.length;
  l.splice(idx,0,d.id);if(l.join()!==was.join()){moved=true;setToday(b,l);if(!was.includes(d.id))toast('added to today')}}
 else if(ok&&t&&d.zone==='col'&&d.col&&d.src==='board'){const cs=inCol(t.board,d.col).filter(x=>x.id!==t.id),ix=id=>cs.findIndex(x=>x.id===id);
  let idx=d.before&&ix(d.before)>=0?ix(d.before):d.after&&ix(d.after)>=0?ix(d.after)+1:cs.length;
  const now=inCol(t.board,t.status).map(x=>x.id).join(),next=[...cs.slice(0,idx),t,...cs.slice(idx)].map(x=>x.id).join();
  if(d.col!==t.status||now!==next){moved=true;put('t',{...t,status:d.col,rank:rankAt(cs,idx)});requestAnimationFrame(()=>{const e=document.querySelector(`.card[data-id="${CSS.escape(d.id)}"]`);e&&e.focus()})}}
 if(moved&&d.touch)haptic();
 if(!moved&&d.pend)render();
}
/* today cards: change column from the pill, or swipe right on a phone to finish */
function tdMove(id,st){const t=S.tasks.get(id);if(!t||S.ro||t.status===st)return;const was={status:t.status,rank:t.rank},cs=inCol(t.board,st);put('t',{...t,status:st,rank:rankAt(cs,0)});toast(`${st==='done'?'done':'moved to '+colName(st)}: ${t.title}`,()=>{const x=S.tasks.get(id);x&&put('t',{...x,...was})})}
$('#today').addEventListener('change',e=>{const s=e.target.closest('[data-tdst]');if(!s)return;const it=s.closest('.td');it&&tdMove(it.dataset.tdid,s.value)});
{let sw=null;$('#today').addEventListener('touchstart',e=>{const it=e.target.closest('.td');if(!it||e.touches.length!==1||e.target.closest('select,button'))return;sw={it,x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});
 $('#today').addEventListener('touchmove',e=>{if(!sw)return;if(D&&D.on){sw.it.style.transform='';sw=null;return}const dx=e.touches[0].clientX-sw.x,dy=e.touches[0].clientY-sw.y;
  if(!sw.on){if(dx<-8||(Math.abs(dy)>6&&Math.abs(dy)*1.6>=dx)){sw=null;return}if(dx<10)return;sw.on=true;sw.it.style.transition='none'}
  if(e.cancelable)e.preventDefault();sw.it.style.transform=`translateX(${Math.min(Math.max(dx,0),140)}px)`;sw.it.classList.toggle('swok',dx>80)},{passive:false});
 $('#today').addEventListener('touchcancel',()=>{if(sw){sw.it.style.transform='';sw.it.classList.remove('swok')}sw=null},{passive:true});
 $('#today').addEventListener('touchend',e=>{if(!sw)return;if(D&&D.on){sw.it.style.transform='';sw=null;return}const dx=e.changedTouches[0].clientX-sw.x,it=sw.it,on=sw.on;sw=null;it.style.transition='';it.style.transform='';it.classList.remove('swok');if(on&&dx>80){noClickUntil=Date.now()+400;haptic();tdMove(it.dataset.tdid,'done')}},{passive:true})}
$('#today').addEventListener('click',e=>{if(Date.now()<noClickUntil)return;const b=cur();if(!b)return;
 if(e.target.closest('[data-alv]')){allDlg();return}
 if(e.target.closest('[data-tdclear]')){setToday(b,todayIds(b).filter(id=>S.tasks.get(id).status!=='done'));return}
 const it=e.target.closest('.td');if(!it)return;if(e.target.closest('[data-tdst]'))return;
 if(e.target.closest('[data-rm]')){setToday(b,todayIds(b).filter(id=>id!==it.dataset.tdid));return}
 if(e.target.closest('[data-tmrb]')){const id=it.dataset.tdid,t=S.tasks.get(id);if(!t||S.ro)return;const was=todayIds(b);setTmr(t,true);toast(`tomorrow: ${t.title}`,()=>setToday(S.boards.get(b.id)||b,was));return}
 if(e.target.closest('[data-focus]')){focusOpen(it.dataset.tdid);return}
 taskDlg(it.dataset.tdid)});
$('#today').addEventListener('keydown',e=>{const it=e.target.closest('.td');if(!it||e.target!==it)return;const b=cur();if(!b)return;const id=it.dataset.tdid;
 if(e.key==='Enter'||e.key===' '){e.preventDefault();taskDlg(id)}
 else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();setToday(b,todayIds(b).filter(x=>x!==id))}
 else if(e.altKey&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();const l=todayIds(b),i=l.indexOf(id),j=i+(e.key==='ArrowUp'?-1:1);if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];setToday(b,l);requestAnimationFrame(()=>{const x=document.querySelector(`.td[data-tdid="${CSS.escape(id)}"]`);x&&x.focus()})}});
/* focus mode */
const FO={id:null,dur:25*60e3,left:25*60e3,end:0,iv:null};
const RC=2*Math.PI*52;
function focusOpen(id){if(!S.tasks.get(id))return;fromSave();clearInterval(FO.iv);FO.id=id;FO.left=FO.dur;FO.end=0;
 const el=$('#focus');el.hidden=false;document.body.classList.add('focusing');focusDraw();const f=$('#fstart');f&&f.focus()}
function focusClose(){clearInterval(FO.iv);FO.end=0;FO.id=null;const el=$('#focus');el.hidden=true;el.innerHTML='';document.body.classList.remove('focusing');fromBack()}
function focusDraw(){const t=S.tasks.get(FO.id);if(!t){focusClose();return}
 $('#focus').innerHTML=`<div class="fbox" role="dialog" aria-modal="true" aria-label="focus: ${esc(t.title)}">
 <div class="row"><span class="pill tdp">focus</span><span class="pill st st-${esc(t.status)}">${CN[t.status]||esc(t.status)}</span><span class="pill own">${esc(t.owner||'Unassigned')}</span>${t.high?'<span class="pill hb">high</span>':''}${isMed(t)?'<span class="pill mdb">medium</span>':''}<span class="sp"></span><button type="button" class="ib dlgx" id="fx" aria-label="exit focus" title="exit focus (esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
 <h2 class="ftt">${esc(noOb(t.title)||t.title)}</h2>${obChips(t)}
 ${t.next?`<div class="fsec fbig"><b>next step</b><p><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>${esc(clTxt(t.next))}</p></div>`:''}
 ${t.done?`<div class="fsec"><b>done when</b><p>${esc(clTxt(t.done))}</p></div>`:''}
 ${!t.next&&!t.done?'<p class="sm">no next step yet. open the task and add one tiny first action.</p>':''}
 <div class="ftimer"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="rbg"/><circle cx="60" cy="60" r="52" class="rfg" id="frg" stroke-dasharray="${RC.toFixed(1)}"/></svg><div class="ftime" id="ftime"></div></div>
 <div class="row fctl"><div class="seg" role="group" aria-label="timer length">${[15,25,50].map(m=>`<button type="button" data-fm="${m}" aria-pressed="${FO.dur===m*60e3}">${m} min</button>`).join('')}</div><span class="sp"></span><button type="button" id="freset" class="fb">reset</button><button type="button" id="fstart" class="go fb">${FO.end?'pause':'start'}</button></div>
 <div class="row"><button type="button" id="fopen" class="fb">open task</button><span class="sp"></span><span class="tlx">esc to leave focus</span></div></div>`;
 $('#fx').onclick=focusClose;
 $('#fopen').onclick=()=>{const id=FO.id;focusClose();taskDlg(id)};
 $('#fstart').onclick=()=>{if(FO.end){FO.left=Math.max(0,FO.end-Date.now());FO.end=0;clearInterval(FO.iv)}else{if(FO.left<=0)FO.left=FO.dur;FO.end=Date.now()+FO.left;clearInterval(FO.iv);FO.iv=setInterval(focusTick,250)}$('#fstart').textContent=FO.end?'pause':'start';focusTick()};
 $('#freset').onclick=()=>{clearInterval(FO.iv);FO.end=0;FO.left=FO.dur;$('#fstart').textContent='start';focusTick()};
 $('#focus').querySelectorAll('[data-fm]').forEach(x=>x.onclick=()=>{clearInterval(FO.iv);FO.end=0;FO.dur=+x.dataset.fm*60e3;FO.left=FO.dur;focusDraw()});
 focusTick();
}
function focusTick(){const tm=$('#ftime'),rg=$('#frg');if(!tm)return;
 let rem=FO.end?FO.end-Date.now():FO.left;
 if(FO.end&&rem<=0){clearInterval(FO.iv);FO.end=0;FO.left=0;rem=0;const b=$('#fstart');b&&(b.textContent='start');toast('focus time is up. nice work.');if(navigator.vibrate)try{navigator.vibrate([120,80,120])}catch(x){}}
 const s=Math.ceil(rem/1000);tm.textContent=rem<=0&&FO.left===0?"time's up":`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
 rg.style.strokeDashoffset=(RC*(1-rem/FO.dur)).toFixed(1);
}
