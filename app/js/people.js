/* work assistant: people. who you work with on a board, a line on each, linked to that board's cards.
 every board has its own list: b.people = [{id, name, role, notes}]. id is a short slug of the name
 (like "mike-jones") and never changes, so cards keep pointing at the right person after a rename.
 cards list people by id in t.people. with serve.py each person is data/boards/<board>/people/<id>.md. */
const bOf=b=>typeof b==='string'?S.boards.get(b):(b||cur());
const pplAll=b=>{b=bOf(b);return(b&&Array.isArray(b.people)?b.people.filter(p=>p&&p.id):[]).sort((a,c)=>String(a.name||a.id).localeCompare(String(c.name||c.id)))};
const pplGet=(k,b)=>{if(!k)return null;const x=String(k),l=pplAll(b);return l.find(p=>p.id===x)||l.find(p=>String(p.name||'').toLowerCase()===x.toLowerCase())||null};
const pplName=(k,b)=>{const p=pplGet(k,b);return p?String(p.name||p.id):String(k)};
const pplOf=t=>(Array.isArray(t&&t.people)?t.people:[]).filter(Boolean);
const pplCards=(id,b)=>{b=bOf(b);return b?allTasksOf(b.id).filter(t=>pplOf(t).some(k=>{const p=pplGet(k,b);return p?p.id===id:k===id})&&!isArch(t)):[]};
function pplNewId(name,b){const base=String(name).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'person',have=new Set(pplAll(b).map(p=>p.id));let id=base,n=2;while(have.has(id))id=base+'-'+n++;return id}
/* save or remove one person on a board */
function pplPut(b,p){b=bOf(b);if(!b||S.ro)return;const x=S.boards.get(b.id)||b;put('b',{...x,people:[...pplAll(x).filter(q=>q.id!==p.id),p]})}
function pplDrop(b,id){b=bOf(b);if(!b||S.ro)return;const x=S.boards.get(b.id)||b;put('b',{...x,people:pplAll(x).filter(q=>q.id!==id)})}
/* names typed in the card editor -> person ids on that board. a name nobody has yet becomes a new person */
function pplIds(names,b){b=bOf(b);const out=[];(names||[]).forEach(nm=>{nm=String(nm).trim().slice(0,80);if(!nm)return;let p=pplGet(nm,b);if(!p&&b&&!S.ro){p={id:pplNewId(nm,b),name:nm,role:'',notes:''};pplPut(b,p)}const id=p?p.id:nm;if(!out.includes(id))out.push(id)});return out}
const pplPill=(k,b)=>{const p=pplGet(k,b);return `<span class="pill ppl"${p?` data-pid="${esc(p.id)}"`:''} title="${esc(pplName(k,b)+(p&&p.role?': '+p.role:''))} · click to open"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>${esc(pplName(k,b).split(/\s+/)[0])}</span>`};

/* sidebar panel: this board's people */
function pplPanel(){const el=$('#ppl');if(!el)return;const b=cur(),l=pplAll(b);
 el.innerHTML=(l.length?`<ul class="pplist">${l.map(p=>{const n=pplCards(p.id,b).length;return `<li><button type="button" class="pplb" data-pid="${esc(p.id)}"><b>${esc(p.name||p.id)}</b>${p.role?`<small>${esc(p.role)}</small>`:''}${n?`<span class="n" title="${n} open card${n>1?'s':''}">${n}</span>`:''}</button></li>`}).join('')}</ul>`:'<p class="tlx">add the people you work with on this board. link them to cards, so you and your AI know who is involved.</p>')+
 `<button type="button" class="lnk" data-padd${S.ro||!b?' disabled':''}>+ add person</button>`;
 el.querySelectorAll('[data-pid]').forEach(x=>x.onclick=()=>personDlg(x.dataset.pid));
 const a=el.querySelector('[data-padd]');a&&(a.onclick=()=>personDlg(null))}

/* this board's people as a popup (from the command palette, or on a phone) */
function peopleDlg(){const b=cur();if(!b)return;const l=pplAll(b);
 open(`<div class="row"><h2>people <span class="n">${l.length}</span></h2><span class="sp"></span></div>
 <p class="tlx">who you work with on ${esc(b.name)}, one line each. link them to cards in the card editor.</p>
 ${l.length?`<ul class="ibl">${l.map(p=>`<li><div><div class="ibt">${esc(p.name||p.id)}</div>${p.role?`<div class="tlx">${esc(p.role)}</div>`:''}</div><button type="button" data-pe="${esc(p.id)}">open</button></li>`).join('')}</ul>`:'<p class="tdempty">nobody on this board yet.</p>'}
 <div class="row"><span class="sp"></span><button type="button" class="go" id="pnew"${S.ro?' disabled':''}>+ add person</button></div>`);
 $('#pnew').onclick=()=>personDlg(null);
 $('#dlg').querySelectorAll('[data-pe]').forEach(x=>x.onclick=()=>personDlg(x.dataset.pe))}

