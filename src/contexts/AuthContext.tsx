import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, onSnapshot, query, where } from 'firebase/firestore';
import { auth, db } from '@/src/lib/firebase';
import { normalizePartnerDoc } from '@/src/lib/firestoreService';
import { BOOTSTRAPPED_ADMIN_EMAIL, isAdminRole } from '@/src/lib/validation';
import type { Partner, UserAccount } from '@/src/types/bangbin';

export type ResolvedRole = 'admin' | 'mitra' | 'none';

interface AuthContextValue {
  authReady: boolean;
  roleLoading: boolean;
  profileError: string | null;
  user: User | null;
  userRole: ResolvedRole;
  userProfile: UserAccount | null;
  isAdmin: boolean;
  partner: Partner | null;
  partnerLoading: boolean;
  isRegistering: boolean;
  setIsRegistering: (value: boolean) => void;
  signInWithGoogle: () => Promise<User>;
  signInWithEmail: (email: string, password: string) => Promise<User>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<User>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function resolveUserFromFirestore(firebaseUser: User): Promise<{
  role: ResolvedRole;
  userProfile: UserAccount | null;
  partner: Partner | null;
  partnerDocId: string | null;
  profileError: string | null;
}> {
  // Langkah 1 & 2: Gunakan UID dari Firebase Authentication untuk membaca users/{uid} (dan fallback admins/{uid})
  const [userRes, adminRes] = await Promise.allSettled([
    getDoc(doc(db, 'users', firebaseUser.uid)),
    getDoc(doc(db, 'admins', firebaseUser.uid)),
  ]);

  let profileError: string | null = null;
  if (userRes.status === 'rejected') {
    const errText = userRes.reason instanceof Error ? userRes.reason.message : String(userRes.reason);
    console.error(`Gagal membaca users/${firebaseUser.uid}:`, errText);
    profileError = errText;
  }

  const userProfile =
    userRes.status === 'fulfilled' && userRes.value.exists()
      ? (userRes.value.data() as UserAccount)
      : null;

  const hasAdminDoc = adminRes.status === 'fulfilled' && adminRes.value.exists();
  const hasAdminRoleInUsers = Boolean(userProfile && isAdminRole(userProfile.role));
  const isVerifiedRuntimeOwner =
    firebaseUser.emailVerified &&
    firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  // Langkah 3: Verifikasi role Admin sebelum memeriksa data mitra
  if (hasAdminDoc || hasAdminRoleInUsers || isVerifiedRuntimeOwner) {
    return {
      role: 'admin',
      userProfile,
      partner: null,
      partnerDocId: null,
      profileError: null,
    };
  }

  // Jika users/{uid} gagal dibaca karena permission-denied/error jaringan, laporkan error sebenarnya
  if (profileError) {
    return {
      role: 'none',
      userProfile: null,
      partner: null,
      partnerDocId: null,
      profileError,
    };
  }

  // Langkah 4: Untuk pengguna non-Admin, baca dokumen partners/{uid} (atau fallback query uid == firebaseUser.uid)
  try {
    const partnerSnap = await getDoc(doc(db, 'partners', firebaseUser.uid));
    let partnerData = partnerSnap.exists()
      ? normalizePartnerDoc(partnerSnap.id, partnerSnap.data() as Record<string, unknown>)
      : null;
    let partnerDocId: string | null = partnerSnap.exists() ? partnerSnap.id : null;

    if (!partnerData) {
      const qSnap = await getDocs(
        query(collection(db, 'partners'), where('uid', '==', firebaseUser.uid), limit(1))
      );
      if (!qSnap.empty) {
        const firstDoc = qSnap.docs[0];
        partnerData = normalizePartnerDoc(firstDoc.id, firstDoc.data() as Record<string, unknown>);
        partnerDocId = firstDoc.id;
      }
    }

    if (partnerData) {
      return {
        role: 'mitra',
        userProfile,
        partner: partnerData,
        partnerDocId,
        profileError: null,
      };
    }
  } catch (err) {
    const errText = err instanceof Error ? err.message : String(err);
    console.error(`Gagal membaca partners/${firebaseUser.uid}:`, errText);
    return {
      role: 'none',
      userProfile,
      partner: null,
      partnerDocId: null,
      profileError: errText,
    };
  }

  return {
    role: 'none',
    userProfile,
    partner: null,
    partnerDocId: null,
    profileError: null,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [roleLoading, setRoleLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<ResolvedRole>('none');
  const [userProfile, setUserProfile] = useState<UserAccount | null>(null);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [partnerDocId, setPartnerDocId] = useState<string | null>(null);
  const [partnerLoading, setPartnerLoading] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  const isAdmin = userRole === 'admin';

  const applyResolvedProfile = useCallback(async (firebaseUser: User) => {
    setRoleLoading(true);
    try {
      const resolved = await resolveUserFromFirestore(firebaseUser);
      setUserRole(resolved.role);
      setUserProfile(resolved.userProfile);
      setPartner(resolved.partner);
      setPartnerDocId(resolved.partnerDocId);
      setProfileError(resolved.profileError);
    } catch (err) {
      setUserRole('none');
      setUserProfile(null);
      setPartner(null);
      setPartnerDocId(null);
      setProfileError(err instanceof Error ? err.message : String(err));
    } finally {
      setRoleLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!mounted) return;

      if (!firebaseUser) {
        setUser(null);
        setUserRole('none');
        setUserProfile(null);
        setPartner(null);
        setPartnerDocId(null);
        setProfileError(null);
        setPartnerLoading(false);
        setRoleLoading(false);
        setAuthReady(true);
        return;
      }

      setRoleLoading(true);
      setUser(firebaseUser);
      try {
        const resolved = await resolveUserFromFirestore(firebaseUser);
        if (!mounted) return;
        setUserRole(resolved.role);
        setUserProfile(resolved.userProfile);
        setPartner(resolved.partner);
        setPartnerDocId(resolved.partnerDocId);
        setProfileError(resolved.profileError);
      } catch (err) {
        if (!mounted) return;
        setUserRole('none');
        setUserProfile(null);
        setPartner(null);
        setPartnerDocId(null);
        setProfileError(err instanceof Error ? err.message : String(err));
      } finally {
        if (mounted) {
          setRoleLoading(false);
          setAuthReady(true);
        }
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  // Real-time listener hanya untuk pengguna non-Admin agar status Mitra (Pending -> Approved, dll.) sinkron otomatis
  useEffect(() => {
    if (!authReady || roleLoading || !user || isAdmin) {
      setPartnerLoading(false);
      return;
    }

    setPartnerLoading(true);
    if (partnerDocId && partnerDocId !== user.uid) {
      const q = query(collection(db, 'partners'), where('uid', '==', user.uid), limit(1));
      const unsubscribe = onSnapshot(
        q,
        (qSnap) => {
          if (!qSnap.empty) {
            const firstDoc = qSnap.docs[0];
            setPartner(normalizePartnerDoc(firstDoc.id, firstDoc.data() as Record<string, unknown>));
            setPartnerDocId(firstDoc.id);
            setUserRole('mitra');
          } else {
            setPartner(null);
            setPartnerDocId(null);
          }
          setPartnerLoading(false);
        },
        () => {
          setPartnerLoading(false);
        }
      );
      return unsubscribe;
    }

    const unsubscribe = onSnapshot(
      doc(db, 'partners', user.uid),
      (snap) => {
        if (snap.exists()) {
          setPartner(normalizePartnerDoc(snap.id, snap.data() as Record<string, unknown>));
          setPartnerDocId(snap.id);
          setUserRole('mitra');
        } else {
          setPartner(null);
          setPartnerDocId(null);
        }
        setPartnerLoading(false);
      },
      () => {
        // Jangan lempar error ke luar listener agar UI tetap terkendali bila rules menolak akses
        setPartnerLoading(false);
      }
    );

    return unsubscribe;
  }, [authReady, roleLoading, user, isAdmin, partnerDocId]);

  const signInWithGoogle = useCallback(async (): Promise<User> => {
    setRoleLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      await applyResolvedProfile(cred.user);
      return cred.user;
    } catch (err) {
      setRoleLoading(false);
      throw err;
    }
  }, [applyResolvedProfile]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<User> => {
      setRoleLoading(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        await applyResolvedProfile(cred.user);
        return cred.user;
      } catch (err) {
        setRoleLoading(false);
        throw err;
      }
    },
    [applyResolvedProfile]
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string): Promise<User> => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Tetap lanjutkan registrasi jika pengiriman email verifikasi dibatasi kuota
      }
      return cred.user;
    },
    []
  );

  const resendVerificationEmail = useCallback(async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshAuthUser = useCallback(async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      setUser({ ...auth.currentUser } as User);
      await applyResolvedProfile(auth.currentUser);
    }
  }, [applyResolvedProfile]);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await applyResolvedProfile(auth.currentUser);
    }
  }, [applyResolvedProfile]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setUserRole('none');
    setUserProfile(null);
    setPartner(null);
    setPartnerDocId(null);
    setProfileError(null);
    setPartnerLoading(false);
    setRoleLoading(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        roleLoading,
        profileError,
        user,
        userRole,
        userProfile,
        isAdmin,
        partner,
        partnerLoading,
        isRegistering,
        setIsRegistering,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resendVerificationEmail,
        refreshAuthUser,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
