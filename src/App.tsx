import {useEffect, useMemo, useRef, useState} from 'react';
import {
  Attendance, DEMO_ACCOUNTS, DIVISI, Employee, HARI, KANTOR, PayrollRow, RequestItem, ReqType,
  SEED_EMPLOYEES, SHIFTS, ShiftId, addDays, calcPayroll, fmtRp, fmtTanggal, mondayOf,
  seedAttendance, seedRequests, shiftOf, todayStr,
} from './data';
import Landing from './Landing';

type Page = 'dashboard'|'absensi'|'roster'|'pengajuan'|'karyawan'|'rekap'|'payroll'|'slip'|'pengaturan'|'onboarding'|'learning';
interface State { employees: Employee[]; attendance: Attendance[]; requests: RequestItem[]; roster: Record<string, ShiftId>; radius: number; }
const KEY = 'zeetendance-hris-v2';
function initialState(): State {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) as State; } catch { /* demo */ }
  return {employees: SEED_EMPLOYEES, attendance: seedAttendance(SEED_EMPLOYEES), requests: seedRequests(), roster: {}, radius: KANTOR.radius};
}
const initials = (n:string)=>n.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase();
const nowHM = ()=>{const d=new Date();return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;};
function distanceM(lat1:number,lng1:number,lat2:number,lng2:number){
  const R=6371000, rad=(x:number)=>x*Math.PI/180;
  const a=Math.sin(rad(lat2-lat1)/2)**2+Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(rad(lng2-lng1)/2)**2;
  return Math.round(2*R*Math.asin(Math.sqrt(a)));
}
function download(name:string, content:string, type:string){
  const url=URL.createObjectURL(new Blob([content],{type})); const a=document.createElement('a');
  a.href=url; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),2000);
}

export default function App(){
  const [state,setState]=useState<State>(initialState);
  const [userId,setUserId]=useState<string|null>(()=>{
    const demo=new URLSearchParams(location.search).get('demo');
    const acc=demo&&DEMO_ACCOUNTS.find(a=>a.label.toLowerCase()===demo.toLowerCase());
    const emp=acc&&SEED_EMPLOYEES.find(e=>e.email===acc.email);
    return emp?emp.id:localStorage.getItem('zeetendance-user');});
  const [view,setView]=useState<'landing'|'app'>(()=>{
    const q=new URLSearchParams(location.search);
    return (q.get('demo')||q.get('app')||location.hash==='#app')?'app':'landing';});
  const [page,setPage]=useState<Page>('dashboard');
  const [skeleton,setSkeleton]=useState(false);
  const goPage=(p:Page)=>{ if(p===page)return; setSkeleton(true);
    window.setTimeout(()=>{setPage(p);setSkeleton(false);window.scrollTo({top:0,behavior:'smooth'});},300); };
  const [toast,setToast]=useState('');
  const [moreOpen,setMoreOpen]=useState(false);
  useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(state));},[state]);
  useEffect(()=>{if(userId)localStorage.setItem('zeetendance-user',userId);else localStorage.removeItem('zeetendance-user');},[userId]);
  const user=state.employees.find(e=>e.id===userId)||null;
  const say=(m:string)=>{setToast(m);setTimeout(()=>setToast(''),3400);};
  const openDemo=(role?:string)=>{
    if(role){const acc=DEMO_ACCOUNTS.find(a=>a.label.toLowerCase()===role.toLowerCase());
      const emp=acc&&state.employees.find(e=>e.email===acc.email);
      if(emp)setUserId(emp.id);}
    setPage('dashboard'); setView('app'); window.scrollTo({top:0});};
  const exitToLanding=()=>{setUserId(null); setMoreOpen(false); setView('landing'); window.scrollTo({top:0});};
  if(view==='landing') return <Landing onDemo={openDemo}/>;
  if(!user) return <Login employees={state.employees} onLogin={(id)=>{setUserId(id);setPage('dashboard');}} onBack={exitToLanding} toast={toast} say={say}/>;
  const isHR=user.role==='HR'||user.role==='Admin';
  const canApprove=isHR||user.role==='Atasan';
  const menus:{id:Page;label:string;icon:string;show:boolean}[]=[
    {id:'dashboard',label:'Overview',icon:'▦',show:true},
    {id:'karyawan',label:'Team Management',icon:'♟',show:true},
    {id:'absensi',label:'Time & Attendance',icon:'◷',show:true},
    {id:'roster',label:'Roster & Shifts',icon:'▤',show:true},
    {id:'onboarding',label:'Onboarding',icon:'✦',show:true},
    {id:'payroll',label:'Payroll',icon:'▭',show:isHR},
    {id:'learning',label:'Learning & Growth',icon:'♡',show:true},
    {id:'pengajuan',label:'Vacation Planner',icon:'✈',show:true},
    {id:'rekap',label:'Reports',icon:'☰',show:isHR||user.role==='Atasan'},
    {id:'slip',label:'My Payslip',icon:'▧',show:true},
    {id:'pengaturan',label:'Settings',icon:'⚙',show:isHR},
  ];
  const pending=state.requests.filter(r=>r.status==='Menunggu').length;
  return <div className="shell">
    <aside className="side">
      <div className="brand"><img src={`${import.meta.env.BASE_URL}logo.svg`} alt="Zeetendance"/><div><b>Zeetendance</b><span>HRIS · Absensi · Payroll</span></div></div>
      <div className="demo-badge">DEMO PORTFOLIO — data dummy</div>
      <nav className="side-nav">
        <span className="nav-indicator" style={{transform:`translateY(${Math.max(0,menus.filter(m=>m.show).findIndex(m=>m.id===page))*51}px)`}}/>
        {menus.filter(m=>m.show).map(m=><button key={m.id} className={page===m.id?'active':''} onClick={()=>goPage(m.id)}>
        <i>{m.icon}</i>{m.label}{m.id==='pengajuan'&&canApprove&&pending>0&&<em>{pending}</em>}</button>)}</nav>
      <div className="side-user"><div className="avatar">{initials(user.nama)}</div><div><b>{user.nama}</b><span>{user.role} · {user.divisi}</span></div>
        <button className="logout" onClick={exitToLanding} title="Keluar ke showcase">↩</button></div>
    </aside>
    <main className="main">
      <header className="topbar"><div key={page} className="title-anim"><h1>{menus.find(m=>m.id===page)?.label}</h1><p>{fmtTanggal(todayStr())} · {KANTOR.nama}</p></div>
        <span className="role-pill">{user.role}</span></header>
      {skeleton?<Skeleton/>:<div key={page} className="page-anim">
      {page==='dashboard'&&<Dashboard state={state} user={user} go={goPage}/>}
      {page==='absensi'&&<Absensi state={state} setState={setState} user={user} say={say}/>}
      {page==='roster'&&<Roster state={state} setState={setState} user={user} say={say}/>}
      {page==='pengajuan'&&<Pengajuan state={state} setState={setState} user={user} say={say}/>}
      {page==='karyawan'&&<Karyawan state={state} setState={setState} user={user} say={say}/>}
      {page==='rekap'&&<Rekap state={state} say={say}/>}
      {page==='payroll'&&<Payroll state={state} say={say}/>}
      {page==='slip'&&<Slip state={state} user={user}/>}
      {page==='pengaturan'&&<Pengaturan state={state} setState={setState} say={say}/>}
      {page==='onboarding'&&<Onboarding state={state}/>}
      {page==='learning'&&<Learning state={state} user={user}/>}
      </div>}
      <footer className="foot">Zeetendance HRIS — demo portfolio oleh Rezi Palifta Nadaredo. Seluruh karyawan, gaji, BPJS &amp; PPh 21 di halaman ini dummy/sederhana untuk demo.</footer>
    </main>
    <nav className="bottomnav">
      <span className="bottom-indicator" style={{transform:`translateX(${Math.max(0,[...menus.filter(m=>m.show).slice(0,4),null].findIndex(m=>m?.id===page))*100}%)`,opacity:menus.filter(m=>m.show).slice(0,4).some(m=>m.id===page)?1:0}}/>
      {menus.filter(m=>m.show).slice(0,4).map(m=><button key={m.id} className={page===m.id?'active':''} onClick={()=>goPage(m.id)}><i>{m.icon}</i><span>{m.label.split(' ')[0]}</span></button>)}
      <button className={menus.filter(m=>m.show).slice(4).some(m=>m.id===page)?'active':''} onClick={()=>setMoreOpen(true)}><i>•••</i><span>Lainnya</span></button></nav>
    {moreOpen&&<div className="modal-bg more-bg" onClick={()=>setMoreOpen(false)}><div className="modal more-sheet" onClick={e=>e.stopPropagation()}>
      <div className="sheet-grab"/><h3>Semua menu</h3>
      <div className="more-grid">{menus.filter(m=>m.show).map(m=><button key={m.id} className={page===m.id?'active':''}
        onClick={()=>{setMoreOpen(false);goPage(m.id);}}><i>{m.icon}</i><span>{m.label}</span></button>)}</div>
      <button className="btn danger big" onClick={exitToLanding}>Keluar ({user.nama})</button>
    </div></div>}
    {toast&&<div className="toast">{toast}</div>}
  </div>;
}

