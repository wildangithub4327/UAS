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
    updatedAt: raw.updatedAt as Timestamp,
  };
}

// --- Firebase Storage Upload ---
export async function uploadArticleImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ imageUrl: string; storagePath: string }> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Format gambar harus JPG, PNG, atau WebP.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Ukuran gambar maksimal 5 MB.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const safePath = `articles/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const storageRef = ref(storage, safePath);

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        reject(error);
      },
      async () => {
        try {
          const imageUrl = await getDownloadURL(uploadTask.snapshot.ref);
          resolve({ imageUrl, storagePath: safePath });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function deleteStorageFile(storagePath: string): Promise<void> {
  if (!storagePath || !storagePath.startsWith('articles/')) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch {
    // Ignore missing object errors on cleanup
  }
}

// --- Articles ---
export async function fetchPublishedArticles(): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), where('status', '==', 'Published'), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Article));
    return items.sort((a, b) => toMillis(b.publishedAt) - toMillis(a.publishedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchArticleById(articleId: string): Promise<Article | null> {
  const path = `articles/${articleId}`;
  try {
    const snap = await getDoc(doc(db, 'articles', articleId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Article;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAllArticlesAdmin(): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Article));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface ArticlePayload {
  title: string;
  category: ArticleCategory;
  summary: string;
  content: string;
  imageUrl: string;
  storagePath: string;
  authorName: string;
  authorUid: string;
  status: ArticleStatus;
  isFeatured: boolean;
}

export async function createArticle(payload: ArticlePayload): Promise<string> {
  const id = generateSafeId('art');
  const path = `articles/${id}`;
  const cleanTitle = payload.title.trim().slice(0, VALIDATION_LIMITS.articleTitle.max);
  const cleanSlug = slugify(cleanTitle);
  try {
    await setDoc(doc(db, 'articles', id), {
      title: cleanTitle,
      slug: cleanSlug,
      category: payload.category,
      summary: payload.summary.trim().slice(0, VALIDATION_LIMITS.articleSummary.max),
      content: payload.content.trim().slice(0, VALIDATION_LIMITS.articleContent.max),
      imageUrl: payload.imageUrl.trim().slice(0, VALIDATION_LIMITS.imageUrl.max),
      storagePath: payload.storagePath.trim().slice(0, VALIDATION_LIMITS.storagePath.max),
      authorName: payload.authorName.trim().slice(0, VALIDATION_LIMITS.picName.max),
      authorUid: payload.authorUid,
      status: payload.status,
      isFeatured: Boolean(payload.isFeatured),
      publishedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateArticle(
  articleId: string,
  payload: ArticlePayload,
  wasDraftBefore: boolean
): Promise<void> {
  const path = `articles/${articleId}`;
  const cleanTitle = payload.title.trim().slice(0, VALIDATION_LIMITS.articleTitle.max);
  const cleanSlug = slugify(cleanTitle);
  try {
    const updateData: Record<string, unknown> = {
      title: cleanTitle,
      slug: cleanSlug,
      category: payload.category,
      summary: payload.summary.trim().slice(0, VALIDATION_LIMITS.articleSummary.max),
      content: payload.content.trim().slice(0, VALIDATION_LIMITS.articleContent.max),
      imageUrl: payload.imageUrl.trim().slice(0, VALIDATION_LIMITS.imageUrl.max),
      storagePath: payload.storagePath.trim().slice(0, VALIDATION_LIMITS.storagePath.max),
      authorName: payload.authorName.trim().slice(0, VALIDATION_LIMITS.picName.max),
      authorUid: payload.authorUid,
      status: payload.status,
      isFeatured: Boolean(payload.isFeatured),
      updatedAt: serverTimestamp(),
    };
    if (wasDraftBefore && payload.status === 'Published') {
      updateData.publishedAt = serverTimestamp();
    }
    await updateDoc(doc(db, 'articles', articleId), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteArticle(articleId: string, storagePath?: string): Promise<void> {
  const path = `articles/${articleId}`;
  try {
    await deleteDoc(doc(db, 'articles', articleId));
    if (storagePath) {
      await deleteStorageFile(storagePath);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Partners (Mitra) ---
export interface PartnerRegistrationInput {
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
}

export async function createPartnerRegistration(input: PartnerRegistrationInput): Promise<void> {
  const path = `partners/${input.uid}`;
  try {
    const cleanEmail = input.email.trim().slice(0, VALIDATION_LIMITS.email.max);
    const cleanPicName = input.picName.trim().slice(0, VALIDATION_LIMITS.picName.max);

    const [existingUserSnap, existingPartnerSnap] = await Promise.all([
      getDoc(doc(db, 'users', input.uid)),
      getDoc(doc(db, 'partners', input.uid)),
    ]);

    if (existingPartnerSnap.exists()) {
      throw new Error('Dokumen pendaftaran mitra untuk akun ini sudah ada. Silakan langsung login.');
    }

    if (
      existingUserSnap.exists() &&
      ['admin', 'Admin', 'ADMIN'].includes(String(existingUserSnap.data()?.role || '').trim())
    ) {
      throw new Error('Akun administrator tidak dapat didaftarkan sebagai Mitra.');
    }

    const batch = writeBatch(db);
    if (!existingUserSnap.exists()) {
      batch.set(doc(db, 'users', input.uid), {
        uid: input.uid,
        email: cleanEmail,
        name: cleanPicName,
        role: 'mitra',
        createdAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'partners', input.uid), {
      uid: input.uid,
      email: cleanEmail,
      businessName: input.businessName.trim().slice(0, VALIDATION_LIMITS.businessName.max),
      picName: cleanPicName,
      phone: input.phone.trim().slice(0, VALIDATION_LIMITS.phone.max),
      address: input.address.trim().slice(0, VALIDATION_LIMITS.address.max),
      city: input.city.trim().slice(0, VALIDATION_LIMITS.city.max),
      businessType: input.businessType,
      capacityKgPerMonth: Math.max(0, Math.min(1000000, Number(input.capacityKgPerMonth) || 0)),
      notes: input.notes.trim().slice(0, VALIDATION_LIMITS.partnerNotes.max),
      status: 'Pending',
      rejectionReason: '',
      totalCollectedKg: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface PartnerProfileUpdateInput {
  businessName: string;
  picName: string;
  phone: string;
  address: string;
  city: string;
  businessType: BusinessType;
  capacityKgPerMonth: number;
  notes: string;
}

export async function updatePartnerProfile(uid: string, input: PartnerProfileUpdateInput): Promise<void> {
  const path = `partners/${uid}`;
  try {
    await updateDoc(doc(db, 'partners', uid), {
      businessName: input.businessName.trim().slice(0, VALIDATION_LIMITS.businessName.max),
      picName: input.picName.trim().slice(0, VALIDATION_LIMITS.picName.max),
      phone: input.phone.trim().slice(0, VALIDATION_LIMITS.phone.max),
      address: input.address.trim().slice(0, VALIDATION_LIMITS.address.max),
      city: input.city.trim().slice(0, VALIDATION_LIMITS.city.max),
      businessType: input.businessType,
      capacityKgPerMonth: Math.max(0, Math.min(1000000, Number(input.capacityKgPerMonth) || 0)),
      notes: input.notes.trim().slice(0, VALIDATION_LIMITS.partnerNotes.max),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllPartnersAdmin(): Promise<Partner[]> {
  const path = 'partners';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) =>
      normalizePartnerDoc(d.id, d.data() as Record<string, unknown>)
    );
    return items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updatePartnerStatusAdmin(
  partnerUid: string,
  status: PartnerStatus,
  rejectionReason = ''
): Promise<void> {
  const path = `partners/${partnerUid}`;
  try {
    await updateDoc(doc(db, 'partners', partnerUid), {
      status,
      rejectionReason: rejectionReason.trim().slice(0, VALIDATION_LIMITS.rejectionReason.max),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePartnerAdmin(
  partnerUid: string,
  data: PartnerProfileUpdateInput & {
    status: PartnerStatus;
    rejectionReason: string;
    totalCollectedKg: number;
  }
): Promise<void> {
  const path = `partners/${partnerUid}`;
  try {
    await updateDoc(doc(db, 'partners', partnerUid), {
      businessName: data.businessName.trim().slice(0, VALIDATION_LIMITS.businessName.max),
      picName: data.picName.trim().slice(0, VALIDATION_LIMITS.picName.max),
      phone: data.phone.trim().slice(0, VALIDATION_LIMITS.phone.max),
      address: data.address.trim().slice(0, VALIDATION_LIMITS.address.max),
      city: data.city.trim().slice(0, VALIDATION_LIMITS.city.max),
      businessType: data.businessType,
      capacityKgPerMonth: Math.max(0, Math.min(1000000, Number(data.capacityKgPerMonth) || 0)),
      notes: data.notes.trim().slice(0, VALIDATION_LIMITS.partnerNotes.max),
      status: data.status,
      rejectionReason: data.rejectionReason.trim().slice(0, VALIDATION_LIMITS.rejectionReason.max),
      totalCollectedKg: Math.max(0, Math.min(10000000, Number(data.totalCollectedKg) || 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePartnerAdmin(partnerUid: string): Promise<void> {
  const path = `partners/${partnerUid}`;
  try {
    await deleteDoc(doc(db, 'partners', partnerUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Pickup Schedule Settings ---
export async function fetchPickupSchedule(): Promise<{ data: PickupScheduleSetting; existsInDb: boolean }> {
  const path = 'settings/pickupSchedule';
  try {
    const snap = await getDoc(doc(db, 'settings', 'pickupSchedule'));
    if (!snap.exists()) {
      return { data: DEFAULT_PICKUP_SCHEDULE, existsInDb: false };
    }
    const raw = snap.data() as Record<string, unknown>;
    return {
      data: {
        operationalDays: Array.isArray(raw.operationalDays)
          ? raw.operationalDays.map(String)
          : DEFAULT_PICKUP_SCHEDULE.operationalDays,
        startTime: String(raw.startTime || DEFAULT_PICKUP_SCHEDULE.startTime),
        endTime: String(raw.endTime || DEFAULT_PICKUP_SCHEDULE.endTime),
        dailyQuota: Number(raw.dailyQuota ?? DEFAULT_PICKUP_SCHEDULE.dailyQuota) || DEFAULT_PICKUP_SCHEDULE.dailyQuota,
        maxWeightPerPickupKg:
          Number(raw.maxWeightPerPickupKg ?? DEFAULT_PICKUP_SCHEDULE.maxWeightPerPickupKg) ||
          DEFAULT_PICKUP_SCHEDULE.maxWeightPerPickupKg,
        notes: String(raw.notes ?? DEFAULT_PICKUP_SCHEDULE.notes),
        isPickupActive:
          typeof raw.isPickupActive === 'boolean'
            ? raw.isPickupActive
            : DEFAULT_PICKUP_SCHEDULE.isPickupActive,
        updatedAt: raw.updatedAt as Timestamp | undefined,
        updatedBy: String(raw.updatedBy || DEFAULT_PICKUP_SCHEDULE.updatedBy),
      },
      existsInDb: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePickupSchedule(
  setting: Omit<PickupScheduleSetting, 'updatedAt' | 'updatedBy'>,
  adminUid: string
): Promise<void> {
  const path = 'settings/pickupSchedule';
  try {
    await setDoc(doc(db, 'settings', 'pickupSchedule'), {
      operationalDays: setting.operationalDays,
      startTime: setting.startTime,
      endTime: setting.endTime,
      dailyQuota: Math.max(1, Math.min(1000, Number(setting.dailyQuota) || 1)),
      maxWeightPerPickupKg: Math.max(1, Math.min(50000, Number(setting.maxWeightPerPickupKg) || 100)),
      notes: setting.notes.trim().slice(0, VALIDATION_LIMITS.scheduleNotes.max),
      isPickupActive: Boolean(setting.isPickupActive),
      updatedAt: serverTimestamp(),
      updatedBy: adminUid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Pickup Requests ---
export async function createPickupRequest(input: {
  partnerId: string;
  partnerName: string;
  pickupDate: string;
  timeSlot: string;
  estimatedWeightKg: number;
  plasticTypes: string[];
  address: string;
  notes: string;
}): Promise<string> {
  const id = generateSafeId('pkp');
  const path = `pickupRequests/${id}`;
  try {
    await setDoc(doc(db, 'pickupRequests', id), {
      partnerId: input.partnerId,
      partnerName: input.partnerName.trim().slice(0, VALIDATION_LIMITS.businessName.max),
      pickupDate: input.pickupDate,
      timeSlot: input.timeSlot.trim().slice(0, 50),
      estimatedWeightKg: Math.max(1, Math.min(50000, Number(input.estimatedWeightKg) || 1)),
      plasticTypes: input.plasticTypes.slice(0, 10),
      address: input.address.trim().slice(0, VALIDATION_LIMITS.address.max),
      notes: input.notes.trim().slice(0, VALIDATION_LIMITS.pickupNotes.max),
      status: 'Requested',
      actualWeightKg: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchPartnerPickups(partnerUid: string): Promise<PickupRequest[]> {
  const path = 'pickupRequests';
  try {
    const q = query(collection(db, path), where('partnerId', '==', partnerUid), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        partnerId: String(data.partnerId || partnerUid),
        partnerName: String(data.partnerName || '-'),
        pickupDate: String(data.pickupDate || '-'),
        timeSlot: String(data.timeSlot || '-'),
        estimatedWeightKg: Number(data.estimatedWeightKg ?? 0) || 0,
        plasticTypes: Array.isArray(data.plasticTypes) ? data.plasticTypes.map(String) : [],
        address: String(data.address || '-'),
        notes: String(data.notes || ''),
        status: (data.status as PickupStatus) || 'Requested',
        actualWeightKg: Number(data.actualWeightKg ?? 0) || 0,
        createdAt: data.createdAt as Timestamp,
        updatedAt: data.updatedAt as Timestamp,
      };
    });
    return items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllPickupsAdmin(): Promise<PickupRequest[]> {
  const path = 'pickupRequests';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        partnerId: String(data.partnerId || ''),
        partnerName: String(data.partnerName || '-'),
        pickupDate: String(data.pickupDate || '-'),
        timeSlot: String(data.timeSlot || '-'),
        estimatedWeightKg: Number(data.estimatedWeightKg ?? 0) || 0,
        plasticTypes: Array.isArray(data.plasticTypes) ? data.plasticTypes.map(String) : [],
        address: String(data.address || '-'),
        notes: String(data.notes || ''),
        status: (data.status as PickupStatus) || 'Requested',
        actualWeightKg: Number(data.actualWeightKg ?? 0) || 0,
        createdAt: data.createdAt as Timestamp,
        updatedAt: data.updatedAt as Timestamp,
      };
    });
    return items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function cancelPartnerPickup(requestId: string): Promise<void> {
  const path = `pickupRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'pickupRequests', requestId), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePickupAdmin(
  requestId: string,
  status: PickupStatus,
  actualWeightKg: number,
  meta?: {
    partnerId: string;
    prevStatus: PickupStatus;
    prevActualWeightKg: number;
  }
): Promise<void> {
  const path = `pickupRequests/${requestId}`;
  const clampedWeight = Math.max(0, Math.min(50000, Number(actualWeightKg) || 0));
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'pickupRequests', requestId), {
      status,
      actualWeightKg: clampedWeight,
      updatedAt: serverTimestamp(),
    });

    if (meta?.partnerId) {
      const prevContribution = meta.prevStatus === 'Completed' ? Number(meta.prevActualWeightKg) || 0 : 0;
      const nextContribution = status === 'Completed' ? clampedWeight : 0;
      const delta = nextContribution - prevContribution;
      if (delta !== 0) {
        batch.update(doc(db, 'partners', meta.partnerId), {
          totalCollectedKg: increment(delta),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- DropBin Stations ---
export async function fetchDropBins(): Promise<DropBinLocation[]> {
  const path = 'dropbins';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        name: String(data.name || 'DropBin'),
        address: String(data.address || '-'),
        city: String(data.city || '-'),
        operatingHours: String(data.operatingHours || '-'),
        acceptedTypes: Array.isArray(data.acceptedTypes) ? data.acceptedTypes.map(String) : [],
        status: (data.status as DropBinStatus) || 'Aktif',
        lat: Number(data.lat ?? -6.2) || -6.2,
        lng: Number(data.lng ?? 106.8) || 106.8,
        updatedAt: data.updatedAt as Timestamp,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveDropBinAdmin(
  dropbinId: string | null,
  input: {
    name: string;
    address: string;
    city: string;
    operatingHours: string;
    acceptedTypes: string[];
    status: DropBinStatus;
    lat: number;
    lng: number;
  }
): Promise<string> {
  const id = dropbinId || generateSafeId('bin');
  const path = `dropbins/${id}`;
  try {
    await setDoc(doc(db, 'dropbins', id), {
      name: input.name.trim().slice(0, VALIDATION_LIMITS.dropbinName.max),
      address: input.address.trim().slice(0, VALIDATION_LIMITS.address.max),
      city: input.city.trim().slice(0, VALIDATION_LIMITS.city.max),
      operatingHours: input.operatingHours.trim().slice(0, VALIDATION_LIMITS.dropbinHours.max),
      acceptedTypes: input.acceptedTypes.slice(0, 10),
      status: input.status,
      lat: Number(input.lat) || -6.2,
      lng: Number(input.lng) || 106.8,
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDropBinAdmin(dropbinId: string): Promise<void> {
  const path = `dropbins/${dropbinId}`;
  try {
    await deleteDoc(doc(db, 'dropbins', dropbinId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Contacts ---
export async function submitContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const id = generateSafeId('msg');
  const path = `contacts/${id}`;
  try {
    await setDoc(doc(db, 'contacts', id), {
      name: input.name.trim().slice(0, VALIDATION_LIMITS.picName.max),
      email: input.email.trim().slice(0, VALIDATION_LIMITS.email.max),
      subject: input.subject.trim().slice(0, VALIDATION_LIMITS.contactSubject.max),
      message: input.message.trim().slice(0, VALIDATION_LIMITS.contactMessage.max),
      status: 'Baru',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchContactsAdmin(): Promise<ContactMessage[]> {
  const path = 'contacts';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ContactMessage));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateContactStatusAdmin(contactId: string, status: ContactStatus): Promise<void> {
  const path = `contacts/${contactId}`;
  try {
    await updateDoc(doc(db, 'contacts', contactId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteContactAdmin(contactId: string): Promise<void> {
  const path = `contacts/${contactId}`;
  try {
    await deleteDoc(doc(db, 'contacts', contactId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin-Triggered Starter Data Seeding (Never auto-runs on mount) ---
export async function seedStarterContentAdmin(adminUid: string, adminName: string): Promise<void> {
  const starterArticles: Array<ArticlePayload & { id: string }> = [
    {
      id: 'art-starter-ekosistem-dropbin',
      title: 'BangBin Perluas Jaringan DropBin Pintar di 12 Titik Strategis Jabodetabek',
      category: 'Berita',
      summary: 'Sebanyak 12 unit DropBin terbaru kini hadir di taman kota, kampus, dan pusat komunitas untuk memudahkan pemilahan plastik PET dan HDPE.',
      content:
        'BangBin terus memperkuat infrastruktur daur ulang berbasis komunitas melalui peluncuran 12 titik DropBin pintar terbaru di kawasan Jakarta, Depok, Tangerang, dan Bekasi.\n\nSetiap unit DropBin dilengkapi kompartemen terpisah untuk botol PET bening, plastik HDPE, dan wadah PP bersih. Warga cukup membilas botol, melepaskan label jika memungkinkan, lalu memasukkannya ke dalam slot yang sesuai.\n\nSeluruh plastik yang terkumpul akan dijemput secara berkala oleh armada mitra BangBin sesuai jadwal operasional harian untuk diolah menjadi cacahan dan bijih plastik daur ulang berkualitas industri.',
      imageUrl: BANGBIN_IMAGES.dropbinStationStreet,
      storagePath: '',
      authorName: adminName || 'Tim Editorial BangBin',
      authorUid: adminUid,
      status: 'Published',
      isFeatured: true,
    },
    {
      id: 'art-starter-panduan-pilah-pet',
      title: 'Panduan Lengkap Memilah Plastik PET, HDPE, dan PP dari Rumah',
      category: 'Edukasi',
      summary: 'Kenali kode segitiga daur ulang di bawah kemasan plastik agar proses penyortiran di rumah lebih cepat dan bernilai ekonomi tinggi.',
      content:
        'Tidak semua plastik memiliki proses pengolahan yang sama. Dengan memahami kode resin di bagian bawah kemasan, rumah tangga dapat membantu meningkatkan kualitas bahan baku daur ulang hingga tiga kali lipat.\n\n1. Kode 1 (PET / PETE): Umumnya digunakan untuk botol air mineral dan minuman ringan. Pastikan botol kosong, dibilas, dan diremukkan sebelum disetor.\n2. Kode 2 (HDPE): Banyak ditemukan pada botol susu, botol sampo, dan jerigen deterjen. Jenis plastik ini sangat kuat dan bernilai tinggi saat didaur ulang.\n3. Kode 5 (PP): Digunakan pada wadah makanan dan gelas minuman. Pastikan bebas sisa minyak atau makanan.\n\nDengan memilah sejak dari sumbernya, plastik tidak lagi berakhir sebagai polusi di TPA, melainkan berputar kembali dalam ekonomi sirkular.',
      imageUrl: BANGBIN_IMAGES.edukasiPlasticTypes,
      storagePath: '',
      authorName: adminName || 'Tim Edukasi BangBin',
      authorUid: adminUid,
      status: 'Published',
      isFeatured: false,
    },
    {
      id: 'art-starter-perjalanan-biji-plastik',
      title: 'Dari Botol Bekas Menjadi Pellet Daur Ulang Berkualitas Tinggi',
      category: 'Daur Ulang',
      summary: 'Mengintip proses pencucian, pencacahan, dan pemurnian botol plastik di fasilitas mitra BangBin hingga siap pakai kembali.',
      content:
        'Setiap kilogram plastik yang dikumpulkan melalui DropBin maupun mitra bank sampah melewati rangkaian proses terstandar di fasilitas pengolahan BangBin.\n\nTahap pertama adalah penyortiran manual untuk memisahkan jenis polimer dan warna. Selanjutnya, plastik dicacah menjadi serpihan (flakes) berukuran seragam dan dicuci dengan air bertekanan untuk menghilangkan sisa label serta perekat.\n\nSerpihan bersih kemudian dikeringkan dan diproses menjadi pelet resin daur ulang yang siap digunakan kembali oleh produsen kemasan berkelanjutan dan pelaku UMKM kreatif di Indonesia.',
      imageUrl: BANGBIN_IMAGES.articlePelletProcess,
      storagePath: '',
      authorName: adminName || 'Tim Operasi BangBin',
      authorUid: adminUid,
      status: 'Published',
      isFeatured: false,
    },
    {
      id: 'art-starter-kemitraan-bank-sampah',
      title: 'Kolaborasi 45 Bank Sampah dan UMKM Dorong Ekonomi Sirkular Lokal',
      category: 'Kemitraan',
      summary: 'Program kemitraan BangBin membuka akses penjemputan terjadwal serta transparansi tonase bagi bank sampah dan komunitas daerah.',
      content:
        'Kemitraan adalah tulang punggung rantai pasok BangBin. Melalui portal mitra terpadu, pengelola bank sampah, koperasi sekolah, dan pelaku UMKM kini dapat mengajukan penjemputan terjadwal dan memantau catatan tonase secara transparan.\n\nSejak program kemitraan ini berjalan, rata-rata waktu tunggu penjemputan berkurang drastis dan pendapatan bersih pengelola bank sampah lokal meningkat berkat kepastian harga serap plastik terpilah.',
      imageUrl: BANGBIN_IMAGES.aboutSortingFacility,
      storagePath: '',
      authorName: adminName || 'Tim Kemitraan BangBin',
      authorUid: adminUid,
      status: 'Published',
      isFeatured: false,
    },
    {
      id: 'art-starter-gerakan-kampus-hijau',
      title: 'Kampus Hijau: Mengubah Sampah Botol Mahasiswa Jadi Fasilitas Taman',
      category: 'Komunitas',
      summary: 'Inisiatif mahasiswa bersama BangBin berhasil mengumpulkan lebih dari 1,8 ton botol plastik selama satu semester.',
      content:
        'Kolaborasi antara unit kegiatan mahasiswa pecinta alam dan BangBin menghadirkan DropBin khusus di area kantin dan perpustakaan kampus.\n\nSelama satu semester penuh, lebih dari 1,8 ton botol plastik berhasil diselamatkan dari pembuangan akhir dan dikonversi menjadi papan komposit ramah lingkungan untuk bangku taman kampus.',
      imageUrl: BANGBIN_IMAGES.heroRecyclingHub,
      storagePath: '',
      authorName: adminName || 'Tim Komunitas BangBin',
      authorUid: adminUid,
      status: 'Published',
      isFeatured: false,
    },
  ];

  for (const item of starterArticles) {
    await setDoc(doc(db, 'articles', item.id), {
      title: item.title,
      slug: slugify(item.title),
      category: item.category,
      summary: item.summary,
      content: item.content,
      imageUrl: item.imageUrl,
      storagePath: item.storagePath,
      authorName: item.authorName,
      authorUid: item.authorUid,
      status: item.status,
      isFeatured: item.isFeatured,
      publishedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const starterDropBins: Array<{
    id: string;
    name: string;
    address: string;
    city: string;
    operatingHours: string;
    acceptedTypes: string[];
    status: DropBinStatus;
    lat: number;
    lng: number;
  }> = [
    {
      id: 'bin-taman-menteng',
      name: 'DropBin Hub Taman Menteng',
      address: 'Jl. HOS. Cokroaminoto, Menteng',
      city: 'Jakarta Pusat',
      operatingHours: '06:00 - 21:00 WIB',
      acceptedTypes: ['PET Bening', 'PET Warna', 'HDPE'],
      status: 'Aktif',
      lat: -6.1964,
      lng: 106.8296,
    },
    {
      id: 'bin-margonda-depok',
      name: 'DropBin Station Margonda Raya',
      address: 'Jl. Margonda Raya No. 188, Beji',
      city: 'Depok',
      operatingHours: '07:00 - 20:00 WIB',
      acceptedTypes: ['PET Bening', 'HDPE', 'PP'],
      status: 'Aktif',
      lat: -6.3726,
      lng: 106.8322,
    },
    {
      id: 'bin-tebet-ecopark',
      name: 'DropBin Point Tebet Eco Park',
      address: 'Jl. Tebet Barat Raya No. 12',
      city: 'Jakarta Selatan',
      operatingHours: '06:00 - 18:00 WIB',
      acceptedTypes: ['PET Bening', 'PET Warna', 'PP'],
      status: 'Aktif',
      lat: -6.2384,
      lng: 106.8531,
    },
    {
      id: 'bin-bsd-green',
      name: 'DropBin Hub BSD Green Office',
      address: 'Jl. Grand Boulevard BSD City',
      city: 'Tangerang Selatan',
      operatingHours: '08:00 - 20:00 WIB',
      acceptedTypes: ['PET Bening', 'HDPE', 'PP', 'LDPE'],
      status: 'Aktif',
      lat: -6.3016,
      lng: 106.6524,
    },
    {
      id: 'bin-bekasi-summarecon',
      name: 'DropBin Corner Bekasi Utara',
      address: 'Jl. Bulevar Ahmad Yani, Marga Mulya',
      city: 'Bekasi',
      operatingHours: '07:00 - 21:00 WIB',
      acceptedTypes: ['PET Bening', 'HDPE'],
      status: 'Penuh',
      lat: -6.2255,
      lng: 107.0005,
    },
  ];

  for (const bin of starterDropBins) {
    await setDoc(doc(db, 'dropbins', bin.id), {
      name: bin.name,
      address: bin.address,
      city: bin.city,
      operatingHours: bin.operatingHours,
      acceptedTypes: bin.acceptedTypes,
      status: bin.status,
      lat: bin.lat,
      lng: bin.lng,
      updatedAt: serverTimestamp(),
    });
  }

  await savePickupSchedule(DEFAULT_PICKUP_SCHEDULE, adminUid);
}
