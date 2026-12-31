/* work assistant: dialogs, markdown, the card editor, export and import */
/* dialogs */
const TOUCH=()=>matchMedia('(hover: none) and (pointer: coarse)').matches;
/* one look for every popup. open(html, size) makes the box: '' normal, 'sm' for a question, 'wide' for the weekly review.
   - the first h2 becomes the title row, with the same X at its right end. don't write your own X.
   - buttons go in bar(left, right): one line across the bottom that stays in view. extra things left, cancel then the blue one right.
   - esc, the X and a click outside all close it (and ask first when something isn't saved). ctrl/cmd + enter presses the blue button.
   - on a computer the first text box has the cursor. data-safe marks the harmless button of a question. phones wait for a tap.
   - closing puts you back where you were. */
const bar=(left,right)=>`<div class="edf">${left}<div class="edp">${right}</div></div>`,xBtn=(id,label='close',more='')=>`<button type="button" id="${id}" class="fb"${more}>${label}</button>`;
const XSVG='<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>';
function addX(box){const h=box.querySelector('h2');if(!h)return;let r=h.closest('.row');if(!r){r=document.createElement('div');r.className='row';h.replaceWith(r);r.append(h)}
 r.classList.add('dlgh');if(!r.querySelector('.sp')){const sp=document.createElement('span');sp.className='sp';r.append(sp)}
 const x=document.createElement('button');x.type='button';x.className='ib dlgx';x.setAttribute('aria-label','close');x.title='close (esc)';x.innerHTML=XSVG;x.onclick=()=>tryClose();r.append(x)}
/* where you were before a popup opened: a card, a menu's button, a box. after the last one closes you're back there.
   cards are looked up again, since the board may have been redrawn. */
let FROM=null;
function fromSave(){const a=document.activeElement;if(!a||a===document.body||a.closest('#dlg,#focus,#philo,#cmdk'))return;const m=a.closest('.tmenu'),c=a.closest('.card'),id=c&&(c.dataset.id||c.dataset.tdid);
 FROM=m?()=>m.previousElementSibling:id?()=>document.querySelector(`.card[data-${c.dataset.id?'id':'tdid'}="${CSS.escape(id)}"]`):()=>a}
