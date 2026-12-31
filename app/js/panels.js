/* work assistant: inbox, parking lot, wins, timeline popup, archive, tags, tooltips */
/* quick inbox: dump a thought fast, sort it later. every board has its own: b.inbox = [{id, text, at}].
 with serve.py each note is a file in data/boards/<board>/inbox/ */
const ago=ms=>{if(!Number.isFinite(ms))return '';const m=Math.round((Date.now()-ms)/6e4);return m<1?'just now':m<60?m+'m ago':m<1440?Math.round(m/60)+'h ago':Math.round(m/1440)+'d ago'};
const inboxOf=b=>(b&&Array.isArray(b.inbox)?b.inbox.filter(x=>x&&x.id&&typeof x.text==='string'):[]).sort((a,c)=>(c.at||0)-(a.at||0));
function inboxSet(b,l){const x=S.boards.get(b.id)||b;put('b',{...x,inbox:l})}
function inboxDlg(){const b=cur();if(!b)return;const items=inboxOf(b);
 open(`<div class="row"><h2>inbox</h2><span class="sp"></span></div><form id="bdf" class="row"><input id="bdi" maxlength="2000" placeholder="type a thought, press enter" aria-label="new thought" style="flex:1 1 220px" autocomplete="off"><button class="go"${S.ro?' disabled':''}>save</button></form>
 <p class="tlx">the inbox for ${esc(b.name)}. press b anywhere, type, enter. sort it later.</p>
 <h3 class="ph" style="margin:4px 0 0">unsorted <span class="n">${items.length}</span></h3>
 ${items.length?`<ul class="ibl">${items.map(x=>`<li data-iid="${esc(x.id)}"><div><div class="ibt">${lnk(String(x.text||''))}</div><div class="tlx">${ago(x.at||0)}</div></div><button type="button" data-mk${S.ro?' disabled':''}>make card</button><button type="button" class="ib rm" data-del aria-label="delete note" title="delete note"${S.ro?' disabled':''}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></li>`).join('')}</ul>`:'<p class="tdempty">nothing here. thoughts you dump land here.</p>'}
 ${bar('',xBtn('bdx'))}`);
 $('#bdx').onclick=()=>tryClose();DIRTY=()=>$('#bdi').value.trim()!=='';
 $('#bdf').onsubmit=e=>{e.preventDefault();const v=$('#bdi').value.trim();if(!v||S.ro)return;
  inboxSet(b,[...inboxOf(S.boards.get(b.id)),{id:nid('i'),text:v.slice(0,2000),at:Date.now()}]);close();toast('saved to inbox')};
 $('#dlg').querySelectorAll('[data-iid]').forEach(li=>{const iid=li.dataset.iid,x=items.find(y=>y.id===iid);if(!x)return;
  li.querySelector('[data-del]').onclick=()=>{const typed=$('#bdi').value;inboxSet(b,inboxOf(S.boards.get(b.id)).filter(y=>y.id!==iid));inboxDlg();$('#bdi').value=typed;toast('note deleted',()=>{const bb=S.boards.get(b.id);bb&&inboxSet(bb,[...inboxOf(bb),x])})};
  li.querySelector('[data-mk]').onclick=()=>{const txt=String(x.text||'');close();
   taskDlg(null,{title:txt.split('\n')[0].slice(0,160),inbox:iid,t:txt.length>160||txt.includes('\n')?{goal:txt}:{}})}});
}
/* parking lot: p parks a shiny idea without leaving what you're doing. sorted at the weekly review */
const parkOf=b=>b&&Array.isArray(b.park)?b.park.filter(x=>x&&typeof x.text==='string'):[];
function parkAdd(text){const b=cur();if(!b||S.ro)return;const v=String(text||'').trim().slice(0,300);if(!v)return;const bb=S.boards.get(b.id)||b,id=nid('k');
 put('b',{...bb,park:[...parkOf(bb),{id,text:v,at:Date.now()}].slice(-500)});toast('parked. sort it at the weekly review.',()=>{const x=S.boards.get(b.id);x&&put('b',{...x,park:parkOf(x).filter(y=>y.id!==id)})})}
