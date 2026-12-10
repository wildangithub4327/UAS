
import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { ToastProvider } from '@/src/contexts/ToastContext';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { Navbar } from '@/src/components/layout/Navbar';
import { Footer } from '@/src/components/layout/Footer';
import { LoadingSkeleton } from '@/src/components/ui/DesignSystem';
import { resolveAccountDestination } from '@/src/lib/validation';
import { HomePage } from '@/src/pages/HomePage';
import { TentangKamiPage } from '@/src/pages/TentangKamiPage';
import { ProgramKemitraanPage } from '@/src/pages/ProgramKemitraanPage';
import { DropBinMapPage } from '@/src/pages/DropBinMapPage';
import { EdukasiPage } from '@/src/pages/EdukasiPage';
import { ArtikelPage } from '@/src/pages/ArtikelPage';
import { ArtikelDetailPage } from '@/src/pages/ArtikelDetailPage';
import { KontakPage } from '@/src/pages/KontakPage';
import { LoginPage } from '@/src/pages/LoginPage';
import { DaftarMitraPage } from '@/src/pages/DaftarMitraPage';
import { MitraDashboardPage } from '@/src/pages/MitraDashboardPage';
import { AdminDashboardPage } from '@/src/pages/AdminDashboardPage';
import { AccountStatusPage } from '@/src/pages/AccountStatusPages';

const BASE_PREFIX = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');

function normalizePath(path: string): string {
  if (!path || path === '/') return '/';
  return path.replace(/\/+$/, '');
}

function stripBasePath(pathname: string): string {
  const clean = normalizePath(pathname);

  if (
    BASE_PREFIX &&
    (clean === BASE_PREFIX || clean.startsWith(`${BASE_PREFIX}/`))
  ) {
    const stripped = clean.slice(BASE_PREFIX.length);
    return normalizePath(stripped || '/');
  }

  return clean;
}

function withBasePath(routePath: string): string {
  const clean = normalizePath(routePath);

  if (!BASE_PREFIX) return clean;

  return clean === '/'
    ? `${BASE_PREFIX}/`
    : `${BASE_PREFIX}${clean}`;
}

