import React from 'react';
import { Award, Compass, HeartHandshake, Leaf, ArrowRight } from 'lucide-react';
import { Button, Card, ImageWithFallback } from '@/src/components/ui/DesignSystem';
import { ArticleSummarySection } from '@/src/components/articles/ArticleSection';
import { BANGBIN_IMAGES } from '@/src/lib/mediaAssets';

const ABOUT_IMAGE = BANGBIN_IMAGES.aboutSortingFacility;

export function TentangKamiPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div>
      <section className="bg-bangbin-green-light/60 py-14 sm:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-extrabold text-bangbin-orange mb-2">Tentang BangBin</p>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-bangbin-ink leading-tight mb-5">
                Menghadirkan Jembatan Nyata Antara Pemilahan dan Daur Ulang
              </h1>
              <p className="text-base text-bangbin-muted leading-relaxed mb-4">
                BangBin lahir dari keresahan akan tingginya sampah plastik yang tercampur di tempat
                pembuangan akhir, padahal sebagian besar masih bernilai dan dapat diproses ulang
                jika dipilah sejak awal.
              </p>
              <p className="text-base text-bangbin-muted leading-relaxed mb-8">
                Melalui jaringan DropBin yang mudah dijangkau dan kolaborasi erat bersama mitra
                bank sampah, komunitas, serta pelaku usaha lokal, kami membangun rantai pasok daur
                ulang yang transparan dan berdampak langsung bagi lingkungan.
              </p>
              <div>
                <Button
                  variant="primary"
                  onClick={() => onNavigate('/program-kemitraan')}
                  icon={<ArrowRight className="w-4 h-4" />}
                >
                  Gabung Ekosistem BangBin
                </Button>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] rounded-3xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                <ImageWithFallback
                  src={ABOUT_IMAGE}
                  alt="Tim operasional BangBin menyortir botol plastik PET"
                  fallbackTitle="Tim Sortir BangBin"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-14">
            <Card className="p-8 bg-bangbin-gray/60">
              <div className="w-11 h-11 rounded-xl bg-bangbin-green text-white flex items-center justify-center mb-4">
                <Compass className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-extrabold text-bangbin-ink mb-3">Visi Kami</h2>
              <p className="text-sm sm:text-base text-bangbin-muted leading-relaxed">
                Menjadi infrastruktur daur ulang plastik berbasis komunitas yang paling tepercaya di
                Indonesia, di mana setiap kemasan plastik kembali berputar dalam ekonomi sirkular.
              </p>
            </Card>
            <Card className="p-8 bg-bangbin-gray/60">
              <div className="w-11 h-11 rounded-xl bg-bangbin-orange text-white flex items-center justify-center mb-4">
                <Leaf className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-extrabold text-bangbin-ink mb-3">Misi Kami</h2>
              <p className="text-sm sm:text-base text-bangbin-muted leading-relaxed">
                Menyediakan titik setor DropBin yang ramah pengguna, mengedukasi pemilahan plastik
                yang benar, dan memberdayakan mitra lokal melalui layanan penjemputan terjadwal.
              </p>
            </Card>
          </div>

          <h2 className="text-2xl font-extrabold text-bangbin-ink mb-6">Nilai Utama BangBin</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <HeartHandshake className="w-5 h-5 text-bangbin-green" />,
                title: 'Kemitraan Setara',
                desc: 'Kami tumbuh bersama bank sampah, UMKM, kampus, dan komunitas dengan pencatatan yang adil dan terbuka.',
              },
              {
                icon: <Award className="w-5 h-5 text-bangbin-orange" />,
                title: 'Kualitas Terpilah',
                desc: 'Edukasi pemilahan di hulu memastikan plastik yang terkumpul bersih, bebas kontaminasi, dan bernilai tinggi.',
              },
              {
                icon: <Leaf className="w-5 h-5 text-bangbin-green" />,
                title: 'Dampak Terukur',
                desc: 'Setiap kilogram plastik yang dikumpulkan tercatat jelas agar mitra dapat melihat kontribusi nyatanya.',
              },
            ].map((val) => (
              <Card key={val.title} className="p-6">
                <div className="w-10 h-10 rounded-xl bg-bangbin-green-light flex items-center justify-center mb-4">
                  {val.icon}
                </div>
                <h3 className="text-base font-extrabold text-bangbin-ink mb-2">{val.title}</h3>
                <p className="text-sm text-bangbin-muted leading-relaxed">{val.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Artikel Terbaru Section (Wajib tampil di Tentang Kami) */}
      <ArticleSummarySection onNavigate={onNavigate} />
    </div>
  );
}
