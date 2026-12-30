/* work assistant: storage adapter: browser, claude, local server (serve.py). put(), drop(), boot() */
/* ================= storage adapter =================
 the screen code never talks to storage. it calls put(), drop() and boot() only.
 a store is a small object: name, start() loads data into S.boards and S.tasks,
 save(kind,id,body) and remove(kind,id). kind is 'b' (board) or 't' (task).
 to keep data somewhere new, write one more store with the same four parts and
 choose it in pickStore().
 - BrowserStore: this browser's localStorage. used when you open index.html
   yourself or host it on any static site. nothing leaves the device.
 - ClaudeStore: claude's page storage, used only when the page runs inside claude.
 - ServerStore: markdown files in a folder, used when serve.py serves the page on this computer,
   and in the desktop app (src-tauri/), where js/folder.js answers the same calls from the folder you picked.
   one folder per board, one .md file per card (data/boards/<board>/cards/). serve.py turns the
   files into the same {board, tasks} shape the other stores use, so the screen code never
   sees the difference. edits made to the files outside the app show up within a few seconds.
 each board keeps its own people (b.people) and quick inbox (b.inbox) as lists on the board,
 so every store saves them with the board. serve.py writes them as files in the board's folder. */
const colOf=kind=>kind==='b'?'boards':'tasks';
const BrowserStore={name:'local',
 start(){S.mode='local';S.err='';const first=ls.get('wa-local')===null&&ls.get('wa-demo')!=='1';try{const d=JSON.parse(ls.get('wa-local')||'{}');(d.boards||[]).forEach(b=>S.boards.set(b.id,b));(d.tasks||[]).forEach(x=>S.tasks.set(x.id,x))}catch(e){}S.loaded.b=S.loaded.t=true;render();if(first&&!S.boards.size){ls.set('wa-demo','1');demoBoards()}},
 save(){ls.set('wa-local',JSON.stringify({boards:[...S.boards.values()],tasks:[...S.tasks.values()]}))},
 remove(){this.save()}};
const ClaudeStore={name:'db',db:null,
 start(){const listen=(name,map,key)=>this.db.collection(name).onSnapshot(s=>{map.clear();s.docs.forEach(d=>map.set(d.id,{id:d.id,...d.data()}));if(!s.metadata.fromCache)S.loaded[key]=true;S.mode='db';render()},e=>{S.err='lost connection to saved data. reload the page to try again.';render()});
  listen('boards',S.boards,'b');listen('tasks',S.tasks,'t')},
 save(kind,id,body){return this.db.collection(colOf(kind)).doc(id).set(body)},
 remove(kind,id){return this.db.collection(colOf(kind)).doc(id).delete()}};
const SH={'Content-Type':'application/json','X-Work-Assistant':'1'};
const sapi=async(path,o={})=>{let r;try{r=await wfetch(path,{cache:'no-store',...o,headers:{...SH,...DIRH(),...(o.headers||{})}})}catch(e){throw new Error(NOSRV())}
 let d={};try{d=await r.json()}catch(e){}if(r.status===412)throw ServerStore.moved(d.data,!!o.method);if(r.status===409){const x=new Error('changed on disk');x.code='conflict';throw x}if(!r.ok)throw new Error(d.error||('server said '+r.status));return d};
