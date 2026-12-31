/* work assistant: helpers, local server settings, dates, theme, toast */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* microsoft 365 links (word, excel, powerpoint, onenote, teams, outlook, sharepoint) get a small app badge and a readable name, like obsidian links do.
   a plain letter tile in the app's color, not the real logo. msInfo(url object) -> {k: key, l: letter, n: name} or null */
const MSA={w:['W','word'],x:['X','excel'],p:['P','powerpoint'],o:['N','onenote'],v:['V','visio'],t:['T','teams'],m:['O','outlook'],s:['S','sharepoint'],l:['L','loop'],f:['F','forms'],b:['PDF','pdf'],r:['','bible']};
/* the bible's icon is a drawing, not a letter: lucide's book (lucide.dev, ISC license) with a cross on the cover, since lucide has no bible */
const BIBI='<svg viewBox="0 0 24 24"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/><path d="M12 5.5v8"/><path d="M9 8.5h6"/></svg>';
/* bible.com links show the passage: /bible/111/JHN.3.16-18.NIV is "John 3:16-18 NIV". read from the address, nothing is fetched.
   bibRef(url object) -> the name, or '' when the link has no passage in it (then it stays a plain link) */
const BIB=('GEN Genesis,EXO Exodus,LEV Leviticus,NUM Numbers,DEU Deuteronomy,JOS Joshua,JDG Judges,RUT Ruth,1SA 1 Samuel,2SA 2 Samuel,1KI 1 Kings,2KI 2 Kings,1CH 1 Chronicles,2CH 2 Chronicles,EZR Ezra,NEH Nehemiah,EST Esther,JOB Job,PSA Psalm,PRO Proverbs,ECC Ecclesiastes,SNG Song of Songs,ISA Isaiah,JER Jeremiah,LAM Lamentations,EZK Ezekiel,DAN Daniel,HOS Hosea,JOL Joel,AMO Amos,OBA Obadiah,JON Jonah,MIC Micah,NAM Nahum,HAB Habakkuk,ZEP Zephaniah,HAG Haggai,ZEC Zechariah,MAL Malachi,'
 +'MAT Matthew,MRK Mark,LUK Luke,JHN John,ACT Acts,ROM Romans,1CO 1 Corinthians,2CO 2 Corinthians,GAL Galatians,EPH Ephesians,PHP Philippians,COL Colossians,1TH 1 Thessalonians,2TH 2 Thessalonians,1TI 1 Timothy,2TI 2 Timothy,TIT Titus,PHM Philemon,HEB Hebrews,JAS James,1PE 1 Peter,2PE 2 Peter,1JN 1 John,2JN 2 John,3JN 3 John,JUD Jude,REV Revelation').split(',').reduce((o,x)=>{o[x.slice(0,3)]=x.slice(4);return o},{});
function bibRef(x){if(!/^((www|m|my)\.)?bible\.com$/i.test(x.hostname))return '';let p=x.pathname;try{p=decodeURIComponent(p)}catch(e){}
 for(const s of p.split('/')){const m=/^([1-3]?[a-z]{2,3})\.(\d{1,3})(?:\.(\d{1,3}(?:[-,+]\d{1,3})*))?(?:\.([\p{L}\p{N}-]{1,20}))?$/iu.exec(s),b=m&&BIB[m[1].toUpperCase()];
  if(b)return b+' '+m[2]+(m[3]?':'+m[3].replace(/[,+]/g,', '):'')+(m[4]?' '+m[4].toUpperCase():'')}
 return ''}
