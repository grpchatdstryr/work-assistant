/* work assistant: typing help. links to other cards ([[card]]), people in text (@person), the pick list at the cursor, bold and italic keys */
/* ---- card links
 in the file a link is plain text: [[card id|card name]]. the id is what counts, the name is there so the file reads well.
 the screen always shows the card's name as it is now. also understood: [[card id]], [[the exact title]],
 [[file name of the card]], and a bare card id. links only ever point to cards on the same board.
 people work the same way: @person-id in the file (like @mike-jones), their name on screen. an @ that is nobody on this board stays plain text. */
const CLICO='<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="18" height="14" x="3" y="5" rx="2"/><path d="M7 10h10M7 14h6"/></svg>',CLDONE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const CLKEYS=['summary','why','goal','handoff','done','next','blockers','review'];
const ATRE=/(^|[^\w.@\/\-])@([\w\-]*)$/;
const atGet=(k,bid)=>{k=String(k).toLowerCase();return pplAll(bid).find(p=>String(p.id).toLowerCase()===k)||null},atName=p=>String(p.name||p.id);
const clName=t=>noOb(t.title)||String(t.title||'untitled');
function clGet(ref,bid){bid=bid||(cur()||{}).id;const r=String(ref||'').trim().replace(/\.md$/i,'');if(!r||!bid)return null;const on=t=>t&&t.board===bid?t:null;
 const i=r.lastIndexOf('--'),t=on(S.tasks.get(r))||(i>0?on(S.tasks.get(r.slice(i+2))):null);if(t)return t;
 const l=r.toLowerCase(),hit=allTasksOf(bid).filter(x=>String(x.title||'').trim().toLowerCase()===l);return hit.length===1?hit[0]:null}
/* text -> [text, link, text, ...]. a link is {t: card}, {p: person, name}, or {name} when its card is gone. at and raw say where it sits in the text */
function clParts(s,bid){s=String(s??'');bid=bid||(cur()||{}).id;const out=[],re=/\[\[([^\[\]|\n]{1,120})(?:\|([^\[\]\n]{0,200}))?\]\]|t[a-z0-9]{9,15}|@([A-Za-z0-9](?:[\w\-]*[A-Za-z0-9])?)/g;let last=0,m;
 while((m=re.exec(s))){let x=null;
  if(m[1]!==undefined){const t=clGet(m[1],bid);if(t)x={t};else if((m[2]||'').trim())x={name:m[2].trim()}}
  else if(m[3]!==undefined){if(!/[\w.@\/\-]/.test(s[m.index-1]||' ')&&!/^(\w|@|\.\w)/.test(s.slice(re.lastIndex,re.lastIndex+2))){const p=atGet(m[3],bid);if(p)x={p,name:atName(p)}}}
  else if(/\d/.test(m[0])&&!/[\w\-\/.=#?&%@]/.test(s[m.index-1]||' ')&&!/^(\w|-|\.md)/.test(s.slice(re.lastIndex,re.lastIndex+3))){const t=S.tasks.get(m[0]);if(t&&t.board===bid)x={t}}
  if(!x)continue;out.push(s.slice(last,m.index),{...x,at:m.index,raw:m[0]});last=re.lastIndex}
 out.push(s.slice(last));return out}
const clHas=s=>clParts(s).length>1;
const clA=x=>{if(x.p)return `<a class="lk cl atp" data-at="${esc(x.p.id)}" role="link" tabindex="0" title="${esc(x.name+(x.p.role?': '+x.p.role:''))} · click to open">${PSVG}<span>${esc(x.name)}</span></a>`;if(!x.t)return `<span class="clno" title="this card is not on this board any more">${esc(x.name)}</span>`;const t=x.t,dn=t.status==='done';
 return `<a class="lk cl${dn?' dn':''}" data-cl="${esc(t.id)}" role="link" tabindex="0" title="open this card. it is ${dn?'done':'in '+esc(colName(stOf(t)).replace(/^in /,''))}">${dn?CLDONE:CLICO}<span>${esc(clName(t))}</span></a>`};
/* links as plain words, for places that show no links. ids: true adds the id, so an AI can find the card */
const clTxt=(s,bid,ids)=>clParts(s,bid).map(p=>typeof p==='string'?p:p.t?clName(p.t)+(ids?` (card ${p.t.id})`:''):p.name).join('');
/* cards that link to this one */
const clBack=(id,bid)=>allTasksOf(bid).filter(t=>t.id!==id&&CLKEYS.some(k=>clParts(t[k],bid).some(p=>p.t&&p.t.id===id)));
/* the name kept in a link follows the card: used when the editor opens, so you never edit an old name */
const clAlias=t=>{const n=clName(t).replace(/[\[\]|\n]+/g,' ').replace(/\s+/g,' ').trim();return n.length>60?n.slice(0,59).trim()+'…':n};
const clLink=t=>`[[${t.id}|${clAlias(t)}]]`;
const clFresh=(s,bid)=>clParts(s,bid).map(p=>typeof p==='string'?p:p.t&&/\|/.test(p.raw)?clLink(p.t):p.raw).join('');
/* people named in a text, and the card's people with the newly named ones added */
const atIds=(s,bid)=>[...new Set(clParts(s,bid).filter(x=>x.p).map(x=>x.p.id))];
const atAdd=(t,was,now)=>{const old=atIds(was,t.board);return[...new Set([...pplOf(t),...atIds(now,t.board).filter(i=>!old.includes(i)&&!pplOf(t).some(k=>(pplGet(k,t.board)||{}).id===i))])]};
function atOpen(id){const from=$('#tf')&&$('#tf').dataset.tid;if(!$('#dlg').hidden&&DIRTY&&DIRTY()){const e=$('#terr');if(e){e.textContent='save the card first, then open the person.';e.scrollIntoView({block:'nearest'})}return}
 personDlg(id,S.cur,from?()=>taskDlg(from):null)}
/* click a link: open that card. from inside a card, closing it brings you back */
function clOpen(id){const t=S.tasks.get(id);if(!t)return;const from=$('#tf')&&$('#tf').dataset.tid;
 if(!$('#dlg').hidden&&DIRTY&&DIRTY()){const e=$('#terr');if(e){e.textContent='save the card first, then open the other one.';e.scrollIntoView({block:'nearest'})}return}
 taskDlg(id,null,from&&from!==id?()=>taskDlg(from):null)}
document.addEventListener('click',e=>{const a=e.target.closest('[data-cl],[data-at]');if(!a)return;e.preventDefault();e.stopImmediatePropagation();/* or the next step line would open for editing too */if(Date.now()<noClickUntil)return;a.dataset.at?atOpen(a.dataset.at):clOpen(a.dataset.cl)},true);
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.ctrlKey||e.metaKey||!e.target.matches||!e.target.matches('a[data-cl],a[data-at]'))return;e.preventDefault();e.stopImmediatePropagation();e.target.dataset.at?atOpen(e.target.dataset.at):clOpen(e.target.dataset.cl)},true);