function fromBack(){setTimeout(()=>{if(!$('#dlg').hidden||!$('#focus').hidden||!$('#philo').hidden||CP.on)return;const f=FROM,a=document.activeElement;FROM=null;if(!f||TOUCH()||(a&&a!==document.body&&a.offsetParent))return;const e=f();e&&e.isConnected&&e.offsetParent&&e.focus({preventScroll:true})},0)}
/* unsaved changes: X, esc and tapping outside ask first. save and other buttons call close() directly. */
let DIRTY=null,RESNAP=null;
function tryClose(){const box=$('#dlg .box');const om=box&&box.querySelector('.edmenu:not([hidden])');if(om){edMenu(om,false);om.previousElementSibling.focus();return}if(box&&box.querySelector('.dsc')){const d=box.querySelector('.dsc');d._keep?d._keep():d.remove();return}if(DIRTY&&box&&DIRTY()){discardAsk(box);return}close()}
function discardAsk(box){const w=document.createElement('div');w.className='dsc';w.setAttribute('role','alertdialog');w.setAttribute('aria-label','discard changes?');
 w.innerHTML='<b>discard changes?</b><span class="sp"></span><div class="edp"><button type="button" class="fb" data-dsc="keep">keep editing</button><button type="button" class="fb del" data-dsc="go">discard</button></div>';
 /* the question takes the footer's place, in the same bar, so it never covers the buttons */
 const f=box.querySelector('.edf');if(f){f.classList.add('asking');f.appendChild(w)}else box.appendChild(w);
 const keep=()=>{w.remove();f&&f.classList.remove('asking');const c=f&&f.querySelector('.go');c&&c.focus()};w._keep=keep;
 w.querySelector('[data-dsc=keep]').onclick=keep;w.querySelector('[data-dsc=go]').onclick=()=>close();w.querySelector('[data-dsc=keep]').focus();w.scrollIntoView({block:'nearest'})}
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
function open(html,size=''){const d=$('#dlg'),fresh=d.hidden;if(fresh)fromSave();DIRTY=null;RESNAP=null;d.innerHTML=`<div class="box${size?' '+size:''}" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;d.hidden=false;const box=d.querySelector('.box');addX(box);document.documentElement.classList.add('dlgo');if(fresh){d.classList.remove('fin');void d.offsetWidth;d.classList.add('fin');box.classList.add('bin')}
 {const h=box.querySelector('h2');if(h)box.setAttribute('aria-label',h.textContent)}
 fieldPrep(box);
 const f=TOUCH()?null:d.querySelector('[data-safe]')||d.querySelector('input:not([type=hidden],[type=date],[type=checkbox],.tgd,.chq),textarea');(f||box).focus({preventScroll:!f})}
let AFTER=null;/* runs once when the popup closes, like going back to the card you came from */
function close(){DIRTY=null;RESNAP=null;const af=AFTER;AFTER=null;const d=$('#dlg');d.hidden=true;d.innerHTML='';d.classList.remove('fin');d.style.removeProperty('--sdf');document.documentElement.classList.remove('dlgo');af&&af();fromBack()}
/* tab stays inside the open popup */
$('#dlg').addEventListener('keydown',e=>{if(e.key!=='Tab'||e.defaultPrevented)return;const l=[...$('#dlg').querySelectorAll('button,input,select,textarea,summary,a[href],[tabindex]')].filter(x=>!x.disabled&&x.tabIndex>=0&&x.offsetParent);if(!l.length)return;const i=l.indexOf(document.activeElement);
 if(e.shiftKey&&i<=0){e.preventDefault();l[l.length-1].focus()}else if(!e.shiftKey&&i===l.length-1){e.preventDefault();l[0].focus()}});
$('#dlg').addEventListener('click',e=>{if(e.target.id==='dlg')tryClose()});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(D&&D.on){dragEnd(false);return}if(!$('#pop').hidden){hidePop();return}if(!$('#dlg').hidden){tryClose();return}if(!$('#focus').hidden)focusClose()});

function boardDlg(b){
 open(`<h2>${b?'rename board':'new board'}</h2><form id="bf" class="edt">
 <label><span class="flb">name</span><input id="bn" required maxlength="80" value="${esc(b?b.name:'')}"></label>
 <label><span class="flb">description <small>shows at the top of the board: goal, key decisions, where things stand</small></span><textarea id="bdesc" rows="3" maxlength="1500" placeholder="what this board is for, so you or an ai can pick it up fast">${esc(b&&b.desc||'')}</textarea></label>
 ${edFoot({del:!!b,delId:'bdel',delLabel:'delete board',xId:'bx',save:b?'save':'create'})}</form>`);
 const s0=$('#bn').value+$('#bdesc').value;DIRTY=()=>$('#bn').value+$('#bdesc').value!==s0;
 $('#bx').onclick=()=>tryClose();
 $('#bf').onsubmit=e=>{e.preventDefault();const name=$('#bn').value.trim();if(!name)return;
  const desc=$('#bdesc').value.trim().slice(0,1500);if(b)put('b',{...(S.boards.get(b.id)||b),name,desc});else{const id=nid('b');S.cur=id;put('b',{id,name,desc,created:Date.now()})}close();if(!b)philoToast()};
 if(b)$('#bdel').onclick=()=>delBoardDlg(S.boards.get(b.id)||b);
}
/* board settings: everything about this board in one place */
function bsDlg(b,focus){b=b||cur();if(!b)return;const ro=!!S.ro,hc=hcGet(b).size,demo=boards().some(x=>x.demo)&&!ro,tg=tagCounts(b.id).size;
 const R=(id,k,l,v,dis)=>`<button type="button" class="bsr" id="${id}"${dis?' disabled':''}>${mi(k)}<span>${l}</span>${v!=null&&v!==''?`<span class="n">${esc(String(v))}</span>`:''}<svg class="bsc" viewBox="0 0 24 24" aria-hidden="true">${MI.chev}</svg></button>`;
 open(`<h2>board settings</h2><form id="bsf" class="edt">
 <label><span class="flb">name</span><input id="bn" required maxlength="80" value="${esc(b.name)}"${ro?' disabled':''}></label>
 <label><span class="flb">description <small>shows at the top of the board: goal, key decisions, where things stand</small></span><textarea id="bdesc" rows="3" maxlength="1500" placeholder="what this board is for, so you or an ai can pick it up fast"${ro?' disabled':''}>${esc(b.desc||'')}</textarea></label>
 <div class="bsl" role="group" aria-label="board options">${R('bs-th','theme','theme',THN[thOf(b)])}${R('bs-tg','tag','tags: colors, icons, notes',tg||'')}${hc?R('bs-hc','eye','show all columns',hc+' hidden'):''}</div>
 <div class="bsl" role="group" aria-label="backup"><p class="mh">backup</p>${R('bs-ex','down','export this board')}${R('bs-im','up','import tasks into this board','',ro)}${demo?R('bs-demo','fresh','start fresh (clear demo)'):''}</div>
 ${DIR()?`<div class="bsl" role="group" aria-label="your folder"><p class="mh">your folder <small>all boards are saved here</small></p>${R('bs-fo','folder',esc(DIR()))}</div>`:''}
 ${bar(`<button type="button" class="fb del" id="bsdel"${ro?' disabled':''}>${SVGD}<span>delete board</span></button>`,`${xBtn('bsx','cancel')}<button class="go fb"${ro?' disabled':''} title="save (${typeof MAC!=='undefined'&&MAC?'⌘':'ctrl'} + enter)">save</button>`)}</form>`);
 const val=()=>({name:$('#bn').value.trim(),desc:$('#bdesc').value.trim().slice(0,1500)}),s0=JSON.stringify(val());DIRTY=()=>JSON.stringify(val())!==s0;RESNAP=null;
 const keep=()=>{if(ro||!DIRTY())return;const v=val();if(v.name)put('b',{...(S.boards.get(b.id)||b),...v})};
 const go=fn=>()=>{keep();close();fn()};
 $('#bs-th').onclick=go(()=>themesDlg());$('#bs-tg').onclick=go(()=>tagsOpen());if(hc)$('#bs-hc').onclick=go(()=>hcToggle('all'));
 $('#bs-ex').onclick=go(()=>$('#exp').click());$('#bs-im').onclick=go(()=>$('#imp').click());if(demo)$('#bs-demo').onclick=go(()=>demoClear());if(DIR())$('#bs-fo').onclick=go(()=>folderDlg(b.id));
 $('#bsdel').onclick=go(()=>delBoardDlg(S.boards.get(b.id)||b));$('#bsx').onclick=()=>tryClose();
 $('#bsf').onsubmit=e=>{e.preventDefault();if(ro)return;const v=val();if(!v.name){$('#bn').focus();return}put('b',{...(S.boards.get(b.id)||b),...v});close();toast('saved')};
 if(focus==='desc'&&!ro&&!TOUCH())$('#bdesc').focus()}
/* where the files are: the whole folder, and this board's part of it. changing the folder never moves or deletes a file.
   mac app: pick another one here. serve.py: it gets its folder when it starts, so this shows how */
function folderDlg(bid){const dir=DIR();if(!dir)return;const b=S.boards.get(bid)||cur(),sep=/^[A-Za-z]:\\|^\\\\/.test(dir)?'\\':'/',base=dir.replace(/[\\/]+$/,''),sub=b&&FILES.get('b:'+b.id),win=sep==='\\',
  bdir=sub?[base,...String(sub).replace(/^data\//,'').replace(/[\\/]board\.md$/,'').split(/[\\/]/)].join(sep):'',cmd=`${win?'py':'python3'} serve.py --data "${win?'C:\\path\\to\\folder':'/path/to/folder'}"`;
 const P=(l,p)=>`<div class="fop"><div><b>${l}</b><code>${esc(p)}</code></div><button type="button" data-fo="${esc(p)}" aria-label="copy the path: ${l}">copy</button></div>`;
 open(`<h2>your folder</h2><p class="tlx">every board, card and note is a plain file in here. point your AI at it, or back it up.</p>
 ${P('all boards',dir)}${bdir?P('this board: '+esc(b.name),bdir):''}
 <h3 class="foh">use another folder</h3>
 <p class="tlx">nothing gets moved, copied or deleted. your boards stay in the folder above, and the app shows what's in the new one. an empty folder starts with the demo boards.</p>
 <p class="tlx">want your boards to come along? copy the folder first, then pick the copy.</p>
 ${DESK?'':`<p class="tlx">stop the server (ctrl c), then start it with the new folder:</p><pre class="phtree"><code>${esc(cmd)}</code></pre>`}
 <p class="sm" id="foerr" role="alert"></p>
 ${bar('',xBtn('fox')+(DESK?'<button type="button" class="go fb" id="fopick">choose another folder</button>':`<button type="button" class="fb" data-fo="${esc(cmd)}">copy the command</button>`))}`);
 $('#fox').onclick=close;$('#dlg').querySelectorAll('[data-fo]').forEach(x=>x.onclick=()=>copyText(x.dataset.fo,'copied'));
 if(DESK)$('#fopick').onclick=()=>folderPick()}
/* mac app: open another folder. the Folder menu calls this too (main.rs). the worst that could happen is a change landing in the
 wrong folder, so: what you just changed is saved to the old one first, and while you pick, the page can't change or write anything */
async function folderPick(){if(!DESK)return;
 if(!$('#fopick')){if(!$('#dlg').hidden&&DIRTY&&DIRTY()){toast('save or close what you are editing first, then switch folders');return}if(!$('#dlg').hidden)close();folderDlg()}
 const x=$('#fopick'),er=$('#foerr'),say=s=>{if(er.isConnected)er.textContent=s;else toast(s)};if(x.disabled)return;x.disabled=true;say('');srvFlush();
 if(!await ServerStore.settled()&&!x.dataset.lose){say('some changes could not be saved in this folder. if you pick another one now, those are lost.');x.dataset.lose='1';x.textContent='choose anyway';x.disabled=false;return}
 document.body.inert=true;let ok=false;
 try{ok=await DESK.chooseFolder()}catch(err){say('that did not work: '+(err&&err.message||err)+'. you are still in the old folder.')}
 if(!ok){document.body.inert=false;x.disabled=false}}
/* after you make your first board: the app's one line, once, until you close it */
function philoToast(){if(ls.get('wa-phtoast')||$('#phtoast'))return;ls.set('wa-phtoast','1');const e=document.createElement('div');e.id='phtoast';e.className='phtoast';e.setAttribute('role','status');
 e.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/><circle cx="12" cy="12" r="10"/></svg><span><b>one folder is the truth. everything else is a window.</b><button type="button" class="lnk" data-philo>read the philosophy →</button></span><button type="button" class="ib phx" aria-label="close" title="close">${XSVG}</button>`;
 document.body.append(e);const done=()=>{e.remove();document.body.classList.remove('phon')};e.querySelector('.phx').onclick=done;e.querySelector('[data-philo]').addEventListener('click',()=>setTimeout(done,0));
 document.body.style.setProperty('--pht',e.offsetHeight+'px');document.body.classList.add('phon')}
