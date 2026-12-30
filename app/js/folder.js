/* work assistant: folder mode, for the desktop app (src-tauri/).
 the desktop app has no python and no server. this file answers the same api/... calls serve.py answers,
 and writes the same markdown files into the folder you picked, so the screen code and storage.js don't
 know the difference. it is a line-by-line port of serve.py's Store class: keep the two in step.
 tools/test_folder.js runs serve.py and this file side by side and checks the files come out the same.
 in a normal browser, or under serve.py, this file only defines WAFolder and does nothing else. */
(function(g){
'use strict';
const ID_RE=/^[A-Za-z0-9_-]{1,80}$/;
const COLUMNS=['backlog','ready','progress','blocked','review','done'];
const COLUMN_NAMES={backlog:'backlog',ready:'ready',progress:'in progress',blocked:'blocked',review:'in review',done:'done'};
const STATUS_ALIASES={'in progress':'progress','in-progress':'progress',doing:'progress',wip:'progress','in review':'review','in-review':'review',
 todo:'backlog','to do':'backlog','to-do':'backlog',complete:'done',completed:'done',finished:'done'};
const TIME_KEYS=new Set(['created','updated','doneAt','archivedAt','at']);
const CARD_DEFAULTS={summary:'',why:'',goal:'',done:'',next:'',blockers:'',review:'',handoff:'',trail:'',due:'',energy:'',tmr:'',blockedWas:'',owner:'Unassigned',
 from:'Lead',to:'Unassigned',tags:[],people:[],staleMark:false,later:false};
const CARD_ORDER=['id','title','status','priority','tags','people','due','summary','why','next','blockers','energy','owner','from','to','created','updated','doneAt'];
const BOARD_ORDER=['id','name','created','theme'];
const SECTIONS=[['handoff','## handoff'],['done','## done when'],['review','## review'],['trail','## trail']];
const SECTION_ALIASES={'## done when':'done','## done':'done','## review':'review','## review details':'review','## context':'goal','## goal':'goal','## goal / context':'goal','## handoff':'handoff','## trail':'trail'};
const KINDS={people:'notes',inbox:'text'};
const KIND_ORDER={people:['id','name','role'],inbox:['id','at']};/* each board keeps these small one-file items in its folder */
const NUM_RE=/^-?\d+(\.\d+)?([eE][-+]?\d+)?$/;
const KEY_RE=/^([A-Za-z_][A-Za-z0-9_ -]*?)\s*:(?:\s+([\s\S]*))?$/;
const RESERVED=new Set(['true','false','null','~','yes','no','on','off','']);
class BadInput extends Error{}/* serve.py's ValueError: answered with 400 */

/* python helpers: str.strip(), str.strip("\n"), ==, json.dumps */
const strip=s=>s.replace(/^\s+|\s+$/g,'');
const stripNL=s=>s.replace(/^\n+|\n+$/g,'');
const isStr=v=>typeof v==='string';
const isNum=v=>typeof v==='number';
const pyStr=v=>v===null||v===undefined?'None':v===true?'True':v===false?'False':String(v);
const truthy=v=>!(v===null||v===undefined||v===false||v===0||v===''||(Array.isArray(v)&&!v.length)||(typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).length));
function pyEq(a,b){if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>pyEq(x,b[i]));
 if((typeof a==='boolean'||isNum(a))&&(typeof b==='boolean'||isNum(b)))return Number(a)===Number(b);return a===b}
const sortKeys=o=>Object.keys(o).sort((a,b)=>a<b?-1:a>b?1:0);
/* json.dumps(v, ensure_ascii=False, sort_keys=True) with python's ", " and ": " */
function pyDumps(v){if(v===null||v===undefined)return 'null';if(v===true)return 'true';if(v===false)return 'false';
 if(isNum(v))return Number.isFinite(v)?JSON.stringify(v):(v>0?'Infinity':v<0?'-Infinity':'NaN');if(isStr(v))return JSON.stringify(v);
 if(Array.isArray(v))return '['+v.map(pyDumps).join(', ')+']';return '{'+sortKeys(v).map(k=>JSON.stringify(k)+': '+pyDumps(v[k])).join(', ')+'}'}
/* json.dumps(obj, indent=2, sort_keys=True) + "\n", for settings.json */
function dumpJson(o,ind=''){const n=ind+'  ';if(Array.isArray(o))return o.length?'[\n'+o.map(x=>n+dumpJson(x,n)).join(',\n')+'\n'+ind+']':'[]';
 if(o&&typeof o==='object'){const k=sortKeys(o);return k.length?'{\n'+k.map(x=>n+JSON.stringify(x)+': '+dumpJson(o[x],n)).join(',\n')+'\n'+ind+'}':'{}'}return pyDumps(o)}
async function sha16(parts){const te=new TextEncoder(),bufs=parts.map(p=>isStr(p)?te.encode(p):p),len=bufs.reduce((a,b)=>a+b.length,0),all=new Uint8Array(len);let o=0;bufs.forEach(b=>{all.set(b,o);o+=b.length});
 const h=new Uint8Array(await g.crypto.subtle.digest('SHA-256',all));return [...h].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16)}

/* ---------------- frontmatter (see serve.py for the rules) */
/* json text where half an emoji (cut by a length limit) is a replacement mark: half of one can't be written to a file */
const whole=s=>s.replace(/\\u[dD][89abAB][0-9a-fA-F]{2}\\u[dD][c-fC-F][0-9a-fA-F]{2}|\\(u[dD][89a-fA-F][0-9a-fA-F]{2})|\\[\s\S]/g,(m,half)=>half?'\ufffd':m);
function plainOk(s,inList){if(s!==strip(s)||/[\n\r]/.test(s)||RESERVED.has(s.toLowerCase())||NUM_RE.test(s))return false;
 if('-?:,[]{}#&*!|>\'"%@`'.includes(s[0])||s.includes(': ')||s.includes(' #')||s.endsWith(':'))return false;
 if(inList&&/[,[\]{}]/.test(s))return false;return true}