/* one-line boxes show their links as links until you click in, like the big text boxes do */
function clWire(ids){ids.forEach(id=>{const i=document.getElementById(id);if(!i)return;const v=document.createElement('div');v.className='mdv clv';v.tabIndex=0;v.setAttribute('role','button');v.setAttribute('aria-label','text with a card link, click to edit');v.hidden=true;i.after(v);
  const show=()=>{const on=document.activeElement!==i&&clHas(i.value);v.hidden=!on;i.hidden=on;if(on)v.innerHTML=lnk(i.value)};
  const edit=()=>{v.hidden=true;i.hidden=false;i.focus();i.setSelectionRange(i.value.length,i.value.length)};
  v.addEventListener('click',e=>{if(e.target.closest('a'))return;e.preventDefault();edit()});
  v.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target===v&&!e.ctrlKey&&!e.metaKey){e.preventDefault();edit()}});
  i.addEventListener('blur',()=>setTimeout(()=>{if(document.contains(i))show()},80));show()})}

/* put text in a box the way typing does, so undo (ctrl z) still works */
function insText(el,txt,a,z){el.focus({preventScroll:true});el.setSelectionRange(a,z);let ok=false;try{ok=txt===''?document.execCommand('delete'):document.execCommand('insertText',false,txt)}catch(e){}
 if(!ok){el.setRangeText(txt,a,z,'end');el.dispatchEvent(new Event('input',{bubbles:true}))}}

