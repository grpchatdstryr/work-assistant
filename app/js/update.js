/* work assistant: "update now", mac app only. in the browser (serve.py) this file does nothing.
   main.rs asks github for latest.json on the newest release. a newer version shows a quiet note at the bottom left.
   "update now" downloads it, checks its signature, swaps the app and restarts. your cards stay in your folder.
   after the restart a note says if it worked. the version and "check for updates" sit at the bottom of the logo menu,
   and the mac's own app menu has "check for updates…" too. both call WAUpdate.check(true). */
(function(g){
'use strict';
const D=g.__WA_DESK__,inv=g.__TAURI__&&g.__TAURI__.core&&g.__TAURI__.core.invoke;
if(!D||!inv)return;
const SKIP='wa-update-later',TRY='wa-update-try',V=String(D.version||''),mem={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let el=null,busy=false;

/* the note: one line of text plus up to two buttons. built with dom nodes, never html strings */
function show(text,btns){
 if(!el){el=document.createElement('div');el.className='upd';el.setAttribute('role','status');document.body.append(el)}
 el.replaceChildren();const p=document.createElement('span');p.className='upt';p.textContent=text;el.append(p);
 if(btns&&btns.length){const a=document.createElement('span');a.className='upa';
  btns.forEach(b=>{const x=document.createElement('button');x.type='button';x.textContent=b.label;if(b.go)x.className='go';x.onclick=b.fn;a.append(x)});el.append(a)}
 el.hidden=false}
function hide(){if(el)el.hidden=true}
const msg=e=>String(e&&e.message||e||'something went wrong');

async function install(v){
 if(busy)return;busy=true;show('downloading '+v+'… the app restarts by itself when it is ready.');
 mem.set(TRY,v);
 try{await inv('update_install')}catch(e){busy=false;mem.del(TRY);show('the update did not work: '+msg(e),[{label:'ok',fn:hide}])}}

/* manual: from the menu, so always answer. otherwise: on launch, quiet, and only once per version after "later" */
async function check(manual){
 if(busy)return;if(manual)show('checking for updates…');
 let r;try{r=await inv('update_check')}catch(e){if(manual)show('could not check for updates. are you online?',[{label:'ok',fn:hide}]);return}
 if(!r||!r.version){if(manual)show('you have the newest version ('+(r&&r.current||'?')+').',[{label:'ok',fn:hide}]);return}
 if(!manual&&mem.get(SKIP)===r.version)return;
 show('new version '+r.version+' ready (you have '+r.current+').',[{label:'later',fn:()=>{mem.set(SKIP,r.version);hide()}},{label:'update now',go:1,fn:()=>install(r.version)}])}

/* the first start after "update now": say if the new version is really the one running */
function after(){const v=mem.get(TRY);if(!v)return;mem.del(TRY);
 if(v===V)show('updated. you are on '+V+' now.',[{label:'ok',fn:hide}]);
 else show('the update to '+v+' did not finish. you still have '+V+'.',[{label:'ok',fn:hide},{label:'try again',go:1,fn:()=>check(true)}])}

/* the logo menu's last line: check for updates, with the version you're on */
function menuLine(){const m=document.getElementById('appm');if(!m||!V)return;const b=document.createElement('button'),n=document.createElement('span'),v=document.createElement('span');
 b.type='button';b.id='upb';b.className='ib lb';b.setAttribute('role','menuitem');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>';
 n.className='lbl';n.textContent='check for updates';v.className='n';v.textContent=V;b.setAttribute('aria-label','check for updates. you have version '+V);b.append(n,v);b.onclick=()=>check(true);m.append(document.createElement('hr'),b)}

g.WAUpdate={check};
if(V){after();menuLine()}
setTimeout(()=>{if(!el||el.hidden)check(false)},4000);
setInterval(()=>{if(!el||el.hidden)check(false)},6*3600e3);
})(typeof window!=='undefined'?window:globalThis);