const p2=n=>String(n).padStart(2,'0');
function msToIso(v){const d=new Date(Math.floor(v/1000)*1000);if(isNaN(d))return null;const off=-d.getTimezoneOffset(),a=Math.abs(off);
 return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}${off<0?'-':'+'}${p2(Math.floor(a/60))}:${p2(a%60)}`}
function isoToMs(s){if(!isStr(s)||!/^\d{4}-\d{2}-\d{2}[T ]\d/.test(s))return null;
 const m=strip(s).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2})(?::?(\d{2}))?(?::?(\d{2})(?:[.,](\d{1,6}))?)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?$/i);if(!m)return null;
 const [y,mo,da,h,mi,se]=[1,2,3,4,5,6].map(i=>+(m[i]||0)),ms=m[7]?+(m[7]+'000000').slice(0,6)/1000:0;
 if(mo<1||mo>12||da<1||da>31||h>23||mi>59||se>59)return null;let t;
 if(m[8]){const z=m[8].toUpperCase(),off=z==='Z'?0:(z[0]==='-'?-1:1)*(+z.slice(1,3)*60+ +(z.replace(':','').slice(3,5)||0));t=Date.UTC(y,mo-1,da,h,mi,se)+ms-off*60000}
 else t=new Date(y,mo-1,da,h,mi,se).getTime()+ms;/* no offset written: this computer's local time */
 const chk=new Date(Date.UTC(y,mo-1,da));if(chk.getUTCDate()!==da)return null;return Math.round(t)}
function enc(key,v){if(TIME_KEYS.has(key)&&isNum(v)&&v>1e11&&v<1e14){const iso=msToIso(v);if(iso)return iso}
 if(v===null||v===undefined)return 'null';if(typeof v==='boolean')return v?'true':'false';if(isNum(v))return pyDumps(v);
 if(isStr(v))return plainOk(v)?v:JSON.stringify(v);
 if(Array.isArray(v)&&v.every(isStr))return '['+v.map(x=>plainOk(x,true)?x:JSON.stringify(x)).join(', ')+']';return pyDumps(v)}
function splitFlow(s){const out=[];let cur='',q=null;for(let i=0;i<s.length;i++){const c=s[i];
 if(q){cur+=c;if(c==='\\'&&q==='"'&&i+1<s.length){cur+=s[i+1];i++}else if(c===q)q=null}
 else if((c==='"'||c==="'")&&!strip(cur)){q=c;cur+=c}else if(c===','){out.push(cur);cur=''}else cur+=c}
 out.push(cur);return out}
function dec(s){s=strip(s);if(!s)return null;
 if('"[{'.includes(s[0])){try{return JSON.parse(whole(s))}catch(e){
  if(s.startsWith('[[')&&s.endsWith(']]'))return s;/* a link to another card, written without quotes: text */
  if(s[0]==='['&&s.endsWith(']'))return splitFlow(s.slice(1,-1)).filter(x=>strip(x)).map(dec);
  if(s[0]==='"'&&s.endsWith('"')&&s.length>1)return s.slice(1,-1);return s}}
 if(s[0]==="'"&&s.endsWith("'")&&s.length>1)return s.slice(1,-1).split("''").join("'");
 const low=s.toLowerCase();if(low==='true')return true;if(low==='false')return false;if(low==='null'||low==='~')return null;
 if(NUM_RE.test(s)&&s.length<300&&Number.isFinite(Number(s)))return Number(s);return s}
function parseMd(text){const warns=[];text=text.replace(/^\ufeff+/,'').replace(/\r\n/g,'\n').replace(/\r/g,'\n');const lines=text.split('\n');
 if(!lines.length||strip(lines[0])!=='---')return [{},stripNL(text),warns];
 let end=null;for(let i=1;i<lines.length;i++)if(strip(lines[i])==='---'||strip(lines[i])==='...'){end=i;break}
 if(end===null)throw new BadInput('the frontmatter starts with --- but never ends with ---');
 const fields={},fm=lines.slice(1,end);let i=0;
 while(i<fm.length){const line=fm[i];i++;if(!strip(line)||line.replace(/^\s+/,'').startsWith('#'))continue;
  const m=line.match(KEY_RE);if(!m||line[0]===' '||line[0]==='\t'){warns.push('skipped a line it could not read: '+strip(line).slice(0,60));continue}
  const key=strip(m[1]),raw=m[2]||'';
  if(['|','|-','>','>-'].includes(strip(raw))){const block=[];while(i<fm.length&&(fm[i].startsWith(' ')||fm[i].startsWith('\t')||!strip(fm[i]))){block.push(strip(fm[i]));i++}
   fields[key]=strip(block.join(strip(raw).startsWith('|')?'\n':' '))}
  else if(!strip(raw)){const items=[];while(i<fm.length&&/^\s*-\s/.test(fm[i]+' ')){items.push(dec(strip(fm[i]).slice(1)));i++}fields[key]=items.length?items:null}
  else fields[key]=dec(raw)}
 return [fields,stripNL(lines.slice(end+1).join('\n')),warns]}
function buildMd(fields,order,body){const keys=order.filter(k=>k in fields).concat(sortKeys(fields).filter(k=>!order.includes(k)));
 let text=['---',...keys.map(k=>k+': '+enc(k,fields[k])),'---'].join('\n')+'\n';if(body)text+='\n'+stripNL(body)+'\n';return text}
function slug(s,n=60){s=truthy(s)?pyStr(s):'';return s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,n).replace(/^-+|-+$/g,'')}
/* windows can't make a file or folder called con, aux, nul, com1... so those get a dash */
const fileOk=n=>/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(n)?n+'-':n;
const safeId=s=>{s=s===null||s===undefined||s===''||s===false||s===0?'':pyStr(s);return ID_RE.test(s)?s:(slug(s,80)||'x')};

/* ---------------- cards and boards */
function timesIn(d){TIME_KEYS.forEach(k=>{if(k in d){const ms=isoToMs(d[k]);if(ms!==null)d[k]=ms}});return d}
const txt=v=>isStr(v)?v:truthy(v)?String(v):'';
function cardToMd(t){const f={};Object.keys(t).forEach(k=>{if(!['board','goal','handoff','done','review','trail','high','med','low'].includes(k))f[k]=t[k]});
 const pr=truthy(t.high)?'high':t.med===true?'medium':t.low===true?'low':'';if(pr)f.priority=pr;
 Object.entries(CARD_DEFAULTS).forEach(([k,d])=>{if(k in f&&(pyEq(f[k],d)||f[k]===null))delete f[k]});
 let body='';[['goal','']].concat(SECTIONS).forEach(([key,head])=>{const v=strip(txt(t[key]));if(!v)return;
  if(v.split('\n').some(l=>SECTION_ALIASES[strip(l).toLowerCase()])){f[key]=v;return}
  body+=(body?'\n\n':'')+(head?head+'\n\n':'')+v});
 return buildMd(f,CARD_ORDER,body)}
function mdToCard(text,fallback){const [f,body,warns]=parseMd(text);const t=timesIn({...f});
 const parts={goal:[],handoff:[],done:[],review:[],trail:[]};let cur='goal';
 body.split('\n').forEach(line=>{const k=SECTION_ALIASES[strip(line).toLowerCase()];if(k){cur=k;return}parts[cur].push(line)});
 if(!truthy(f.title)){const j=parts.goal.findIndex(l=>l.startsWith('# '));if(j>=0){t.title=strip(parts.goal[j].slice(2));parts.goal.splice(j,1)}}
 Object.entries(parts).forEach(([k,v])=>{const x=stripNL(v.join('\n'));if(x||!isStr(t[k]))t[k]=x});
 t.id=t.id!==null&&t.id!==undefined&&t.id!==''?pyStr(t.id):fallback;
 t.title=truthy(t.title)?pyStr(t.title):fallback.split('-').join(' ');
 let st=strip(truthy(t.status)?pyStr(t.status):'backlog').toLowerCase();st=STATUS_ALIASES[st]||st;
 if(!COLUMNS.includes(st)){warns.push(`status "${st}" is not a column, so it shows in backlog`);st='backlog'}t.status=st;
 const pr=strip(truthy(t.priority)?pyStr(t.priority):'').toLowerCase();delete t.priority;
 t.high=pr==='high';t.med=pr==='medium'||pr==='med';t.low=pr==='low';
 Object.entries(CARD_DEFAULTS).forEach(([k,d])=>{if(t[k]===null||t[k]===undefined)t[k]=Array.isArray(d)?[...d]:d});
 ['tags','people'].forEach(k=>{let v=t[k];if(isStr(v))v=v.split(',').map(strip);t[k]=Array.isArray(v)?v.map(x=>strip(pyStr(x))).filter(Boolean):[]});
 t.tags=t.tags.map(x=>x.toLowerCase());return [t,warns]}
/* a card with no rank (made by hand or by an AI) goes to the top of its column, newest first. same as serve.py rank_new_on_top */
function rankNewOnTop(tasks){for(const col of COLUMNS){const cards=tasks.filter(t=>t.status===col),nw=cards.filter(t=>!isNum(t.rank));if(!nw.length)continue;
 const rs=cards.filter(t=>isNum(t.rank)).map(t=>t.rank),top=rs.length?Math.min(...rs):0;
 nw.sort((a,b)=>((isNum(b.created)?b.created:0)-(isNum(a.created)?a.created:0))||(a.file<b.file?-1:a.file>b.file?1:0));nw.forEach((t,i)=>{t.rank=top-1000*(nw.length-i)})}}
function boardToMd(b){const f={};Object.keys(b).forEach(k=>{if(k!=='desc'&&k!=='folder'&&!(k in KINDS)&&b[k]!==null&&b[k]!==undefined)f[k]=b[k]});return buildMd(f,BOARD_ORDER,strip(txt(b.desc)))}
function mdToBoard(text,fallback){const [f,body,warns]=parseMd(text);const b=timesIn({...f});
 b.id=b.id!==null&&b.id!==undefined&&b.id!==''?pyStr(b.id):fallback;b.name=truthy(b.name)?pyStr(b.name):fallback;b.desc=strip(body);
 if(isStr(b.today))b.today=b.today.split(',').map(strip).filter(Boolean);return [b,warns]}

/* the id written in a board.md, or one made from its folder name */
const boardId=(raw,name)=>{if(isStr(raw))try{const [f]=parseMd(raw);if(f.id!==null&&f.id!==undefined&&f.id!==''&&ID_RE.test(pyStr(f.id)))return pyStr(f.id)}catch(e){}return safeId(name)};

const today=()=>{const d=new Date();return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
const join=(...p)=>p.filter(x=>x!=='').join('/');
const base=p=>p.split('/').pop();
const extOf=n=>{const i=n.lastIndexOf('.');return i>0?[n.slice(0,i),n.slice(i)]:[n,'']};

/* the Store: paths are relative to the picked folder ('' is the folder itself). fs is the small file api:
 read(rel,stamp) -> null | {stamp, same} | {stamp, text} | {stamp, bad}, write(rel,text), list(rel) -> [{name,dir}],
 exists(rel), remove(rel), move(from,to), mkdir(rel). src-tauri/src/main.rs has the real one. */
function makeStore(fs,dirLabel){
 const cache=new Map();/* rel -> {stamp,text,bad} */
 const S={dir:dirLabel,indexKey:null,lastFiles:{},ids:{},/* ids: board folder -> its id, for when board.md can't be read for a moment (icloud still fetching it) */
 async read(rel){const c=cache.get(rel);const r=await fs.read(rel,c?c.stamp:null);if(!r){cache.delete(rel);return null}
  if(r.same&&c)return c;const e={stamp:r.stamp,text:r.bad?null:r.text,bad:!!r.bad};cache.set(rel,e);return e},
 async readText(rel){const r=await this.read(rel);if(!r)return null;if(r.bad)throw new BadInput("can't be read as utf-8 text");return r.text},
 async write(rel,data,onlyIfChanged){if(onlyIfChanged){const r=await this.read(rel);if(r&&!r.bad&&r.text===data)return}await fs.write(rel,data);cache.delete(rel)},
 async trash(rel){const dest=join('trash',today());await fs.mkdir(dest);const name=base(rel);let target=join(dest,name),n=2;const [st,ex]=extOf(name);
  while(await fs.exists(target)){target=join(dest,`${st}-${n}${ex}`);n++}await fs.move(rel,target);cache.delete(rel)},
 async mdFiles(rel){return (await fs.list(rel)).filter(e=>!e.dir&&e.name.endsWith('.md')&&!e.name.startsWith('.')).map(e=>e.name).sort()},
 async folders(){const out=Object.create(null);await fs.mkdir('boards');const names=(await fs.list('boards')).filter(e=>!e.name.startsWith('.')&&e.dir).map(e=>e.name).sort();
  for(const name of names){const path=join('boards',name);let raw;
   try{raw=await this.readText(join(path,'board.md'));if(raw===null)continue;parseMd(raw);this.ids[path]=boardId(raw,name)}catch(e){raw=undefined}/* locked or broken right now: it's still the same board */
   const bid=this.ids[path]||boardId(raw,name);
   if(!(bid in out))out[bid]=path}return out},
 async folderVersion(folder){const parts=[];let rels=['board.md'].concat((await this.mdFiles(join(folder,'cards'))).map(n=>'cards/'+n));
  for(const k of Object.keys(KINDS))rels=rels.concat((await this.mdFiles(join(folder,k))).map(n=>k+'/'+n));
  for(const rel of rels){
  let r;try{r=await this.read(join(folder,rel))}catch(e){r={bad:true,stamp:'closed'}}if(r)parts.push(rel,'\0',r.bad?'\ufffdbad:'+r.stamp:r.text,'\0')}return sha16(parts)},
 async scanCards(folder){const out=[];for(const name of await this.mdFiles(join(folder,'cards'))){let raw;
  try{raw=await this.readText(join(folder,'cards',name))}catch(e){out.push([name,null,[e.message]]);continue}if(raw===null)continue;
  const stem=name.slice(0,-3),fb=stem.includes('--')?stem.slice(stem.lastIndexOf('--')+2):stem;
  try{const [card,w]=mdToCard(raw,safeId(fb));out.push([name,card,w])}catch(e){out.push([name,null,[e.message]])}}return out},
 async loadBoard(bid,folder){folder=folder||(await this.folders())[bid];if(!folder)return [null,null];const rel=folder.slice(0);let warnings=[],board;
  try{const raw=await this.readText(join(folder,'board.md'));if(raw===null)throw new BadInput('missing');const [b,w]=mdToBoard(raw,bid);board=b;warnings=warnings.concat(w.map(x=>`${rel}/board.md: ${x}`))}
  catch(e){return [{error:`${rel}/board.md can't be read: ${e.message}`},await this.folderVersion(folder)]}
  board.id=bid;board.folder=rel;
  for(const k of Object.keys(KINDS)){const [items,w]=await this.scanItems(folder,k);board[k]=items.map(d=>({...d,file:`${rel}/${d.file}`}));warnings=warnings.concat(w.map(x=>`${rel}/${x}`))}
  const tasks=[],seen=new Set();
  for(const [name,card,w] of await this.scanCards(folder)){warnings=warnings.concat(w.map(x=>`${rel}/cards/${name}: ${x}`));
   if(card===null){warnings.push(`${rel}/cards/${name} was skipped until it is fixed`);continue}
   if(seen.has(card.id)){warnings.push(`${rel}/cards/${name} has the same id as another card, so it was skipped`);continue}
   seen.add(card.id);card.board=bid;card.file=`${rel}/cards/${name}`;tasks.push(card)}
  rankNewOnTop(tasks);const doc={board,tasks};if(warnings.length)doc.warnings=warnings.slice(0,20);return [doc,await this.folderVersion(folder)]},
 async newFolder(board){const b=fileOk(slug(board.name)||'board');let name=b,n=2;while(await fs.exists(join('boards',name))){name=`${b}-${n}`;n++}return join('boards',name)},
 async saveBoard(bid,board,tasks,ifMatch){const fo=await this.folders();let folder=fo[bid];const have=folder?await this.folderVersion(folder):'none';
  if(ifMatch&&ifMatch!==have)return [409,have];if(!folder)folder=await this.newFolder(board);
  const nb={};Object.keys(board).forEach(k=>{if(k!=='id'&&k!=='folder')nb[k]=board[k]});nb.id=bid;board=nb;
  await this.write(join(folder,'board.md'),boardToMd(board),true);
  for(const k of Object.keys(KINDS))if(Array.isArray(board[k]))await this.saveItems(folder,k,board[k]);const cards=join(folder,'cards');await fs.mkdir(cards);
  const onDisk=Object.create(null);for(const [name,card] of await this.scanCards(folder))if(card!==null&&!(card.id in onDisk))onDisk[card.id]=name;
  const keep=new Set(),files={};
  for(let t of tasks){if(!t||typeof t!=='object'||Array.isArray(t)||!truthy(t.id))continue;const x={};Object.keys(t).forEach(k=>{if(k!=='board'&&k!=='file')x[k]=t[k]});t=x;
   const tid=pyStr(t.id),data=cardToMd(t),want=`${slug(t.title,50)||'card'}--${safeId(tid)}.md`,old=onDisk[tid];
   let name=old&&(old===want||old.slice(0,-3)===safeId(tid))?old:want;
   if(old&&old!==name){if(await fs.exists(join(cards,name)))name=old;else{await fs.move(join(cards,old),join(cards,name));cache.delete(join(cards,old))}}/* title changed: the file follows it. renamed, never deleted first */
   else if(!old&&await fs.exists(join(cards,name))){await this.trash(join(cards,name));Object.keys(onDisk).forEach(k=>{if(onDisk[k]===name)delete onDisk[k]})}/* a file with this name that could not be read: keep it, in the trash */
   await this.write(join(cards,name),data,true);keep.add(name);files[tid]=`${folder}/cards/${name}`}
  for(const name of Object.values(onDisk))if(!keep.has(name)&&await fs.exists(join(cards,name)))await this.trash(join(cards,name));
  await this.refreshIndex(true);this.lastFiles={board:folder,cards:files};return [200,await this.folderVersion(folder)]},
 async deleteBoard(bid,ifMatch){const folder=(await this.folders())[bid];if(!folder)return [200,null];const have=await this.folderVersion(folder);
  if(ifMatch&&ifMatch!==have)return [409,have];let dest=join('trash',today(),'board-'+base(folder)),n=2;
  while(await fs.exists(dest)){dest=dest.replace(/[-0-9]+$/,'')+'-'+n;n++}await fs.mkdir(join('trash',today()));await fs.move(folder,dest);cache.clear();await this.refreshIndex(true);return [200,dest.slice(6)]},
 /* deleted boards: trash/<date>/board-<folder>/. same rules as serve.py: a key is only ever looked up in this list, never used as a path */
 async trashed(){const out=new Map(),days=(await fs.list('trash')).filter(e=>e.dir&&/^\d{4}-\d{2}-\d{2}$/.test(e.name)).map(e=>e.name).sort().reverse();
  for(const day of days)for(const name of (await fs.list(join('trash',day))).filter(e=>e.dir&&e.name.startsWith('board-')).map(e=>e.name).sort())
   if(await fs.exists(join('trash',day,name,'board.md')))out.set(day+'/'+name,join('trash',day,name));return out},
 async boardMd(path){try{return await this.readText(join(path,'board.md'))}catch(e){return null}},
 async listTrash(){const out=[];for(const [key,path] of await this.trashed()){let name=base(path).slice(6);
   try{const [f]=parseMd(await this.boardMd(path)||'');if(truthy(f.name))name=pyStr(f.name)}catch(e){}/* still listed, under its folder's name */
   out.push({key,name,day:key.slice(0,10),cards:(await this.mdFiles(join(path,'cards'))).length})}return out},
 async restoreBoard(key){const src=(await this.trashed()).get(key);if(!src)return [404,'that board is not in the trash any more'];
  const name=base(src).slice(6)||'board',bid=boardId(await this.boardMd(src),name),live=await this.folders();if(Object.hasOwn(live,bid))return [409,'that board is already here'];
  const ids=new Set((await this.scanCards(src)).filter(x=>x[1]).map(x=>x[1].id));
  for(const f of Object.values(live))if((await this.scanCards(f)).some(x=>x[1]&&ids.has(x[1].id)))return [409,'some of its cards are already on another board'];
  let dest=join('boards',name),n=2;while(await fs.exists(dest)){dest=join('boards',`${name}-${n}`);n++}
  await fs.move(src,dest);cache.clear();await this.refreshIndex(true);return [200,bid]},
 async versions(){const o={};for(const [bid,f] of Object.entries(await this.folders()))o[bid]=await this.folderVersion(f);return o},
 async scanItems(folder,kind){const out=[],seen=new Set();let warnings=[];for(const name of await this.mdFiles(join(folder,kind))){let raw,f,body,w;
  try{raw=await this.readText(join(folder,kind,name));if(raw===null)continue;[f,body,w]=parseMd(raw)}catch(e){warnings.push(`${kind}/${name}: ${e.message}, so it was skipped`);continue}
  const d=timesIn({...f});d.id=ID_RE.test(pyStr(truthy(d.id)?d.id:''))?pyStr(d.id):safeId(name.slice(0,-3));
  if(seen.has(d.id)){warnings.push(`${kind}/${name} has the same id as another file, so it was skipped`);continue}seen.add(d.id);
  if(kind==='people'&&!truthy(d.name)&&body.startsWith('# ')){const i=body.indexOf('\n'),first=i<0?body:body.slice(0,i);body=i<0?'':body.slice(i+1);d.name=strip(first.slice(2))}
  d[KINDS[kind]]=strip(body);d.file=`${kind}/${name}`;warnings=warnings.concat(w.map(x=>`${kind}/${name}: ${x}`));out.push(d)}return [out,warnings]},
 async saveItems(folder,kind,items){const onDisk=Object.create(null);(await this.scanItems(folder,kind))[0].forEach(d=>{onDisk[d.id]=d.file.slice(d.file.indexOf('/')+1)});const keep=new Set();
  for(const doc of items){if(!doc||typeof doc!=='object'||Array.isArray(doc)||!ID_RE.test(pyStr(truthy(doc.id)?doc.id:'')))continue;const iid=pyStr(doc.id),f={};
   Object.keys(doc).forEach(k=>{const v=doc[k];if(k!==KINDS[kind]&&k!=='file'&&k!=='board'&&v!==null&&v!==undefined&&v!=='')f[k]=v});
   const body=doc[KINDS[kind]],name=onDisk[iid]||fileOk(iid)+'.md';/* an AI may have named the file differently: keep its name */
   await this.write(join(folder,kind,name),buildMd(f,KIND_ORDER[kind],truthy(body)?pyStr(body):''),true);keep.add(name)}
  for(const name of Object.values(onDisk)){const p=join(folder,kind,name);if(!keep.has(name)&&await fs.exists(p)){if(kind==='inbox'){await fs.remove(p);cache.delete(p)}else await this.trash(p)}}},
 /* people and inbox from before they were per board (people/, inbox/ at the top): inbox notes go to the board they came from,
  a person to every board whose cards link them, or the oldest board. the old folders move to backup/ */
 async migrateSharedItems(){const olds=[];for(const k of Object.keys(KINDS))if((await this.mdFiles(k)).length)olds.push(k);const fo=await this.folders();
  if(!olds.length||!Object.keys(fo).length)return;const docs={};for(const [bid,f] of Object.entries(fo)){const [d]=await this.loadBoard(bid,f);if(d&&!d.error)docs[bid]=d}
  const ids=Object.keys(docs);if(!ids.length)return;const cr=b=>isNum(docs[b].board.created)?docs[b].board.created:0;let first=ids[0];ids.forEach(b=>{if(cr(b)<cr(first))first=b});
  for(const kind of olds){const [items]=await this.scanItems('',kind);
   for(const d of items){delete d.file;const targets=kind==='inbox'?[d.board in docs?d.board:first]:(ids.filter(bid=>docs[bid].tasks.some(t=>(t.people||[]).includes(d.id))).length?ids.filter(bid=>docs[bid].tasks.some(t=>(t.people||[]).includes(d.id))):[first]);
    for(const bid of targets){const b=docs[bid].board,x={};Object.keys(d).forEach(k=>{if(k!=='board')x[k]=d[k]});b[kind]=(b[kind]||[]).filter(y=>y.id!==d.id).concat([x])}}
   for(const bid of ids)await this.saveItems(fo[bid],kind,docs[bid].board[kind]||[]);
   const n=new Date(),dest=`backup/${kind}-shared-${n.getFullYear()}${p2(n.getMonth()+1)}${p2(n.getDate())}-${p2(n.getHours())}${p2(n.getMinutes())}${p2(n.getSeconds())}`;await fs.mkdir('backup');await fs.move(kind,dest)}
  cache.clear()},
 async loadSettings(){const r=await this.read('settings.json');if(!r)return [{},null];const v=await sha16([r.bad?'\ufffdbad:'+r.stamp:r.text]);
  try{const d=JSON.parse(r.text);return [d&&typeof d==='object'&&!Array.isArray(d)?d:{},v]}catch(e){return [{},v]}},
 async migrateJson(){const olds=(await fs.list('boards')).filter(e=>!e.dir&&e.name.endsWith('.json')&&!e.name.startsWith('.')).map(e=>e.name).sort();if(!olds.length)return;
  const d=new Date(),backup=`backup/json-${d.getFullYear()}${p2(d.getMonth()+1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
  for(const name of olds){const path=join('boards',name);let board,tasks;
   try{const doc=JSON.parse(await this.readText(path));board=doc.board||{};tasks=doc.tasks||[];if(typeof board!=='object'||Array.isArray(board)||!Array.isArray(tasks))throw 0}catch(e){continue}
   const bid=safeId(name.slice(0,-5));if(!(bid in await this.folders()))await this.saveBoard(bid,board,tasks,null);await fs.mkdir(backup);await fs.move(path,join(backup,name));cache.delete(path)}},
 async refreshIndex(force){const v=await this.versions(),key=JSON.stringify(sortKeys(v).map(k=>[k,v[k]]));
  if(!force&&key===this.indexKey)return;this.indexKey=key;await this.write('INDEX.md',await this.buildIndex(),true)},
 async buildIndex(){const now=Date.now(),L=['# work assistant index','',"made by serve.py, rebuilt after every change. don't edit it: edit the card files.",
  'one line per card: [column] priority title (due) (later) people -> file. archived cards are only counted.','a card\'s id is the part after -- in its file name. (later) = the person said not now, leave it alone.','file paths are relative to this folder. AGENTS.md at the repo root explains the format.',''];
  const fo=Object.entries(await this.folders()).sort((a,b)=>a[1]<b[1]?-1:a[1]>b[1]?1:0);
  for(const [bid,folder] of fo){const [doc]=await this.loadBoard(bid,folder);if(!doc||doc.error){L.push(`## board: ${base(folder)} (can't be read, fix board.md)`,'');continue}
   const b=doc.board;L.push(`## board: ${pyStr(b.name)}  (${b.folder}/)`);let arch=0,doneOld=[];
   for(const col of COLUMNS){let live=[];doc.tasks.filter(t=>t.status===col).forEach(t=>{const a=t.archived===true||(t.archived!==false&&col==='done'&&isNum(t.doneAt)&&now-t.doneAt>7*864e5);if(a)arch++;else live.push(t)});
    live.sort((a,b)=>(isNum(a.rank)?a.rank:0)-(isNum(b.rank)?b.rank:0));if(col==='done'&&live.length>15){doneOld=live.slice(15);live=live.slice(0,15)}
    live.forEach(t=>{const pr=truthy(t.high)?' !high':truthy(t.med)?' !medium':truthy(t.low)?' !low':'',due=truthy(t.due)?` (due ${pyStr(t.due)})`:'',ppl=t.people.length?' @'+t.people.join(' @'):'';
     L.push(`- [${COLUMN_NAMES[col]}]${pr} ${t.title}${due}${t.later===true&&col!=='done'?' (later)':''}${ppl} -> ${t.file.slice(b.folder.length+1)}`)})}
   const extra=[];if(doneOld.length)extra.push(`${doneOld.length} more done cards`);if(arch)extra.push(`${arch} archived cards`);if(extra.length)L.push('- not listed: '+extra.join(', '));
   const ppl=[...(b.people||[])].sort((x,y)=>{const a=pyStr(truthy(x.name)?x.name:x.id).toLowerCase(),c=pyStr(truthy(y.name)?y.name:y.id).toLowerCase();return a<c?-1:a>c?1:0});
   if(ppl.length)L.push('- people (people/): '+ppl.map(p=>`${p.id} = ${truthy(p.name)?pyStr(p.name):p.id}${truthy(p.role)?', '+pyStr(p.role):''}`).join('; '));
   const ni=(b.inbox||[]).length;if(ni)L.push(`- inbox (inbox/): ${ni} unsorted note${ni===1?'':'s'}`);
   if(doc.warnings)L.push('- problems: '+doc.warnings.slice(0,5).join('; '));L.push('')}
  return L.join('\n')},
 async init(){for(const s of ['boards','reports'])await fs.mkdir(s);await this.write('README.md',DATA_README,true);await this.migrateJson();await this.migrateSharedItems();await this.refreshIndex()}};
 return S}