function Skeleton(){
  return <div className="skeleton-wrap" aria-hidden="true">
    <div className="sk sk-hero"/><div className="sk-row"><div className="sk"/><div className="sk"/><div className="sk"/><div className="sk"/></div>
    <div className="sk-row two"><div className="sk tall"/><div className="sk tall"/></div>
  </div>;
}
function Login({employees,onLogin,onBack,say,toast}:{employees:Employee[];onLogin:(id:string)=>void;onBack:()=>void;say:(m:string)=>void;toast:string}){
  const [email,setEmail]=useState('hr@zeetendance.id'); const [pass,setPass]=useState('hr123');
  const submit=()=>{const acc=DEMO_ACCOUNTS.find(a=>a.email===email.trim().toLowerCase()&&a.password===pass);
    const emp=acc&&employees.find(e=>e.email===acc.email);
    if(emp)onLogin(emp.id);else say('Email / password demo tidak cocok. Pakai akun demo di bawah.');};
  return <div className="login-wrap"><div className="login-card">
    <button className="btn ghost" onClick={onBack} style={{alignSelf:'flex-start'}}>← Kembali ke showcase</button>
    <img className="login-logo" src={`${import.meta.env.BASE_URL}logo.svg`} alt="Zeetendance"/>
    <h1>Zeetendance <span>HRIS</span></h1>
    <p>Absensi GPS + selfie, roster shift kompleks, pengajuan, data karyawan, rekap &amp; payroll — dalam satu sistem.</p>
    <div className="demo-badge center">DEMO PORTFOLIO — semua data dummy</div>
    <label>Email<input value={email} onChange={e=>setEmail(e.target.value)} autoComplete="username"/></label>
    <label>Password<input type="password" value={pass} onChange={e=>setPass(e.target.value)} autoComplete="current-password"
      onKeyDown={e=>e.key==='Enter'&&submit()}/></label>
    <button className="btn primary big" onClick={submit}>Masuk</button>
    <div className="demo-accounts"><b>Akun demo — klik untuk isi:</b>
      {DEMO_ACCOUNTS.map(a=><button key={a.email} onClick={()=>{setEmail(a.email);setPass(a.password);}}>
        <span><b>{a.label}</b><small>{a.desc}</small></span><code>{a.email} / {a.password}</code></button>)}
    </div>
    {toast&&<div className="toast">{toast}</div>}
  </div></div>;
}

function Dashboard({state,user,go}:{state:State;user:Employee;go:(p:Page)=>void}){
  const t=todayStr(); const isHR=user.role==='HR'||user.role==='Admin'||user.role==='Atasan';
  const todayAtt=state.attendance.filter(a=>a.tanggal===t);
  const last7=Array.from({length:7},(_,i)=>addDays(t,-(6-i)));
  const bars=last7.map(d=>({d,n:state.attendance.filter(a=>a.tanggal===d&&(a.status==='Hadir'||a.status==='Terlambat')).length}));
  const max=Math.max(1,...bars.map(b=>b.n));
  const myToday=todayAtt.find(a=>a.empId===user.id);
  const pending=state.requests.filter(r=>r.status==='Menunggu');
  const divCount=DIVISI.map(d=>({d,n:state.employees.filter(e=>e.divisi===d&&e.status==='Aktif').length})).filter(x=>x.n>0);
  const aktif=state.employees.filter(e=>e.status==='Aktif');
  const hariKerja=bars.filter(b=>new Date(b.d+'T12:00:00').getDay()!==0);
  const totalHadir7=bars.reduce((x,b)=>x+b.n,0);
  const rataHadir=hariKerja.length?totalHadir7/hariKerja.length:0;
  const persenHadir=hariKerja.length&&aktif.length?Math.round(totalHadir7/(hariKerja.length*aktif.length)*100):0;
  const hariTerbaik=bars.reduce((a,b)=>b.n>a.n?b:a,bars[0]);
  const att7=state.attendance.filter(a=>a.tanggal>=last7[0]&&a.tanggal<=t);
  const terlambat7=att7.filter(a=>a.status==='Terlambat').length;
  const alpha7=att7.filter(a=>a.status==='Alpha').length;
  const lembur7=att7.reduce((x,a)=>x+a.lemburJam,0);
  const shiftHariIni=(e:Employee):ShiftId=>state.roster[`${e.id}|${t}`]||(new Date(t+'T12:00:00').getDay()===0?'libur':e.shift);
  const ringkasShift=SHIFTS.map(sh=>({sh,n:aktif.filter(e=>shiftHariIni(e)===sh.id).length})).filter(x=>x.n>0);
  const belumAbsen=aktif.filter(e=>shiftHariIni(e)!=='libur'&&!todayAtt.some(a=>a.empId===e.id&&a.masuk));
  const terlambatHariIni=todayAtt.filter(a=>a.status==='Terlambat');
  const lemburMingguIni=state.attendance.filter(a=>a.tanggal>=mondayOf(t)&&a.tanggal<=t).reduce((x,a)=>x+a.lemburJam,0);
  return <section className="grid">
    <div className="hero card"><div><span className="eyebrow">Halo, {user.nama.split(' ')[0]}</span>
      <h2>{myToday?.masuk?`Sudah check-in pukul ${myToday.masuk}`:'Belum check-in hari ini'}</h2>
      <p>Shift kamu: <b>{shiftOf(user.shift).nama}</b> · {shiftOf(user.shift).jam} · toleransi {shiftOf(user.shift).toleransi} menit</p></div>
      <button className="btn primary" onClick={()=>go('absensi')}>{myToday?.masuk&&!myToday.pulang?'Check-out sekarang':'Absen sekarang'}</button></div>
    <div className="kpis">
      <Kpi label="Total karyawan" value={state.employees.filter(e=>e.status==='Aktif').length} sub={`${divCount.length} divisi`}/>
      <Kpi label="Check-in hari ini" value={todayAtt.filter(a=>a.masuk).length} sub={`dari ${state.employees.length} karyawan`}/>
      <Kpi label="Pengajuan menunggu" value={pending.length} sub="izin · sakit · cuti · lembur"/>
      <Kpi label="Jenis shift" value={SHIFTS.length-1} sub="termasuk overnight & split"/>
    </div>
    <div className="card"><div className="card-head"><h3>Kehadiran 7 hari terakhir</h3>
      <span className="pill st-hadir">{persenHadir}% hadir</span></div><div className="bars">
      {bars.map((b,bi)=>{const minggu=new Date(b.d+'T12:00:00').getDay()===0;return <div key={b.d} className="bar-col"><span>{b.n}</span>
        <div className={`bar ${minggu?'bar-libur':''} ${b.d===t?'bar-today':''}`} style={{height:`${Math.max(8,b.n/max*120)}px`,animationDelay:`${0.25+bi*0.09}s`}}/>
        <small>{new Date(b.d+'T12:00:00').toLocaleDateString('id-ID',{weekday:'short'})}</small></div>;})}
    </div>
    <div className="legend"><span><i className="lg lg-hadir"/>Hadir + terlambat</span>
      <span><i className="lg lg-today"/>Hari ini</span><span><i className="lg lg-libur"/>Minggu / libur</span></div>
    <div className="att-summary chart-stats">
      <div><b>{rataHadir.toFixed(1).replace('.',',')}</b><span>Rata-rata / hari kerja</span></div>
      <div><b>{totalHadir7}</b><span>Total check-in 7 hari</span></div>
      <div><b>{new Date(hariTerbaik.d+'T12:00:00').toLocaleDateString('id-ID',{weekday:'short'})} · {hariTerbaik.n}</b><span>Hari terbaik</span></div>
      <div><b>{terlambat7}×</b><span>Terlambat 7 hari</span></div>
      <div><b>{alpha7}</b><span>Alpha 7 hari</span></div>
      <div><b>{lembur7} jam</b><span>Lembur 7 hari</span></div>
    </div>
    <p className="muted small fill-note">Dari {aktif.length} karyawan aktif. Minggu tidak dihitung dalam rata-rata hari kerja.</p>
    </div>
    <div className="card"><div className="card-head"><h3>Karyawan per divisi</h3>
      <span className="muted small">{aktif.length} aktif · {divCount.length} divisi</span></div>
      {divCount.map(x=><div className="rowline" key={x.d}><span className="div-name">{x.d}</span>
      <div className="meter"><i style={{width:`${x.n/Math.max(1,...divCount.map(y=>y.n))*100}%`}}/></div>
      <b>{x.n}</b><small className="muted pct-sm">{Math.round(x.n/Math.max(1,aktif.length)*100)}%</small></div>)}
      <div className="att-summary">
        <div><b>{state.employees.filter(e=>e.kontrak==='PKWTT').length}</b><span>PKWTT</span></div>
        <div><b>{state.employees.filter(e=>e.kontrak==='PKWT').length}</b><span>PKWT</span></div>
        <div><b>{state.employees.filter(e=>e.masuk>=addDays(t,-365)).length}</b><span>Masuk &lt; 1 tahun</span></div>
      </div>
    </div>
    {isHR&&<div className="card wide"><div className="card-head"><h3>Pengajuan menunggu persetujuan</h3>
      <button className="btn small" onClick={()=>go('pengajuan')}>Buka Vacation Planner</button></div>
      <div className="att-summary req-stats">
        {(['Izin','Sakit','Cuti','Lembur'] as ReqType[]).map(j=><div key={j}>
          <b>{pending.filter(r=>r.jenis===j).length}</b><span>{j} menunggu</span></div>)}
        <div><b>{state.requests.filter(r=>r.status==='Disetujui').length}</b><span>Disetujui (demo)</span></div>
        <div><b>{state.requests.filter(r=>r.status==='Ditolak').length}</b><span>Ditolak</span></div>
      </div>
      {pending.length===0?<p className="muted fill-note">Tidak ada pengajuan menunggu — semua izin, sakit, cuti, dan lembur sudah diproses.</p>:pending.slice(0,5).map(r=>{const e=state.employees.find(x=>x.id===r.empId);
        return <div className="rowline" key={r.id}><span><b>{e?.nama}</b> · {r.jenis} · {fmtTanggal(r.mulai)}</span><button className="btn small" onClick={()=>go('pengajuan')}>Review</button></div>;})}
    </div>}
    <div className="card panel-right"><div className="card-head"><h3>Employees</h3><button className="btn small" onClick={()=>go('karyawan')}>View all</button></div>
      {state.employees.slice(0,10).map(e=><div className="rowline" key={e.id}><span className="avatar sm">{initials(e.nama)}</span>
        <span className="grow"><b>{e.nama}</b><br/><small className="muted">{e.jabatan} · {e.divisi}</small></span>
        <span className="shift-chip sm-chip" style={{background:shiftOf(shiftHariIni(e)).warna}}>{shiftOf(shiftHariIni(e)).nama.replace('Shift ','')}</span>
        <span className={`dot ${todayAtt.some(a=>a.empId===e.id&&a.masuk)?'on':''}`}/></div>)}
      <div className="att-summary">
        <div><b>{aktif.length}</b><span>Karyawan aktif</span></div>
        <div><b>{todayAtt.filter(a=>a.masuk).length}</b><span>Sudah check-in</span></div>
        <div><b>{belumAbsen.length}</b><span>Belum absen</span></div>
      </div>
      <p className="muted small fill-note">Titik hijau = sudah check-in hari ini. Chip warna = shift hari ini dari roster.</p>
    </div>
    <div className="card panel-right"><div className="card-head"><h3>Attendance</h3><span className="muted small">Today</span></div>
      {todayAtt.filter(a=>a.masuk).length===0?<p className="muted">Belum ada check-in hari ini. Riwayat demo 21 hari tersedia di Reports.</p>:
      todayAtt.filter(a=>a.masuk).slice(0,6).map(a=>{const e=state.employees.find(x=>x.id===a.empId);return <div className="rowline" key={a.id}>
        <span className="avatar sm">{initials(e?.nama||'?')}</span><span className="grow"><b>{e?.nama}</b><br/><small className="muted">Check-in {a.masuk}{a.pulang?` · out ${a.pulang}`:''}</small></span>
        <StatusPill s={a.status}/></div>;})}
      <div className="att-summary"><div><b>{todayAtt.filter(a=>a.masuk).length}</b><span>Present</span></div>
        <div><b>{state.attendance.filter(a=>a.tanggal===addDays(t,-1)&&(a.status==='Hadir'||a.status==='Terlambat')).length}</b><span>Yesterday</span></div>
        <div><b>{pending.length}</b><span>Requests</span></div></div>
      <h4 className="sub-head">Ringkasan shift hari ini</h4>
      {ringkasShift.map(({sh,n})=><div className="rowline compact" key={sh.id}>
        <span className="shift-chip sm-chip" style={{background:sh.warna}}>{sh.nama}</span>
        <span className="grow muted small">{sh.jam}</span><b>{n} orang</b></div>)}
      <h4 className="sub-head">Belum absen ({belumAbsen.length}){terlambatHariIni.length>0&&<> · Terlambat hari ini ({terlambatHariIni.length})</>}</h4>
      {belumAbsen.length===0?<p className="muted small">Semua karyawan terjadwal sudah check-in. 🎉</p>:
        belumAbsen.slice(0,4).map(e=><div className="rowline compact" key={e.id}>
          <span className="avatar sm">{initials(e.nama)}</span>
          <span className="grow"><b>{e.nama}</b><br/><small className="muted">{e.divisi} · {shiftOf(shiftHariIni(e)).nama} {shiftOf(shiftHariIni(e)).jam}</small></span>
          <span className="pill st-menunggu">Belum absen</span></div>)}
      {belumAbsen.length>4&&<p className="muted small">+{belumAbsen.length-4} karyawan lain belum absen — lihat daftar lengkap di Reports.</p>}
      {terlambatHariIni.slice(0,3).map(a=>{const e=state.employees.find(x=>x.id===a.empId);return <div className="rowline compact" key={a.id}>
        <span className="avatar sm">{initials(e?.nama||'?')}</span>
        <span className="grow"><b>{e?.nama}</b><br/><small className="muted">Check-in {a.masuk} · {shiftOf(a.shift).nama}</small></span>
        <StatusPill s={a.status}/></div>;})}
      <div className="att-summary">
        <div><b>{lemburMingguIni} jam</b><span>Lembur minggu ini</span></div>
        <div><b>{terlambat7}×</b><span>Terlambat 7 hari</span></div>
        <div><b>{persenHadir}%</b><span>Kehadiran 7 hari</span></div>
      </div>
    </div>
    <VacationCalendar state={state} go={go}/>
    <LeaveBalance state={state} user={user} go={go}/>
    <div className="card wide"><h3>Modul sistem</h3><div className="modules">
      {[['Absensi Online','GPS radius kantor, selfie, validasi waktu server (demo)'],['Jam Kerja Kompleks','Pagi/siang/malam overnight, split, long shift, toleransi & istirahat'],
        ['Pengajuan & Approval','Izin, sakit, cuti, lembur — disetujui atasan/HR'],['HRIS','Database karyawan, divisi, jabatan, kontrak, role akses'],
        ['Rekap & Laporan','Rekap harian/periode, ekspor Excel'],['Payroll','Komponen gaji, lembur, potongan, BPJS & PPh 21 demo, slip cetak']]
        .map(([a,b])=><div key={a}><b>{a}</b><span>{b}</span></div>)}
    </div></div>
  </section>;
}
function useCountUp(value:number|string){
  const target=typeof value==='number'?value:Number(String(value).replace(/[^0-9]/g,''))||0;
  const isRp=typeof value==='string'&&value.trim().startsWith('Rp');
  const plain=typeof value==='string'&&!isRp&&!/^\d+$/.test(value.trim());
  const [n,setN]=useState(0);
  useEffect(()=>{ if(plain){setN(target);return;}
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){setN(target);return;}
    let raf=0; const t0=performance.now(), dur=1100;
    const tick=(t:number)=>{const k=Math.min(1,(t-t0)/dur); const e=1-Math.pow(1-k,4);
      setN(Math.round(target*e)); if(k<1)raf=requestAnimationFrame(tick);};
    raf=requestAnimationFrame(tick); return ()=>cancelAnimationFrame(raf);
  },[target,plain]);
  if(plain)return String(value);
  return isRp?`Rp${n.toLocaleString('id-ID')}`:String(n);
}
const Kpi=({label,value,sub}:{label:string;value:number|string;sub:string})=>{
  const shown=useCountUp(value);
  return <div className="card kpi"><span>{label}</span><b>{shown}</b><small>{sub}</small></div>;};

