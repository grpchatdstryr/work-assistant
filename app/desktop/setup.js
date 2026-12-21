/* desktop app only (src-tauri/), first run: ask main.rs to show the folder picker. it opens the app once you pick one. */
const go=document.getElementById('go'),msg=document.getElementById('msg');
go.onclick=async()=>{go.disabled=true;msg.textContent='';
 try{const ok=await window.__TAURI__.core.invoke('choose_folder');if(!ok)msg.textContent='no folder picked yet.'}
 catch(e){msg.textContent='that did not work: '+e}finally{go.disabled=false}};