const DATA_README=`# work assistant data

serve.py writes this folder every time you change something in the app.
read \`INDEX.md\` first: one line per card. the repo's \`AGENTS.md\` explains the format.

- \`boards/<board>/board.md\`: one board (name, settings, description)
- \`boards/<board>/cards/<title>--<id>.md\`: one card. frontmatter on top, the card's notes below
- \`boards/<board>/people/<person-id>.md\`: one person you work with on that board
- \`boards/<board>/inbox/<id>.md\`: one quick inbox note for that board, not sorted yet
- \`boards/<board>/reports/\`: what-i-did reports for that board. \`reports/\`: reports for all boards
- \`settings.json\`: app settings
- \`trash/\`: deleted cards and boards, in case you need one back
- \`backup/\`: old json boards and old shared people and inbox folders, kept after they moved

you, or an AI, can edit these files by hand. the app picks up changes within a few seconds.

## for AI helpers

the short version of the rules (the full ones: https://github.com/grpchatdstryr/work-assistant/blob/main/AGENTS.md):

- read \`INDEX.md\`, then only the card files you need. stay on the board you were given.
- \`[[card id|card name]]\` in a card is a link to another card on the same board.
- \`@person-id\` in a card's text names a person from that board's \`people/\` folder. add them to \`people:\` too.
- \`later: true\` means "not now": leave that card alone unless the person asks.
- new card: a new \`.md\` file in that board's \`cards/\` folder with \`title:\` and \`status:\`. leave out \`rank\`, it goes on top.
- moving a card: change \`status\` and delete its \`rank:\` line.
- your finished work goes to \`review\`, with a \`## review\` section. the person moves it to \`done\`.
- read a card before you start. update its \`## handoff\` and \`next\` before you stop, and add a line at the end of \`## trail\`.
- never delete files, never write secrets, never edit \`INDEX.md\`.
- write like a helpful teammate: short, plain, to the point.
  https://github.com/grpchatdstryr/work-assistant/blob/main/agents/writing.md
`;

