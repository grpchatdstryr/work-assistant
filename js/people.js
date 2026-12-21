/* work assistant: people. who you work with, a line on each, linked to cards.
 a person is {id, name, role, notes}. id is a short slug of the name (like "mike-jones")
 and never changes, so cards keep pointing at the right person after a rename.
 cards list people by id in t.people. with serve.py each person is data/people/<id>.md. */
const pplAll=()=>[...IT.people.values()].sort((a,c)=>String(a.name||a.id).localeCompare(String(c.name||c.id)));
const pplGet=k=>{if(!k)return null;const x=String(k);return IT.people.get(x)||pplAll().find(p=>String(p.name||'').toLowerCase()===x.toLowerCase())||null};
const pplName=k=>{const p=pplGet(k);return p?String(p.name||p.id):String(k)};
const pplOf=t=>(Array.isArray(t&&t.people)?t.people:[]).filter(Boolean);
const pplCards=id=>[...S.tasks.values()].filter(t=>pplOf(t).some(k=>{const p=pplGet(k);return p?p.id===id:k===id})&&!isArch(t));
function pplNewId(name){const base=String(name).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'person';let id=base,n=2;while(IT.people.has(id))id=base+'-'+n++;return id}
/* names typed in the card editor -> person ids. a name nobody has yet becomes a new person */
function pplIds(names){const out=[];(names||[]).forEach(nm=>{nm=String(nm).trim().slice(0,80);if(!nm)return;let p=pplGet(nm);if(!p&&!S.ro){p={id:pplNewId(nm),name:nm,role:'',notes:''};Items.put('people',p)}const id=p?p.id:nm;if(!out.includes(id))out.push(id)});return out}
const pplPill=k=>`<span class="pill ppl" title="${esc(pplName(k)+(pplGet(k)&&pplGet(k).role?': '+pplGet(k).role:''))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>${esc(pplName(k).split(/\s+/)[0])}</span>`;

/* sidebar panel */
function pplPanel(){const el=$('#ppl');if(!el)return;const l=pplAll();
 el.innerHTML=(l.length?`<ul class="pplist">${l.map(p=>{const n=pplCards(p.id).length;return `<li><button type="button" class="pplb" data-pid="${esc(p.id)}"><b>${esc(p.name||p.id)}</b>${p.role?`<small>${esc(p.role)}</small>`:''}${n?`<span class="n" title="${n} open card${n>1?'s':''}">${n}</span>`:''}</button></li>`}).join('')}</ul>`:'<p class="tlx">add the people you work with. link them to cards, so you and your AI know who is involved.</p>')+
 `<button type="button" class="lnk" data-padd${S.ro?' disabled':''}>+ add person</button>`;
 el.querySelectorAll('[data-pid]').forEach(x=>x.onclick=()=>personDlg(x.dataset.pid));
 const a=el.querySelector('[data-padd]');a&&(a.onclick=()=>personDlg(null))}

/* the people list as a popup (from the command palette, or on a phone) */
function peopleDlg(){const l=pplAll();
 open(`<div class="row"><h2>people <span class="n">${l.length}</span></h2><span class="sp"></span></div>
 <p class="tlx">who you work with, one line each. link them to cards in the card editor.</p>
 ${l.length?`<ul class="ibl">${l.map(p=>`<li><div><div class="ibt">${esc(p.name||p.id)}</div>${p.role?`<div class="tlx">${esc(p.role)}</div>`:''}</div><button type="button" data-pe="${esc(p.id)}">open</button></li>`).join('')}</ul>`:'<p class="tdempty">nobody yet.</p>'}
 <div class="row"><span class="sp"></span><button type="button" class="go" id="pnew"${S.ro?' disabled':''}>+ add person</button></div>`);
 $('#pnew').onclick=()=>personDlg(null);
 $('#dlg').querySelectorAll('[data-pe]').forEach(x=>x.onclick=()=>personDlg(x.dataset.pe))}

