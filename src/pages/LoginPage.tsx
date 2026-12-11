
import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Eye, EyeOff, Lock, Mail, ArrowRight, Recycle } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { resolveAccountDestination } from '@/src/lib/validation';

interface LoginPageProps {
  onNavigate: (path: string, options?: { replace?: boolean }) => void;
}

export function LoginPage({ onNavigate }: LoginPageProps) {
  const { user, isAdmin, authReady, roleLoading, loginWithEmail, loginWithGoogle } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  useEffect(() => {
    if (!authReady || roleLoading || !user) return;

    const destination = resolveAccountDestination({
      hasUser: true,
      isAdmin,
    });

    onNavigate(destination, { replace: true });
  }, [authReady, roleLoading, user, isAdmin, onNavigate]);

  const handleEmailLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!email.trim() || !password) {
      showToast('Masukkan email dan kata sandi terlebih dahulu.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await loginWithEmail(email.trim(), password);
      showToast('Login berhasil. Mengarahkan ke dashboard...', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal masuk. Silakan coba kembali.';
      showToast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
      showToast('Login Google berhasil.', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login Google gagal.';
      showToast(message, 'error');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bangbin-gray flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 mb-5"
          >
            <div className="w-12 h-12 rounded-2xl bg-bangbin-green text-white flex items-center justify-center">
              <Recycle size={26} />
            </div>
            <span className="text-2xl font-bold text-bangbin-dark">BangBin</span>
          </button>
          <h1 className="text-2xl font-bold text-bangbin-dark">Selamat Datang Kembali</h1>
          <p className="text-gray-500 mt-2">Masuk untuk melanjutkan ke Dashboard Mitra BangBin.</p>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-7 sm:p-8">
          <form onSubmit={handleEmailLogin} className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@email.com"
                  autoComplete="email"
                  required
                  className="w-full rounded-xl border border-gray-200 py-3.5 pl-11 pr-4 outline-none transition focus:border-bangbin-green focus:ring-2 focus:ring-bangbin-green/10"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-2">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Masukkan kata sandi"
                  autoComplete="current-password"
                  required
                  className="w-full rounded-xl border border-gray-200 py-3.5 pl-11 pr-12 outline-none transition focus:border-bangbin-green focus:ring-2 focus:ring-bangbin-green/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || isGoogleLoading}
              className="w-full rounded-xl bg-bangbin-green text-white font-semibold py-3.5 flex items-center justify-center gap-2 transition hover:bg-bangbin-green-dark disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Memproses...' : 'Masuk'}
              {!isSubmitting && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="flex items-center gap-3 my-6">
            <div className="h-px bg-gray-200 flex-1" />
            <span className="text-xs text-gray-400">ATAU</span>
            <div className="h-px bg-gray-200 flex-1" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isGoogleLoading || isSubmitting}
            className="w-full rounded-xl border border-gray-200 text-gray-700 font-semibold py-3.5 flex items-center justify-center gap-3 transition hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <svg viewBox="0 0 48 48" className="w-5 h-5" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.28 5.65c4.25-3.92 7.49-9.72 7.49-17.3z" />
              <path fill="#FBBC05" d="M10.54 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.96 23.96 0 0 0 0 21.56l7.98-6.19z" />
              <path fill="#34A853" d="M24 48c6.47 0 11.9-2.13 15.86-5.8l-7.28-5.65c-2.02 1.35-4.6 2.15-8.58 2.15-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
            </svg>
            {isGoogleLoading ? 'Menghubungkan...' : 'Masuk dengan Google'}
          </button>

          <p className="text-center text-sm text-gray-500 mt-7">
            Belum memiliki akun?{' '}
            <button
              type="button"
              onClick={() => onNavigate('/daftar-mitra')}
              className="font-semibold text-bangbin-green hover:underline"
            >
              Daftar Mitra
            </button>
          </p>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Dengan masuk, Anda menyetujui ketentuan penggunaan layanan BangBin.
        </p>
      </motion.div>
    </div>
  );
}
