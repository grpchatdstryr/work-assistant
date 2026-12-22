/* work assistant: dialogs, markdown, the card editor, export and import */
/* dialogs */
const TOUCH=()=>matchMedia('(hover: none) and (pointer: coarse)').matches;
/* every popup gets the same X, top right, in its title row */
const XSVG='<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>';
function addX(box){if([...box.querySelectorAll('button')].some(b=>b.innerHTML.includes('M6 6l12 12')))return;const h=box.querySelector('h2');if(!h)return;
 const x=document.createElement('button');x.type='button';x.className='ib dlgx';x.setAttribute('aria-label','close');x.title='close (esc)';x.innerHTML=XSVG;x.onclick=()=>tryClose();
 const pr=h.parentElement;if(pr!==box&&pr.classList.contains('row')){pr.appendChild(x);return}
 const r=document.createElement('div');r.className='row';h.replaceWith(r);const sp=document.createElement('span');sp.className='sp';r.append(h,sp,x)}
/* unsaved changes: X, esc and tapping outside ask first. save and other buttons call close() directly. */
let DIRTY=null,RESNAP=null;
function tryClose(){const box=$('#dlg .box');const om=box&&box.querySelector('.edmenu:not([hidden])');if(om){edMenu(om,false);om.previousElementSibling.focus();return}if(box&&box.querySelector('.dsc')){box.querySelector('.dsc').remove();return}if(DIRTY&&box&&DIRTY()){discardAsk(box);return}close()}
function discardAsk(box){const w=document.createElement('div');w.className='dsc';w.setAttribute('role','alertdialog');w.setAttribute('aria-label','discard changes?');
 w.innerHTML='<b>discard changes?</b><span class="sp"></span><button type="button" data-dsc="keep">keep editing</button><button type="button" class="del" data-dsc="go">discard</button>';
 box.appendChild(w);w.querySelector('[data-dsc=keep]').onclick=()=>w.remove();w.querySelector('[data-dsc=go]').onclick=()=>close();w.querySelector('[data-dsc=keep]').focus();w.scrollIntoView({block:'nearest'})}
/* text boxes: spell check in writing boxes, never autofill (contacts, passwords) */
const PROSE=new Set(['t-title','t-summary','t-why','t-next','t-blockers','blk-in','bdi','qa-in']);
function fieldPrep(root){root.querySelectorAll('input:not([type]),input[type=text],input[type=search],textarea').forEach(i=>{i.setAttribute('autocomplete','off');i.setAttribute('data-1p-ignore','');i.setAttribute('data-lpignore','true');i.setAttribute('data-bwignore','true');i.setAttribute('data-form-type','other');
 const prose=i.tagName==='TEXTAREA'||PROSE.has(i.id);i.spellcheck=prose;i.setAttribute('autocorrect',prose&&i.id!=='qa-in'?'on':'off')})}
/* every text box the app makes, now or later (search, park, rename, next step...), gets the same "no autofill" marks,
   so password managers like bitwarden don't pop up over it */
fieldPrep(document);
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches&&n.matches('input,textarea'))fieldPrep(n.parentElement||n);else if(n.querySelector&&n.querySelector('input,textarea'))fieldPrep(n)}}).observe(document.documentElement,{childList:true,subtree:true});
/* phone: drag a popup down to close it, like a sheet. grab the top area any time, or anywhere once the popup is scrolled to the top.
   ios: claim the gesture on the first downward move and preventDefault (non-passive), or safari scrolls/rubber-bands the whole page instead.
   only the popup moves (transform); the backdrop fades with it; the page behind never moves (html.dlgo locks it). */
{let sd=null,tg=null;const dl=$('#dlg');
 const scr=(el,box)=>{for(let n=el;n&&n!==box;n=n.parentElement){if(n.scrollHeight>n.clientHeight+1&&/(auto|scroll)/.test(getComputedStyle(n).overflowY))return n}return box&&box.scrollHeight>box.clientHeight+1?box:null};
 const reset=b=>{b.classList.remove('drag');b.style.transition='transform .34s cubic-bezier(.3,1.35,.5,1)';b.style.transform='';dl.style.removeProperty('--sdf')};
 dl.addEventListener('touchstart',e=>{sd=null;const t=e.touches[0],box=e.target.closest('.box');tg={y:t.clientY,el:e.target,box};if(!box||e.touches.length!==1||e.target.closest('input,textarea,select,[contenteditable],.dsc'))return;
  const head=t.clientY-box.getBoundingClientRect().top<88,sp=scr(e.target,box);if(!head&&((sp&&sp.scrollTop>0)||box.scrollTop>0))return;
  sd={box,head,x0:t.clientX,y0:t.clientY,ly:t.clientY,lt:e.timeStamp||Date.now(),v:0,dy:0,on:false}},{passive:true});
 dl.addEventListener('touchmove',e=>{const t=e.touches[0];
  if(sd){if(e.touches.length!==1){if(sd.on)reset(sd.box);sd=null}else{const dx=t.clientX-sd.x0,dy=t.clientY-sd.y0;
   if(!sd.on){if(dy<0||(Math.abs(dx)>6&&Math.abs(dx)>Math.abs(dy)))sd=null;else if(dy>0){sd.on=true;sd.box.style.transition='none';sd.box.classList.add('drag')}}
   if(sd&&sd.on){if(e.cancelable)e.preventDefault();const now=e.timeStamp||Date.now(),dt=Math.max(1,now-sd.lt);sd.v=sd.v*.4+((t.clientY-sd.ly)/dt)*.6;sd.ly=t.clientY;sd.lt=now;
    sd.dy=Math.max(0,dy);sd.box.style.transform=`translate3d(0,${sd.dy}px,0)`;dl.style.setProperty('--sdf',String(Math.max(0,1-sd.dy/(sd.box.offsetHeight*1.1))));return}}}
  /* not our gesture: never let the page behind scroll or bounce. allow scrolling inside the popup only where it can still scroll that way. */
  if(!tg||!e.cancelable||(tg.el&&tg.el.closest&&tg.el.closest('input,textarea,select,[contenteditable]')))return;
  const sp=tg.box?scr(tg.el,tg.box):null,dir=t.clientY-tg.y;tg.y=t.clientY;
  if(!sp||(dir>0&&sp.scrollTop<=0)||(dir<0&&sp.scrollTop+sp.clientHeight>=sp.scrollHeight-1))e.preventDefault()},{passive:false});
 const end=()=>{tg=null;if(!sd)return;const s=sd;sd=null;if(!s.on)return;const {box,dy,v}=s;
  if(dy>box.offsetHeight*.25||(v>.5&&dy>24)){noClickUntil=Date.now()+400;if(DIRTY&&DIRTY()){reset(box);tryClose();return}
   const ms=Math.round(Math.min(260,Math.max(140,(innerHeight-dy)/Math.max(v,1.6))));box.style.transition=`transform ${ms}ms cubic-bezier(.4,0,1,1)`;box.style.transform=`translate3d(0,${innerHeight}px,0)`;dl.style.setProperty('--sdf','0');
   setTimeout(()=>{if(box.isConnected)close()},ms)}
  else reset(box)};
 dl.addEventListener('touchend',end,{passive:true});dl.addEventListener('touchcancel',()=>{tg=null;if(sd&&sd.on)reset(sd.box);sd=null},{passive:true})}
