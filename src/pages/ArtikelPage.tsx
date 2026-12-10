import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calendar, ChevronLeft, ChevronRight, Newspaper, Search } from 'lucide-react';
import { fetchPublishedArticles } from '@/src/lib/firestoreService';
import { ARTICLE_CATEGORIES, formatDateId } from '@/src/lib/validation';
import type { Article } from '@/src/types/bangbin';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  ImageWithFallback,
} from '@/src/components/ui/DesignSystem';

const ITEMS_PER_PAGE = 6;

export function ArtikelPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const loadArticles = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPublishedArticles();
      setArticles(data);
    } catch {
      setError('Gagal memuat daftar artikel dari database. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArticles();
  }, []);

  const filtered = useMemo(() => {
    return articles.filter((art) => {
      const matchCat = selectedCategory === 'Semua' || art.category === selectedCategory;
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        art.title.toLowerCase().includes(q) ||
        art.summary.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [articles, selectedCategory, searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchTerm]);

  // 1. Area Utama Kiri: Artikel Unggulan (prioritize isFeatured, else newest)
  const featuredArticle = useMemo(() => {
    if (filtered.length === 0) return null;
    return filtered.find((a) => a.isFeatured) || filtered[0];
  }, [filtered]);

  // 2. Sidebar Kanan: Latest Post (sorted by publishedAt desc, max 5 items excluding featured or newest if only 1)
  const latestPosts = useMemo(() => {
    if (!featuredArticle) return [];
    const others = filtered.filter((a) => a.id !== featuredArticle.id);
    return (others.length > 0 ? others : [featuredArticle]).slice(0, 5);
  }, [filtered, featuredArticle]);

  // 3. Daftar Artikel Lainnya dalam Grid 3 Kolom
  const gridArticlesSource = useMemo(() => {
    if (!featuredArticle) return [];
    const nonFeatured = filtered.filter((a) => a.id !== featuredArticle.id);
    return nonFeatured.length > 0 ? nonFeatured : filtered;
  }, [filtered, featuredArticle]);

  const totalPages = Math.max(1, Math.ceil(gridArticlesSource.length / ITEMS_PER_PAGE));
  const paginatedGrid = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return gridArticlesSource.slice(start, start + ITEMS_PER_PAGE);
  }, [gridArticlesSource, currentPage]);

  return (
    <div className="bg-white min-h-[75vh]">
      {/* Page Header */}
      <section className="bg-bangbin-green-light/55 py-10 sm:py-12 border-b border-slate-200/70">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold text-bangbin-orange mb-2">
                Kabar, Edukasi & Daur Ulang
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-bangbin-ink">
                Artikel & Berita BangBin
              </h1>
              <p className="text-sm sm:text-base text-bangbin-muted mt-2 leading-relaxed">
                Temukan informasi terbaru seputar kegiatan daur ulang, tips pemilahan plastik,
                hingga kisah kolaborasi bersama mitra BangBin.
              </p>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari judul atau topik artikel..."
                aria-label="Cari artikel"
                className="w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 py-2.5 text-sm text-bangbin-ink focus:border-bangbin-green focus:ring-2 focus:ring-bangbin-green/15 focus:outline-none"
              />
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="mt-7 flex flex-wrap items-center gap-2">
            {['Semua', ...ARTICLE_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-bangbin-green text-white shadow-xs'
                    : 'bg-white text-bangbin-muted border border-slate-200 hover:border-bangbin-green hover:text-bangbin-green'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          {loading && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                <div className="md:col-span-7 lg:col-span-8 h-[420px] rounded-3xl bg-bangbin-gray animate-pulse" />
                <div className="md:col-span-5 lg:col-span-4 h-[420px] rounded-3xl bg-bangbin-gray animate-pulse" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-[300px] rounded-2xl bg-bangbin-gray animate-pulse" />
                ))}
              </div>
            </div>
          )}

          {!loading && error && <ErrorBanner message={error} onRetry={loadArticles} />}

          {!loading && !error && filtered.length === 0 && (
            <EmptyState
              icon={<Newspaper className="w-6 h-6" />}
              title={
                articles.length === 0
                  ? 'Belum Ada Artikel yang Diterbitkan'
                  : 'Tidak Ada Artikel yang Sesuai Filter'
              }
              description={
                articles.length === 0
                  ? 'Saat ini belum ada artikel berstatus Published di koleksi articles Firestore. Artikel yang diterbitkan Admin akan langsung tampil di sini.'
                  : 'Coba ubah kategori atau kata kunci pencarian Anda.'
              }
              action={
                articles.length > 0 ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedCategory('Semua');
                      setSearchTerm('');
                    }}
                  >
                    Tampilkan Semua Artikel
                  </Button>
                ) : undefined
              }
            />
          )}

          {!loading && !error && featuredArticle && (
            <>
              {/* 1 & 2: Area Utama Kiri (Artikel Unggulan) + Sidebar Kanan (Latest Post) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-7 lg:gap-8 items-start mb-14">
                {/* 1. Area Utama Sebelah Kiri: Artikel Unggulan */}
                <div className="md:col-span-7 lg:col-span-8">
                  <Card
                    hoverable
                    onClick={() => onNavigate(`/artikel/${featuredArticle.id}`)}
                    className="overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/9] w-full bg-bangbin-gray overflow-hidden">
                      <ImageWithFallback
                        src={featuredArticle.imageUrl}
                        alt={featuredArticle.title}
                        fallbackTitle={featuredArticle.title}
                        className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                      />
                    </div>
                    <div className="p-6 sm:p-8 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-bangbin-muted mb-3">
                          <span className="text-bangbin-orange">Artikel Unggulan</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-bangbin-green">{featuredArticle.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {formatDateId(featuredArticle.publishedAt)}
                          </span>
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-bangbin-ink leading-snug mb-3">
                          {featuredArticle.title}
                        </h2>
                        <p className="text-sm sm:text-base text-bangbin-muted leading-relaxed line-clamp-3">
                          {featuredArticle.summary}
                        </p>
                      </div>
                      <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                        <span className="text-xs font-bold text-bangbin-muted">
                          Oleh {featuredArticle.authorName}
                        </span>
                        <Button
                          type="button"
                          variant="orange"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigate(`/artikel/${featuredArticle.id}`);
                          }}
                          icon={<ArrowRight className="w-4 h-4" />}
                        >
                          Baca Selengkapnya
                        </Button>
                      </div>
                    </div>
                  </Card>
                </div>

                {/* 2. Sidebar Sebelah Kanan: Latest Post (Selalu Tampil Rapi & Tidak Bertumpuk) */}
                <aside
                  aria-label="Latest Post"
                  className="md:col-span-5 lg:col-span-4 rounded-3xl border border-slate-200/90 bg-bangbin-gray/65 p-5 sm:p-6"
                >
                  <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200/80">
                    <h2 className="text-lg font-extrabold text-bangbin-ink">Latest Post</h2>
                    <span className="text-xs font-bold text-bangbin-green">Terbaru</span>
                  </div>

                  <div className="flex flex-col gap-3.5">
                    {latestPosts.map((post) => (
                      <Card
                        key={post.id}
                        hoverable
                        onClick={() => onNavigate(`/artikel/${post.id}`)}
                        className="p-3.5 flex items-center gap-3.5 bg-white"
                      >
                        <div className="w-20 h-16 sm:w-24 sm:h-[72px] rounded-xl overflow-hidden shrink-0 bg-bangbin-gray">
                          <ImageWithFallback
                            src={post.imageUrl}
                            alt={post.title}
                            fallbackTitle={post.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-extrabold text-bangbin-ink line-clamp-2 leading-snug mb-1.5">
                            {post.title}
                          </h3>
                          <p className="text-xs font-semibold text-bangbin-muted flex items-center gap-1.5 truncate">
                            <Calendar className="w-3 h-3 shrink-0 text-bangbin-orange" />
                            <span>{formatDateId(post.publishedAt)}</span>
                          </p>
                        </div>
                      </Card>
                    ))}
                  </div>
                </aside>
              </div>

              {/* 3. Bagian Bawah: Daftar Artikel Lainnya dalam Grid 3 Kolom */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-3 border-b border-slate-200/80">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-bangbin-ink">
                    Artikel & Berita Lainnya
                  </h2>
                  <span className="text-xs font-bold text-bangbin-muted tabular-nums">
                    Halaman {currentPage} dari {totalPages} · {gridArticlesSource.length} artikel
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {paginatedGrid.map((article) => (
                    <Card
                      key={article.id}
                      hoverable
                      onClick={() => onNavigate(`/artikel/${article.id}`)}
                      className="overflow-hidden flex flex-col h-full"
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-bangbin-gray">
                        <ImageWithFallback
                          src={article.imageUrl}
                          alt={article.title}
                          fallbackTitle={article.title}
                          className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                        />
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 text-xs font-bold text-bangbin-muted mb-2">
                            <span className="text-bangbin-green">{article.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDateId(article.publishedAt)}</span>
                          </div>
                          <h3 className="text-base font-extrabold text-bangbin-ink line-clamp-2 leading-snug mb-2">
                            {article.title}
                          </h3>
                          <p className="text-sm text-bangbin-muted line-clamp-3 leading-relaxed">
                            {article.summary}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-bangbin-orange">
                          Baca Selengkapnya <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </Card>
                  ))}
                </div>

                {/* 4. Bagian Paling Bawah: Pagination */}
                <div
                  className="mt-10 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2"
                  aria-label="Navigasi halaman artikel"
                >
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    icon={<ChevronLeft className="w-4 h-4" />}
                  >
                    Sebelumnya
                  </Button>
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const pageNum = idx + 1;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        aria-current={currentPage === pageNum ? 'page' : undefined}
                        className={`w-9 h-9 rounded-xl text-sm font-extrabold tabular-nums transition-colors ${
                          currentPage === pageNum
                            ? 'bg-bangbin-green text-white shadow-xs'
                            : 'bg-bangbin-gray text-bangbin-ink hover:bg-bangbin-green-light'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  >
                    <span>Berikutnya</span>
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
