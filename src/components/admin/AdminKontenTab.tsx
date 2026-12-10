import React, { useMemo, useState } from 'react';
import {
  Edit3,
  Globe,
  ImagePlus,
  Newspaper,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import {
  createArticle,
  deleteArticle,
  deleteStorageFile,
  updateArticle,
  uploadArticleImage,
} from '@/src/lib/firestoreService';
import {
  ARTICLE_CATEGORIES,
  formatDateId,
  mapFirebaseErrorMessage,
  VALIDATION_LIMITS,
} from '@/src/lib/validation';
import type { Article, ArticleCategory, ArticleStatus } from '@/src/types/bangbin';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { BANGBIN_IMAGES } from '@/src/lib/mediaAssets';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ImageWithFallback,
  Input,
  LoadingSkeleton,
  Modal,
  Select,
  StatusIndicator,
  Textarea,
} from '@/src/components/ui/DesignSystem';

const PRESET_ARTICLE_IMAGES = [
  { label: 'DropBin Taman Kota', url: BANGBIN_IMAGES.heroRecyclingHub },
  { label: 'Tim Sortir Plastik', url: BANGBIN_IMAGES.aboutSortingFacility },
  { label: 'Kios DropBin Jalan', url: BANGBIN_IMAGES.dropbinStationStreet },
  { label: 'Klasifikasi Plastik', url: BANGBIN_IMAGES.edukasiPlasticTypes },
  { label: 'Proses Pelet Daur Ulang', url: BANGBIN_IMAGES.articlePelletProcess },
];

