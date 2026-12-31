/* checks due dates and times (js/core.js) and quick add's dates (js/quickadd.js), in a few time zones.
   node tools/test_dates.js */
const fs=require('fs'),vm=require('vm'),path=require('path'),{spawnSync}=require('child_process');const R=path.join(__dirname,'..','app','js')+path.sep;
if(!process.env.WA_ZONE){let bad=0;for(const z of ['America/New_York','UTC','Asia/Kolkata','Pacific/Kiritimati','Pacific/Pago_Pago','America/Santiago']){const r=spawnSync(process.execPath,[__filename],{env:{...process.env,TZ:z,WA_ZONE:z},encoding:'utf8'});if(r.status){bad=1;console.log(z+': '+r.stdout+r.stderr)}}console.log(bad?'FAILED':'ok');process.exit(bad)}
const core=fs.readFileSync(R+'core.js','utf8'),qa=fs.readFileSync(R+'quickadd.js','utf8');
const a=core.indexOf("const MON="),b=core.indexOf("/* card dates: created is ms"),q0=qa.indexOf('const WDA='),q1=qa.indexOf('let QAK=');
const c=vm.createContext({console:{table(r){},log(){}} ,window:{},ls:{get(){}},Date,String,Intl});
vm.runInContext(core.slice(a,b)+core.slice(core.indexOf('const isOD='),core.indexOf('\n',core.indexOf('const isOD=')))+'\n'+qa.slice(q0,q1)+';this.X={dueP,dd,validDue,dueOn,dueMs,dueTxt,isOD,isoD,qaDue,waQATest}',c);
const X=c.X;let ok=0,bad=[];const T=(x,m)=>{x?ok++:bad.push(m)},eq=(p,q,m)=>T(p===q,m+': '+p+' not '+q);
eq(X.validDue('2026-12-28'),'2026-12-28','date');eq(X.dueTxt('2026-12-28'),'dec 28','date shows no time');T(X.dd('2026-12-28').getDate()===28,'no day shift');
for(const s of ['2026-12-28T15:00','2026-12-28T15:00:00','2026-12-28 15:00','2026-12-28T15:00:00.000'])eq(X.validDue(s),'2026-12-28T15:00',s);
eq(X.dueTxt('2026-12-28T15:00'),'dec 28, 3 pm','3 pm');eq(X.dueTxt('2026-12-28T09:05'),'dec 28, 9:05 am','9:05');eq(X.dueTxt('2026-12-28T00:00'),'dec 28, 12 am','midnight');eq(X.dueTxt('2026-12-28T12:30'),'dec 28, 12:30 pm','noon');
for(const s of ['','x','2026-02-30','2026-02-30T10:00','2026-12-28T3pm','2026-12-28T15:00<b>',null,5,{},'2026-13-01'])eq(X.validDue(s),'','bad '+s);
eq(X.validDue('2026-12-28T25:00'),'2026-12-28','a time that cannot be');eq(X.validDue('2026-12-28T10:75'),'2026-12-28','bad minutes');
const z=new Date('2026-12-28T15:00:00-05:00'),pp=n=>String(n).padStart(2,'0');for(const s of ['2026-12-28T15:00:00-05:00','2026-12-28T15:00-0500','2026-12-28T20:00Z'])eq(X.validDue(s),X.isoD(z)+'T'+pp(z.getHours())+':'+pp(z.getMinutes()),'zone '+s);
for(const s of ['2026-12-28T00:00:00.000Z','2026-12-28T00:00Z'])eq(X.validDue(s),'2026-12-28','midnight with Z is a plain date');
T(X.dueMs('2026-12-28T15:00')===+new Date(2026,11,28,15),'local clock');T(X.dueMs('2026-12-28T23:00')<X.dueMs('2026-12-28')&&X.dueMs('2026-12-28')<X.dueMs('2026-12-29T00:00'),'order in a day');
const n=new Date(),at=(m)=>{const d=new Date(+n+m*6e4);return X.isoD(d)+'T'+pp(d.getHours())+':'+pp(d.getMinutes())},od=(due,status='ready')=>X.isOD({due,status});
T(od(at(-2))&&!od(at(2)),'late after the time');T(!od(X.isoD(n)),'today without a time is not late');T(od(X.isoD(new Date(n.getFullYear(),n.getMonth(),n.getDate()-1))),'yesterday is');T(!od(at(-9999),'done')&&!od(''),'done, or no date');
eq(X.dueOn('2027-01-02','2026-12-28T15:00'),'2027-01-02T15:00','moving keeps the time');eq(X.dueOn('2027-01-02','2026-12-28'),'2027-01-02','moving a plain date');
const W=new Date(2026,11,16,10);eq(X.qaDue('3pm',W,false,'2026-12-20T09:00'),'2026-12-20T15:00','palette: a time alone keeps the day');eq(X.qaDue('fri',W,false,'2026-12-20T09:00'),'2026-12-18T09:00','palette: a day alone keeps the time');
const q=X.waQATest();T(q.pass===q.total,'quick add '+JSON.stringify(q.rows.filter(r=>!r.pass)));
if(bad.length)console.log(bad.join('\n'));process.exit(bad.length?1:0)
