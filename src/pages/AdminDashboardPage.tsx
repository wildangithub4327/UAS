import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Database,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Newspaper,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import {
  DEFAULT_PICKUP_SCHEDULE,
  fetchAllArticlesAdmin,
  fetchAllPartnersAdmin,
  fetchAllPickupsAdmin,
  fetchContactsAdmin,
  fetchDropBins,
  fetchPickupSchedule,
  seedStarterContentAdmin,
  updatePartnerStatusAdmin,
} from '@/src/lib/firestoreService';
import { mapFirebaseErrorMessage, resolveAccountDestination } from '@/src/lib/validation';
import type {
  Article,
  ContactMessage,
  DropBinLocation,
  Partner,
  PickupRequest,
  PickupScheduleSetting,
} from '@/src/types/bangbin';
import { BANGBIN_LOGO_PATH } from '@/src/components/layout/Navbar';
import {
  Button,
  Card,
  ErrorBanner,
  LoadingSkeleton,
  StatusIndicator,
} from '@/src/components/ui/DesignSystem';
import { AdminMitraTab } from '@/src/components/admin/AdminMitraTab';
import { AdminKontenTab } from '@/src/components/admin/AdminKontenTab';
import { AdminJadwalTab } from '@/src/components/admin/AdminJadwalTab';
import {
  AdminDropBinTab,
  AdminKontakTab,
} from '@/src/components/admin/AdminDropBinKontakTabs';

type AdminTab = 'ringkasan' | 'mitra' | 'konten' | 'jadwal' | 'dropbins' | 'kontak';

