import type { ArticleCategory, BusinessType, DropBinStatus, PartnerStatus, PickupStatus } from '@/src/types/bangbin';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'wild23043bd@student.nurulfikri.ac.id';

export const VALIDATION_LIMITS = {
  id: { min: 1, max: 128, pattern: /^[a-zA-Z0-9_-]+$/ },
  email: { min: 5, max: 150, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  businessName: { min: 2, max: 120 },
  picName: { min: 2, max: 100 },
  phone: { min: 8, max: 25, pattern: /^[0-9+\-\s()]{8,25}$/ },
  address: { min: 5, max: 300 },
  city: { min: 2, max: 80 },
  partnerNotes: { max: 500 },
  rejectionReason: { max: 300 },
  articleTitle: { min: 5, max: 180 },
  articleSlug: { min: 3, max: 200, pattern: /^[a-z0-9-]+$/ },
  articleSummary: { min: 10, max: 400 },
  articleContent: { min: 20, max: 15000 },
  imageUrl: { max: 1000 },
  storagePath: { max: 500 },
  timeFormat: { length: 5, pattern: /^([01][0-9]|2[0-3]):[0-5][0-9]$/ },
  dateFormat: { length: 10, pattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/ },
  scheduleNotes: { max: 500 },
  pickupNotes: { max: 400 },
  contactSubject: { min: 3, max: 160 },
  contactMessage: { min: 10, max: 2000 },
  dropbinName: { min: 3, max: 120 },
  dropbinHours: { min: 3, max: 100 },
} as const;

export const BUSINESS_TYPES: BusinessType[] = [
  'Bank Sampah',
  'UMKM',
  'Komunitas',
  'Perusahaan',
  'Sekolah/Kampus',
];

export const PARTNER_STATUSES: PartnerStatus[] = [
  'Pending',
  'Approved',
  'Rejected',
  'Suspended',
];

export const ARTICLE_CATEGORIES: ArticleCategory[] = [
  'Berita',
  'Edukasi',
  'Daur Ulang',
  'Kemitraan',
  'Komunitas',
];

export const PICKUP_STATUSES: PickupStatus[] = [
  'Requested',
  'Scheduled',
  'Completed',
  'Cancelled',
];

export const DROPBIN_STATUSES: DropBinStatus[] = [
  'Aktif',
  'Penuh',
  'Maintenance',
];

export const OPERATIONAL_DAYS = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
] as const;

export const PLASTIC_TYPES = [
  'PET Bening (Botol Minum)',
  'PET Warna',
  'HDPE (Botol Susu/Deterjen)',
  'PP (Gelas/Wadah Makanan)',
  'LDPE (Kemasan Bersih)',
] as const;

export function slugify(text: string): string {
  const cleaned = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, VALIDATION_LIMITS.articleSlug.max);
  return cleaned.length >= 3 ? cleaned : `artikel-${Date.now()}`;
}
