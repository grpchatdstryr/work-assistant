/* work assistant: runs in <head>, before anything is drawn. puts back the light or dark mode and the board colors from
   last time, so a refresh doesn't flash blue first. core.js and board.js set the real ones a moment later. */
try{const [t,a]=(localStorage.getItem('last-look')||'').split(' '),d=document.documentElement.dataset;
if(/^(light|dark)$/.test(t))d.theme=t;if(/^(neutral|brown|purple)$/.test(a))d.acc=a}catch(e){}
