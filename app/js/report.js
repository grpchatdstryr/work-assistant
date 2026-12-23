/* work assistant: what i did report. pick dates (this week by default), get what you finished
 and what you worked on, grouped by board. copy it as text for your boss, or save it as a .md file
 (with serve.py it goes to data/reports/). uses each card's doneAt, updated and created times. */
const RP={from:'',to:'',scope:''};/* scope '' = the board you are on, 'all' = every board */
function rpRange(k){const t=today0();if(k==='last'){const s=addD(weekStart(t),-7);return[isoD(s),isoD(addD(s,6))]}if(k==='month')return[isoD(new Date(t.getFullYear(),t.getMonth(),1)),isoD(t)];return[isoD(weekStart(t)),isoD(t)]}
function rpData(){const a=pd(RP.from),z=pd(RP.to);if(!a||!z)return null;const lo=+a,hi=+addD(z,1),inR=v=>typeof v==='number'&&v>=lo&&v<hi;
 const bs=RP.scope==='all'?boards():[cur()].filter(Boolean);
 return bs.map(b=>{const ts=allTasksOf(b.id);
  const fin=ts.filter(t=>t.status==='done'&&inR(t.doneAt)).sort((x,y)=>x.doneAt-y.doneAt);
  const wk=ts.filter(t=>!fin.includes(t)&&t.status!=='done'&&(inR(t.updated)||(typeof t.created==='number'&&inR(t.created)))).sort((x,y)=>COLS.findIndex(c=>c[0]===y.status)-COLS.findIndex(c=>c[0]===x.status)||(y.updated||0)-(x.updated||0));
  return {b,fin,wk}}).filter(g=>g.fin.length||g.wk.length)}
const rpDay=s=>{const d=pd(s);return d?fmtDate(d)+', '+d.getFullYear():s};
function rpText(){const g=rpData();if(!g)return '';const nf=g.reduce((n,x)=>n+x.fin.length,0),nw=g.reduce((n,x)=>n+x.wk.length,0);
 let bid='';const one=s=>clTxt(s,bid).replace(/\s+/g,' ').trim();
 const L=[`# what i did: ${rpDay(RP.from)} to ${rpDay(RP.to)}`,'',g.length?`${nf} finished, ${nw} worked on${g.length>1?`, across ${g.length} boards`:''}.`:'nothing finished or worked on in these dates.'];
 g.forEach(({b,fin,wk})=>{bid=b.id;L.push('',`## ${one(b.name)}`);
  if(fin.length){L.push('',`### finished (${fin.length})`);fin.forEach(t=>L.push(`- ${one(t.title)} (${fmtDate(new Date(t.doneAt))})${one(t.why)?'. why: '+one(t.why):one(t.summary)?': '+one(t.summary):''}`))}
  if(wk.length){L.push('',`### worked on (${wk.length})`);wk.forEach(t=>L.push(`- ${one(t.title)}: ${CN[t.status]||t.status}${one(t.why)?' (why: '+one(t.why)+')':''}${t.status==='blocked'&&one(t.blockers)?' ('+one(t.blockers)+')':''}${t.status!=='blocked'&&one(t.next)?'. next: '+one(t.next):''}`))}});
 return L.join('\n')+'\n'}
function reportDlg(){if(!RP.from){[RP.from,RP.to]=rpRange('this')}
 const txt=rpText(),bs=boards(),b=cur();
 open(`<div class="row"><h2>what i did</h2><span class="sp"></span></div>
 <div class="rpc"><div class="seg" role="group" aria-label="quick dates">${[['this','this week'],['last','last week'],['month','this month']].map(([k,l])=>{const[a,z]=rpRange(k);return `<button type="button" data-rpr="${k}" aria-pressed="${RP.from===a&&RP.to===z}">${l}</button>`}).join('')}</div>
 <label>from<input type="date" id="rp-from" value="${esc(RP.from)}"></label><label>to<input type="date" id="rp-to" value="${esc(RP.to)}"></label>
 ${bs.length>1?`<label>boards<select id="rp-b"><option value="">this board: ${esc(b?b.name:'')}</option><option value="all"${RP.scope==='all'?' selected':''}>all boards</option></select></label>`:''}</div>
 <div class="mdv rpv">${txt?mdHtml(txt):'<p class="tdempty">pick a from and a to date.</p>'}</div>
 <p class="tlx">finished = moved to done in these dates. worked on = changed or added in these dates, not done yet.</p>
 <div class="row"><span class="sp"></span><button type="button" id="rpx">close</button><button type="button" id="rpsave"${txt?'':' disabled'}>save as file</button><button type="button" class="go" id="rpcopy"${txt?'':' disabled'}>copy text</button></div>`);
 $('#rpx').onclick=close;
 $('#dlg').querySelectorAll('[data-rpr]').forEach(x=>x.onclick=()=>{[RP.from,RP.to]=rpRange(x.dataset.rpr);reportDlg()});
 const upd=()=>{const a=$('#rp-from').value,z=$('#rp-to').value;if(pd(a))RP.from=a;if(pd(z))RP.to=z;if(RP.from>RP.to)[RP.from,RP.to]=[RP.to,RP.from];reportDlg()};
 $('#rp-from').onchange=upd;$('#rp-to').onchange=upd;
 const sb=$('#rp-b');if(sb)sb.onchange=()=>{RP.scope=sb.value;reportDlg()};
 $('#rpcopy').onclick=async()=>{try{await navigator.clipboard.writeText(txt);toast('report copied. paste it anywhere.')}catch(e){const p=document.createElement('textarea');p.rows=10;p.value=txt;$('#rpcopy').closest('.row').before(p);p.select();toast('copy was blocked. select the text and copy it.')}};
 $('#rpsave').onclick=async()=>{const one=RP.scope!=='all'&&cur(),fn=`what-i-did-${one?one.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-':''}${RP.from}-to-${RP.to}`;
  if(STORE===ServerStore){try{const d=await sapi('api/report',{method:'PUT',body:JSON.stringify({name:fn,text:txt,board:one?one.id:''})});toast('saved to '+(DESK?'':'data/')+d.file)}catch(e){fail(e)}return}
  if(dl){try{await dl.save({filename:fn+'.md',data:txt});toast('report saved');return}catch(e){}}
  try{const u=URL.createObjectURL(new Blob([txt],{type:'text/markdown'})),a=document.createElement('a');a.href=u;a.download=fn+'.md';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('saved as '+fn+'.md')}catch(e){fail(e)}}}
