#!/usr/bin/env node
/* checks app/js/folder.js (the desktop app's folder mode) against serve.py: same api calls, same answers, same files.
   node 18+ and python 3. no packages.      node tools/test_folder.js
   run it after you change serve.py or app/js/folder.js. prints ok when the two match. */
'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),vm=require('vm'),{spawn}=require('child_process');
const ROOT=path.dirname(__dirname);
vm.runInThisContext(fs.readFileSync(path.join(ROOT,'app/js/folder.js'),'utf8'));
const W=globalThis.WAFolder;
const fails=[];const check=(c,what)=>{if(!c)fails.push(what)};

/* node version of the file api that src-tauri/src/main.rs gives the app */
function nodeFs(root){const P=rel=>{if(rel.split('/').some(x=>x==='..'||x==='.'))throw new Error('bad path');return path.join(root,rel)};
 return {async read(rel,stamp){let st;try{st=fs.statSync(P(rel))}catch(e){return null}if(!st.isFile())return null;const s=st.mtimeMs+':'+st.size;if(s===stamp)return {stamp:s,same:true};
   const b=fs.readFileSync(P(rel));const t=new TextDecoder('utf-8',{fatal:true});try{return {stamp:s,text:t.decode(b)}}catch(e){return {stamp:s,bad:true}}},
  async write(rel,text){const f=P(rel);fs.mkdirSync(path.dirname(f),{recursive:true});const tmp=path.join(path.dirname(f),'.tmp-'+process.pid+'-'+Math.random().toString(36).slice(2)+'.part');fs.writeFileSync(tmp,text);fs.renameSync(tmp,f)},
  async list(rel){try{return fs.readdirSync(P(rel)).map(n=>({name:n,dir:fs.statSync(path.join(P(rel),n)).isDirectory()}))}catch(e){return []}},
  async exists(rel){return fs.existsSync(P(rel))},async remove(rel){fs.unlinkSync(P(rel))},
  async move(a,b){if(fs.existsSync(P(b)))throw new Error('already there');fs.mkdirSync(path.dirname(P(b)),{recursive:true});fs.renameSync(P(a),P(b))},
  async mkdir(rel){fs.mkdirSync(P(rel),{recursive:true})}}}
function tree(dir,pre=''){let out={};for(const n of fs.readdirSync(dir).sort()){const f=path.join(dir,n);if(fs.statSync(f).isDirectory())Object.assign(out,tree(f,pre+n+'/'));else out[pre+n]=fs.readFileSync(f,'utf8')}return out}
const strip=o=>JSON.parse(JSON.stringify(o,(k,v)=>k==='data'?undefined:v));