const bUrl=bid=>'api/board/'+encodeURIComponent(bid);
const ServerStore={name:'files',ver:{},tb:new Map(),chg:{},q:{},bad:{},busy:0,polling:0,
 /* deleted boards wait in trash/. gone: board id -> its key in the trash, for undo. nTrash: how many, for the board menu */
 gone:{},nTrash:0,
 async trash(){const l=(await sapi('api/trash')).boards;this.nTrash=l.length;return l},
 async restore(key){this.busy++;try{const {id}=await sapi('api/trash',{method:'PUT',body:JSON.stringify({restore:key})});this.nTrash=Math.max(0,this.nTrash-1);this.load({...await sapi(bUrl(id)),id});return id}finally{this.busy--}},
 /* the last version of each card and board seen on disk. when you and an AI change the same one at the same moment, each field
  is compared with it: what only they changed is taken over, what you changed stays yours */
 base:new Map(),
 merge(mine,was,theirs){if(!mine||!was)return mine||theirs;const j=JSON.stringify,out={...mine};
  for(const k of new Set([...Object.keys(was),...Object.keys(theirs)]))if(j(theirs[k])!==j(was[k])&&j(mine[k])===j(was[k])){if(theirs[k]===undefined)delete out[k];else out[k]=theirs[k]}
  if(mine.trail!==was.trail&&theirs.trail!==was.trail)out.trail=trailJoin(mine.trail,was.trail,theirs.trail);/* both added a line: keep both */return out},
 /* put one board file's content into S. changes made here and not yet written are kept, on top of what is in the file */
 apply(bid,doc){const keep=this.chg[bid]||new Set();
  if(!keep.has('b')){if(doc&&doc.board&&typeof doc.board==='object'){const {folder,...b}=doc.board,x={...b,id:bid};if(folder)FILES.set('b:'+bid,folder);S.boards.set(bid,x);this.base.set('b:'+bid,x)}else S.boards.delete(bid)}
  else if(doc&&doc.board&&S.boards.has(bid)){const {folder,...b}=doc.board,x={...b,id:bid},k='b:'+bid;S.boards.set(bid,this.merge(S.boards.get(bid),this.base.get(k),x));this.base.set(k,x)}
  [...S.tasks.values()].forEach(t=>{if(t.board===bid&&!keep.has(t.id)){S.tasks.delete(t.id);this.tb.delete(t.id)}});
  (doc&&Array.isArray(doc.tasks)?doc.tasks:[]).forEach(x=>{if(!x||typeof x.id!=='string'||!x.id)return;const {file,...r}=x,t={...r,board:bid},m=S.tasks.get(t.id);
   if(keep.has(t.id)){if(m&&m.board===bid)S.tasks.set(t.id,this.merge(m,this.base.get(t.id),t));this.base.set(t.id,t);return}
   if(file)FILES.set(t.id,file);S.tasks.set(t.id,t);this.base.set(t.id,t);this.tb.set(t.id,bid)});
  this.warn(bid,doc&&doc.warnings)},
 /* a card file the server could not read is skipped, not lost: say so until it is fixed */
 warns:{},
 warn(bid,l){if(Array.isArray(l)&&l.length)this.warns[bid]=l;else delete this.warns[bid];const all=Object.values(this.warns).flat();
  if(S.err&&!/^heads up: /.test(S.err))return;S.err=all.length?'heads up: '+all[0]+(all.length>1?` (and ${all.length-1} more. data/INDEX.md lists them)`:''):''},
 badMsg:bid=>`the board.md file of board ${bid} can't be read, so changes to that board are not saved until the file is fixed.`,
 setBad(bid,on){if(on){this.bad[bid]=1;S.err=this.badMsg(bid)}else if(this.bad[bid]){delete this.bad[bid];if(S.err===this.badMsg(bid))S.err=''}},
 load(x){if(x.doc&&x.doc.error){this.setBad(x.id,true)}else{this.setBad(x.id,false);this.apply(x.id,x.doc)}this.ver[x.id]=x.version},
 async start(){S.mode='files';S.err='';
  try{(await sapi('api/boards')).boards.forEach(x=>this.load(x))}catch(e){S.err='could not read the data folder: '+e.message}
  S.loaded.b=S.loaded.t=true;this.trash().catch(()=>{});
  const mig=SRV.mig;
  if(!S.boards.size&&mig&&Array.isArray(mig.boards)&&mig.boards.length){mig.boards.forEach(b=>b&&b.id&&S.boards.set(b.id,b));(mig.tasks||[]).forEach(t=>t&&t.id&&S.tasks.set(t.id,t));
   [...S.tasks.values()].forEach(t=>this.tb.set(t.id,t.board));[...S.boards.keys()].forEach(id=>this.touch(id,'b').catch(fail));render();toast('moved the boards saved in this browser into the data folder')}
  else if(SRV.fresh&&!S.boards.size&&ls.get('wa-demo')!=='1'){ls.set('wa-demo','1');render();demoBoards()}
  render();
  const tick=()=>this.poll();setInterval(tick,4000);addEventListener('focus',tick);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()})},
 touch(bid,id){if(!bid)return Promise.resolve();(this.chg[bid]||(this.chg[bid]=new Set())).add(id);return this.sched(bid)},
 save(kind,id,body){if(kind==='b')return this.touch(id,'b');const nb=body.board,ob=this.tb.get(id);this.tb.set(id,nb);return Promise.all([this.touch(nb,id),ob&&ob!==nb?this.touch(ob,id):null])},
 remove(kind,id){if(kind==='b')return this.touch(id,'b');const ob=this.tb.get(id);this.tb.delete(id);return this.touch(ob,id)},
 /* one write per board at a time; changes made while one is waiting ride along with it */
 sched(bid){const q=this.q[bid]||(this.q[bid]={p:Promise.resolve(),w:false});if(q.w)return q.p;q.w=true;q.p=q.p.catch(()=>{}).then(()=>{q.w=false;return this.write(bid)});return q.p},
 async write(bid,tries=0){
  if(this.bad[bid])throw new Error(this.badMsg(bid));
  const sent=this.chg[bid]||new Set();this.chg[bid]=new Set();
  const board=S.boards.get(bid),tasks=[...S.tasks.values()].filter(t=>t.board===bid);
  this.busy++;
  try{
   if(!board&&!tasks.length){if(this.ver[bid]){const d=await sapi(bUrl(bid),{method:'DELETE',headers:{'If-Match':this.ver[bid]}});if(d.trash){this.gone[bid]=d.trash;this.nTrash++}}delete this.ver[bid]}
   else if(!board){sent.forEach(x=>this.chg[bid].add(x))}/* board is being deleted and its cards are still leaving. the last one deletes the file */
   else{const d=await sapi(bUrl(bid),{method:'PUT',headers:{'If-Match':this.ver[bid]||'none'},body:JSON.stringify({board,tasks})});this.ver[bid]=d.version;this.base.set('b:'+bid,board);tasks.forEach(t=>this.base.set(t.id,t));
    if(d.files){FILES.set('b:'+bid,d.files.board);Object.entries(d.files.cards||{}).forEach(([k,v])=>FILES.set(k,v))}}
   if(/^(not saved|the server uses another)/.test(S.err)){S.err='';this.told=0;render()}
  }catch(e){
   sent.forEach(x=>this.chg[bid].add(x));
   if(e.code!=='conflict'||tries>=3)throw e;
   /* the file changed on disk (you or an AI edited it): take the file, put this change on top, write again */
   let d=null;try{d=await sapi(bUrl(bid))}catch(x){}
   if(d){if(d.doc&&d.doc.error){this.load({...d,id:bid});throw new Error(this.badMsg(bid))}this.apply(bid,d.doc);this.ver[bid]=d.version;
    if(!S.boards.has(bid))[...S.tasks.values()].forEach(t=>{if(t.board===bid)S.tasks.delete(t.id)})/* you deleted the board: a card added to it meanwhile goes to the trash with it */}else delete this.ver[bid];
   render();return this.write(bid,tries+1)
  }finally{this.busy--}},
 /* true once every change is in its file, false when something still isn't after a few seconds */
 async settled(){const open=()=>this.busy||Object.values(this.q).some(q=>q.w)||Object.values(this.chg).some(s=>s.size)||Object.keys(SRV.q).length;
  for(let i=0;open()&&i<40;i++)await new Promise(r=>setTimeout(r,100));return !open()},
 /* the server was started again with another folder. nothing of this page may go in there. nothing waiting? show the new folder */
 moved(dir,writing){const wait=writing||Object.values(this.chg).some(s=>s.size);
  if(!wait&&$('#dlg').hidden&&!this.leaving){this.leaving=1;setTimeout(()=>location.reload(),50)}
  S.err=`the server uses another folder now (${dir}). reload this page to see it.${wait?' what you changed since then is not saved.':''}`;if(!this.told){this.told=1;setTimeout(render)}
  const e=new Error(S.err);e.code='moved';return e},
 /* pick up edits made to the files outside the app */
 async poll(){const wait=()=>Object.keys(this.chg).filter(b=>this.chg[b].size&&!this.bad[b]),act=()=>this.busy||Object.values(this.q).some(q=>q.w),pend=()=>act()||wait().length;
  if(!act())wait().forEach(b=>this.sched(b).catch(()=>{}));/* a save that failed (server stopped, folder away) is tried again until it works */
  if(this.polling||pend())return;this.polling=1;
  try{const v=await sapi('api/versions');let ch=0,n=0;
   for(const [bid,vv] of Object.entries(v.boards||{})){if(this.ver[bid]===vv)continue;let d=null;try{d=await sapi(bUrl(bid))}catch(e){}if(!d||pend())continue;this.load({...d,id:bid});ch=1;n++}
   for(const bid of Object.keys(this.ver))if(!(bid in (v.boards||{}))&&!pend()){this.apply(bid,null);delete this.ver[bid];this.setBad(bid,false);ch=1}
   if(ch){if(!S.boards.has(S.cur))S.cur=(boards()[0]||{}).id||null;render()}
   if(n)toast('refreshed: picked up changes made to the files')
  }catch(e){}finally{this.polling=0}}};