/* editor text boxes grow to fit their text, up to about 60% of the screen, then scroll */
function taGrow(el){if(!el||!el.isConnected)return;el.style.height='auto';const mx=Math.max(160,innerHeight*.6),h=el.scrollHeight+2;el.style.height=Math.min(h,mx)+'px';el.style.overflowY=h>mx?'auto':'hidden'}
document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('#dlg textarea[id]'))taGrow(e.target)});
/* markdown, simple: text stays plain; it shows formatted when you are not editing.
   everything is escaped first, only these come back: # headings, - lists, 1. lists, > quotes, - [ ] checkboxes, **bold**, *italic*, `code`, [text](https://link), bare links */
const MDTOK=/(`[^`\n]+`)|\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)<>"'`]+)\)|(obsidian:\/\/[^\s<>"'`]+)|(https?:\/\/[^\s<>"'`]+)/gi;
function mdInline(raw){raw=String(raw).replace(/[\ue000\ue001]/g,'');let out='',last=0,m;MDTOK.lastIndex=0;const T=[],hold=h=>'\ue000'+(T.push(h)-1)+'\ue001',txt=s=>clParts(s).map(p=>typeof p==='string'?p:hold(clA(p))).join('');
 const em=x=>esc(x).replace(/\*\*(.+?)\*\*(?!\*)/g,'<strong>$1</strong>').replace(/(^|[^\w*])\*(?!\s)([^*\n]+?)\*(?!\w)/g,'$1<em>$2</em>').replace(/(^|[^\w])_(?!\s)([^_\n]+?)_(?![\w])/g,'$1<em>$2</em>');
 while((m=MDTOK.exec(raw))){out+=txt(raw.slice(last,m.index));last=MDTOK.lastIndex;
  if(m[1])out+=hold(`<code>${esc(m[1].slice(1,-1))}</code>`);
  else if(m[2])out+=hold(`<a class="lk mdl" href="${esc(m[3])}" target="_blank" rel="noopener noreferrer">${esc(m[2])}</a>`);
  else if(m[4])out+=hold(`<a class="obc" href="${esc(m[4])}"><span>${esc(obName(m[4]))}</span></a>`);
  else out+=hold(lnkUrl(m[5]))}
 return em(out+txt(raw.slice(last))).replace(/\ue000(\d+)\ue001/g,(x,i)=>T[+i]||'')}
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
 fmtSpans(src,false).forEach(s=>{hid[s.o]=hid[s.c]=true});
 const tok={};clParts(src).forEach(p=>{if(typeof p!=='string')tok[p.at]={l:p.raw.length,v:(p.t?clName(p.t):p.name).length}});
 let n=0;for(let k=0;k<src.length;k++){if(tok[k]){if(n===vis)return k;if(vis<n+tok[k].v)return k+tok[k].l;n+=tok[k].v;k+=tok[k].l-1;continue}if(hid[k])continue;if(n===vis)return k;n++}return src.length}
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
function mdWire(tid){['t-goal','t-handoff','t-done','t-review'].forEach(id=>{const ta=document.getElementById(id);if(!ta)return;const v=document.createElement('div');v.className='mdv';v.tabIndex=0;v.setAttribute('role','button');v.setAttribute('aria-label','formatted text, click to edit');ta.after(v);
  const show=()=>{if(!ta.value.trim()){v.hidden=true;ta.hidden=false;return}v.innerHTML=mdHtml(ta.value);v.hidden=false;ta.hidden=true};
  const edit=e=>mdEditAt(ta,v,e);
  v.addEventListener('click',e=>{if(e.target.closest('a'))return;const cb=e.target.closest('input[data-ln]');if(cb){ta.value=mdToggle(ta.value,+cb.dataset.ln);show();const field={'t-goal':'goal','t-handoff':'handoff','t-done':'done','t-review':'review'}[id],t=tid&&S.tasks.get(tid);if(t&&!S.ro){put('t',{...t,[field]:ta.value});RESNAP&&RESNAP(field)}return}e.preventDefault();edit(e)});
  v.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target===v){e.preventDefault();edit()}});
  ta.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==ta&&document.contains(ta))show()},80));show()})}
