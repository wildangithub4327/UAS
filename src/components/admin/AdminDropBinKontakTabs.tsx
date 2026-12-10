import React, { useState } from 'react';
import { Edit3, Mail, MapPin, Plus, Trash2 } from 'lucide-react';
import {
  deleteContactAdmin,
  deleteDropBinAdmin,
  saveDropBinAdmin,
  updateContactStatusAdmin,
} from '@/src/lib/firestoreService';
import {
  DROPBIN_STATUSES,
  formatDateId,
  mapFirebaseErrorMessage,
} from '@/src/lib/validation';
import type {
  ContactMessage,
  ContactStatus,
  DropBinLocation,
  DropBinStatus,
} from '@/src/types/bangbin';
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

export function AdminDropBinTab({
  dropbins,
  loading,
  onReload,
}: {
  dropbins: DropBinLocation[];
  loading: boolean;
  onReload: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DropBinLocation | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    address: '',
    city: '',
    operatingHours: '07:00 - 20:00 WIB',
    acceptedTypesText: 'PET Bening, HDPE, PP',
    status: 'Aktif' as DropBinStatus,
    lat: '-6.2088',
    lng: '106.8456',
  });

  const openCreate = () => {
    setEditingId(null);
    setForm({
      name: '',
      address: '',
      city: '',
      operatingHours: '07:00 - 20:00 WIB',
      acceptedTypesText: 'PET Bening, HDPE, PP',
      status: 'Aktif',
      lat: '-6.2088',
      lng: '106.8456',
    });
    setModalOpen(true);
  };

  const openEdit = (bin: DropBinLocation) => {
    setEditingId(bin.id);
    setForm({
      name: bin.name,
      address: bin.address,
      city: bin.city,
      operatingHours: bin.operatingHours,
      acceptedTypesText: bin.acceptedTypes.join(', '),
      status: bin.status,
      lat: String(bin.lat),
      lng: String(bin.lng),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const acceptedTypes = form.acceptedTypesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (acceptedTypes.length === 0) {
      showToast('Masukkan minimal 1 jenis plastik yang diterima.', 'error');
      return;
    }

    setSaving(true);
    try {
      await saveDropBinAdmin(editingId, {
        name: form.name,
        address: form.address,
        city: form.city,
        operatingHours: form.operatingHours,
        acceptedTypes,
        status: form.status,
        lat: Number(form.lat),
        lng: Number(form.lng),
      });
      showToast('Data stasiun DropBin berhasil disimpan.', 'success');
      setModalOpen(false);
      await onReload();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || saving) return;
    setSaving(true);
    try {
      await deleteDropBinAdmin(deleteTarget.id);
      showToast(`Stasiun "${deleteTarget.name}" dihapus.`, 'info');
      setDeleteTarget(null);
      await onReload();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-bangbin-ink flex items-center gap-2">
            <MapPin className="w-5 h-5 text-bangbin-green" />
            Kelola Titik DropBin Publik
          </h2>
          <p className="text-xs text-bangbin-muted mt-0.5">
            Daftar stasiun yang tampil pada halaman DropBin Map.
          </p>
        </div>
        <Button variant="orange" onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
          Tambah Titik DropBin
        </Button>
      </Card>

      <Card className="p-5 sm:p-6">
        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : dropbins.length === 0 ? (
          <EmptyState
            icon={<MapPin className="w-6 h-6" />}
            title="Belum Ada Titik DropBin"
            description="Tambahkan lokasi DropBin baru agar muncul di peta publik BangBin."
            action={
              <Button variant="orange" onClick={openCreate}>
                Tambah DropBin Pertama
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {dropbins.map((bin) => (
              <div
                key={bin.id}
                className="rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <p className="text-xs font-bold text-bangbin-orange">{bin.city}</p>
                      <h3 className="text-base font-extrabold text-bangbin-ink">{bin.name}</h3>
                    </div>
                    <StatusIndicator status={bin.status} />
                  </div>
                  <p className="text-xs text-bangbin-muted mb-2">{bin.address}</p>
                  <p className="text-xs font-semibold text-bangbin-ink tabular-nums">
                    {bin.operatingHours} · {bin.acceptedTypes.join(', ')}
                  </p>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <Button size="sm" variant="outline" onClick={() => openEdit(bin)} icon={<Edit3 className="w-3.5 h-3.5" />}>
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setDeleteTarget(bin)}
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                  >
                    Hapus
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Titik DropBin' : 'Tambah Titik DropBin'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Nama Stasiun DropBin"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Kota / Wilayah"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              required
            />
            <Select
              label="Status Operasional"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as DropBinStatus })}
              options={DROPBIN_STATUSES.map((s) => ({ value: s, label: s }))}
            />
          </div>
          <Textarea
            label="Alamat Lengkap"
            rows={2}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Jam Operasional"
              value={form.operatingHours}
              onChange={(e) => setForm({ ...form, operatingHours: e.target.value })}
              required
            />
            <Input
              label="Plastik Diterima (pisahkan koma)"
              value={form.acceptedTypesText}
              onChange={(e) => setForm({ ...form, acceptedTypesText: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Latitude"
              type="number"
              step="any"
              value={form.lat}
              onChange={(e) => setForm({ ...form, lat: e.target.value })}
              required
            />
            <Input
              label="Longitude"
              type="number"
              step="any"
              value={form.lng}
              onChange={(e) => setForm({ ...form, lng: e.target.value })}
              required
            />
          </div>
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={saving}
              className="w-full sm:w-auto"
            >
              Simpan Lokasi
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Hapus Titik DropBin?"
        description={`Stasiun "${deleteTarget?.name}" akan dihapus dari peta publik DropBin.`}
        confirmLabel="Ya, Hapus"
      />
    </div>
  );
}

export function AdminKontakTab({
  contacts,
  loading,
  onReload,
}: {
  contacts: ContactMessage[];
  loading: boolean;
  onReload: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleStatusChange = async (id: string, status: ContactStatus) => {
    try {
      await updateContactStatusAdmin(id, status);
      showToast('Status pesan diperbarui.', 'success');
      await onReload();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteContactAdmin(deleteTarget.id);
      showToast('Pesan kontak dihapus.', 'info');
      setDeleteTarget(null);
      await onReload();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-extrabold text-bangbin-ink flex items-center gap-2">
            <Mail className="w-5 h-5 text-bangbin-green" />
            Pesan Masuk dari Halaman Kontak
          </h2>
          <span className="text-xs font-bold text-bangbin-muted tabular-nums">
            {contacts.length} pesan
          </span>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : contacts.length === 0 ? (
          <EmptyState
            icon={<Mail className="w-6 h-6" />}
            title="Belum Ada Pesan Masuk"
            description="Pesan yang dikirim pengunjung melalui halaman Kontak akan muncul di sini."
          />
        ) : (
          <div className="space-y-3">
            {contacts.map((msg) => (
              <div
                key={msg.id}
                className="rounded-2xl border border-slate-200 p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-bangbin-ink">{msg.subject}</h3>
                    <p className="text-xs text-bangbin-muted">
                      Dari {msg.name} ({msg.email}) · {formatDateId(msg.createdAt)}
                    </p>
                  </div>
                  <StatusIndicator status={msg.status} />
                </div>
                <p className="text-sm text-bangbin-ink bg-bangbin-gray rounded-xl p-3.5 leading-relaxed">
                  {msg.message}
                </p>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {msg.status !== 'Dibaca' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStatusChange(msg.id, 'Dibaca')}
                    >
                      Tandai Dibaca
                    </Button>
                  )}
                  {msg.status !== 'Selesai' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleStatusChange(msg.id, 'Selesai')}
                    >
                      Tandai Selesai
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setDeleteTarget(msg)}
                  >
                    Hapus
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Hapus Pesan Kontak?"
        description="Pesan ini akan dihapus permanen dari kotak masuk Admin."
        confirmLabel="Ya, Hapus"
      />
    </div>
  );
}
