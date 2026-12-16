export type Role = 'Admin' | 'HR' | 'Atasan' | 'Karyawan';
export type ShiftId = 'office' | 'pagi' | 'siang' | 'malam' | 'split' | 'long' | 'libur';
export type ReqType = 'Izin' | 'Sakit' | 'Cuti' | 'Lembur';
export type ReqStatus = 'Menunggu' | 'Disetujui' | 'Ditolak';

export interface Employee {
  id: string; nik: string; nama: string; email: string; role: Role;
  divisi: string; jabatan: string; kontrak: 'PKWTT' | 'PKWT' | 'Magang';
  masuk: string; status: 'Aktif' | 'Cuti' | 'Nonaktif';
  gajiPokok: number; tunjJabatan: number; tunjTransport: number; tunjMakan: number;
  shift: ShiftId; atasan: string;
}
export interface Attendance {
  id: string; empId: string; tanggal: string; shift: ShiftId;
  masuk?: string; pulang?: string; status: 'Hadir' | 'Terlambat' | 'Izin' | 'Sakit' | 'Cuti' | 'Alpha' | 'Libur';
  lat?: number; lng?: number; jarak?: number; foto?: string; lemburJam: number; catatan?: string;
}
export interface RequestItem {
  id: string; empId: string; jenis: ReqType; mulai: string; selesai: string;
  alasan: string; status: ReqStatus; dibuat: string; approver?: string; jamLembur?: number;
}
export interface ShiftDef {
  id: ShiftId; nama: string; jam: string; mulai: string; selesai: string;
  toleransi: number; istirahat: string; overnight?: boolean; warna: string; ket: string;
}
export const SHIFTS: ShiftDef[] = [
  {id:'office',nama:'Office',jam:'08.00–17.00',mulai:'08:00',selesai:'17:00',toleransi:10,istirahat:'12.00–13.00',warna:'#3628A0',ket:'Jam kerja kantor reguler'},
  {id:'pagi',nama:'Shift Pagi',jam:'07.00–15.00',mulai:'07:00',selesai:'15:00',toleransi:10,istirahat:'11.30–12.00',warna:'#06D1D4',ket:'Produksi pagi'},
  {id:'siang',nama:'Shift Siang',jam:'15.00–23.00',mulai:'15:00',selesai:'23:00',toleransi:10,istirahat:'18.00–18.30',warna:'#F59E0B',ket:'Produksi siang'},
  {id:'malam',nama:'Shift Malam',jam:'23.00–07.00',mulai:'23:00',selesai:'07:00',toleransi:10,istirahat:'02.00–02.30',overnight:true,warna:'#1E1B4B',ket:'Overnight, lintas hari'},
  {id:'split',nama:'Split Shift',jam:'07.00–11.00 + 16.00–20.00',mulai:'07:00',selesai:'20:00',toleransi:10,istirahat:'11.00–16.00',warna:'#EC4899',ket:'Dua sesi dalam sehari'},
  {id:'long',nama:'Long Shift',jam:'07.00–19.00',mulai:'07:00',selesai:'19:00',toleransi:15,istirahat:'12.00–13.00',warna:'#7C3AED',ket:'12 jam, lembur terhitung'},
  {id:'libur',nama:'Libur / Off',jam:'—',mulai:'00:00',selesai:'00:00',toleransi:0,istirahat:'—',warna:'#94A3B8',ket:'Hari libur roster'},
];
export const shiftOf = (id: ShiftId) => SHIFTS.find(s => s.id === id) || SHIFTS[0];
export const DIVISI = ['Produksi','Cutting','QC','Gudang','HR & GA','Finance','Exim','Merchandising','IT'];
export const KANTOR = {nama:'Kantor & Pabrik — Semarang (demo)', lat:-6.9667, lng:110.4167, radius:500};