/* the due boxes: a day, and next to it a time you can leave empty. p: the start of their ids. used by the card editor and the palette */
const dueIds=p=>p==='ck'?['ckdate','cktime']:[p+'due',p+'at'];
function dueIn(p,due){const v=dueP(due),[d,a]=dueIds(p);return `<div class="duer"><input id="${d}" type="date" value="${v?v.day:''}" aria-label="due date"><span class="duet"><input id="${a}" type="time" value="${v?v.at:''}" aria-label="due time, optional" title="a time, if it matters"><button type="button" class="duex" aria-label="clear the time" title="clear the time, keep the day" hidden>${XSVG}</button></span></div>`}
/* no day, no time: the time box waits until there is a day. what you typed in it stays while you change the day */
function dueWire(p){const [d,a]=dueIds(p).map(i=>$('#'+i)),x=a.nextElementSibling,up=()=>{d.classList.toggle('noval',!d.value);a.classList.toggle('noval',!a.value||!d.value);a.disabled=!d.value;x.hidden=!a.value||!d.value};
 [d,a].forEach(i=>['input','change'].forEach(k=>i.addEventListener(k,up)));x.onclick=()=>{a.value='';a.dispatchEvent(new Event('input',{bubbles:true}));a.focus()};up()}
function dueRead(p){const [d,a]=dueIds(p).map(i=>$('#'+i));return validDue(d.value&&a.value?d.value+'T'+a.value:d.value)}
function taskDlg(id,pre,back){
 const b=cur();if(!b)return;
 let t=id?S.tasks.get(id):{title:(pre&&pre.title)||'',status:'backlog',owner:'Unassigned',due:'',summary:'',goal:'',done:'',next:'',blockers:'',review:'',from:'Lead',to:'Unassigned',tags:[],high:false,...((pre&&pre.t)||{})};
 if(!t)return;if(id)t={...t,...Object.fromEntries(CLKEYS.map(k=>[k,clFresh(t[k]||'',b.id)]))};
 const lb=id?clBack(id,b.id):[];
 const sel=(i,v,opts)=>`<select id="${i}">${opts.map(o=>{const[k,l]=Array.isArray(o)?o:[o,o];return `<option value="${esc(k)}" ${k===v?'selected':''}>${esc(l)}</option>`}).join('')}</select>`;
 const ta=(i,l,v,r=3,ph='')=>`<label>${l}<textarea id="${i}" rows="${r}"${ph?` placeholder="${esc(ph)}"`:''}>${esc(v)}</textarea></label>`;
 /* the handoff shows up top on a card that has one, else it waits under extra */
 const hoBox=ta('t-handoff','<span class="flb">handoff <small>who has it, the latest ask, what is decided</small></span>',t.handoff||'',3,'- **owner:** worker');
 const en=({medium:'med','super easy':'easy','super-easy':'easy'})[t.energy]||t.energy||'';
 const chipBox=(i,l,ph,v)=>`<div class="chw"><span class="flb" id="${i}-l">${l}</span><div class="chf" id="${i}-f"><input type="hidden" id="${i}" value="${esc(v)}"><input class="chq" id="${i}-q" maxlength="80" placeholder="${ph}" aria-labelledby="${i}-l"></div><div id="${i}-s" class="tgs" aria-label="suggestions"></div></div>`;
 open(`${id?`<div class="row edh"><h2>edit task</h2><button type="button" class="cid" id="t-id" title="copy this card's id, to point an AI at it" aria-label="copy card id ${esc(id)}"><span>${esc(id)}</span>${SVGC}</button><span class="sp"></span></div>`:'<h2>new task</h2>'}<form id="tf" class="edt" data-tid="${esc(id||'')}">
 <label class="edtitle"><span class="flb">title</span><input id="t-title" required maxlength="160" placeholder="what needs doing" value="${esc(t.title)}"></label>
 <div class="togs" role="group" aria-label="flags"><label class="tog tog-hi" title="high: red border on the card"><input type="checkbox" id="t-high" ${t.high?'checked':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/></svg>high</label><label class="tog tog-md" title="medium: orange border on the card"><input type="checkbox" id="t-med" ${isMed(t)?'checked':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/></svg>medium</label><label class="tog tog-lo" title="low: a little grayer on the board"><input type="checkbox" id="t-low" ${isLow(t)?'checked':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>low</label><span class="togd" aria-hidden="true"></span><label class="tog tog-td" title="show it on the today list on the right"><input type="checkbox" id="t-today" ${(id&&TDS.has(id))||(!id&&pre&&pre.today)?'checked':''}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>today</label><label class="tog tog-tm" title="tomorrow: it moves to the today list tomorrow morning"><input type="checkbox" id="t-tmr" ${t&&isTmr(t)?'checked':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v8M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0"/></svg>tomorrow</label><label class="tog tog-lt" title="later: not now. the card fades to gray and never counts as stale"><input type="checkbox" id="t-later" ${t.later===true?'checked':''}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M10 15V9M14 15V9"/></svg>later</label><label class="tog tog-st" title="stale: this one got old, look at it again"><input type="checkbox" id="t-stale" ${t.staleMark?'checked':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h20M12 2v20m-8.5-15.5 17 11m0-11-17 11M10 4l2 2 2-2M10 20l2-2 2 2"/></svg>stale</label></div>
 <div class="edmeta"><label><span class="flb">status</span>${sel('t-status',t.status,COLS)}</label>
  <div class="duef"><span class="flb">due <small>time is optional</small></span>${dueIn('t-',t.due)}</div>
  <label class="own-f"><span class="flb">owner</span>${sel('t-owner',t.owner,OWNERS)}</label></div>
 <div class="g2 edtp"><label><span class="flb">summary <small>shows on the card</small></span><input id="t-summary" maxlength="160" placeholder="one line: what and why" value="${esc(t.summary)}"></label>
  <label><span class="flb">why it matters <small>optional</small></span><input id="t-why" maxlength="200" placeholder="the result you want" title="shows in the what i did report" value="${esc(t.why||'')}"></label></div>
 ${ta('t-goal','<span class="flb">goal / context</span>',t.goal,3,'notes, links, what you know so far. type [[ to link a card, @ to name a person')}
 ${t.handoff?hoBox:''}
 <label><span class="flb">next step <small>one tiny first action</small></span><input id="t-next" maxlength="200" placeholder="like: open the file" value="${esc(t.next)}"></label>
 <label id="t-blk"${t.status==='blocked'||t.blockers?'':' hidden'}><span class="flb">blocked on <small>shows on the card</small></span><input id="t-blockers" placeholder="waiting on @mike, or start typing a card's name" maxlength="200" value="${esc(t.blockers)}"></label>
 <div class="g2 edtp">${chipBox('t-tags','tags','add a tag',(t.tags||[]).join(', '))}${chipBox('t-ppl','people','add a person',pplOf(t).map(k=>pplName(k,b)).join(', '))}</div>
 ${lb.length?`<div class="clb"><span class="flb">linked from</span><div>${lb.map(x=>clA({t:x})+(x.status!=='done'&&clParts(x.blockers,b.id).some(p=>p.t&&p.t.id===id)?'<small>waits on this</small>':'')).join('')}</div></div>`:''}
 <div class="egw"><span class="flb">energy <small>what it takes</small></span><input type="hidden" id="t-energy" value="${esc(t.energy||'')}"><span class="egs" role="radiogroup" aria-label="energy it takes">${[...ENGO,...(en&&!ENGO.includes(en)?[en]:[])].map(k=>`<button type="button" class="egc${en===k?' on':''}" role="radio" aria-checked="${en===k}" data-eg="${esc(k)}">${ENG[k]?`<svg viewBox="0 0 24 24" aria-hidden="true">${ENG[k][1]}</svg>`:''}${esc(ENG[k]?({high:'high',med:'medium',low:'low',easy:'super easy'})[k]:k)}</button>`).join('')}</span></div>
 <details class="edx" id="t-x"${EDX()?' open':''}><summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>extra<span class="edxs" id="t-xs"></span></summary><div class="edxb">
 ${t.handoff?'':hoBox}
 ${ta('t-done','<span class="flb">done when <small>what finished looks like</small></span>',t.done,2)}
 ${ta('t-review','<span class="flb">review <small>results, links, what was checked</small></span>',t.review,3)}
 ${id?trailBox(t):''}
 <div class="g2 own-f"><label><span class="flb">handoff from</span>${sel('t-from',t.from,OWNERS)}</label><label><span class="flb">handoff to</span>${sel('t-to',t.to,OWNERS)}</label></div>
 ${id?`<p class="dts"><span>created ${esc(crTxt(t)||'not known')}</span><span>updated ${esc(okUp(t)?fmtFull(t.updated):'not known')}</span><span>due ${esc(dd(t.due)?fmtDate(dd(t.due))+', '+dd(t.due).getFullYear()+(dueP(t.due).at?' '+fmtAt(dueP(t.due).at):''):'none')}</span><span>done ${esc(hasDone(t)?fmtFull(t.doneAt)+(took(t)?' ('+took(t)+')':''):'not yet')}</span>${FILES.has(id)?`<span class="fpath" title="this card's file in the data folder. point an AI at it.">file: data/${esc(FILES.get(id))}</span>`:''}</p>`:''}</div></details><p id="terr" class="sm" role="alert"></p>
 ${edFoot({del:!!id,arc:id?(isArch(t)?'restore':'archive'):'',copy:true})}</form>`);
 AFTER=back||null;
 if(id)$('#t-id').onclick=async()=>{try{await navigator.clipboard.writeText(id);toast('card id copied: '+id)}catch(e){const r=document.createRange();r.selectNodeContents($('#t-id span'));const s=getSelection();s.removeAllRanges();s.addRange(r);toast('copy was blocked. the id is selected, copy it by hand')}};
 const TG=chipField({hid:$('#t-tags'),q:$('#t-tags-q'),field:$('#t-tags-f'),box:$('#t-tags-s'),norm:v=>v.toLowerCase(),name:'tag',
   sugg:(q,have)=>tagSugg(b.id,q,have.map(x=>x.toLowerCase())),fresh:q=>q&&!tagCounts(b.id).has(q.toLowerCase())?'new tag: '+q.toLowerCase():''});
 const PP=chipField({hid:$('#t-ppl'),q:$('#t-ppl-q'),field:$('#t-ppl-f'),box:$('#t-ppl-s'),norm:v=>v,name:'person',cls:v=>pplGet(v,b)?'ppl':'ppl new',icon:v=>{const p=pplGet(v,b);return p?pplAv(p,'av avs'):PSVG},
   sugg:(q,have)=>pplAll(b).map(p=>String(p.name||p.id)).filter(n=>!have.some(h=>h.toLowerCase()===n.toLowerCase())&&(!q||n.toLowerCase().includes(q.toLowerCase()))).slice(0,8),
   fresh:q=>q&&!pplGet(q,b)?'new person: '+q:'',
   open:v=>{const p=pplGet(v,b);if(!p)return false;if(DIRTY&&DIRTY()){$('#terr').textContent='save the card first, then open the person.';return true}personDlg(p.id,b.id,id?()=>taskDlg(id):null);return true},
   tip:v=>pplGet(v,b)?'open '+v:'new person, added when you save'});
 /* @people named while you edit join the card. ones that were in the text already are left as they are */
 const tf=$('#tf'),atWas=atIds(CLKEYS.map(k=>t[k]||'').join('\n'),b.id);tf._at=new Set();tf._ppl=PP.add;
 const read=()=>({title:$('#t-title').value.trim(),status:$('#t-status').value,owner:$('#t-owner').value,due:dueRead('t-'),summary:$('#t-summary').value.trim(),why:$('#t-why').value.trim(),goal:$('#t-goal').value.trim(),handoff:$('#t-handoff').value.trim(),done:$('#t-done').value.trim(),next:$('#t-next').value.trim(),blockers:$('#t-blockers').value.trim(),review:$('#t-review').value.trim(),from:$('#t-from').value,to:$('#t-to').value,tags:[...new Set(TG.all().map(s=>s.toLowerCase()))],high:$('#t-high').checked,med:$('#t-med').checked&&!$('#t-high').checked,low:$('#t-low').checked&&!$('#t-high').checked&&!$('#t-med').checked,staleMark:$('#t-stale').checked,later:$('#t-later').checked,tmr:$('#t-tmr').checked?(isTmr(t)?t.tmr:tmrDay()):'',energy:$('#t-energy').value,people:[...new Set(PP.all())]});
 dueWire('t-');
 {const P=['#t-high','#t-med','#t-low'];P.forEach(k=>$(k).addEventListener('change',()=>{if($(k).checked)P.forEach(o=>{if(o!==k)$(o).checked=false})}))}
 /* today, tomorrow and later are one choice. later and stale don't mix either */
 {const off=(k,l)=>$(k).addEventListener('change',()=>{if($(k).checked)l.forEach(o=>{$(o).checked=false})});off('#t-today',['#t-tmr','#t-later']);off('#t-tmr',['#t-today','#t-later']);off('#t-later',['#t-today','#t-tmr','#t-stale']);off('#t-stale',['#t-later'])}
 /* the editor's edge follows the pills as you click: high red, medium yellow, low quiet, stale and later change the whole thing */
 {const bx=$('#dlg .box'),tone=()=>{const c=k=>$(k).checked,v=c('#t-later')?'later':c('#t-stale')?'stale':c('#t-high')?'hi':c('#t-med')?'md':c('#t-low')?'lo':'';bx.dataset.tone=v};document.querySelectorAll('#dlg .togs input').forEach(x=>x.addEventListener('change',tone));tone()}
 document.querySelectorAll('#dlg [data-eg]').forEach(x=>x.onclick=()=>{const v=x.classList.contains('on')?'':x.dataset.eg;$('#t-energy').value=v;document.querySelectorAll('#dlg [data-eg]').forEach(y=>{const on=y.dataset.eg===v;y.classList.toggle('on',on);y.setAttribute('aria-checked',on)})});
 $('#tx').onclick=()=>tryClose();
 /* what you changed since the popup opened. only that is saved, so something an AI wrote on the card meanwhile stays */
 const v0=read(),td0=$('#t-today').checked,diff=v=>Object.fromEntries(Object.entries(v).filter(([k,x])=>JSON.stringify(x)!==JSON.stringify(v0[k])));
 DIRTY=()=>Object.keys(diff(read())).length>0||$('#t-today').checked!==td0;RESNAP=f=>{v0[f]=read()[f]};
 {const g=()=>document.querySelectorAll('#dlg textarea[id]').forEach(taGrow);g();requestAnimationFrame(g)}
 mdWire(id);clWire(['t-summary','t-why','t-next','t-blockers']);
 {const x=$('#t-x'),xs=$('#t-xs'),sum=()=>{const f=[[$('#t-done').value.trim(),'done when'],[$('#t-review').value.trim(),'review'],...(document.body.classList.contains('no-own')?[]:[[$('#t-from').value!=='Lead'||$('#t-to').value!=='Unassigned','handoff']])].filter(a=>a[0]).map(a=>a[1]);xs.textContent=f.length?f.join(' · '):''};
  sum();x.addEventListener('input',sum);x.addEventListener('change',sum);x.addEventListener('click',()=>setTimeout(sum,0));
  x.addEventListener('toggle',()=>{ls.set('wa-edx',x.open?'1':'');if(x.open)x.querySelectorAll('textarea[id]').forEach(taGrow)})}
 $('#t-status').addEventListener('change',()=>{const bl=$('#t-blk');if($('#t-status').value==='blocked'&&bl.hidden){bl.hidden=false;$('#t-blockers').focus()}});
 $('#tcopy').onclick=async()=>{const v=read();if(!v.title){$('#terr').textContent='add a title first.';return}
  const txt=handoff({...t,...v},b);try{await navigator.clipboard.writeText(txt);toast(document.body.classList.contains('no-own')||v.to==='Unassigned'?'copied. paste it in a chat, an email or an AI':'copied. paste it to '+v.to.toLowerCase())}catch(e){$('#terr').textContent='copy was blocked. select and copy this:';const p=document.createElement('textarea');p.rows=8;p.value=txt;$('#terr').after(p);p.select()}};
 $('#tf').onsubmit=e=>{e.preventDefault();if(id&&DIRTY&&!DIRTY()){close();return}const v=read();if(!v.title){$('#terr').textContent='add a title first.';return}const c=diff(v),named=atIds(CLKEYS.map(k=>v[k]).join('\n'),b.id).filter(i=>!atWas.includes(i)&&!tf._at.has(i));if(!id||c.people||named.length)c.people=v.people=pplIds([...v.people,...named],b);
  if(id){const moved='status' in c;NOBLK=true;put('t',{...(S.tasks.get(id)||t),...c,...(moved?{rank:rankAt(inCol(b.id,v.status),inCol(b.id,v.status).length)}:{})});NOBLK=false}
  const want=$('#t-today').checked;let tid=id;
  if(!id){tid=nid('t');const cs=inCol(b.id,v.status);put('t',{id:tid,board:b.id,...v,rank:rankAt(cs,0)});if(pre&&pre.inbox){const bb=S.boards.get(b.id)||b;inboxSet(bb,inboxOf(bb).filter(x=>x.id!==pre.inbox))}}
  const l=todayIds(S.boards.get(b.id)||b);if(want!==l.includes(tid))setToday(b,want?[...l,tid]:l.filter(x=>x!==tid));close()};
 if(id)$('#tarc').onclick=()=>{close();isArch(t)?restoreTask(t):archiveTask(t)};
 if(id)$('#tdel').onclick=()=>{const x=$('#tdel');if(!x.dataset.sure){x.dataset.sure=1;x.lastChild.textContent='tap again to delete';x.classList.add('sure');return}close();deleteTask(S.tasks.get(id)||t)};
}
/* the row of buttons at the bottom of an editor: quiet ones on the left, cancel and save on the right */
/* tags and people in the card editor: pills you can remove, a box to add one, suggestions while you type.
 the hidden input keeps "a, b, c" so saving works as before. o.open(v) returns true when it handled a pill click. */
const PSVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
function chipField(o){const h=o.hid,q=o.q,f=o.field,box=o.box;
 const vals=()=>h.value.split(',').map(x=>x.trim()).filter(Boolean),has=(l,v)=>l.some(x=>x.toLowerCase()===v.toLowerCase());
 const draw=()=>{f.querySelectorAll('.chip').forEach(x=>x.remove());vals().forEach(v=>{const c=document.createElement('span');c.className='chip'+(o.cls?' '+o.cls(v):'');
   c.innerHTML=`<button type="button" class="chn" data-v="${esc(v)}"${o.tip?` title="${esc(o.tip(v))}"`:''}>${typeof o.icon==='function'?o.icon(v):o.icon||''}<span>${esc(v)}</span></button><button type="button" class="chx" data-x="${esc(v)}" aria-label="remove ${esc(v)}" title="remove">${XSVG}</button>`;f.insertBefore(c,q)})};
 const add=v=>{v=o.norm(String(v).trim());if(!v)return;const l=vals();if(!has(l,v))h.value=[...l,v].join(', ');draw()};
 /* the list under the box: what you typed picks its best match (enter or tab takes it, up and down move).
    no match that starts like it? then it's a new one. a comma always takes exactly what you typed. */
 let cur=-1,opts=[],seen=null;
 const find=()=>{const k=q.value.trim(),l=o.sugg(k,vals()),n=o.fresh(k);opts=l.map(v=>({v}));if(n)opts.push({v:k,n});if(!k)return -1;const lk=k.toLowerCase(),j=l.findIndex(v=>v.toLowerCase()===lk);if(j>=0)return j;
   const p=l.findIndex(v=>v.toLowerCase().startsWith(lk)),w=p>=0?p:l.findIndex(v=>v.toLowerCase().split(/[\s\-_\/]+/).some(x=>x.startsWith(lk)));return w>=0?w:n?opts.length-1:-1};
 const sug=keep=>{if(document.activeElement!==q){box.innerHTML='';return}const d=find();if(keep!==true||cur>=opts.length)cur=d;seen=q.value;
   box.innerHTML=opts.map((x,i)=>`<button type="button" class="tgo${x.n?' tgn':''}${i===cur?' on':''}" data-pick="${esc(x.v)}" tabindex="-1">${esc(x.n||x.v)}${i===cur?'<kbd>enter</kbd>':''}</button>`).join('')};
 const best=()=>{const v=q.value.trim();if(!v)return '';if(seen!==q.value){cur=find();seen=q.value}return cur>=0&&opts[cur]?opts[cur].v:v};
 const commit=()=>{const v=q.value.includes(',')?q.value.split(','):[best()];q.value='';cur=-1;v.forEach(add)};
 q.addEventListener('keydown',e=>{if(e.isComposing)return;const mod=e.ctrlKey||e.metaKey;
  if((e.key==='ArrowDown'||e.key==='ArrowUp')&&opts.length&&!mod){e.preventDefault();cur=e.key==='ArrowDown'?(cur+1)%opts.length:(cur<=0?opts.length-1:cur-1);sug(true)}
  else if((e.key==='Enter'||e.key==='Tab')&&!mod&&!e.shiftKey&&(q.value.trim()||(e.key==='Enter'&&cur>=0))){e.preventDefault();if(q.value.trim())commit();else{const x=opts[cur];cur=-1;add(x.v)}sug()}
  else if(e.key===','){e.preventDefault();const v=q.value;q.value='';add(v);sug()}
  else if(e.key==='Backspace'&&!q.value){const l=vals();if(l.length){h.value=l.slice(0,-1).join(', ');draw();sug()}}});
 q.addEventListener('input',()=>{if(q.value.includes(',')){const p=q.value.split(',');q.value=p.pop();p.forEach(add)}sug()});
 q.addEventListener('focus',sug);q.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==q&&document.contains(q)){if(q.value.trim())commit();box.innerHTML=''}},150));
 box.addEventListener('mousedown',e=>{if(e.target.closest('[data-pick]'))e.preventDefault()});
 box.addEventListener('click',e=>{const x=e.target.closest('[data-pick]');if(!x)return;q.value='';cur=-1;add(x.dataset.pick);q.focus();sug()});
 f.addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(x){h.value=vals().filter(v=>v!==x.dataset.x).join(', ');draw();q.focus();return}
  const n=e.target.closest('.chn');if(n&&o.open&&o.open(n.dataset.v))return;if(!e.target.closest('button'))q.focus()});
 draw();return{add,all:()=>[...vals(),...(q.value.includes(',')?q.value.split(','):[best()]).map(x=>o.norm(x.trim())).filter(Boolean)]}}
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
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||!(e.metaKey||e.ctrlKey)||e.altKey||e.shiftKey)return;const d=$('#dlg');if(!d||d.hidden||e.defaultPrevented)return;const f=d.querySelector('form'),sb=f?f.querySelector('button.go:not([type=button])'):d.querySelector('.edf .go');if(!f&&!sb||sb&&sb.disabled)return;e.preventDefault();f?f.requestSubmit():sb.click()});
/* the ... menu moves with the arrow keys, like the menus on top */
document.addEventListener('keydown',e=>{const m=e.target.closest&&e.target.closest('.edmenu');if(!m)return;if(e.key==='Tab')edMenu(m,false);else menuKeys(m,e)});
/* the people on a card, as buttons: open one to read or add notes about them */
function handoff(t,b){
 const own=!document.body.classList.contains('no-own');
 const L=[`card: ${t.title}`,...(own?[`from: ${t.from} → to: ${t.to}`]:[]),...(t.why?[`why: ${clTxt(t.why,b.id,true)}`]:[]),`board: ${b.name} · status: ${CN[t.status]}${t.high?' · HIGH PRIORITY':isMed(t)?' · medium priority':''}${own?' · owner: '+t.owner:''}${validDue(t.due)?' · due: '+validDue(t.due).replace('T',' '):''}`,''];
 [['goal / context',t.goal],['handoff',t.handoff],['done when',t.done],['next action',t.next],['blockers',t.blockers||'none'],['review details',t.review]].forEach(([k,v])=>{if(v){L.push(k+':',clTxt(v,b.id,true),'')}});
 if((t.tags||[]).length)L.push('tags: '+t.tags.join(', '));
 if(pplOf(t).length)L.push('people: '+pplOf(t).map(k=>{const p=pplGet(k,b);return pplName(k,b)+(p&&p.role?' ('+p.role+')':'')}).join(', '));
 L.push('','please reply with what you did, what is left, and anything blocking.');
 return L.join('\n').replace(/\n{3,}/g,'\n\n').trim();
}

