import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ShieldAlert, UserPlus } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { createPartnerRegistration } from '@/src/lib/firestoreService';
import {
  BUSINESS_TYPES,
  mapFirebaseErrorMessage,
  resolveAccountDestination,
  VALIDATION_LIMITS,
} from '@/src/lib/validation';
import type { BusinessType } from '@/src/types/bangbin';
import {
  Button,
  Card,
  Input,
  LoadingSkeleton,
  Modal,
  PasswordInput,
  Select,
  Textarea,
} from '@/src/components/ui/DesignSystem';

const BANGBIN_AUTH_LOGO_PATH = `${import.meta.env.BASE_URL}assets/aistudio/IMG_20261017_123444_283.jpg_35be5faf.jpeg`;

export function DaftarMitraPage({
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
    setIsRegistering,
    signInWithGoogle,
    registerWithEmail,
    logout,
  } = useAuth();
  const { showToast } = useToast();

  // Form Fields sesuai spesifikasi Registrasi Mitra
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('Bank Sampah');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [memberCount, setMemberCount] = useState('10');
  const [picName, setPicName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [registrationSuccessOpen, setRegistrationSuccessOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    return () => {
      setIsRegistering(false);
    };
  }, [setIsRegistering]);

  useEffect(() => {
    if (submitting || registrationSuccessOpen) return;
    if (user?.email && !email) setEmail(user.email);
    if (user?.displayName && !picName) setPicName(user.displayName);
  }, [user, email, picName, submitting, registrationSuccessOpen]);

  const isResolvingAuth = !authReady || (!submitting && !registrationSuccessOpen && (roleLoading || partnerLoading));

  useEffect(() => {
    if (isResolvingAuth || submitting || registrationSuccessOpen) return;
    if (isAdmin) {
      setIsRegistering(false);
      onNavigate('/admin', { replace: true });
      return;
    }
    if (partner) {
      setIsRegistering(false);
      onNavigate(
        resolveAccountDestination({
          hasUser: true,
          isAdmin: false,
          partnerStatus: partner.status,
        }),
        { replace: true }
      );
    }
  }, [isResolvingAuth, submitting, registrationSuccessOpen, isAdmin, partner, setIsRegistering, onNavigate]);

  const validateForm = (needsAccountCreation: boolean) => {
    const errs: Record<string, string> = {};

    if (businessName.trim().length < VALIDATION_LIMITS.businessName.min) {
      errs.businessName = 'Nama instansi minimal 2 karakter.';
    }
    if (address.trim().length < VALIDATION_LIMITS.address.min) {
      errs.address = 'Alamat lengkap minimal 5 karakter.';
    }
    if (city.trim().length < VALIDATION_LIMITS.city.min) {
      errs.city = 'Nama kota/kabupaten minimal 2 karakter.';
    }
    const members = Number(memberCount);
    if (Number.isNaN(members) || members < 1 || members > 100000) {
      errs.memberCount = 'Masukkan jumlah anggota minimal 1 orang.';
    }
    if (picName.trim().length < VALIDATION_LIMITS.picName.min) {
      errs.picName = 'Nama penanggung jawab minimal 2 karakter.';
    }
    if (!VALIDATION_LIMITS.phone.pattern.test(phone.trim())) {
      errs.phone = 'Masukkan nomor WhatsApp valid (8–25 digit).';
    }
    if (!VALIDATION_LIMITS.email.pattern.test(email.trim())) {
      errs.email = 'Masukkan alamat email yang valid.';
    }
    if (needsAccountCreation) {
      if (password.length < 6) {
        errs.password = 'Password minimal 6 karakter.';
      }
      if (confirmPassword !== password) {
        errs.confirmPassword = 'Konfirmasi password tidak cocok dengan password.';
      }
    }
    if (!agreed) {
      errs.agreed = 'Anda harus menyetujui syarat dan ketentuan kemitraan BangBin.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || googleLoading || registrationSuccessOpen) return;
    setErrorMsg(null);

    const needsAccountCreation = !user;
    if (!validateForm(needsAccountCreation)) {
      setErrorMsg('Mohon periksa kembali isian formulir yang ditandai.');
      return;
    }

    setSubmitting(true);
    setIsRegistering(true);
    let createdAuthSession = false;
    try {
      let targetUid = user?.uid;
      let targetEmail = user?.email || email.trim();

      if (!targetUid) {
        const createdUser = await registerWithEmail(picName, email, password);
        targetUid = createdUser.uid;
        targetEmail = createdUser.email || email.trim();
        createdAuthSession = true;
      }

      const membersNum = Math.max(1, Number(memberCount) || 1);
      await createPartnerRegistration({
        uid: targetUid,
        email: targetEmail,
        businessName,
        picName,
        phone,
        address,
        city,
        businessType,
        capacityKgPerMonth: Math.min(1000000, membersNum * 15),
        notes: `Jumlah Anggota: ${membersNum} orang`,
      });

      // Pastikan registrasi tidak meninggalkan sesi login aktif; pengguna harus login secara terpisah
      await logout();

      setPassword('');
      setConfirmPassword('');
      setRegistrationSuccessOpen(true);
    } catch (err) {
      if (createdAuthSession) {
        try {
          await logout();
        } catch {
          // Ignore signOut cleanup error
        }
      }
      const msg = mapFirebaseErrorMessage(err);
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setIsRegistering(false);
      setSubmitting(false);
    }
  };

  const handleGoToLoginAfterSuccess = () => {
    setRegistrationSuccessOpen(false);
    onNavigate('/login', { replace: true });
  };

  const handleGoogleConnect = async () => {
    if (submitting || googleLoading) return;
    setGoogleLoading(true);
    setIsRegistering(true);
    setErrorMsg(null);
    try {
      await signInWithGoogle();
      showToast('Akun Google terhubung. Lengkapi profil instansi lalu klik Daftar.', 'info');
    } catch (err) {
      setIsRegistering(false);
      const msg = mapFirebaseErrorMessage(err);
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setGoogleLoading(false);
    }
  };

  if (isResolvingAuth) {
    return (
      <div className="min-h-[82vh] bg-bangbin-gray/60 py-14 px-4 flex items-center justify-center">
        <div className="max-w-[680px] w-full">
          <Card className="p-8 rounded-2xl">
            <LoadingSkeleton rows={5} />
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[82vh] bg-gradient-to-b from-bangbin-green-light/70 via-white to-bangbin-gray/60 py-10 sm:py-14 px-4 flex items-center justify-center">
      <div className="max-w-[1140px] w-full bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Panel Kiri: Logo & Informasi Kemitraan BangBin */}
        <aside className="lg:col-span-4 bg-bangbin-green text-white p-7 sm:p-9 flex flex-col justify-between gap-8">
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
                Program Kemitraan Resmi
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold leading-snug text-white">
                Bergabung Jadi Mitra Pengumpul BangBin
              </h2>
              <p className="text-sm text-white/85 leading-relaxed">
                Daftarkan bank sampah, UMKM, sekolah, atau komunitas Anda untuk terhubung ke
                armada penjemputan plastik BangBin.
              </p>
            </div>
          </div>

          <div className="space-y-4 pt-5 border-t border-white/15">
            <p className="text-xs font-extrabold text-bangbin-green-soft">
              Alur Pendaftaran Mitra
            </p>
            <ol className="space-y-2.5 text-xs sm:text-sm text-white/90 font-semibold">
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-bangbin-green-soft font-bold shrink-0">01.</span>
                <span>Lengkapi data instansi & penanggung jawab</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-bangbin-green-soft font-bold shrink-0">02.</span>
                <span>Tim Admin BangBin meninjau & menyetujui akun</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-bangbin-green-soft font-bold shrink-0">03.</span>
                <span>Akses Dashboard Mitra & jadwalkan pickup plastik</span>
              </li>
            </ol>
          </div>
        </aside>

        {/* Panel Kanan: Formulir Registrasi */}
        <div className="lg:col-span-8 p-6 sm:p-10">
          <div className="mb-7">
            <h1 className="text-2xl sm:text-[28px] font-extrabold text-bangbin-ink leading-tight">
              Registrasi Mitra BangBin
            </h1>
            <p className="text-sm text-bangbin-muted mt-1.5 leading-relaxed">
              Status awal akun adalah Pending hingga diverifikasi Admin sebelum fitur pickup aktif.
            </p>
          </div>

          {isAdmin ? (
            <div className="text-center py-6 space-y-4 bg-bangbin-green-light/50 rounded-2xl p-6">
              <ShieldAlert className="w-11 h-11 text-bangbin-green mx-auto" />
              <h2 className="text-lg font-extrabold text-bangbin-ink">
                Anda Masuk Sebagai Administrator
              </h2>
              <p className="text-sm text-bangbin-muted max-w-md mx-auto">
                Akun administrator digunakan untuk meninjau dan menyetujui pendaftaran mitra.
              </p>
              <Button variant="primary" onClick={() => onNavigate('/admin')}>
                Buka Dashboard Admin
              </Button>
            </div>
          ) : (
            <>
              {user && (
                <div className="mb-5 rounded-xl bg-bangbin-green-light/70 border border-bangbin-green/20 px-4 py-3 text-xs font-bold text-bangbin-green flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Akun terhubung: {user.email}</span>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {/* Identitas Instansi */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Nama Instansi"
                    placeholder="Contoh: Bank Sampah Melati"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    error={errors.businessName}
                    maxLength={VALIDATION_LIMITS.businessName.max}
                    required
                  />
                  <Select
                    label="Kategori Mitra"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value as BusinessType)}
                    options={BUSINESS_TYPES.map((t) => ({ value: t, label: t }))}
                    required
                  />
                </div>

                <Textarea
                  label="Alamat"
                  rows={2}
                  placeholder="Alamat lengkap instansi atau lokasi pengumpulan..."
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  error={errors.address}
                  maxLength={VALIDATION_LIMITS.address.max}
                  required
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Kota"
                    placeholder="Contoh: Jakarta Selatan"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    error={errors.city}
                    maxLength={VALIDATION_LIMITS.city.max}
                    required
                  />
                  <Input
                    label="Jumlah Anggota"
                    type="number"
                    min={1}
                    max={100000}
                    placeholder="Contoh: 15"
                    value={memberCount}
                    onChange={(e) => setMemberCount(e.target.value)}
                    error={errors.memberCount}
                    required
                  />
                </div>

                {/* Kontak Penanggung Jawab */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Nama Penanggung Jawab"
                    placeholder="Nama lengkap PIC"
                    value={picName}
                    onChange={(e) => setPicName(e.target.value)}
                    error={errors.picName}
                    maxLength={VALIDATION_LIMITS.picName.max}
                    required
                  />
                  <Input
                    label="Nomor WhatsApp"
                    type="tel"
                    placeholder="Contoh: 081234567890"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    error={errors.phone}
                    maxLength={VALIDATION_LIMITS.phone.max}
                    required
                  />
                </div>

                {/* Akun Autentikasi */}
                <Input
                  label="Email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@instansi.id"
                  value={email}
                  disabled={Boolean(user)}
                  onChange={(e) => setEmail(e.target.value)}
                  error={errors.email}
                  maxLength={VALIDATION_LIMITS.email.max}
                  required
                />

                {!user && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <PasswordInput
                      label="Password"
                      autoComplete="new-password"
                      placeholder="Minimal 6 karakter"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      error={errors.password}
                      required
                    />
                    <PasswordInput
                      label="Konfirmasi Password"
                      autoComplete="new-password"
                      placeholder="Ulangi password Anda"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      error={errors.confirmPassword}
                      required
                    />
                  </div>
                )}

                {/* Checkbox Persetujuan */}
                <div className="pt-1">
                  <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm text-bangbin-ink leading-relaxed">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-bangbin-green rounded shrink-0"
                    />
                    <span>
                      Saya menyatakan data yang diisi benar dan menyetujui ketentuan program
                      kemitraan BangBin.
                    </span>
                  </label>
                  {errors.agreed && (
                    <p className="text-xs font-semibold text-red-600 mt-1.5">{errors.agreed}</p>
                  )}
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="orange"
                    size="lg"
                    className="w-full"
                    loading={submitting}
                    disabled={googleLoading}
                    icon={<UserPlus className="w-4 h-4" />}
                  >
                    Daftar
                  </Button>
                </div>
              </form>

              {!user && (
                <>
                  <div className="my-6 flex items-center gap-3">
                    <div className="h-px flex-1 bg-slate-200" />
                    <span className="text-xs font-bold text-bangbin-muted">atau</span>
                    <div className="h-px flex-1 bg-slate-200" />
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="w-full"
                    loading={googleLoading}
                    disabled={submitting}
                    onClick={handleGoogleConnect}
                  >
                    Hubungkan Akun Google
                  </Button>
                </>
              )}

              <p className="mt-7 pt-5 border-t border-slate-100 text-center text-sm text-bangbin-muted">
                Sudah memiliki akun mitra?{' '}
                <a
                  href="/login"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/login');
                  }}
                  className="font-extrabold text-bangbin-green hover:text-bangbin-orange transition-colors"
                >
                  Masuk di sini
                </a>
              </p>
            </>
          )}
        </div>
      </div>

      {/* Popup Registrasi Berhasil */}
      <Modal
        isOpen={registrationSuccessOpen}
        onClose={handleGoToLoginAfterSuccess}
        title="Registrasi Berhasil!"
        maxWidth="max-w-md"
      >
        <div className="text-center space-y-5 pt-1">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-bangbin-green-light text-bangbin-green flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <p className="text-sm text-bangbin-ink leading-relaxed font-medium">
            Akun Anda berhasil didaftarkan. Silakan login untuk melanjutkan ke Dashboard Mitra.
          </p>
          <div className="pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="primary"
              size="lg"
              className="w-full"
              onClick={handleGoToLoginAfterSuccess}
            >
              Login Sekarang
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