function Absensi({state,setState,user,say}:{state:State;setState:React.Dispatch<React.SetStateAction<State>>;user:Employee;say:(m:string)=>void}){
  const t=todayStr();
  const mine=state.attendance.find(a=>a.empId===user.id&&a.tanggal===t);
  const [gps,setGps]=useState<{lat:number;lng:number;jarak:number}|null>(null);
  const [gpsMsg,setGpsMsg]=useState('GPS belum diambil');
  const [foto,setFoto]=useState<string>('');
  const [camOn,setCamOn]=useState(false);
  const [success,setSuccess]=useState('');
  const videoRef=useRef<HTMLVideoElement|null>(null); const streamRef=useRef<MediaStream|null>(null);
  const shiftId=state.roster[`${user.id}|${t}`]||user.shift; const sh=shiftOf(shiftId);
  const ambilGps=()=>{ setGpsMsg('Mengambil lokasi…');
    if(!navigator.geolocation){setGpsMsg('Browser tidak mendukung GPS — pakai lokasi demo.');setGps({lat:KANTOR.lat,lng:KANTOR.lng,jarak:120});return;}
    navigator.geolocation.getCurrentPosition(
      p=>{const j=distanceM(p.coords.latitude,p.coords.longitude,KANTOR.lat,KANTOR.lng);
        setGps({lat:p.coords.latitude,lng:p.coords.longitude,jarak:j});
        setGpsMsg(j<=state.radius?`Di dalam radius kantor (${j} m)`:`Di luar radius kantor (${j} m dari titik demo) — tetap bisa absen untuk demo`);},
      ()=>{setGps({lat:KANTOR.lat,lng:KANTOR.lng,jarak:120});setGpsMsg('Izin GPS ditolak — memakai lokasi demo Semarang.');},
      {timeout:8000});};
  const bukaKamera=async()=>{ try{ const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}});
      streamRef.current=s; setCamOn(true); setTimeout(()=>{if(videoRef.current)videoRef.current.srcObject=s;},50);
    }catch{ say('Kamera tidak diizinkan — pakai unggah foto atau lanjut tanpa selfie (demo).'); }};
  const jepret=()=>{ const v=videoRef.current; if(!v)return; const c=document.createElement('canvas');
    c.width=320;c.height=240; c.getContext('2d')?.drawImage(v,0,0,320,240);
    setFoto(c.toDataURL('image/jpeg',0.7)); streamRef.current?.getTracks().forEach(tr=>tr.stop()); setCamOn(false); };
  const unggah=(f:File|undefined)=>{ if(!f)return; const r=new FileReader(); r.onload=()=>setFoto(String(r.result)); r.readAsDataURL(f); };
  const checkIn=()=>{ const jam=nowHM(); const [h,m]=sh.mulai.split(':').map(Number); const [nh,nm]=jam.split(':').map(Number);
    const late=(nh*60+nm)>(h*60+m+sh.toleransi);
    const rec:Attendance={id:`a-${user.id}-${t}`,empId:user.id,tanggal:t,shift:shiftId,masuk:jam,
      status:late?'Terlambat':'Hadir',lat:gps?.lat,lng:gps?.lng,jarak:gps?.jarak,foto:foto||undefined,lemburJam:0};
    setState(s=>({...s,attendance:[...s.attendance.filter(a=>a.id!==rec.id),rec]}));
    setSuccess(`Check-in ${jam}`); setTimeout(()=>setSuccess(''),2600);
    say(late?`Check-in ${jam} — tercatat terlambat (toleransi ${sh.toleransi} menit).`:`Check-in berhasil pukul ${jam}.`); };
  const checkOut=()=>{ if(!mine)return; const jam=nowHM(); const [h,m]=sh.selesai.split(':').map(Number); const [nh,nm]=jam.split(':').map(Number);
    let lebih=(nh*60+nm)-(h*60+m); if(sh.overnight&&lebih<-720)lebih+=1440;
    const lembur=lebih>30?Math.round(lebih/30)/2:0;
    setState(s=>({...s,attendance:s.attendance.map(a=>a.id===mine.id?{...a,pulang:jam,lemburJam:lembur}:a)}));
    setSuccess(`Check-out ${jam}`); setTimeout(()=>setSuccess(''),2600);
    say(lembur>0?`Check-out ${jam} — lembur ${lembur} jam tercatat.`:`Check-out berhasil pukul ${jam}.`); };
  const riwayat=state.attendance.filter(a=>a.empId===user.id).sort((a,b)=>b.tanggal.localeCompare(a.tanggal)).slice(0,14);
  return <section className="grid">
    <div className="card wide absen-card">
    {success&&<div className="success-pop" role="status">
      <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg>
      <b>{success}</b><span>Absensi tercatat</span>
      {Array.from({length:12},(_,i)=><i key={i} className="confetti" style={{'--a':`${i*30}deg`} as React.CSSProperties}/>)}
    </div>}
    <div>
      <h3>Absensi hari ini — {fmtTanggal(t)}</h3>
      <p className="muted">Shift <b style={{color:sh.warna}}>{sh.nama}</b> · {sh.jam} · istirahat {sh.istirahat} · toleransi {sh.toleransi} menit{sh.overnight?' · overnight lintas hari':''}</p>
      <div className="absen-status">
        <div><span>Check-in</span><b>{mine?.masuk||'—'}</b></div>
        <div><span>Check-out</span><b>{mine?.pulang||'—'}</b></div>
        <div><span>Status</span><b>{mine?.status||'Belum absen'}</b></div>
        <div><span>Lembur</span><b>{mine?`${mine.lemburJam} jam`:'—'}</b></div>
      </div>
      <p className="gps">📍 {gpsMsg}{gps&&<> · {gps.lat.toFixed(5)}, {gps.lng.toFixed(5)}</>}</p>
      <div className="btnrow">
        <button className="btn" onClick={ambilGps}>Ambil GPS</button>
        {!camOn&&<button className="btn" onClick={bukaKamera}>Buka kamera selfie</button>}
        {camOn&&<button className="btn primary" onClick={jepret}>Jepret</button>}
        <label className="btn file-btn">Unggah foto<input type="file" accept="image/*" hidden onChange={e=>unggah(e.target.files?.[0])}/></label>
      </div>
      <div className="btnrow">
        {!mine?.masuk&&<button className="btn primary big" onClick={checkIn}>Check-in {nowHM()}</button>}
        {mine?.masuk&&!mine.pulang&&<button className="btn primary big" onClick={checkOut}>Check-out {nowHM()}</button>}
        {mine?.pulang&&<span className="done">✓ Absensi hari ini lengkap</span>}
      </div>
      <p className="muted small">Demo: GPS &amp; selfie opsional, data tersimpan di browser (localStorage), bukan server perusahaan.</p>
    </div>
    <div className="selfie-box">
      {camOn?<video ref={videoRef} autoPlay playsInline muted/>:foto?<img src={foto} alt="Selfie absensi"/>:mine?.foto?<img src={mine.foto} alt="Selfie absensi"/>:
        <div className="selfie-empty"><span>{initials(user.nama)}</span><small>Preview selfie</small></div>}
    </div></div>
    <div className="kpis">
      <Kpi label="Hadir 14 hari" value={riwayat.filter(a=>a.status==='Hadir'||a.status==='Terlambat').length} sub="termasuk terlambat"/>
      <Kpi label="Terlambat" value={riwayat.filter(a=>a.status==='Terlambat').length} sub="dalam 14 catatan terakhir"/>
      <Kpi label="Lembur tercatat" value={`${riwayat.reduce((s,a)=>s+a.lemburJam,0)} jam`} sub="masuk perhitungan payroll"/>
      <Kpi label="Alpha" value={riwayat.filter(a=>a.status==='Alpha').length} sub="tanpa keterangan"/>
    </div>
    <div className="card wide"><h3>Riwayat absensi saya</h3><div className="table-wrap"><table>
      <thead><tr><th>Tanggal</th><th>Shift</th><th>Masuk</th><th>Pulang</th><th>Status</th><th>Jarak GPS</th><th>Lembur</th></tr></thead>
      <tbody>{riwayat.map(a=><tr key={a.id}><td>{fmtTanggal(a.tanggal)}</td><td>{shiftOf(a.shift).nama}</td><td>{a.masuk||'—'}</td><td>{a.pulang||'—'}</td>
        <td><StatusPill s={a.status}/></td><td>{a.jarak!==undefined?`${a.jarak} m`:'—'}</td><td>{a.lemburJam?`${a.lemburJam} jam`:'—'}</td></tr>)}</tbody>
    </table></div></div>
  </section>;
}
const StatusPill=({s}:{s:string})=><span className={`pill st-${s.toLowerCase()}`}>{s}</span>;

