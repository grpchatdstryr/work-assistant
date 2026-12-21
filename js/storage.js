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
 - ServerStore: markdown files in a folder, used when serve.py serves the page on this computer.
   one folder per board, one .md file per card (data/boards/<board>/cards/). serve.py turns the
   files into the same {board, tasks} shape the other stores use, so the screen code never
   sees the difference. edits made to the files outside the app show up within a few seconds.
 people and the one quick inbox live apart from boards, in Items (end of this file). */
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
const sapi=async(path,o={})=>{let r;try{r=await fetch(path,{cache:'no-store',...o,headers:{...SH,...(o.headers||{})}})}catch(e){throw new Error('the local server is not answering. is serve.py still running?')}
 let d={};try{d=await r.json()}catch(e){}if(r.status===409){const x=new Error('changed on disk');x.code='conflict';throw x}if(!r.ok)throw new Error(d.error||('server said '+r.status));return d};
const bUrl=bid=>'api/board/'+encodeURIComponent(bid);
const ServerStore={name:'files',ver:{},tb:new Map(),chg:{},q:{},bad:{},busy:0,polling:0,
 /* put one board file's content into S. cards changed here and not yet written stay as they are */
 apply(bid,doc){const keep=this.chg[bid]||new Set();
  if(!keep.has('b')){if(doc&&doc.board&&typeof doc.board==='object'){const {folder,...b}=doc.board;if(folder)FILES.set('b:'+bid,folder);S.boards.set(bid,{...b,id:bid})}else S.boards.delete(bid)}
  [...S.tasks.values()].forEach(t=>{if(t.board===bid&&!keep.has(t.id)){S.tasks.delete(t.id);this.tb.delete(t.id)}});
  (doc&&Array.isArray(doc.tasks)?doc.tasks:[]).forEach(x=>{if(!x||typeof x.id!=='string'||!x.id||keep.has(x.id))return;const {file,...t}=x;if(file)FILES.set(t.id,file);S.tasks.set(t.id,{...t,board:bid});this.tb.set(t.id,bid)});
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
  S.loaded.b=S.loaded.t=true;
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
   if(!board&&!tasks.length){if(this.ver[bid])await sapi(bUrl(bid),{method:'DELETE',headers:{'If-Match':this.ver[bid]}});delete this.ver[bid]}
   else if(!board){sent.forEach(x=>this.chg[bid].add(x))}/* board is being deleted and its cards are still leaving. the last one deletes the file */
   else{const d=await sapi(bUrl(bid),{method:'PUT',headers:{'If-Match':this.ver[bid]||'none'},body:JSON.stringify({board,tasks})});this.ver[bid]=d.version;
    if(d.files){FILES.set('b:'+bid,d.files.board);Object.entries(d.files.cards||{}).forEach(([k,v])=>FILES.set(k,v))}}
   if(/^not saved/.test(S.err)){S.err='';render()}
  }catch(e){
   sent.forEach(x=>this.chg[bid].add(x));
   if(e.code!=='conflict'||tries>=3)throw e;
   /* the file changed on disk (you or an AI edited it): take the file, put this change on top, write again */
   let d=null;try{d=await sapi(bUrl(bid))}catch(x){}
   if(d){if(d.doc&&d.doc.error){this.load({...d,id:bid});throw new Error(this.badMsg(bid))}this.apply(bid,d.doc);this.ver[bid]=d.version}else delete this.ver[bid];
   render();return this.write(bid,tries+1)
  }finally{this.busy--}},
 /* pick up edits made to the files outside the app */
 async poll(){const pend=()=>this.busy||Object.values(this.q).some(q=>q.w)||Object.values(this.chg).some(s=>s.size);if(this.polling||pend())return;this.polling=1;
  try{const v=await sapi('api/versions');let ch=0,n=0;
   if(v.items&&Object.keys(v.items).some(k=>Items.ver[k]!==v.items[k])&&!Items.busy){await Items.pull();n++;render()}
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
 open(`<div class="blkq"><div class="row"><h2>blocked on what?</h2><span class="sp"></span><button type="button" class="ib" id="blx" aria-label="skip" title="skip (esc)"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
 <p class="tlx">${esc(t.title)}</p>
 <input id="blk-in" maxlength="200" autocomplete="off" placeholder="like: waiting on mike" aria-label="what ${esc(t.title)} is blocked on">
 <p class="tlx">shows on the card. leave it empty to skip.</p>
 <div class="row"><span class="sp"></span><button type="button" id="blk-skip">skip</button><button type="button" class="go" id="blk-go">save</button></div></div>`);
 const i=$('#blk-in');i.focus();
 const save=()=>{const v=i.value.trim().slice(0,200),x=S.tasks.get(id);close();if(v&&x){put('t',{...x,blockers:v});toast('blocked on: '+v)}};
 $('#blk-go').onclick=save;$('#blk-skip').onclick=close;$('#blx').onclick=close;i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();save()}})}
