import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from '@/src/lib/firebase';
import { BANGBIN_IMAGES } from '@/src/lib/mediaAssets';
import { generateSafeId, slugify, VALIDATION_LIMITS } from '@/src/lib/validation';
import type {
  Article,
  ArticleCategory,
  ArticleStatus,
  BusinessType,
  ContactMessage,
  ContactStatus,
  DropBinLocation,
  DropBinStatus,
  Partner,
  PartnerStatus,
  PickupRequest,
  PickupScheduleSetting,
  PickupStatus,
} from '@/src/types/bangbin';

export const DEFAULT_PICKUP_SCHEDULE: PickupScheduleSetting = {
  operationalDays: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
  startTime: '08:00',
  endTime: '17:00',
  dailyQuota: 20,
  maxWeightPerPickupKg: 500,
  notes: 'Pastikan plastik sudah dipilah berdasarkan jenis (PET, HDPE, PP) dan dalam kondisi bersih serta kering sebelum jadwal penjemputan.',
  isPickupActive: true,
  updatedBy: 'system',
};

function toMillis(ts: Timestamp | Date | { toMillis?: () => number; seconds?: number } | null | undefined): number {
  if (!ts) return 0;
  if (ts instanceof Date) return ts.getTime();
  if (typeof (ts as Timestamp).toMillis === 'function') return (ts as Timestamp).toMillis();
  if (typeof (ts as { seconds?: number }).seconds === 'number') {
    return ((ts as { seconds: number }).seconds || 0) * 1000;
  }
  return 0;
}

export function normalizePartnerDoc(id: string, raw: Record<string, unknown>): Partner {
  const rawStatus = String(raw.status || 'Pending').trim().toLowerCase();
  const statusMap: Record<string, PartnerStatus> = {
    pending: 'Pending',
    approved: 'Approved',
    disetujui: 'Approved',
    rejected: 'Rejected',
    ditolak: 'Rejected',
    suspended: 'Suspended',
  };
  const validBusinessTypes: BusinessType[] = [
    'Bank Sampah',
    'UMKM',
    'Komunitas',
    'Perusahaan',
    'Sekolah/Kampus',
  ];
  const rawType = String(raw.businessType || 'Bank Sampah');
  const businessType = validBusinessTypes.includes(rawType as BusinessType)
    ? (rawType as BusinessType)
    : 'Bank Sampah';

  return {
    docId: id,
    uid: String(raw.uid || id),
    email: String(raw.email || ''),
    businessName: String(raw.businessName || raw.namaInstansi || raw.name || 'Mitra BangBin'),
    picName: String(raw.picName || raw.pic || '-'),
    phone: String(raw.phone || raw.whatsapp || '-'),
    address: String(raw.address || '-'),
    city: String(raw.city || '-'),
    businessType,
    capacityKgPerMonth: Number(raw.capacityKgPerMonth ?? 0) || 0,
    notes: String(raw.notes || ''),
    status: statusMap[rawStatus] || 'Pending',
    rejectionReason: String(raw.rejectionReason || ''),
    totalCollectedKg: Number(raw.totalCollectedKg ?? 0) || 0,
    createdAt: raw.createdAt as Timestamp,
