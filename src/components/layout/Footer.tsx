import React from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { BANGBIN_LOGO_PATH } from '@/src/components/layout/Navbar';

export function Footer({ onNavigate }: { onNavigate: (path: string) => void }) {
  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="bg-bangbin-ink text-white border-t border-slate-800">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="inline-block bg-white rounded-2xl px-3.5 py-2">
              <img
                src={BANGBIN_LOGO_PATH}
                alt="BangBin"
                className="h-10 w-auto object-contain"
              />
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Solusi daur ulang sampah plastik terintegrasi di Indonesia. Menghubungkan masyarakat,
              titik DropBin, dan mitra pengumpul menuju ekonomi sirkular yang berkelanjutan.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-white mb-4">Jelajahi</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <a href="/" onClick={(e) => go(e, '/')} className="hover:text-bangbin-orange transition-colors">
                  Beranda
                </a>
              </li>
              <li>
                <a href="/tentang-kami" onClick={(e) => go(e, '/tentang-kami')} className="hover:text-bangbin-orange transition-colors">
                  Tentang Kami
                </a>
              </li>
              <li>
                <a href="/dropbin-map" onClick={(e) => go(e, '/dropbin-map')} className="hover:text-bangbin-orange transition-colors">
                  DropBin Map
                </a>
              </li>
              <li>
                <a href="/edukasi" onClick={(e) => go(e, '/edukasi')} className="hover:text-bangbin-orange transition-colors">
                  Edukasi Plastik
                </a>
              </li>
              <li>
                <a href="/artikel" onClick={(e) => go(e, '/artikel')} className="hover:text-bangbin-orange transition-colors">
                  Artikel & Berita
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-white mb-4">Kemitraan & Layanan</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <a href="/program-kemitraan" onClick={(e) => go(e, '/program-kemitraan')} className="hover:text-bangbin-orange transition-colors">
                  Program & Kemitraan
                </a>
              </li>
              <li>
                <a href="/daftar-mitra" onClick={(e) => go(e, '/daftar-mitra')} className="hover:text-bangbin-orange transition-colors">
                  Daftar Jadi Mitra
                </a>
              </li>
              <li>
                <a href="/login" onClick={(e) => go(e, '/login')} className="hover:text-bangbin-orange transition-colors">
                  Portal Mitra & Admin
                </a>
              </li>
              <li>
                <a href="/kontak" onClick={(e) => go(e, '/kontak')} className="hover:text-bangbin-orange transition-colors">
                  Hubungi Kami
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-white mb-4">Kantor Operasional</h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-bangbin-orange shrink-0 mt-1" />
                <span>Jl. Raya Lenteng Agung No. 24, Jakarta Selatan 12640</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-bangbin-orange shrink-0" />
                <span className="tabular-nums">+62 21 7888 4510</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-bangbin-orange shrink-0" />
                <span>halo@bangbin.id</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} BangBin Plastic Recycling Solutions. Seluruh hak cipta dilindungi.</p>
          <p>Bersama Pilah Plastik, Wujudkan Lingkungan Bersih.</p>
        </div>
      </div>
    </footer>
  );
}