const MSEXT={doc:'w',docx:'w',dotx:'w',docm:'w',xls:'x',xlsx:'x',xlsm:'x',xlsb:'x',csv:'x',ppt:'p',pptx:'p',ppsx:'p',pptm:'p',one:'o',vsdx:'v',pdf:'b',loop:'l'};
function msInfo(x){if(!x||!/^https?:$/.test(x.protocol))return null;const h=x.hostname.toLowerCase();let path='';try{path=decodeURIComponent(x.pathname)}catch(e){path=x.pathname}const lp=path.toLowerCase();
 const nm=k=>({k,l:MSA[k][0],n:MSA[k][1]});
 const bib=bibRef(x);if(bib)return {...nm('r'),n:bib};
 if(/(^|\.)teams\.(microsoft|live)\.com$|^teams\.cloud\.microsoft$/.test(h)){const r=nm('t');
  if(/\/l\/meetup-join\//.test(lp))r.n='teams meeting';else if(/\/l\/message\//.test(lp))r.n='teams message';else if(/\/l\/chat\//.test(lp))r.n='teams chat';
  else if(/\/l\/channel\//.test(lp)){const seg=path.split('/').filter(Boolean);r.n=seg.length>3?'# '+seg[3]:'teams channel'}else if(/\/l\/(team|entity|app)\//.test(lp))r.n='teams';return r}
 if(/^outlook\.(office|office365|live)\.com$|^outlook\.cloud\.microsoft$/.test(h)){const r=nm('m');r.n=/calendar|\/event/.test(lp)||/calendar/.test(x.hash)?'outlook event':'outlook email';return r}
 if(!/(\.sharepoint\.com|\.sharepoint\.us|onedrive\.live\.com|^1drv\.ms|(^|\.)office\.com|officeapps\.live\.com|(^|\.)cloud\.microsoft|onenote\.com)$/.test(h))return null;
 const file=x.searchParams.get('file')||x.searchParams.get('filename')||path.split('/').filter(Boolean).pop()||'',em=/\.([a-z0-9]{2,5})$/i.exec(file),ext=em?em[1].toLowerCase():'';
 const sc=/^\/:([a-z]):\//.exec(lp),sub=h.split('.')[0];
 let k=MSEXT[ext]||(sc&&{w:'w',x:'x',p:'p',o:'o',v:'v',b:'b',f:'s',u:'s',t:'s',i:'s'}[sc[1]])||({word:'w',excel:'x',powerpoint:'p',onenote:'o',loop:'l',forms:'f'})[sub]||(/onenote/.test(h)?'o':'')||(/forms/.test(lp)?'f':'')||'s';
 const r=nm(k);if(ext&&MSEXT[ext])r.n=file;else if(k==='s'||/^\/:[a-z]:\/r\//.test(lp)){const seg=path.split('/').filter(s=>s&&!/^:[a-z]:$|^(r|g|s|sites|teams|personal|_layouts|15|forms|allitems\.aspx)$/i.test(s));r.n=seg.length?seg[seg.length-1].replace(/\.aspx$/i,''):MSA[k][1]}else r.n=MSA[k][1]+' file';
 r.n=r.n.slice(0,60);return r}
const msA=(x,cls='')=>{const m=msInfo(x);if(!m)return '';return `<a class="lk ms ms-${m.k}${cls}" href="${esc(x.href)}" target="_blank" rel="noopener noreferrer" title="${esc(MSA[m.k][1]+': '+x.href)}"><span class="msi" aria-hidden="true">${m.k==='r'?BIBI:m.l}</span><span class="msn">${esc(m.n)}</span></a>`};
/* text with links shown as short safe links: http and https only, everything else escaped. obsidian:// links get their own chip row (obChips) */
/* links to other cards ([[card]], see text.js) show the card's name */
const lnk=s=>clParts(noOb(s)).map(p=>typeof p==='string'?lnkUrl(p):clA(p)).join('');
const lnkUrl=s=>{const re=/https?:\/\/[^\s<>"'`]+/gi,out=[];let last=0,m;
 while((m=re.exec(s))){const u=m[0].replace(/[.,;:!?)\]}]+$/,'');out.push(esc(s.slice(last,m.index)));let x=null;try{x=new URL(u)}catch(e){}
  if(x&&msInfo(x))out.push(msA(x));
  else if(x&&(x.protocol==='http:'||x.protocol==='https:'))out.push(`<a class="lk" href="${esc(x.href)}" target="_blank" rel="noopener noreferrer" title="${esc(x.href)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>${esc(x.hostname.replace(/^www\./,''))}</a>`);else out.push(esc(u));
  last=m.index+u.length;re.lastIndex=last}
 out.push(esc(s.slice(last)));return out.join('')};
const COLS=[['backlog','backlog'],['ready','ready'],['progress','in progress'],['blocked','blocked'],['review','in review'],['done','done']];
const CN=Object.fromEntries(COLS);
const OWNERS=['Lead','Agent 1','Agent 2','Agent 3','Unassigned'];
/* local server mode (serve.py): when the page comes from serve.py on this computer, every setting and every board
 lives in json files in its data folder, nothing in the browser. checked once, before anything reads a setting.
 anywhere else (opened as a file, a static host, inside claude) this is null and nothing changes. */
/* desktop app (src-tauri/): js/folder.js answers the same api calls from the folder you picked. main.rs hands over
 settings.json before the page runs, and a reload reuses this window's last copy, since a desktop app has no sync read. */
const DESK=window.__WA_DESK__&&window.__WA_DESK__.fetch?window.__WA_DESK__:null;
const wfetch=(u,o)=>DESK?DESK.fetch(u,o):fetch(u,o);
const NOSRV=()=>DESK?'could not write to your folder. is it still there?':'the local server is not answering. is serve.py still running?';
const SRV=(()=>{if(DESK){const r={set:{},q:{},t:0,fresh:!!DESK.fresh,mig:null,desk:1};let s=DESK.settings||{};
  try{const m=JSON.parse(sessionStorage.getItem('wa-desk')||'null');if(m&&m.boot===DESK.boot&&m.set)s=m.set}catch(e){}
  Object.entries(s).forEach(([k,v])=>{if(typeof v==='string')r.set[k]=v});return r}
 if(!/^https?:$/.test(location.protocol)||!/^(127\.0\.0\.1|localhost)$/.test(location.hostname))return null;
 try{const x=new XMLHttpRequest();x.open('GET','api/settings',false);x.setRequestHeader('X-Work-Assistant','1');x.send();
  if(x.status!==200||x.getResponseHeader('X-Work-Assistant')!=='1')return null;
  const d=JSON.parse(x.responseText),r={set:{},q:{},t:0,fresh:!!d.fresh,mig:null,dir:typeof d.data==='string'?d.data:''};
  Object.entries(d.settings||{}).forEach(([k,v])=>{if(typeof v==='string')r.set[k]=v});
  /* first run with an empty data folder: move anything this browser already saved here into the files */
  if(r.fresh){try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!/^wa-/.test(k))continue;const v=localStorage.getItem(k);if(k==='wa-local'){try{r.mig=JSON.parse(v)}catch(e){}}else{r.set[k]=v;r.q[k]=v}}}catch(e){}}
  return r}catch(e){return null}})();