function parkDrop(id){const b=cur();if(!b)return;const bb=S.boards.get(b.id)||b,was=parkOf(bb),x=was.find(y=>y.id===id);if(!x)return;put('b',{...bb,park:was.filter(y=>y.id!==id)});return x}
function parkCard(id){const b=cur();if(!b||S.ro)return;const x=parkDrop(id);if(!x)return;const cs=inCol(b.id,'backlog');put('t',{id:nid('t'),board:b.id,title:x.text.slice(0,160),status:'backlog',owner:'Unassigned',due:'',summary:'',goal:x.text.length>160?x.text:'',done:'',next:'',blockers:'',review:'',from:'Lead',to:'Unassigned',tags:[],high:false,low:false,energy:'',staleMark:false,rank:rankAt(cs,0)});toast(`made a card: ${x.text.slice(0,60)}`)}
function parkToss(id){const b=cur();if(!b||S.ro)return;const x=parkDrop(id);if(!x)return;toast('tossed',()=>{const bb=S.boards.get(b.id);bb&&put('b',{...bb,park:[...parkOf(bb),x]})})}
function parkQuick(){if(!cur()||S.ro){S.ro&&toast('this board is read only');return}const el=$('#pkq');if(!el.hidden){el.querySelector('input').focus();return}
 const back=document.activeElement;el.hidden=false;const i=el.querySelector('input');i.value='';i.focus();
 const done=()=>{el.hidden=true;i.onkeydown=null;el.onsubmit=null;back&&back.focus&&document.contains(back)&&back.focus()};
 el.onsubmit=e=>{e.preventDefault();parkAdd(i.value);done()};
 i.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();done()}};
 i.onblur=()=>setTimeout(()=>{if(!el.hidden&&!el.contains(document.activeElement)){el.hidden=true}},120)}
function parkDlg(){const b=cur();if(!b)return;const l=parkOf(b);
 open(`<div class="row"><h2>parking lot</h2><span class="n">${l.length}</span></div>
 <p class="tlx">shiny ideas parked with p, so your focus stayed put. make the good ones into cards, toss the rest. the weekly review walks this list too.</p>
 ${l.length?`<ul class="ibl">${l.slice().reverse().map(x=>`<li data-pk="${esc(x.id)}"><div><div class="ibt">${esc(x.text)}</div><div class="tlx">${ago(x.at||0)}</div></div><button type="button" data-pkc>make card</button><button type="button" class="ib rm" data-pkt aria-label="toss idea" title="toss it"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></li>`).join('')}</ul>`:'<p class="tdempty">nothing parked. press p any time to park an idea.</p>'}`);
 $('#dlg').querySelectorAll('[data-pk]').forEach(li=>{const id=li.dataset.pk;li.querySelector('[data-pkc]').onclick=()=>{parkCard(id);parkDlg()};li.querySelector('[data-pkt]').onclick=()=>{parkToss(id);parkDlg()}})}