let STORE=null;
async function pickStore(){
 if(SRV)return ServerStore;
 if(window.claude?.use){try{const db=await window.claude.use('db');if(db){ClaudeStore.db=db;return ClaudeStore}}catch(e){}}
 return BrowserStore}
/* ============== end of storage adapter ============== */
let NOBLK=false;
/* blocked reason: moving a card into blocked asks what it waits on. it goes in the card's blockers line. */
function blkAsk(id){const t=S.tasks.get(id);if(!t||t.status!=='blocked'||S.ro||!$('#dlg').hidden)return;
 open(`<div class="blkq"><h2>blocked on what?</h2>
 <p class="tlx">${esc(t.title)}</p>
 <input id="blk-in" maxlength="200" autocomplete="off" placeholder="like: waiting on @mike, or a card's name" aria-label="what ${esc(t.title)} is blocked on">
 <p class="tlx">shows on the card. leave it empty to skip.</p>
 ${bar('',`${xBtn('blk-skip','skip')}<button type="button" class="go fb" id="blk-go">save</button>`)}</div>`,'sm');
 const i=$('#blk-in');DIRTY=()=>i.value.trim()!=='';
 const save=()=>{const v=i.value.trim().slice(0,200),x=S.tasks.get(id);close();if(v&&x){put('t',{...x,blockers:v,people:atAdd(x,x.blockers,v)});toast('blocked on: '+clTxt(v))}};
 $('#blk-go').onclick=save;$('#blk-skip').onclick=close;i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();save()}})}