export function AdminDashboardPage({
  onNavigate,
}: {
  onNavigate: (path: string, options?: { replace?: boolean }) => void;
}) {
  const { authReady, roleLoading, partnerLoading, user, isAdmin, partner, logout } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>('ringkasan');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [pickups, setPickups] = useState<PickupRequest[]>([]);
  const [schedule, setSchedule] = useState<PickupScheduleSetting>(DEFAULT_PICKUP_SCHEDULE);
  const [dropbins, setDropbins] = useState<DropBinLocation[]>([]);
  const [contacts, setContacts] = useState<ContactMessage[]>([]);
  const [seeding, setSeeding] = useState(false);

  const isCheckingAccess = !authReady || roleLoading || partnerLoading;

  useEffect(() => {
    if (isCheckingAccess) return;
    if (!user || !isAdmin) {
      const dest = resolveAccountDestination({
        hasUser: Boolean(user),
        isAdmin: false,
        partnerStatus: partner?.status ?? null,
      });
      onNavigate(dest, { replace: true });
    }
  }, [isCheckingAccess, user, isAdmin, partner?.status, onNavigate]);

  const loadAllAdminData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [pList, aList, reqList, schedRes, binList, msgList] = await Promise.all([
        fetchAllPartnersAdmin(),
        fetchAllArticlesAdmin(),
        fetchAllPickupsAdmin(),
        fetchPickupSchedule(),
        fetchDropBins(),
        fetchContactsAdmin(),
      ]);
      setPartners(pList);
      setArticles(aList);
      setPickups(reqList);
      setSchedule(schedRes.data);
      setDropbins(binList);
      setContacts(msgList);
    } catch (err) {
      setError(mapFirebaseErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isCheckingAccess && user && isAdmin) {
      loadAllAdminData();
    }
  }, [isCheckingAccess, user?.uid, isAdmin]);

  const handleSeedStarter = async () => {
    if (!user || seeding) return;
    setSeeding(true);
    try {
      await seedStarterContentAdmin(user.uid, user.displayName || 'Admin BangBin');
      showToast('Data awal (5 Artikel, 5 Titik DropBin, & Jadwal Pickup) berhasil ditambahkan!', 'success');
      await loadAllAdminData();
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast('Anda telah keluar dari Dashboard Admin.', 'info');
    onNavigate('/', { replace: true });
  };

  // --- Access Guards ---
  if (isCheckingAccess || !user || !isAdmin) {
    return (
      <div className="min-h-screen bg-bangbin-gray p-8 max-w-6xl mx-auto">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  const pendingPartners = partners.filter((p) => p.status === 'Pending');
  const approvedPartners = partners.filter((p) => p.status === 'Approved');
  const publishedArticles = articles.filter((a) => a.status === 'Published');
  const unreadContacts = contacts.filter((c) => c.status === 'Baru');

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'ringkasan', label: 'Ringkasan', icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      id: 'mitra',
      label: 'Data Mitra',
      icon: <Users className="w-4 h-4" />,
      badge: pendingPartners.length,
    },
    { id: 'konten', label: 'Kelola Konten', icon: <Newspaper className="w-4 h-4" /> },
    { id: 'jadwal', label: 'Jadwal Pickup', icon: <CalendarClock className="w-4 h-4" /> },
    { id: 'dropbins', label: 'Titik DropBin', icon: <MapPin className="w-4 h-4" /> },
    {
      id: 'kontak',
      label: 'Pesan Kontak',
      icon: <Mail className="w-4 h-4" />,
      badge: unreadContacts.length,
    },
  ];

  return (
    <div className="min-h-screen bg-bangbin-gray flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-white border-r border-slate-200 flex-col justify-between shrink-0">
        <div>
          <div className="h-[72px] px-6 flex items-center border-b border-slate-100">
            <img src={BANGBIN_LOGO_PATH} alt="BangBin" className="h-10 w-auto object-contain" />
          </div>
          <div className="p-4">
            <p className="px-3 text-xs font-extrabold text-bangbin-muted mb-2">Panel Admin</p>
            <nav className="space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                    activeTab === item.id
                      ? 'bg-bangbin-green-light text-bangbin-green'
                      : 'text-bangbin-muted hover:bg-bangbin-gray hover:text-bangbin-ink'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="font-mono text-xs font-extrabold text-bangbin-orange tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100">
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start text-red-600 hover:border-red-200"
            onClick={handleLogout}
            icon={<LogOut className="w-4 h-4" />}
          >
            Keluar
          </Button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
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
                  aria-label="Tutup menu admin"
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
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold ${
                      activeTab === item.id
                        ? 'bg-bangbin-green-light text-bangbin-green'
                        : 'text-bangbin-muted'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="font-mono text-xs font-extrabold text-bangbin-orange">
                        {item.badge}
                      </span>
                    )}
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
              aria-label="Buka menu admin"
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-bangbin-ink"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs font-bold text-bangbin-orange">Administrator BangBin</p>
              <h1 className="text-base sm:text-lg font-extrabold text-bangbin-ink truncate">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h1>
            </div>
          </div>
          <p className="hidden sm:block text-xs font-bold text-bangbin-muted truncate">
            {user.email}
          </p>
        </header>

        <main className="p-4 sm:p-8 max-w-[1200px] w-full mx-auto space-y-6">
          {error && <ErrorBanner message={error} onRetry={loadAllAdminData} />}

          {activeTab === 'ringkasan' && (
            <div className="space-y-6">
              {/* KPI Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <Card className="p-6">
                  <p className="text-xs font-bold text-bangbin-muted mb-1">Total Mitra</p>
                  <p className="text-3xl font-extrabold text-bangbin-ink tabular-nums">
                    {partners.length}
                  </p>
                  <p className="text-xs text-bangbin-green font-bold mt-2">
                    {approvedPartners.length} disetujui · {pendingPartners.length} menunggu
                  </p>
                </Card>
                <Card className="p-6">
                  <p className="text-xs font-bold text-bangbin-muted mb-1">Artikel Published</p>
                  <p className="text-3xl font-extrabold text-bangbin-green tabular-nums">
                    {publishedArticles.length}
                  </p>
                  <p className="text-xs text-bangbin-muted mt-2">
                    Dari total {articles.length} artikel
                  </p>
                </Card>
                <Card className="p-6">
                  <p className="text-xs font-bold text-bangbin-muted mb-1">Permintaan Pickup</p>
                  <p className="text-3xl font-extrabold text-bangbin-orange tabular-nums">
                    {pickups.length}
                  </p>
                  <p className="text-xs text-bangbin-muted mt-2">
                    Kuota harian: {schedule.dailyQuota} trip/hari
                  </p>
                </Card>
                <Card className="p-6">
                  <p className="text-xs font-bold text-bangbin-muted mb-1">Titik DropBin</p>
                  <p className="text-3xl font-extrabold text-bangbin-ink tabular-nums">
                    {dropbins.length}
                  </p>
                  <p className="text-xs text-bangbin-muted mt-2">
                    {unreadContacts.length} pesan kontak baru
                  </p>
                </Card>
              </div>

              {/* Optional 1-click starter content seeding when empty */}
              {(articles.length === 0 || dropbins.length === 0) && (
                <Card className="p-6 bg-bangbin-green-light/70 border-bangbin-green/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <Database className="w-6 h-6 text-bangbin-green shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-extrabold text-bangbin-ink">
                        Isi Konten Awal Publik BangBin
                      </h2>
                      <p className="text-xs text-bangbin-muted mt-1 leading-relaxed">
                        Database artikel atau titik DropBin masih kosong. Klik tombol di samping
                        untuk menambahkan 5 artikel publik, 5 lokasi DropBin Jabodetabek, dan
                        jadwal operasional awal ke Firestore.
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="primary"
                    loading={seeding}
                    onClick={handleSeedStarter}
                    className="shrink-0"
                  >
                    Isi Data Awal
                  </Button>
                </Card>
              )}

              {/* Pending Partners Action Queue */}
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-extrabold text-bangbin-ink">
                    Antrean Verifikasi Mitra Pending
                  </h2>
                  <Button size="sm" variant="outline" onClick={() => setActiveTab('mitra')}>
                    Kelola Semua Mitra
                  </Button>
                </div>

                {loading ? (
                  <LoadingSkeleton rows={3} />
                ) : pendingPartners.length === 0 ? (
                  <p className="text-sm text-bangbin-muted py-4">
                    Semua pendaftaran mitra telah diproses. Tidak ada antrean Pending saat ini.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {pendingPartners.map((p) => (
                      <div
                        key={p.docId || p.uid}
                        className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <p className="text-sm font-extrabold text-bangbin-ink">
                            {p.businessName}
                          </p>
                          <p className="text-xs text-bangbin-muted">
                            {p.picName} · {p.city} · {p.businessType}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusIndicator status={p.status} />
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<CheckCircle2 className="w-4 h-4" />}
                            onClick={async () => {
                              try {
                                await updatePartnerStatusAdmin(p.docId || p.uid, 'Approved', '');
                                showToast(`Mitra "${p.businessName}" disetujui.`, 'success');
                                await loadAllAdminData();
                              } catch (err) {
                                showToast(mapFirebaseErrorMessage(err), 'error');
                              }
                            }}
                          >
                            Setujui
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Quick Schedule Snapshot */}
              <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Truck className="w-6 h-6 text-bangbin-orange shrink-0" />
                  <div>
                    <h2 className="text-sm font-extrabold text-bangbin-ink">
                      Jadwal Pickup Operasional Aktif
                    </h2>
                    <p className="text-xs text-bangbin-muted mt-0.5 tabular-nums">
                      {(schedule.operationalDays || []).join(', ') || '-'} · {schedule.startTime} -{' '}
                      {schedule.endTime} WIB · Kuota {schedule.dailyQuota} trip/hari
                    </p>
                  </div>
                </div>
                <Button size="sm" variant="secondary" onClick={() => setActiveTab('jadwal')}>
                  Ubah Jadwal
                </Button>
              </Card>
            </div>
          )}

          {activeTab === 'mitra' && (
            <AdminMitraTab partners={partners} loading={loading} onReload={loadAllAdminData} />
          )}

          {activeTab === 'konten' && (
            <AdminKontenTab articles={articles} loading={loading} onReload={loadAllAdminData} />
          )}

          {activeTab === 'jadwal' && (
            <AdminJadwalTab
              schedule={schedule}
              pickups={pickups}
              loading={loading}
              onReload={loadAllAdminData}
            />
          )}

          {activeTab === 'dropbins' && (
            <AdminDropBinTab dropbins={dropbins} loading={loading} onReload={loadAllAdminData} />
          )}

          {activeTab === 'kontak' && (
            <AdminKontakTab contacts={contacts} loading={loading} onReload={loadAllAdminData} />
          )}
        </main>
      </div>
    </div>
  );
}
