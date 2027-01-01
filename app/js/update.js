/* work assistant: the version you're on and "check for updates", the last line of the logo menu.
   two ways, one look. opened as a file, hosted, or inside claude: no server to ask, so none of this shows.

   with serve.py: it only looks when you press it. serve.py asks github for the newest release, through git, and compares.
   nothing updates by itself: a newer version shows the commands to run. see check_updates() in serve.py.

   mac app: "update now".
   main.rs asks github for latest.json on the newest release. a newer version shows a quiet note at the bottom left.
   "update now" downloads it, checks its signature, swaps the app and restarts. your cards stay in your folder.
   after the restart a note says if it worked. the mac's own app menu has "check for updates…" too. that and the logo menu both call WAUpdate.check(true). */
(function(g){
'use strict';
const D=g.__WA_DESK__,inv=g.__TAURI__&&g.__TAURI__.core&&g.__TAURI__.core.invoke;
const web=!D&&typeof SRV!=='undefined'&&!!SRV;
if(!web&&(!D||!inv))return;
const SKIP='wa-update-later',TRY='wa-update-try',V=String(D&&D.version||''),mem={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let el=null,busy=false;

/* the note: one line of text, commands to run (optional), plus up to two buttons. built with dom nodes, never html strings */
function show(text,btns,cmd){
 if(!el){el=document.createElement('div');el.className='upd';el.setAttribute('role','status');document.body.append(el)}
 el.replaceChildren();const p=document.createElement('span');p.className='upt';p.textContent=text;el.append(p);
 if(cmd){const c=document.createElement('pre');c.className='upc';c.textContent=cmd;el.append(c)}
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

/* the logo menu's last line: check for updates, with the version you're on. v is what shows, say is the same in words */
function menuLine(ver,say,go){const m=document.getElementById('appm'),old=document.getElementById('upb');if(!m)return;
 if(old){old.lastChild.textContent=ver;old.setAttribute('aria-label','check for updates. '+say);return}
 const b=document.createElement('button'),n=document.createElement('span'),v=document.createElement('span');
 b.type='button';b.id='upb';b.className='ib lb';b.setAttribute('role','menuitem');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>';
 n.className='lbl';n.textContent='check for updates';v.className='n';v.textContent=ver;b.setAttribute('aria-label','check for updates. '+say);b.append(n,v);b.onclick=go;m.append(document.createElement('hr'),b)}

/* ---- with serve.py */
const REPO='https://github.com/grpchatdstryr/work-assistant',OK=[{label:'ok',fn:hide}],PAGE=no=>[{label:no,fn:hide},{label:'open the download page',go:1,fn:()=>{g.open(REPO+'/releases/latest','_blank','noopener');hide()}}],many=(n,w)=>n+' '+w+(n===1?'':'s');
let page='';/* the commit this page was loaded from */
/* 27.1.3 = that release (year, month, count). 27.1.3 +8 = 8 changes after it. no release known: the short commit. nothing known: "?" */
function webName(m){return m.version?m.version+(m.after?' +'+m.after:''):m.commit?m.commit.slice(0,7):'?'}
function webLine(m){menuLine(webName(m),m.version?'you have version '+m.version+(m.after?' plus '+many(m.after,'newer change'):''):m.commit?'you have commit '+m.commit.slice(0,7):'the version you have is not known',webCheck)}
async function webAsk(path,o){const r=await fetch(path,{cache:'no-store',...o,headers:{'Content-Type':'application/json','X-Work-Assistant':'1'}});if(!r.ok)throw new Error(r.status);return r.json()}
async function webCheck(){if(busy)return;busy=true;show('asking github for the newest version…');let m;
 try{m=await webAsk('api/update',{method:'POST',body:'{}'})}catch(e){show('the local server is not answering. is serve.py still running?',OK);return}finally{busy=false}
 /* this folder didn't know its release, but it has the newest one */
 if(!m.version&&(m.state==='newest'||m.state==='ahead')){m.version=m.newest;m.after=m.own}
 webLine(m);const have=webName(m),old=m.restart?' the server still runs the old code: stop it and start it again.':page&&m.commit&&m.commit!==page?' refresh this page to use it.':'';
 if(m.error){show({offline:'could not reach github. are you online?',cert:'git could not check that it is really github, so it stopped. see docs/security.md.',busy:'github says that\'s too many checks for now. try again in an hour.',nogit:'there is no git on this computer, and that is what asks github. you have '+have+'. the newest version is on the download page.'}[m.error]||'github gave an answer that makes no sense. try again later.',m.error==='nogit'?PAGE('close'):OK);return}
 if(m.state==='newest'){show('you have the newest version ('+m.newest+').'+old,OK);return}
 if(m.state==='ahead'){show('you\'re ahead: '+m.newest+' is the newest release, and you have '+many(m.own,'change')+' on top of it.'+old,OK);return}
 const t=m.state==='behind'?'version '+m.newest+' is out. you have '+have+(m.own?', with '+many(m.own,'change')+' that '+(m.own===1?'is':'are')+' not in it':'')+'.'
  :'the newest version is '+m.newest+'. '+'there is no way to tell from this folder if you have it.';
 if(m.how==='zip'){show(t+' to update: download the new zip and move your data folder into it.',PAGE('later'));return}
 const cmd=(m.branch&&m.branch!=='main'?'git checkout main\n':'')+'git pull';
 show(t+' to get it: stop the server, run this in the work assistant folder, then start it again. your boards stay.',[{label:'later',fn:hide},{label:'copy',go:1,fn:()=>copyText(cmd,'copied. paste it in the terminal')}],cmd)}
if(web){webAsk('api/version').then(m=>{page=m.commit;webLine(m)}).catch(()=>{});g.WAUpdate={check:webCheck};return}

g.WAUpdate={check};
if(V){after();menuLine(V,'you have version '+V,()=>check(true))}
setTimeout(()=>{if(!el||el.hidden)check(false)},4000);
setInterval(()=>{if(!el||el.hidden)check(false)},6*3600e3);
})(typeof window!=='undefined'?window:globalThis);
