/* work assistant: "update now", mac app only. in the browser (serve.py) this file does nothing.
   main.rs asks github for latest.json on the newest release. a newer version shows a quiet note at the bottom left.
   "update now" downloads it, checks its signature, swaps the app and restarts. your cards stay in your folder.
   the app menu's "check for updates…" calls WAUpdate.check(true). */
(function(g){
'use strict';
const D=g.__WA_DESK__,inv=g.__TAURI__&&g.__TAURI__.core&&g.__TAURI__.core.invoke;
if(!D||!inv)return;
const SKIP='wa-update-later',mem={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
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
 try{await inv('update_install')}catch(e){busy=false;show('the update did not work: '+msg(e),[{label:'ok',fn:hide}])}}

/* manual: from the menu, so always answer. otherwise: on launch, quiet, and only once per version after "later" */
async function check(manual){
 if(busy)return;if(manual)show('checking for updates…');
 let r;try{r=await inv('update_check')}catch(e){if(manual)show('could not check for updates. are you online?',[{label:'ok',fn:hide}]);return}
 if(!r||!r.version){if(manual)show('you have the newest version ('+(r&&r.current||'?')+').',[{label:'ok',fn:hide}]);return}
 if(!manual&&mem.get(SKIP)===r.version)return;
 show('new version '+r.version+' ready (you have '+r.current+').',[{label:'later',fn:()=>{mem.set(SKIP,r.version);hide()}},{label:'update now',go:1,fn:()=>install(r.version)}])}

g.WAUpdate={check};
setTimeout(()=>check(false),4000);
setInterval(()=>{if(!el||el.hidden)check(false)},6*3600e3);
})(typeof window!=='undefined'?window:globalThis);
