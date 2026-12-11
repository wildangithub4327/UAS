
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Leaf,
  LogOut,
  MapPin,
  Package,
  Phone,
  Plus,
  Recycle,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import {
  createPickupRequest,
  fetchPartnerDashboardData,
  fetchPartnerPickupHistory,
} from '@/src/lib/firestoreService';
import {
  formatShortDateId,
  mapFirebaseErrorMessage,
  PLASTIC_TYPES,
  VALIDATION_LIMITS,
} from '@/src/lib/validation';
import {
  Button,
  Input,
  LoadingSkeleton,
  Select,
  Textarea,
} from '@/src/components/ui/DesignSystem';
import type { PickupRequest } from '@/src/types/bangbin';

type DashboardData = {
  totalCollectedKg: number;
  totalPickup: number;
  monthlyCollectedKg: number;
  recentPickups: PickupRequest[];
};

type PickupForm = {
  plasticType: string;
  estimatedWeightKg: string;
  preferredDate: string;
  preferredTime: string;
  address: string;
  notes: string;
};

const EMPTY_PICKUP_FORM: PickupForm = {
  plasticType: PLASTIC_TYPES[0],
  estimatedWeightKg: '',
  preferredDate: '',
  preferredTime: '',
  address: '',
  notes: '',
};

export function MitraDashboardPage({
  onNavigate,
}: {
  onNavigate: (path: string, options?: { replace?: boolean }) => void;
}) {
  const {
    authReady,
    roleLoading,
    partnerLoading,
    user,
    isAdmin,
    partner,
    signOut,
  } = useAuth();

  const { showToast } = useToast();

  const [dashboardData, setDashboardData] = useState<DashboardData>({
    totalCollectedKg: 0,
    totalPickup: 0,
    monthlyCollectedKg: 0,
    recentPickups: [],
  });

  const [pickupHistory, setPickupHistory] = useState<PickupRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [submittingPickup, setSubmittingPickup] = useState(false);
  const [showPickupForm, setShowPickupForm] = useState(false);
  const [pickupForm, setPickupForm] = useState<PickupForm>(EMPTY_PICKUP_FORM);
  const [activeTab, setActiveTab] = useState<'overview' | 'history'>('overview');

  const isCheckingAccess = !authReady || roleLoading || partnerLoading;

  const partnerStatusLabel =
    partner?.status === 'Approved' ? 'Mitra Aktif' : 'Belum Aktif';

  const partnerStatusClass =
    partner?.status === 'Approved'
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : 'text-amber-700 bg-amber-50 border-amber-200';

  const displayName =
    partner?.businessName ||
    user?.displayName ||
    'Mitra BangBin';

  const displayPicName =
    partner?.picName ||
    user?.displayName ||
    'Belum tersedia';

  const displayCity = partner?.city || 'Belum tersedia';

  const loadDashboard = useCallback(async () => {
    if (!user || !partner) {
      setDashboardData({
        totalCollectedKg: 0,
        totalPickup: 0,
        monthlyCollectedKg: 0,
        recentPickups: [],
      });
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const result = await fetchPartnerDashboardData(user.uid);

      setDashboardData({
        totalCollectedKg: result.totalCollectedKg ?? 0,
        totalPickup: result.totalPickup ?? 0,
        monthlyCollectedKg: result.monthlyCollectedKg ?? 0,
        recentPickups: result.recentPickups ?? [],
      });
    } catch (error) {
      showToast(mapFirebaseErrorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  }, [user, partner, showToast]);

  const loadPickupHistory = useCallback(async () => {
    if (!user || !partner) {
      setPickupHistory([]);
      return;
    }

    setHistoryLoading(true);

    try {
      const result = await fetchPartnerPickupHistory(user.uid);
      setPickupHistory(result);
    } catch (error) {
      showToast(mapFirebaseErrorMessage(error), 'error');
    } finally {
      setHistoryLoading(false);
    }
  }, [user, partner, showToast]);

  useEffect(() => {
    if (isCheckingAccess) return;

    if (!user || isAdmin) {
      setLoading(false);
      onNavigate(isAdmin ? '/admin' : '/login', { replace: true });
      return;
    }

    if (!partner) {
      setDashboardData({
        totalCollectedKg: 0,
        totalPickup: 0,
        monthlyCollectedKg: 0,
        recentPickups: [],
      });
      setLoading(false);
      return;
    }

    void loadDashboard();
  }, [isCheckingAccess, user, isAdmin, partner, loadDashboard, onNavigate]);

  useEffect(() => {
    if (activeTab === 'history' && partner) {
      void loadPickupHistory();
    }
  }, [activeTab, partner, loadPickupHistory]);

  const handleLogout = async () => {
    try {
      await signOut();
      onNavigate('/login', { replace: true });
    } catch (error) {
      showToast(mapFirebaseErrorMessage(error), 'error');
    }
  };

  const updatePickupField = (
    field: keyof PickupForm,
    value: string
  ) => {
    setPickupForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const validatePickupForm = () => {
    const weight = Number(pickupForm.estimatedWeightKg);

    if (!pickupForm.plasticType) {
      showToast('Pilih jenis plastik terlebih dahulu.', 'error');
      return false;
    }

    if (!Number.isFinite(weight) || weight <= 0) {
      showToast('Masukkan estimasi berat plastik yang valid.', 'error');
      return false;
    }

    if (!pickupForm.preferredDate) {
      showToast('Pilih tanggal penjemputan.', 'error');
      return false;
    }

    if (!VALIDATION_LIMITS.timeFormat.pattern.test(pickupForm.preferredTime)) {
      showToast('Masukkan jam penjemputan yang valid.', 'error');
      return false;
    }

    if (pickupForm.address.trim().length < 5) {
      showToast('Alamat penjemputan harus diisi dengan lengkap.', 'error');
      return false;
    }

    return true;
  };

  const handleSubmitPickup = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!user || !partner || submittingPickup) return;
    if (!validatePickupForm()) return;

    setSubmittingPickup(true);

    try {
      await createPickupRequest({
        partnerUid: user.uid,
        partnerName: partner.businessName,
        partnerEmail: partner.email,
        plasticType: pickupForm.plasticType,
        estimatedWeightKg: Number(pickupForm.estimatedWeightKg),
        preferredDate: pickupForm.preferredDate,
        preferredTime: pickupForm.preferredTime,
        address: pickupForm.address.trim(),
        notes: pickupForm.notes.trim(),
      });

      showToast('Permintaan pickup berhasil dikirim.', 'success');

      setPickupForm(EMPTY_PICKUP_FORM);
      setShowPickupForm(false);

      await loadDashboard();

      if (activeTab === 'history') {
        await loadPickupHistory();
      }
    } catch (error) {
      showToast(mapFirebaseErrorMessage(error), 'error');
    } finally {
      setSubmittingPickup(false);
    }
  };

  const formattedMonthlyWeight = useMemo(
    () => dashboardData.monthlyCollectedKg.toLocaleString('id-ID'),
    [dashboardData.monthlyCollectedKg]
  );

  if (isCheckingAccess) {
    return (
      <div className="min-h-screen bg-bangbin-gray p-8 max-w-4xl mx-auto flex items-center">
        <div className="w-full space-y-4">
          <LoadingSkeleton rows={5} />
          <p className="text-center text-sm font-semibold text-bangbin-muted">
            Memeriksa akun Anda...
          </p>
        </div>
      </div>
    );
  }

  if (!user || isAdmin) {
    return (
      <div className="min-h-screen bg-bangbin-gray p-8 max-w-4xl mx-auto flex items-center">
        <div className="w-full">
          <LoadingSkeleton rows={4} />
        </div>
      </div>
    );
  }

  if (!partner) {
    return (
      <div className="min-h-screen bg-bangbin-gray">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-bangbin-green text-white flex items-center justify-center">
                <Recycle className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-extrabold text-bangbin-ink">
                  Dashboard Mitra
                </h1>
                <p className="text-xs text-bangbin-muted">
                  BangBin Plastic Recycling Solutions
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              icon={<LogOut className="w-4 h-4" />}
            >
              Keluar
            </Button>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-bangbin-ink">
                  Selamat datang di Dashboard Mitra
                </h2>
                <p className="text-sm text-bangbin-muted">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 mb-5">
              <p className="font-bold text-amber-900 text-sm">
                Belum Aktif
              </p>
              <p className="text-sm text-amber-800 mt-1 leading-relaxed">
                Akun Anda berhasil masuk, tetapi data pendaftaran mitra belum
                ditemukan. Dashboard tetap dapat diakses. Silakan hubungi
                pengelola BangBin untuk memeriksa data pendaftaran Anda.
              </p>
            </div>

            <p className="text-sm text-bangbin-muted">
              Data profil dan informasi operasional akan ditampilkan setelah
              data mitra berhasil dimuat.
            </p>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bangbin-gray">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-bangbin-green text-white flex items-center justify-center">
              <Recycle className="w-5 h-5" />
            </div>

            <div>
              <h1 className="font-extrabold text-bangbin-ink">
                Dashboard Mitra
              </h1>
              <p className="text-xs text-bangbin-muted">
                BangBin Plastic Recycling Solutions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-extrabold ${partnerStatusClass}`}
            >
              {partnerStatusLabel}
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              icon={<LogOut className="w-4 h-4" />}
            >
              Keluar
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <p className="text-sm font-bold text-bangbin-muted mb-1">
                Selamat datang,
              </p>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-bangbin-ink">
                {displayName}
              </h2>

              <p className="text-sm text-bangbin-muted mt-2">
                {displayPicName} · {displayCity}
              </p>
            </div>

            <div
              className={`rounded-xl border px-4 py-3 ${partnerStatusClass}`}
            >
              <p className="text-xs font-bold opacity-80 mb-1">
                Status Mitra
              </p>
              <p className="font-extrabold">
                {partnerStatusLabel}
              </p>
            </div>
          </div>

          {partner.status !== 'Approved' && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <p className="font-bold text-amber-900 text-sm">
                  Mitra belum aktif
                </p>
                <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                  Status pendaftaran Anda masih belum aktif. Anda tetap dapat
                  mengakses dashboard.
                </p>
              </div>
            </div>
          )}
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-bangbin-muted">
                Total Plastik Terkumpul
              </p>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Leaf className="w-5 h-5" />
              </div>
            </div>

            {loading ? (
              <div className="mt-4">
                <LoadingSkeleton rows={1} />
              </div>
            ) : (
              <p className="text-2xl font-extrabold text-bangbin-ink mt-3">
                {dashboardData.totalCollectedKg.toLocaleString('id-ID')} kg
              </p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-bangbin-muted">
                Total Penjemputan
              </p>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
            </div>

            {loading ? (
              <div className="mt-4">
                <LoadingSkeleton rows={1} />
              </div>
            ) : (
              <p className="text-2xl font-extrabold text-bangbin-ink mt-3">
                {dashboardData.totalPickup}
              </p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-bangbin-muted">
                Plastik Bulan Ini
              </p>
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-700 flex items-center justify-center">
                <Activity className="w-5 h-5" />
              </div>
            </div>

            {loading ? (
              <div className="mt-4">
                <LoadingSkeleton rows={1} />
              </div>
            ) : (
              <p className="text-2xl font-extrabold text-bangbin-ink mt-3">
                {formattedMonthlyWeight} kg
              </p>
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-extrabold text-bangbin-ink">
                Aktivitas Kemitraan
              </h3>
              <p className="text-sm text-bangbin-muted mt-1">
                Kelola permintaan pickup dan pantau riwayat penjemputan.
              </p>
            </div>

            <Button
              variant="orange"
              onClick={() => setShowPickupForm(true)}
              icon={<Plus className="w-4 h-4" />}
            >
              Ajukan Pickup
            </Button>
          </div>

          <div className="flex gap-2 px-5 sm:px-6 pt-4">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 rounded-lg text-sm font-bold ${
                activeTab === 'overview'
                  ? 'bg-bangbin-green text-white'
                  : 'text-bangbin-muted hover:bg-slate-100'
              }`}
            >
              Ringkasan
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`px-4 py-2 rounded-lg text-sm font-bold ${
                activeTab === 'history'
                  ? 'bg-bangbin-green text-white'
                  : 'text-bangbin-muted hover:bg-slate-100'
              }`}
            >
              Riwayat Pickup
            </button>
          </div>

          <div className="p-5 sm:p-6">
            {activeTab === 'overview' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="font-extrabold text-bangbin-ink">
                    Pickup Terbaru
                  </h4>

                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className="text-xs font-bold text-bangbin-green hover:underline flex items-center gap-1"
                  >
                    Lihat semua
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                {loading ? (
                  <LoadingSkeleton rows={3} />
                ) : dashboardData.recentPickups.length === 0 ? (
                  <div className="text-center py-10">
                    <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                    <p className="font-bold text-bangbin-ink">
                      Belum ada permintaan pickup
                    </p>
                    <p className="text-sm text-bangbin-muted mt-1">
                      Ajukan pickup pertama Anda melalui tombol di atas.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {dashboardData.recentPickups.map((pickup) => (
                      <div
                        key={pickup.id}
                        className="border border-slate-100 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-bangbin-ink">
                            {pickup.plasticType}
                          </p>
                          <p className="text-xs text-bangbin-muted mt-1">
                            {formatShortDateId(pickup.preferredDate)} ·{' '}
                            {pickup.preferredTime}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-sm font-extrabold text-bangbin-ink">
                            {pickup.estimatedWeightKg} kg
                          </span>
                          <span className="text-xs font-bold rounded-full bg-slate-100 px-3 py-1">
                            {pickup.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <h4 className="font-extrabold text-bangbin-ink">
                  Riwayat Penjemputan
                </h4>

                {historyLoading ? (
                  <LoadingSkeleton rows={4} />
                ) : pickupHistory.length === 0 ? (
                  <div className="text-center py-10">
                    <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                    <p className="font-bold text-bangbin-ink">
                      Belum ada riwayat pickup
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="text-xs text-bangbin-muted border-b border-slate-100">
                          <th className="py-3 pr-4">Tanggal</th>
                          <th className="py-3 pr-4">Jenis Plastik</th>
                          <th className="py-3 pr-4">Berat</th>
                          <th className="py-3">Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {pickupHistory.map((pickup) => (
                          <tr
                            key={pickup.id}
                            className="border-b border-slate-50"
                          >
                            <td className="py-3 pr-4">
                              {formatShortDateId(pickup.preferredDate)}
                            </td>
                            <td className="py-3 pr-4">
                              {pickup.plasticType}
                            </td>
                            <td className="py-3 pr-4">
                              {pickup.estimatedWeightKg} kg
                            </td>
                            <td className="py-3">
                              {pickup.status}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
          <h3 className="text-lg font-extrabold text-bangbin-ink mb-4">
            Informasi Mitra
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-start gap-3">
              <User className="w-4 h-4 text-bangbin-green mt-1" />
              <div>
                <p className="text-xs text-bangbin-muted">Penanggung Jawab</p>
                <p className="text-sm font-bold text-bangbin-ink">
                  {partner.picName}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-bangbin-green mt-1" />
              <div>
                <p className="text-xs text-bangbin-muted">Nomor Telepon</p>
                <p className="text-sm font-bold text-bangbin-ink">
                  {partner.phone}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-bangbin-green mt-1" />
              <div>
                <p className="text-xs text-bangbin-muted">Alamat</p>
                <p className="text-sm font-bold text-bangbin-ink">
                  {partner.address}, {partner.city}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-bangbin-green mt-1" />
              <div>
                <p className="text-xs text-bangbin-muted">Status Mitra</p>
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-extrabold mt-1 ${partnerStatusClass}`}
                >
                  {partnerStatusLabel}
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {showPickupForm && (
        <div className="fixed inset-0 z-50 bg-black/50 p-4 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-bangbin-ink">
                  Ajukan Penjemputan Plastik
                </h3>
                <p className="text-xs text-bangbin-muted mt-1">
                  Lengkapi informasi penjemputan berikut.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowPickupForm(false)}
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center"
                aria-label="Tutup formulir"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPickup} className="p-5 sm:p-6 space-y-4">
              <Select
                label="Jenis Plastik"
                value={pickupForm.plasticType}
                onChange={(e) => updatePickupField('plasticType', e.target.value)}
                options={PLASTIC_TYPES.map((type) => ({
                  label: type,
                  value: type,
                }))}
              />

              <Input
                label="Estimasi Berat (kg)"
                type="number"
                min="1"
                placeholder="Contoh: 25"
                value={pickupForm.estimatedWeightKg}
                onChange={(e) =>
                  updatePickupField('estimatedWeightKg', e.target.value)
                }
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Tanggal Penjemputan"
                  type="date"
                  value={pickupForm.preferredDate}
                  onChange={(e) =>
                    updatePickupField('preferredDate', e.target.value)
                  }
                  required
                />

                <Input
                  label="Waktu Penjemputan"
                  type="time"
                  value={pickupForm.preferredTime}
                  onChange={(e) =>
                    updatePickupField('preferredTime', e.target.value)
                  }
                  required
                />
              </div>

              <Textarea
                label="Alamat Penjemputan"
                placeholder="Masukkan alamat lengkap lokasi penjemputan"
                value={pickupForm.address}
                onChange={(e) => updatePickupField('address', e.target.value)}
                rows={3}
                required
              />

              <Textarea
                label="Catatan Tambahan (Opsional)"
                placeholder="Tambahkan informasi lain jika diperlukan"
                value={pickupForm.notes}
                onChange={(e) => updatePickupField('notes', e.target.value)}
                rows={3}
              />

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowPickupForm(false)}
                >
                  Batal
                </Button>

                <Button
                  type="submit"
                  variant="orange"
                  loading={submittingPickup}
                >
                  Kirim Permintaan Pickup
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
