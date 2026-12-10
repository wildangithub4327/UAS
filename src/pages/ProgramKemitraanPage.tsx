import React, { useEffect, useState } from 'react';
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import { DEFAULT_PICKUP_SCHEDULE, fetchPickupSchedule } from '@/src/lib/firestoreService';
import type { PickupScheduleSetting } from '@/src/types/bangbin';
import { Button, Card } from '@/src/components/ui/DesignSystem';

export function ProgramKemitraanPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [schedule, setSchedule] = useState<PickupScheduleSetting>(DEFAULT_PICKUP_SCHEDULE);

  useEffect(() => {
    fetchPickupSchedule()
      .then((res) => setSchedule(res.data))
      .catch(() => {
        // Fallback to default display safely
      });
  }, []);

  return (
    <div>
      {/* Header */}
      <section className="bg-bangbin-green text-white py-14 sm:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <p className="text-xs font-extrabold text-bangbin-orange-light mb-3">
              Program & Kemitraan BangBin
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-tight mb-5">
              Bermitra Bersama BangBin untuk Pengelolaan Plastik Terjadwal
            </h1>
            <p className="text-base sm:text-lg text-emerald-50/90 leading-relaxed mb-8">
              Kami mengajak Bank Sampah, UMKM, Komunitas, Perusahaan, dan Institusi Pendidikan
              bergabung dalam jaringan pengumpul plastik terintegrasi dengan dukungan penjemputan
              dan portal manajemen mandiri.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Button
                variant="orange"
                size="lg"
                onClick={() => onNavigate('/daftar-mitra')}
              >
                Daftar Sebagai Mitra
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => onNavigate('/login')}
                className="bg-white/10 text-white border-white/30 hover:bg-white hover:text-bangbin-green"
              >
                Masuk Portal Mitra
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Live Pickup Operational Schedule Info */}
      <section className="py-12 bg-bangbin-green-light/60 border-b border-slate-200/80">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <Card className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-bangbin-orange-light text-bangbin-orange flex items-center justify-center shrink-0">
                <CalendarClock className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-bangbin-ink mb-1">
                  Jadwal Operasional Pickup Mitra Saat Ini
                </h2>
                <p className="text-sm text-bangbin-muted leading-relaxed max-w-2xl">
                  {schedule.notes}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 shrink-0">
              <div className="bg-bangbin-gray rounded-xl p-3.5">
                <p className="text-xs font-bold text-bangbin-muted">Hari Layanan</p>
                <p className="text-sm font-extrabold text-bangbin-ink mt-0.5">
                  {schedule.operationalDays.length} Hari / Minggu
                </p>
              </div>
              <div className="bg-bangbin-gray rounded-xl p-3.5">
                <p className="text-xs font-bold text-bangbin-muted">Jam Pickup</p>
                <p className="text-sm font-extrabold text-bangbin-ink tabular-nums mt-0.5">
                  {schedule.startTime} - {schedule.endTime}
                </p>
              </div>
              <div className="bg-bangbin-gray rounded-xl p-3.5 col-span-2 sm:col-span-1">
                <p className="text-xs font-bold text-bangbin-muted">Kuota Harian</p>
                <p className="text-sm font-extrabold text-bangbin-green tabular-nums mt-0.5">
                  {schedule.dailyQuota} Pickup / Hari
                </p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Kategori Mitra */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-extrabold text-bangbin-orange mb-2">Terbuka untuk Berbagai Skala</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-bangbin-ink">
              Siapa Saja yang Bisa Menjadi Mitra?
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {[
              {
                icon: <Users className="w-6 h-6 text-bangbin-green" />,
                title: 'Bank Sampah & Komunitas',
                desc: 'Dapatkan kepastian jadwal pengangkutan untuk hasil pilahan warga agar gudang tidak menumpuk dan perputaran ekonomi berjalan lancar.',
              },
              {
                icon: <Building2 className="w-6 h-6 text-bangbin-orange" />,
                title: 'UMKM, Kafe & Perkantoran',
                desc: 'Kelola limbah kemasan plastik operasional usaha Anda secara bertanggung jawab sekaligus mendukung citra bisnis ramah lingkungan.',
              },
              {
                icon: <ShieldCheck className="w-6 h-6 text-bangbin-green" />,
                title: 'Sekolah & Kampus',
                desc: 'Bangun kebiasaan pilah sampah bagi pelajar dan mahasiswa melalui pengumpulan terjadwal dan laporan berat terpilah.',
              },
            ].map((item) => (
              <Card key={item.title} hoverable className="p-7">
                <div className="w-12 h-12 rounded-2xl bg-bangbin-green-light flex items-center justify-center mb-5">
                  {item.icon}
                </div>
                <h3 className="text-lg font-extrabold text-bangbin-ink mb-2">{item.title}</h3>
                <p className="text-sm text-bangbin-muted leading-relaxed">{item.desc}</p>
              </Card>
            ))}
          </div>

          {/* Alur Menjadi Mitra */}
          <div className="rounded-3xl bg-bangbin-gray p-8 sm:p-12 border border-slate-200/80">
            <h2 className="text-2xl font-extrabold text-bangbin-ink mb-8">
              Alur Pendaftaran & Aktivasi Mitra
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  step: '01',
                  icon: <ClipboardCheck className="w-5 h-5 text-bangbin-green" />,
                  title: 'Registrasi Online',
                  desc: 'Buat akun dan isi profil usaha/komunitas beserta alamat lengkap penjemputan.',
                },
                {
                  step: '02',
                  icon: <ClockIcon />,
                  title: 'Status Pending & Verifikasi',
                  desc: 'Tim Admin BangBin meninjau kelayakan wilayah dan kapasitas plastik Anda.',
                },
                {
                  step: '03',
                  icon: <CheckCircle2 className="w-5 h-5 text-bangbin-green" />,
                  title: 'Akun Disetujui',
                  desc: 'Setelah disetujui Admin, dashboard operasional Mitra terbuka penuh untuk Anda.',
                },
                {
                  step: '04',
                  icon: <Truck className="w-5 h-5 text-bangbin-orange" />,
                  title: 'Ajukan Jadwal Pickup',
                  desc: 'Pilih tanggal dan slot waktu penjemputan sesuai jadwal operasional BangBin.',
                },
              ].map((s) => (
                <div key={s.step} className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center justify-between mb-3">
                    {s.icon}
                    <span className="font-mono text-xs font-bold text-bangbin-muted tabular-nums">
                      {s.step}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-bangbin-ink mb-1.5">{s.title}</h3>
                  <p className="text-xs text-bangbin-muted leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex justify-end">
              <Button variant="orange" size="lg" onClick={() => onNavigate('/daftar-mitra')}>
                Mulai Pendaftaran Mitra Sekarang
              </Button>
            </div>
          </div>
        </div>
      </section>
      {/* Catatan: Halaman Program & Kemitraan tidak menampilkan bagian artikel sesuai spesifikasi */}
    </div>
  );
}

function ClockIcon() {
  return <CalendarClock className="w-5 h-5 text-bangbin-orange" />;
}
