import React, { useEffect, useState } from 'react';
import { CalendarClock, Save, Truck } from 'lucide-react';
import {
  savePickupSchedule,
  updatePickupAdmin,
} from '@/src/lib/firestoreService';
import {
  mapFirebaseErrorMessage,
  OPERATIONAL_DAYS,
  PICKUP_STATUSES,
  VALIDATION_LIMITS,
} from '@/src/lib/validation';
import type {
  PickupRequest,
  PickupScheduleSetting,
  PickupStatus,
} from '@/src/types/bangbin';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import {
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSkeleton,
  Modal,
  Select,
  StatusIndicator,
  Textarea,
} from '@/src/components/ui/DesignSystem';

export function AdminJadwalTab({
  schedule,
  pickups,
  loading,
  onReload,
}: {
  schedule: PickupScheduleSetting;
  pickups: PickupRequest[];
  loading: boolean;
  onReload: () => Promise<void>;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();

  // Schedule settings state
  const [operationalDays, setOperationalDays] = useState<string[]>(schedule.operationalDays);
  const [startTime, setStartTime] = useState(schedule.startTime);
  const [endTime, setEndTime] = useState(schedule.endTime);
  const [dailyQuota, setDailyQuota] = useState(String(schedule.dailyQuota));
  const [maxWeightPerPickupKg, setMaxWeightPerPickupKg] = useState(
    String(schedule.maxWeightPerPickupKg)
  );
  const [notes, setNotes] = useState(schedule.notes);
  const [isPickupActive, setIsPickupActive] = useState(schedule.isPickupActive);
  const [savingSchedule, setSavingSchedule] = useState(false);

  // Pickup request update modal
  const [selectedPickup, setSelectedPickup] = useState<PickupRequest | null>(null);
  const [pickupStatus, setPickupStatus] = useState<PickupStatus>('Scheduled');
  const [actualWeight, setActualWeight] = useState('0');
  const [updatingPickup, setUpdatingPickup] = useState(false);
  const [pickupStatusFilter, setPickupStatusFilter] = useState<'Semua' | PickupStatus>('Semua');

  useEffect(() => {
    setOperationalDays(schedule.operationalDays);
    setStartTime(schedule.startTime);
    setEndTime(schedule.endTime);
    setDailyQuota(String(schedule.dailyQuota));
    setMaxWeightPerPickupKg(String(schedule.maxWeightPerPickupKg));
    setNotes(schedule.notes);
    setIsPickupActive(schedule.isPickupActive);
  }, [schedule]);

  const toggleDay = (day: string) => {
    setOperationalDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || savingSchedule) return;

    if (operationalDays.length === 0) {
      showToast('Pilih minimal 1 hari operasional pickup.', 'error');
      return;
    }
    if (
      !VALIDATION_LIMITS.timeFormat.pattern.test(startTime) ||
      !VALIDATION_LIMITS.timeFormat.pattern.test(endTime)
    ) {
      showToast('Format jam mulai dan selesai harus HH:MM (contoh 08:00).', 'error');
      return;
    }
    const quotaNum = Number(dailyQuota);
    if (Number.isNaN(quotaNum) || quotaNum < 1 || quotaNum > 1000) {
      showToast('Kuota harian harus antara 1 sampai 1000.', 'error');
      return;
    }

    setSavingSchedule(true);
    try {
      await savePickupSchedule(
        {
          operationalDays,
          startTime,
          endTime,
          dailyQuota: quotaNum,
          maxWeightPerPickupKg: Math.max(1, Number(maxWeightPerPickupKg) || 100),
          notes,
          isPickupActive,
        },
        user.uid
      );
      showToast('Pengaturan jadwal pickup berhasil disimpan ke database.', 'success');
      await onReload();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setSavingSchedule(false);
    }
  };

  const openPickupModal = (req: PickupRequest) => {
    setSelectedPickup(req);
    setPickupStatus(req.status);
    setActualWeight(String(req.actualWeightKg || req.estimatedWeightKg));
  };

  const handleUpdatePickup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPickup || updatingPickup) return;
    setUpdatingPickup(true);
    try {
      await updatePickupAdmin(selectedPickup.id, pickupStatus, Number(actualWeight) || 0, {
        partnerId: selectedPickup.partnerId,
        prevStatus: selectedPickup.status,
        prevActualWeightKg: selectedPickup.actualWeightKg,
      });
      showToast('Status permintaan pickup berhasil diperbarui.', 'success');
      setSelectedPickup(null);
      await onReload();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setUpdatingPickup(false);
    }
  };

  const filteredPickups =
    pickupStatusFilter === 'Semua'
      ? pickups
      : pickups.filter((p) => p.status === pickupStatusFilter);

  return (
    <div className="space-y-6">
      {/* Schedule Settings Card */}
      <Card className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-bangbin-green-light text-bangbin-green flex items-center justify-center">
              <CalendarClock className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-bangbin-ink">
                Pengaturan Jadwal & Kuota Pickup
              </h2>
              <p className="text-xs text-bangbin-muted">
                Perubahan otomatis tampil di Dashboard Mitra dan halaman publik BangBin.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveSchedule} className="space-y-6">
          <div>
            <p className="text-sm font-bold text-bangbin-ink mb-2.5">
              Hari Operasional Penjemputan <span className="text-bangbin-orange">*</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {OPERATIONAL_DAYS.map((day) => {
                const active = operationalDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition-colors ${
                      active
                        ? 'bg-bangbin-green text-white border-bangbin-green'
                        : 'bg-white text-bangbin-muted border-slate-200 hover:border-bangbin-green'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input
              label="Jam Mulai (WIB)"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
            <Input
              label="Jam Selesai (WIB)"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
            <Input
              label="Kuota Harian (Trip)"
              type="number"
              min={1}
              max={1000}
              value={dailyQuota}
              onChange={(e) => setDailyQuota(e.target.value)}
              required
            />
            <Input
              label="Maks. Berat / Pickup (kg)"
              type="number"
              min={1}
              max={50000}
              value={maxWeightPerPickupKg}
              onChange={(e) => setMaxWeightPerPickupKg(e.target.value)}
              required
            />
          </div>

          <Textarea
            label="Catatan Operasional untuk Mitra"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={VALIDATION_LIMITS.scheduleNotes.max}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <label className="flex items-center gap-2.5 text-sm font-bold text-bangbin-ink cursor-pointer">
              <input
                type="checkbox"
                checked={isPickupActive}
                onChange={(e) => setIsPickupActive(e.target.checked)}
                className="w-4 h-4 accent-bangbin-green rounded"
              />
              <span>Layanan Pengajuan Pickup Aktif</span>
            </label>
            <Button
              type="submit"
              variant="orange"
              loading={savingSchedule}
              icon={<Save className="w-4 h-4" />}
            >
              Simpan Jadwal Pickup
            </Button>
          </div>
        </form>
      </Card>

      {/* Incoming Partner Pickup Requests */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-extrabold text-bangbin-ink flex items-center gap-2">
            <Truck className="w-5 h-5 text-bangbin-orange" />
            Permintaan Pickup Masuk dari Mitra
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-bangbin-gray rounded-xl">
              {(['Semua', ...PICKUP_STATUSES] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setPickupStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                    pickupStatusFilter === st
                      ? 'bg-white text-bangbin-green shadow-xs'
                      : 'text-bangbin-muted hover:text-bangbin-ink'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <span className="text-xs font-bold text-bangbin-muted tabular-nums">
              {filteredPickups.length} permintaan
            </span>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : filteredPickups.length === 0 ? (
          <EmptyState
            icon={<Truck className="w-6 h-6" />}
            title="Belum Ada Permintaan Pickup"
            description="Permintaan penjemputan yang diajukan oleh Mitra yang sudah disetujui akan muncul di sini."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-extrabold text-bangbin-muted">
                  <th className="py-3 pr-4">Mitra</th>
                  <th className="py-3 pr-4">Tanggal & Slot</th>
                  <th className="py-3 pr-4">Alamat</th>
                  <th className="py-3 pr-4 text-right">Estimasi</th>
                  <th className="py-3 pr-4 text-right">Aktual</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredPickups.map((req) => (
                  <tr key={req.id} className="hover:bg-bangbin-gray/50">
                    <td className="py-3.5 pr-4 font-extrabold text-bangbin-ink">
                      {req.partnerName}
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-bold tabular-nums">{req.pickupDate}</p>
                      <p className="text-xs text-bangbin-muted">{req.timeSlot}</p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-bangbin-muted max-w-[220px] truncate">
                      {req.address}
                    </td>
                    <td className="py-3.5 pr-4 text-right font-mono text-xs font-bold tabular-nums">
                      {req.estimatedWeightKg} kg
                    </td>
                    <td className="py-3.5 pr-4 text-right font-mono text-xs font-bold text-bangbin-green tabular-nums">
                      {req.actualWeightKg > 0 ? `${req.actualWeightKg} kg` : '-'}
                    </td>
                    <td className="py-3.5 pr-4">
                      <StatusIndicator status={req.status} />
                    </td>
                    <td className="py-3.5 text-right">
                      <Button size="sm" variant="outline" onClick={() => openPickupModal(req)}>
                        Perbarui
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        isOpen={Boolean(selectedPickup)}
        onClose={() => setSelectedPickup(null)}
        title="Perbarui Status Penjemputan"
        subtitle={selectedPickup?.partnerName}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleUpdatePickup} className="space-y-4">
          <Select
            label="Status Penjemputan"
            value={pickupStatus}
            onChange={(e) => setPickupStatus(e.target.value as PickupStatus)}
            options={PICKUP_STATUSES.map((s) => ({ value: s, label: s }))}
          />
          <Input
            label="Berat Aktual Terkumpul (kg)"
            type="number"
            min={0}
            max={50000}
            value={actualWeight}
            onChange={(e) => setActualWeight(e.target.value)}
          />
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedPickup(null)}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={updatingPickup}
              className="w-full sm:w-auto"
            >
              Simpan Status
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