document.addEventListener('keydown',e=>{if((e.key!=='p'&&e.key!=='P')||e.shiftKey||e.metaKey||e.ctrlKey||e.altKey||e.repeat||D||!$('#dlg').hidden||!$('#philo').hidden||CP.on||e.target.closest('input,textarea,select,[contenteditable]')||!cur())return;e.preventDefault();parkQuick()});
/* wins pile */
let WV='this';
const weekStart=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());return addD(x,-((x.getDay()+6)%7))};
function winsDlg(){const b=cur();if(!b)return;
 const done=allTasksOf(b.id).filter(t=>t.status==='done'),ws=weekStart(new Date()),pw=addD(ws,-7);
 const inW=(t,s)=>typeof t.doneAt==='number'&&t.doneAt>=+s&&t.doneAt<+addD(s,7);
 const sets={this:done.filter(t=>inW(t,ws)),last:done.filter(t=>inW(t,pw)),earlier:done.filter(t=>!inW(t,ws)&&!inW(t,pw))};
 const list=sets[WV].slice().sort((a,c)=>(c.doneAt||0)-(a.doneAt||0)),n=list.length,s0=WV==='last'?pw:ws;
 const cheer=n>=10?'on fire.':n>=5?'big week.':n>=1?'nice work.':'';
 const line=WV==='this'?(n?`done this week. ${cheer}`:'nothing done yet this week. one small card gets it going.'):WV==='last'?(n?`done last week. ${cheer}`:'nothing finished last week.'):(n?'finished before last week, or before dates were tracked.':'nothing older.');
 let chart='',body='';
 if(WV!=='earlier'){const days=[...Array(7)].map((_,i)=>addD(s0,i)),cnt=days.map(d=>list.filter(t=>isoD(new Date(t.doneAt))===isoD(d)).length),mx=Math.max(1,...cnt),td=isoD(today0());
  chart=`<div class="wch" aria-hidden="true">${days.map((d,i)=>`<div class="wb${isoD(d)===td?' wnow':''}"><span>${cnt[i]||''}</span><i style="height:${Math.round(cnt[i]/mx*64)}px"></i><em>${WD[d.getDay()]}</em></div>`).join('')}</div>`;
  for(let i=6;i>=0;i--){const d=days[i],items=list.filter(t=>isoD(new Date(t.doneAt))===isoD(d));if(!items.length)continue;
   body+=`<h4 class="wday">${WD[d.getDay()]} ${fmtDate(d)}</h4><ul class="wl">${items.map(wItem).join('')}</ul>`}}
 else body=n?`<ul class="wl">${list.map(wItem).join('')}</ul>`:'';
 open(`<div class="row wnhd"><h2>wins</h2><span class="sp"></span><div class="seg" role="group" aria-label="which week">${[['this','this week'],['last','last week'],['earlier','earlier']].map(([k,l])=>`<button type="button" data-wv="${k}" aria-pressed="${WV===k}">${l}</button>`).join('')}</div></div>
 <div class="wbig"><b>${n}</b><span>${line}</span></div>${chart}${body}
 ${bar(xBtn('wrep','what i did report'),xBtn('wx'))}`);
 $('#wx').onclick=close;$('#wrep').onclick=()=>reportDlg();
 $('#dlg').querySelectorAll('[data-wv]').forEach(x=>x.onclick=()=>{WV=x.dataset.wv;winsDlg();const f=$(`[data-wv="${WV}"]`);f&&f.focus()});
 $('#dlg').querySelectorAll('[data-wid]').forEach(x=>x.onclick=()=>{close();taskDlg(x.dataset.wid)});
}
function wItem(t){return `<li><button type="button" class="wli" data-wid="${esc(t.id)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg><span>${esc(t.title)}</span><span class="pill own">${esc(t.owner||'Unassigned')}</span></button></li>`}
/* timeline dot popup: hover with a mouse, tap on touch */
let popT=null,popId=null;
function showPop(dot,pin){const t=S.tasks.get(dot.dataset.tid);if(!t)return;clearTimeout(popT);popId=t.id;const p=$('#pop'),od=isOD(t);
 p.innerHTML=`<div class="ptt">${esc(t.title)}</div><div class="meta"><span class="pill due${od?' od':''}">${od?'overdue':'due'} ${fmtD(t.due)}</span><span class="pill st st-${esc(t.status)}">${CN[t.status]||esc(t.status)}</span><span class="pill own${t.owner==='Unassigned'||!t.owner?' u':''}">${esc(t.owner||'Unassigned')}</span>${t.high?'<span class="pill hb">high</span>':''}${isMed(t)?'<span class="pill mdb">medium</span>':''}${(t.tags||[]).map(g=>tagPill(g)).join('')}</div>${t.next?`<p class="sm"><b>next:</b> ${esc(clTxt(t.next))}</p>`:''}<div class="row"><button type="button" data-pact="clear">remove from timeline</button><span class="sp"></span><button type="button" data-pact="open" class="go">open</button></div><p class="tlx">tip: drag a dot up or down off the strip to clear its date.</p>`;
 p.hidden=false;const r=dot.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;
 let x=Math.min(innerWidth-w-8,Math.max(8,r.left+r.width/2-w/2)),y=r.bottom+10;if(y+h>innerHeight-8)y=Math.max(8,r.top-h-10);
 p.style.left=x+'px';p.style.top=y+'px';p.dataset.pin=pin?'1':'';if(pin){const f=p.querySelector('[data-pact=open]');f&&f.focus()}}
function hidePop(){clearTimeout(popT);$('#pop').hidden=true;popId=null}
$('#pop').addEventListener('click',e=>{const a=e.target.closest('[data-pact]');if(!a)return;const t=S.tasks.get(popId);hidePop();if(!t)return;if(a.dataset.pact==='open')taskDlg(t.id);else clearDue(t)});
$('#pop').addEventListener('mouseenter',()=>clearTimeout(popT));
$('#pop').addEventListener('mouseleave',()=>{if(!$('#pop').dataset.pin)popT=setTimeout(hidePop,200)});
main.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse'||D)return;const d=e.target.closest('.dot');if(!d)return;clearTimeout(popT);popT=setTimeout(()=>{if(!D)showPop(d,false)},180)});
main.addEventListener('pointerout',e=>{if(e.pointerType!=='mouse')return;const d=e.target.closest('.dot');if(!d||d.contains(e.relatedTarget))return;clearTimeout(popT);if(!$('#pop').dataset.pin)popT=setTimeout(hidePop,220)});
document.addEventListener('pointerdown',e=>{if(!$('#pop').hidden&&!e.target.closest('#pop,.dot'))hidePop()});
addEventListener('scroll',()=>{if(!$('#pop').hidden)hidePop()},{passive:true});
/* archive: nothing is deleted. done cards go here 7 days after done, or by hand (hover a card and press a) */
function emptyDone(){const b=cur();if(!b||S.ro)return;const l=inCol(b.id,'done');if(!l.length){toast('done is already empty');return}
 const was=l.map(t=>[t.id,t.archived]),at=Date.now();l.forEach(t=>put('t',{...t,archived:true,archivedAt:at}));
 toast(`emptied done: ${l.length} card${l.length===1?'':'s'} to the archive`,()=>{was.forEach(([id,a])=>{const x=S.tasks.get(id);if(x){const {archivedAt,...y}=x;put('t',{...y,archived:a===undefined?false:a})}})})}
