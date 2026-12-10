import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Clock, MapPin, Navigation, Search } from 'lucide-react';
import {
  DEFAULT_PICKUP_SCHEDULE,
  fetchDropBins,
  fetchPickupSchedule,
} from '@/src/lib/firestoreService';
import type { DropBinLocation, PickupScheduleSetting } from '@/src/types/bangbin';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  ImageWithFallback,
  LoadingSkeleton,
  StatusIndicator,
} from '@/src/components/ui/DesignSystem';
import { ArticleSummarySection } from '@/src/components/articles/ArticleSection';
import { BANGBIN_IMAGES } from '@/src/lib/mediaAssets';

const DROPBIN_IMAGE = BANGBIN_IMAGES.dropbinStationStreet;

export function DropBinMapPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [stations, setStations] = useState<DropBinLocation[]>([]);
  const [schedule, setSchedule] = useState<PickupScheduleSetting>(DEFAULT_PICKUP_SCHEDULE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [bins, sched] = await Promise.all([fetchDropBins(), fetchPickupSchedule()]);
      setStations(bins);
      setSchedule(sched.data);
      if (bins.length > 0 && !selectedId) {
        setSelectedId(bins[0].id);
      }
    } catch {
      setError('Gagal memuat data titik DropBin dari database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(stations.map((s) => s.city))).sort();
    return ['Semua', ...unique];
  }, [stations]);

  const filtered = useMemo(() => {
    return stations.filter((s) => {
      const matchSearch =
        !searchQuery.trim() ||
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.city.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCity = cityFilter === 'Semua' || s.city === cityFilter;
      const matchStatus = statusFilter === 'Semua' || s.status === statusFilter;
      return matchSearch && matchCity && matchStatus;
    });
  }, [stations, searchQuery, cityFilter, statusFilter]);

  const activeStation = useMemo(() => {
    return filtered.find((s) => s.id === selectedId) || filtered[0] || null;
  }, [filtered, selectedId]);

  // Map lat/lng normalization onto a clean interactive 600x360 spatial canvas
  const projectPoint = (lat: number, lng: number) => {
    const minLat = -6.45;
    const maxLat = -6.12;
    const minLng = 106.58;
    const maxLng = 107.08;
    const x = ((lng - minLng) / (maxLng - minLng)) * 520 + 40;
    const y = ((maxLat - lat) / (maxLat - minLat)) * 280 + 40;
    return {
      x: Math.max(28, Math.min(572, x)),
      y: Math.max(28, Math.min(332, y)),
    };
  };

  return (
    <div>
      {/* Header */}
      <section className="bg-bangbin-green-light/60 py-12 sm:py-16 border-b border-slate-200/70">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-extrabold text-bangbin-orange mb-2">
                Jaringan Titik Kumpul Plastik
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-bangbin-ink mb-4">
                Peta Lokasi DropBin BangBin
              </h1>
              <p className="text-sm sm:text-base text-bangbin-muted leading-relaxed max-w-2xl mb-6">
                Temukan stasiun DropBin terdekat untuk menyetorkan botol PET, HDPE, dan wadah PP
                yang sudah bersih dan terpilah. Data lokasi dan jadwal operasional terhubung
                langsung dengan sistem pusat BangBin.
              </p>
              <div className="inline-flex flex-wrap items-center gap-4 bg-white rounded-2xl border border-slate-200 px-5 py-3 text-xs font-bold text-bangbin-ink">
                <span className="inline-flex items-center gap-1.5 text-bangbin-green">
                  <CalendarClock className="w-4 h-4" />
                  Operasional Pickup: {schedule.operationalDays.join(', ')}
                </span>
                <span aria-hidden="true" className="text-slate-300">|</span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className="w-4 h-4 text-bangbin-orange" />
                  {schedule.startTime} - {schedule.endTime} WIB
                </span>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                <ImageWithFallback
                  src={DROPBIN_IMAGE}
                  alt="Kios DropBin BangBin di area publik"
                  fallbackTitle="DropBin Station"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Map & Directory */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          {/* Filter Controls */}
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama DropBin, jalan, atau kota..."
                aria-label="Cari titik DropBin"
                className="w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 py-2.5 text-sm text-bangbin-ink focus:border-bangbin-green focus:ring-2 focus:ring-bangbin-green/15 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                aria-label="Filter kota"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-bangbin-ink focus:border-bangbin-green focus:outline-none"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c === 'Semua' ? 'Semua Wilayah' : c}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 p-1 bg-bangbin-gray rounded-xl border border-slate-200/70">
                {['Semua', 'Aktif', 'Penuh', 'Maintenance'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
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

          {loading && <LoadingSkeleton rows={4} />}
          {!loading && error && <ErrorBanner message={error} onRetry={loadData} />}

          {!loading && !error && stations.length === 0 && (
            <EmptyState
              icon={<MapPin className="w-6 h-6" />}
              title="Data Lokasi DropBin Belum Tersedia"
              description="Admin BangBin belum menambahkan titik DropBin ke database. Silakan hubungi tim BangBin atau daftar sebagai Mitra pengumpul."
              action={
                <Button variant="primary" onClick={() => onNavigate('/daftar-mitra')}>
                  Daftar Jadi Mitra BangBin
                </Button>
              }
            />
          )}

          {!loading && !error && stations.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Station List */}
              <div className="lg:col-span-5 space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {filtered.length === 0 ? (
                  <EmptyState
                    title="Tidak Ada DropBin Cocok"
                    description="Coba ubah kata kunci pencarian atau filter wilayah Anda."
                    action={
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSearchQuery('');
                          setCityFilter('Semua');
                          setStatusFilter('Semua');
                        }}
                      >
                        Reset Filter
                      </Button>
                    }
                  />
                ) : (
                  filtered.map((station) => {
                    const isSelected = activeStation?.id === station.id;
                    return (
                      <Card
                        key={station.id}
                        onClick={() => setSelectedId(station.id)}
                        className={`p-5 transition-all ${
                          isSelected
                            ? 'border-bangbin-green ring-2 ring-bangbin-green/15 bg-bangbin-green-light/25'
                            : 'hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <h3 className="text-base font-extrabold text-bangbin-ink leading-snug">
                            {station.name}
                          </h3>
                          <StatusIndicator status={station.status} />
                        </div>
                        <p className="text-xs font-bold text-bangbin-orange mb-1">{station.city}</p>
                        <p className="text-sm text-bangbin-muted mb-3">{station.address}</p>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-bangbin-muted">
                          <span className="font-semibold tabular-nums">{station.operatingHours}</span>
                          <span>{station.acceptedTypes.join(' · ')}</span>
                        </div>
                      </Card>
                    );
                  })
                )}
              </div>

              {/* Interactive Spatial Map Preview + Selected Details */}
              <div className="lg:col-span-7 space-y-5">
                <Card className="p-4 sm:p-5 bg-bangbin-green-light/30 overflow-hidden">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-extrabold text-bangbin-green">
                      Peta Interaktif Titik DropBin ({filtered.length} lokasi)
                    </span>
                    <span className="text-xs text-bangbin-muted">
                      Klik pin untuk melihat detail stasiun
                    </span>
                  </div>

                  <div className="relative rounded-2xl bg-[#E8F3F0] border border-bangbin-green/15 overflow-hidden">
                    <svg
                      viewBox="0 0 600 360"
                      className="w-full h-auto block select-none"
                      role="img"
                      aria-label="Peta interaktif titik DropBin BangBin"
                    >
                      {/* Subtle grid & river/road lines for spatial orientation */}
                      <defs>
                        <pattern id="mapgrid" width="40" height="40" patternUnits="userSpaceOnUse">
                          <path
                            d="M 40 0 L 0 0 0 40"
                            fill="none"
                            stroke="#CBE3DC"
                            strokeWidth="1"
                          />
                        </pattern>
                      </defs>
                      <rect width="600" height="360" fill="url(#mapgrid)" />
                      <path
                        d="M 40 165 Q 240 120 350 185 T 560 150"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 270 30 Q 290 180 265 335"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 110 290 Q 320 245 520 270"
                        fill="none"
                        stroke="#D3EAE3"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />

                      {filtered.map((station) => {
                        const { x, y } = projectPoint(station.lat, station.lng);
                        const isSelected = activeStation?.id === station.id;
                        const fill =
                          station.status === 'Aktif'
                            ? '#046C65'
                            : station.status === 'Penuh'
                              ? '#FF5200'
                              : '#64748B';

                        return (
                          <g
                            key={station.id}
                            transform={`translate(${x}, ${y})`}
                            onClick={() => setSelectedId(station.id)}
                            className="cursor-pointer"
                          >
                            {isSelected && (
                              <circle r="20" fill={fill} fillOpacity="0.18" />
                            )}
                            <circle
                              r={isSelected ? 11 : 8}
                              fill={fill}
                              stroke="#FFFFFF"
                              strokeWidth="3"
                            />
                            <text
                              y={-15}
                              textAnchor="middle"
                              className="text-[10px] font-bold fill-[#122624]"
                            >
                              {station.city}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </Card>

                {activeStation && (
                  <Card className="p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                      <div>
                        <p className="text-xs font-bold text-bangbin-orange mb-1">
                          {activeStation.city}
                        </p>
                        <h3 className="text-xl font-extrabold text-bangbin-ink">
                          {activeStation.name}
                        </h3>
                      </div>
                      <StatusIndicator status={activeStation.status} />
                    </div>
                    <p className="text-sm text-bangbin-muted mb-4">{activeStation.address}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-5">
                      <div className="bg-bangbin-gray rounded-xl p-3.5">
                        <p className="text-xs font-bold text-bangbin-muted mb-1">Jam Operasional</p>
                        <p className="font-bold text-bangbin-ink tabular-nums">
                          {activeStation.operatingHours}
                        </p>
                      </div>
                      <div className="bg-bangbin-gray rounded-xl p-3.5">
                        <p className="text-xs font-bold text-bangbin-muted mb-1">
                          Plastik yang Diterima
                        </p>
                        <p className="font-bold text-bangbin-green">
                          {activeStation.acceptedTypes.join(', ')}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                      <span className="font-mono text-xs text-bangbin-muted tabular-nums">
                        Koordinat: {activeStation.lat.toFixed(4)}, {activeStation.lng.toFixed(4)}
                      </span>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${activeStation.lat},${activeStation.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bangbin-green text-white text-xs font-bold hover:bg-bangbin-green-dark transition-colors"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Petunjuk Arah
                      </a>
                    </div>
                  </Card>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Artikel Terbaru Section (Wajib tampil di DropBin Map) */}
      <ArticleSummarySection onNavigate={onNavigate} />
    </div>
  );
}