/* export / import */
$('#exp').onclick=async()=>{const b=cur();if(!b)return;
 const ord=COLS.flatMap(([c])=>allTasksOf(b.id).filter(t=>stOf(t)===c).sort((a,x)=>(a.rank||0)-(x.rank||0)));
 const data=JSON.stringify({app:'work-assistant',version:1,exported:new Date().toString(),board:{name:b.name,...(b.theme?{theme:b.theme}:{}),...(b.desc?{desc:b.desc}:{})},tasks:ord.map(({board,...t})=>t),today:todayIds(b).map(id=>ord.findIndex(x=>x.id===id)).filter(i=>i>=0),inbox:inboxOf(b).map(({text,at})=>({text,at})),people:pplAll(b).map(({id,name,role,notes})=>({id,name,role,notes})),park:parkOf(b).map(({text,at})=>({text,at})),tagStyle:b.tagStyle&&typeof b.tagStyle==='object'?b.tagStyle:{}},null,2);
 const fn=b.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.json';
 if(dl){try{await dl.save({filename:fn,data});toast(DESK?'export saved in your folder: exports/'+fn:'export saved');return}catch(e){}}
 else{try{const u=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=fn;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('export saved as '+fn);return}catch(e){}}
 try{await navigator.clipboard.writeText(data);toast('export copied to clipboard (save it as '+fn+')')}catch(e){open(`<h2>export</h2><p class="sm">copy this and save it as ${esc(fn)}.</p><textarea rows="12">${esc(data)}</textarea>${bar('',xBtn('ex'))}`);$('#ex').onclick=close}};