/* ---- the pick list. type [[ in a card's text boxes and pick a card, or @ and pick a person. "blocked on" also offers cards as you type plain words */
const CLF=new Set([...CLKEYS.map(k=>'t-'+k),'blk-in','bdesc']),clOn=el=>!!el&&!!el.matches&&el.matches('input,textarea')&&(CLF.has(el.id)||el.id==='t-title'||el.classList.contains('nxi'));
const atFind=q=>{q=q.toLowerCase();const n=p=>atName(p).toLowerCase(),w=p=>(n(p)+' '+String(p.id).toLowerCase()).split(/[\s\-_]+/);return pplAll(cur()).filter(p=>!q||String(p.id).toLowerCase().startsWith(q)||w(p).some(x=>x.startsWith(q))).sort((x,y)=>n(y).startsWith(q)-n(x).startsWith(q)).slice(0,7)};
const CLP={el:null,ppl:false,items:[],i:-1,a:0,z:0};
function clFind(q,strict){const b=cur();if(!b)return[];const f=$('#tf'),self=(f&&!$('#dlg').hidden&&f.dataset.tid)||'';q=q.trim().toLowerCase();const ws=q.split(/\s+/);
 const sc=t=>{const n=clName(t).toLowerCase(),id=t.id.toLowerCase(),w=n.split(/[^\p{L}\p{N}]+/u);if(!q)return t.status==='done'?0:1;
  let s=id===q?100:q.length>3&&id.startsWith(q)?90:n.startsWith(q)?80:(' '+n).includes(' '+q)?70:ws.every(x=>w.some(y=>y.startsWith(x)))?60:!strict&&n.includes(q)?40:0;return s?s-(isArch(t)?20:t.status==='done'?10:0):0};
 return allTasksOf(b.id).filter(t=>t.id!==self).map(t=>[sc(t),t]).filter(x=>x[0]>0).sort((x,y)=>y[0]-x[0]||(y[1].updated||0)-(x[1].updated||0)).slice(0,7).map(x=>x[1])}
