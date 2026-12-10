import React, { useEffect, useState } from 'react';
import { ArrowRight, Newspaper } from 'lucide-react';
import { fetchPublishedArticles } from '@/src/lib/firestoreService';
import { formatDateId } from '@/src/lib/validation';
import type { Article } from '@/src/types/bangbin';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  ImageWithFallback,
} from '@/src/components/ui/DesignSystem';

export function ArticleSummarySection({
  onNavigate,
  title = 'Artikel & Berita Terbaru',
  subtitle = 'Ikuti perkembangan terbaru seputar inovasi daur ulang plastik, panduan pemilahan, dan aksi komunitas BangBin.',
}: {
  onNavigate: (path: string) => void;
  title?: string;
  subtitle?: string;
}) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPublishedArticles();
      setArticles(data.slice(0, 3));
    } catch {
      setError('Gagal memuat artikel terbaru dari database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <section className="py-16 sm:py-20 bg-bangbin-green-light/45 border-t border-slate-200/70">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold text-bangbin-orange tracking-wide mb-2">
              Kabar & Wawasan Sirkular
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-bangbin-ink">{title}</h2>
            <p className="text-sm sm:text-base text-bangbin-muted mt-2 leading-relaxed">
              {subtitle}
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => onNavigate('/artikel')}
            icon={<ArrowRight className="w-4 h-4" />}
          >
            Semua Artikel & Berita
          </Button>
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[340px] rounded-2xl bg-white border border-slate-200 animate-pulse"
              />
            ))}
          </div>
        )}

        {!loading && error && <ErrorBanner message={error} onRetry={load} />}

        {!loading && !error && articles.length === 0 && (
          <EmptyState
            icon={<Newspaper className="w-6 h-6" />}
            title="Belum Ada Artikel yang Diterbitkan"
            description="Artikel dan berita terbaru dari tim BangBin akan tampil di sini setelah diterbitkan oleh Admin."
            action={
              <Button variant="secondary" onClick={() => onNavigate('/artikel')}>
                Buka Halaman Artikel
              </Button>
            }
          />
        )}

        {!loading && !error && articles.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {articles.map((article) => (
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
                    <p className="text-sm text-bangbin-muted line-clamp-2 leading-relaxed">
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
        )}
      </div>
    </section>
  );
}
