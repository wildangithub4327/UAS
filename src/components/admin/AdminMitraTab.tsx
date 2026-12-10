import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  Search,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import {
  deletePartnerAdmin,
  updatePartnerAdmin,
  updatePartnerStatusAdmin,
} from '@/src/lib/firestoreService';
import {
  BUSINESS_TYPES,
  formatDateId,
  mapFirebaseErrorMessage,
  PARTNER_STATUSES,
  VALIDATION_LIMITS,
} from '@/src/lib/validation';
import type { BusinessType, Partner, PartnerStatus } from '@/src/types/bangbin';
import { useToast } from '@/src/contexts/ToastContext';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  LoadingSkeleton,
  Modal,
  Select,
  StatusIndicator,
  Textarea,
} from '@/src/components/ui/DesignSystem';

export function AdminMitraTab({
  partners,
  loading,
  onReload,
}: {
  partners: Partner[];
  loading: boolean;
  onReload: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Semua');
  const [typeFilter, setTypeFilter] = useState<string>('Semua');

  const [detailPartner, setDetailPartner] = useState<Partner | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Partner | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [editTarget, setEditTarget] = useState<Partner | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Partner | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Edit form state
  const [editForm, setEditForm] = useState({
    businessName: '',
    picName: '',
    phone: '',
    address: '',
    city: '',
    businessType: 'Bank Sampah' as BusinessType,
    capacityKgPerMonth: '0',
    totalCollectedKg: '0',
    status: 'Pending' as PartnerStatus,
    rejectionReason: '',
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return partners.filter((p) => {
      const matchSearch =
        !q ||
        (p.businessName || '').toLowerCase().includes(q) ||
        (p.picName || '').toLowerCase().includes(q) ||
        (p.email || '').toLowerCase().includes(q) ||
        (p.city || '').toLowerCase().includes(q);
      const matchStatus = statusFilter === 'Semua' || p.status === statusFilter;
      const matchType = typeFilter === 'Semua' || p.businessType === typeFilter;
      return matchSearch && matchStatus && matchType;
    });
  }, [partners, search, statusFilter, typeFilter]);

  const handleQuickApprove = async (p: Partner) => {
    if (actionLoading) return;
    setActionLoading(true);
    try {
      await updatePartnerStatusAdmin(p.docId || p.uid, 'Approved', '');
      showToast(`Mitra "${p.businessName}" berhasil disetujui.`, 'success');
      if (detailPartner?.uid === p.uid) setDetailPartner(null);
      await onReload();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || actionLoading) return;
    setActionLoading(true);
    try {
      await updatePartnerStatusAdmin(rejectTarget.docId || rejectTarget.uid, 'Rejected', rejectReason);
      showToast(`Pendaftaran "${rejectTarget.businessName}" ditolak.`, 'info');
      setRejectTarget(null);
      setRejectReason('');
      if (detailPartner?.uid === rejectTarget.uid) setDetailPartner(null);
      await onReload();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const openEditModal = (p: Partner) => {
    setEditTarget(p);
    setEditForm({
      businessName: p.businessName || '',
      picName: p.picName || '',
      phone: p.phone || '',
      address: p.address || '',
      city: p.city || '',
      businessType: p.businessType || 'Bank Sampah',
      capacityKgPerMonth: String(Number(p.capacityKgPerMonth ?? 0) || 0),
      totalCollectedKg: String(Number(p.totalCollectedKg ?? 0) || 0),
      status: p.status || 'Pending',
      rejectionReason: p.rejectionReason || '',
      notes: p.notes || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || actionLoading) return;
    if (editForm.businessName.trim().length < VALIDATION_LIMITS.businessName.min) {
      showToast('Nama usaha minimal 2 karakter.', 'error');
      return;
    }
    if (!VALIDATION_LIMITS.phone.pattern.test(editForm.phone.trim())) {
      showToast('Format nomor telepon tidak valid.', 'error');
      return;
    }

    setActionLoading(true);
    try {
      await updatePartnerAdmin(editTarget.docId || editTarget.uid, {
        businessName: editForm.businessName,
        picName: editForm.picName,
        phone: editForm.phone,
        address: editForm.address,
        city: editForm.city,
        businessType: editForm.businessType,
        capacityKgPerMonth: Number(editForm.capacityKgPerMonth) || 0,
        totalCollectedKg: Number(editForm.totalCollectedKg) || 0,
        status: editForm.status,
        rejectionReason: editForm.rejectionReason,
        notes: editForm.notes,
      });
      showToast(`Data mitra "${editForm.businessName}" berhasil diperbarui.`, 'success');
      setEditTarget(null);
      await onReload();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || actionLoading) return;
    setActionLoading(true);
    try {
      await deletePartnerAdmin(deleteTarget.docId || deleteTarget.uid);
      showToast(`Data mitra "${deleteTarget.businessName}" telah dihapus.`, 'info');
      setDeleteTarget(null);
      await onReload();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col xl:flex-row gap-3.5 justify-between items-stretch xl:items-center">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama usaha, PIC, email, atau kota..."
              aria-label="Cari mitra"
              className="w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 py-2.5 text-sm text-bangbin-ink focus:border-bangbin-green focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter kategori mitra"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-bangbin-ink focus:border-bangbin-green focus:outline-none cursor-pointer"
            >
              <option value="Semua">Semua Kategori</option>
              {BUSINESS_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-bangbin-gray rounded-xl">
              {['Semua', ...PARTNER_STATUSES].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === st
                      ? 'bg-white text-bangbin-green shadow-xs'
                      : 'text-bangbin-muted hover:text-bangbin-ink'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-extrabold text-bangbin-ink flex items-center gap-2">
            <Users className="w-5 h-5 text-bangbin-green" />
            Daftar Mitra Terdaftar
          </h2>
          <span className="text-xs font-bold text-bangbin-muted tabular-nums">
            {filtered.length} dari {partners.length} mitra
          </span>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title="Belum Ada Data Mitra"
            description="Calon mitra yang mendaftar melalui halaman Daftar Mitra akan muncul di sini untuk ditinjau dan disetujui."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-extrabold text-bangbin-muted">
                  <th className="py-3 pr-4">Mitra & PIC</th>
                  <th className="py-3 pr-4">Kategori & Wilayah</th>
                  <th className="py-3 pr-4 text-right">Kapasitas/bln</th>
                  <th className="py-3 pr-4 text-right">Terkumpul</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((p) => (
                  <tr key={p.docId || p.uid} className="hover:bg-bangbin-gray/50">
                    <td className="py-3.5 pr-4">
                      <p className="font-extrabold text-bangbin-ink">{p.businessName}</p>
                      <p className="text-xs text-bangbin-muted">
                        {p.picName} · {p.email}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-bold text-bangbin-ink text-xs">{p.businessType}</p>
                      <p className="text-xs text-bangbin-muted">{p.city}</p>
                    </td>
                    <td className="py-3.5 pr-4 text-right font-mono text-xs font-bold tabular-nums">
                      {(Number(p.capacityKgPerMonth ?? 0) || 0).toLocaleString('id-ID')} kg
                    </td>
                    <td className="py-3.5 pr-4 text-right font-mono text-xs font-bold text-bangbin-green tabular-nums">
                      {(Number(p.totalCollectedKg ?? 0) || 0).toLocaleString('id-ID')} kg
                    </td>
                    <td className="py-3.5 pr-4">
                      <StatusIndicator status={p.status} />
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {p.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleQuickApprove(p)}
                              title="Setujui Mitra"
                              aria-label="Setujui Mitra"
                              className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50/60 text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectTarget(p);
                                setRejectReason('');
                              }}
                              title="Tolak Mitra"
                              aria-label="Tolak Mitra"
                              className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50/60 text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setDetailPartner(p)}
                          title="Lihat Detail"
                          aria-label="Lihat Detail Mitra"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 text-bangbin-green hover:bg-bangbin-green-light transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          title="Edit Mitra"
                          aria-label="Edit Data Mitra"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 text-bangbin-ink hover:bg-bangbin-gray transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          title="Hapus Mitra"
                          aria-label="Hapus Data Mitra"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(detailPartner)}
        onClose={() => setDetailPartner(null)}
        title={detailPartner?.businessName || 'Detail Mitra'}
        subtitle={`Terdaftar pada ${formatDateId(detailPartner?.createdAt)}`}
      >
        {detailPartner && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between bg-bangbin-gray rounded-xl p-4">
              <span className="font-bold text-bangbin-muted">Status Saat Ini</span>
              <StatusIndicator status={detailPartner.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-bold text-bangbin-muted">Penanggung Jawab (PIC)</p>
                <p className="font-bold text-bangbin-ink">{detailPartner.picName}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-bangbin-muted">Kategori</p>
                <p className="font-bold text-bangbin-ink">{detailPartner.businessType}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-bangbin-muted">Email</p>
                <p className="font-bold text-bangbin-ink break-all">{detailPartner.email}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-bangbin-muted">Telepon / WhatsApp</p>
                <p className="font-bold text-bangbin-ink tabular-nums">{detailPartner.phone}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-bangbin-muted">Wilayah</p>
                <p className="font-bold text-bangbin-ink">{detailPartner.city}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-bangbin-muted">Estimasi Kapasitas / Bulan</p>
                <p className="font-bold text-bangbin-green tabular-nums">
                  {(Number(detailPartner.capacityKgPerMonth ?? 0) || 0).toLocaleString('id-ID')} kg
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-bangbin-muted mb-1">Alamat Lengkap</p>
              <p className="bg-bangbin-gray rounded-xl p-3 text-bangbin-ink">
                {detailPartner.address}
              </p>
            </div>

            {detailPartner.notes && (
              <div>
                <p className="text-xs font-bold text-bangbin-muted mb-1">Catatan Mitra</p>
                <p className="bg-bangbin-gray rounded-xl p-3 text-bangbin-ink">
                  {detailPartner.notes}
                </p>
              </div>
            )}

            {detailPartner.rejectionReason && (
              <div>
                <p className="text-xs font-bold text-red-700 mb-1">Alasan Penolakan</p>
                <p className="bg-red-50 rounded-xl p-3 text-red-900">
                  {detailPartner.rejectionReason}
                </p>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDetailPartner(null)}
                className="w-full sm:w-auto"
              >
                Tutup
              </Button>
              {detailPartner.status !== 'Rejected' && (
                <Button
                  variant="danger"
                  size="sm"
                  className="w-full sm:w-auto"
                  onClick={() => {
                    setRejectTarget(detailPartner);
                    setRejectReason(detailPartner.rejectionReason || '');
                  }}
                >
                  Tolak Mitra
                </Button>
              )}
              {detailPartner.status !== 'Approved' && (
                <Button
                  variant="primary"
                  size="sm"
                  loading={actionLoading}
                  className="w-full sm:w-auto"
                  onClick={() => handleQuickApprove(detailPartner)}
                >
                  Setujui Mitra
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Tolak Pendaftaran Mitra"
        subtitle={rejectTarget?.businessName}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <Textarea
            label="Alasan Penolakan (Akan terlihat oleh calon mitra)"
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Contoh: Lokasi berada di luar jangkauan armada pickup saat ini."
            maxLength={VALIDATION_LIMITS.rejectionReason.max}
            required
          />
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectTarget(null)}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="danger"
              loading={actionLoading}
              className="w-full sm:w-auto"
            >
              Konfirmasi Penolakan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Mitra Modal */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Data Mitra"
        subtitle={editTarget?.email}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nama Usaha / Komunitas"
              value={editForm.businessName}
              onChange={(e) => setEditForm({ ...editForm, businessName: e.target.value })}
              required
            />
            <Input
              label="Nama PIC"
              value={editForm.picName}
              onChange={(e) => setEditForm({ ...editForm, picName: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Nomor Telepon"
              value={editForm.phone}
              onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              required
            />
            <Input
              label="Kota / Wilayah"
              value={editForm.city}
              onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
              required
            />
            <Select
              label="Kategori"
              value={editForm.businessType}
              onChange={(e) =>
                setEditForm({ ...editForm, businessType: e.target.value as BusinessType })
              }
              options={BUSINESS_TYPES.map((t) => ({ value: t, label: t }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Status Akun"
              value={editForm.status}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value as PartnerStatus })}
              options={PARTNER_STATUSES.map((s) => ({ value: s, label: s }))}
            />
            <Input
              label="Kapasitas (kg/bln)"
              type="number"
              min={0}
              value={editForm.capacityKgPerMonth}
              onChange={(e) => setEditForm({ ...editForm, capacityKgPerMonth: e.target.value })}
            />
            <Input
              label="Total Terkumpul (kg)"
              type="number"
              min={0}
              value={editForm.totalCollectedKg}
              onChange={(e) => setEditForm({ ...editForm, totalCollectedKg: e.target.value })}
            />
          </div>
          <Textarea
            label="Alamat Lengkap"
            rows={2}
            value={editForm.address}
            onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
            required
          />
          {editForm.status === 'Rejected' && (
            <Input
              label="Alasan Penolakan"
              value={editForm.rejectionReason}
              onChange={(e) => setEditForm({ ...editForm, rejectionReason: e.target.value })}
            />
          )}
          <Textarea
            label="Catatan"
            rows={2}
            value={editForm.notes}
            onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
          />
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditTarget(null)}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={actionLoading}
              className="w-full sm:w-auto"
            >
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={actionLoading}
        title="Hapus Data Mitra?"
        description={`Apakah Anda yakin ingin menghapus data mitra "${deleteTarget?.businessName}"? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Ya, Hapus Mitra"
      />
    </div>
  );
}