document.addEventListener('click',e=>{if(e.target.closest('[data-edone]')&&Date.now()>=noClickUntil){e.stopPropagation();emptyDone()}});
function archiveTask(t){if(!t||S.ro)return;const was=t.archived;put('t',{...t,archived:true,archivedAt:Date.now()});toast(`archived: ${t.title}`,()=>{const x=S.tasks.get(t.id);if(x){const {archivedAt,...y}=x;put('t',{...y,archived:was===undefined?false:was})}})}
/* a light tap you can feel: android vibrates; iphone (ios 18+) ticks when a switch checkbox toggles. silent elsewhere. */
let HPT=null;function haptic(){try{if(navigator.vibrate&&navigator.vibrate(10))return;if(!HPT){HPT=document.createElement('label');HPT.setAttribute('aria-hidden','true');HPT.style.cssText='position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';HPT.innerHTML='<input type="checkbox" switch tabindex="-1">';document.body.appendChild(HPT)}const a=document.activeElement;HPT.click();a&&a!==document.body&&a.focus&&a.focus({preventScroll:true})}catch(x){}}
/* phone: hold a card still to get a quick menu; hold and move to drag it */
const ICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
function cardMenu(id){const t=S.tasks.get(id),b=cur();if(!t||!b||S.ro)return;let hold=true;noClickUntil=Date.now()+5000;let ended=0;const end=()=>{if(ended++)return;noClickUntil=Date.now()+400;setTimeout(()=>hold=false,120)};['pointerup','pointercancel','touchend','touchcancel'].forEach(k=>addEventListener(k,end,{once:true}));setTimeout(end,5000);
 const on=todayIds(b).includes(id),tm=!!t.tmr;
 open(`<div class="row"><h2 class="cmh">${esc(noOb(t.title)||t.title)}</h2><span class="sp"></span></div>
 <div class="cmg">${t.status!=='done'?'<button type="button" class="cmb go" data-cm="done">'+ICK+'mark done</button>':''}<button type="button" class="cmb" data-cm="today">${on?'take off today':'add to today'}</button><button type="button" class="cmb" data-cm="tmr">${tm?'not tomorrow':'tomorrow'}</button><button type="button" class="cmb" data-cm="focus">focus on it</button><button type="button" class="cmb" data-cm="edit">edit</button><button type="button" class="cmb" data-cm="arch">archive</button></div>
 <p class="cml">move to</p><div class="cmc">${COLS.filter(([k])=>k!==t.status&&k!=='done').map(([k,n])=>`<button type="button" class="cmb" data-cmv="${k}">${esc(n)}</button>`).join('')}</div>`);
 haptic();
 $('#dlg').querySelectorAll('[data-cm],[data-cmv]').forEach(x=>x.onclick=()=>{if(hold)return;const a=x.dataset.cm,v=x.dataset.cmv,tt=S.tasks.get(id),bb=S.boards.get(b.id)||b;close();if(!tt)return;
  if(v){tdMove(id,v);if(v==='done')haptic()}else if(a==='done'){tdMove(id,'done');haptic()}else if(a==='today'){const l=todayIds(bb);setToday(bb,on?l.filter(i=>i!==id):[...l,id]);toast(on?'off today':'added to today')}
  else if(a==='tmr')setTmr(tt,!tm);else if(a==='focus')focusOpen(id);else if(a==='edit')taskDlg(id);else if(a==='arch')archiveTask(tt)})}
