import {useEffect, useRef, useState} from 'react';
import './landing.css';

const WA = 'https://wa.me/6282324164965?text=' + encodeURIComponent('Halo Rezi, saya tertarik Zeetendance HRIS. Boleh info custom-nya?');

function useReveal(){
  const ref = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const root = ref.current; if(!root) return;
    const els = root.querySelectorAll('.lp-reveal');
    const io = new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} }),{threshold:.12});
    els.forEach(el=>io.observe(el));
    return ()=>io.disconnect();
  },[]);
  return ref;
}

const FEATURES = [
  {icon:'◎', title:'Absensi GPS + Selfie', desc:'Check-in/out dengan radius kantor, foto selfie, dan validasi waktu. Anti titip absen, tetap cepat di gerbang.', accent:true},
  {icon:'▤', title:'Shift Kompleks', desc:'Pagi, siang, malam overnight, split, dan long shift. Roster rotasi, toleransi terlambat, istirahat, lembur otomatis.'},
  {icon:'▭', title:'Payroll Otomatis', desc:'Gaji pokok, tunjangan, upah lembur, potongan, BPJS & PPh 21, sampai slip gaji siap cetak.'},
  {icon:'✦', title:'Onboarding', desc:'Checklist karyawan baru, dokumen, dan progres bergabung yang terpantau HR dari hari pertama.'},
  {icon:'✈', title:'Vacation Planner', desc:'Pengajuan izin, sakit, cuti, dan lembur dengan approval atasan/HR serta kalender cuti tim.'},
  {icon:'☰', title:'Rekap & Laporan', desc:'Rekap harian dan per periode, status hadir/terlambat/alpha/lembur, ekspor Excel sekali klik.'},
];

const TABS = [
  {id:'absensi', label:'Time & Attendance'},
  {id:'payroll', label:'Payroll'},
  {id:'roster', label:'Roster & Shifts'},
] as const;

const FAQS = [
  {q:'Ini aplikasi beneran atau demo?', a:'Halaman ini showcase portfolio. Seluruh karyawan, gaji, BPJS, dan PPh 21 yang tampil adalah data dummy berlabel demo. Tombol Coba Demo membuka aplikasi demo-nya langsung, tanpa daftar.'},
  {q:'Bisa disesuaikan dengan aturan shift perusahaan kami?', a:'Bisa. Zeetendance dirancang untuk pola jam kerja kompleks: shift bergilir, overnight, split shift, toleransi keterlambatan, jam istirahat, dan aturan lembur mengikuti kebijakan perusahaan.'},
  {q:'Payroll-nya menghitung apa saja?', a:'Komponen gaji pokok, tunjangan tetap/tidak tetap, upah lembur, potongan keterlambatan dan alpha, BPJS, PPh 21, lalu slip gaji dan rekap penggajian per periode. Di demo ini formulanya disederhanakan dan berlabel dummy.'},
  {q:'Karyawan absen pakai apa?', a:'HP masing-masing: GPS radius kantor plus selfie. Untuk karyawan tanpa HP, pola kiosk/tablet di gerbang bisa ditambahkan saat custom.'},
  {q:'Berapa biayanya kalau mau dibuatkan?', a:'Custom web app / sistem internal mulai dari Rp10 jutaan, disesuaikan modul dan timeline. Ceritakan kebutuhanmu lewat tombol WhatsApp di halaman ini.'},
];

const NAV = [
  {id:'overview', label:'Overview'},
  {id:'fitur', label:'Fitur'},
  {id:'payroll', label:'Payroll'},
  {id:'faq', label:'FAQ'},
] as const;