const E = (id:string,nik:string,nama:string,email:string,role:Role,divisi:string,jabatan:string,kontrak:Employee['kontrak'],masuk:string,gajiPokok:number,shift:ShiftId,atasan:string):Employee=>({
  id,nik,nama,email,role,divisi,jabatan,kontrak,masuk,status:'Aktif',gajiPokok,
  tunjJabatan: Math.round(gajiPokok*0.12/1000)*1000, tunjTransport:500000, tunjMakan:600000, shift, atasan,
});
export const SEED_EMPLOYEES: Employee[] = [
  E('e01','ZT-001','Rezi Palifta','rezi@zeetendance.id','Karyawan','IT','IT Inventory Staff','PKWTT','2026-05-04',5000000,'office','Sari Wulandari'),
  E('e02','ZT-002','Sari Wulandari','hr@zeetendance.id','HR','HR & GA','HR Manager','PKWTT','2023-02-01',8500000,'office','Direksi'),
  E('e03','ZT-003','Bambang Sutrisno','atasan@zeetendance.id','Atasan','Produksi','Kepala Produksi','PKWTT','2022-08-15',9000000,'pagi','Direksi'),
  E('e04','ZT-004','Admin Zeetendance','admin@zeetendance.id','Admin','IT','System Administrator','PKWTT','2024-01-08',7000000,'office','Direksi'),
  E('e05','ZT-005','Dewi Lestari','dewi@demo.id','Karyawan','Produksi','Operator Sewing Line 1','PKWT','2025-03-03',3400000,'pagi','Bambang Sutrisno'),
  E('e06','ZT-006','Agus Prasetyo','agus@demo.id','Karyawan','Produksi','Operator Sewing Line 2','PKWT','2025-03-03',3400000,'siang','Bambang Sutrisno'),
  E('e07','ZT-007','Rina Amelia','rina@demo.id','Karyawan','Produksi','Operator Sewing Line 3','PKWT','2025-06-02',3400000,'malam','Bambang Sutrisno'),
  E('e08','ZT-008','Joko Santoso','joko@demo.id','Karyawan','Cutting','Operator Cutting','PKWTT','2023-11-20',3800000,'long','Bambang Sutrisno'),
  E('e09','ZT-009','Fitri Rahmawati','fitri@demo.id','Karyawan','QC','QC Inspector','PKWT','2025-01-06',3600000,'split','Bambang Sutrisno'),
  E('e10','ZT-010','Hendra Wijaya','hendra@demo.id','Karyawan','Gudang','Staff Gudang Bahan','PKWTT','2024-04-01',3900000,'pagi','Bambang Sutrisno'),
  E('e11','ZT-011','Maya Kusuma','maya@demo.id','Karyawan','Gudang','Staff Gudang FG','PKWT','2025-07-07',3500000,'siang','Bambang Sutrisno'),
  E('e12','ZT-012','Rudi Hartono','rudi@demo.id','Karyawan','Finance','Staff Payroll','PKWTT','2023-05-02',5200000,'office','Sari Wulandari'),
  E('e13','ZT-013','Nina Kartika','nina@demo.id','Karyawan','Exim','Staff Exim','PKWTT','2024-09-02',4800000,'office','Sari Wulandari'),
  E('e14','ZT-014','Dedi Supriadi','dedi@demo.id','Karyawan','Merchandising','Merchandiser','PKWTT','2023-10-16',5600000,'office','Sari Wulandari'),
  E('e15','ZT-015','Lilis Suryani','lilis@demo.id','Karyawan','Produksi','Operator Finishing','PKWT','2025-08-04',3300000,'pagi','Bambang Sutrisno'),
  E('e16','ZT-016','Fajar Nugroho','fajar@demo.id','Karyawan','Produksi','Mekanik Mesin','PKWTT','2022-12-05',4500000,'long','Bambang Sutrisno'),
  E('e17','ZT-017','Intan Permata','intan@demo.id','Karyawan','HR & GA','Staff HR','PKWT','2025-02-03',4200000,'office','Sari Wulandari'),
  E('e18','ZT-018','Yusuf Ramadhan','yusuf@demo.id','Karyawan','QC','QC Endline','PKWT','2025-09-01',3500000,'malam','Bambang Sutrisno'),
];

export const DEMO_ACCOUNTS = [
  {email:'hr@zeetendance.id', password:'hr123', label:'HR', desc:'Dashboard, karyawan, approval, payroll'},
  {email:'rezi@zeetendance.id', password:'rezi123', label:'Karyawan', desc:'Absen GPS + selfie, pengajuan, slip gaji'},
  {email:'atasan@zeetendance.id', password:'atasan123', label:'Atasan', desc:'Roster tim & approval pengajuan'},
  {email:'admin@zeetendance.id', password:'admin123', label:'Admin', desc:'Semua akses + pengaturan sistem'},
];