const srvFlush=keep=>{if(!SRV)return;clearTimeout(SRV.t);const q=SRV.q;if(!Object.keys(q).length)return;SRV.q={};
 wfetch('api/settings',{method:'PUT',keepalive:keep===true,headers:{'Content-Type':'application/json','X-Work-Assistant':'1',...DIRH()},body:JSON.stringify({set:q})})
  .then(r=>{if(!r.ok)throw new Error('settings not saved')}).catch(e=>{SRV.q={...q,...SRV.q};S.err='not saved: '+NOSRV();render()})};
/* the folder everything is saved in, in full. '' when there is none (browser only, claude) */
const DIR=()=>DESK?String(DESK.folder||''):SRV&&SRV.dir||'';
/* every call says which folder this page was opened on, so a server started again with another one says no */
const DIRH=()=>SRV&&SRV.dir?{'X-Work-Assistant-Folder':encodeURIComponent(SRV.dir)}:{};
const ls=SRV?{get(k){return Object.prototype.hasOwnProperty.call(SRV.set,k)?SRV.set[k]:null},set(k,v){v=String(v);if(SRV.set[k]===v)return;SRV.set[k]=v;SRV.q[k]=v;if(DESK)try{sessionStorage.setItem('wa-desk',JSON.stringify({boot:DESK.boot,set:SRV.set}))}catch(e){}clearTimeout(SRV.t);SRV.t=setTimeout(srvFlush,300)}}
 :{get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
if(SRV){addEventListener('pagehide',()=>srvFlush(true));if(Object.keys(SRV.q).length)SRV.t=setTimeout(srvFlush,300)}
const S={boards:new Map(),tasks:new Map(),cur:ls.get('wa-board'),mode:'wait',err:'',ro:false,loaded:{b:false,t:false}};
const F={q:'',o:'',t:'',e:'',p:'',d:''};
let dl=null,D=null,noClickUntil=0,toastT=null;

/* dates and timeline state */
const MON='jan feb mar apr may jun jul aug sep oct nov dec'.split(' '),WD='sun mon tue wed thu fri sat'.split(' ');
const ZM=[[7,'1 week'],[14,'2 weeks'],[30,'1 month'],[91,'3 months'],[365,'1 year']];
const TL={z:ZM.some(x=>x[0]===+ls.get('wa-tz'))?+ls.get('wa-tz'):30,open:ls.get('wa-tl')!=='0'};
const today0=()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const pd=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof s==='string'?s:'');if(!m)return null;const d=new Date(+m[1],m[2]-1,+m[3]);return d.getMonth()===m[2]-1&&d.getDate()===+m[3]?d:null};
const ddiff=(a,b)=>Math.round((a-b)/864e5);
const fmtDate=d=>MON[d.getMonth()]+' '+d.getDate();
const fmtD=s=>{const d=pd(s);return d?fmtDate(d):''};
/* due: "2026-12-28", or with a time "2026-12-28T15:00" on this computer's own clock. other spellings are read too (seconds, a space
   instead of the T, a zone at the end), but only those two are written. a time that can't be is left out, the day stays */