/* the api: same paths, answers and errors as serve.py's Handler. returns {status, body} */
function makeApi(fs,dirLabel){const st=makeStore(fs,dirLabel);let ready=null,lock=Promise.resolve();
 const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const parse=b=>{if(!b)throw new BadInput('body missing or too big');try{return JSON.parse(whole(b))}catch(e){throw new BadInput('bad json: '+e.message)}};
 async function route(method,path,headers,body){
  if(method==='GET'){
   if(path==='/api/settings'){const [s,v]=await st.loadSettings();return [200,{settings:s,fresh:v===null&&!Object.keys(await st.folders()).length,data:st.dir}]}
   if(path==='/api/versions'){const [,sv]=await st.loadSettings();await st.refreshIndex();return [200,{boards:await st.versions(),settings:sv}]}
   if(path==='/api/boards'){const out=[];for(const [bid,f] of Object.entries(await st.folders())){const [doc,v]=await st.loadBoard(bid,f);if(doc!==null)out.push({id:bid,doc,version:v})}return [200,{boards:out}]}
   if(path==='/api/trash')return [200,{boards:await st.listTrash()}];
   let m=path.match(/^\/api\/board\/([^/]+)$/);if(m){if(!ID_RE.test(m[1]))return [400,{error:'bad board id'}];const [doc,v]=await st.loadBoard(m[1]);if(doc===null)return [404,{error:'no such board'}];return [200,{id:m[1],doc,version:v}]}
   return [404,{error:'unknown'}]}
  if(method==='PUT'){
   if(path==='/api/settings'){const b=parse(body),ch=isObj(b)?b.set:null;if(!isObj(ch))throw new BadInput('expected {set: {key: value}}');const [cur]=await st.loadSettings();
    Object.entries(ch).forEach(([k,v])=>{if(v===null)delete cur[k];else cur[k]=pyStr(v)});const data=dumpJson(cur)+'\n';await st.write('settings.json',data);return [200,{version:await sha16([data])}]}
   let m=path.match(/^\/api\/board\/([^/]+)$/);if(m){const bid=m[1];if(!ID_RE.test(bid))throw new BadInput('bad board id');const b=parse(body);
    if(!isObj(b)||!Array.isArray(b.tasks)||!isObj(b.board))throw new BadInput('expected {board: {...}, tasks: [...]}');
    const [code,v]=await st.saveBoard(bid,b.board,b.tasks,headers['If-Match']||headers['if-match']||null);if(code===409)return [409,{error:'changed on disk',version:v}];return [200,{version:v,files:st.lastFiles}]}
   if(path==='/api/trash'){const b=parse(body),key=isObj(b)?b.restore:null;if(!isStr(key))throw new BadInput('expected {restore: key}');/* put a deleted board back */
    const [code,out]=await st.restoreBoard(key);return [code,code===200?{id:out}:{error:out}]}
   if(path==='/api/report'){const b=parse(body),name=slug(isObj(b)?b.name:'',80),text=isObj(b)?b.text:null;if(!name||!isStr(text))throw new BadInput('expected {name, text}');
    const bd=isObj(b)&&truthy(b.board)?pyStr(b.board):'',folder=ID_RE.test(bd)?(await st.folders())[bd]:null;/* one board's report goes in its folder */
    const rel=join(folder||'','reports',name+'.md');await st.write(rel,text);return [200,{file:rel}]}
   return [404,{error:'unknown'}]}
  if(method==='DELETE'){
   let m=path.match(/^\/api\/board\/([^/]+)$/);if(m){if(!ID_RE.test(m[1]))return [400,{error:'bad board id'}];const [code,v]=await st.deleteBoard(m[1],headers['If-Match']||headers['if-match']||null);
    return [code,code===200?{version:null,trash:v}:{error:'changed on disk',version:v}]}
   return [404,{error:'unknown'}]}
  return [405,{error:'method not allowed'}]}
 /* one call at a time, like serve.py's LOCK */
 async function handle(method,path,headers={},body=null){const run=async()=>{try{if(!ready)ready=st.init().catch(e=>{ready=null;throw e});await ready;
   const [s,b]=await route(method,path,headers,body);return {status:s,body:b}}
  catch(e){return e instanceof BadInput?{status:400,body:{error:e.message}}:{status:500,body:{error:String(e&&e.message||e)}}}};
  const p=lock.then(run,run);lock=p.catch(()=>{});return p}
 return {handle,store:st}}