function deleteTask(t){if(!t||S.ro)return;const was={...t};drop('t',t.id);toast(`deleted: ${t.title}`,()=>{if(!S.tasks.get(was.id))put('t',{...was,_imp:1})})}
function restoreTask(t){if(!t||S.ro)return;const {archivedAt,...y}=t;put('t',{...y,archived:false});toast(`back on the board: ${t.title}`)}
let AQ='';
function archiveDlg(){const b=cur();if(!b)return;const q=AQ.trim().toLowerCase();
 const all=allTasksOf(b.id).filter(isArch).sort((a,c)=>(c.archivedAt||c.doneAt||0)-(a.archivedAt||a.doneAt||0)),list=all.filter(t=>!q||[t.title,t.summary,(t.tags||[]).join(' ')].join(' ').toLowerCase().includes(q));
 const when=t=>(t.archived===true&&t.archivedAt?'archived '+fmtDate(new Date(t.archivedAt)):'done '+(t.doneAt?fmtDate(new Date(t.doneAt)):'')+', archived after 7 days')+(took(t)?' · '+took(t):'');
 open(`<div class="row"><h2>archive</h2><span class="n">${all.length}</span><span class="sp"></span></div>
 <div class="sw arcs"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="aq" type="search" placeholder="search the archive" aria-label="search the archive" value="${esc(AQ)}"></div>
 <p class="tlx">nothing here is deleted. done cards move here 7 days after they are done. hover a card and press a to archive it by hand.</p>
 ${list.length?`<ul class="ibl">${list.map(t=>`<li><div><div class="ibt">${esc(t.title)}</div><div class="tlx">${CN[t.status]||esc(t.status)} · ${when(t)}</div></div><button type="button" data-rs="${esc(t.id)}">restore</button></li>`).join('')}</ul>`:`<p class="tdempty">${all.length?'no archived cards match.':'the archive is empty.'}</p>`}
 ${bar('',xBtn('ax'))}`);
 $('#ax').onclick=close;
 const qi=$('#aq');qi.oninput=()=>{AQ=qi.value;const pos=qi.selectionStart;archiveDlg();const n=$('#aq');n.focus();n.setSelectionRange(pos,pos)};
 $('#dlg').querySelectorAll('[data-rs]').forEach(x=>x.onclick=()=>{restoreTask(S.tasks.get(x.dataset.rs));archiveDlg()});
}
let hovId=null,hovAt=0,focAt=0;
/* the card a key acts on: the one under the mouse, or the one you reached with the keyboard, whichever came last.
   a card that only has focus from a mouse click (like after closing its popup) doesn't count */
document.addEventListener('focusin',e=>{if(e.target.closest&&e.target.closest('.card'))focAt=Date.now()});
function actCard(){const a=document.activeElement,f=a&&a.closest&&a.closest('.card'),k=f&&a.matches(':focus-visible')?(f.dataset.id||f.dataset.tdid):null;return hovId&&(!k||hovAt>=focAt)?hovId:k}
$('#wrap').addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const c=e.target.closest('.card');const id=c?(c.dataset.id||c.dataset.tdid):null;if(id!==hovId){hovId=id;hovAt=Date.now()}});
$('#wrap').addEventListener('pointerleave',()=>{hovId=null});
document.addEventListener('keydown',e=>{if(e.key!=='D'||!e.shiftKey||e.metaKey||e.ctrlKey||e.altKey||D||!$('#dlg').hidden||!$('#focus').hidden||!$('#philo').hidden||CP.on||e.target.closest('input,textarea,select,[contenteditable]'))return;
 const id=actCard(),t=id&&S.tasks.get(id);if(!t)return;e.preventDefault();hovId=null;deleteTask(t)});
/* d on a hovered or focused card: move it to done, with undo */
document.addEventListener('keydown',e=>{if(e.key!=='d'||e.shiftKey||e.metaKey||e.ctrlKey||e.altKey||e.repeat||D||!$('#dlg').hidden||!$('#focus').hidden||!$('#philo').hidden||CP.on||e.target.closest('input,textarea,select,[contenteditable]'))return;
 const id=actCard(),t=id&&S.tasks.get(id);if(!t||t.status==='done')return;if(S.ro){toast('this board is read only');return}e.preventDefault();moveTo(t,'done')});
document.addEventListener('keydown',e=>{if((e.key!=='a'&&e.key!=='A')||e.metaKey||e.ctrlKey||e.altKey||D||!$('#dlg').hidden||!$('#focus').hidden||e.target.closest('input,textarea,select,[contenteditable]'))return;
 const id=actCard(),t=id&&S.tasks.get(id);if(!t)return;e.preventDefault();hovId=null;archiveTask(t)});
/* c on a hovered or focused card: copy its id, to point an AI at it or paste it in another card. ctrl+c and cmd+c stay a normal copy */
async function copyId(t){try{await navigator.clipboard.writeText(t.id);toast(`card id copied: ${t.id} (${noOb(t.title)||t.title})`)}catch(e){
 if(!$('#dlg').hidden){toast('copy was blocked. the card id is '+t.id);return}
 open(`<h2>card id</h2><p class="sm">copy was blocked. the id is selected, press ${MAC?'⌘':'ctrl'}+c to copy it.</p><input id="cidv" readonly aria-label="card id" value="${esc(t.id)}">${bar('',xBtn('cidx'))}`);$('#cidx').onclick=close;$('#cidv').select()}}
document.addEventListener('keydown',e=>{if((e.key!=='c'&&e.key!=='C')||e.shiftKey||e.metaKey||e.ctrlKey||e.altKey||e.repeat||D||!$('#dlg').hidden||!$('#focus').hidden||!$('#philo').hidden||CP.on||e.target.closest('input,textarea,select,[contenteditable]'))return;
 const id=actCard(),t=id&&S.tasks.get(id);if(!t)return;e.preventDefault();copyId(t)});