function open(html){const d=$('#dlg'),fresh=d.hidden;DIRTY=null;RESNAP=null;d.innerHTML=`<div class="box" role="dialog" aria-modal="true">${html}</div>`;d.hidden=false;const box=d.querySelector('.box');addX(box);document.documentElement.classList.add('dlgo');if(fresh){d.classList.remove('fin');void d.offsetWidth;d.classList.add('fin');box.classList.add('bin')}
 fieldPrep(box);
 if(TOUCH()){document.activeElement&&document.activeElement.blur&&document.activeElement.blur();return}
 const f=d.querySelector('input,select,textarea,button:not(.dlgx)');f&&f.focus()}
let AFTER=null;/* runs once when the popup closes, like going back to the card you came from */
function close(){DIRTY=null;RESNAP=null;const af=AFTER;AFTER=null;const d=$('#dlg');d.hidden=true;d.innerHTML='';d.classList.remove('fin');d.style.removeProperty('--sdf');document.documentElement.classList.remove('dlgo');af&&af()}
$('#dlg').addEventListener('click',e=>{if(e.target.id==='dlg')tryClose()});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(D&&D.on){dragEnd(false);return}if(!$('#pop').hidden){hidePop();return}if(!$('#dlg').hidden){tryClose();return}if(!$('#focus').hidden)focusClose()});

function boardDlg(b){
 open(`<h2>${b?'rename board':'new board'}</h2><form id="bf" class="g2" style="grid-template-columns:1fr">
 <label>board name<input id="bn" required maxlength="80" value="${esc(b?b.name:'')}"></label>
 <label>description, shows at the top of the board (goal, key decisions, where things stand)<textarea id="bdesc" rows="4" maxlength="1500" placeholder="what this board is for, so you or an ai can pick it up fast">${esc(b&&b.desc||'')}</textarea></label>
 ${edFoot({del:!!b,delId:'bdel',delLabel:'delete board',xId:'bx',save:b?'save':'create'})}</form>`);
 $('#bx').onclick=close;
 $('#bf').onsubmit=e=>{e.preventDefault();const name=$('#bn').value.trim();if(!name)return;
  const desc=$('#bdesc').value.trim().slice(0,1500);if(b)put('b',{...(S.boards.get(b.id)||b),name,desc});else{const id=nid('b');S.cur=id;put('b',{id,name,desc,created:Date.now()})}close()};
 if(b)$('#bdel').onclick=()=>{const btn=$('#bdel');const n=allTasksOf(b.id).length;
  if(!btn.dataset.sure){btn.dataset.sure=1;btn.lastChild.textContent=`tap again: delete board and its ${n} tasks`;btn.classList.add('sure');return}
  close();allTasksOf(b.id).forEach(t=>drop('t',t.id));drop('b',b.id);S.cur=null;toast('board deleted')};
}
/* editor text boxes grow to fit their text, up to about 60% of the screen, then scroll */
function taGrow(el){if(!el||!el.isConnected)return;el.style.height='auto';const mx=Math.max(160,innerHeight*.6),h=el.scrollHeight+2;el.style.height=Math.min(h,mx)+'px';el.style.overflowY=h>mx?'auto':'hidden'}
document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('#dlg textarea[id]'))taGrow(e.target)});
/* markdown, simple: text stays plain; it shows formatted when you are not editing.
   everything is escaped first, only these come back: # headings, - lists, 1. lists, > quotes, - [ ] checkboxes, **bold**, *italic*, `code`, [text](https://link), bare links */
