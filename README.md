# Zeetendance HRIS — Demo Portfolio

Aplikasi **Absensi Online + HRIS + Payroll** versi demo portfolio oleh Rezi Palifta Nadaredo.
Seluruh karyawan, gaji, BPJS, dan PPh 21 di aplikasi ini **dummy/sederhana untuk demo** — bukan data perusahaan dan bukan perhitungan resmi.

**Live:** https://rezipn.github.io/zeetendance/ — halaman showcase/landing sebagai pintu masuk; tombol **Coba Demo** membuka aplikasi demo (atau langsung `?demo=hr` / `?demo=karyawan`).

## Akun demo
| Role | Email | Password |
|---|---|---|
| HR | hr@zeetendance.id | hr123 |
| Karyawan | rezi@zeetendance.id | rezi123 |
| Atasan | atasan@zeetendance.id | atasan123 |
| Admin | admin@zeetendance.id | admin123 |

## Fitur
- **Absensi online** — check-in/out, GPS radius kantor, selfie kamera (fallback unggah foto), status terlambat otomatis
- **Jam kerja kompleks** — shift pagi/siang/malam (overnight), split shift, long shift, office; toleransi terlambat, jam istirahat, lembur otomatis
- **Roster mingguan** — atur shift per karyawan per hari, pola rotasi pagi → siang → malam → libur
- **Pengajuan & approval** — izin, sakit, cuti, lembur; disetujui atasan/HR
- **HRIS** — database karyawan, divisi/jabatan/kontrak, role Admin/HR/Atasan/Karyawan
- **Rekap kehadiran** — per periode, ekspor Excel (.xls)
- **Payroll** — gaji pokok, tunjangan, upah lembur, potongan terlambat/alpha, BPJS & PPh 21 dummy berlabel demo, slip gaji cetak/PDF, ekspor Excel

## Teknologi
React + TypeScript + Vite. Data dummy tersimpan lokal di browser (localStorage), tanpa backend.
