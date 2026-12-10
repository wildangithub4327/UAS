import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Clock,
  LogOut,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { resolveAccountDestination } from '@/src/lib/validation';
import { BANGBIN_LOGO_PATH } from '@/src/components/layout/Navbar';
import { Button, Card, LoadingSkeleton, StatusIndicator } from '@/src/components/ui/DesignSystem';

type StatusPageMode = 'pending' | 'rejected' | 'suspended' | 'access-issue';

export function AccountStatusPage({
  mode,
  onNavigate,
}: {
  mode: StatusPageMode;
  onNavigate: (path: string, options?: { replace?: boolean }) => void;
}) {
  const {
    authReady,
    roleLoading,
    partnerLoading,
    profileError,
    user,
    isAdmin,
    partner,
    setIsRegistering,
    refreshProfile,
    logout,
  } = useAuth();
  const { showToast } = useToast();
  const [refreshing, setRefreshing] = useState(false);

  const isLoading = !authReady || roleLoading || partnerLoading;

  useEffect(() => {
    if (isLoading) return;
    const expectedPath = resolveAccountDestination({
      hasUser: Boolean(user),
      isAdmin,
      partnerStatus: partner?.status ?? null,
    });

    const currentExpectedMap: Record<StatusPageMode, string> = {
      pending: '/menunggu-persetujuan',
      rejected: '/pendaftaran-ditolak',
      suspended: '/akun-ditangguhkan',
      'access-issue': '/akses-bermasalah',
    };

    if (expectedPath !== currentExpectedMap[mode]) {
      onNavigate(expectedPath, { replace: true });
    }
  }, [isLoading, user, isAdmin, partner?.status, mode, onNavigate]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshProfile();
      showToast('Status akun telah diperbarui.', 'info');
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast('Anda telah keluar dari akun.', 'info');
    onNavigate('/', { replace: true });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bangbin-gray p-8 max-w-2xl mx-auto flex items-center">
        <div className="w-full">
          <LoadingSkeleton rows={5} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-bangbin-green-light/70 via-white to-bangbin-gray/60 py-10 px-4 flex items-center justify-center">
      <div className="max-w-[520px] w-full">
        <Card className="p-6 sm:p-9 rounded-2xl shadow-sm text-center space-y-6">
          <img
            src={BANGBIN_LOGO_PATH}
            alt="BangBin"
            className="h-11 w-auto mx-auto object-contain"
          />

          {mode === 'pending' && partner && (
            <>
              <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
                <Clock className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-center">
                  <StatusIndicator status="Pending" />
                </div>
                <h1 className="text-2xl font-extrabold text-bangbin-ink">
                  Akun Belum Disetujui
                </h1>
                <p className="text-sm text-bangbin-muted leading-relaxed">
                  Akun mitra untuk <strong>{partner.businessName}</strong> ({partner.email}) belum
                  disetujui oleh Admin BangBin. Fitur pickup dan Dashboard Mitra akan otomatis aktif
                  setelah pendaftaran disetujui.
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100 text-left text-xs space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-bold text-bangbin-muted">Kategori</span>
                  <span className="font-extrabold text-bangbin-ink text-right">{partner.businessType}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-bold text-bangbin-muted">Wilayah</span>
                  <span className="font-extrabold text-bangbin-ink text-right">{partner.city}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-bold text-bangbin-muted">Penanggung Jawab</span>
                  <span className="font-extrabold text-bangbin-ink text-right">{partner.picName}</span>
                </div>
              </div>
            </>
          )}

          {mode === 'rejected' && partner && (
            <>
              <div className="mx-auto w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center">
                <XCircle className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-center">
                  <StatusIndicator status="Rejected" />
                </div>
                <h1 className="text-2xl font-extrabold text-bangbin-ink">
                  Pendaftaran Kemitraan Ditolak
                </h1>
                <p className="text-sm text-bangbin-muted leading-relaxed">
                  Mohon maaf, pengajuan mitra untuk <strong>{partner.businessName}</strong> belum
                  dapat disetujui saat ini.
                </p>
              </div>
              {partner.rejectionReason && (
                <div className="pt-4 border-t border-slate-100 text-left text-xs text-red-900">
                  <p className="font-extrabold mb-1 text-red-700">Alasan dari Admin:</p>
                  <p className="leading-relaxed">{partner.rejectionReason}</p>
                </div>
              )}
            </>
          )}

          {mode === 'suspended' && partner && (
            <>
              <div className="mx-auto w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center">
                <Ban className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-center">
                  <StatusIndicator status="Suspended" />
                </div>
                <h1 className="text-2xl font-extrabold text-bangbin-ink">
                  Akun Mitra Ditangguhkan
                </h1>
                <p className="text-sm text-bangbin-muted leading-relaxed">
                  Akses operasional untuk <strong>{partner.businessName}</strong> sedang
                  ditangguhkan sementara oleh Admin BangBin. Silakan hubungi tim kami melalui
                  halaman Kontak untuk klarifikasi lebih lanjut.
                </p>
              </div>
            </>
          )}

          {mode === 'access-issue' && (() => {
            const isPermissionError = Boolean(
              profileError &&
                (profileError.toLowerCase().includes('permission') ||
                  profileError.toLowerCase().includes('insufficient permissions'))
            );

            return (
              <>
                <div className="mx-auto w-14 h-14 rounded-2xl bg-bangbin-orange-light border border-bangbin-orange/20 text-bangbin-orange flex items-center justify-center">
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <div className="space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-bangbin-orange">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      {isPermissionError
                        ? 'Izin Akses Firestore Ditolak (Security Rules)'
                        : 'Status Akun Mitra'}
                    </span>
                  </div>
                  <h1 className="text-2xl font-extrabold text-bangbin-ink">
                    {isPermissionError ? 'Izin Firestore Belum Aktif' : 'Akun Belum Disetujui'}
                  </h1>
                  {isPermissionError ? (
                    <p className="text-sm text-bangbin-muted leading-relaxed">
                      Autentikasi berhasil untuk <strong>{user?.email}</strong> (UID:{' '}
                      <span className="font-mono text-xs">{user?.uid}</span>), namun Firestore
                      database <span className="font-mono text-xs">(default)</span> menolak
                      pembacaan <span className="font-mono text-xs">users/{user?.uid}</span>.
                      Pastikan isi file <span className="font-mono text-xs">firestore.rules</span>{' '}
                      telah dipublikasikan pada database <span className="font-mono text-xs">(default)</span>{' '}
                      di Firebase Console.
                    </p>
                  ) : (
                    <p className="text-sm text-bangbin-muted leading-relaxed">
                      Akun <strong>{user?.email}</strong> belum disetujui atau data pendaftaran
                      mitranya belum lengkap di sistem BangBin. Silakan lengkapi pendaftaran mitra
                      atau tunggu verifikasi Admin.
                    </p>
                  )}
                  {profileError && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3 text-left break-words">
                      Detail Firestore: {profileError}
                    </p>
                  )}
                </div>
              </>
            );
          })()}

          {(mode === 'rejected' || mode === 'suspended') && (
            <div className="pt-4 border-t border-slate-100 text-left text-xs text-bangbin-muted space-y-1">
              <p className="font-extrabold text-bangbin-ink">Butuh Bantuan atau Klarifikasi?</p>
              <p>
                Hubungi tim BangBin melalui email{' '}
                <strong className="text-bangbin-ink">halo@bangbin.id</strong> atau telepon{' '}
                <strong className="text-bangbin-ink tabular-nums">+62 21 7888 4510</strong>.
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            {mode === 'access-issue' && !profileError && user && !isAdmin && !partner && (
              <Button
                variant="orange"
                className="w-full"
                onClick={() => {
                  setIsRegistering(true);
                  onNavigate('/daftar-mitra');
                }}
              >
                Lengkapi Pendaftaran Mitra
              </Button>
            )}
            <div
              className={`grid gap-2.5 ${
                mode === 'pending' || mode === 'access-issue'
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1'
              }`}
            >
              {(mode === 'pending' || mode === 'access-issue') && (
                <Button
                  variant="primary"
                  className="w-full"
                  onClick={handleRefresh}
                  loading={refreshing}
                  icon={<RefreshCw className="w-4 h-4" />}
                >
                  Periksa Status
                </Button>
              )}
              <Button
                variant="outline"
                className="w-full text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200"
                onClick={handleLogout}
                icon={<LogOut className="w-4 h-4" />}
              >
                Keluar
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