$('#imp').onclick=()=>{if(!cur()){toast('create a board first');return}$('#impf').value='';$('#impf').click()};
const impFail=m=>{open(`<h2>import failed</h2><p class="note err">${m}</p>${bar('',xBtn('ix','close',' data-safe'))}`,'sm');$('#ix').onclick=close};
$('#impf').onchange=async e=>{const f=e.target.files[0];if(!f)return;let d;
 if(f.size>5e6){impFail('that file is over 5 mb. split it into smaller files.');return}
 try{d=JSON.parse(await f.text())}catch(x){impFail('that file is not valid json.');return}
 const list=parseImport(d);const b=cur();
 if(!list.length){impFail('no tasks found in that file.');return}
 const have=tasksOf(b.id).length;
 open(`<h2>import into "${esc(b.name)}"?</h2><p class="sm">found ${list.length} tasks in ${esc(f.name)}. this board has ${have} now.</p>
 <p class="sm">add keeps every current task. replace deletes the ${have} current tasks first, so export a backup before you use it.</p>
 ${bar(`<button type="button" id="irep" class="fb del" ${have?'':'hidden'}>replace</button>`,`${xBtn('ix','cancel',' data-safe')}<button type="button" id="iadd" class="go fb">add ${list.length} tasks</button>`)}`,'sm');
 $('#ix').onclick=close;
 const run=async rep=>{close();const w=[];/* the writes, sent together: one save, not one per card */if(rep)for(const t of allTasksOf(b.id))w.push(drop('t',t.id));
  /* people in the file: match by id or name, add the ones you don't have yet */
  const pmap={};(Array.isArray(d.people)?d.people.slice(0,500):[]).forEach(x=>{if(!x||typeof x!=='object'||typeof x.name!=='string'||!x.name.trim())return;const have=pplGet(x.id,b)||pplGet(x.name,b);if(have){pmap[x.id]=have.id;return}const np={id:pplNewId(x.name,b),name:x.name.trim().slice(0,80),role:typeof x.role==='string'?x.role.slice(0,160):'',notes:typeof x.notes==='string'?x.notes.slice(0,1e5):''};pplPut(b,np);pmap[x.id]=np.id});
  list.forEach(t=>{t.people=pplIds(t.people.map(k=>pmap[k]||k),b)});
  /* imported cards get new ids, so links between them are pointed at the new ones */
  const byRaw={},idm={};list.forEach(t=>{byRaw[t._i]=nid('t')+t._i.toString(36);if(t._id)idm[t._id]=byRaw[t._i]});
  const relink=s=>s.replace(/\[\[([^\[\]|\n]{1,120})(?=\||\]\])/g,(m,k)=>Object.hasOwn(idm,k)?'[['+idm[k]:m).replace(/t[a-z0-9]{9,15}/g,k=>Object.hasOwn(idm,k)?idm[k]:k).replace(/(^|[^\w.@\/\-])@([\w\-]*[A-Za-z0-9])/g,(m,a,k)=>Object.hasOwn(pmap,k)?a+'@'+pmap[k]:m);
  for(const {_i,_id,...t} of list){const cs=inCol(b.id,t.status),nidv=byRaw[_i];CLKEYS.forEach(k=>{t[k]=relink(t[k]||'')});w.push(put('t',{...t,_imp:1,id:nidv,board:b.id,rank:rankAt(cs,cs.length)}))}
  await Promise.all(w);
  const ti=Array.isArray(d.today)?d.today.filter(i=>Number.isInteger(i)&&byRaw[i]).map(i=>byRaw[i]):[];
  if(ti.length||rep){const bb=S.boards.get(b.id)||b;setToday(bb,[...(rep?[]:todayIds(bb)),...ti])}
  const inb=Array.isArray(d.inbox)?d.inbox.slice(0,500).filter(x=>x&&typeof x.text==='string'&&x.text.trim()).map(x=>({id:nid('i'),text:x.text.slice(0,2000),at:Number.isFinite(x.at)?x.at:Date.now()})):[];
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
 const str=v=>typeof v==='string'?v.slice(0,1e5):'';/* a backup has to come back whole, long notes too */
 let raw=[];
 if(Array.isArray(d?.tasks))raw=d.tasks;
 else if(Array.isArray(d?.cards))raw=d.cards.map(c=>({title:c.title,status:c.col,goal:c.note,tags:c.tag?[c.tag]:[]}));
 else if(Array.isArray(d?.boards))raw=d.boards.flatMap(b=>(b.cards||[]).map(c=>({title:c.title,status:c.col,goal:c.note,tags:[c.tag,b.name].filter(Boolean)})));
 return raw.slice(0,2000).map((t,i)=>[t,i]).filter(([t])=>t&&typeof t==='object'&&str(t.title)).map(([t,_i])=>({_i,_id:typeof t.id==='string'&&t.id.length<=120?t.id:'',title:str(t.title).slice(0,160),status:st(t.status),owner:ow(t.owner),due:validDue(str(t.due)),summary:str(t.summary).slice(0,160),why:str(t.why).slice(0,200),goal:str(t.goal),handoff:str(t.handoff),trail:str(t.trail),done:str(t.done),next:str(t.next).slice(0,200),blockers:str(t.blockers).slice(0,200),review:str(t.review),from:ow(t.from||'Lead'),to:ow(t.to),tags:Array.isArray(t.tags)?[...new Set(t.tags.filter(x=>typeof x==='string'&&!/^(__proto__|constructor|prototype)$/.test(x)).map(x=>x.trim().toLowerCase().slice(0,40)).filter(Boolean))].slice(0,20):[],high:!!t.high,med:!t.high&&t.med===true,low:!t.high&&t.med!==true&&t.low===true,energy:['easy','low','med','high'].includes(t.energy)?t.energy:'',staleMark:!!t.staleMark,later:t.later===true,archived:t.archived===true,people:Array.isArray(t.people)?t.people.filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim().slice(0,80)).slice(0,20):[],...(typeof t.tmr==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(t.tmr)?{tmr:t.tmr}:{}),...(Number.isFinite(t.doneAt)?{doneAt:t.doneAt}:{}),...(okCr(t.created)?{created:t.created}:{})}));
}
