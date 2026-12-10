import React, { useState } from 'react';
import { LogIn, Menu, UserPlus, X } from 'lucide-react';
import { Button } from '@/src/components/ui/DesignSystem';

export const BANGBIN_LOGO_PATH = `${import.meta.env.BASE_URL}assets/aistudio/Venuspino__800_x_800_piksel___29__1b6e04a4.png`;

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string, options?: { replace?: boolean }) => void;
}

const NAV_LINKS = [
  { label: 'Beranda', shortLabel: 'Beranda', path: '/' },
  { label: 'Tentang Kami', shortLabel: 'Tentang Kami', path: '/tentang-kami' },
  { label: 'Program & Kemitraan', shortLabel: 'Program', path: '/program-kemitraan' },
  { label: 'DropBin Map', shortLabel: 'DropBin Map', path: '/dropbin-map' },
  { label: 'Edukasi', shortLabel: 'Edukasi', path: '/edukasi' },
  { label: 'Artikel & Berita', shortLabel: 'Artikel', path: '/artikel' },
  { label: 'Kontak', shortLabel: 'Kontak', path: '/kontak' },
];

export function Navbar({ currentPath, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-2xs">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-2.5 lg:gap-5">
        {/* Zone 1: Logo */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/');
          }}
          className="flex items-center shrink-0 focus-visible:rounded-xl"
        >
          <img
            src={BANGBIN_LOGO_PATH}
            alt="BangBin Plastic Recycling Solutions"
            className="h-8 md:h-9 lg:h-11 w-auto object-contain"
          />
        </a>

        {/* Zone 2: Horizontal Navigation (Tablet md+ and Desktop lg+) */}
        <nav
          className="hidden md:flex items-center justify-center gap-2.5 lg:gap-5 xl:gap-6 min-w-0"
          aria-label="Navigasi utama"
        >
          {NAV_LINKS.map((link) => {
            const isActive =
              link.path === '/'
                ? currentPath === '/'
                : currentPath === link.path || currentPath.startsWith(`${link.path}/`);
            return (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.path);
                }}
                className={`text-xs lg:text-sm font-bold whitespace-nowrap shrink-0 py-1.5 transition-colors duration-150 border-b-2 ${
                  isActive
                    ? 'text-bangbin-green border-bangbin-orange'
                    : 'text-bangbin-muted border-transparent hover:text-bangbin-green hover:border-bangbin-green/30'
                }`}
              >
                <span className="xl:hidden">{link.shortLabel}</span>
                <span className="hidden xl:inline">{link.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Tombol Masuk & Daftar untuk pengunjung */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-1.5 lg:gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleLinkClick('/login')}
              icon={<LogIn className="w-3.5 h-3.5" />}
              className="px-2.5 lg:px-3.5"
            >
              Masuk
            </Button>
            <Button
              variant="orange"
              size="sm"
              onClick={() => handleLinkClick('/daftar-mitra')}
              icon={<UserPlus className="w-3.5 h-3.5" />}
              className="px-2.5 lg:px-3.5"
            >
              Daftar
            </Button>
          </div>

          {/* Mobile Hamburger Button (< 768px) */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2.5 rounded-xl border border-slate-200 text-bangbin-ink hover:bg-bangbin-gray transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer (< 768px) */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1 shadow-lg max-h-[calc(100vh-72px)] overflow-y-auto">
          {NAV_LINKS.map((link) => {
            const isActive =
              link.path === '/'
                ? currentPath === '/'
                : currentPath === link.path || currentPath.startsWith(`${link.path}/`);
            return (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.path);
                }}
                className={`block px-4 py-3 rounded-xl text-sm font-bold transition-colors ${
                  isActive
                    ? 'bg-bangbin-green-light text-bangbin-green'
                    : 'text-bangbin-ink hover:bg-bangbin-gray'
                }`}
              >
                {link.label}
              </a>
            );
          })}
          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => handleLinkClick('/login')}
              icon={<LogIn className="w-4 h-4" />}
            >
              Masuk
            </Button>
            <Button
              variant="orange"
              className="w-full"
              onClick={() => handleLinkClick('/daftar-mitra')}
              icon={<UserPlus className="w-4 h-4" />}
            >
              Daftar
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