/* one person on the current board: name, one line on who they are, notes, and their open cards */
function personDlg(id,bid,back){const b=bid?S.boards.get(bid):cur();if(!b)return;const p=id?pplGet(id,b):{name:'',role:'',notes:''};if(!p)return;const cs=id?pplCards(id,b):[];
 open(`<h2>${id?'person':'new person'}</h2><form id="pf" style="display:grid;gap:10px">
 <label>name<input id="p-name" required maxlength="80" value="${esc(p.name)}" autocomplete="off"></label>
 <label>who they are (one line, shows next to their name)<input id="p-role" maxlength="160" placeholder="like: network lead, approves firewall changes" value="${esc(p.role)}"></label>
 <label>notes<textarea id="p-notes" rows="4" placeholder="how they like to work, what they care about">${esc(p.notes)}</textarea></label>
 ${cs.length?`<div><h3 class="ph" style="margin:4px 0">open cards <span class="n">${cs.length}</span></h3><ul class="wl">${cs.map(t=>`<li><button type="button" class="wli" data-pt="${esc(t.id)}"><span>${esc(t.title)}</span><span class="pill st st-${esc(t.status)}">${esc(CN[t.status]||t.status)}</span></button></li>`).join('')}</ul></div>`:''}
 ${id&&p.file?`<p class="dts"><span class="fpath">file: data/${esc(p.file)}</span></p>`:''}
 <p id="perr" class="sm" role="alert"></p>
 ${edFoot({del:!!id,delId:'pdel',xId:'px',ro:S.ro})}</form>`);
 if(back)AFTER=back;
 const read=()=>({name:$('#p-name').value.trim(),role:$('#p-role').value.trim(),notes:$('#p-notes').value.trim()});
 {const s0=JSON.stringify(read());DIRTY=()=>JSON.stringify(read())!==s0}
 $('#px').onclick=()=>tryClose();
 $('#dlg').querySelectorAll('[data-pt]').forEach(x=>x.onclick=()=>{AFTER=null;close();taskDlg(x.dataset.pt)});
 $('#pf').onsubmit=e=>{e.preventDefault();const v=read();if(!v.name){$('#perr').textContent='add a name first.';return}
  const dup=pplAll(b).find(x=>x.id!==id&&String(x.name||'').toLowerCase()===v.name.toLowerCase());if(dup){$('#perr').textContent=`${dup.name} is already on this board.`;return}
  const {file,...keep}=id?p:{};pplPut(b,{...keep,id:id||pplNewId(v.name,b),...v});close();toast(id?'saved':'added '+v.name)};
 if(id)$('#pdel').onclick=()=>{const x=$('#pdel');if(!x.dataset.sure){x.dataset.sure=1;x.lastChild.textContent='tap again to delete';x.classList.add('sure');return}
  close();const {file,...was}=p,linked=allTasksOf(b.id).filter(t=>pplOf(t).includes(id));pplDrop(b,id);linked.forEach(t=>put('t',{...t,people:pplOf(t).filter(k=>k!==id)}));
  toast('removed '+(was.name||id),()=>{pplPut(b.id,was);linked.forEach(t=>{const y=S.tasks.get(t.id);y&&put('t',{...y,people:[...new Set([...pplOf(y),id])]})})})}}

/* the people box in the card editor: suggests this board's people as you type */
function pplField(inp,box,b){const draw=()=>{const parts=inp.value.split(','),q=parts[parts.length-1].trim().toLowerCase(),have=parts.map(x=>x.trim().toLowerCase());
  const l=pplAll(b).filter(p=>!have.includes(String(p.name).toLowerCase())&&(!q||String(p.name).toLowerCase().includes(q))).slice(0,8);
  box.innerHTML=l.map(p=>`<button type="button" class="tgo" data-ppick="${esc(p.name)}" title="${esc(p.role||'')}">${esc(p.name)}</button>`).join('')+(q&&!pplGet(q,b)?`<span class="tgnew">new person: ${esc(parts[parts.length-1].trim())}</span>`:'')};
 inp.addEventListener('input',draw);inp.addEventListener('focus',draw);
 box.addEventListener('click',e=>{const x=e.target.closest('[data-ppick]');if(!x)return;const parts=inp.value.split(',').map(v=>v.trim()).filter(Boolean);
  if(parts.length&&!/,\s*$/.test(inp.value)&&!pplGet(parts[parts.length-1],b))parts.pop();if(!parts.includes(x.dataset.ppick))parts.push(x.dataset.ppick);inp.value=parts.join(', ')+', ';draw();inp.focus()});
 box.innerHTML=''}

/* people and inbox notes kept in this browser by an earlier version, when they were shared by every board.
 inbox notes go back to the board they came from; a person goes to each board whose cards link them,
 or to the first board. runs once, only for boards saved in this browser. */
function sharedMove(){if(STORE!==BrowserStore||S.ro||!S.loaded.b||!boards().length)return;const P=ls.get('wa-people'),I=ls.get('wa-inbox');if(P==null&&I==null)return;
 try{localStorage.removeItem('wa-people');localStorage.removeItem('wa-inbox')}catch(e){return}/* first, so the renders below don't run this again */
 let pl=[],il=[];try{pl=JSON.parse(P||'[]')}catch(e){}try{il=JSON.parse(I||'[]')}catch(e){}const first=boards()[0];
 (Array.isArray(il)?il:[]).forEach(x=>{if(!x||!String(x.text||'').trim())return;const b=S.boards.get(x.board)||first,y=S.boards.get(b.id);const {board,...n}=x;put('b',{...y,inbox:[...(Array.isArray(y.inbox)?y.inbox:[]).filter(z=>z.id!==n.id),n]})});
 (Array.isArray(pl)?pl:[]).forEach(p=>{if(!p||!p.id)return;const on=boards().filter(b=>allTasksOf(b.id).some(t=>pplOf(t).includes(p.id)));(on.length?on:[first]).forEach(b=>{if(!pplGet(p.id,b))pplPut(b,p)})});}

/* a person on a card: click to read or add notes about them, like tags */
document.addEventListener('click',e=>{const g=e.target.closest('.card .pill.ppl[data-pid]');if(!g||Date.now()<noClickUntil||g.closest('#dlg'))return;e.stopPropagation();e.preventDefault();const c=g.closest('.card'),t=S.tasks.get(c.dataset.id||c.dataset.tdid);personDlg(g.dataset.pid,t?t.board:null)},true);
