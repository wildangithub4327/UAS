import type { Timestamp } from 'firebase/firestore';

export type PartnerStatus = 'Pending' | 'Approved' | 'Rejected' | 'Suspended';
export type BusinessType = 'Bank Sampah' | 'UMKM' | 'Komunitas' | 'Perusahaan' | 'Sekolah/Kampus';
export type ArticleCategory = 'Berita' | 'Edukasi' | 'Daur Ulang' | 'Kemitraan' | 'Komunitas';
export type ArticleStatus = 'Draft' | 'Published';
export type PickupStatus = 'Requested' | 'Scheduled' | 'Completed' | 'Cancelled';
export type DropBinStatus = 'Aktif' | 'Penuh' | 'Maintenance';
export type ContactStatus = 'Baru' | 'Dibaca' | 'Selesai';

export interface AdminUser {
  uid: string;
  email: string;
  name: string;
  createdAt: Timestamp;
}

export interface UserAccount {
  uid?: string;
  email?: string;
  name?: string;
  role: string;
  createdAt?: Timestamp;
}

export interface Partner {
  docId?: string;
  uid: string;
  email: string;
  businessName: string;
  picName: string;
  phone: string;
  address: string;
  city: string;
  businessType: BusinessType;
  capacityKgPerMonth: number;
  notes: string;
  status: PartnerStatus;
  rejectionReason: string;
  totalCollectedKg: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PickupRequest {
  id: string;
  partnerId: string;
  partnerName: string;
  pickupDate: string;
  timeSlot: string;
  estimatedWeightKg: number;
  plasticTypes: string[];
  address: string;
  notes: string;
  status: PickupStatus;
  actualWeightKg: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  category: ArticleCategory;
  summary: string;
  content: string;
  imageUrl: string;
  storagePath: string;
  authorName: string;
  authorUid: string;
  status: ArticleStatus;
  isFeatured: boolean;
  publishedAt: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PickupScheduleSetting {
  operationalDays: string[];
  startTime: string;
  endTime: string;
  dailyQuota: number;
  maxWeightPerPickupKg: number;
  notes: string;
  isPickupActive: boolean;
  updatedAt?: Timestamp;
  updatedBy: string;
}

export interface DropBinLocation {
  id: string;
  name: string;
  address: string;
  city: string;
  operatingHours: string;
  acceptedTypes: string[];
  status: DropBinStatus;
  lat: number;
  lng: number;
  updatedAt: Timestamp;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  createdAt: Timestamp;
}

export type PublicPage =
  | 'home'
  | 'tentang-kami'
  | 'program-kemitraan'
  | 'dropbin-map'
  | 'edukasi'
  | 'artikel'
  | 'artikel-detail'
  | 'kontak'
  | 'login'
  | 'daftar-mitra';