function Roster({state,setState,user,say}:{state:State;setState:React.Dispatch<React.SetStateAction<State>>;user:Employee;say:(m:string)=>void}){
  const [weekStart,setWeekStart]=useState(mondayOf(todayStr()));
  const days=Array.from({length:7},(_,i)=>addDays(weekStart,i));
  const canEdit=user.role!=='Karyawan';
  const list=canEdit?state.employees.filter(e=>e.status==='Aktif'):state.employees.filter(e=>e.id===user.id);
  const getShift=(emp:Employee,d:string):ShiftId=>state.roster[`${emp.id}|${d}`]||(new Date(d+'T12:00:00').getDay()===0?'libur':emp.shift);
  const setShift=(emp:Employee,d:string,v:ShiftId)=>setState(s=>({...s,roster:{...s.roster,[`${emp.id}|${d}`]:v}}));
  const polaRotasi=()=>{ const urutan:ShiftId[]=['pagi','siang','malam','libur'];
    setState(s=>{const r={...s.roster}; list.forEach((emp,ei)=>days.forEach((d,di)=>{
      if(['Produksi','Cutting','QC','Gudang'].includes(emp.divisi)) r[`${emp.id}|${d}`]=new Date(d+'T12:00:00').getDay()===0?'libur':urutan[(ei+di)%4];}));
      return {...s,roster:r};}); say('Pola rotasi pagi → siang → malam → libur diterapkan ke tim produksi.'); };
  return <section className="grid">
    <div className="card wide"><div className="card-head"><h3>Roster mingguan</h3><div className="btnrow">
      <button className="btn small" onClick={()=>setWeekStart(addDays(weekStart,-7))}>← Minggu lalu</button>
      <button className="btn small" onClick={()=>setWeekStart(mondayOf(todayStr()))}>Minggu ini</button>
      <button className="btn small" onClick={()=>setWeekStart(addDays(weekStart,7))}>Minggu depan →</button>
      {canEdit&&<button className="btn small primary" onClick={polaRotasi}>Terapkan pola rotasi</button>}</div></div>
      <p className="muted">{fmtTanggal(days[0])} — {fmtTanggal(days[6])}{canEdit?' · klik sel untuk mengganti shift karyawan':' · roster kamu minggu ini'}</p>
      <div className="table-wrap"><table className="roster-table"><thead><tr><th>Karyawan</th>
        {days.map((d,i)=><th key={d} className={d===todayStr()?'today-col':''}>{HARI[i]}<br/><small>{d.slice(8)}/{d.slice(5,7)}</small></th>)}</tr></thead>
        <tbody>{list.map(emp=><tr key={emp.id}><td><b>{emp.nama}</b><br/><small className="muted">{emp.divisi}</small></td>
          {days.map(d=>{const sid=getShift(emp,d);const sh=shiftOf(sid);return <td key={d} className={d===todayStr()?'today-col':''}>
            {canEdit?<select className="shift-select" style={{borderColor:sh.warna,color:sh.warna}} value={sid}
              onChange={e=>setShift(emp,d,e.target.value as ShiftId)}>
              {SHIFTS.map(s=><option key={s.id} value={s.id}>{s.nama}</option>)}</select>
            :<span className="shift-chip" style={{background:sh.warna}}>{sh.nama}</span>}
            <small className="muted block">{sh.jam}</small></td>;})}</tr>)}</tbody></table></div>
    </div>
    <div className="card wide"><h3>Definisi shift &amp; jam kerja kompleks</h3><div className="modules">
      {SHIFTS.filter(s=>s.id!=='libur').map(s=><div key={s.id}><b style={{color:s.warna}}>{s.nama}</b>
        <span>{s.jam} · istirahat {s.istirahat} · toleransi terlambat {s.toleransi} menit · {s.ket}</span></div>)}
    </div><p className="muted small">Aturan lembur demo: pulang &gt;30 menit setelah jam shift selesai terhitung lembur per 30 menit. Shift malam overnight dihitung lintas hari.</p></div>
  </section>;
}

