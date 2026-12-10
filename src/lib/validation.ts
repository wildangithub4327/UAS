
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

export function generateSafeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function toSafeDate(
  dateInput:
    | Date
    | { toDate?: () => Date; seconds?: number }
    | string
    | number
    | null
    | undefined
): Date | null {
  if (!dateInput) return null;

  if (dateInput instanceof Date) {
    return Number.isNaN(dateInput.getTime()) ? null : dateInput;
  }

  if (typeof dateInput === 'string' || typeof dateInput === 'number') {
    const parsed = new Date(dateInput);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (typeof dateInput === 'object') {
    if (typeof dateInput.toDate === 'function') {
      const d = dateInput.toDate();
      return Number.isNaN(d.getTime()) ? null : d;
    }

    if (typeof dateInput.seconds === 'number') {
      const d = new Date(dateInput.seconds * 1000);
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }

  return null;
}

export function formatDateId(
  dateInput:
    | Date
    | { toDate?: () => Date; seconds?: number }
    | string
    | number
    | null
    | undefined
): string {
  const d = toSafeDate(dateInput);
  if (!d) return '-';

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function formatShortDateId(
  dateInput:
    | Date
    | { toDate?: () => Date; seconds?: number }
    | string
    | number
    | null
    | undefined
): string {
  const d = toSafeDate(dateInput);
  if (!d) return '-';

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function mapFirebaseErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  let detail = raw;
  let pathContext = '';

  if (raw.startsWith('{') && raw.includes('"error"')) {
    try {
      const parsed = JSON.parse(raw) as {
        error?: string;
        path?: string | null;
      };

      if (parsed.error) detail = parsed.error;
      if (parsed.path) pathContext = parsed.path;
    } catch {
      // Keep original string if JSON parsing fails
    }
  }

  if (
    detail.includes('permission-denied') ||
    detail.includes('Missing or insufficient permissions')
  ) {
    return pathContext
      ? `Akses Firestore ditolak pada "${pathContext}": ${detail}`
      : `Akses ditolak. Pastikan akun Anda terverifikasi dan aturan Firestore aktif (${detail}).`;
  }

  if (detail.includes('auth/popup-closed-by-user')) {
    return 'Jendela login Google ditutup sebelum proses selesai. Silakan coba lagi.';
  }

  if (detail.includes('auth/operation-not-allowed')) {
    return 'Metode login Email & Kata Sandi belum diaktifkan di Firebase Console. Gunakan Masuk dengan Google atau aktifkan Email/Password di menu Authentication Firebase Console.';
  }

  if (detail.includes('auth/email-already-in-use')) {
    return 'Email tersebut sudah terdaftar. Silakan masuk menggunakan akun Anda.';
  }

  if (
    detail.includes('auth/invalid-credential') ||
    detail.includes('auth/wrong-password') ||
    detail.includes('auth/user-not-found')
  ) {
    return 'Email atau kata sandi tidak sesuai. Periksa kembali data Anda.';
  }

  if (detail.includes('auth/weak-password')) {
    return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter kombinasi huruf dan angka.';
  }

  if (detail.includes('auth/too-many-requests')) {
    return 'Terlalu banyak percobaan login. Silakan tunggu beberapa menit lalu coba lagi.';
  }

  if (
    detail.includes('storage/unauthorized') ||
    detail.includes('storage/unauthenticated')
  ) {
    return 'Gagal mengunggah gambar: Izin Firebase Storage belum aktif atau sesi login berakhir.';
  }

  if (detail.includes('storage/canceled')) {
    return 'Pengunggahan gambar dibatalkan.';
  }

  if (detail.includes('Quota exceeded')) {
    return 'Kuota harian database tercapai. Silakan coba lagi besok atau tingkatkan paket Firebase.';
  }

  if (
    detail.includes('the client is offline') ||
    detail.includes('network-request-failed')
  ) {
    return 'Koneksi ke server terputus. Periksa jaringan internet Anda dan coba kembali.';
  }

  return detail && detail !== '[object Object]'
    ? detail
    : 'Terjadi kendala saat memproses permintaan. Silakan coba lagi.';
}

export function isAdminRole(role?: string | null): boolean {
  return ['admin', 'Admin', 'ADMIN'].includes((role || '').trim());
}

export function getIndonesianDayName(dateStr: string): string | null {
  if (!VALIDATION_LIMITS.dateFormat.pattern.test(dateStr)) return null;

  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;

  const days = [
    'Minggu',
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    'Jumat',
    'Sabtu',
  ];

  return days[d.getDay()] ?? null;
}

export function resolveAccountDestination(params: {
  hasUser: boolean;
  isAdmin: boolean;
  partnerStatus?: PartnerStatus | null;
}): string {
  if (!params.hasUser) return '/login';

  if (params.isAdmin) return '/admin';

  if (params.partnerStatus === 'Approved') {
    return '/mitra';
  }

  if (params.partnerStatus === 'Pending') {
    return '/menunggu-persetujuan';
  }

  if (params.partnerStatus === 'Rejected') {
    return '/pendaftaran-ditolak';
  }

  if (params.partnerStatus === 'Suspended') {
    return '/akun-ditangguhkan';
  }

  return '/akses-bermasalah';
}