const MDTOK=/(`[^`\n]+`)|\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)<>"'`]+)\)|(obsidian:\/\/[^\s<>"'`]+)|(https?:\/\/[^\s<>"'`]+)/gi;
function mdInline(raw){let out='',last=0,m;MDTOK.lastIndex=0;const em=x=>esc(x).replace(/\*\*([^*\n]+?)\*\*/g,'<strong>$1</strong>').replace(/(^|[^\w*])\*(?!\s)([^*\n]+?)\*(?!\w)/g,'$1<em>$2</em>').replace(/(^|[^\w])_(?!\s)([^_\n]+?)_(?![\w])/g,'$1<em>$2</em>');
 while((m=MDTOK.exec(raw))){out+=em(raw.slice(last,m.index));last=MDTOK.lastIndex;
  if(m[1])out+=`<code>${esc(m[1].slice(1,-1))}</code>`;
  else if(m[2])out+=`<a class="lk mdl" href="${esc(m[3])}" target="_blank" rel="noopener noreferrer">${esc(m[2])}</a>`;
  else if(m[4])out+=`<a class="obc" href="${esc(m[4])}"><span>${esc(obName(m[4]))}</span></a>`;
  else out+=lnk(m[5])}
 return out+em(raw.slice(last))}
const MDCB=/^(\s*)[-*+] \[( |x|X)\] (.*)$/;
function mdHtml(src){const L=String(src||'').split('\n'),o=[];let list='';const end=()=>{if(list){o.push(`</${list}>`);list=''}};
 L.forEach((l,i)=>{let m;
  if(!l.trim()){end();return}
  if((m=/^(#{1,6})\s+(.*)$/.exec(l))){end();o.push(`<div class="mdh mdh${Math.min(3,m[1].length)}" data-sl="${i}">${mdInline(m[2])}</div>`);return}
  if((m=MDCB.exec(l))){if(list!=='ul'){end();o.push('<ul class="mdu">');list='ul'}const on=m[2]!==' ';o.push(`<li class="mdcb${on?' on':''}" data-sl="${i}"><input type="checkbox" data-ln="${i}" ${on?'checked':''} aria-label="${esc(m[3].slice(0,80))}"><span>${mdInline(m[3])}</span></li>`);return}
  if((m=/^\s*[-*+]\s+(.*)$/.exec(l))){if(list!=='ul'){end();o.push('<ul class="mdu">');list='ul'}o.push(`<li data-sl="${i}">${mdInline(m[1])}</li>`);return}
  if((m=/^\s*\d+[.)]\s+(.*)$/.exec(l))){if(list!=='ol'){end();o.push('<ol class="mdo">');list='ol'}o.push(`<li data-sl="${i}">${mdInline(m[1])}</li>`);return}
  end();if((m=/^>\s?(.*)$/.exec(l))){o.push(`<blockquote data-sl="${i}">${mdInline(m[1])}</blockquote>`);return}
  o.push(`<p data-sl="${i}">${mdInline(l)}</p>`)});
 end();return o.join('')}
const mdToggle=(src,ln)=>{const L=String(src||'').split('\n'),m=MDCB.exec(L[ln]||'');if(!m)return src;L[ln]=L[ln].replace(/\[( |x|X)\]/,m[2]===' '?'[x]':'[ ]');return L.join('\n')};
const mdProg=t=>{let a=0,d=0;[t.goal,t.done].forEach(x=>String(x||'').split('\n').forEach(l=>{const m=MDCB.exec(l);if(m){a++;if(m[2]!==' ')d++}}));return a?{a,d}:null};
/* clicking the formatted text: put the cursor where you clicked, and keep that line where it was on screen */
function mdVisToSrc(src,vis){const hid=new Array(src.length).fill(false);
 src.replace(/\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)<>"'`]+)\)/g,(m,t,u,o)=>{hid[o]=true;for(let k=o+1+t.length;k<o+m.length;k++)hid[k]=true;return m});
 src.replace(/\*\*|`/g,(m,o)=>{for(let k=o;k<o+m.length;k++)hid[k]=true;return m});
 let n=0;for(let k=0;k<src.length;k++){if(hid[k])continue;if(n===vis)return k;n++}return src.length}
function mdCaret(ta,v,e){const val=ta.value;if(!e)return val.length;const blk=e.target.closest&&e.target.closest('[data-sl]');if(!blk||!v.contains(blk))return val.length;
 const L=val.split('\n'),ln=Math.min(+blk.dataset.sl,L.length-1);let start=0;for(let i=0;i<ln;i++)start+=L[i].length+1;
 const line=L[ln]||'',pre=(/^(\s*(#{1,6}\s+|[-*+] \[[ xX]\] |[-*+]\s+|\d+[.)]\s+|>\s?))?/.exec(line)[0]||'').length,body=line.slice(pre);let off=body.length;
 let node=null,o=0;if(document.caretPositionFromPoint){const c=document.caretPositionFromPoint(e.clientX,e.clientY);if(c){node=c.offsetNode;o=c.offset}}else if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(e.clientX,e.clientY);if(r){node=r.startContainer;o=r.startOffset}}
 if(node&&blk.contains(node)){try{const r=document.createRange();r.selectNodeContents(blk);r.setEnd(node,o);off=mdVisToSrc(body,r.toString().length)}catch(x){}}
 return start+pre+Math.min(off,body.length)}
function caretY(ta,pos){const cs=getComputedStyle(ta),m=document.createElement('div');
 ['boxSizing','width','paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderStyle','fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','wordSpacing','tabSize'].forEach(k=>{m.style[k]=cs[k]});
 m.style.width=ta.clientWidth+parseFloat(cs.borderLeftWidth)+parseFloat(cs.borderRightWidth)+'px';
 Object.assign(m.style,{position:'absolute',visibility:'hidden',top:'0',left:'-9999px',whiteSpace:'pre-wrap',overflowWrap:'break-word',height:'auto'});
 m.textContent=ta.value.slice(0,pos);const sp=document.createElement('span');sp.textContent='\u200b';m.appendChild(sp);document.body.appendChild(m);const y=sp.offsetTop;m.remove();return y}
function mdEditAt(ta,v,e){const pos=mdCaret(ta,v,e),y0=e?e.clientY:null;v.hidden=true;ta.hidden=false;taGrow(ta);ta.focus({preventScroll:true});ta.setSelectionRange(pos,pos);
 const lh=parseFloat(getComputedStyle(ta).lineHeight)||20,cy=caretY(ta,pos),tr=ta.getBoundingClientRect();
 if(y0===null){if(ta.scrollHeight>ta.clientHeight)ta.scrollTop=Math.max(0,cy-ta.clientHeight+lh*2);ta.scrollIntoView({block:'nearest'});return}
 if(ta.scrollHeight>ta.clientHeight)ta.scrollTop=Math.max(0,cy-(y0-lh/2-tr.top));
 const box=ta.closest('.box'),now=ta.getBoundingClientRect().top+cy-ta.scrollTop,want=y0-lh/2;if(box&&Math.abs(now-want)>2)box.scrollTop+=now-want}
/* in the editor: goal, done when and review show formatted until you click in */
function mdWire(tid){['t-goal','t-done','t-review'].forEach(id=>{const ta=document.getElementById(id);if(!ta)return;const v=document.createElement('div');v.className='mdv';v.tabIndex=0;v.setAttribute('role','button');v.setAttribute('aria-label','formatted text, click to edit');ta.after(v);
  const show=()=>{if(!ta.value.trim()){v.hidden=true;ta.hidden=false;return}v.innerHTML=mdHtml(ta.value);v.hidden=false;ta.hidden=true};
  const edit=e=>mdEditAt(ta,v,e);
  v.addEventListener('click',e=>{if(e.target.closest('a'))return;const cb=e.target.closest('input[data-ln]');if(cb){ta.value=mdToggle(ta.value,+cb.dataset.ln);show();const field={'t-goal':'goal','t-done':'done','t-review':'review'}[id],t=tid&&S.tasks.get(tid);if(t&&!S.ro)put('t',{...t,[field]:ta.value});RESNAP&&RESNAP();return}e.preventDefault();edit(e)});
  v.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target===v){e.preventDefault();edit()}});
  ta.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==ta&&document.contains(ta))show()},80));show()})}
function taskDlg(id,pre){
 const b=cur();if(!b)return;
 const t=id?S.tasks.get(id):{title:(pre&&pre.title)||'',status:'backlog',owner:'Unassigned',due:'',summary:'',goal:'',done:'',next:'',blockers:'',review:'',from:'Lead',to:'Unassigned',tags:[],high:false,...((pre&&pre.t)||{})};
 if(!t)return;
 const sel=(i,v,opts)=>`<select id="${i}">${opts.map(o=>{const[k,l]=Array.isArray(o)?o:[o,o];return `<option value="${esc(k)}" ${k===v?'selected':''}>${esc(l)}</option>`}).join('')}</select>`;
 const ta=(i,l,v,r=3)=>`<label>${l}<textarea id="${i}" rows="${r}">${esc(v)}</textarea></label>`;
 open(`<h2>${id?'edit task':'new task'}</h2><form id="tf" class="edt">
 <label class="edtitle"><span class="flb">title</span><input id="t-title" required maxlength="160" placeholder="what needs doing" value="${esc(t.title)}"></label>
 <div class="edmeta"><label><span class="flb">status</span>${sel('t-status',t.status,COLS)}</label>
  <label><span class="flb">priority</span>${sel('t-pri',t.high?'high':isMed(t)?'med':isLow(t)?'low':'',[['','normal'],['high','high'],['med','medium'],['low','low']])}</label>
  <label><span class="flb">due</span><input id="t-due" type="date" value="${esc(validDue(t.due))}"></label>
  <label><span class="flb">plan</span>${sel('t-plan',(id&&TDS.has(id))||(!id&&pre&&pre.today)?'today':t&&isTmr(t)?'tmr':'',[['','not planned'],['today','today'],['tmr','tomorrow']])}</label>
  <label class="own-f"><span class="flb">owner</span>${sel('t-owner',t.owner,OWNERS)}</label></div>
 <label><span class="flb">summary <small>shows on the card</small></span><input id="t-summary" maxlength="160" placeholder="one line: what and why" value="${esc(t.summary)}"></label>
 <label><span class="flb">why it matters <small>optional, shows in the what i did report</small></span><input id="t-why" maxlength="200" placeholder="the result you want, like: floor 3 works without dropouts" value="${esc(t.why||'')}"></label>
 ${ta('t-goal','<span class="flb">goal / context</span>',t.goal)}
 <label><span class="flb">next step <small>one tiny first action</small></span><input id="t-next" maxlength="200" placeholder="like: open the file" value="${esc(t.next)}"></label>
 <label id="t-blk"${t.status==='blocked'||t.blockers?'':' hidden'}><span class="flb">blocked on <small>shows on the card</small></span><input id="t-blockers" placeholder="waiting on mike, need firewall access" maxlength="200" value="${esc(t.blockers)}"></label>
 <div class="g2 edtp"><div><label><span class="flb">tags <small>comma between</small></span><input id="t-tags" maxlength="200" value="${esc((t.tags||[]).join(', '))}"></label><div id="t-tgs" class="tgs" aria-label="your tags"></div></div>
  <div><label><span class="flb">people <small>comma between</small></span><input id="t-ppl" maxlength="300" placeholder="who is involved" value="${esc(pplOf(t).map(k=>pplName(k,b)).join(', '))}"></label><div id="t-pps" class="tgs" aria-label="your people"></div>${pplLinks(t,b)}</div></div>
 <details class="edx" id="t-x"${EDX()?' open':''}><summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>extra<span class="edxs" id="t-xs"></span></summary><div class="edxb">
 <div class="g2"><label><span class="flb">energy <small>what it takes</small></span>${(en=>sel('t-energy',en,[['','not set'],...ENGO.map(k=>[k,ENG[k][0]]),...(en&&!ENGO.includes(en)?[[en,en]]:[])]))(({medium:'med','super easy':'easy','super-easy':'easy'})[t.energy]||t.energy||'')}</label>
  <label class="edck"><input type="checkbox" id="t-stale" ${t.staleMark?'checked':''}><span>mark stale <small>park it, come back later</small></span></label></div>
 ${ta('t-done','<span class="flb">done when <small>what finished looks like</small></span>',t.done,2)}
 ${ta('t-review','<span class="flb">review <small>results, links, what was checked</small></span>',t.review,3)}
 <div class="g2 own-f"><label><span class="flb">handoff from</span>${sel('t-from',t.from,OWNERS)}</label><label><span class="flb">handoff to</span>${sel('t-to',t.to,OWNERS)}</label></div>
 ${id?`<p class="dts"><span>created ${esc(crTxt(t)||'not known')}</span><span>updated ${esc(okUp(t)?fmtFull(t.updated):'not known')}</span><span>due ${esc(pd(t.due)?fmtD(t.due)+', '+pd(t.due).getFullYear():'none')}</span><span>done ${esc(hasDone(t)?fmtFull(t.doneAt)+(took(t)?' ('+took(t)+')':''):'not yet')}</span>${FILES.has(id)?`<span class="fpath" title="this card's file in the data folder. point an AI at it.">file: data/${esc(FILES.get(id))}</span>`:''}</p>`:''}</div></details><p id="terr" class="sm" role="alert"></p>
 ${edFoot({del:!!id,arc:id?(isArch(t)?'restore':'archive'):'',copy:true})}</form>`);
 {const pr=$('#t-pri'),mark=()=>pr.dataset.v=pr.value;pr.addEventListener('change',mark);mark()}
 const read=()=>({title:$('#t-title').value.trim(),status:$('#t-status').value,owner:$('#t-owner').value,due:validDue($('#t-due').value),summary:$('#t-summary').value.trim(),why:$('#t-why').value.trim(),goal:$('#t-goal').value.trim(),done:$('#t-done').value.trim(),next:$('#t-next').value.trim(),blockers:$('#t-blockers').value.trim(),review:$('#t-review').value.trim(),from:$('#t-from').value,to:$('#t-to').value,tags:[...new Set($('#t-tags').value.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean))],high:$('#t-pri').value==='high',med:$('#t-pri').value==='med',low:$('#t-pri').value==='low',staleMark:$('#t-stale').checked,tmr:$('#t-plan').value==='tmr'?(isTmr(t)?t.tmr:tmrDay()):'',energy:$('#t-energy').value,people:[...new Set($('#t-ppl').value.split(',').map(s=>s.trim()).filter(Boolean))]});
 $('#tx').onclick=()=>tryClose();
 {const ti=$('#t-tags'),box=$('#t-tgs'),bid=b.id;const draw=()=>{const parts=ti.value.split(','),cur0=parts[parts.length-1].trim().toLowerCase(),have=parts.slice(0,-1).map(x=>x.trim().toLowerCase()).filter(Boolean),l=tagSugg(bid,cur0,have);
   box.innerHTML=l.map(g=>`<button type="button" class="tgo" data-tgpick="${esc(g)}">${esc(g)}</button>`).join('')+(cur0&&!tagCounts(bid).has(cur0)?`<span class="tgnew">new tag: ${esc(cur0)}</span>`:'')};
  ti.addEventListener('input',draw);ti.addEventListener('focus',draw);
  box.addEventListener('click',e=>{const x=e.target.closest('[data-tgpick]');if(!x)return;const parts=ti.value.split(',').map(v=>v.trim()).filter(Boolean);if(parts.length&&!tagCounts(bid).has(parts[parts.length-1].toLowerCase()))parts.pop();else if(ti.value.trim()&&!/,\s*$/.test(ti.value)&&parts.length&&!parts.slice(0,-1).includes(parts[parts.length-1])){const last=parts[parts.length-1].toLowerCase();if(x.dataset.tgpick.startsWith(last)&&last!==x.dataset.tgpick)parts.pop()}
   if(!parts.includes(x.dataset.tgpick))parts.push(x.dataset.tgpick);ti.value=parts.join(', ')+', ';draw();ti.focus()});
  draw()}{const snap=()=>JSON.stringify(read())+$('#t-plan').value;let s0=snap();DIRTY=()=>snap()!==s0;RESNAP=()=>{s0=snap()}}
 {const g=()=>document.querySelectorAll('#dlg textarea[id]').forEach(taGrow);g();requestAnimationFrame(g)}
 mdWire(id);
 {const x=$('#t-x'),xs=$('#t-xs'),sum=()=>{const f=[[$('#t-energy').value,'energy'],[$('#t-stale').checked,'stale'],[$('#t-done').value.trim(),'done when'],[$('#t-review').value.trim(),'review'],...(document.body.classList.contains('no-own')?[]:[[$('#t-from').value!=='Lead'||$('#t-to').value!=='Unassigned','handoff']])].filter(a=>a[0]).map(a=>a[1]);xs.textContent=f.length?f.join(' · '):''};
  sum();x.addEventListener('input',sum);x.addEventListener('change',sum);x.addEventListener('click',()=>setTimeout(sum,0));
  x.addEventListener('toggle',()=>{ls.set('wa-edx',x.open?'1':'');if(x.open)x.querySelectorAll('textarea[id]').forEach(taGrow)})}
 $('#t-status').addEventListener('change',()=>{const bl=$('#t-blk');if($('#t-status').value==='blocked'&&bl.hidden){bl.hidden=false;$('#t-blockers').focus()}});
 $('#tcopy').onclick=async()=>{const v=read();if(!v.title){$('#terr').textContent='add a title first.';return}
  const txt=handoff({...t,...v},b);try{await navigator.clipboard.writeText(txt);toast(document.body.classList.contains('no-own')||v.to==='Unassigned'?'copied. paste it in a chat, an email or an AI':'copied. paste it to '+v.to.toLowerCase())}catch(e){$('#terr').textContent='copy was blocked. select and copy this:';const p=document.createElement('textarea');p.rows=8;p.value=txt;$('#terr').after(p);p.select()}};
 pplField($('#t-ppl'),$('#t-pps'),b);
 $('#dlg').querySelectorAll('[data-popen]').forEach(x=>x.onclick=()=>{if(DIRTY&&DIRTY()){$('#terr').textContent='save the card first, then open the person.';return}personDlg(x.dataset.popen,b.id,id?()=>taskDlg(id):null)});
 $('#tf').onsubmit=e=>{e.preventDefault();const v=read();if(!v.title){$('#terr').textContent='add a title first.';return}v.people=pplIds(v.people,b);
  if(id){const moved=v.status!==t.status;NOBLK=true;put('t',{...t,...v,...(moved?{rank:rankAt(inCol(b.id,v.status),inCol(b.id,v.status).length)}:{})});NOBLK=false}
  const want=$('#t-plan').value==='today';let tid=id;
  if(!id){tid=nid('t');const cs=inCol(b.id,v.status);put('t',{id:tid,board:b.id,...v,rank:rankAt(cs,0)});if(pre&&pre.inbox){const bb=S.boards.get(b.id)||b;inboxSet(bb,inboxOf(bb).filter(x=>x.id!==pre.inbox))}}
  const l=todayIds(S.boards.get(b.id)||b);if(want!==l.includes(tid))setToday(b,want?[...l,tid]:l.filter(x=>x!==tid));close()};
 if(id)$('#tarc').onclick=()=>{close();isArch(t)?restoreTask(t):archiveTask(t)};
 if(id)$('#tdel').onclick=()=>{const x=$('#tdel');if(!x.dataset.sure){x.dataset.sure=1;x.lastChild.textContent='tap again to delete';x.classList.add('sure');return}close();drop('t',id);toast('task deleted')};
}
/* the row of buttons at the bottom of an editor: quiet ones on the left, cancel and save on the right */
const EDX=()=>ls.get('wa-edx')==='1';
const SVGD='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>';
const SVGA='<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/></svg>';
const SVGC='<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
const SVGM='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>';
/* the bottom of every editor: one "..." menu (copy, archive, delete) on the left, cancel and save on the right */
function edFoot(o){const items=[o.copy?`<button type="button" id="tcopy" role="menuitem" title="copy this card as plain text, to paste in a chat, an email or an AI">${SVGC}<span>copy as text</span></button>`:'',
  o.arc?`<button type="button" id="tarc" role="menuitem" title="${o.arc==='archive'?'hide it from the board, keep it':'put it back on the board'}">${SVGA}<span>${o.arc}</span></button>`:'',
  o.del?`<button type="button" id="${o.delId||'tdel'}" role="menuitem" class="del" title="delete">${SVGD}<span>${o.delLabel||'delete'}</span></button>`:''].filter(Boolean);
 return `<div class="edf">${items.length?`<div class="edmore"><button type="button" class="fb edmb" aria-haspopup="menu" aria-expanded="false" aria-label="more actions" title="more: ${items.length>1?'copy, archive, delete':'delete'}">${SVGM}</button><div class="edmenu" role="menu" hidden>${items.join('')}</div></div>`:''}
 <div class="edp"><button type="button" id="${o.xId||'tx'}" class="fb">cancel</button><button class="go fb" aria-keyshortcuts="${typeof MAC!=='undefined'&&MAC?'Meta+Enter':'Control+Enter'}"${o.ro?' disabled':''} title="save (${typeof MAC!=='undefined'&&MAC?'⌘':'ctrl'} + enter)">${o.save||'save'}</button></div></div>`}
const edMenu=(m,on)=>{if(!m)return;m.hidden=!on;const b=m.previousElementSibling;b&&b.setAttribute('aria-expanded',String(on))};
document.addEventListener('click',e=>{const b=e.target.closest('.edmb');document.querySelectorAll('.edmenu:not([hidden])').forEach(m=>{if(m!==(b&&b.nextElementSibling)&&!(e.target.closest('.edmenu')===m&&e.target.closest('.del')))edMenu(m,false)});
 if(b){const m=b.nextElementSibling;edMenu(m,m.hidden);if(!m.hidden){const f=m.querySelector('button');f&&f.focus()}}});
/* ctrl/cmd + enter saves the open popup, from any box in it */
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||!(e.metaKey||e.ctrlKey)||e.altKey||e.shiftKey)return;const d=$('#dlg');if(!d||d.hidden)return;const f=d.querySelector('form');if(!f)return;const sb=f.querySelector('button.go:not([type=button])');if(sb&&sb.disabled)return;e.preventDefault();f.requestSubmit()});
/* the people on a card, as buttons: open one to read or add notes about them */
function pplLinks(t,b){const l=pplOf(t).map(k=>pplGet(k,b)).filter(Boolean);return l.length?`<div class="tgs ppls" aria-label="open a person">${l.map(p=>`<button type="button" class="pill ppl pplo" data-popen="${esc(p.id)}" title="${esc(p.role?p.role+' · ':'')}open ${esc(p.name||p.id)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>${esc(p.name||p.id)}</button>`).join('')}</div>`:''}
function handoff(t,b){
 const own=!document.body.classList.contains('no-own');
 const L=[`card: ${t.title}`,...(own?[`from: ${t.from} → to: ${t.to}`]:[]),...(t.why?[`why: ${t.why}`]:[]),`board: ${b.name} · status: ${CN[t.status]}${t.high?' · HIGH PRIORITY':isMed(t)?' · medium priority':''}${own?' · owner: '+t.owner:''}${validDue(t.due)?' · due: '+t.due:''}`,''];
 [['goal / context',t.goal],['done when',t.done],['next action',t.next],['blockers',t.blockers||'none'],['review details',t.review]].forEach(([k,v])=>{if(v){L.push(k+':',v,'')}});
 if((t.tags||[]).length)L.push('tags: '+t.tags.join(', '));
 if(pplOf(t).length)L.push('people: '+pplOf(t).map(k=>{const p=pplGet(k,b);return pplName(k,b)+(p&&p.role?' ('+p.role+')':'')}).join(', '));
 L.push('','please reply with what you did, what is left, and anything blocking.');
 return L.join('\n').replace(/\n{3,}/g,'\n\n').trim();
}

/* export / import */
$('#exp').onclick=async()=>{const b=cur();if(!b)return;
 const ord=COLS.flatMap(([c])=>allTasksOf(b.id).filter(t=>stOf(t)===c).sort((a,x)=>(a.rank||0)-(x.rank||0)));
 const data=JSON.stringify({app:'work-assistant',version:1,exported:new Date().toString(),board:{name:b.name,...(b.theme?{theme:b.theme}:{}),...(b.desc?{desc:b.desc}:{})},tasks:ord.map(({id,board,...t})=>t),today:todayIds(b).map(id=>ord.findIndex(x=>x.id===id)).filter(i=>i>=0),inbox:inboxOf(b).map(({text,at})=>({text,at})),people:pplAll(b).map(({id,name,role,notes})=>({id,name,role,notes})),park:parkOf(b).map(({text,at})=>({text,at})),tagStyle:b.tagStyle&&typeof b.tagStyle==='object'?b.tagStyle:{}},null,2);
 const fn=b.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.json';
 if(dl){try{await dl.save({filename:fn,data});toast(DESK?'export saved in your folder: exports/'+fn:'export saved');return}catch(e){}}
 else{try{const u=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=fn;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('export saved as '+fn);return}catch(e){}}
 try{await navigator.clipboard.writeText(data);toast('export copied to clipboard (save it as '+fn+')')}catch(e){open(`<h2>export</h2><p class="sm">copy this and save it as ${esc(fn)}.</p><textarea rows="12">${esc(data)}</textarea><div class="row"><span class="sp"></span><button type="button" id="ex">close</button></div>`);$('#ex').onclick=close}};
$('#imp').onclick=()=>{if(!cur()){toast('create a board first');return}$('#impf').value='';$('#impf').click()};
$('#impf').onchange=async e=>{const f=e.target.files[0];if(!f)return;let d;
 if(f.size>5e6){open(`<h2>import failed</h2><p class="note err">that file is over 5 mb. split it into smaller files.</p><div class="row"><span class="sp"></span><button id="ix" type="button">close</button></div>`);$('#ix').onclick=close;return}
 try{d=JSON.parse(await f.text())}catch(x){open(`<h2>import failed</h2><p class="note err">that file is not valid json.</p><div class="row"><span class="sp"></span><button id="ix" type="button">close</button></div>`);$('#ix').onclick=close;return}
 const list=parseImport(d);const b=cur();
 if(!list.length){open(`<h2>import failed</h2><p class="note err">no tasks found in that file.</p><div class="row"><span class="sp"></span><button id="ix" type="button">close</button></div>`);$('#ix').onclick=close;return}
 const have=tasksOf(b.id).length;
 open(`<h2>import into "${esc(b.name)}"?</h2><p>found ${list.length} tasks in ${esc(f.name)}. this board has ${have} now.</p>
 <p class="sm">add keeps every current task. replace deletes the ${have} current tasks first, so export a backup before you use it.</p>
 <div class="row"><button type="button" id="irep" class="del" ${have?'':'hidden'}>replace</button><span class="sp"></span><button type="button" id="ix">cancel</button><button type="button" id="iadd" class="go">add ${list.length} tasks</button></div>`);
 $('#ix').onclick=close;
 const run=async rep=>{close();if(rep)for(const t of allTasksOf(b.id))await drop('t',t.id);
  /* people in the file: match by id or name, add the ones you don't have yet */
  const pmap={};(Array.isArray(d.people)?d.people.slice(0,500):[]).forEach(x=>{if(!x||typeof x!=='object'||typeof x.name!=='string'||!x.name.trim())return;const have=pplGet(x.id,b)||pplGet(x.name,b);if(have){pmap[x.id]=have.id;return}const np={id:pplNewId(x.name,b),name:x.name.trim().slice(0,80),role:typeof x.role==='string'?x.role.slice(0,160):'',notes:typeof x.notes==='string'?x.notes.slice(0,4000):''};pplPut(b,np);pmap[x.id]=np.id});
  list.forEach(t=>{t.people=pplIds(t.people.map(k=>pmap[k]||k),b)});
  const byRaw={};for(const {_i,...t} of list){const cs=inCol(b.id,t.status),nidv=nid('t');byRaw[_i]=nidv;await put('t',{...t,_imp:1,id:nidv,board:b.id,rank:rankAt(cs,cs.length)})}
  const ti=Array.isArray(d.today)?d.today.filter(i=>Number.isInteger(i)&&byRaw[i]).map(i=>byRaw[i]):[];
  if(ti.length||rep){const bb=S.boards.get(b.id)||b;setToday(bb,[...(rep?[]:todayIds(bb)),...ti])}
  const inb=Array.isArray(d.inbox)?d.inbox.slice(0,500).filter(x=>x&&typeof x.text==='string'&&x.text.trim()).map(x=>({id:nid('i'),text:x.text.slice(0,300),at:Number.isFinite(x.at)?x.at:Date.now()})):[];
  if(d.tagStyle&&typeof d.tagStyle==='object'){const ts={};for(const [g,m] of Object.entries(d.tagStyle)){if(!m||typeof m!=='object'||/^(__proto__|constructor|prototype)$/.test(g))continue;const x={};if(TCOL.includes(m.c))x.c=m.c;if(typeof m.i==='string'&&Object.hasOwn(LUCIDE,m.i))x.i=m.i;if(typeof m.d==='string'&&m.d.trim())x.d=m.d.trim().slice(0,120);if(Object.keys(x).length)ts[String(g).toLowerCase().slice(0,40)]=x}
   if(Object.keys(ts).length){const bb=S.boards.get(b.id)||b;await put('b',{...bb,tagStyle:{...(bb.tagStyle||{}),...ts}})}}
  {const th=d.board&&typeof d.board.theme==='string'&&Object.hasOwn(THEMES,d.board.theme)?d.board.theme:'';const bb=S.boards.get(b.id)||b;if(th&&!bb.theme)await put('b',{...bb,theme:th})}
  {const ds=d.board&&typeof d.board.desc==='string'?d.board.desc.slice(0,1500):'';const bb=S.boards.get(b.id)||b;if(ds&&!bb.desc)await put('b',{...bb,desc:ds})}
  const pkin=Array.isArray(d.park)?d.park.slice(0,500).filter(x=>x&&typeof x.text==='string'&&x.text.trim()).map(x=>({id:nid('k'),text:x.text.slice(0,300),at:Number.isFinite(x.at)?x.at:Date.now()})):[];
  if(pkin.length){const bb=S.boards.get(b.id)||b;await put('b',{...bb,park:[...parkOf(bb),...pkin].slice(-500)})}
  if(inb.length){const bb=S.boards.get(b.id)||b;inboxSet(bb,[...inboxOf(bb),...inb])}
  toast(`imported ${list.length} tasks`)};
 $('#iadd').onclick=()=>run(false);
 $('#irep').onclick=()=>{const x=$('#irep');if(!x.dataset.sure){x.dataset.sure=1;x.textContent='tap again to replace';return}run(true)};
};
function parseImport(d){
 const old={backlog:'backlog',doing:'progress',test:'review',done:'done'};
 const st=s=>CN[s]?s:(old[s]||(COLS.find(c=>c[1]===s)||[])[0]||'backlog');
 const ow=o=>OWNERS.includes(o)?o:'Unassigned';
 const str=v=>typeof v==='string'?v.slice(0,4000):'';
 let raw=[];
 if(Array.isArray(d?.tasks))raw=d.tasks;
 else if(Array.isArray(d?.cards))raw=d.cards.map(c=>({title:c.title,status:c.col,goal:c.note,tags:c.tag?[c.tag]:[]}));
 else if(Array.isArray(d?.boards))raw=d.boards.flatMap(b=>(b.cards||[]).map(c=>({title:c.title,status:c.col,goal:c.note,tags:[c.tag,b.name].filter(Boolean)})));
 return raw.slice(0,2000).map((t,i)=>[t,i]).filter(([t])=>t&&typeof t==='object'&&str(t.title)).map(([t,_i])=>({_i,title:str(t.title).slice(0,160),status:st(t.status),owner:ow(t.owner),due:validDue(str(t.due)),summary:str(t.summary).slice(0,160),why:str(t.why).slice(0,200),goal:str(t.goal),done:str(t.done),next:str(t.next).slice(0,200),blockers:str(t.blockers).slice(0,200),review:str(t.review),from:ow(t.from||'Lead'),to:ow(t.to),tags:Array.isArray(t.tags)?[...new Set(t.tags.filter(x=>typeof x==='string'&&!/^(__proto__|constructor|prototype)$/.test(x)).map(x=>x.trim().toLowerCase().slice(0,40)).filter(Boolean))].slice(0,20):[],high:!!t.high,med:!t.high&&t.med===true,low:!t.high&&t.med!==true&&t.low===true,energy:['easy','low','med','high'].includes(t.energy)?t.energy:'',staleMark:!!t.staleMark,archived:t.archived===true,people:Array.isArray(t.people)?t.people.filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim().slice(0,80)).slice(0,20):[],...(typeof t.tmr==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(t.tmr)?{tmr:t.tmr}:{}),...(Number.isFinite(t.doneAt)?{doneAt:t.doneAt}:{}),...(okCr(t.created)?{created:t.created}:{})}));
}