function clpClose(){if(!CLP.el)return;CLP.el.removeAttribute('aria-activedescendant');CLP.el=null;CLP.items=[];const d=$('#clp');if(d)d.hidden=true}
function clpUpd(el){if(S.ro||!clOn(el)||document.activeElement!==el||el.selectionStart!==el.selectionEnd){clpClose();return}
 const v=el.value,pos=el.selectionStart,pre=v.slice(0,pos),tt=el.id==='t-title',m=!tt&&/\[\[([^\[\]|\n]{0,60})$/.exec(pre),at=!m&&ATRE.exec(pre),who=at?atFind(at[2]):[];let items=null,i=-1,a=pos,z=pos;
 if(m){items=clFind(m[1]);i=items.length?0:-1;a=pos-m[0].length;if(v.slice(pos,pos+2)===']]')z=pos+2}
 else if(who.length){items=who;i=0;a=pos-at[2].length-1}
 else if((el.id==='t-blockers'||el.id==='blk-in')&&/\S$/.test(pre)){const w=[...pre.matchAll(/\S+/g)];
  for(let n=Math.min(5,w.length);n>=1;n--){const at=w[w.length-n].index,q=pre.slice(at);if(q.length<3||/[\[\]|]/.test(q))continue;const l=clFind(q,true);if(l.length){items=l;a=at;break}}}
 if(!items||(!m&&!items.length)){clpClose();return}
 Object.assign(CLP,{el,items,i,a,z,ppl:who.length>0});clpDraw()}
function clpDraw(){let d=$('#clp');if(!d){d=document.createElement('div');d.id='clp';d.className='qd clp';d.setAttribute('role','listbox');d.setAttribute('aria-label','cards on this board');document.body.append(d);
  d.addEventListener('mousedown',e=>e.preventDefault());d.addEventListener('click',e=>{const o=e.target.closest('[data-n]');if(o)clpPick(+o.dataset.n)})}
 d.innerHTML=`<div class="qdg">${CLP.ppl?'people on this board':'link a card'}</div>`+(CLP.items.map((t,n)=>CLP.ppl?`<div class="qdi${n===CLP.i?' on':''}" role="option" id="clo${n}" aria-selected="${n===CLP.i}" data-n="${n}">${PSVG}<span>${esc(atName(t))}</span><small>${esc(t.role||'')}</small></div>`:`<div class="qdi${n===CLP.i?' on':''}" role="option" id="clo${n}" aria-selected="${n===CLP.i}" data-n="${n}">${t.status==='done'?CLDONE:CLICO}<span>${esc(clName(t))}</span><small>${esc(isArch(t)?'archive':colName(stOf(t)))}</small></div>`).join('')||'<div class="clq">no card on this board matches</div>');
 d.hidden=false;const el=CLP.el;if(CLP.i>=0)el.setAttribute('aria-activedescendant','clo'+CLP.i);else el.removeAttribute('aria-activedescendant');
 const r=el.getBoundingClientRect(),w=Math.min(360,innerWidth-16),lh=parseFloat(getComputedStyle(el).lineHeight)||20;let top=r.top,bot=r.bottom;
 if(el.tagName==='TEXTAREA'){top=r.top+caretY(el,CLP.a)-el.scrollTop;bot=top+lh}
 d.style.width=w+'px';d.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';const h=d.offsetHeight,y=bot+6;d.style.top=Math.max(8,y+h>innerHeight-8?top-h-6:y)+'px';
 const on=d.querySelector('.on');on&&on.scrollIntoView({block:'nearest'})}
function clpPick(n){const t=CLP.items[n],{el,a,z}=CLP;if(!t||!el)return;if(CLP.ppl){atPick(t,el,a,z);return}const room=el.maxLength>0?el.maxLength-(el.value.length-(z-a)):1e9,s=[clLink(t),`[[${t.id}]]`].find(x=>x.length<=room);clpClose();
 if(!s){toast('no room left in this box for a link');return}insText(el,s,a,z);clpClose()}
/* a picked person goes in the text and on the card. in a title it's just their name, the same as quick add */
function atPick(p,el,a,z){clpClose();const sp=/^[\s,.;:!?)]/.test(el.value.slice(z))?'':' ',s=(el.id==='t-title'?atName(p):'@'+p.id)+sp;if(el.maxLength>0&&el.value.length-(z-a)+s.length>el.maxLength){toast('no room left in this box for a name');return}
 insText(el,s,a,z);clpClose();const f=$('#tf');if(f&&f._at&&f.contains(el)){f._at.add(p.id);f._ppl(atName(p))}}
document.addEventListener('input',e=>{if(clOn(e.target))clpUpd(e.target);else if(CLP.el)clpClose()});
document.addEventListener('click',e=>{if(CLP.el&&e.target!==CLP.el&&!e.target.closest('#clp'))clpClose();else if(CLP.el&&e.target===CLP.el)clpUpd(CLP.el)});
document.addEventListener('focusout',e=>{if(e.target===CLP.el)clpClose()});
addEventListener('scroll',e=>{if(CLP.el&&!(e.target.closest&&e.target.closest('#clp'))&&e.target!==CLP.el)clpDraw()},{passive:true,capture:true});
document.addEventListener('keydown',e=>{if(!CLP.el||e.target!==CLP.el||e.isComposing)return;const n=CLP.items.length,eat=()=>{e.preventDefault();e.stopImmediatePropagation()};
 if((e.key==='ArrowDown'||e.key==='ArrowUp')&&n){eat();CLP.i=e.key==='ArrowDown'?(CLP.i+1)%n:(CLP.i<=0?n-1:CLP.i-1);clpDraw()}
 else if((e.key==='Enter'||e.key==='Tab')&&CLP.i>=0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){eat();clpPick(CLP.i)}
 else if(e.key==='Escape'){eat();clpClose()}
 else if(/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key))setTimeout(()=>CLP.el&&clpUpd(CLP.el),0)},true);

/* ---- bold and italic: ctrl/cmd b and ctrl/cmd i in the text boxes that show markdown.
 puts ** or * around what you highlighted (or the word you're on). the same keys take it off again. many lines work too. */