const dueP=s=>{const m=/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/i.exec(typeof s==='string'?s.trim():''),d=m&&pd(m[1]);if(!d)return null;
 if(m[2]===undefined||+m[2]>23||+m[3]>59)return{day:m[1],d,at:''};
 if(m[4]){const z=m[4].toUpperCase();if(z==='Z'&&m[2]+m[3]==='0000')return{day:m[1],d,at:''}; /* other tools write a plain date like this */
  const x=new Date(`${m[1]}T${m[2]}:${m[3]}:00${z==='Z'||z.includes(':')?z:z.slice(0,3)+':'+z.slice(3)}`);if(isNaN(x))return{day:m[1],d,at:''};const p=n=>String(n).padStart(2,'0');return{day:isoD(x),d:pd(isoD(x)),at:p(x.getHours())+':'+p(x.getMinutes())}}
 return{day:m[1],d,at:m[2]+':'+m[3]}};
const dd=s=>{const p=dueP(s);return p?p.d:null};
const validDue=s=>{const p=dueP(s);return p?p.day+(p.at?'T'+p.at:''):''};
/* another day, same time */
const dueOn=(day,was)=>{const p=dueP(was);return day+(p&&p.at?'T'+p.at:'')};
/* the moment it's late: that time, or the end of the day when there is none. no due date: far away, so it sorts last */
const dueMs=s=>{const p=dueP(s);if(!p)return 9e15;if(!p.at)return +addD(p.d,1)-1;const [h,m]=p.at.split(':');return +new Date(p.d.getFullYear(),p.d.getMonth(),p.d.getDate(),+h,+m)};
const fmtAt=a=>{const [h,m]=a.split(':');return (h%12||12)+(m==='00'?'':':'+m)+(h<12?' am':' pm')};
const dueTxt=s=>{const p=dueP(s);return p?fmtDate(p.d)+(p.at?', '+fmtAt(p.at):''):''};
const isoD=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
/* card dates: created is ms (real time) or yyyy-mm-dd (date only, no fake time). done = doneAt ms. */
const okCr=v=>(typeof v==='number'&&Number.isFinite(v)&&v>1.5e12&&v<4e12)||!!pd(v);
const crDay=t=>okCr(t.created)?(typeof t.created==='number'?new Date(t.created):pd(t.created)):null;
const fmtT=ms=>{const d=new Date(ms);let h=d.getHours();const ap=h<12?'am':'pm';h=h%12||12;return h+':'+String(d.getMinutes()).padStart(2,'0')+' '+ap};
const fmtFull=ms=>{const d=new Date(ms);return fmtDate(d)+', '+d.getFullYear()+' '+fmtT(ms)};
const crTxt=t=>!okCr(t.created)?'':typeof t.created==='number'?fmtFull(t.created):fmtD(t.created)+', '+pd(t.created).getFullYear();
const hasDone=t=>t.status==='done'&&Number.isFinite(t.doneAt);
const took=t=>{const a=crDay(t);if(!a||!hasDone(t))return '';const b=new Date(t.doneAt),n=Math.max(0,ddiff(new Date(b.getFullYear(),b.getMonth(),b.getDate()),new Date(a.getFullYear(),a.getMonth(),a.getDate())));return n===0?'same day':n===1?'took 1 day':'took '+n+' days'};
const okUp=t=>typeof t.updated==='number'&&Number.isFinite(t.updated)&&t.updated>1.5e12;
const dtsTip=t=>[crTxt(t)&&'created '+crTxt(t),okUp(t)&&'updated '+ago(t.updated),dd(t.due)&&'due '+dueTxt(t.due),hasDone(t)&&'done '+fmtFull(t.doneAt)].filter(Boolean).join(' · ');
const donePill=t=>{const k=took(t);return `<span class="pill due dnp">done ${fmtDate(new Date(t.doneAt))}${k?' · '+k:''}</span>`};
let TLR={start:today0(),N:30},TDS=new Set();
const todayIds=b=>(Array.isArray(b&&b.today)?b.today:[]).filter(id=>{const t=S.tasks.get(id);return t&&t.board===b.id&&!isArch(t)});
function setToday(b,l){if(S.ro||!b)return;const x=S.boards.get(b.id)||b;put('b',{...x,today:[...new Set(l)]});l.forEach(id=>{const t=S.tasks.get(id);if(t&&(t.tmr||t.later))put('t',{...t,tmr:'',later:false})})}
/* tomorrow: t.tmr is the day it moves to today (yyyy-mm-dd). on that day or later it lands on the today list */
const tmrDay=()=>isoD(addD(today0(),1)),isTmr=t=>typeof t.tmr==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(t.tmr)&&t.tmr>isoD(today0());
function setTmr(t,on){if(S.ro||!t)return;const b=S.boards.get(t.board);if(on&&b&&todayIds(b).includes(t.id)){const x=S.boards.get(b.id);put('b',{...x,today:(x.today||[]).filter(i=>i!==t.id)})}put('t',{...(S.tasks.get(t.id)||t),tmr:on?tmrDay():'',...(on?{later:false}:{})})}
/* later: you chose "not now". the card fades, never counts as stale, and leaves today and tomorrow */
const isLater=t=>t.later===true&&t.status!=='done';
function setLater(t,on){if(S.ro||!t)return;const b=S.boards.get(t.board);if(on&&b&&todayIds(b).includes(t.id))put('b',{...b,today:(b.today||[]).filter(i=>i!==t.id)});put('t',{...(S.tasks.get(t.id)||t),later:!!on,...(on?{tmr:'',staleMark:false}:{})})}
let ROLL=0;function tmrRoll(){if(ROLL||S.ro)return;const dk=isoD(today0()),due=[...S.tasks.values()].filter(t=>typeof t.tmr==='string'&&t.tmr&&t.tmr<=dk);if(!due.length)return;ROLL=1;try{due.forEach(t=>{const b=S.boards.get(t.board);if(b&&!isArch(t)){const x=S.boards.get(b.id);put('b',{...x,today:[...new Set([...(Array.isArray(x.today)?x.today:[]),t.id])]})}put('t',{...S.tasks.get(t.id),tmr:''})})}finally{ROLL=0}}
/* a new day, or a due time that just passed: draw again. not in the middle of a drag */
{let dk=isoD(today0()),was=Date.now();const chk=()=>{if(D)return;const n=Date.now(),k=isoD(today0()),late=[...S.tasks.values()].some(t=>{if(!t.due||t.status==='done')return false;const m=dueMs(t.due);return m>=was&&m<n});was=n;if(k!==dk||late){dk=k;render()}};setInterval(chk,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()})}
const isMed=t=>!t.high&&t.med===true;
const isLow=t=>!t.high&&!isMed(t)&&t.low===true;
const prio=t=>t.high?'high':isMed(t)?'medium':isLow(t)?'low':'normal';
const PRW={high:3,medium:2,normal:1,low:0};
const isStale=t=>t.status!=='done'&&t.status!=='blocked'&&!t.later&&(!!t.staleMark||(typeof t.updated==='number'&&Date.now()-t.updated>7*864e5));
const isOD=t=>t.status!=='done'&&dueMs(t.due)<Date.now();