/* e on a hovered or focused card: open it to edit */
document.addEventListener('keydown',e=>{if((e.key!=='e'&&e.key!=='E')||e.shiftKey||e.metaKey||e.ctrlKey||e.altKey||e.repeat||D||!$('#dlg').hidden||!$('#focus').hidden||!$('#philo').hidden||CP.on||e.target.closest('input,textarea,select,[contenteditable]'))return;
 const id=actCard(),t=id&&S.tasks.get(id);if(!t)return;e.preventDefault();taskDlg(id)});
/* tag colors and icons. icons: Lucide (lucide.dev), ISC license, a curated set bundled inline */
const TCOL=['red','orange','amber','yellow','lime','green','mint','teal','sky','blue','indigo','purple','plum','pink','brown','gray'];
const tagSt=(g,b)=>{b=b||cur();const m=b&&b.tagStyle&&typeof b.tagStyle==='object'&&Object.hasOwn(b.tagStyle,g)?b.tagStyle[g]:null;return m&&typeof m==='object'?m:{}};
const ico=n=>typeof n==='string'&&Object.hasOwn(LUCIDE,n)?`<svg class="tic" viewBox="0 0 24 24" aria-hidden="true">${LUCIDE[n]}</svg>`:'';
/* tag suggestions: your tags, most used first */
function tagCounts(bid){const m=new Map();allTasksOf(bid).forEach(t=>(t.tags||[]).forEach(g=>m.set(g,(m.get(g)||0)+1)));return m}
function tagSugg(bid,q,skip){const m=tagCounts(bid),k=String(q||'').trim().toLowerCase();return[...m.keys()].filter(g=>!(skip||[]).includes(g)&&(!k||g.includes(k))).sort((a,c)=>(k?(c.startsWith(k)-a.startsWith(k)):0)||m.get(c)-m.get(a)||a.localeCompare(c)).slice(0,8)}
/* all tasks, most urgent first: overdue, due soon, high priority, on today, in progress */
let ALF='all',ALQ='';
function urg(t){const d=pd(t.due),n=d?ddiff(d,today0()):null;let s=0;if(n!==null){if(n<0)s+=100;else if(n===0)s+=60;else if(n<=2)s+=40;else if(n<=7)s+=20}s+=t.high?50:isMed(t)?25:isLow(t)?-10:0;if(TDS.has(t.id))s+=15;if(t.status==='progress')s+=10;if(t.status==='blocked')s-=20;if(t.status==='backlog')s-=5;if(isLater(t))s-=1000;return s}
function allDlg(keepFocus){const b=cur();if(!b)return;TDS=new Set(todayIds(b));const q=ALQ.trim().toLowerCase(),t0=today0(),wk=addD(t0,7);
 let l=tasksOf(b.id).filter(t=>t.status!=='done');
 if(ALF==='overdue')l=l.filter(isOD);else if(ALF==='week')l=l.filter(t=>{const d=pd(t.due);return d&&d<wk});else if(ALF==='high')l=l.filter(t=>t.high||isMed(t));
 if(q)l=l.filter(t=>[t.title,t.summary,t.next,t.goal,(t.tags||[]).join(' ')].join(' ').toLowerCase().includes(q));
 l.sort((a,c)=>urg(c)-urg(a)||(pd(a.due)?+pd(a.due):9e15)-(pd(c.due)?+pd(c.due):9e15)||COLS.findIndex(x=>x[0]===a.status)-COLS.findIndex(x=>x[0]===c.status)||(a.rank||0)-(c.rank||0));
 const F2=[['all','all'],['overdue','overdue'],['week','due this week'],['high','high and medium']];
 open(`<div class="row"><h2>all tasks</h2><span class="n">${l.length}</span><span class="sp"></span></div>
 <p class="tlx">most urgent first: overdue, due soon, high priority, on today, in progress.</p>
 <div class="alsw"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="alq" type="search" placeholder="search all tasks" aria-label="search all tasks" value="${esc(ALQ)}"></div>
 <div class="alf" role="group" aria-label="show">${F2.map(([k,n])=>`<button type="button" data-alf="${k}" aria-pressed="${ALF===k}">${n}</button>`).join('')}</div>
 ${l.length?`<ol class="all">${l.slice(0,300).map(t=>{const od=isOD(t);return `<li><button type="button" class="alt" data-alo="${esc(t.id)}"><b>${esc(noOb(t.title)||t.title)}</b><span class="meta">${t.high?'<span class="pill hb">high</span>':isMed(t)?'<span class="pill mdb">medium</span>':''}${isLater(t)?'<span class="pill ltr">later</span>':''}<span class="pill st st-${esc(t.status)}">${CN[t.status]||esc(t.status)}</span>${pd(t.due)?`<span class="pill due${od?' od':''}">${od?'overdue':'due'} ${fmtD(t.due)}</span>`:''}</span></button><button type="button" class="qb altd${TDS.has(t.id)?' on':''}" data-altd="${esc(t.id)}" aria-pressed="${TDS.has(t.id)}">${TDS.has(t.id)?'on today':'+ today'}</button></li>`}).join('')}</ol>`:`<p class="tdempty">${q||ALF!=='all'?'nothing matches.':'no open tasks. nice.'}</p>`}
 ${bar('',xBtn('alx'))}`);
 $('#alx').onclick=close;const qi=$('#alq');qi.oninput=()=>{ALQ=qi.value;const p=qi.selectionStart;allDlg(true);const n=$('#alq');n.focus();n.setSelectionRange(p,p)};if(keepFocus)qi.focus();
 $('#dlg').querySelectorAll('[data-alf]').forEach(x=>x.onclick=()=>{ALF=x.dataset.alf;allDlg()});
 $('#dlg').querySelectorAll('[data-alo]').forEach(x=>x.onclick=()=>{close();taskDlg(x.dataset.alo)});
 $('#dlg').querySelectorAll('[data-altd]').forEach(x=>x.onclick=()=>{const bb=S.boards.get(b.id)||b,id=x.dataset.altd,ids=todayIds(bb);setToday(bb,ids.includes(id)?ids.filter(i=>i!==id):[...ids,id]);const st=$('#dlg .box').scrollTop;allDlg();$('#dlg .box').scrollTop=st})}