export const fmtRp = (n:number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
export const todayStr = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
export const addDays = (base:string, days:number) => { const d=new Date(base+'T12:00:00'); d.setDate(d.getDate()+days); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
export const fmtTanggal = (s:string) => new Date(s+'T12:00:00').toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
export const HARI = ['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'];
export const mondayOf = (s:string) => { const d=new Date(s+'T12:00:00'); const day=(d.getDay()+6)%7; d.setDate(d.getDate()-day); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };

// Deterministic dummy history for the last 21 days (portfolio demo only)
export function seedAttendance(employees: Employee[]): Attendance[] {
  const out: Attendance[] = []; const today = todayStr();
  employees.forEach((emp, ei) => {
    for (let d = 21; d >= 1; d--) {
      const tgl = addDays(today, -d); const dow = new Date(tgl+'T12:00:00').getDay();
      if (dow === 0) { out.push({id:`a-${emp.id}-${tgl}`,empId:emp.id,tanggal:tgl,shift:'libur',status:'Libur',lemburJam:0}); continue; }
      const r = ((ei+3)*(d+7)*37) % 100; const sh = shiftOf(emp.shift);
      if (r < 4) { out.push({id:`a-${emp.id}-${tgl}`,empId:emp.id,tanggal:tgl,shift:emp.shift,status:'Sakit',lemburJam:0,catatan:'Surat dokter (demo)'}); continue; }
      if (r < 7) { out.push({id:`a-${emp.id}-${tgl}`,empId:emp.id,tanggal:tgl,shift:emp.shift,status:'Izin',lemburJam:0,catatan:'Keperluan keluarga (demo)'}); continue; }
      if (r < 9) { out.push({id:`a-${emp.id}-${tgl}`,empId:emp.id,tanggal:tgl,shift:emp.shift,status:'Alpha',lemburJam:0}); continue; }
      const late = r >= 82; const [h,m] = sh.mulai.split(':').map(Number);
      const masukMin = h*60+m + (late ? sh.toleransi + 8 + (r%25) : -5 + (r%12));
      const [oh,om] = sh.selesai.split(':').map(Number);
      const lembur = r >= 90 ? 1 + (r%3) : 0;
      const pulangMin = oh*60+om + lembur*60 + (r%10);
      const hhmm = (x:number)=>`${String(Math.floor(x/60)%24).padStart(2,'0')}:${String(x%60).padStart(2,'0')}`;
      out.push({id:`a-${emp.id}-${tgl}`,empId:emp.id,tanggal:tgl,shift:emp.shift,masuk:hhmm(masukMin),pulang:hhmm(pulangMin),
        status: late?'Terlambat':'Hadir', lat:KANTOR.lat+((r%10)-5)/10000, lng:KANTOR.lng+((r%7)-3)/10000,
        jarak: 40+(r*3)%260, lemburJam: lembur});
    }
  });
  return out;
}
export function seedRequests(): RequestItem[] {
  const t = todayStr();
  return [
    {id:'r1',empId:'e05',jenis:'Cuti',mulai:addDays(t,5),selesai:addDays(t,6),alasan:'Acara keluarga di Demak (demo)',status:'Menunggu',dibuat:addDays(t,-1)},
    {id:'r2',empId:'e09',jenis:'Lembur',mulai:addDays(t,1),selesai:addDays(t,1),alasan:'Kejar target QC order ekspor (demo)',status:'Menunggu',dibuat:t,jamLembur:2},
    {id:'r3',empId:'e01',jenis:'Izin',mulai:addDays(t,3),selesai:addDays(t,3),alasan:'Perpanjang SIM (demo)',status:'Menunggu',dibuat:t},
    {id:'r4',empId:'e10',jenis:'Sakit',mulai:addDays(t,-2),selesai:addDays(t,-2),alasan:'Demam, surat dokter terlampir (demo)',status:'Disetujui',dibuat:addDays(t,-2),approver:'Sari Wulandari'},
    {id:'r5',empId:'e14',jenis:'Cuti',mulai:addDays(t,-9),selesai:addDays(t,-7),alasan:'Liburan keluarga (demo)',status:'Disetujui',dibuat:addDays(t,-14),approver:'Sari Wulandari'},
    {id:'r6',empId:'e06',jenis:'Lembur',mulai:addDays(t,-1),selesai:addDays(t,-1),alasan:'Selesaikan line 2 (demo)',status:'Disetujui',dibuat:addDays(t,-1),approver:'Bambang Sutrisno',jamLembur:3},
  ];
}
export interface PayrollRow {
  emp: Employee; hadir:number; terlambat:number; alpha:number; izinSakitCuti:number; lemburJam:number;
  gajiPokok:number; tunjangan:number; upahLembur:number; potTerlambat:number; potAlpha:number;
  bpjsKes:number; bpjsTk:number; pph21:number; bruto:number; potongan:number; thp:number;
}
export function calcPayroll(emp: Employee, att: Attendance[]): PayrollRow {
  const mine = att.filter(a=>a.empId===emp.id);
  const hadir = mine.filter(a=>a.status==='Hadir'||a.status==='Terlambat').length;
  const terlambat = mine.filter(a=>a.status==='Terlambat').length;
  const alpha = mine.filter(a=>a.status==='Alpha').length;
  const isc = mine.filter(a=>['Izin','Sakit','Cuti'].includes(a.status)).length;
  const lemburJam = mine.reduce((s,a)=>s+a.lemburJam,0);
  const tunjangan = emp.tunjJabatan + emp.tunjTransport + emp.tunjMakan;
  const upahLembur = Math.round((emp.gajiPokok/173) * 1.5 * lemburJam); // demo formula
  const potTerlambat = terlambat * 25000;
  const potAlpha = Math.round(emp.gajiPokok/25) * alpha;
  const bpjsKes = Math.round(Math.min(emp.gajiPokok,12000000) * 0.01);       // demo 1%
  const bpjsTk = Math.round(emp.gajiPokok * 0.03);                            // demo 3%
  const bruto = emp.gajiPokok + tunjangan + upahLembur;
  const kenaPajak = Math.max(0, bruto*12 - 54000000);                          // PTKP TK/0 demo
  const pph21 = Math.round(kenaPajak * 0.05 / 12);                             // demo 5% sederhana
  const potongan = potTerlambat + potAlpha + bpjsKes + bpjsTk + pph21;
  return {emp,hadir,terlambat,alpha,izinSakitCuti:isc,lemburJam,gajiPokok:emp.gajiPokok,tunjangan,upahLembur,
    potTerlambat,potAlpha,bpjsKes,bpjsTk,pph21,bruto,potongan,thp:bruto-potongan};
}