async function put(kind,o){
 if(kind==='t'){const prev=S.tasks.get(o.id),{_imp,...x}=o;o=x;o.updated=Date.now();if(!_imp&&prev)o.trail=trailMove(prev,o);if(!_imp&&prev&&prev.status==='blocked'&&o.status!=='blocked'&&o.blockers&&o.blockers===prev.blockers){o.blockedWas=o.blockers;o.blockers=''}if(!_imp&&!NOBLK&&o.status==='blocked'&&prev&&prev.status!=='blocked'&&!String(o.blockers||'').trim()){const bid=o.id;setTimeout(()=>blkAsk(bid),150)}if(o.created==null&&prev&&prev.created!=null)o.created=prev.created;if(!prev&&o.created==null&&!_imp)o.created=Date.now();
  if(o.status==='done'){if(!_imp&&(!prev||prev.status!=='done'))o.doneAt=Date.now()}else delete o.doneAt}
 const m=kind==='b'?S.boards:S.tasks;m.set(o.id,o);
 if(!STORE)return;
 if(STORE===BrowserStore){STORE.save();render();return}
 render();const {id,...body}=o;
 try{await STORE.save(kind,id,body)}catch(e){fail(e)}
}
async function drop(kind,id){
 (kind==='b'?S.boards:S.tasks).delete(id);
 if(!STORE)return;
 if(STORE===BrowserStore){STORE.remove(kind,id);render();return}
 render();try{await STORE.remove(kind,id)}catch(e){fail(e)}
}
/* card id (or 'b:'+board id) -> its file under data/, when serve.py runs. shown in the card editor */
const FILES=new Map();
async function boot(){
 const t=setTimeout(()=>{if(S.mode==='wait'){S.err='still connecting to saved data…';render()}},10000);
 STORE=await pickStore();
 clearTimeout(t);if(S.err.startsWith('still'))S.err='';
 await STORE.start();
 try{dl=DESK?DESK.downloads:await (window.claude?.use?window.claude.use('downloads'):null)}catch(e){dl=null}
}