function tagPill(g,b){const m=tagSt(g,b),c=TCOL.includes(m.c)?m.c:'';return `<span class="pill tg${c?' tc-'+c:''}" data-tag="${esc(g)}" title="${m.d?esc(m.d)+' · click to style':'click to change color and icon'}">${ico(m.i)}${esc(g)}</span>`}
function setTagSt(g,patch){const b=cur();if(!b||S.ro||/^(__proto__|constructor|prototype)$/.test(g))return;const ts={...(b.tagStyle&&typeof b.tagStyle==='object'?b.tagStyle:{})},m={...(ts[g]||{}),...patch};
 Object.keys(m).forEach(k=>{if(!m[k])delete m[k]});if(Object.keys(m).length)ts[g]=m;else delete ts[g];put('b',{...b,tagStyle:ts})}
let TGQ='',TGP=null,TGONLY=null;
function tagsOpen(g){TGONLY=g||null;TGP=g||null;TGQ='';tagsDlg()}
function tagsDlg(){const b=cur();if(!b)return;const all=[...new Set(allTasksOf(b.id).flatMap(t=>t.tags||[]))].sort(),tags=TGONLY&&all.includes(TGONLY)?[TGONLY]:all;
 const q=TGQ.trim().toLowerCase(),names=Object.keys(LUCIDE).filter(n=>!q||n.includes(q)||q.split(/\s+/).every(w=>(n+' '+(LUCKW[n]||'')).split(/[ -]/).some(k=>k.startsWith(w)))).sort((x,y)=>q?(y.includes(q)-x.includes(q)):0);
 open(`<div class="row"><h2>${TGONLY&&tags.length===1?'tag: '+esc(TGONLY):'tags'}</h2>${TGONLY&&tags.length===1?'':`<span class="n">${tags.length}</span>`}${TGONLY&&all.length>1?'<span class="sp"></span><button type="button" class="lnk" id="tgall">all tags</button>':''}</div>
 <p class="tlx">add a short note, pick a color and an icon${TGONLY?'':' for each tag'}. tip: click any tag on a card to style it. icons are from lucide, an open source set.</p>
 ${tags.length?`<ul class="tgl">${tags.map(g=>{const m=tagSt(g,b);return `<li data-tg="${esc(g)}"><div class="tgh">${tagPill(g,b)}<span class="sp"></span><button type="button" class="tib" data-tip="${esc(g)}" aria-expanded="${TGP===g}">${m.i?ico(m.i)+' change icon':'add icon'}</button></div>
  <input class="tgd" data-tgd="${esc(g)}" maxlength="120" placeholder="what ${esc(g)} means, like: servers, networking" aria-label="note for ${esc(g)}" value="${esc(m.d||'')}">
  <div class="sws" role="group" aria-label="color for ${esc(g)}"><button type="button" class="sw0${!m.c?' on':''}" data-col="" aria-label="no color" title="no color"></button>${TCOL.map(c=>`<button type="button" class="swc tc-${c}${m.c===c?' on':''}" data-col="${c}" aria-label="${c}" title="${c}"></button>`).join('')}</div>
  ${TGP===g?`<div class="ipk"><input type="search" id="tgq" placeholder="search ${Object.keys(LUCIDE).length} icons, like money or music" aria-label="search icons" value="${esc(TGQ)}"><div class="igr"><button type="button" data-ic="" class="${!m.i?'on':''}" title="no icon" aria-label="no icon">none</button>${names.map(n=>`<button type="button" data-ic="${n}" class="${m.i===n?'on':''}" aria-label="${n}" title="${n.replace(/-/g,' ')}">${ico(n)}</button>`).join('')}${q&&!names.length?'<p class="tlx">no icon for that. try another word.</p>':''}</div></div>`:''}</li>`}).join('')}</ul>`:'<p class="tdempty">no tags yet. add tags in a task, then style them here.</p>'}
 ${bar('',xBtn('tgx'))}`);
 $('#tgx').onclick=()=>{TGP=null;TGONLY=null;close()};{const a=$('#tgall');if(a)a.onclick=()=>{TGONLY=null;TGP=null;tagsDlg()}}
 $('#dlg').querySelectorAll('[data-tg]').forEach(li=>{const g=li.dataset.tg;
  {const di=li.querySelector('[data-tgd]');di.onchange=()=>setTagSt(g,{d:di.value.trim().slice(0,120)})}
  li.querySelectorAll('[data-col]').forEach(x=>x.onclick=()=>{setTagSt(g,{c:x.dataset.col});tagsDlg();const f=$(`#dlg [data-tg="${CSS.escape(g)}"] [data-col="${x.dataset.col}"]`);f&&f.focus()});
  li.querySelector('[data-tip]').onclick=()=>{TGP=TGP===g?null:g;TGQ='';tagsDlg();const f=$('#tgq')||$(`#dlg [data-tip="${CSS.escape(g)}"]`);f&&f.focus()};
  li.querySelectorAll('[data-ic]').forEach(x=>x.onclick=()=>{setTagSt(g,{i:x.dataset.ic});TGP=null;tagsDlg();const f=$(`#dlg [data-tip="${CSS.escape(g)}"]`);f&&f.focus()})});
 const qi=$('#tgq');if(qi)qi.oninput=()=>{TGQ=qi.value;const pos=qi.selectionStart;tagsDlg();const n=$('#tgq');n.focus();n.setSelectionRange(pos,pos)};
}
/* themed tooltips: any element with a title shows it here instead of the browser's own */
let ttT=null,ttEl=null;
function ttShow(el,now){if(matchMedia('(hover: none)').matches)return;const raw=el.getAttribute('title');if(raw!==null){el.dataset.tt=raw;el.removeAttribute('title')}const txt=el.dataset.tt;if(!txt)return;
 clearTimeout(ttT);ttT=setTimeout(()=>{if(!el.isConnected)return;ttEl=el;const t=$('#tt'),m=/^(.*?)\s*\((?:press )?([^)]+)\)\s*$/.exec(txt);
  t.innerHTML=m&&m[2].length<=8?`${esc(m[1])} <kbd>${esc(m[2])}</kbd>`:esc(txt.replace(/\S{180,}/g,s=>s.slice(0,170)+'…'));t.hidden=false;/* an address breaks over lines, a very long one is cut */
  const r=el.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight;let x=Math.min(innerWidth-w-6,Math.max(6,r.left+r.width/2-w/2)),y=r.bottom+8;if(y+h>innerHeight-6)y=Math.max(6,r.top-h-8);t.style.left=x+'px';t.style.top=y+'px'},now?0:el.classList.contains('card')?700:350)}