g.WAFolder={makeApi,makeStore,cardToMd,mdToCard,boardToMd,mdToBoard,parseMd,buildMd,enc,dec,slug,safeId,msToIso,isoToMs,pyDumps,dumpJson};

/* ---------------- desktop glue: only inside the desktop app. main.rs puts window.__WA_DESK__ in before any page script runs */
const D=g.__WA_DESK__,inv=g.__TAURI__&&g.__TAURI__.core&&g.__TAURI__.core.invoke;
if(!D||!inv)return;
const fs={read:(rel,stamp)=>inv('fs_read',{rel,stamp}),write:(rel,text)=>inv('fs_write',{rel,text}),list:rel=>inv('fs_list',{rel}),exists:rel=>inv('fs_exists',{rel}),
 remove:rel=>inv('fs_remove',{rel}),move:(from,to)=>inv('fs_move',{from,to}),mkdir:rel=>inv('fs_mkdir',{rel})};
const api=makeApi(fs,D.folder);
let hold=null;/* set while you pick another folder: no call may start, or it could land in the new one */
/* fetch() look-alike for storage.js: api/... paths go to the folder, as if serve.py had answered */
D.fetch=async(url,o={})=>{if(hold)await hold;const path='/'+String(url).replace(/^(\.\/|\/)+/,'').split(/[?#]/)[0];
 const r=await api.handle((o.method||'GET').toUpperCase(),decodeURIComponent(path),o.headers||{},o.body==null?null:String(o.body));
 return new Response(JSON.stringify(r.body),{status:r.status,headers:{'Content-Type':'application/json','X-Work-Assistant':'1'}})};
/* opens the folder picker. picked one: main.rs opens a new window on it and closes this one, so this one stays on hold for good */
D.chooseFolder=async()=>{let go;hold=new Promise(r=>{go=r});await api.handle('GET','/api/settings');/* waits for the call that is still running */
 let ok=false;try{ok=await inv('choose_folder')}finally{if(!ok){hold=null;go()}}return ok};
/* board exports land in exports/ inside your folder (a desktop window has no downloads bar) */
D.downloads={save:async({filename,data})=>{const n=String(filename||'export').replace(/[^A-Za-z0-9._-]+/g,'-').replace(/^[.-]+/,'')||'export';await fs.write('exports/'+n,String(data))}};
})(typeof window!=='undefined'?window:globalThis);