/* the look on screen right now, kept in this browser so js/first.js can use it before the next first paint. only a copy:
   the real theme lives in the settings and the board. (no wa- in the name, so it's never moved into the settings) */
function lookKeep(){const d=document.documentElement.dataset;try{localStorage.setItem('last-look',(d.theme||'')+' '+(d.acc||''))}catch(e){}}
function theme(t){if(t)document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme;
 const dark=t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches;const dm=$('#dm');dm.innerHTML=dark?'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>':'<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>';dm.title='theme: light or dark, and this board\'s colors';dm.setAttribute('aria-label','theme');lookKeep()}
theme(ls.get('wa-theme'));
function modeFlip(){const now=document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');const t=now==='dark'?'light':'dark';ls.set('wa-theme',t);theme(t)}
$('#dm').onclick=()=>themesDlg();
function sidebar(on){$('#wrap').classList.toggle('nosb',!on);$('#sb').setAttribute('aria-pressed',on);$('#sb').setAttribute('aria-label',on?'hide sidebar':'show sidebar');ls.set('wa-side',on?'1':'0')}
sidebar(ls.get('wa-side')===null?innerWidth>860:ls.get('wa-side')!=='0');
$('#sb').onclick=()=>{sidebar($('#wrap').classList.contains('nosb'));render()};
function todayPanel(on){$('#wrap').classList.toggle('nort',!on);$('#tdb').setAttribute('aria-pressed',on);$('#tdb').setAttribute('aria-label',on?'hide today list':'show today list');ls.set('wa-today',on?'1':'0')}
todayPanel(ls.get('wa-today')===null?innerWidth>1100:ls.get('wa-today')!=='0');
$('#ibx').onclick=()=>inboxDlg();

document.addEventListener('keydown',e=>{if(e.key!=='b'||e.metaKey||e.ctrlKey||e.altKey||D||!$('#dlg').hidden||!$('#focus').hidden||e.target.closest('input,textarea,select,[contenteditable]')||!cur())return;e.preventDefault();inboxDlg()});
$('#tdb').onclick=()=>{todayPanel($('#wrap').classList.contains('nort'));render()};
$('#tlb').onclick=()=>tlToggle();
/* the top bar's "more" menu: today list, timeline, wins, dark mode, philosophy. the buttons keep their own jobs */
/* arrow keys, home and end in any menu. true when it used the key */
function menuKeys(m,e){if(!/^(ArrowDown|ArrowUp|Home|End)$/.test(e.key))return false;e.preventDefault();const l=[...m.querySelectorAll('button:not([hidden]):not(:disabled)')],n=l.length,i=l.indexOf(document.activeElement);if(n)l[e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowDown'?1:-1)+n)%n].focus();return true}
/* top bar menus (the app, view): one behavior. arrow keys move, esc closes, a click picks and closes */
function menuWire(mb,mm,wrap){const set=on=>{mm.hidden=!on;mb.setAttribute('aria-expanded',String(on));mb.classList.toggle('on',on)};
 mb.onclick=e=>{e.stopPropagation();document.querySelectorAll('.top .tmenu:not([hidden])').forEach(o=>{if(o!==mm)o.hidden=true});set(mm.hidden);if(!mm.hidden){const f=mm.querySelector('button:not([hidden])');f&&f.focus()}};
 mm.addEventListener('click',e=>{if(e.target.closest('button'))setTimeout(()=>set(false),0)});
 document.addEventListener('click',e=>{if(!mm.hidden&&!e.target.closest(wrap))set(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!mm.hidden){e.stopImmediatePropagation();set(false);mb.focus()}},true);
 mm.addEventListener('keydown',e=>{if(e.key==='Tab')set(false);else menuKeys(mm,e)});return set}
menuWire($('#moreb'),$('#morem'),'.more');menuWire($('#appb'),$('#appm'),'.brand');
$('#aib').onclick=()=>agentsOpen();$('#hkb').onclick=()=>hkDlg();
$('#pkb').onclick=()=>parkDlg();
document.addEventListener('keydown',e=>{if(e.key!=='t'||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.repeat||D||!$('#dlg').hidden||!$('#focus').hidden||!$('#philo').hidden||CP.on||e.target.closest('input,textarea,select,[contenteditable]')||!cur())return;e.preventDefault();tlToggle()});

function toast(t,undo){const e=$('#toast');e.textContent=t;if(undo){const u=document.createElement('button');u.type='button';u.className='tundo';u.textContent='undo';u.onclick=()=>{e.hidden=true;undo()};e.append(u)}e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,undo?6000:2600)}
function clearDue(t){if(!t||S.ro)return;const was=t.due;put('t',{...t,due:''});toast(`date cleared: ${t.title}`,()=>{const x=S.tasks.get(t.id);x&&put('t',{...x,due:was})})}
function fail(e){const c=e&&e.code;if(c==='invalid_argument'){S.ro=true;S.err='you can view this board but not change it.'}else if(c==='quota_exceeded')S.err='storage is full. export and delete old boards or tasks.';else S.err='not saved: '+((e&&e.message)||e||'unknown error');render()}
const nid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