function ttHide(){clearTimeout(ttT);ttEl=null;$('#tt').hidden=true}
document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse'||D)return;const el=e.target.closest('[title],[data-tt]');if(!el||el.classList.contains('dot')){if(ttEl&&!e.target.closest('#tt'))ttHide();return}if(el!==ttEl)ttShow(el,false)});
document.addEventListener('pointerout',e=>{const el=e.target.closest('[data-tt]');if(el&&!el.contains(e.relatedTarget))ttHide()});
document.addEventListener('focusin',e=>{const el=e.target.closest&&e.target.closest('[title],[data-tt]');if(el&&!el.classList.contains('dot')&&!el.classList.contains('card')&&e.target.matches(':focus-visible'))ttShow(el,true);else ttHide()});
document.addEventListener('pointerdown',ttHide,true);document.addEventListener('keydown',e=>{if(e.key==='Escape')ttHide()},true);addEventListener('scroll',ttHide,{passive:true,capture:true});
let lastW=0,rzT=null;
addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{const w=main.clientWidth;if(D||Math.abs(w-lastW)<40)return;lastW=w;render()},150)});

/* side panels that fold (working with AI, hotkeys): remember open or closed. closed by default */
document.querySelectorAll('#side details.pfold').forEach(d=>{const k='wa-fold-'+d.dataset.fold;d.open=ls.get(k)==='1';d.addEventListener('toggle',()=>ls.set(k,d.open?'1':''))});