function AppRouter() {
  const {
    authReady,
    roleLoading,
    partnerLoading,
    user,
    isAdmin,
    partner,
    isRegistering,
  } = useAuth();

  const [currentPath, setCurrentPath] = useState<string>(() =>
    stripBasePath(window.location.pathname)
  );

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(stripBasePath(window.location.pathname));
    };

    window.addEventListener('popstate', onPopState);

    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const navigate = useCallback(
    (path: string, options?: { replace?: boolean }) => {
      const next = normalizePath(path);
      const browserPath = withBasePath(next);

      if (next !== stripBasePath(window.location.pathname)) {
        if (options?.replace) {
          window.history.replaceState({}, '', browserPath);
        } else {
          window.history.pushState({}, '', browserPath);
        }
      } else if (options?.replace) {
        window.history.replaceState({}, '', browserPath);
      }

      setCurrentPath(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const isDashboardRoute =
    currentPath === '/mitra' ||
    currentPath === '/admin' ||
    currentPath === '/menunggu-persetujuan' ||
    currentPath === '/pendaftaran-ditolak' ||
    currentPath === '/akun-ditangguhkan' ||
    currentPath === '/akses-bermasalah';

  const isResolvingAuth =
    !authReady || roleLoading || partnerLoading;

  useEffect(() => {
    if (isResolvingAuth || isRegistering) return;

    if (!user) {
      if (isDashboardRoute) {
        navigate('/login', { replace: true });
      }

      return;
    }

    const dest = resolveAccountDestination({
      hasUser: true,
      isAdmin,
      partnerStatus: partner?.status ?? null,
    });

    if (currentPath !== dest) {
      navigate(dest, { replace: true });
    }
  }, [
    isResolvingAuth,
    isRegistering,
    user,
    isAdmin,
    partner?.status,
    isDashboardRoute,
    currentPath,
    navigate,
  ]);

  const renderPage = () => {
    if (currentPath === '/') {
      return <HomePage onNavigate={navigate} />;
    }

    if (currentPath === '/tentang-kami') {
      return <TentangKamiPage onNavigate={navigate} />;
    }

    if (currentPath === '/program-kemitraan') {
      return <ProgramKemitraanPage onNavigate={navigate} />;
    }

    if (currentPath === '/dropbin-map') {
      return <DropBinMapPage onNavigate={navigate} />;
    }

    if (currentPath === '/edukasi') {
      return <EdukasiPage onNavigate={navigate} />;
    }

    if (currentPath === '/artikel') {
      return <ArtikelPage onNavigate={navigate} />;
    }

    if (currentPath.startsWith('/artikel/')) {
      const articleId = currentPath.slice('/artikel/'.length);

      return (
        <ArtikelDetailPage
          articleId={articleId}
          onNavigate={navigate}
        />
      );
    }

    if (currentPath === '/kontak') {
      return <KontakPage />;
    }

    if (currentPath === '/login') {
      return <LoginPage onNavigate={navigate} />;
    }

    if (currentPath === '/daftar-mitra') {
      return <DaftarMitraPage onNavigate={navigate} />;
    }

    if (currentPath === '/mitra') {
      // Dashboard hanya boleh ditampilkan untuk mitra Approved.
      if (partner?.status === 'Approved') {
        return <MitraDashboardPage onNavigate={navigate} />;
      }

      if (partner?.status === 'Pending') {
        return (
          <AccountStatusPage
            mode="pending"
            onNavigate={navigate}
          />
        );
      }

      if (partner?.status === 'Rejected') {
        return (
          <AccountStatusPage
            mode="rejected"
            onNavigate={navigate}
          />
        );
      }

      if (partner?.status === 'Suspended') {
        return (
          <AccountStatusPage
            mode="suspended"
            onNavigate={navigate}
          />
        );
      }

      return (
        <AccountStatusPage
          mode="access-issue"
          onNavigate={navigate}
        />
      );
    }

    if (currentPath === '/admin') {
      return <AdminDashboardPage onNavigate={navigate} />;
    }

    if (currentPath === '/menunggu-persetujuan') {
      return (
        <AccountStatusPage
          mode="pending"
          onNavigate={navigate}
        />
      );
    }

    if (currentPath === '/pendaftaran-ditolak') {
      return (
        <AccountStatusPage
          mode="rejected"
          onNavigate={navigate}
        />
      );
    }

    if (currentPath === '/akun-ditangguhkan') {
      return (
        <AccountStatusPage
          mode="suspended"
          onNavigate={navigate}
        />
      );
    }

    if (currentPath === '/akses-bermasalah') {
      return (
        <AccountStatusPage
          mode="access-issue"
          onNavigate={navigate}
        />
      );
    }

    return <HomePage onNavigate={navigate} />;
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-white p-8 max-w-4xl mx-auto flex items-center">
        <div className="w-full">
          <LoadingSkeleton rows={5} />
        </div>
      </div>
    );
  }

  // Pengguna yang sudah login tidak melihat Navbar Company Profile,
  // kecuali ketika proses registrasi sedang berlangsung.
  const isAuthenticatedArea =
    Boolean(user && !isRegistering) || isDashboardRoute;

  if (isAuthenticatedArea) {
    if (!isDashboardRoute) {
      return (
        <div className="min-h-screen bg-bangbin-gray p-8 max-w-4xl mx-auto flex items-center">
          <div className="w-full">
            <LoadingSkeleton rows={5} />
          </div>
        </div>
      );
    }

    return (
      <AnimatePresence mode="wait">
        <motion.div
          key={currentPath}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: 0.16,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar
        currentPath={currentPath}
        onNavigate={navigate}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPath}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{
              duration: 0.16,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AuthProvider>
            <AppRouter />
          </AuthProvider>
        </ToastProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