export function AdminKontenTab({
  articles,
  loading,
  onReload,
}: {
  articles: Article[];
  loading: boolean;
  onReload: () => Promise<void>;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | ArticleStatus>('Semua');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ArticleCategory>('Berita');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [authorName, setAuthorName] = useState('Tim Editorial BangBin');
  const [status, setStatus] = useState<ArticleStatus>('Published');
  const [isFeatured, setIsFeatured] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [storagePath, setStoragePath] = useState('');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      const matchSearch =
        !q ||
        (a.title || '').toLowerCase().includes(q) ||
        (a.category || '').toLowerCase().includes(q) ||
        (a.summary || '').toLowerCase().includes(q);
      const matchStatus = statusFilter === 'Semua' || a.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [articles, search, statusFilter]);

  const openCreateModal = () => {
    setEditingArticle(null);
    setTitle('');
    setCategory('Berita');
    setSummary('');
    setContent('');
    setAuthorName(user?.displayName || 'Tim Editorial BangBin');
    setStatus('Published');
    setIsFeatured(false);
    setImageUrl('');
    setStoragePath('');
    setUploadProgress(null);
    setUploadError(null);
    setModalOpen(true);
  };

  const openEditModal = (a: Article) => {
    setEditingArticle(a);
    setTitle(a.title);
    setCategory(a.category);
    setSummary(a.summary);
    setContent(a.content);
    setAuthorName(a.authorName);
    setStatus(a.status);
    setIsFeatured(Boolean(a.isFeatured));
    setImageUrl(a.imageUrl);
    setStoragePath(a.storagePath || '');
    setUploadProgress(null);
    setUploadError(null);
    setModalOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploadProgress(1);
    try {
      const oldStoragePath = storagePath;
      const uploaded = await uploadArticleImage(file, (pct) => setUploadProgress(pct));
      setImageUrl(uploaded.imageUrl);
      setStoragePath(uploaded.storagePath);
      if (oldStoragePath && oldStoragePath !== uploaded.storagePath) {
        await deleteStorageFile(oldStoragePath);
      }
      showToast('Gambar berhasil diunggah ke Firebase Storage.', 'success');
    } catch (err) {
      const msg =
        err instanceof Error && !err.message.includes('storage/')
          ? err.message
          : mapFirebaseErrorMessage(err);
      setUploadError(msg);
      showToast(msg, 'error');
    } finally {
      setUploadProgress(null);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent, overrideStatus?: ArticleStatus) => {
    e.preventDefault();
    if (!user || saving) return;

    const finalStatus = overrideStatus || status;
    if (title.trim().length < VALIDATION_LIMITS.articleTitle.min) {
      showToast('Judul artikel minimal 5 karakter.', 'error');
      return;
    }
    if (summary.trim().length < VALIDATION_LIMITS.articleSummary.min) {
      showToast('Ringkasan artikel minimal 10 karakter.', 'error');
      return;
    }
    if (content.trim().length < VALIDATION_LIMITS.articleContent.min) {
      showToast('Isi artikel minimal 20 karakter.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        category,
        summary,
        content,
        imageUrl,
        storagePath,
        authorName,
        authorUid: user.uid,
        status: finalStatus,
        isFeatured,
      };
      if (editingArticle) {
        await updateArticle(
          editingArticle.id,
          payload,
          editingArticle.status === 'Draft'
        );
        showToast(
          finalStatus === 'Published'
            ? 'Artikel diperbarui dan diterbitkan ke halaman publik.'
            : 'Artikel disimpan sebagai Draft.',
          'success'
        );
      } else {
        await createArticle(payload);
        showToast(
          finalStatus === 'Published'
            ? 'Artikel baru berhasil diterbitkan!'
            : 'Artikel baru disimpan sebagai Draft.',
          'success'
        );
      }
      setModalOpen(false);
      await onReload();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleStatus = async (art: Article) => {
    if (!user) return;
    const nextStatus: ArticleStatus = art.status === 'Published' ? 'Draft' : 'Published';
    try {
      await updateArticle(
        art.id,
        {
          title: art.title,
          category: art.category,
          summary: art.summary,
          content: art.content,
          imageUrl: art.imageUrl,
          storagePath: art.storagePath || '',
          authorName: art.authorName,
          authorUid: art.authorUid || user.uid,
          status: nextStatus,
          isFeatured: art.isFeatured,
        },
        art.status === 'Draft'
      );
      showToast(
        nextStatus === 'Published'
          ? `Artikel "${art.title}" diterbitkan.`
          : `Artikel "${art.title}" dikembalikan ke Draft.`,
        'success'
      );
      await onReload();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteArticle(deleteTarget.id, deleteTarget.storagePath);
      showToast(`Artikel "${deleteTarget.title}" berhasil dihapus.`, 'info');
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
        <div className="flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau kategori artikel..."
              aria-label="Cari artikel"
              className="w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 py-2.5 text-sm text-bangbin-ink focus:border-bangbin-green focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
            <div className="flex items-center gap-1 p-1 bg-bangbin-gray rounded-xl">
              {(['Semua', 'Published', 'Draft'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    statusFilter === st
                      ? 'bg-white text-bangbin-green shadow-xs'
                      : 'text-bangbin-muted hover:text-bangbin-ink'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <Button
              variant="orange"
              onClick={openCreateModal}
              icon={<Plus className="w-4 h-4" />}
            >
              Buat Artikel Baru
            </Button>
          </div>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-extrabold text-bangbin-ink flex items-center gap-2">
            <Newspaper className="w-5 h-5 text-bangbin-green" />
            Daftar Konten Artikel & Berita
          </h2>
          <span className="text-xs font-bold text-bangbin-muted tabular-nums">
            {filtered.length} artikel
          </span>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Newspaper className="w-6 h-6" />}
            title="Belum Ada Artikel"
            description="Buat artikel pertama Anda sebagai Draft atau terbitkan langsung ke halaman publik BangBin."
            action={
              <Button variant="orange" onClick={openCreateModal} icon={<Plus className="w-4 h-4" />}>
                Buat Artikel Pertama
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((art) => (
              <div
                key={art.id}
                className="rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-bangbin-gray/40 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-24 h-16 rounded-xl overflow-hidden bg-bangbin-gray shrink-0">
                    <ImageWithFallback
                      src={art.imageUrl}
                      alt={art.title}
                      fallbackTitle={art.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-bangbin-muted mb-1">
                      <span className="text-bangbin-green">{art.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateId(art.publishedAt)}</span>
                      {art.isFeatured && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-bangbin-orange">
                            <Star className="w-3 h-3 fill-current" /> Unggulan
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-bangbin-ink truncate">
                      {art.title}
                    </h3>
                    <div className="mt-1">
                      <StatusIndicator status={art.status} />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 justify-end">
                  <Button
                    size="sm"
                    variant={art.status === 'Published' ? 'outline' : 'secondary'}
                    onClick={() => handleQuickToggleStatus(art)}
                    icon={<Globe className="w-3.5 h-3.5" />}
                  >
                    {art.status === 'Published' ? 'Jadikan Draft' : 'Terbitkan'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => openEditModal(art)}
                    title="Edit Artikel"
                    aria-label="Edit Artikel"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-xl border border-slate-200 text-bangbin-ink hover:bg-white transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(art)}
                    title="Hapus Artikel"
                    aria-label="Hapus Artikel"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-xl border border-slate-200 text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Create / Edit Article Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingArticle ? 'Edit Artikel' : 'Buat Artikel Baru'}
        subtitle="Gambar diunggah ke Firebase Storage dan konten diterbitkan ke Firestore."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={(e) => handleSave(e)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <Input
                label="Judul Artikel"
                placeholder="Minimal 5 karakter..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={VALIDATION_LIMITS.articleTitle.max}
                required
              />
            </div>
            <Select
              label="Kategori"
              value={category}
              onChange={(e) => setCategory(e.target.value as ArticleCategory)}
              options={ARTICLE_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nama Penulis"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              maxLength={VALIDATION_LIMITS.picName.max}
              required
            />
            <Select
              label="Status Publikasi"
              value={status}
              onChange={(e) => setStatus(e.target.value as ArticleStatus)}
              options={[
                { value: 'Published', label: 'Published (Tampil di Publik)' },
                { value: 'Draft', label: 'Draft (Disimpan Internal)' },
              ]}
            />
          </div>

          {/* Image Upload to Firebase Storage */}
          <div className="rounded-2xl border border-slate-200 bg-bangbin-gray/50 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-bangbin-ink">Gambar Sampul Artikel</p>
                <p className="text-xs text-bangbin-muted">
                  Unggah JPG/PNG/WebP (maks 5 MB) ke Firebase Storage atau pilih aset BangBin.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bangbin-green text-white text-xs font-bold hover:bg-bangbin-green-dark cursor-pointer transition-colors shrink-0">
                <ImagePlus className="w-4 h-4" />
                <span>Unggah Gambar</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {uploadProgress !== null && (
              <div className="space-y-1">
                <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-bangbin-orange transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-xs font-bold text-bangbin-muted tabular-nums">
                  Mengunggah ke Firebase Storage: {uploadProgress}%
                </p>
              </div>
            )}

            {uploadError && (
              <p className="text-xs font-bold text-red-600 bg-red-50 rounded-xl p-3">
                {uploadError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-4 aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 bg-white">
                <ImageWithFallback
                  src={imageUrl}
                  alt="Pratinjau gambar artikel"
                  fallbackTitle="Pratinjau Gambar"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-8 space-y-2">
                <Input
                  label="URL Gambar (Otomatis terisi setelah unggah)"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setStoragePath('');
                  }}
                  placeholder="https://... atau pilih aset bawaan"
                  maxLength={VALIDATION_LIMITS.imageUrl.max}
                />
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_ARTICLE_IMAGES.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        setImageUrl(preset.url);
                        setStoragePath('');
                      }}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-bangbin-muted hover:border-bangbin-green hover:text-bangbin-green"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <Textarea
            label="Ringkasan Singkat"
            rows={2}
            placeholder="Ringkasan 1-2 kalimat yang muncul di kartu artikel..."
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            maxLength={VALIDATION_LIMITS.articleSummary.max}
            required
          />

          <Textarea
            label="Isi Lengkap Artikel"
            rows={6}
            placeholder="Tuliskan isi artikel lengkap di sini..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={VALIDATION_LIMITS.articleContent.max}
            required
          />

          <label className="flex items-center gap-2.5 text-sm font-bold text-bangbin-ink cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="w-4 h-4 accent-bangbin-orange rounded"
            />
            <span>Jadikan Artikel Unggulan (Tampil besar di kiri halaman Artikel & Berita)</span>
          </label>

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
              type="button"
              variant="secondary"
              loading={saving}
              onClick={(e) => handleSave(e, 'Draft')}
              className="w-full sm:w-auto"
            >
              Simpan Draft
            </Button>
            <Button
              type="button"
              variant="orange"
              loading={saving}
              onClick={(e) => handleSave(e, 'Published')}
              className="w-full sm:w-auto"
            >
              Terbitkan Sekarang
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Hapus Artikel?"
        description={`Artikel "${deleteTarget?.title}" akan dihapus permanen dan tidak lagi tampil di website publik.`}
        confirmLabel="Ya, Hapus Artikel"
      />
    </div>
  );
}
