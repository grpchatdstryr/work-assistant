/* work assistant: the AI side of a card, and the page that explains it.
 - a card's "handoff" (t.handoff) says who has it now and the newest ask. its "trail" (t.trail) says why it changed, one line per change
 - daily summary: what needs you, came in, changed and got done on one day. made from the cards, no AI needed
 - how agents work: the page in the app. its text is js/guide.js, made from agents/how-it-works.md, so the two never differ */

/* who has the card: the "**owner:** worker" line in its handoff. '' when there is none */
const AI_ROLES=['collector','assigner','worker','checker','coordinator'];
function aiOwner(t){const m=/^\s*[-*]?\s*\**owner:?\**:?\s*(.+)$/im.exec(String(t.handoff||''));return m?m[1].replace(/[*`_]/g,'').replace(/\(.*$/,'').trim().toLowerCase().slice(0,40):''}
const needsYou=t=>t.status!=='done'&&!isLater(t)&&aiOwner(t)==='you';
function aiPill(t){const o=t.status==='done'?'':aiOwner(t);if(!o)return '';
 return o==='you'?'<span class="pill whoyou" title="the next move is yours">needs you</span>':`<span class="pill whoai" title="who has this card now">${esc(AI_ROLES.includes(o)?'with the '+o:'with '+o)}</span>`}

/* the trail: lines like "- 2026-12-08 16:20, assigner: ask changed to by week (dana, chat)" */
const trailOf=t=>String(t.trail||'').split('\n').map(l=>/^\s*[-*]\s+(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}:\d{2}))?\s*,?\s*(.*)$/.exec(l)).filter(Boolean).map(m=>({day:m[1],at:m[2]||'',text:m[3]}));
const nowStamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${isoD(d)} ${p(d.getHours())}:${p(d.getMinutes())}`};
/* the person moved a card that has a trail: one more line, so the next helper sees it wasn't an AI. put() calls this */
function trailMove(prev,t){if(!prev||prev.status===t.status||!String(t.trail||'').trim()||t.trail!==prev.trail)return t.trail;
 return `${t.trail.trimEnd()}\n- ${nowStamp()}, you: moved to ${colName(t.status)}`}
/* you and an AI both added lines at the same moment: theirs, then the ones only you have */
function trailJoin(mine,was,theirs){const L=s=>String(s||'').split('\n').filter(l=>l.trim()),a=L(theirs),w=L(was);return [...a,...L(mine).filter(l=>!a.includes(l)&&!w.includes(l))].join('\n')}
function trailBox(t){const l=trailOf(t).reverse();if(!l.length)return '';
 return `<details class="trl"><summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>why it changed <span class="n">${l.length}</span></summary><ol>${l.map(x=>`<li><time>${esc(fmtD(x.day)+(x.at?' '+x.at:''))}</time><span>${mdInline(x.text)}</span></li>`).join('')}</ol></details>`}

/* daily summary of this board */
let DS_DAY='';
function dayData(b,day){const lo=+pd(day),hi=+addD(pd(day),1),inD=v=>typeof v==='number'&&v>=lo&&v<hi,ts=allTasksOf(b.id),live=ts.filter(t=>!isArch(t));
 const fresh=ts.filter(t=>inD(t.created)),done=ts.filter(t=>t.status==='done'&&inD(t.doneAt));
 return {need:live.filter(t=>needsYou(t)||(t.status==='review'&&!aiOwner(t)&&!isLater(t))),ask:inboxOf(b).filter(x=>/^\s*not sure\b/i.test(x.text)),loose:inboxOf(b).filter(x=>!/^\s*not sure\b/i.test(x.text)).length,
  fresh,done,moved:ts.filter(t=>!fresh.includes(t)&&!done.includes(t)).map(t=>[t,trailOf(t).filter(x=>x.day===day)]).filter(x=>x[1].length)}}
function dayText(b,day){const g=dayData(b,day),one=s=>clTxt(String(s||''),b.id).replace(/\s+/g,' ').trim(),L=[`# ${b.name}: ${rpDay(day)}`];
 const sec=(h,l)=>{if(l.length)L.push('',`## ${h}`,...l.map(x=>'- '+x))};
 sec('needs you',[...g.need.map(t=>`**${one(t.title)}**${one(t.next)?': '+one(t.next):''}`),...g.ask.map(x=>one(x.text)),...(g.loose?[`${g.loose} note${g.loose===1?'':'s'} in the inbox to sort`]:[])]);
 sec('came in',g.fresh.map(t=>`**${one(t.title)}**${one(t.summary)?': '+one(t.summary):''}`));
 sec('changed',g.moved.map(([t,l])=>`**${one(t.title)}**: ${l.map(x=>one(x.text)).join('. then ')}`));
 sec('done',g.done.map(t=>`**${one(t.title)}**${one(t.why)?': '+one(t.why):''}`));
 if(L.length===1)L.push('','nothing to show for this day.');return L.join('\n')+'\n'}
function dayDlg(){const b=cur();if(!b)return;const T=isoD(today0()),Y=isoD(addD(today0(),-1));if(!pd(DS_DAY)||!$('#dlg .dsbox'))DS_DAY=T;const txt=dayText(b,DS_DAY);
 open(`<h2>daily summary</h2><div class="rpc dsbox"><div class="seg" role="group" aria-label="which day">${[[T,'today'],[Y,'yesterday']].map(([k,l])=>`<button type="button" data-ds="${k}" aria-pressed="${DS_DAY===k}">${l}</button>`).join('')}</div><label>day<input type="date" id="ds-d" max="${T}" value="${esc(DS_DAY)}"></label></div>
 <div class="mdv rpv">${mdHtml(txt)}</div>
 <p class="tlx">made from your cards on this board. "needs you" is how it stands now, the rest is that day.</p>
 ${bar('',`${xBtn('dsx')}<button type="button" class="go fb" id="dscopy">copy text</button>`)}`);
 $('#dsx').onclick=close;$('#dscopy').onclick=()=>copyText(txt,'summary copied');
 $('#dlg').querySelectorAll('[data-ds]').forEach(x=>x.onclick=()=>{DS_DAY=x.dataset.ds;dayDlg()});$('#ds-d').onchange=e=>{if(pd(e.target.value)){DS_DAY=e.target.value;dayDlg()}}}
async function copyText(txt,msg){try{await navigator.clipboard.writeText(txt);toast(msg)}catch(e){toast('copy was blocked. select the text and copy it by hand')}}

/* how agents work. the guide is markdown: this draws its headings, lists, tables and code.
 the step table (step | you | your folder | your AI) becomes three lanes side by side. the picture for github is left out */
function guideHtml(md){const o=[],T=[];let buf=[],m;const flush=()=>{const s=buf.join('\n').trim();buf=[];if(s)o.push(`<div class="mdv gdt">${mdHtml(s)}</div>`)};
 const L=md.split('\n'),cells=l=>l.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim());
 for(let i=0;i<L.length;i++){const l=L[i];
  if((m=/^```(\w*)/.exec(l))){flush();const c=[];while(++i<L.length&&!/^```/.test(L[i]))c.push(L[i]);if(m[1]!=='mermaid')o.push(`<pre class="phtree"><code>${esc(c.join('\n'))}</code></pre>`);continue}
  if(/^\|/.test(l)){flush();const r=[];while(i<L.length&&/^\|/.test(L[i]))r.push(cells(L[i++]));i--;const [h,,...rows]=r;
   o.push(h[0]==='step'?`<div class="lanes"><div class="lnc lnh" aria-hidden="true">${h.slice(1).map(x=>`<b>${mdInline(x)}</b>`).join('')}</div>${rows.map(c=>`<section><h3>${mdInline(c[0])}</h3><div class="lnc">${c.slice(1).map((x,k)=>`<div class="ln${k}"><small>${esc(h[k+1])}</small><p>${mdInline(x)}</p></div>`).join('')}</div></section>`).join('')}</div>`
    :`<div class="gdw"><table class="gdtb"><thead><tr>${h.map(x=>`<th>${mdInline(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(c=>`<tr>${c.map(x=>`<td>${mdInline(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);continue}
  if((m=/^# (.*)/.exec(l))){flush();T.push(m[1]);continue}
  if((m=/^## (.*)/.exec(l))){flush();o.push(`<h2 class="gdh">${esc(m[1])}</h2>`);if(m[1]==='step by step')o.push('<button type="button" class="fb gdc" data-gdcopy>copy the collector\'s prompt</button>');continue}
  /* the guide's lines are wrapped for reading as text: a line that starts nothing new belongs to the one above */
  if(l.trim()&&buf.length&&buf[buf.length-1].trim()&&!/^\s*([-*+]|\d+[.)]|>)\s/.test(l))buf[buf.length-1]+=' '+l.trim();else buf.push(l)}
 flush();return [T[0]||'how agents work',o.join('\n')]}
function agentsOpen(){const [t,h]=guideHtml(GUIDE.text);pageOpen(`<div class="phw gd" role="dialog" aria-modal="true" aria-label="how agents work"><div class="phtop"><span class="phk"><svg viewBox="0 0 24 24" aria-hidden="true">${MI.ai||''}</svg>how agents work</span><button type="button" class="ib" id="phx" aria-label="close" title="close (esc)">${XSVG}</button></div><header class="phhero"><h1>${esc(t)}</h1></header>${h}</div>`);
 $('#philo [data-gdcopy]').onclick=()=>copyText(GUIDE.collector,'prompt copied. paste it in the AI that sees your messages')}