function Pengajuan({state,setState,user,say}:{state:State;setState:React.Dispatch<React.SetStateAction<State>>;user:Employee;say:(m:string)=>void}){
  const [jenis,setJenis]=useState<ReqType>('Cuti'); const [mulai,setMulai]=useState(addDays(todayStr(),1));
  const [selesai,setSelesai]=useState(addDays(todayStr(),1)); const [alasan,setAlasan]=useState(''); const [jam,setJam]=useState(2);
  const canApprove=user.role!=='Karyawan';
  const submit=()=>{ if(!alasan.trim()){say('Isi alasan pengajuan dulu ya.');return;}
    const r:RequestItem={id:`r${Date.now()}`,empId:user.id,jenis,mulai,selesai:jenis==='Lembur'?mulai:selesai,
      alasan:alasan.trim(),status:'Menunggu',dibuat:todayStr(),jamLembur:jenis==='Lembur'?jam:undefined};
    setState(s=>({...s,requests:[r,...s.requests]})); setAlasan(''); say(`Pengajuan ${jenis} terkirim, menunggu approval atasan/HR.`); };
  const decide=(r:RequestItem,ok:boolean)=>{ setState(s=>({...s,requests:s.requests.map(x=>x.id===r.id?
    {...x,status:ok?'Disetujui':'Ditolak',approver:user.nama}:x)}));
    say(ok?'Pengajuan disetujui.':'Pengajuan ditolak.'); };
  const list=(canApprove?state.requests:state.requests.filter(r=>r.empId===user.id))
    .slice().sort((a,b)=>b.dibuat.localeCompare(a.dibuat));
  return <section className="grid">
    <div className="card"><h3>Buat pengajuan</h3>
      <label>Jenis<select value={jenis} onChange={e=>setJenis(e.target.value as ReqType)}>
        {(['Izin','Sakit','Cuti','Lembur'] as ReqType[]).map(j=><option key={j}>{j}</option>)}</select></label>
      <div className="form2"><label>Mulai<input type="date" value={mulai} onChange={e=>setMulai(e.target.value)}/></label>
      {jenis!=='Lembur'?<label>Selesai<input type="date" value={selesai} onChange={e=>setSelesai(e.target.value)}/></label>
        :<label>Jam lembur<input type="number" min={1} max={8} value={jam} onChange={e=>setJam(Number(e.target.value))}/></label>}</div>
      <label>Alasan<textarea rows={3} value={alasan} onChange={e=>setAlasan(e.target.value)} placeholder="Tulis alasan singkat…"/></label>
      <button className="btn primary big" onClick={submit}>Kirim pengajuan</button>
      <p className="muted small">Alur demo: Karyawan mengajukan → Atasan/HR menyetujui atau menolak. Login sebagai HR/Atasan untuk mencoba approval.</p>
      <h4 className="sub-head">Ketentuan pengajuan (demo)</h4>
      {[['Cuti tahunan','Jatah 12 hari/tahun, ajukan min. 3 hari sebelumnya'],
        ['Sakit','Lampirkan surat dokter untuk sakit ≥ 2 hari'],
        ['Izin','Keperluan mendesak, maks. 1 hari per pengajuan'],
        ['Lembur','Disetujui atasan sebelum lembur dijalankan, terhitung ke payroll']]
        .map(([a,b])=><div className="rowline compact" key={a}><span className="grow"><b>{a}</b><br/><small className="muted">{b}</small></span></div>)}
      <div className="att-summary">
        <div><b>{state.requests.filter(r=>r.empId===user.id).length}</b><span>Pengajuan saya</span></div>
        <div><b>{state.requests.filter(r=>r.empId===user.id&&r.status==='Disetujui').length}</b><span>Disetujui</span></div>
        <div><b>{state.requests.filter(r=>r.status==='Menunggu').length}</b><span>Menunggu tim</span></div>
      </div>
    </div>
    <div className="card"><h3>{canApprove?'Semua pengajuan':'Pengajuan saya'}</h3>
      {list.length===0&&<p className="muted">Belum ada pengajuan.</p>}
      {list.map(r=>{const e=state.employees.find(x=>x.id===r.empId);return <div className="req" key={r.id}>
        <div><b>{r.jenis}</b> <StatusPill s={r.status}/><br/>
          <span>{canApprove&&<>{e?.nama} · </>}{fmtTanggal(r.mulai)}{r.selesai!==r.mulai&&<> — {fmtTanggal(r.selesai)}</>}
          {r.jamLembur?` · ${r.jamLembur} jam`:''}</span><br/><small className="muted">{r.alasan}{r.approver&&` · oleh ${r.approver}`}</small></div>
        {canApprove&&r.status==='Menunggu'&&r.empId!==user.id&&<div className="btnrow">
          <button className="btn small primary" onClick={()=>decide(r,true)}>Setujui</button>
          <button className="btn small danger" onClick={()=>decide(r,false)}>Tolak</button></div>}
      </div>;})}
      {list.length>0&&<p className="muted small fill-note">Menampilkan {list.length} pengajuan terbaru. Status berubah langsung setelah atasan/HR memutuskan.</p>}
    </div>
    <VacationCalendar state={state} go={()=>{}}/>
    <LeaveBalance state={state} user={user} go={()=>{}}/>
  </section>;
}

function Karyawan({state,setState,user,say}:{state:State;setState:React.Dispatch<React.SetStateAction<State>>;user:Employee;say:(m:string)=>void}){
  const [q,setQ]=useState(''); const [div,setDiv]=useState('Semua'); const [edit,setEdit]=useState<Employee|null>(null);
  const canEdit=user.role==='HR'||user.role==='Admin';
  const list=state.employees.filter(e=>(div==='Semua'||e.divisi===div)&&(e.nama+e.jabatan+e.nik).toLowerCase().includes(q.toLowerCase()));
  const blank=():Employee=>({id:`e${Date.now()}`,nik:`ZT-${String(state.employees.length+1).padStart(3,'0')}`,nama:'',email:'',role:'Karyawan',
    divisi:'Produksi',jabatan:'',kontrak:'PKWT',masuk:todayStr(),status:'Aktif',gajiPokok:3400000,tunjJabatan:400000,
    tunjTransport:500000,tunjMakan:600000,shift:'pagi',atasan:'Bambang Sutrisno'});
  const save=()=>{ if(!edit||!edit.nama.trim()){say('Nama karyawan wajib diisi.');return;}
    setState(s=>({...s,employees:s.employees.some(e=>e.id===edit.id)?s.employees.map(e=>e.id===edit.id?edit:e):[...s.employees,edit]}));
    setEdit(null); say('Data karyawan tersimpan (demo lokal).'); };
  const hapus=(e:Employee)=>{ if(!confirm(`Hapus ${e.nama} dari demo?`))return;
    setState(s=>({...s,employees:s.employees.filter(x=>x.id!==e.id)})); say('Karyawan dihapus dari demo.'); };
  return <section className="grid"><div className="card wide">
    <div className="card-head"><h3>Database karyawan ({list.length})</h3>
      {canEdit&&<button className="btn primary small" onClick={()=>setEdit(blank())}>+ Tambah karyawan</button>}</div>
    <div className="filters"><input placeholder="Cari nama, jabatan, NIK…" value={q} onChange={e=>setQ(e.target.value)}/>
      <select value={div} onChange={e=>setDiv(e.target.value)}><option>Semua</option>{DIVISI.map(d=><option key={d}>{d}</option>)}</select></div>
    <div className="table-wrap"><table><thead><tr><th>Karyawan</th><th>Divisi / Jabatan</th><th>Kontrak</th><th>Masuk</th><th>Shift</th><th>Role</th><th>Gaji pokok</th>{canEdit&&<th>Aksi</th>}</tr></thead>
      <tbody>{list.map(e=><tr key={e.id}><td><div className="emp-cell"><span className="avatar sm">{initials(e.nama)}</span>
        <span><b>{e.nama}</b><br/><small className="muted">{e.nik} · {e.email}</small></span></div></td>
        <td>{e.divisi}<br/><small className="muted">{e.jabatan}</small></td><td>{e.kontrak}</td><td>{fmtTanggal(e.masuk)}</td>
        <td>{shiftOf(e.shift).nama}</td><td><span className="role-pill sm">{e.role}</span></td><td>{fmtRp(e.gajiPokok)}</td>
        {canEdit&&<td><div className="btnrow"><button className="btn small" onClick={()=>setEdit({...e})}>Edit</button>
          <button className="btn small danger" onClick={()=>hapus(e)}>Hapus</button></div></td>}</tr>)}</tbody></table></div>
    <p className="muted small">Struktur organisasi demo: Direksi → HR Manager &amp; Kepala Produksi → staff per divisi. Role akses: Admin (semua), HR (karyawan/payroll/approval), Atasan (roster &amp; approval tim), Karyawan (absen &amp; pengajuan sendiri).</p>
  </div>
  <div className="card"><h3>Ringkasan struktur organisasi</h3>
    {DIVISI.map(d=>({d,n:state.employees.filter(e=>e.divisi===d).length})).filter(x=>x.n>0)
      .map(x=><div className="rowline compact" key={x.d}><span className="div-name">{x.d}</span>
        <div className="meter"><i style={{width:`${x.n/state.employees.length*100}%`}}/></div><b>{x.n}</b></div>)}
  </div>
  <div className="card"><h3>Kontrak &amp; masa kerja</h3>
    <div className="att-summary">
      <div><b>{state.employees.filter(e=>e.kontrak==='PKWTT').length}</b><span>PKWTT</span></div>
      <div><b>{state.employees.filter(e=>e.kontrak==='PKWT').length}</b><span>PKWT</span></div>
      <div><b>{state.employees.filter(e=>e.masuk>=addDays(todayStr(),-365)).length}</b><span>Masuk &lt; 1 tahun</span></div>
    </div>
    {state.employees.slice().sort((a,b)=>b.masuk.localeCompare(a.masuk)).slice(0,4).map(e=>
      <div className="rowline compact" key={e.id}><span className="avatar sm">{initials(e.nama)}</span>
        <span className="grow"><b>{e.nama}</b><br/><small className="muted">{e.jabatan} · masuk {fmtTanggal(e.masuk)}</small></span>
        <span className="pill st-izin">{e.kontrak}</span></div>)}
    <p className="muted small fill-note">Karyawan paling baru bergabung ditampilkan di atas (demo).</p>
  </div>
  {edit&&<div className="modal-bg" onClick={()=>setEdit(null)}><div className="modal" onClick={e=>e.stopPropagation()}>
    <h3>{state.employees.some(e=>e.id===edit.id)?'Edit':'Tambah'} karyawan</h3>
    <div className="form2">
      <label>Nama<input value={edit.nama} onChange={e=>setEdit({...edit,nama:e.target.value})}/></label>
      <label>Email<input value={edit.email} onChange={e=>setEdit({...edit,email:e.target.value})}/></label>
      <label>Divisi<select value={edit.divisi} onChange={e=>setEdit({...edit,divisi:e.target.value})}>{DIVISI.map(d=><option key={d}>{d}</option>)}</select></label>
      <label>Jabatan<input value={edit.jabatan} onChange={e=>setEdit({...edit,jabatan:e.target.value})}/></label>
      <label>Kontrak<select value={edit.kontrak} onChange={e=>setEdit({...edit,kontrak:e.target.value as Employee['kontrak']})}>
        <option>PKWTT</option><option>PKWT</option><option>Magang</option></select></label>
      <label>Tanggal masuk<input type="date" value={edit.masuk} onChange={e=>setEdit({...edit,masuk:e.target.value})}/></label>
      <label>Shift utama<select value={edit.shift} onChange={e=>setEdit({...edit,shift:e.target.value as ShiftId})}>
        {SHIFTS.filter(s=>s.id!=='libur').map(s=><option key={s.id} value={s.id}>{s.nama}</option>)}</select></label>
      <label>Role<select value={edit.role} onChange={e=>setEdit({...edit,role:e.target.value as Employee['role']})}>
        {(['Admin','HR','Atasan','Karyawan'] as const).map(r=><option key={r}>{r}</option>)}</select></label>
      <label>Gaji pokok<input type="number" value={edit.gajiPokok} onChange={e=>setEdit({...edit,gajiPokok:Number(e.target.value)})}/></label>
      <label>Atasan<input value={edit.atasan} onChange={e=>setEdit({...edit,atasan:e.target.value})}/></label>
    </div>
    <div className="btnrow end"><button className="btn" onClick={()=>setEdit(null)}>Batal</button>
      <button className="btn primary" onClick={save}>Simpan</button></div>
  </div></div>}
  </section>;
}

