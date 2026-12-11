import {useEffect, useRef, useState} from 'react';

// Titik kantor contoh (Semarang) — ganti sesuai lokasi perusahaan
const KANTOR = {lat: -6.9667, lng: 110.4167, radius: 5000}; // radius meter (demo longgar)
interface Absen {tanggal: string; masuk?: string; pulang?: string; lat?: number; lng?: number; foto?: string; status: string;}
const dummyHR = [
  {nama: 'Budi Santoso', divisi: 'Produksi', masuk: '07.52', pulang: '17.03', status: 'Hadir'},
  {nama: 'Sari Wulandari', divisi: 'QC', masuk: '08.11', pulang: '—', status: 'Telat'},
  {nama: 'Andi Pratama', divisi: 'Gudang', masuk: '—', pulang: '—', status: 'Izin'},
  {nama: 'Dewi Lestari', divisi: 'Merchandiser', masuk: '07.45', pulang: '17.01', status: 'Hadir'},
];
function jarak(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000, dLat = (lat2 - lat1) * Math.PI / 180, dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
const AKUN = [
  {email: 'rezi@zeetendance.id', password: 'rezi123', nama: 'Rezi', divisi: 'IT', role: 'karyawan'},
  {email: 'hr@zeetendance.id', password: 'hr123', nama: 'HRD', divisi: 'HR', role: 'hr'},
];
export default function App() {
  const [tab, setTab] = useState<'beranda' | 'pegawai' | 'inbox' | 'akun' | 'absen' | 'kalender' | 'hr'>('beranda');
  const [user, setUser] = useState<any>(() => JSON.parse(localStorage.getItem('zeetendance-user') || 'null'));
  const [email, setEmail] = useState('rezi@zeetendance.id');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [sheet, setSheet] = useState(false);
  const [cari, setCari] = useState('');
  const [lihatPw, setLihatPw] = useState(false);
  const [formJenis, setFormJenis] = useState<string | null>(null);
const [pengajuan, setPengajuan] = useState<any[]>(() => JSON.parse(localStorage.getItem('zeetendance-pengajuan') || '[]'));
const [form, setForm] = useState({mulai: '', selesai: '', alasan: '', nominal: ''});
const simpanPengajuan = () => {
  const item = {id: Date.now(), jenis: formJenis, ...form, status: 'Menunggu', nama: user?.nama || 'Rezi', tanggal: new Date().toLocaleDateString('id-ID')};
  const next = [item, ...pengajuan];
  setPengajuan(next);
  localStorage.setItem('zeetendance-pengajuan', JSON.stringify(next));
  setFormJenis(null);
  setForm({mulai: '', selesai: '', alasan: '', nominal: ''});
  alert('Pengajuan ' + formJenis + ' terkirim, menunggu persetujuan HR');
};
const putuskan = (id: number, status: string) => {
  const next = pengajuan.map((x) => x.id === id ? {...x, status} : x);
  setPengajuan(next);
  localStorage.setItem('zeetendance-pengajuan', JSON.stringify(next));
};
  const login = () => {
    const akun = AKUN.find((a) => a.email === email.trim().toLowerCase() && a.password === password);
    if (!akun) {setLoginError('Email atau password salah'); return;}
    localStorage.setItem('zeetendance-user', JSON.stringify(akun));
    setUser(akun); setTab(akun.role === 'hr' ? 'hr' : 'beranda');
  };
  const logout = () => {localStorage.removeItem('zeetendance-user'); setUser(null); setPassword('');};
  const [now, setNow] = useState(new Date());
  const [pos, setPos] = useState<{lat: number; lng: number} | null>(null);
  const [gpsMsg, setGpsMsg] = useState('Mencari lokasi…');
  const [kamera, setKamera] = useState(false);
  const [jenis, setJenis] = useState<'masuk' | 'pulang'>('masuk');
  const [data, setData] = useState<Absen[]>(() => JSON.parse(localStorage.getItem('zeetendance') || '[]'));
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  useEffect(() => {const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t);}, []);
  useEffect(() => {
    navigator.geolocation?.watchPosition(
      (p) => {setPos({lat: p.coords.latitude, lng: p.coords.longitude}); setGpsMsg('Lokasi terdeteksi');},
      () => setGpsMsg('GPS tidak aktif / izin ditolak'),
      {enableHighAccuracy: true});
  }, []);
  const dist = pos ? Math.round(jarak(pos.lat, pos.lng, KANTOR.lat, KANTOR.lng)) : null;
  const diArea = dist !== null && dist <= KANTOR.radius;
  const hariIni = data.find((d) => d.tanggal === now.toLocaleDateString('id-ID'));
  const mulaiAbsen = async (j: 'masuk' | 'pulang') => {
    setJenis(j);
    try {
      const s = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'user'}});
      streamRef.current = s; setKamera(true);
      setTimeout(() => {if (videoRef.current) videoRef.current.srcObject = s;}, 60);
    } catch {simpan(j);}
  };
  const simpan = (j: 'masuk' | 'pulang', foto?: string) => {
    const jam = now.toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'}).replace(':', '.');
    const tgl = now.toLocaleDateString('id-ID');
    const telat = j === 'masuk' && (now.getHours() > 8 || (now.getHours() === 8 && now.getMinutes() > 0));
    setData((prev) => {
      const lain = prev.filter((d) => d.tanggal !== tgl);
      const cur = prev.find((d) => d.tanggal === tgl) || {tanggal: tgl, status: 'Hadir'};
      const next = [...lain, {...cur, [j]: jam, lat: pos?.lat, lng: pos?.lng, foto, status: telat ? 'Telat' : cur.status}];
      localStorage.setItem('zeetendance', JSON.stringify(next));
      return next;
    });
    streamRef.current?.getTracks().forEach((t) => t.stop()); setKamera(false);
    alert(`Absen ${j} tercatat ${jam}`);
  };
  const jepret = () => {
    const v = videoRef.current; if (!v) return simpan(jenis);
    const c = document.createElement('canvas'); c.width = 240; c.height = 320;
    c.getContext('2d')?.drawImage(v, 0, 0, 240, 320);
    simpan(jenis, c.toDataURL('image/jpeg', .6));
  };
  if (!user) return (
    <main className="phone loginPage">
      <div className="blob b1" /><div className="blob b2" /><div className="blob b3" />
      <section className="loginCard">
        <img src={import.meta.env.BASE_URL + 'logo.svg'} alt="Zeetendance" className="loginLogoImg" />
        <h1 style={{margin: '18px 0 4px', fontSize: 32}}>Selamat Datang</h1>
        <p style={{color: '#64748b', marginTop: 0}}>Masuk untuk mencatat kehadiranmu</p>
        <label>Email</label>
        <div className="inputIcon"><span>✉️</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@perusahaan.id" />
        </div>
        <label>Password</label>
        <div className="inputIcon"><span>🔒</span>
          <input type={lihatPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••••"
            onKeyDown={(e) => e.key === 'Enter' && login()} />
          <button type="button" className="eyeBtn" onClick={() => setLihatPw(!lihatPw)}>{lihatPw ? '🙈' : '👁️'}</button>
        </div>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '4px 0 18px'}}>
          <label style={{display: 'flex', gap: 8, alignItems: 'center'}}><input type="checkbox" defaultChecked style={{width: 'auto', margin: 0}} /> Ingat saya</label>
          <span style={{color: '#3628A0', fontWeight: 600, cursor: 'pointer'}} onClick={() => alert('Hubungi HR untuk reset password')}>Lupa password?</span>
        </div>
        {loginError && <p><span className="badge bad">{loginError}</span></p>}
        <button className="bigbtn" onClick={login}>Masuk</button>
        <div className="orRow"><span />atau<span /></div>
        <div style={{display: 'flex', justifyContent: 'center', gap: 34, fontSize: 26}}>
          <span title="Apple">🍎</span><span title="Facebook" style={{color: '#1877f2', fontWeight: 900}}>f</span><span title="Google" style={{fontWeight: 900}}><span style={{color: '#4285f4'}}>G</span></span>
        </div>
        <p style={{color: '#64748b', fontSize: 13, lineHeight: 1.7, textAlign: 'center'}}>
          Belum punya akun? <span style={{color: '#3628A0', fontWeight: 700}}>Daftar</span><br />
          Demo karyawan: rezi@zeetendance.id / rezi123<br />
          Demo HR: hr@zeetendance.id / hr123
        </p>
      </section>
    </main>
  );
  return (
    <main className="phone"><div className="blob b1" /><div className="blob b2" /><div className="blob b3" />
      <div className="topbar">
        <div style={{display: 'flex', gap: 12, alignItems: 'center'}}>
          <div className="avatar">{user.nama[0]}</div>
          <div><small>Selamat datang kembali</small><br /><strong>{user.nama} • {user.divisi}</strong></div>
        </div>
        <button className="iconbtn" onClick={logout} title="Keluar">🔔</button>
      </div>
      {tab === 'beranda' && (<>
        <section className="shiftCard">
          <div className="shiftHead">Jadwal shift untuk {now.toLocaleDateString('id-ID', {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'})}</div>
          <div style={{textAlign: 'center', padding: '18px 18px 6px'}}>
            <strong style={{fontSize: 20}}>HO</strong>
            <p style={{fontSize: 18, margin: '6px 0 16px'}}>08:00 - 17:00</p>
            <div className="clockBtns">
              <button onClick={() => setTab('absen')}>➡️ Clock in</button>
              <button onClick={() => setTab('absen')}>⬅️ Clock out</button>
            </div>
            <p style={{color: '#475569'}}>{hariIni?.masuk ? `Anda telah berhasil clock in pada pukul ${hariIni.masuk}` : 'Anda belum clock in hari ini'}</p>
          </div>
        </section>
        <div className="menuGrid">
          {[['🧾', 'Reimbursement'], ['🕐', 'Cuti'], ['📍', 'Presensi Online'], ['⏰', 'Lembur'], ['🗓️', 'Daftar Kehadiran'], ['💰', 'Slip Gaji'], ['📅', 'Kalender'], ['▦', 'Semua Aplikasi']].map(([ic, label]) => (
            <div className="menuItem" key={label} onClick={() => {
              if (label === 'Presensi Online') setTab('absen');
              else if (label === 'Daftar Kehadiran' || label === 'Kalender') setTab('kalender');
              else if (label === 'Semua Aplikasi') {if (user.role === 'hr') setTab('hr'); else setSheet(true);}
              else if (['Reimbursement', 'Cuti', 'Lembur'].includes(label)) setFormJenis(label);
else alert(label + ' — menyusul');
            }}>
              <div className="menuIc">{ic}</div><small>{label}</small>
            </div>
          ))}
        </div>
        <section className="card" style={{background: 'linear-gradient(120deg,#b91c1c,#dc2626)', color: '#fff'}}>
          <strong>Makin flexible! Kini pengajuan dapat dilakukan di Zeetendance</strong>
          <p><span className="badge" style={{background: '#f59e0b', color: '#fff'}}>Coba sekarang</span></p>
        </section>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <h3>Pengumuman</h3><span style={{color: '#3628A0', fontWeight: 700}}>Lihat semua</span>
        </div>
        <section className="card" style={{textAlign: 'center'}}>
          <div style={{fontSize: 54}}>🗒️</div>
          <strong>Belum ada pengumuman</strong>
          <p style={{color: '#64748b'}}>Pengumuman perusahaan akan muncul di sini</p>
        </section>
      </>)}
      {tab === 'absen' && (<>
        <div className="map" style={{marginTop: 18}}><div className="pin" /></div>
        <section className="card" style={{marginTop: -34, position: 'relative'}}>
          <div className="clock">{now.toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit', second: '2-digit'})}</div>
          <div className="date">{now.toLocaleDateString('id-ID', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'})}</div>
          <p style={{textAlign: 'center'}}>
            {dist === null
              ? <span className="badge warn">📍 {gpsMsg}</span>
              : diArea
                ? <span className="badge ok">✓ Di dalam area kantor ({dist} m)</span>
                : <span className="badge bad">✕ Di luar area kantor ({dist} m)</span>}
          </p>
          {hariIni?.masuk && <p style={{textAlign: 'center'}}>Masuk <strong>{hariIni.masuk}</strong>{hariIni.pulang && <> • Pulang <strong>{hariIni.pulang}</strong></>}</p>}
        </section>
        {kamera ? (
          <section className="card">
            <video ref={videoRef} autoPlay playsInline muted />
            <button className="bigbtn" style={{marginTop: 14}} onClick={jepret}>📸 Jepret & Absen {jenis}</button>
          </section>
        ) : !hariIni?.masuk ? (
          <button className="bigbtn" disabled={!diArea} onClick={() => mulaiAbsen('masuk')}>Absen Masuk</button>
        ) : !hariIni?.pulang ? (
          <button className="bigbtn out" disabled={!diArea} onClick={() => mulaiAbsen('pulang')}>Absen Pulang</button>
        ) : (
          <section className="card" style={{textAlign: 'center'}}><strong>✅ Absensi hari ini lengkap.</strong><br />Sampai jumpa besok!</section>
        )}
        <section className="card">
          <strong>Jadwal hari ini</strong>
          <div className="row"><span>Shift pagi</span><span>08.00 – 17.00</span></div>
          <div className="row"><span>Status</span><span className={`badge ${hariIni ? (hariIni.status === 'Telat' ? 'warn' : 'ok') : 'bad'}`}>{hariIni?.status || 'Belum absen'}</span></div>
        </section>
      </>)}
      {tab === 'kalender' && (
        <section className="card">
          <h3>Kalender Kehadiran — {now.toLocaleDateString('id-ID', {month: 'long', year: 'numeric'})}</h3>
          <div className="cal">
            {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => <div className="head" key={d}>{d}</div>)}
            {Array.from({length: new Date(now.getFullYear(), now.getMonth(), 1).getDay()}).map((_, i) => <div key={'x' + i} style={{background: 'transparent'}} />)}
            {Array.from({length: new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()}, (_, i) => i + 1).map((tgl) => {
              const rec = data.find((d) => d.tanggal === new Date(now.getFullYear(), now.getMonth(), tgl).toLocaleDateString('id-ID'));
              return <div key={tgl} className={tgl === now.getDate() ? 'today' : rec ? (rec.status === 'Telat' ? 'telat' : 'hadir') : ''}>{tgl}</div>;
            })}
          </div>
          <p><span className="badge ok">Hadir</span> <span className="badge warn">Telat</span> <span className="badge" style={{background: '#3628A0', color: '#fff'}}>Hari ini</span></p>
          <h3>Riwayat</h3>
          {data.length === 0 && <p>Belum ada data. Absen dulu di tab Absen.</p>}
          {[...data].reverse().map((d) => (
            <div className="row" key={d.tanggal}>
              {d.foto && <img src={d.foto} alt="" style={{width: 42, height: 54, objectFit: 'cover', borderRadius: 10}} />}
              <span>{d.tanggal}<br /><small>Masuk {d.masuk || '—'} • Pulang {d.pulang || '—'}</small></span>
              <span className={`badge ${d.status === 'Telat' ? 'warn' : 'ok'}`}>{d.status}</span>
            </div>
          ))}
        </section>
      )}
      {tab === 'hr' && (
        <section className="card">
          <h3>Dashboard HR — Hari Ini</h3>
          <div className="row"><span>Hadir</span><strong>{dummyHR.filter((d) => d.status === 'Hadir').length + (hariIni ? 1 : 0)}</strong></div>
          <div className="row"><span>Telat</span><strong>{dummyHR.filter((d) => d.status === 'Telat').length}</strong></div>
          <div className="row"><span>Izin</span><strong>{dummyHR.filter((d) => d.status === 'Izin').length}</strong></div>
          <table><thead><tr><th>Nama</th><th>Masuk</th><th>Pulang</th><th>Status</th></tr></thead>
            <tbody>
              {hariIni && <tr><td>Rezi (IT)</td><td>{hariIni.masuk || '—'}</td><td>{hariIni.pulang || '—'}</td><td>{hariIni.status}</td></tr>}
              {dummyHR.map((d) => <tr key={d.nama}><td>{d.nama}<br /><small>{d.divisi}</small></td><td>{d.masuk}</td><td>{d.pulang}</td><td>{d.status}</td></tr>)}
            </tbody></table>
          <button className="bigbtn" style={{marginTop: 16}} onClick={() => alert('Export Excel: menyusul saat backend Supabase tersambung')}>Export Rekap Excel</button>
        </section>
      )}
      {tab === 'hr' && (<>
  <h2>Dashboard HR</h2>
  <div className="statGrid">
    <div className="stat"><strong>{dummyHR.filter((d) => d.status === 'Hadir').length + (hariIni ? 1 : 0)}</strong><small>Hadir hari ini</small></div>
    <div className="stat"><strong>{dummyHR.filter((d) => d.status === 'Telat').length}</strong><small>Telat</small></div>
    <div className="stat"><strong>{dummyHR.filter((d) => d.status === 'Izin').length}</strong><small>Izin / cuti</small></div>
    <div className="stat"><strong>{pengajuan.filter((x) => x.status === 'Menunggu').length}</strong><small>Pengajuan menunggu</small></div>
  </div>
  <section className="card">
    <strong>Kehadiran 7 hari terakhir</strong>
    <div className="bars">
      {[82, 88, 79, 92, 95, 64, 90].map((v, i) => (
        <div className="barWrap" key={i}>
          <div className="bar" style={{height: v + '%', animationDelay: (i * .18) + 's'}} />
          <small>{['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'][i]}</small>
        </div>
      ))}
    </div>
  </section>
  <section className="card">
    <strong>Rekap hari ini</strong>
    <table><thead><tr><th>Nama</th><th>Masuk</th><th>Pulang</th><th>Status</th></tr></thead>
      <tbody>
        {hariIni && <tr><td>Rezi (IT)</td><td>{hariIni.masuk || '—'}</td><td>{hariIni.pulang || '—'}</td><td>{hariIni.status}</td></tr>}
        {dummyHR.map((d) => <tr key={d.nama}><td>{d.nama}<br /><small>{d.divisi}</small></td><td>{d.masuk}</td><td>{d.pulang}</td><td>{d.status}</td></tr>)}
      </tbody></table>
    <button className="bigbtn" style={{marginTop: 16}} onClick={() => {
      const rows = [['Nama', 'Divisi', 'Masuk', 'Pulang', 'Status'], ...dummyHR.map((d) => [d.nama, d.divisi, d.masuk, d.pulang, d.status])];
      const csv = rows.map((r) => r.join(';')).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv'}));
      a.download = 'rekap-kehadiran.csv'; a.click();
    }}>Export Rekap CSV</button>
  </section>
</>)}
      {tab === 'pegawai' && (<>
        <h2 style={{textAlign: 'center'}}>Pegawai <span style={{color: '#64748b'}}>375</span></h2>
        <input placeholder="🔍 Cari karyawan" value={cari} onChange={(e) => setCari(e.target.value)} />
        <section className="card">
          <strong>Tidak Hadir Hari ini</strong>
          <div style={{display: 'flex', gap: 22, marginTop: 14}}>
            {['Budi Santoso', 'Sari Wulandari'].map((n) => (
              <div key={n} style={{textAlign: 'center'}}><div className="avatar" style={{margin: '0 auto', background: '#cbd5e1', color: '#475569'}}>{n[0]}</div><small>{n}</small></div>
            ))}
          </div>
        </section>
        <section className="card">
          {dummyHR.concat([{nama: 'Rezi Palifta Nadaredo', divisi: 'IT', masuk: '', pulang: '', status: ''}])
            .filter((d) => d.nama.toLowerCase().includes(cari.toLowerCase()))
            .map((d) => (
              <div className="row" key={d.nama}>
                <span style={{display: 'flex', gap: 12, alignItems: 'center'}}>
                  <span className="avatar" style={{width: 44, height: 44, fontSize: 16}}>{d.nama.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
                  <span>{d.nama}<br /><small>{d.divisi}</small></span>
                </span>
                <span>📞 ✉️ 💬</span>
              </div>
            ))}
        </section>
      </>)}
      {tab === 'inbox' && (<>
        <h2>Inbox</h2>
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', textAlign: 'center', fontWeight: 700}}>
          <div style={{color: '#3628A0', borderBottom: '3px solid #3628A0', padding: 12}}>Notifikasi</div>
          <div style={{color: '#64748b', padding: 12}}>Perlu Persetujuan</div>
        </div>
        <section className="card" style={{background: '#eef2ff'}}>
          <strong>ℹ️ Ketersediaan data</strong>
          <p style={{color: '#475569'}}>Data kehadiran dapat diakses dari 2 tahun terakhir.</p>
        </section>
        <section className="card">
  <strong>{user.role === 'hr' ? 'Pengajuan masuk' : 'Pengajuan saya'}</strong>
  {pengajuan.length === 0 && <p style={{color: '#64748b'}}>Belum ada pengajuan. Buat lewat tombol Pengajuan di bawah.</p>}
  {pengajuan.map((x) => (
    <div className="row" key={x.id}>
      <span><strong>{x.jenis}</strong> — {x.nama}<br />
        <small>{x.tanggal}{x.mulai ? ` • ${x.mulai}` : ''}{x.selesai ? ` s/d ${x.selesai}` : ''}{x.nominal ? ` • ${x.jenis === 'Lembur' ? x.nominal + ' jam' : 'Rp' + Number(x.nominal).toLocaleString('id-ID')}` : ''}<br />{x.alasan}</small>
      </span>
      {user.role === 'hr' && x.status === 'Menunggu' ? (
        <span style={{display: 'flex', gap: 8}}>
          <button className="badge ok" style={{border: 0, cursor: 'pointer'}} onClick={() => putuskan(x.id, 'Disetujui')}>Setujui</button>
          <button className="badge bad" style={{border: 0, cursor: 'pointer'}} onClick={() => putuskan(x.id, 'Ditolak')}>Tolak</button>
        </span>
      ) : (
        <span className={`badge ${x.status === 'Disetujui' ? 'ok' : x.status === 'Ditolak' ? 'bad' : 'warn'}`}>{x.status}</span>
      )}
    </div>
  ))}
</section>
      </>)}
      {tab === 'akun' && (<>
        <h2 style={{marginBottom: 4}}>{user.nama}</h2>
        <p style={{color: '#64748b', marginTop: 0}}>{user.divisi}<br />PT Contoh Sejahtera</p>
        <section className="card">
          <h3>Info saya</h3>
          {['👤 Info personal', '💼 Info pekerjaan', '🚩 Info kontak darurat', '👨‍👩‍👧 Info keluarga', '🎓 Pendidikan & Pengalaman', '💰 Info payroll', '📁 File saya', '⚠️ Peringatan'].map((m) => (
            <div className="row" key={m}><span>{m}</span><span>›</span></div>
          ))}
        </section>
        <section className="card">
          <h3>Pengaturan</h3>
          <div className="row"><span>🔒 Ubah kata sandi</span><span>›</span></div>
          <div className="row"><span>🔢 PIN</span><span><small>Tidak aktif</small> ›</span></div>
          <div className="row"><span>🕐 Pengingat clock in/out</span><span>›</span></div>
          <div className="row"><span>🌐 Bahasa</span><span><small>Indonesia</small> ›</span></div>
        </section>
        <section className="card">
          <h3>Lainnya</h3>
          <div className="row"><span>🛡️ Keamanan & Privasi</span><span>›</span></div>
          <div className="row" style={{cursor: 'pointer', color: '#991b1b', fontWeight: 700}} onClick={logout}><span>🚪 Keluar</span><span>›</span></div>
        </section>
        <p style={{textAlign: 'center', color: '#3628A0'}}>Zeetendance versi 0.1.0</p>
      </>)}
      {formJenis && (
  <div className="sheetWrap" onClick={() => setFormJenis(null)}>
    <div className="sheet" onClick={(e) => e.stopPropagation()}>
      <div className="sheetHandle" />
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <h3 style={{margin: 0}}>Pengajuan {formJenis}</h3>
        <button className="iconbtn" onClick={() => setFormJenis(null)}>✕</button>
      </div>
      {(formJenis === 'Cuti' || formJenis === 'Perubahan shift') && (<>
        <label>Tanggal mulai</label>
        <input type="date" value={form.mulai} onChange={(e) => setForm({...form, mulai: e.target.value})} />
        <label>Tanggal selesai</label>
        <input type="date" value={form.selesai} onChange={(e) => setForm({...form, selesai: e.target.value})} />
      </>)}
      {formJenis === 'Lembur' && (<>
        <label>Tanggal lembur</label>
        <input type="date" value={form.mulai} onChange={(e) => setForm({...form, mulai: e.target.value})} />
        <label>Durasi (jam)</label>
        <input type="number" min="1" value={form.nominal} onChange={(e) => setForm({...form, nominal: e.target.value})} placeholder="2" />
      </>)}
      {formJenis === 'Reimbursement' && (<>
        <label>Nominal (Rp)</label>
        <input type="number" min="0" value={form.nominal} onChange={(e) => setForm({...form, nominal: e.target.value})} placeholder="150000" />
      </>)}
      <label>Alasan / keterangan</label>
      <input value={form.alasan} onChange={(e) => setForm({...form, alasan: e.target.value})} placeholder="Tulis keterangan…" />
      <button className="bigbtn" disabled={!form.alasan} onClick={simpanPengajuan}>Kirim Pengajuan</button>
    </div>
  </div>
)}
      <nav className="nav">
        <button className={tab === 'beranda' ? 'active' : ''} onClick={() => setTab('beranda')}>🏠<br />Beranda</button>
        <button className={tab === 'pegawai' ? 'active' : ''} onClick={() => setTab('pegawai')}>👥<br />Pegawai</button>
        <button onClick={() => setSheet(true)}>➕<br />Pengajuan</button>
        <button className={tab === 'inbox' ? 'active' : ''} onClick={() => setTab('inbox')}>🔔<br />Inbox</button>
        <button className={tab === 'akun' ? 'active' : ''} onClick={() => setTab('akun')}>👤<br />Akun</button>
      </nav>
      {sheet && (
        <div className="sheetWrap" onClick={() => setSheet(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheetHandle" />
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <h3 style={{margin: 0}}>Ajukan untuk</h3>
              <button className="iconbtn" onClick={() => setSheet(false)}>✕</button>
            </div>
            {['🧾 Reimbursement', '🕐 Cuti', '📍 Absensi', '💼 Perubahan shift', '⏰ Lembur', '🪪 Perubahan data'].map((m) => (
  <div className="row" key={m} style={{cursor: 'pointer'}} onClick={() => {
    setSheet(false);
    const j = m.split(' ').slice(1).join(' ');
    if (j === 'Absensi') setTab('absen'); else setFormJenis(j);
  }}>
    <span>{m}</span><span>›</span>
  </div>
))}
          </div>
        </div>
      )}
    </main>
  );
}
