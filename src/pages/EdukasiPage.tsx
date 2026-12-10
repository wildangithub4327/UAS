import React, { useState } from 'react';
import { Calculator, CheckCircle2, Droplets, PackageOpen, Sparkles } from 'lucide-react';
import { Card, ImageWithFallback } from '@/src/components/ui/DesignSystem';
import { ArticleSummarySection } from '@/src/components/articles/ArticleSection';
import { BANGBIN_IMAGES } from '@/src/lib/mediaAssets';

const EDUKASI_IMAGE = BANGBIN_IMAGES.edukasiPlasticTypes;

const PLASTIC_GUIDES = [
  {
    code: '01 · PET / PETE',
    name: 'Polyethylene Terephthalate',
    examples: 'Botol air mineral, botol minuman bersoda, botol jus bening.',
    treatment: 'Kosongkan isi, bilas ringan, dan remukkan badan botol agar hemat ruang.',
    accepted: true,
  },
  {
    code: '02 · HDPE',
    name: 'High-Density Polyethylene',
    examples: 'Botol susu, botol deterjen cair, jerigen minyak bersih, botol sampo.',
    treatment: 'Pastikan bebas sisa sabun atau lemak, lalu pisahkan dari botol PET.',
    accepted: true,
  },
  {
    code: '05 · PP',
    name: 'Polypropylene',
    examples: 'Gelas minuman plastik bening, wadah makanan tipis, tutup botol.',
    treatment: 'Cuci bersih dari sisa minyak makanan dan keringkan sebelum disetor.',
    accepted: true,
  },
  {
    code: '04 · LDPE',
    name: 'Low-Density Polyethylene',
    examples: 'Kemasan plastik bening bersih, kantong belanja tebal tidak robek.',
    treatment: 'Kumpulkan terpisah dalam kondisi kering (khusus titik DropBin besar & Mitra).',
    accepted: true,
  },
];

export function EdukasiPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [bottlesPerWeek, setBottlesPerWeek] = useState(14);

  // 1 botol PET ~ 20g = 0.02 kg; 1 kg PET daur ulang menghemat ~1.5 kg CO2e
  const annualKg = Number(((bottlesPerWeek * 52 * 20) / 1000).toFixed(1));
  const annualCo2Saved = Number((annualKg * 1.5).toFixed(1));
  const annualBottles = bottlesPerWeek * 52;

  return (
    <div>
      {/* Header */}
      <section className="bg-bangbin-green-light/60 py-14 sm:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-extrabold text-bangbin-orange mb-2">
                Pusat Edukasi BangBin
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-bangbin-ink leading-tight mb-5">
                Kenali Jenis Plastik dan Cara Memilahnya dengan Benar
              </h1>
              <p className="text-base text-bangbin-muted leading-relaxed mb-6">
                Kualitas daur ulang sangat ditentukan dari langkah pertama di rumah. Plastik yang
                bersih dan terpilah sesuai kode resin dapat didaur ulang menjadi bahan baku baru
                berkualitas tinggi.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { icon: <PackageOpen className="w-4 h-4 text-bangbin-green" />, text: '1. Kosongkan' },
                  { icon: <Droplets className="w-4 h-4 text-bangbin-green" />, text: '2. Bilas Kering' },
                  { icon: <Sparkles className="w-4 h-4 text-bangbin-orange" />, text: '3. Remuk & Pilah' },
                ].map((step) => (
                  <div
                    key={step.text}
                    className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex items-center gap-2 text-sm font-extrabold text-bangbin-ink"
                  >
                    {step.icon}
                    <span>{step.text}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-3xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                <ImageWithFallback
                  src={EDUKASI_IMAGE}
                  alt="Contoh klasifikasi plastik PET, HDPE, dan PP"
                  fallbackTitle="Panduan Jenis Plastik BangBin"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Klasifikasi Plastik */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-bangbin-ink mb-2">
              Kode Resin Plastik yang Diterima BangBin
            </h2>
            <p className="text-sm sm:text-base text-bangbin-muted">
              Periksa angka di dalam segitiga daur ulang di bagian bawah botol atau kemasan plastik.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
            {PLASTIC_GUIDES.map((item) => (
              <Card key={item.code} className="p-6">
                <div className="flex items-center justify-between gap-4 mb-3">
                  <span className="font-mono text-sm font-extrabold text-bangbin-orange">
                    {item.code}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-bangbin-green">
                    <CheckCircle2 className="w-4 h-4" />
                    Diterima BangBin
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-bangbin-ink mb-2">{item.name}</h3>
                <p className="text-sm text-bangbin-muted mb-3">
                  <strong className="text-bangbin-ink">Contoh:</strong> {item.examples}
                </p>
                <p className="text-sm text-bangbin-muted bg-bangbin-gray rounded-xl p-3.5">
                  <strong className="text-bangbin-ink">Cara Menyiapkan:</strong> {item.treatment}
                </p>
              </Card>
            ))}
          </div>

          {/* Interactive Impact Calculator */}
          <Card className="p-8 sm:p-10 bg-bangbin-green-light/40 border-bangbin-green/20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6">
                <div className="inline-flex items-center gap-2 text-xs font-extrabold text-bangbin-orange mb-2">
                  <Calculator className="w-4 h-4" />
                  <span>Simulasi Dampak Pemilahan</span>
                </div>
                <h2 className="text-2xl font-extrabold text-bangbin-ink mb-3">
                  Hitung Kontribusi Daur Ulang Tahunan Anda
                </h2>
                <p className="text-sm text-bangbin-muted mb-6 leading-relaxed">
                  Geser jumlah botol atau kemasan plastik yang rutin Anda kumpulkan dalam satu
                  minggu untuk melihat perkiraan dampaknya dalam satu tahun.
                </p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm font-bold">
                    <label htmlFor="bottles-slider" className="text-bangbin-ink">
                      Jumlah kemasan plastik per minggu:
                    </label>
                    <span className="font-mono text-lg font-extrabold text-bangbin-green tabular-nums">
                      {bottlesPerWeek} item/minggu
                    </span>
                  </div>
                  <input
                    id="bottles-slider"
                    type="range"
                    min={1}
                    max={100}
                    value={bottlesPerWeek}
                    onChange={(e) => setBottlesPerWeek(Number(e.target.value))}
                    className="w-full accent-bangbin-orange cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-bangbin-muted font-mono">
                    <span>1</span>
                    <span>50</span>
                    <span>100</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <p className="text-xs font-bold text-bangbin-muted mb-1">Kemasan Terselamatkan</p>
                  <p className="text-2xl font-extrabold text-bangbin-ink tabular-nums">
                    {annualBottles.toLocaleString('id-ID')}
                  </p>
                  <p className="text-xs text-bangbin-muted mt-1">item / tahun</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <p className="text-xs font-bold text-bangbin-muted mb-1">Berat Plastik Terpilah</p>
                  <p className="text-2xl font-extrabold text-bangbin-green tabular-nums">
                    {annualKg} kg
                  </p>
                  <p className="text-xs text-bangbin-muted mt-1">estimasi / tahun</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <p className="text-xs font-bold text-bangbin-muted mb-1">Emisi CO₂ Dicegah</p>
                  <p className="text-2xl font-extrabold text-bangbin-orange tabular-nums">
                    {annualCo2Saved} kg
                  </p>
                  <p className="text-xs text-bangbin-muted mt-1">CO₂e / tahun</p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Artikel Terbaru Section (Wajib tampil di Edukasi) */}
      <ArticleSummarySection onNavigate={onNavigate} />
    </div>
  );
}
