import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, User } from 'lucide-react';
import { fetchArticleById, fetchPublishedArticles } from '@/src/lib/firestoreService';
import { formatDateId } from '@/src/lib/validation';
import type { Article } from '@/src/types/bangbin';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  ImageWithFallback,
  LoadingSkeleton,
} from '@/src/components/ui/DesignSystem';

export function ArtikelDetailPage({
  articleId,
  onNavigate,
}: {
  articleId: string;
  onNavigate: (path: string) => void;
}) {
  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [item, allPub] = await Promise.all([
        fetchArticleById(articleId),
        fetchPublishedArticles(),
      ]);
      if (!item || item.status !== 'Published') {
        setArticle(null);
      } else {
        setArticle(item);
        setRelated(allPub.filter((a) => a.id !== item.id).slice(0, 3));
      }
    } catch {
      setError('Gagal memuat detail artikel atau artikel tidak tersedia untuk publik.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [articleId]);

  return (
    <div className="bg-white py-10 sm:py-14 min-h-[75vh]">
      <div className="max-w-[960px] mx-auto px-4 sm:px-6">
        <div className="mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('/artikel')}
            icon={<ArrowLeft className="w-4 h-4" />}
          >
            Kembali ke Artikel & Berita
          </Button>
        </div>

        {loading && <LoadingSkeleton rows={6} />}
        {!loading && error && <ErrorBanner message={error} onRetry={load} />}

        {!loading && !error && !article && (
          <EmptyState
            title="Artikel Tidak Ditemukan"
            description="Artikel yang Anda cari mungkin telah dihapus atau masih berstatus Draft."
            action={
              <Button variant="primary" onClick={() => onNavigate('/artikel')}>
                Lihat Artikel Lainnya
              </Button>
            }
          />
        )}

        {!loading && !error && article && (
          <article>
            <div className="mb-6">
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-bangbin-muted mb-3">
                <span className="text-bangbin-orange">{article.category}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDateId(article.publishedAt)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  {article.authorName}
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-bangbin-ink leading-tight mb-4">
                {article.title}
              </h1>
              <p className="text-base sm:text-lg text-bangbin-muted leading-relaxed">
                {article.summary}
              </p>
            </div>

            <div className="aspect-[16/9] w-full rounded-3xl overflow-hidden border border-slate-200 bg-bangbin-gray mb-8">
              <ImageWithFallback
                src={article.imageUrl}
                alt={article.title}
                fallbackTitle={article.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-5 text-base text-bangbin-ink leading-relaxed">
              {article.content.split(/\n+/).map((paragraph, index) => (
                <p key={index} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>

            {related.length > 0 && (
              <div className="mt-16 pt-10 border-t border-slate-200">
                <h2 className="text-xl font-extrabold text-bangbin-ink mb-6">
                  Artikel Terkait Lainnya
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {related.map((rel) => (
                    <Card
                      key={rel.id}
                      hoverable
                      onClick={() => onNavigate(`/artikel/${rel.id}`)}
                      className="overflow-hidden"
                    >
                      <div className="aspect-[4/3] bg-bangbin-gray">
                        <ImageWithFallback
                          src={rel.imageUrl}
                          alt={rel.title}
                          fallbackTitle={rel.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4">
                        <p className="text-xs font-bold text-bangbin-green mb-1">{rel.category}</p>
                        <h3 className="text-sm font-extrabold text-bangbin-ink line-clamp-2">
                          {rel.title}
                        </h3>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </article>
        )}
      </div>
    </div>
  );
}