const FMT=new Set(['t-goal','t-handoff','t-done','t-review','bdesc']);
const FMPRE=/^\s*(?:#{1,6}\s+|[-*+] \[[ xX]\] |[-*+]\s+|\d+[.)]\s+|>\s?)?/;
/* where bold (or italic) sits in one line: [{o: opening mark, c: closing mark}] */
function fmtSpans(l,bold){const out=[],p=FMPRE.exec(l)[0].length;let s=' '.repeat(p)+l.slice(p),m;
 if(bold){const re=/\*\*(.+?)\*\*(?!\*)/g;while((m=re.exec(s)))out.push({o:m.index,c:re.lastIndex-2});return out}
 s=s.replace(/\*\*/g,'\u0001\u0001');const re=/(^|[^\w*])\*(?!\s)([^*\n]+?)\*(?!\w)/g;while((m=re.exec(s))){const o=m.index+m[1].length;out.push({o,c:re.lastIndex-1});re.lastIndex--}return out}
/* one line, the highlighted part a..z. on: null just says if it is all marked already; true or false marks or unmarks it */
function fmtLine(l,a,z,bold,on){const n=bold?2:1,mk='*'.repeat(n),p=FMPRE.exec(l)[0].length;a=Math.max(a,p);z=Math.max(z,a);
 while(a<z&&/\s/.test(l[a]))a++;while(z>a&&/\s/.test(l[z-1]))z--;if(a>=z)return on===null?null:{l,a,z};
 const re=/\[\[[^\[\]\n]+\]\]|@[\w\-]+/g;let m;while((m=re.exec(l)))if(m.index<z&&re.lastIndex>a){a=Math.min(a,m.index);z=Math.max(z,re.lastIndex)}/* never cut a link or a name in half */
 let x=a,y=z;while(x<y&&l[x]==='*')x++;while(y>x&&l[y-1]==='*')y--;if(x>=y)return on===null?null:{l,a,z};
 const sp=fmtSpans(l,bold),hit=sp.filter(s=>s.o<y&&s.c+n>x),all=hit.some(s=>s.o<=x&&y<=s.c+n);
 if(on===null)return all;if(on===all)return{l,a:x,z:y};
 const del=new Set();hit.forEach(s=>{for(let k=0;k<n;k++){del.add(s.o+k);del.add(s.c+k)}});
 let A=x,Z=y;if(on){hit.forEach(s=>{A=Math.min(A,s.o);Z=Math.max(Z,s.c+n)});
  while(l[A-1]==='*'&&l[Z]==='*'&&!del.has(A-1)&&!del.has(Z)&&A-1>=p&&bold){A--;Z++}
  if(!bold){while(A>p&&/\w/.test(l[A-1]))A--;while(Z<l.length&&/\w/.test(l[Z]))Z++}}
 let out='',na=0,nz=0;for(let k=0;k<=l.length;k++){if(on&&k===Z)out+=mk;if(on&&k===A)out+=mk;if(k===x)na=out.length;if(k===y)nz=out.length-(on&&k===Z?n:0);if(k<l.length&&!del.has(k))out+=l[k]}
 return{l:out,a:na,z:nz}}
function fmtToggle(el,bold){const v=el.value,mk=bold?'**':'*';let a=el.selectionStart,z=el.selectionEnd,car=-1;
 if(a===z){const at=a;if(v.slice(a-mk.length,a)===mk&&v.slice(a,a+mk.length)===mk&&v[a-mk.length-1]!=='*'&&v[a+mk.length]!=='*'){insText(el,'',a-mk.length,a+mk.length);return}
  while(a>0&&/[^\s*\[\]|]/.test(v[a-1]))a--;while(z<v.length&&/[^\s*\[\]|]/.test(v[z]))z++;
  if(a===z){insText(el,mk+mk,a,a);el.setSelectionRange(a+mk.length,a+mk.length);return}car=at-a}
 const s=v.lastIndexOf('\n',a-1)+1;let e=v.indexOf('\n',z>a&&v[z-1]==='\n'?z-1:z);if(e<0)e=v.length;z=Math.min(z,e);
 const L=v.slice(s,e).split('\n');let at=s;const rows=L.map(l=>{const r=[l,Math.max(0,a-at),Math.min(l.length,z-at)];at+=l.length+1;return r});
 const st=rows.map(r=>r[2]>r[1]?fmtLine(...r,bold,null):null).filter(x=>x!==null);if(!st.length)return;const on=!st.every(Boolean);
 let pos=s,na=-1,nz=0;const out=rows.map(r=>{const x=r[2]>r[1]?fmtLine(...r,bold,on):{l:r[0],a:0,z:0};if(x.z>x.a){if(na<0)na=pos+x.a;nz=pos+x.z}pos+=x.l.length+1;return x.l}).join('\n');
 const bx=el.closest('.box'),y=el.scrollTop,by=bx&&bx.scrollTop;insText(el,out,s,e);el.scrollTop=y;if(bx)bx.scrollTop=by;
 if(car>=0)el.setSelectionRange(Math.min(na+car,nz),Math.min(na+car,nz));else el.setSelectionRange(na,nz)}
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||e.isComposing)return;const k=e.key.toLowerCase();if((k!=='b'&&k!=='i')||!FMT.has(e.target.id)||e.target.tagName!=='TEXTAREA'||e.target.readOnly||e.target.disabled)return;e.preventDefault();fmtToggle(e.target,k==='b')});
