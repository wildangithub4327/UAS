import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  PackagePlus,
  Save,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import {
  cancelPartnerPickup,
  createPickupRequest,
  DEFAULT_PICKUP_SCHEDULE,
  fetchPartnerPickups,
  fetchPickupSchedule,
  updatePartnerProfile,
} from '@/src/lib/firestoreService';
import {
  BUSINESS_TYPES,
  formatShortDateId,
  getIndonesianDayName,
  mapFirebaseErrorMessage,
  PLASTIC_TYPES,
  resolveAccountDestination,
  VALIDATION_LIMITS,
} from '@/src/lib/validation';
import type {
  BusinessType,
  PickupRequest,
  PickupScheduleSetting,
} from '@/src/types/bangbin';
import { BANGBIN_LOGO_PATH } from '@/src/components/layout/Navbar';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  LoadingSkeleton,
  Select,
  StatusIndicator,
  Textarea,
} from '@/src/components/ui/DesignSystem';

type MitraTab = 'ringkasan' | 'pickup' | 'profil';

export function MitraDashboardPage({
  onNavigate,
}: {
  onNavigate: (path: string, options?: { replace?: boolean }) => void;
}) {
  const { authReady, roleLoading, user, isAdmin, partner, partnerLoading, logout } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<MitraTab>('ringkasan');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [schedule, setSchedule] = useState<PickupScheduleSetting>(DEFAULT_PICKUP_SCHEDULE);
  const [pickups, setPickups] = useState<PickupRequest[]>([]);
  const [pickupsLoading, setPickupsLoading] = useState(false);

  // Profile form state
  const [businessName, setBusinessName] = useState('');
  const [picName, setPicName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('Bank Sampah');
  const [capacityKgPerMonth, setCapacityKgPerMonth] = useState('0');
  const [notes, setNotes] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Pickup request form state
  const [pickupDate, setPickupDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [estimatedWeightKg, setEstimatedWeightKg] = useState('50');
  const [selectedPlasticTypes, setSelectedPlasticTypes] = useState<string[]>([PLASTIC_TYPES[0]]);
  const [pickupNotes, setPickupNotes] = useState('');
  const [submittingPickup, setSubmittingPickup] = useState(false);

  // Cancel confirmation dialog
  const [cancelTarget, setCancelTarget] = useState<PickupRequest | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const isCheckingAccess = !authReady || roleLoading || partnerLoading;

  useEffect(() => {
    if (isCheckingAccess) return;
    if (!user || isAdmin || !partner || partner.status !== 'Approved') {
      const dest = resolveAccountDestination({
        hasUser: Boolean(user),
        isAdmin,
        partnerStatus: partner?.status ?? null,
      });
      onNavigate(dest, { replace: true });
    }
  }, [isCheckingAccess, user, isAdmin, partner, onNavigate]);

  // Sync profile form fields when partner data changes
  useEffect(() => {
    if (partner) {
      setBusinessName(partner.businessName);
      setPicName(partner.picName);
      setPhone(partner.phone);
      setAddress(partner.address);
      setCity(partner.city);
      setBusinessType(partner.businessType);
      setCapacityKgPerMonth(String(partner.capacityKgPerMonth));
      setNotes(partner.notes);
    }
  }, [partner]);

  const loadOperationalData = async () => {
    if (!user || !partner || partner.status !== 'Approved') return;
    setPickupsLoading(true);
    try {
      const [schedRes, reqs] = await Promise.all([
        fetchPickupSchedule(),
        fetchPartnerPickups(user.uid),
      ]);
      setSchedule(schedRes.data);
      setTimeSlot(`${schedRes.data.startTime} - ${schedRes.data.endTime} WIB`);
      setPickups(reqs);
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setPickupsLoading(false);
    }
  };

  useEffect(() => {
    if (!isCheckingAccess && user && partner?.status === 'Approved') {
      loadOperationalData();
    }
  }, [isCheckingAccess, user?.uid, partner?.uid, partner?.status]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !partner || savingProfile) return;

    if (businessName.trim().length < VALIDATION_LIMITS.businessName.min) {
      showToast('Nama usaha minimal 2 karakter.', 'error');
      return;
    }
    if (!VALIDATION_LIMITS.phone.pattern.test(phone.trim())) {
      showToast('Format nomor telepon tidak valid.', 'error');
      return;
    }

    setSavingProfile(true);
    try {
      await updatePartnerProfile(user.uid, {
        businessName,
        picName,
        phone,
        address,
        city,
        businessType,
        capacityKgPerMonth: Number(capacityKgPerMonth) || 0,
        notes,
      });
      showToast('Profil mitra berhasil diperbarui dan disinkronkan dengan Admin.', 'success');
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const togglePlasticType = (type: string) => {
    setSelectedPlasticTypes((prev) =>
      prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type]
    );
  };

  const handleCreatePickup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !partner || partner.status !== 'Approved' || submittingPickup) return;

    if (!schedule.isPickupActive) {
      showToast('Layanan penjemputan sedang dinonaktifkan sementara oleh Admin.', 'error');
      return;
    }
    if (!pickupDate || !VALIDATION_LIMITS.dateFormat.pattern.test(pickupDate)) {
      showToast('Pilih tanggal penjemputan yang valid.', 'error');
      return;
    }
    const dayName = getIndonesianDayName(pickupDate);
    if (!dayName || !schedule.operationalDays.includes(dayName)) {
      showToast(
        `Hari ${dayName || 'tersebut'} tidak termasuk hari operasional (${schedule.operationalDays.join(', ')}).`,
        'error'
      );
      return;
    }
    const activeOnDate = pickups.filter(
      (p) => p.pickupDate === pickupDate && p.status !== 'Cancelled'
    );
    if (activeOnDate.length >= schedule.dailyQuota) {
      showToast('Kuota harian penjemputan untuk tanggal tersebut sudah penuh.', 'error');
      return;
    }
    const duplicateSlot = activeOnDate.some(
      (p) => p.timeSlot.trim() === (timeSlot || `${schedule.startTime} - ${schedule.endTime} WIB`).trim()
    );
    if (duplicateSlot) {
      showToast('Anda sudah memiliki permintaan pickup aktif pada tanggal dan slot waktu tersebut.', 'error');
      return;
    }
    const weight = Number(estimatedWeightKg);
    if (Number.isNaN(weight) || weight <= 0 || weight > schedule.maxWeightPerPickupKg) {
      showToast(
        `Perkiraan berat harus antara 1 sampai ${schedule.maxWeightPerPickupKg} kg.`,
        'error'
      );
      return;
    }
    if (selectedPlasticTypes.length === 0) {
      showToast('Pilih minimal 1 jenis plastik yang akan dijemput.', 'error');
      return;
    }

    setSubmittingPickup(true);
    try {
      await createPickupRequest({
        partnerId: user.uid,
        partnerName: partner.businessName,
        pickupDate,
        timeSlot: timeSlot || `${schedule.startTime} - ${schedule.endTime} WIB`,
        estimatedWeightKg: weight,
        plasticTypes: selectedPlasticTypes,
        address: partner.address,
        notes: pickupNotes,
      });
      setPickupNotes('');
      setPickupDate('');
      showToast('Permintaan pickup berhasil dikirim ke tim BangBin.', 'success');
      await loadOperationalData();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setSubmittingPickup(false);
    }
  };

  const handleConfirmCancelPickup = async () => {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    try {
      await cancelPartnerPickup(cancelTarget.id);
      showToast('Permintaan pickup berhasil dibatalkan.', 'info');
      setCancelTarget(null);
      await loadOperationalData();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast('Anda telah keluar dari portal Mitra.', 'info');
    onNavigate('/', { replace: true });
  };

  // --- Access Guards ---
  if (isCheckingAccess || !user || isAdmin || !partner || partner.status !== 'Approved') {
    return (
      <div className="min-h-screen bg-bangbin-gray p-8 max-w-5xl mx-auto">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  const isApproved = true;
  const isEditable = true;

  const navItems: Array<{ id: MitraTab; label: string; icon: React.ReactNode }> = [
    { id: 'ringkasan', label: 'Ringkasan', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'pickup', label: 'Jadwal Pickup', icon: <Truck className="w-4 h-4" /> },
    { id: 'profil', label: 'Profil Saya', icon: <User className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-bangbin-gray flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex w-64 bg-white border-r border-slate-200 flex-col justify-between shrink-0">
        <div>
          <div className="h-[72px] px-6 flex items-center border-b border-slate-100">
            <img src={BANGBIN_LOGO_PATH} alt="BangBin" className="h-10 w-auto object-contain" />
          </div>
          <div className="p-4">
            <p className="px-3 text-xs font-extrabold text-bangbin-muted mb-2">Portal Mitra</p>
            <nav className="space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                    activeTab === item.id
                      ? 'bg-bangbin-green-light text-bangbin-green'
                      : 'text-bangbin-muted hover:bg-bangbin-gray hover:text-bangbin-ink'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100">
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start text-red-600 hover:text-red-700 hover:border-red-200"
            onClick={handleLogout}
            icon={<LogOut className="w-4 h-4" />}
          >
            Keluar
          </Button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-bangbin-ink/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 bg-white h-full p-4 flex flex-col justify-between z-10 shadow-xl">
            <div>
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
                <img src={BANGBIN_LOGO_PATH} alt="BangBin" className="h-9 w-auto" />
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Tutup menu"
                  className="p-2 rounded-lg text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold ${
                      activeTab === item.id
                        ? 'bg-bangbin-green-light text-bangbin-green'
                        : 'text-bangbin-muted'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>
            <div className="border-t border-slate-100 pt-4">
              <Button variant="outline" size="sm" className="w-full justify-start text-red-600" onClick={handleLogout} icon={<LogOut className="w-4 h-4" />}>
                Keluar
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[72px] bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu mitra"
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-bangbin-ink"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs font-bold text-bangbin-muted truncate">Dashboard Mitra</p>
              <h1 className="text-base sm:text-lg font-extrabold text-bangbin-ink truncate">
                {partner.businessName}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <StatusIndicator status={partner.status} />
          </div>
        </header>

        <main className="p-4 sm:p-8 max-w-[1160px] w-full mx-auto space-y-6">
          {/* TAB 1: RINGKASAN */}
          {activeTab === 'ringkasan' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <Card className="p-6">
                  <p className="text-xs font-bold text-bangbin-muted mb-1">Status Kemitraan</p>
                  <div className="mt-2">
                    <StatusIndicator status={partner.status} />
                  </div>
                  <p className="text-xs text-bangbin-muted mt-3">
                    Terdaftar sejak {formatShortDateId(partner.createdAt)}
                  </p>
                </Card>

                <Card className="p-6">
                  <p className="text-xs font-bold text-bangbin-muted mb-1">
                    Total Plastik Terkumpul
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-bangbin-green tabular-nums">
                    {(Number(partner.totalCollectedKg ?? 0) || 0).toLocaleString('id-ID')} kg
                  </p>
                  <p className="text-xs text-bangbin-muted mt-2">
                    Target kapasitas {(Number(partner.capacityKgPerMonth ?? 0) || 0).toLocaleString('id-ID')} kg/bulan
                  </p>
                </Card>

                <Card className="p-6">
                  <p className="text-xs font-bold text-bangbin-muted mb-1">
                    Permintaan Pickup Tercatat
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-bangbin-orange tabular-nums">
                    {pickups.length}
                  </p>
                  <p className="text-xs text-bangbin-muted mt-2">
                    {pickups.filter((p) => p.status === 'Completed').length} penjemputan selesai
                  </p>
                </Card>
              </div>

              <Card className="p-6 sm:p-7">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-bangbin-green-light text-bangbin-green flex items-center justify-center">
                      <CalendarClock className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold text-bangbin-ink">
                        Jadwal Operasional Pickup Pusat
                      </h2>
                      <p className="text-xs text-bangbin-muted">
                        Diatur langsung oleh Admin BangBin
                      </p>
                    </div>
                  </div>
                  {isApproved && (
                    <Button
                      variant="orange"
                      size="sm"
                      onClick={() => setActiveTab('pickup')}
                      icon={<PackagePlus className="w-4 h-4" />}
                    >
                      Ajukan Pickup Baru
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                  <div className="bg-bangbin-gray rounded-xl p-4">
                    <p className="text-xs font-bold text-bangbin-muted mb-1">Hari Operasional</p>
                    <p className="text-sm font-extrabold text-bangbin-ink">
                      {(schedule.operationalDays || []).join(', ') || '-'}
                    </p>
                  </div>
                  <div className="bg-bangbin-gray rounded-xl p-4">
                    <p className="text-xs font-bold text-bangbin-muted mb-1">Jam Penjemputan</p>
                    <p className="text-sm font-extrabold text-bangbin-ink tabular-nums">
                      {schedule.startTime} - {schedule.endTime} WIB
                    </p>
                  </div>
                  <div className="bg-bangbin-gray rounded-xl p-4">
                    <p className="text-xs font-bold text-bangbin-muted mb-1">
                      Kuota & Batas Berat
                    </p>
                    <p className="text-sm font-extrabold text-bangbin-green tabular-nums">
                      {schedule.dailyQuota} trip/hari · maks {schedule.maxWeightPerPickupKg} kg
                    </p>
                  </div>
                </div>
                <p className="text-xs text-bangbin-muted leading-relaxed">{schedule.notes}</p>
              </Card>
            </div>
          )}

          {/* TAB 2: JADWAL & PERMINTAAN PICKUP */}
          {activeTab === 'pickup' && (
            <div className="space-y-6">
              {!isApproved ? (
                <EmptyState
                  icon={<Truck className="w-6 h-6" />}
                  title="Layanan Pickup Belum Aktif"
                  description="Permintaan penjemputan plastik hanya dapat diakses oleh Mitra yang berstatus Disetujui (Approved)."
                />
              ) : (
                <>
                  <Card className="p-6 sm:p-7">
                    <h2 className="text-lg font-extrabold text-bangbin-ink mb-1">
                      Ajukan Penjemputan Plastik
                    </h2>
                    <p className="text-xs text-bangbin-muted mb-6">
                      Hari layanan aktif: {(schedule.operationalDays || []).join(', ') || '-'} ({schedule.startTime}{' '}
                      - {schedule.endTime} WIB)
                    </p>

                    {!schedule.isPickupActive ? (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm font-semibold text-amber-900">
                        Layanan pengajuan pickup sedang ditutup sementara oleh Admin BangBin.
                      </div>
                    ) : (
                      <form onSubmit={handleCreatePickup} className="space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <Input
                            label="Tanggal Penjemputan"
                            type="date"
                            min={new Date().toISOString().split('T')[0]}
                            value={pickupDate}
                            onChange={(e) => setPickupDate(e.target.value)}
                            required
                          />
                          <Input
                            label="Slot Waktu"
                            value={timeSlot}
                            onChange={(e) => setTimeSlot(e.target.value)}
                            placeholder="08:00 - 17:00 WIB"
                            required
                          />
                          <Input
                            label="Perkiraan Berat (kg)"
                            type="number"
                            min={1}
                            max={schedule.maxWeightPerPickupKg}
                            value={estimatedWeightKg}
                            onChange={(e) => setEstimatedWeightKg(e.target.value)}
                            required
                          />
                        </div>

                        <div>
                          <p className="text-sm font-bold text-bangbin-ink mb-2">
                            Jenis Plastik yang Dijemput <span className="text-bangbin-orange">*</span>
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {PLASTIC_TYPES.map((type) => {
                              const checked = selectedPlasticTypes.includes(type);
                              return (
                                <button
                                  key={type}
                                  type="button"
                                  onClick={() => togglePlasticType(type)}
                                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                                    checked
                                      ? 'bg-bangbin-green text-white border-bangbin-green'
                                      : 'bg-white text-bangbin-muted border-slate-200 hover:border-bangbin-green'
                                  }`}
                                >
                                  {type}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <Textarea
                          label="Catatan Penjemputan (Opsional)"
                          rows={2}
                          value={pickupNotes}
                          onChange={(e) => setPickupNotes(e.target.value)}
                          placeholder="Contoh: Plastik sudah dikemas dalam 6 karung di pos satpam..."
                          maxLength={VALIDATION_LIMITS.pickupNotes.max}
                        />

                        <div className="flex justify-end">
                          <Button
                            type="submit"
                            variant="orange"
                            loading={submittingPickup}
                            icon={<Truck className="w-4 h-4" />}
                          >
                            Kirim Permintaan Pickup
                          </Button>
                        </div>
                      </form>
                    )}
                  </Card>

                  <Card className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-base font-extrabold text-bangbin-ink flex items-center gap-2">
                        <ClipboardList className="w-5 h-5 text-bangbin-green" />
                        Riwayat Permintaan Pickup Anda
                      </h2>
                      <span className="text-xs font-bold text-bangbin-muted tabular-nums">
                        {pickups.length} permintaan
                      </span>
                    </div>

                    {pickupsLoading ? (
                      <LoadingSkeleton rows={3} />
                    ) : pickups.length === 0 ? (
                      <EmptyState
                        title="Belum Ada Riwayat Pickup"
                        description="Ajukan penjemputan pertama Anda menggunakan formulir di atas."
                      />
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[640px]">
                          <thead>
                            <tr className="border-b border-slate-200 text-xs font-extrabold text-bangbin-muted">
                              <th className="py-3 pr-4">Tanggal & Slot</th>
                              <th className="py-3 pr-4">Jenis Plastik</th>
                              <th className="py-3 pr-4 text-right">Estimasi</th>
                              <th className="py-3 pr-4 text-right">Aktual</th>
                              <th className="py-3 pr-4">Status</th>
                              <th className="py-3 text-right">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-sm">
                            {pickups.map((item) => (
                              <tr key={item.id} className="hover:bg-bangbin-gray/50">
                                <td className="py-3.5 pr-4">
                                  <p className="font-bold text-bangbin-ink tabular-nums">
                                    {item.pickupDate}
                                  </p>
                                  <p className="text-xs text-bangbin-muted">{item.timeSlot}</p>
                                </td>
                                <td className="py-3.5 pr-4 text-xs text-bangbin-muted max-w-[200px]">
                                  {(item.plasticTypes || []).join(', ') || '-'}
                                </td>
                                <td className="py-3.5 pr-4 text-right font-mono font-bold tabular-nums">
                                  {item.estimatedWeightKg} kg
                                </td>
                                <td className="py-3.5 pr-4 text-right font-mono font-bold text-bangbin-green tabular-nums">
                                  {item.actualWeightKg > 0 ? `${item.actualWeightKg} kg` : '-'}
                                </td>
                                <td className="py-3.5 pr-4">
                                  <StatusIndicator status={item.status} />
                                </td>
                                <td className="py-3.5 text-right">
                                  {item.status === 'Requested' ? (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => setCancelTarget(item)}
                                      className="text-red-600 hover:bg-red-50"
                                    >
                                      Batalkan
                                    </Button>
                                  ) : (
                                    <span className="text-xs text-slate-400">-</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </Card>
                </>
              )}
            </div>
          )}

          {/* TAB 3: PROFIL SAYA */}
          {activeTab === 'profil' && (
            <Card className="p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-extrabold text-bangbin-ink">Profil Mitra Saya</h2>
                  <p className="text-xs text-bangbin-muted mt-0.5">
                    Perubahan yang disimpan akan langsung terlihat oleh Admin BangBin.
                  </p>
                </div>
                <StatusIndicator status={partner.status} />
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Email Akun (Tetap)"
                    value={partner.email}
                    disabled
                  />
                  <Select
                    label="Kategori Kemitraan"
                    value={businessType}
                    disabled={!isEditable}
                    onChange={(e) => setBusinessType(e.target.value as BusinessType)}
                    options={BUSINESS_TYPES.map((t) => ({ value: t, label: t }))}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Nama Usaha / Komunitas"
                    value={businessName}
                    disabled={!isEditable}
                    onChange={(e) => setBusinessName(e.target.value)}
                    maxLength={VALIDATION_LIMITS.businessName.max}
                    required
                  />
                  <Input
                    label="Nama Penanggung Jawab (PIC)"
                    value={picName}
                    disabled={!isEditable}
                    onChange={(e) => setPicName(e.target.value)}
                    maxLength={VALIDATION_LIMITS.picName.max}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input
                    label="Nomor Telepon"
                    value={phone}
                    disabled={!isEditable}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={VALIDATION_LIMITS.phone.max}
                    required
                  />
                  <Input
                    label="Kota / Kabupaten"
                    value={city}
                    disabled={!isEditable}
                    onChange={(e) => setCity(e.target.value)}
                    maxLength={VALIDATION_LIMITS.city.max}
                    required
                  />
                  <Input
                    label="Kapasitas (kg / bulan)"
                    type="number"
                    min={0}
                    max={1000000}
                    value={capacityKgPerMonth}
                    disabled={!isEditable}
                    onChange={(e) => setCapacityKgPerMonth(e.target.value)}
                    required
                  />
                </div>

                <Textarea
                  label="Alamat Lengkap"
                  rows={3}
                  value={address}
                  disabled={!isEditable}
                  onChange={(e) => setAddress(e.target.value)}
                  maxLength={VALIDATION_LIMITS.address.max}
                  required
                />

                <Textarea
                  label="Catatan Operasional"
                  rows={2}
                  value={notes}
                  disabled={!isEditable}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={VALIDATION_LIMITS.partnerNotes.max}
                />

                {isEditable && (
                  <div className="flex justify-end pt-2">
                    <Button
                      type="submit"
                      variant="primary"
                      loading={savingProfile}
                      icon={<Save className="w-4 h-4" />}
                    >
                      Simpan Perubahan Profil
                    </Button>
                  </div>
                )}
              </form>
            </Card>
          )}
        </main>
      </div>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancelPickup}
        loading={cancelling}
        title="Batalkan Permintaan Pickup?"
        description={`Permintaan penjemputan pada tanggal ${cancelTarget?.pickupDate} akan dibatalkan.`}
        confirmLabel="Ya, Batalkan"
      />
    </div>
  );
}