(async()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'wa-par-')),A=path.join(tmp,'py'),B=path.join(tmp,'js');fs.mkdirSync(B);
 const port=20000+Math.floor(Math.random()*20000);
 const py=spawn(process.platform==='win32'?'py':'python3',[path.join(ROOT,'serve.py'),'--port',String(port),'--data',A],{stdio:['ignore','pipe','pipe']});
 const api=W.makeApi(nodeFs(B),B);
 const up=async()=>{for(let i=0;i<100;i++){try{await fetch(`http://127.0.0.1:${port}/api/settings`,{headers:{'X-Work-Assistant':'1'}});return}catch(e){await new Promise(r=>setTimeout(r,100))}}throw new Error('serve.py did not start')};
 try{await up();
  const call=async(method,p,body,hdr={})=>{const h={'X-Work-Assistant':'1','Content-Type':'application/json',...hdr};
   const r=await fetch(`http://127.0.0.1:${port}${p}`,{method,headers:h,body:body==null?undefined:JSON.stringify(body)});const a={status:r.status,body:await r.json()};
   const b=await api.handle(method,p,hdr,body==null?null:JSON.stringify(body));
   check(JSON.stringify(strip(a))===JSON.stringify(strip(b)),`${method} ${p}: serve.py said ${JSON.stringify(strip(a)).slice(0,300)} but folder.js said ${JSON.stringify(strip(b)).slice(0,300)}`);return a.body};
  const t0=1766340349000;
  await call('GET','/api/settings');
  await call('PUT','/api/settings',{set:{'wa-theme':'dark','wa-board':'b1'}});
  await call('PUT','/api/settings',{set:{'wa-theme':null}});
  const board={name:'Work stuff',created:t0,theme:'midnight',desc:'my board\n\nnotes',today:['t1'],people:[{id:'mike-jones',name:'Mike Jones',role:'boss',notes:'likes short updates'},{id:'sam',name:'Sam'}],inbox:[{id:'i1',text:'old note',at:t0},{id:'i2',text:'call dentist',at:t0,board:'b1'}]};
  const tasks=[{id:'t1',title:'fix: the vpn #2',status:'progress',high:false,med:true,low:false,tags:['work','a,b'],people:['mike-jones'],summary:'123',handoff:'- **owner:** worker',trail:'- 2026-12-08 16:20, assigner: ask changed',why:'so: the team #1 stays online',goal:'notes\n\n- [ ] one',done:'it works',review:'',next:'call isp',due:'2026-12-24',created:t0,updated:t0+5000,rank:0.5,archived:false,extra:{b:[1,2],a:'x'}},
   {id:'t2',title:'Ünïcode — “quotes” and: colons',status:'done',doneAt:t0-30*864e5,owner:'Agent 1',goal:'a\n## done when\nb'},
   {id:'t3',title:'',status:'blocked',blockers:'waiting on mike',staleMark:false,tags:[],people:[]},
   {id:'t4',title:'yes this is a very long card title that goes on and on past fifty letters for sure',status:'ready',summary:'true',next:'- dash',due:'2026-12-24T15:00',energy:'low',high:true,later:true,blockers:'[[t1|fix: the vpn #2]]',goal:'part of [[t1|fix]] and t1'}];
  let r=await call('PUT','/api/board/b1',{board,tasks},{'If-Match':'none'});
  r=await call('PUT','/api/board/b1',{board:{...board,inbox:undefined},tasks:[{...tasks[0],title:'renamed card'},tasks[1],tasks[3]],people:[board.people[0]]},{'If-Match':r.version});
  await call('PUT','/api/board/b1',{board,tasks},{'If-Match':'stale'});
  await call('PUT','/api/board/b2',{board:{name:'Work stuff'},tasks:[]},{'If-Match':'none'});
  await call('PUT','/api/report',{name:'My Week!',text:'# did stuff\n'});
  await call('PUT','/api/report',{name:'board week',text:'# one board\n',board:'b1'});
  /* files written by hand, the way an AI or a person would */
  const hand={'boards/work-stuff/cards/by-hand.md':'---\ntitle: by hand\nstatus: In Progress\npriority: High\ntags:\n  - Work\n  - urgent\ncreated: 2026-12-01T09:30:00Z\n---\nbody\n\n## Done when\nx\n',
   'boards/work-stuff/cards/links.md':'---\ntitle: links\ndue: 2026-12-24T15:00:00\nlater: true\nblockers: [[t1|fix, the vpn]]\nnext: [[t1]] and [[t3|x]]\n---\n[[t1|fix]]',
   'boards/work-stuff/cards/no-front--h2.md':'# just a title\n\nsome notes','boards/work-stuff/cards/broken.md':'---\ntitle: x\nno end',
   'boards/work-stuff/cards/odd.md':"---\ntitle: 'it''s odd'\nstatus: someday\ntags: [a, \"b, c\", D]\nnote: |\n  line one\n  line two\nweird line\n---\n",
   'boards/work-stuff/people/sam-lee.md':'# Sam Lee\n\nfrom finance','boards/work-stuff/inbox/x.md':'---\nat: 2026-12-20 08:00\n---\nbuy milk'};
  for(const [rel,t] of Object.entries(hand))for(const d of [A,B]){fs.mkdirSync(path.dirname(path.join(d,rel)),{recursive:true});fs.writeFileSync(path.join(d,rel),t)}
  await call('GET','/api/boards');await call('GET','/api/versions');await call('GET','/api/board/b1');await call('GET','/api/board/nope');
  r=await call('GET','/api/board/b1');
  await call('PUT','/api/board/b1',{board:r.doc.board,tasks:r.doc.tasks.filter(t=>t.id!=='t4')},{'If-Match':r.version});
  r=await call('GET','/api/board/b1');
  await call('PUT','/api/board/b1',{board:{...r.doc.board,inbox:[],people:r.doc.board.people.filter(p=>p.id!=='sam-lee')},tasks:r.doc.tasks},{'If-Match':r.version});
  await call('DELETE','/api/board/b2',null,{'If-Match':(await call('GET','/api/board/b2')).version});
  /* deleted boards: list, restore, and everything a restore has to refuse */
  await call('GET','/api/trash');
  r=await call('GET','/api/trash');const key=r.boards[0].key;
  for(const k of ['nope','../boards/work-stuff',key+'/../../../boards/work-stuff','/etc','','__proto__'])await call('PUT','/api/trash',{restore:k});
  await call('PUT','/api/trash',{restore:5});await call('PUT','/api/trash',[key]);
  await call('PUT','/api/trash',{restore:key});await call('PUT','/api/trash',{restore:key});
  await call('GET','/api/board/b2');
  /* the same board, or one of its cards, is already here: say no. a taken folder name: use the next one */
  const old={'same':'id: b1\nname: old copy','cards':'id: b9\nname: "has: a live card"','work-stuff':'id: b8\nname: twin','noid':'name: no id','broken':null};
  for(const d of [A,B])for(const [n,t] of Object.entries(old)){const f=path.join(d,'trash/2026-01-02/board-'+n);fs.mkdirSync(path.join(f,'cards'),{recursive:true});fs.writeFileSync(path.join(f,'board.md'),t===null?'---\nno end':`---\n${t}\n---\n`);
   if(n==='cards')fs.writeFileSync(path.join(f,'cards/x--t1.md'),'---\nid: t1\ntitle: x\n---\n')}
  for(const d of [A,B]){fs.mkdirSync(path.join(d,'trash/not-a-day/board-x'),{recursive:true});fs.writeFileSync(path.join(d,'trash/not-a-day/board-x/board.md'),'---\nid: bx\n---\n');fs.mkdirSync(path.join(d,'trash/2026-01-02/board-empty'),{recursive:true})}
  r=await call('GET','/api/trash');check(r.boards.length===5,'trash lists 5 boards: '+JSON.stringify(r.boards));
  for(const [n,want] of [['same','error'],['cards','error'],['work-stuff','id'],['noid','id'],['broken','id'],['empty','error']]){const x=await call('PUT','/api/trash',{restore:'2026-01-02/board-'+n});check(want in x,`restore ${n}: ${JSON.stringify(x)}`)}
  await call('GET','/api/boards');
  await call('PUT','/api/board/bad id',{board:{},tasks:[]});await call('PUT','/api/board/b1',[1]);
  /* odd values, names windows can't use, half an emoji, and a card file nobody can read: same answers, nothing lost */
  const odd={'boards/con-/cards/inf.md':'---\ntitle: inf\nrank: 1e999\n---\n','boards/con-/cards/half.md':'---\ntitle: half\nsummary: "a \\ud83d b"\nnext: "\\ud83d\\ude00"\n---\n','boards/con-/cards/one--c1.md':'---\nhalf typed'};
  await call('PUT','/api/board/bc',{board:{name:'Con',people:[{id:'aux',name:'Aux'}]},tasks:[{id:'c0',title:'cut \ud83d'}]},{'If-Match':'none'});
  for(const [rel,t] of Object.entries(odd))for(const d of [A,B])fs.writeFileSync(path.join(d,rel),t);
  r=await call('GET','/api/board/bc');check(r.doc.tasks.length===3,'odd cards show: '+JSON.stringify(r.doc.tasks.map(t=>t.title)));
  r=await call('PUT','/api/board/bc',{board:r.doc.board,tasks:r.doc.tasks.concat({id:'c1',title:'one'})},{'If-Match':r.version});
  r=await call('GET','/api/board/bc');check(r.doc.tasks.length===4,'the new card is there');
  /* a title change renames the file. a file that has the new name already is never overwritten */
  for(const d of [A,B])fs.writeFileSync(path.join(d,'boards/con-/cards/two--c1.md'),'---\nid: other\ntitle: in the way\n---\n');
  r=await call('GET','/api/board/bc');r=await call('PUT','/api/board/bc',{board:r.doc.board,tasks:r.doc.tasks.map(t=>t.id==='c1'?{...t,title:'two'}:t)},{'If-Match':r.version});
  r=await call('GET','/api/board/bc');check(r.doc.tasks.length===5,'both cards are there');
  await call('GET','/api/versions');
  const ta=tree(A),tb=tree(B);
  check(JSON.stringify(Object.keys(ta))===JSON.stringify(Object.keys(tb)),'same files: serve.py '+Object.keys(ta).join(', ')+' / folder.js '+Object.keys(tb).join(', '));
  for(const k of Object.keys(ta))if(k in tb)check(ta[k]===tb[k],`${k} differs:\n--- serve.py\n${ta[k]}\n--- folder.js\n${tb[k]}`);
  check(Object.keys(ta).some(k=>k.startsWith('trash/')),'deleted cards went to trash');
 /* people and inbox from before they were per board move into the boards on first start */
  const A2=path.join(tmp,'py2'),B2=path.join(tmp,'js2'),seed={'boards/work/board.md':'---\nid: bw\nname: work\ncreated: 2026-12-01T09:00:00Z\n---\n',
   'boards/work/cards/a--c1.md':'---\nid: c1\ntitle: a\npeople: [mike]\n---\n','boards/home/board.md':'---\nid: bh\nname: home\ncreated: 2026-11-01T09:00:00Z\n---\n',
   'people/mike.md':'---\nid: mike\nname: Mike\n---\nboss','people/ann.md':'# Ann\n','inbox/n1.md':'---\nid: n1\nboard: bw\n---\nnote one','inbox/n2.md':'---\nid: n2\n---\nnote two'};
  for(const d of [A2,B2])for(const [rel,t] of Object.entries(seed)){fs.mkdirSync(path.dirname(path.join(d,rel)),{recursive:true});fs.writeFileSync(path.join(d,rel),t)}
  const py2=spawn('python3',[path.join(ROOT,'serve.py'),'--port',String(port+1),'--data',A2],{stdio:'ignore'});
  try{for(let i=0;i<100;i++){try{await fetch(`http://127.0.0.1:${port+1}/api/settings`,{headers:{'X-Work-Assistant':'1'}});break}catch(e){await new Promise(r=>setTimeout(r,100))}}
   await W.makeApi(nodeFs(B2),B2).handle('GET','/api/boards')}finally{py2.kill()}
  const ok=k=>!/^backup\//.test(k),a2=tree(A2),b2=tree(B2),ka=Object.keys(a2).filter(ok),kb=Object.keys(b2).filter(ok);
  check(JSON.stringify(ka)===JSON.stringify(kb),'migration, same files: serve.py '+ka.join(', ')+' / folder.js '+kb.join(', '));
  for(const k of ka)if(k in b2)check(a2[k]===b2[k],`migration: ${k} differs:\n--- serve.py\n${a2[k]}\n--- folder.js\n${b2[k]}`);
  check(ka.includes('boards/work/people/mike.md')&&ka.includes('boards/home/inbox/n2.md')&&Object.keys(b2).some(k=>k.startsWith('backup/people-shared-')),'old people and inbox moved into boards');
  /* mac app: a file icloud has not fetched yet can't be opened. it's never "gone", and never a second board */
  const C=path.join(tmp,'locked'),nf=nodeFs(C);let shut='';fs.mkdirSync(C);
  const lk=W.makeApi({...nf,read:async(r,s)=>{if(shut&&r.endsWith(shut))throw new Error('timed out');return nf.read(r,s)}},C),go=async(m,p,b,h={})=>{const x=await lk.handle(m,p,h,b==null?null:JSON.stringify(b));return {status:x.status,...x.body}};
  let v=(await go('PUT','/api/board/bk',{board:{name:'Work'},tasks:[{id:'k1',title:'one'},{id:'k2',title:'two'}]},{'If-Match':'none'})).version;
  shut='board.md';let x=await go('GET','/api/versions');check(x.status===200&&Object.keys(x.boards).join()==='bk','a locked board.md is still the same board: '+JSON.stringify(x));
  check((await go('PUT','/api/board/bk',{board:{name:'Work'},tasks:[]},{'If-Match':v})).status===409,'a save on top of it is refused');
  shut='one--k1.md';x=await go('GET','/api/board/bk');check(x.status===200&&x.doc.tasks.length===1&&x.doc.warnings.length>0,'only the locked card is missing');
  await go('PUT','/api/board/bk',{board:x.doc.board,tasks:x.doc.tasks},{'If-Match':x.version});shut='';
  check((await go('GET','/api/board/bk')).doc.tasks.length===2&&fs.readdirSync(path.join(C,'boards')).length===1,'saving the others never touched it');
 }catch(e){fails.push('crashed: '+(e.stack||e))}
 finally{py.kill();fs.rmSync(tmp,{recursive:true,force:true})}
 if(fails.length){console.log('FAILED:\n- '+fails.join('\n- '));process.exit(1)}console.log('ok');
})();
