import React from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  MapPin,
  Recycle,
  RefreshCw,
  Truck,
} from 'lucide-react';
import { Button, Card, ImageWithFallback } from '@/src/components/ui/DesignSystem';
import { ArticleSummarySection } from '@/src/components/articles/ArticleSection';
import { BANGBIN_IMAGES } from '@/src/lib/mediaAssets';

const HERO_IMAGE = BANGBIN_IMAGES.heroRecyclingHub;
const PELLET_IMAGE = BANGBIN_IMAGES.articlePelletProcess;

export function HomePage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-bangbin-green-light/70 to-white py-12 sm:py-16 lg:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-extrabold text-bangbin-orange mb-3">
                Solusi Daur Ulang Plastik Terintegrasi
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-extrabold text-bangbin-ink leading-[1.15] tracking-tight mb-5">
                Ubah Sampah Plastik Jadi Nilai Baru untuk Lingkungan
              </h1>
              <p className="text-base sm:text-lg text-bangbin-muted leading-relaxed mb-8 max-w-xl">
                BangBin menghubungkan warga, titik DropBin pintar, dan mitra pengumpul lokal
                dalam ekosistem daur ulang plastik yang transparan, terjadwal, dan mudah diakses.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Button
                  variant="orange"
                  size="lg"
                  onClick={() => onNavigate('/dropbin-map')}
                  icon={<MapPin className="w-5 h-5" />}
                >
                  Cari Lokasi DropBin
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => onNavigate('/daftar-mitra')}
                  icon={<ArrowRight className="w-5 h-5" />}
                >
                  Daftar Jadi Mitra
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] lg:min-h-[420px] rounded-3xl overflow-hidden border border-slate-200/80 shadow-md bg-white">
                <ImageWithFallback
                  src={HERO_IMAGE}
                  alt="Stasiun DropBin BangBin di taman kota hijau"
                  fallbackTitle="Stasiun DropBin BangBin"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Operational Summary Strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[
              { label: 'Jenis Plastik Diterima', value: 'PET · HDPE · PP', note: 'Terpilah & bersih' },
              { label: 'Layanan Penjemputan', value: '6 Hari / Minggu', note: 'Terjadwal untuk Mitra' },
              { label: 'Jaringan Kemitraan', value: 'Bank Sampah & UMKM', note: 'Transparansi tonase' },
              { label: 'Siklus Pengolahan', value: '100% Terlacak', note: 'Menuju ekonomi sirkular' },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-white rounded-2xl border border-slate-200/90 p-5"
              >
                <p className="text-xs font-bold text-bangbin-muted mb-1">{item.label}</p>
                <p className="text-lg sm:text-xl font-extrabold text-bangbin-green tabular-nums">
                  {item.value}
                </p>
                <p className="text-xs text-bangbin-muted mt-1">{item.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cara Kerja BangBin */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-extrabold text-bangbin-orange mb-2">Alur Kerja Mudah</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-bangbin-ink">
              Tiga Langkah Bersama BangBin
            </h2>
            <p className="text-sm sm:text-base text-bangbin-muted mt-2 leading-relaxed">
              Setiap botol dan wadah plastik yang Anda pilah menjadi bahan baku bernilai tinggi
              ketika ditangani dengan benar.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01',
                icon: <Recycle className="w-6 h-6 text-bangbin-green" />,
                title: 'Pilah & Bilas Plastik',
                desc: 'Pisahkan plastik jenis PET, HDPE, dan PP dari sisa makanan atau cairan agar kualitas daur ulang tetap terjaga.',
              },
              {
                num: '02',
                icon: <Truck className="w-6 h-6 text-bangbin-orange" />,
                title: 'Setor ke DropBin atau Pickup Mitra',
                desc: 'Masukkan ke DropBin terdekat atau ajukan jadwal penjemputan rutin bagi mitra Bank Sampah, UMKM, dan instansi.',
              },
              {
                num: '03',
                icon: <RefreshCw className="w-6 h-6 text-bangbin-green" />,
                title: 'Olah Menjadi Bahan Baku Sirkular',
                desc: 'Plastik dicacah dan dimurnikan menjadi serpihan serta pelet resin siap pakai untuk produk baru ramah lingkungan.',
              },
            ].map((step) => (
              <Card key={step.num} hoverable className="p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-bangbin-green-light flex items-center justify-center">
                      {step.icon}
                    </div>
                    <span className="font-mono text-sm font-bold text-bangbin-muted tabular-nums">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-bangbin-ink mb-2">{step.title}</h3>
                  <p className="text-sm text-bangbin-muted leading-relaxed">{step.desc}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Kemitraan Spotlight */}
      <section className="py-16 sm:py-20 bg-bangbin-gray">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 min-h-[260px]">
              <ImageWithFallback
                src={PELLET_IMAGE}
                alt="Hasil cacahan dan pelet plastik daur ulang BangBin"
                fallbackTitle="Proses Daur Ulang BangBin"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center">
              <p className="text-xs font-extrabold text-bangbin-orange mb-2">
                Program & Kemitraan BangBin
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-bangbin-ink mb-4">
                Bangun Ekosistem Pengumpulan Plastik Bersama Kami
              </h2>
              <p className="text-sm sm:text-base text-bangbin-muted leading-relaxed mb-6">
                Terbuka untuk Bank Sampah, UMKM, Komunitas Lingkungan, Sekolah/Kampus, hingga
                Perusahaan. Dapatkan akses dashboard mitra, penjemputan terjadwal, serta catatan
                tonase yang rapi.
              </p>
              <ul className="space-y-2.5 mb-8 text-sm font-semibold text-bangbin-ink">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-bangbin-green shrink-0" />
                  <span>Pendaftaran online cepat dengan verifikasi akun resmi</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-bangbin-green shrink-0" />
                  <span>Penjadwalan pickup langsung sesuai kuota dan jam operasional</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-bangbin-green shrink-0" />
                  <span>Riwayat pengumpulan dan profil mitra terhubung real-time</span>
                </li>
              </ul>
              <div className="flex flex-wrap items-center gap-4">
                <Button
                  variant="primary"
                  onClick={() => onNavigate('/program-kemitraan')}
                  icon={<Building2 className="w-4 h-4" />}
                >
                  Pelajari Program Kemitraan
                </Button>
                <Button variant="outline" onClick={() => onNavigate('/edukasi')}>
                  Panduan Pilah Plastik
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Artikel Terbaru Section (Wajib tampil di Home) */}
      <ArticleSummarySection onNavigate={onNavigate} />
    </div>
  );
}