/* one person: name, one line on who they are, notes, and their open cards */
function personDlg(id){const p=id?IT.people.get(id):{name:'',role:'',notes:''};if(!p)return;const cs=id?pplCards(id):[];
 open(`<h2>${id?'person':'new person'}</h2><form id="pf" style="display:grid;gap:10px">
 <label>name<input id="p-name" required maxlength="80" value="${esc(p.name)}" autocomplete="off"></label>
 <label>who they are (one line, shows next to their name)<input id="p-role" maxlength="160" placeholder="like: network lead, approves firewall changes" value="${esc(p.role)}"></label>
 <label>notes<textarea id="p-notes" rows="4" placeholder="how they like to work, what they care about">${esc(p.notes)}</textarea></label>
 ${cs.length?`<div><h3 class="ph" style="margin:4px 0">open cards <span class="n">${cs.length}</span></h3><ul class="wl">${cs.map(t=>`<li><button type="button" class="wli" data-pt="${esc(t.id)}"><span>${esc(t.title)}</span><span class="pill st st-${esc(t.status)}">${esc(CN[t.status]||t.status)}</span><span class="pill">${esc((S.boards.get(t.board)||{}).name||'')}</span></button></li>`).join('')}</ul></div>`:''}
 ${id&&FILES.has('p:'+id)?`<p class="dts"><span class="fpath">file: data/${esc(FILES.get('p:'+id))}</span></p>`:''}
 <p id="perr" class="sm" role="alert"></p>
 <div class="edf">${id?`<button type="button" id="pdel" class="qb del"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>delete</button>`:''}<div class="edp" style="margin-left:auto"><button type="button" id="px" class="qb">cancel</button><button class="go"${S.ro?' disabled':''}>save</button></div></div></form>`);
 const read=()=>({name:$('#p-name').value.trim(),role:$('#p-role').value.trim(),notes:$('#p-notes').value.trim()});
 {const s0=JSON.stringify(read());DIRTY=()=>JSON.stringify(read())!==s0}
 $('#px').onclick=()=>tryClose();
 $('#dlg').querySelectorAll('[data-pt]').forEach(x=>x.onclick=()=>{const t=S.tasks.get(x.dataset.pt);if(!t)return;close();if(t.board!==S.cur){S.cur=t.board;render()}taskDlg(t.id)});
 $('#pf').onsubmit=e=>{e.preventDefault();const v=read();if(!v.name){$('#perr').textContent='add a name first.';return}
  const dup=pplAll().find(x=>x.id!==id&&String(x.name||'').toLowerCase()===v.name.toLowerCase());if(dup){$('#perr').textContent=`${dup.name} is already on the list.`;return}
  const pid=id||pplNewId(v.name);Items.put('people',{...(id?p:{}),id:pid,...v});close();toast(id?'saved':'added '+v.name)};
 if(id)$('#pdel').onclick=()=>{const x=$('#pdel');if(!x.dataset.sure){x.dataset.sure=1;x.lastChild.textContent='tap again to delete';x.classList.add('sure');return}
  close();const was={...p},linked=[...S.tasks.values()].filter(t=>pplOf(t).includes(id));Items.drop('people',id);linked.forEach(t=>put('t',{...t,people:pplOf(t).filter(k=>k!==id)}));
  toast('removed '+(was.name||id),()=>{Items.put('people',was);linked.forEach(t=>{const x=S.tasks.get(t.id);x&&put('t',{...x,people:[...new Set([...pplOf(x),id])]})})})}}

/* the people box in the card editor: suggests names as you type */
function pplField(inp,box){const draw=()=>{const parts=inp.value.split(','),q=parts[parts.length-1].trim().toLowerCase(),have=parts.map(x=>x.trim().toLowerCase());
  const l=pplAll().filter(p=>!have.includes(String(p.name).toLowerCase())&&(!q||String(p.name).toLowerCase().includes(q))).slice(0,8);
  box.innerHTML=l.map(p=>`<button type="button" class="tgo" data-ppick="${esc(p.name)}" title="${esc(p.role||'')}">${esc(p.name)}</button>`).join('')+(q&&!pplGet(q)?`<span class="tgnew">new person: ${esc(parts[parts.length-1].trim())}</span>`:'')};
 inp.addEventListener('input',draw);inp.addEventListener('focus',draw);
 box.addEventListener('click',e=>{const x=e.target.closest('[data-ppick]');if(!x)return;const parts=inp.value.split(',').map(v=>v.trim()).filter(Boolean);
  if(parts.length&&!/,\s*$/.test(inp.value)&&!pplGet(parts[parts.length-1]))parts.pop();if(!parts.includes(x.dataset.ppick))parts.push(x.dataset.ppick);inp.value=parts.join(', ')+', ';draw();inp.focus()});
 box.innerHTML=''}