function smoothScrollTo(el:HTMLElement){
  const targetY = el.getBoundingClientRect().top + window.scrollY - 84;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){ window.scrollTo(0,targetY); return; }
  const startY = window.scrollY, dist = targetY - startY;
  const dur = Math.min(1100, Math.max(550, Math.abs(dist)*0.45));
  const t0 = performance.now();
  const ease = (t:number)=> t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
  const step = (now:number)=>{
    const p = Math.min(1,(now-t0)/dur);
    window.scrollTo(0, startY + dist*ease(p));
    if(p<1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export default function Landing({onDemo}:{onDemo:(role?:string)=>void}){
  const root = useReveal();
  const [tab,setTab] = useState<(typeof TABS)[number]['id']>('absensi');
  const [faq,setFaq] = useState(0);
  const [navActive,setNavActive] = useState<string>('overview');
  const menuRef = useRef<HTMLElement>(null);
  const [pill,setPill] = useState({x:0,w:0,ready:false});
  const logo = `${import.meta.env.BASE_URL}logo.svg`;

  useEffect(()=>{
    const onScroll = ()=>{
      const probe = window.scrollY + window.innerHeight*0.35;
      let current = NAV[0].id as string;
      NAV.forEach(n=>{
        const el = document.getElementById(n.id);
        if(el && el.getBoundingClientRect().top + window.scrollY <= probe) current = n.id;
      });
      setNavActive(current);
    };
    onScroll();
    window.addEventListener('scroll',onScroll,{passive:true});
    return ()=>window.removeEventListener('scroll',onScroll);
  },[]);

  useEffect(()=>{
    const measure = ()=>{
      const menu = menuRef.current; if(!menu) return;
      const link = menu.querySelector<HTMLElement>(`a[data-nav="${navActive}"]`);
      if(link) setPill({x:link.offsetLeft, w:link.offsetWidth, ready:true});
    };
    measure();
    window.addEventListener('resize',measure);
    return ()=>window.removeEventListener('resize',measure);
  },[navActive]);

  const goNav = (e:React.MouseEvent, id:string)=>{
    e.preventDefault();
    const el = document.getElementById(id);
    if(el){ setNavActive(id); history.replaceState(null,'',`#${id}`); smoothScrollTo(el); }
  };

  return <div className="lp" ref={root}>
    <header className="lp-nav">
      <a className="lp-brand" href="#top" onClick={e=>goNav(e,'top')}><img src={logo} alt="Zeetendance"/><b>ZEETENDANCE</b></a>
      <nav className="lp-menu" ref={menuRef}>
        <span className="lp-menu-pill" aria-hidden="true"
          style={{transform:`translateX(${pill.x}px)`, width:pill.w, opacity:pill.ready?1:0}}/>
        {NAV.map(n=><a key={n.id} href={`#${n.id}`} data-nav={n.id}
          className={navActive===n.id?'active':''} onClick={e=>goNav(e,n.id)}>{n.label}</a>)}
      </nav>
      <div className="lp-nav-cta">
        <button className="lp-btn ghost" onClick={()=>onDemo()}>Login</button>
        <button className="lp-btn primary" onClick={()=>onDemo('hr')}>Coba Demo</button>
      </div>
    </header>

    <section className="lp-hero" id="top">
      <div className="lp-hero-glow" aria-hidden="true"/>
      <span className="lp-pill lp-reveal">DEMO PORTFOLIO — data dummy</span>
      <h1 className="lp-reveal">HR, Absensi &amp; Payroll<br/>dalam Satu Sistem</h1>
      <p className="lp-sub lp-reveal">Kelola kehadiran shift kompleks, pengajuan cuti, data karyawan, dan penggajian
        secara real-time — tanpa rekap manual yang makan waktu HR.</p>
      <div className="lp-hero-cta lp-reveal">
        <button className="lp-btn primary big" onClick={()=>onDemo('hr')}>Coba Demo Gratis</button>
        <a className="lp-btn ghost big" href="#fitur" onClick={e=>goNav(e,'fitur')}>Lihat Fitur</a>
      </div>
      <small className="lp-price lp-reveal">Custom untuk perusahaanmu mulai dari Rp10 jutaan</small>

      <div className="lp-stage" id="overview">
        <div className="lp-float left lp-reveal">
          <div className="lp-mini-card tilt-l">
            <div className="lp-mini-head"><span className="lp-ava p">SW</span><div><b>Pengajuan Cuti</b><small>Sari Wulandari · HR</small></div></div>
            <p>Cuti tahunan · 21–22 Des</p>
            <div className="lp-mini-actions"><span className="ok">Setujui</span><span>Tolak</span></div>
          </div>
          <div className="lp-mini-card tilt-l2">
            <div className="lp-mini-head"><span className="lp-ava o">DL</span><div><b>Izin Sakit</b><small>Dewi Lestari · Produksi</small></div></div>
            <p>1 hari · surat dokter terlampir</p>
            <div className="lp-mini-actions"><span className="ok">Setujui</span><span>Tolak</span></div>
          </div>
        </div>

        <div className="lp-phone lp-reveal" aria-label="Mockup aplikasi Zeetendance">
          <div className="lp-phone-notch"/>
          <div className="lp-phone-screen">
            <div className="lp-phone-top"><span>9:41</span><span className="lp-phone-brand"><img src={logo} alt=""/>ZEETENDANCE</span><span>◔</span></div>
            <h3>Overview</h3>
            <p className="lp-phone-sub">Ringkasan karyawan, kehadiran &amp; payroll hari ini.</p>
            <div className="lp-phone-grid">
              <div><b>18</b><span>Total Karyawan</span></div>
              <div><b>Rp86,4 jt</b><span>Payroll Periode Ini</span></div>
              <div><b>17</b><span>Hadir Hari Ini</span></div>
              <div><b>2</b><span>Pengajuan Menunggu</span></div>
            </div>
            <div className="lp-phone-card">
              <div className="lp-phone-card-head"><b>Employment Status</b><span>•••</span></div>
              <div className="lp-segbar"><i className="a"/><i className="b"/><i className="c"/></div>
              <div className="lp-phone-row"><span>PKWTT &amp; PKWT</span><b>78% → 14 orang</b></div>
              <div className="lp-phone-row"><span>Staff &amp; Operator</span><b>89% → 16 orang</b></div>
              <div className="lp-phone-row"><span>Manajer &amp; Kepala</span><b>11% → 2 orang</b></div>
            </div>
            <button className="lp-btn primary full" onClick={()=>onDemo('karyawan')}>Absen Sekarang</button>
          </div>
        </div>

        <div className="lp-float right lp-reveal">
          <div className="lp-mini-card wide">
            <div className="lp-mini-head"><b>Employment Status</b><span>•••</span></div>
            <div className="lp-segbar big"><i className="a"/><i className="b"/><i className="c"/></div>
            <p><b>18</b> total karyawan (dummy)</p>
            <div className="lp-phone-row"><span>Kontrak &amp; tetap</span><b>78% → 14 orang</b></div>
            <div className="lp-phone-row"><span>Staff &amp; operator</span><b>89% → 16 orang</b></div>
            <div className="lp-phone-row"><span>Manajer</span><b>11% → 2 orang</b></div>
          </div>
          <div className="lp-mini-card">
            <div className="lp-mini-head"><span className="lp-ava g">RP</span><div><b>Check-in berhasil</b><small>Rezi Palifta · 07:58 · di radius kantor</small></div></div>
          </div>
        </div>
      </div>
    </section>

    <section className="lp-section" id="fitur">
      <div className="lp-card-shell lp-reveal">
        <h2>Fitur Lengkap untuk<br/>Operasional HR Modern</h2>
        <p className="lp-lead">Dari absensi di gerbang sampai slip gaji, semua modul saling terhubung —
          data kehadiran langsung mengalir ke rekap dan payroll.</p>
        <div className="lp-features">
          {FEATURES.map((f,i)=><article key={f.title} className={`lp-feature lp-reveal ${f.accent?'accent':''}`} style={{transitionDelay:`${i*70}ms`}}>
            <span className="lp-feature-icon">{f.icon}</span>
            <h3>{f.title}</h3><p>{f.desc}</p><span className="lp-feature-arrow">↗</span>
          </article>)}
        </div>
      </div>
    </section>

    <section className="lp-section center" id="payroll">
      <h2 className="lp-reveal">Dashboard HR yang<br/>Enak Dilihat, Cepat Dipakai</h2>
      <p className="lp-lead center lp-reveal">Satu layar untuk kehadiran, roster, dan penggajian.
        Ganti tab untuk melihat modulnya — atau langsung masuk demo-nya.</p>
      <div className="lp-tabs lp-reveal" role="tablist">
        {TABS.map(t=><button key={t.id} role="tab" aria-selected={tab===t.id}
          className={tab===t.id?'active':''} onClick={()=>setTab(t.id)}>{t.label}</button>)}
      </div>
      <div className="lp-dash" key={tab}>
        <div className="lp-dash-top">
          <span className="lp-brand small"><img src={logo} alt=""/><b>ZEETENDANCE</b></span>
          <span className="lp-dash-menu">Overview&nbsp;&nbsp;Team&nbsp;&nbsp;Attendance&nbsp;&nbsp;Payroll&nbsp;&nbsp;Reports</span>
          <span className="lp-dash-badge">DEMO</span>
        </div>
        {tab==='absensi'&&<div className="lp-dash-body">
          <div className="lp-dash-main">
            <h3>Kehadiran 7 Hari Terakhir</h3>
            <div className="lp-bars">{[17,16,17,0,18,18,17].map((v,i)=><div key={i} className="lp-bar-wrap">
              <b>{v||''}</b><i style={{height:`${Math.max(4,v/18*100)}%`}} className={i===6?'today':v===0?'off':''}/><span>{['Kam','Jum','Sab','Min','Sen','Sel','Rab'][i]}</span></div>)}</div>
          </div>
          <aside className="lp-dash-side">
            <h4>Attendance Hari Ini</h4>
            {[['RP','Rezi Palifta','Check-in 07:58','Hadir','ok'],['SW','Sari Wulandari','Check-in 08:02','Hadir','ok'],['DL','Dewi Lestari','Shift Siang 14:00','Terjadwal','wait'],['BS','Bambang Sutrisno','Check-in 08:21','Terlambat','late']].map(r=>
              <div className="lp-dash-row" key={r[1]}><span className="lp-ava p">{r[0]}</span><div><b>{r[1]}</b><small>{r[2]}</small></div><em className={r[4]}>{r[3]}</em></div>)}
          </aside>
        </div>}
        {tab==='payroll'&&<div className="lp-dash-body">
          <div className="lp-dash-main">
            <h3>Payroll Periode Ini <small>(dummy)</small></h3>
            <div className="lp-pay-rows">
              {[['Gaji pokok','Rp72.500.000'],['Tunjangan','Rp11.200.000'],['Upah lembur','Rp4.860.000'],['Potongan terlambat & alpha','−Rp1.150.000'],['BPJS & PPh 21','−Rp3.010.000']].map(r=>
                <div className="lp-phone-row big" key={r[0]}><span>{r[0]}</span><b>{r[1]}</b></div>)}
              <div className="lp-phone-row big total"><span>Total take home pay</span><b>Rp84.400.000</b></div>
            </div>
          </div>
          <aside className="lp-dash-side">
            <h4>Slip Gaji</h4>
            <div className="lp-slip"><b>Rezi Palifta</b><small>IT Inventory Staff · Periode Des 2026</small>
              <div className="lp-phone-row"><span>Take home pay</span><b>Rp5.842.000</b></div>
              <span className="lp-slip-tag">Dummy — bukan dokumen resmi</span></div>
            <button className="lp-btn primary full" onClick={()=>onDemo('hr')}>Buka Payroll di Demo</button>
          </aside>
        </div>}
        {tab==='roster'&&<div className="lp-dash-body">
          <div className="lp-dash-main">
            <h3>Roster Minggu Ini</h3>
            <div className="lp-roster">
              {[['Produksi Line 1','Pagi','Siang','Malam'],['Produksi Line 2','Siang','Malam','Pagi'],['Cutting','Office','Office','Office'],['QC','Pagi','Pagi','Siang'],['Gudang','Split','Split','Long']].map(r=>
                <div className="lp-roster-row" key={r[0]}><b>{r[0]}</b>{r.slice(1).map((s,i)=><span key={i} className={`lp-shift ${s.toLowerCase()}`}>{s}</span>)}</div>)}
            </div>
          </div>
          <aside className="lp-dash-side">
            <h4>Jenis Shift</h4>
            {[['Office','08:00–17:00'],['Pagi','06:00–14:00'],['Siang','14:00–22:00'],['Malam','22:00–06:00 · overnight'],['Split','06:00–10:00 + 15:00–19:00'],['Long','06:00–18:00']].map(r=>
              <div className="lp-phone-row" key={r[0]}><span>{r[0]}</span><b>{r[1]}</b></div>)}
          </aside>
        </div>}
      </div>
    </section>

    <section className="lp-section">
      <div className="lp-scale-head lp-reveal">
        <h2>Siap untuk Skala<br/>Pabrik &amp; Kantor</h2>
        <p className="lp-lead">Ratusan karyawan, banyak divisi, pola shift bergilir —
          Zeetendance menjaga jadwal, progres, dan persetujuan tetap rapi.</p>
      </div>
      <div className="lp-scale">
        <article className="lp-scale-card lp-reveal">
          <h3>Jadwal &amp; Pengajuan</h3>
          <div className="lp-sched"><b>Pengajuan Cuti — Sari W.</b><small>21–22 Des · menunggu approval</small></div>
          <div className="lp-sched"><b>Lembur Produksi Line 1</b><small>Sabtu · 4 jam · 12 orang</small></div>
          <div className="lp-sched"><b>Shift Malam QC</b><small>22:00–06:00 · overnight</small></div>
          <p>Atur jadwal berikutnya tanpa spreadsheet terpisah.</p>
        </article>
        <article className="lp-scale-card lp-reveal">
          <div className="lp-hours"><span>Total Jam Kerja Minggu Ini</span><b>35j 26m</b>
            <small>dari target 55 jam mingguan tim demo</small>
            <div className="lp-meter"><i style={{width:'64%'}}/></div></div>
          <h3>Lacak Progres Mingguan</h3>
          <p>Jam hadir, lembur, dan keterlambatan terpantau sebelum jadi masalah di akhir bulan.</p>
        </article>
        <article className="lp-scale-card lp-reveal">
          <div className="lp-engage"><b>4,87<small>/5</small></b><span className="lp-ava-stack"><i className="lp-ava p">SW</i><i className="lp-ava o">DL</i><i className="lp-ava g">RP</i></span></div>
          <div className="lp-engage-bars"><i style={{height:'55%'}}/><i style={{height:'72%'}}/><i style={{height:'92%'}}/></div>
          <h3>Engagement &amp; Kepuasan</h3>
          <p>Ringkasan suasana tim dari data kehadiran dan pengajuan.</p>
        </article>
      </div>
      <div className="lp-card-shell lp-activity lp-reveal">
        <div className="lp-activity-list">
          <h3>Aktivitas Tim</h3>
          {[['SW','Sari Wulandari mengajukan cuti tahunan','Hari ini · 09:12'],['BS','Bambang S. menyetujui lembur Line 1','Hari ini · 08:40'],['RP','Rezi Palifta check-in di radius kantor','Hari ini · 07:58']].map(r=>
            <div className="lp-dash-row" key={r[1]}><span className="lp-ava p">{r[0]}</span><div><b>{r[1]}</b><small>{r[2]}</small></div><em className="ok">✓</em></div>)}
        </div>
        <div className="lp-activity-copy">
          <h3>Lacak &amp; Kelola Aktivitas Tim</h3>
          <p>Pengajuan, persetujuan, dan kehadiran tercatat dalam satu log yang bisa diaudit HR.</p>
          <ul><li>Approval pengajuan satu klik</li><li>Notifikasi status ke karyawan</li><li>Riwayat lengkap per karyawan</li></ul>
        </div>
      </div>
    </section>

    <section className="lp-section center" id="faq">
      <h2 className="lp-reveal">Pertanyaan yang<br/>Sering Ditanyakan</h2>
      <p className="lp-lead center lp-reveal">Tentang demo Zeetendance dan versi custom untuk perusahaanmu.</p>
      <div className="lp-faq lp-reveal">
        {FAQS.map((f,i)=><div key={f.q} className={`lp-faq-item ${faq===i?'open':''}`}>
          <button onClick={()=>setFaq(faq===i?-1:i)} aria-expanded={faq===i}>{f.q}<span>{faq===i?'⌃':'⌄'}</span></button>
          <div className="lp-faq-body"><p>{f.a}</p></div>
        </div>)}
      </div>
    </section>

    <section className="lp-cta lp-reveal">
      <div>
        <h2>Coba Zeetendance<br/>di HP Kamu Sekarang</h2>
        <p>Masuk demo sebagai HR atau karyawan, absen GPS + selfie, setujui cuti,
          lalu lihat slip gajinya. Semua data dummy, tanpa daftar.</p>
        <div className="lp-hero-cta left">
          <button className="lp-btn dark big" onClick={()=>onDemo('hr')}>Coba Demo</button>
          <a className="lp-btn light big" href={WA} target="_blank" rel="noreferrer">Tanya via WhatsApp</a>
        </div>
        <small>Custom mulai dari Rp10 jutaan · Semarang / remote</small>
      </div>
      <div className="lp-cta-phone" aria-hidden="true">
        <div className="lp-phone small"><div className="lp-phone-notch"/><div className="lp-phone-screen">
          <div className="lp-phone-top"><span>9:41</span><span className="lp-phone-brand"><img src={logo} alt=""/>ZEETENDANCE</span><span>◔</span></div>
          <h3>Overview</h3>
          <div className="lp-phone-grid">
            <div><b>18</b><span>Karyawan</span></div><div><b>Rp86,4 jt</b><span>Payroll</span></div>
            <div><b>17</b><span>Hadir</span></div><div><b>2</b><span>Pengajuan</span></div>
          </div>
          <div className="lp-segbar big"><i className="a"/><i className="b"/><i className="c"/></div>
        </div></div>
      </div>
    </section>

    <footer className="lp-footer">
      <div className="lp-footer-top">
        <div>
          <h2>Siap Bikin Tim<br/>Lebih Rapi?</h2>
          <a className="lp-footer-msg" href={WA} target="_blank" rel="noreferrer">Kirim pesan <span>→</span></a>
        </div>
        <div className="lp-footer-col"><h4>LOKASI</h4><p>Semarang, Indonesia<br/>Remote untuk seluruh Indonesia</p>
          <h4>EMAIL</h4><p><a href="mailto:reziipn@gmail.com">reziipn@gmail.com</a></p></div>
        <div className="lp-footer-col"><h4>DEMO</h4>
          <p><button onClick={()=>onDemo('hr')}>Masuk sebagai HR</button><br/>
          <button onClick={()=>onDemo('karyawan')}>Masuk sebagai Karyawan</button><br/>
          <button onClick={()=>onDemo()}>Login</button></p>
          <h4>JAM KERJA</h4><p>Sen–Sab · 08:00–17:00 WIB</p></div>
      </div>
      <div className="lp-footer-links">
        <div><h4>MODUL</h4><a href="#fitur" onClick={e=>goNav(e,'fitur')}>Absensi GPS + Selfie</a><a href="#fitur" onClick={e=>goNav(e,'fitur')}>Shift Kompleks</a><a href="#payroll" onClick={e=>goNav(e,'payroll')}>Payroll</a><a href="#fitur" onClick={e=>goNav(e,'fitur')}>Vacation Planner</a></div>
        <div><h4>HR</h4><a href="#overview" onClick={e=>goNav(e,'overview')}>Overview</a><a href="#payroll" onClick={e=>goNav(e,'payroll')}>Dashboard</a><a href="#faq" onClick={e=>goNav(e,'faq')}>FAQ</a></div>
        <div><h4>PORTFOLIO</h4><a href="https://rezipn.github.io/porto-rezi-ms/" target="_blank" rel="noreferrer">Portfolio Rezi</a>
          <a href="https://rezipn.github.io/zeerp-showcase/" target="_blank" rel="noreferrer">zeerp Showcase</a></div>
        <div><h4>SOSIAL</h4><a href="https://www.linkedin.com/in/reziipn" target="_blank" rel="noreferrer">LinkedIn</a>
          <a href="https://github.com/rezipn" target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://instagram.com/reziipn" target="_blank" rel="noreferrer">Instagram</a></div>
      </div>
      <div className="lp-footer-bottom">
        <span>© 2026 Zeetendance — demo portfolio oleh Rezi Palifta Nadaredo. Data dummy.</span>
        <span>HR · Absensi · Payroll</span>
      </div>
    </footer>
  </div>;
}