function Rekap({state,say}:{state:State;say:(m:string)=>void}){
  const [dari,setDari]=useState(addDays(todayStr(),-21)); const [sampai,setSampai]=useState(todayStr());
  const rows=useMemo(()=>state.employees.map(emp=>{
    const a=state.attendance.filter(x=>x.empId===emp.id&&x.tanggal>=dari&&x.tanggal<=sampai);
    return {emp,hadir:a.filter(x=>x.status==='Hadir').length,terlambat:a.filter(x=>x.status==='Terlambat').length,
      izin:a.filter(x=>x.status==='Izin').length,sakit:a.filter(x=>x.status==='Sakit').length,
      cuti:a.filter(x=>x.status==='Cuti').length,alpha:a.filter(x=>x.status==='Alpha').length,
      lembur:a.reduce((s,x)=>s+x.lemburJam,0)};
  }),[state,dari,sampai]);
  const ekspor=()=>{ const head=['NIK','Nama','Divisi','Hadir','Terlambat','Izin','Sakit','Cuti','Alpha','Lembur (jam)'];
    const body=rows.map(r=>[r.emp.nik,r.emp.nama,r.emp.divisi,r.hadir,r.terlambat,r.izin,r.sakit,r.cuti,r.alpha,r.lembur]);
    const html=`<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8"></head><body>
      <h3>Rekap Kehadiran Zeetendance (DEMO) ${dari} s.d. ${sampai}</h3><table border="1">
      <tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>
      ${body.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></body></html>`;
    download(`rekap-kehadiran-${dari}-${sampai}.xls`,html,'application/vnd.ms-excel'); say('Rekap Excel terunduh.'); };
  const tot=(k:'hadir'|'terlambat'|'izin'|'sakit'|'cuti'|'alpha'|'lembur')=>rows.reduce((s,r)=>s+r[k],0);
  return <section className="grid">
    <div className="kpis">
      <Kpi label="Total hadir" value={tot('hadir')+tot('terlambat')} sub="semua karyawan, periode dipilih"/>
      <Kpi label="Terlambat" value={tot('terlambat')} sub="kejadian dalam periode"/>
      <Kpi label="Izin · Sakit · Cuti" value={tot('izin')+tot('sakit')+tot('cuti')} sub="hari tidak masuk berizin"/>
      <Kpi label="Alpha · Lembur" value={`${tot('alpha')} · ${tot('lembur')} jam`} sub="alpha hari · total jam lembur"/>
    </div>
    <div className="card wide">
    <div className="card-head"><h3>Rekap kehadiran per karyawan</h3><button className="btn primary small" onClick={ekspor}>Ekspor Excel</button></div>
    <div className="filters"><label>Dari<input type="date" value={dari} onChange={e=>setDari(e.target.value)}/></label>
      <label>Sampai<input type="date" value={sampai} onChange={e=>setSampai(e.target.value)}/></label></div>
    <div className="table-wrap"><table><thead><tr><th>Karyawan</th><th>Divisi</th><th>Hadir</th><th>Terlambat</th><th>Izin</th><th>Sakit</th><th>Cuti</th><th>Alpha</th><th>Lembur</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.emp.id}><td><b>{r.emp.nama}</b><br/><small className="muted">{r.emp.nik}</small></td><td>{r.emp.divisi}</td>
        <td>{r.hadir}</td><td>{r.terlambat}</td><td>{r.izin}</td><td>{r.sakit}</td><td>{r.cuti}</td><td>{r.alpha}</td><td>{r.lembur} jam</td></tr>)}</tbody></table></div>
    <p className="muted small">Data dummy 21 hari terakhir + absensi yang kamu buat di browser ini. Ekspor menghasilkan file .xls yang terbuka di Excel.</p>
  </div></section>;
}

