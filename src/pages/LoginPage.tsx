
import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, LogIn } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import {
  mapFirebaseErrorMessage,
  resolveAccountDestination,
  VALIDATION_LIMITS,
} from '@/src/lib/validation';
import {
  Button,
  Input,
  LoadingSkeleton,
  PasswordInput,
} from '@/src/components/ui/DesignSystem';

const BANGBIN_AUTH_LOGO_PATH = `${import.meta.env.BASE_URL}assets/aistudio/IMG_20261017_123444_283.jpg_35be5faf.jpeg`;

export function LoginPage({
  onNavigate,
}: {
  onNavigate: (path: string, options?: { replace?: boolean }) => void;
}) {
  const {
    authReady,
    roleLoading,
    user,
    isAdmin,
    partner,
    partnerLoading,
    signInWithGoogle,
    signInWithEmail,
  } = useAuth();

  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  const justLoggedInRef = useRef(false);

  const isResolvingAuth =
    !authReady || roleLoading || partnerLoading;

  useEffect(() => {
    if (isResolvingAuth || !user) return;

    if (justLoggedInRef.current) {
      justLoggedInRef.current = false;

      if (isAdmin) {
        showToast(
          'Berhasil masuk ke Dashboard Admin.',
          'success'
        );
      } else if (partner?.status === 'Approved') {
        showToast(
          'Berhasil masuk ke Dashboard Mitra.',
          'success'
        );
      } else if (partner?.status === 'Pending') {
        showToast(
          'Login berhasil. Akun Anda masih menunggu persetujuan Admin.',
          'info'
        );
      } else if (partner?.status === 'Rejected') {
        showToast(
          'Pendaftaran akun mitra Anda ditolak.',
          'error'
        );
      } else if (partner?.status === 'Suspended') {
        showToast(
          'Akun mitra Anda sedang ditangguhkan.',
          'error'
        );
      } else {
        showToast(
          'Data profil mitra belum lengkap. Silakan lengkapi pendaftaran.',
          'info'
        );
      }
    }

    const dest = resolveAccountDestination({
      hasUser: true,
      isAdmin,
      partnerStatus: partner?.status ?? null,
    });

    onNavigate(dest, { replace: true });
  }, [
    isResolvingAuth,
    user,
    isAdmin,
    partner?.status,
    onNavigate,
    showToast,
  ]);

  const validate = () => {
    const errs: {
      email?: string;
      password?: string;
    } = {};

    if (!VALIDATION_LIMITS.email.pattern.test(email.trim())) {
      errs.email = 'Masukkan alamat email yang valid.';
    }

    if (password.length < 6) {
      errs.password = 'Kata sandi minimal 6 karakter.';
    }

    setFieldErrors(errs);

    return Object.keys(errs).length === 0;
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (loading || googleLoading) return;

    setErrorMsg(null);

    if (!validate()) return;

    setLoading(true);
    justLoggedInRef.current = true;

    try {
      await signInWithEmail(email, password);
    } catch (err) {
      justLoggedInRef.current = false;

      const msg = mapFirebaseErrorMessage(err);

      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (loading || googleLoading) return;

    setGoogleLoading(true);
    justLoggedInRef.current = true;
    setErrorMsg(null);

    try {
      await signInWithGoogle();
    } catch (err) {
      justLoggedInRef.current = false;

      const msg = mapFirebaseErrorMessage(err);

      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] bg-gradient-to-b from-bangbin-green-light/70 via-white to-bangbin-gray/60 py-10 sm:py-14 px-4 flex items-center justify-center">
      <div className="max-w-[980px] w-full bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Panel Kiri: Logo & Identitas BangBin */}
        <aside className="lg:col-span-5 bg-bangbin-green text-white p-7 sm:p-9 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div className="bg-white rounded-2xl px-6 py-4 aspect-[16/10] w-full overflow-hidden flex items-center justify-center shadow-xs">
              <img
                src={BANGBIN_AUTH_LOGO_PATH}
                alt="BangBin Plastic Recycling Solutions"
                className="w-full h-full object-contain scale-[1.55]"
              />
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-extrabold text-bangbin-green-soft tracking-wide">
                Portal Mitra & Pengelola
              </p>

              <h2 className="text-xl sm:text-2xl font-extrabold leading-snug text-white">
                Kelola Setoran & Penjemputan Plastik Lebih Mudah
              </h2>

              <p className="text-sm text-white/85 leading-relaxed">
                Masuk dengan akun terdaftar untuk mengakses jadwal pickup,
                memantau tonase plastik, dan mengelola operasional kemitraan BangBin.
              </p>
            </div>
          </div>

          <ul className="space-y-2.5 pt-5 border-t border-white/15 text-xs sm:text-sm text-white/90 font-semibold">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-bangbin-green-soft shrink-0" />
              <span>Penjadwalan pickup armada secara real-time</span>
            </li>

            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-bangbin-green-soft shrink-0" />
              <span>Pantauan status verifikasi dan riwayat tonase</span>
            </li>

            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-bangbin-green-soft shrink-0" />
              <span>Terhubung langsung dengan tim operasional pusat</span>
            </li>
          </ul>
        </aside>

        {/* Panel Kanan: Form Login */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <div className="mb-7">
            <h1 className="text-2xl sm:text-[28px] font-extrabold text-bangbin-ink leading-tight">
              Masuk ke Akun Anda
            </h1>

            <p className="text-sm text-bangbin-muted mt-1.5 leading-relaxed">
              Gunakan email & password terdaftar atau masuk dengan akun Google Anda.
            </p>
          </div>

          {isResolvingAuth || user ? (
            <div className="py-6 space-y-3">
              <LoadingSkeleton rows={3} />

              <p className="text-center text-xs font-bold text-bangbin-muted">
                Memverifikasi peran dan mengarahkan ke halaman tujuan...
              </p>
            </div>
          ) : (
            <>
              {errorMsg && (
                <div
                  role="alert"
                  className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form
                onSubmit={handleEmailLogin}
                className="space-y-4"
                noValidate
              >
                <Input
                  label="Email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@instansi.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={fieldErrors.email}
                  required
                />

                <PasswordInput
                  label="Password"
                  autoComplete="current-password"
                  placeholder="Masukkan password Anda"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={fieldErrors.password}
                  required
                />

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="orange"
                    size="lg"
                    className="w-full"
                    loading={loading}
                    disabled={googleLoading}
                    icon={<LogIn className="w-4 h-4" />}
                  >
                    Login
                  </Button>
                </div>
              </form>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />

                <span className="text-xs font-bold text-bangbin-muted">
                  atau
                </span>

                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                loading={googleLoading}
                disabled={loading}
                onClick={handleGoogleLogin}
              >
                Masuk dengan Google
              </Button>

              <p className="mt-7 pt-5 border-t border-slate-100 text-center text-sm text-bangbin-muted">
                Belum memiliki akun mitra?{' '}
                <a
                  href="/daftar-mitra"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/daftar-mitra');
                  }}
                  className="font-extrabold text-bangbin-green hover:text-bangbin-orange transition-colors"
                >
                  Daftar di sini
                </a>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