async function put(kind,o){
 if(kind==='t'){const prev=S.tasks.get(o.id),{_imp,...x}=o;o=x;o.updated=Date.now();if(!_imp&&prev&&prev.status==='blocked'&&o.status!=='blocked'&&o.blockers&&o.blockers===prev.blockers){o.blockedWas=o.blockers;o.blockers=''}if(!_imp&&!NOBLK&&o.status==='blocked'&&prev&&prev.status!=='blocked'&&!String(o.blockers||'').trim()){const bid=o.id;setTimeout(()=>blkAsk(bid),150)}if(o.created==null&&prev&&prev.created!=null)o.created=prev.created;if(!prev&&o.created==null&&!_imp)o.created=Date.now();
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
/* people and the one quick inbox: small items kept apart from boards, shared by every board.
 serve.py: one .md file each (data/people/, data/inbox/). inside claude: claude's page storage.
 anywhere else: this browser. IT.people and IT.inbox are maps of id -> item. */
const IT={people:new Map(),inbox:new Map()};
const FILES=new Map();/* card id (or 'b:'+board id) -> its file under data/, when serve.py runs */
const Items={ver:{},busy:0,unsub:[],
 async start(){
  if(STORE===ServerStore){try{await this.pull()}catch(e){S.err='could not read people and inbox: '+e.message}
   /* first run: people and inbox this browser saved before come along into the files */
   Object.keys(IT).forEach(k=>{const raw=SRV.set['wa-'+k];if(raw==null)return;try{JSON.parse(raw).forEach(x=>x&&x.id&&!IT[k].has(x.id)&&this.put(k,x))}catch(e){}delete SRV.set['wa-'+k];SRV.q['wa-'+k]=null;srvFlush()})}
  else if(STORE===ClaudeStore){Object.keys(IT).forEach(k=>this.unsub.push(ClaudeStore.db.collection(k).onSnapshot(s=>{IT[k].clear();s.docs.forEach(d=>IT[k].set(d.id,{...d.data(),id:d.id}));inboxMove();render()},()=>{})))}
  else Object.keys(IT).forEach(k=>{try{(JSON.parse(ls.get('wa-'+k)||'[]')).forEach(x=>x&&x.id&&IT[k].set(x.id,x))}catch(e){}});
  this.ready=1;inboxMove();render()},
 async pull(){const d=await sapi('api/items');Object.keys(IT).forEach(k=>{const x=d[k];if(!x)return;IT[k].clear();(x.items||[]).forEach(o=>{const {file,...y}=o;if(!y.id)return;IT[k].set(y.id,y);if(file)FILES.set(k[0]+':'+y.id,file)});this.ver[k]=x.version})},
 async put(k,o){IT[k].set(o.id,o);render();if(S.ro)return;
  if(STORE===ServerStore){this.busy++;try{const d=await sapi(`api/item/${k}/${encodeURIComponent(o.id)}`,{method:'PUT',body:JSON.stringify(o)});this.ver[k]=d.version}catch(e){fail(e)}finally{this.busy--}}
  else if(STORE===ClaudeStore){const {id,...b}=o;try{await ClaudeStore.db.collection(k).doc(id).set(b)}catch(e){fail(e)}}
  else ls.set('wa-'+k,JSON.stringify([...IT[k].values()]))},
 async drop(k,id){IT[k].delete(id);render();if(S.ro)return;
  if(STORE===ServerStore){this.busy++;try{const d=await sapi(`api/item/${k}/${encodeURIComponent(id)}`,{method:'DELETE'});this.ver[k]=d.version}catch(e){fail(e)}finally{this.busy--}}
  else if(STORE===ClaudeStore){try{await ClaudeStore.db.collection(k).doc(id).delete()}catch(e){fail(e)}}
  else ls.set('wa-'+k,JSON.stringify([...IT[k].values()]))}};
/* boards used to keep their own inbox. move those notes into the one quick inbox, once */
let INBMV=0;
function inboxMove(){if(S.ro||!S.loaded.b||INBMV)return;INBMV=1;try{[...S.boards.values()].forEach(b=>{if(!Array.isArray(b.inbox))return;
 const l=b.inbox,{inbox,...nb}=S.boards.get(b.id)||b;put('b',nb);
 l.forEach(x=>x&&String(x.text||'').trim()&&Items.put('inbox',{id:/^[A-Za-z0-9_-]{1,80}$/.test(x.id||'')?x.id:nid('i'),text:String(x.text).slice(0,2000),at:Number.isFinite(x.at)?x.at:Date.now(),board:b.id}))})}finally{INBMV=0}}
async function boot(){
 const t=setTimeout(()=>{if(S.mode==='wait'){S.err='still connecting to saved data…';render()}},10000);
 STORE=await pickStore();
 clearTimeout(t);if(S.err.startsWith('still'))S.err='';
 await STORE.start();Items.start();
 try{dl=await (window.claude?.use?window.claude.use('downloads'):null)}catch(e){dl=null}
}