function Payroll({state,say}:{state:State;say:(m:string)=>void}){
  const periode=new Date().toLocaleDateString('id-ID',{month:'long',year:'numeric'});
  const rows=useMemo(()=>state.employees.filter(e=>e.status==='Aktif').map(e=>calcPayroll(e,state.attendance)),[state]);
  const total=rows.reduce((s,r)=>s+r.thp,0);
  const [slip,setSlip]=useState<PayrollRow|null>(null);
  const ekspor=()=>{ const head=['NIK','Nama','Divisi','Gaji Pokok','Tunjangan','Lembur','Bruto','Pot. Terlambat','Pot. Alpha','BPJS Kes (demo)','BPJS TK (demo)','PPh 21 (demo)','Take Home Pay'];
    const html=`<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8"></head><body>
      <h3>Rekap Payroll Zeetendance (DEMO) ${periode}</h3><table border="1"><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>
      ${rows.map(r=>`<tr>${[r.emp.nik,r.emp.nama,r.emp.divisi,r.gajiPokok,r.tunjangan,r.upahLembur,r.bruto,r.potTerlambat,r.potAlpha,r.bpjsKes,r.bpjsTk,r.pph21,r.thp].map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}
      </table></body></html>`;
    download(`payroll-demo-${periode.replace(' ','-')}.xls`,html,'application/vnd.ms-excel'); say('Rekap payroll Excel terunduh.'); };
  return <section className="grid"><div className="card wide">
    <div className="card-head"><div><h3>Payroll periode {periode}</h3>
      <p className="muted">Dihitung dari rekap kehadiran demo: lembur, keterlambatan &amp; alpha langsung memengaruhi gaji.</p></div>
      <button className="btn primary small" onClick={ekspor}>Ekspor Excel</button></div>
    <div className="kpis">
      <Kpi label="Karyawan digaji" value={rows.length} sub="status aktif"/>
      <Kpi label="Total take home pay" value={fmtRp(total)} sub="periode ini (demo)"/>
      <Kpi label="Total lembur" value={`${rows.reduce((s,r)=>s+r.lemburJam,0)} jam`} sub="semua divisi"/>
      <Kpi label="Total potongan" value={fmtRp(rows.reduce((s,r)=>s+r.potongan,0))} sub="terlambat, alpha, BPJS, PPh 21"/>
    </div>
    <div className="table-wrap"><table><thead><tr><th>Karyawan</th><th>Gaji pokok</th><th>Tunjangan</th><th>Lembur</th><th>Bruto</th><th>Potongan</th><th>Take home pay</th><th></th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.emp.id}><td><b>{r.emp.nama}</b><br/><small className="muted">{r.emp.divisi} · hadir {r.hadir+r.terlambat} hari · lembur {r.lemburJam} jam</small></td>
        <td>{fmtRp(r.gajiPokok)}</td><td>{fmtRp(r.tunjangan)}</td><td>{fmtRp(r.upahLembur)}</td><td>{fmtRp(r.bruto)}</td>
        <td className="neg">-{fmtRp(r.potongan)}</td><td><b>{fmtRp(r.thp)}</b></td>
        <td><button className="btn small" onClick={()=>setSlip(r)}>Slip</button></td></tr>)}</tbody></table></div>
    <p className="muted small">Formula demo sederhana: upah lembur = gaji pokok/173 × 1,5 × jam lembur · potongan terlambat Rp25.000/kejadian · alpha = gaji pokok/25 per hari ·
      BPJS Kesehatan 1% (maks. dasar Rp12 jt) · BPJS Ketenagakerjaan 3% · PPh 21 = 5% di atas PTKP TK/0 Rp54 jt/tahun. Bukan perhitungan resmi — untuk portfolio saja.</p>
  </div>
  {slip&&<SlipModal row={slip} periode={periode} close={()=>setSlip(null)}/>}
  </section>;
}

function SlipBody({row,periode}:{row:PayrollRow;periode:string}){
  const e=row.emp;
  const line=(label:string,val:number,neg=false)=><div className="slip-line"><span>{label}</span><b className={neg?'neg':''}>{neg?'-':''}{fmtRp(val)}</b></div>;
  return <div className="slip-sheet">
    <div className="slip-head"><img src={`${import.meta.env.BASE_URL}logo.svg`} alt=""/><div>
      <b>Zeetendance HRIS</b><span>Slip Gaji Karyawan — DEMO PORTFOLIO (data dummy)</span></div>
      <span className="role-pill">{periode}</span></div>
    <div className="slip-meta">
      <div><span>Nama</span><b>{e.nama}</b></div><div><span>NIK</span><b>{e.nik}</b></div>
      <div><span>Divisi / Jabatan</span><b>{e.divisi} · {e.jabatan}</b></div><div><span>Kontrak</span><b>{e.kontrak}</b></div>
      <div><span>Kehadiran</span><b>{row.hadir+row.terlambat} hari · terlambat {row.terlambat}× · alpha {row.alpha} hari</b></div>
      <div><span>Lembur</span><b>{row.lemburJam} jam</b></div>
    </div>
    <div className="slip-cols">
      <div><h4>Pendapatan</h4>
        {line('Gaji pokok',row.gajiPokok)}
        {line('Tunjangan jabatan',e.tunjJabatan)}
        {line('Tunjangan transport',e.tunjTransport)}
        {line('Tunjangan makan',e.tunjMakan)}
        {line(`Upah lembur (${row.lemburJam} jam)`,row.upahLembur)}
        <div className="slip-line total"><span>Total bruto</span><b>{fmtRp(row.bruto)}</b></div>
      </div>
      <div><h4>Potongan</h4>
        {line(`Keterlambatan (${row.terlambat}×)`,row.potTerlambat,true)}
        {line(`Alpha (${row.alpha} hari)`,row.potAlpha,true)}
        {line('BPJS Kesehatan 1% (demo)',row.bpjsKes,true)}
        {line('BPJS Ketenagakerjaan 3% (demo)',row.bpjsTk,true)}
        {line('PPh 21 (demo sederhana)',row.pph21,true)}
        <div className="slip-line total"><span>Total potongan</span><b className="neg">-{fmtRp(row.potongan)}</b></div>
      </div>
    </div>
    <div className="slip-thp"><span>Take Home Pay</span><b>{fmtRp(row.thp)}</b></div>
    <p className="muted small">Slip demo portfolio — angka dummy, formula BPJS/PPh 21 disederhanakan, bukan dokumen penggajian resmi.</p>
  </div>;
}
function SlipModal({row,periode,close}:{row:PayrollRow;periode:string;close:()=>void}){
  return <div className="modal-bg" onClick={close}><div className="modal wide-modal" onClick={e=>e.stopPropagation()}>
    <div className="print-area"><SlipBody row={row} periode={periode}/></div>
    <div className="btnrow end no-print"><button className="btn" onClick={close}>Tutup</button>
      <button className="btn primary" onClick={()=>window.print()}>Cetak / Simpan PDF</button></div>
  </div></div>;
}
function Slip({state,user}:{state:State;user:Employee}){
  const periode=new Date().toLocaleDateString('id-ID',{month:'long',year:'numeric'});
  const row=calcPayroll(user,state.attendance);
  const riwayatSlip=[1,2,3].map(i=>{const d=new Date();d.setMonth(d.getMonth()-i);
    return {periode:d.toLocaleDateString('id-ID',{month:'long',year:'numeric'}),
      thp:Math.round(row.thp*(1-i*0.012)),lembur:Math.max(0,row.lemburJam-i)};});
  return <section className="grid"><div className="card wide">
    <div className="print-area"><SlipBody row={row} periode={periode}/></div>
    <div className="btnrow end no-print"><button className="btn primary" onClick={()=>window.print()}>Cetak / Simpan PDF</button></div>
  </div>
  <div className="card"><h3>Riwayat slip sebelumnya</h3>
    {riwayatSlip.map(r=><div className="rowline" key={r.periode}><span className="grow"><b>{r.periode}</b><br/>
      <small className="muted">Lembur {r.lembur} jam · sudah ditransfer (demo)</small></span><b>{fmtRp(r.thp)}</b></div>)}
    <p className="muted small fill-note">Angka riwayat dummy untuk demo portfolio.</p>
  </div>
  <div className="card"><h3>Ringkasan penghasilan kamu</h3>
    <div className="att-summary">
      <div><b>{fmtRp(row.thp)}</b><span>Take home pay bulan ini</span></div>
      <div><b>{row.lemburJam} jam</b><span>Lembur tercatat</span></div>
      <div><b>{fmtRp(row.potongan)}</b><span>Total potongan</span></div>
    </div>
    {[['Gaji pokok',fmtRp(row.gajiPokok)],['Tunjangan tetap',fmtRp(row.tunjangan)],
      ['Upah lembur',fmtRp(row.upahLembur)],['BPJS + PPh 21 (demo)',fmtRp(row.bpjsKes+row.bpjsTk+row.pph21)]]
      .map(([a,b])=><div className="rowline compact" key={a}><span className="grow">{a}</span><b>{b}</b></div>)}
  </div>
  </section>;
}

function Pengaturan({state,setState,say}:{state:State;setState:React.Dispatch<React.SetStateAction<State>>;say:(m:string)=>void}){
  const reset=()=>{ if(!confirm('Reset semua data demo ke awal? Absensi & pengajuan buatanmu di browser ini hilang.'))return;
    localStorage.removeItem(KEY);
    setState({employees:SEED_EMPLOYEES,attendance:seedAttendance(SEED_EMPLOYEES),requests:seedRequests(),roster:{},radius:KANTOR.radius});
    say('Data demo direset.'); };
  return <section className="grid settings-grid">
    <div className="card"><h3>Lokasi &amp; radius absensi</h3>
      <p className="muted">{KANTOR.nama}<br/>Koordinat demo: {KANTOR.lat}, {KANTOR.lng}</p>
      <label>Radius GPS yang diizinkan (meter)
        <input type="number" min={50} max={20000} step={50} value={state.radius}
          onChange={e=>setState(s=>({...s,radius:Number(e.target.value)}))}/></label>
      <p className="muted small">Di sistem produksi, titik ini diganti koordinat gerbang pabrik dan absen di luar radius ditolak/ditandai untuk review HR.</p>
      <h4 className="sub-head">Titik absensi (demo)</h4>
      {[['Gerbang utama pabrik','Radius mengikuti pengaturan di atas'],['Kantor Semarang','Office & staff administrasi'],
        ['Area cutting & produksi','Shift pagi/siang/malam overnight']]
        .map(([a,b])=><div className="rowline compact" key={a}><span className="grow"><b>{a}</b><br/><small className="muted">{b}</small></span>
          <span className="pill st-hadir">Aktif</span></div>)}
    </div>
    <div className="card"><h3>Hak akses per role</h3>
      {[['Admin','Semua modul + pengaturan sistem'],['HR','Karyawan, roster, approval, rekap, payroll'],
        ['Atasan','Roster & approval tim, rekap'],['Karyawan','Absen, pengajuan sendiri, slip gaji sendiri']]
        .map(([r,d])=><div className="rowline" key={r}><span><b>{r}</b></span><span className="muted">{d}</span></div>)}
      <div className="att-summary">
        {(['Admin','HR','Atasan','Karyawan'] as const).map(r=><div key={r}>
          <b>{state.employees.filter(e=>e.role===r).length}</b><span>{r}</span></div>)}
      </div>
      <p className="muted small fill-note">Payroll hanya terlihat Admin/HR. Karyawan hanya melihat slip &amp; pengajuan sendiri.</p>
    </div>
    <div className="card"><h3>Data demo</h3>
      <p className="muted">Semua data dummy tersimpan lokal di browser (localStorage). Tidak ada server, tidak ada data karyawan asli.</p>
      <div className="att-summary">
        <div><b>{state.employees.length}</b><span>Karyawan dummy</span></div>
        <div><b>{state.attendance.length}</b><span>Catatan absensi</span></div>
        <div><b>{state.requests.length}</b><span>Pengajuan</span></div>
      </div>
      {[['Riwayat absensi seed','21 hari terakhir, deterministik'],['Akun demo','HR · Karyawan · Atasan · Admin'],
        ['Label demo','Terlihat di sidebar & slip gaji']]
        .map(([a,b])=><div className="rowline compact" key={a}><span className="grow"><b>{a}</b><br/><small className="muted">{b}</small></span></div>)}
      <button className="btn danger" onClick={reset}>Reset data demo</button>
    </div>
  </section>;
}

function LeaveBalance({state,user,go}:{state:State;user:Employee;go:(p:Page)=>void}){
  const t=todayStr(); const jatah=12;
  const cutiSaya=state.requests.filter(r=>r.empId===user.id&&r.jenis==='Cuti'&&r.status==='Disetujui');
  const terpakaiDemo=3+cutiSaya.reduce((s,r)=>s+Math.max(1,Math.round((new Date(r.selesai).getTime()-new Date(r.mulai).getTime())/86400000)+1),0);
  const sisa=Math.max(0,jatah-terpakaiDemo);
  const mendatang=state.requests.filter(r=>(r.jenis==='Cuti'||r.jenis==='Izin')&&r.selesai>=t&&r.status!=='Ditolak')
    .slice().sort((a,b)=>a.mulai.localeCompare(b.mulai)).slice(0,5);
  return <div className="card"><div className="card-head"><h3>Sisa Cuti &amp; Cuti Mendatang</h3>
    <button className="btn small" onClick={()=>go('pengajuan')}>Ajukan cuti</button></div>
    <div className="leave-hero"><div><b>{sisa}</b><span>hari sisa cuti kamu</span></div>
      <div className="grow"><div className="meter"><i style={{width:`${sisa/jatah*100}%`}}/></div>
      <small className="muted">Terpakai {terpakaiDemo} dari jatah {jatah} hari/tahun (demo) · berlaku s.d. 31 Des {new Date().getFullYear()}</small></div></div>
    <div className="att-summary">
      <div><b>{jatah}</b><span>Jatah tahunan</span></div>
      <div><b>{terpakaiDemo}</b><span>Terpakai</span></div>
      <div><b>{state.requests.filter(r=>r.jenis==='Cuti'&&r.status==='Menunggu').length}</b><span>Cuti menunggu</span></div>
    </div>
    <h4 className="sub-head">Cuti / izin mendatang tim</h4>
    {mendatang.length===0?<p className="muted small">Belum ada cuti/izin terjadwal. Ajukan lewat Vacation Planner.</p>:
      mendatang.map(r=>{const e=state.employees.find(x=>x.id===r.empId);return <div className="rowline compact" key={r.id}>
        <span className="avatar sm">{initials(e?.nama||'?')}</span>
        <span className="grow"><b>{e?.nama}</b><br/><small className="muted">{r.jenis} · {fmtTanggal(r.mulai)}{r.selesai!==r.mulai&&<> — {fmtTanggal(r.selesai)}</>}</small></span>
        <StatusPill s={r.status}/></div>;})}
    <p className="muted small fill-note">Cuti bersama &amp; hari libur nasional mengikuti kalender kerja perusahaan (demo).</p>
  </div>;
}
function VacationCalendar({state,go}:{state:State;go:(p:Page)=>void}){
  const now=new Date(); const y=now.getFullYear(), m=now.getMonth();
  const first=new Date(y,m,1); const startOffset=(first.getDay()+6)%7;
  const daysInMonth=new Date(y,m+1,0).getDate();
  const cells:(number|null)[]=[...Array(startOffset).fill(null),...Array.from({length:daysInMonth},(_,i)=>i+1)];
  const leaveOn=(day:number)=>{const ds=`${y}-${String(m+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    return state.requests.filter(r=>(r.jenis==='Cuti'||r.jenis==='Izin')&&r.mulai<=ds&&r.selesai>=ds);};
  return <div className="card"><div className="card-head"><h3>Vacation Planner</h3>
    <button className="btn small" onClick={()=>go('pengajuan')}>Plan leave</button></div>
    <p className="muted">{now.toLocaleDateString('id-ID',{month:'long',year:'numeric'})} · titik ungu = cuti/izin terjadwal (demo)</p>
    <div className="cal-head">{['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=><span key={d}>{d}</span>)}</div>
    <div className="cal-grid">{cells.map((d,i)=>d===null?<span key={i}/>:
      <span key={i} className={`cal-day ${d===now.getDate()?'today':''} ${leaveOn(d).length?'has-leave':''}`}
        title={leaveOn(d).map(r=>state.employees.find(e=>e.id===r.empId)?.nama).join(', ')}>{d}{leaveOn(d).length>0&&<i/>}</span>)}</div>
    <div className="legend"><span><i className="lg lg-today"/>Hari ini</span>
      <span><i className="lg lg-leave"/>Ada cuti/izin</span></div>
    <div className="att-summary">
      <div><b>{state.requests.filter(r=>(r.jenis==='Cuti'||r.jenis==='Izin')&&r.mulai.slice(0,7)===`${y}-${String(m+1).padStart(2,'0')}`).length}</b><span>Cuti/izin bulan ini</span></div>
      <div><b>{state.requests.filter(r=>r.status==='Menunggu').length}</b><span>Menunggu approval</span></div>
      <div><b>{daysInMonth}</b><span>Hari dalam bulan</span></div>
    </div>
  </div>;
}
function Onboarding({state}:{state:State}){
  const baru=state.employees.slice().sort((a,b)=>b.masuk.localeCompare(a.masuk)).slice(0,6);
  const steps=['Kontrak & dokumen','Akun & akses sistem','Pengenalan divisi','Training SOP','Buddy / mentor','Evaluasi 30 hari'];
  const progres=baru.map((e,ei)=>Math.round((steps.length-(ei%4))/steps.length*100));
  return <section className="grid">
    <div className="kpis">
      <Kpi label="Karyawan baru" value={baru.length} sub="paling baru bergabung"/>
      <Kpi label="Rata-rata progres" value={`${Math.round(progres.reduce((a,b)=>a+b,0)/Math.max(1,progres.length))}%`} sub="checklist onboarding"/>
      <Kpi label="Tahap checklist" value={steps.length} sub="kontrak sampai evaluasi 30 hari"/>
      <Kpi label="Selesai penuh" value={progres.filter(x=>x===100).length} sub="siap kerja mandiri"/>
    </div>
    <div className="card wide"><h3>Onboarding karyawan baru</h3>
    <p className="muted">Checklist demo untuk karyawan yang paling baru bergabung.</p>
    {baru.map((e,ei)=>{const done=steps.length-(ei%4);return <div className="onboard" key={e.id}>
      <span className="avatar">{initials(e.nama)}</span>
      <div className="grow"><b>{e.nama}</b> <span className="muted">· {e.jabatan} · masuk {fmtTanggal(e.masuk)}</span>
        <div className="meter"><i style={{width:`${done/steps.length*100}%`}}/></div>
        <small className="muted">{steps.slice(0,done).join(' ✓ ')} ✓ · berikutnya: {steps[done]||'Selesai'}</small></div>
      <b className="pct">{Math.round(done/steps.length*100)}%</b></div>;})}
  </div></section>;
}
function Learning({state,user}:{state:State;user:Employee}){
  const courses=[['SOP Produksi & Quality','Wajib · Produksi/QC',86],['Keselamatan Kerja (K3)','Wajib · Semua divisi',72],
    ['Excel untuk Laporan','Pilihan · Office',54],['Leadership untuk Team Leader','Pilihan · Atasan',38],
    ['Bahasa Inggris Dasar','Pilihan · Exim/Merchandising',64],['Digital Tools & ERP','Wajib · Office',91]] as const;
  return <section className="grid">
    <div className="card wide"><h3>Learning &amp; Growth</h3>
      <p className="muted">Program pelatihan demo untuk {state.employees.length} karyawan. Progres contoh, bukan data pelatihan asli.</p>
      <div className="modules">{courses.map(([nama,ket,pct])=><div key={nama}><b>{nama}</b><span>{ket}</span>
        <div className="meter" style={{margin:'10px 0 6px'}}><i style={{width:`${pct}%`}}/></div>
        <small className="muted">{pct}% selesai</small></div>)}</div></div>
    <div className="card wide"><h3>Jalur pengembangan {user.nama.split(' ')[0]}</h3>
      <div className="rowline"><span className="grow"><b>Skill saat ini</b><br/><small className="muted">{user.jabatan} · {user.divisi}</small></span><span className="pill st-hadir">Aktif</span></div>
      <div className="rowline"><span className="grow"><b>Target berikutnya</b><br/><small className="muted">Selesaikan 1 pelatihan pilihan bulan ini (demo)</small></span><span className="pill st-menunggu">Berjalan</span></div>
      <div className="att-summary">
        <div><b>{courses.length}</b><span>Program tersedia</span></div>
        <div><b>{Math.round(courses.reduce((s,c)=>s+c[2],0)/courses.length)}%</b><span>Rata-rata selesai</span></div>
        <div><b>{courses.filter(c=>c[1].startsWith('Wajib')).length}</b><span>Pelatihan wajib</span></div>
      </div>
    </div>
    <div className="card"><h3>Sertifikat &amp; pencapaian tim</h3>
      {[['K3 Umum','12 karyawan bersertifikat (demo)'],['SOP Produksi & Quality','Line 1–3 tuntas (demo)'],
        ['Excel Laporan','Finance & HR selesai (demo)']]
        .map(([a,b])=><div className="rowline compact" key={a}><span className="grow"><b>{a}</b><br/><small className="muted">{b}</small></span>
          <span className="pill st-hadir">Aktif</span></div>)}
    </div>
    <div className="card"><h3>Jadwal pelatihan mendatang</h3>
      {[['Refresh K3 & evakuasi','Minggu depan · semua divisi'],['Training SOP order baru','Sebelum produksi style berikutnya'],
        ['Excel dashboard untuk leader','Bulan ini · Atasan & staff office']]
        .map(([a,b])=><div className="rowline compact" key={a}><span className="grow"><b>{a}</b><br/><small className="muted">{b}</small></span>
          <span className="pill st-menunggu">Terjadwal</span></div>)}
    </div></section>;
}
