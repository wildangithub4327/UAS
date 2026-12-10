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
  if (BASE_PREFIX && (clean === BASE_PREFIX || clean.startsWith(`${BASE_PREFIX}/`))) {
    const stripped = clean.slice(BASE_PREFIX.length);
    return normalizePath(stripped || '/');
  }
  return clean;
}

function withBasePath(routePath: string): string {
  const clean = normalizePath(routePath);
  if (!BASE_PREFIX) return clean;
  return clean === '/' ? `${BASE_PREFIX}/` : `${BASE_PREFIX}${clean}`;
}

function AppRouter() {
  const { authReady, roleLoading, partnerLoading, user, isAdmin, partner, isRegistering } =
    useAuth();
  const [currentPath, setCurrentPath] = useState<string>(() =>
    stripBasePath(window.location.pathname)
  );

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(stripBasePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string, options?: { replace?: boolean }) => {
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
  }, []);

  const isDashboardRoute = currentPath === '/mitra' || currentPath === '/admin';

  const isResolvingAuth = !authReady || roleLoading || partnerLoading;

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
