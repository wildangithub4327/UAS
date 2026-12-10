import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ShieldAlert, UserPlus } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { createPartnerRegistration } from '@/src/lib/firestoreService';
import {
  BUSINESS_TYPES,
  mapFirebaseErrorMessage,
  resolveAccountDestination,
  VALIDATION_LIMITS,
} from '@/src/lib/validation';
import type { BusinessType } from '@/src/types/bangbin';
import {
  Button,
  Card,
  Input,
  LoadingSkeleton,
  Modal,
  PasswordInput,
  Select,
  Textarea,
} from '@/src/components/ui/DesignSystem';

const BANGBIN_AUTH_LOGO_PATH = `${import.meta.env.BASE_URL}assets/aistudio/IMG_20261017_123444_283.jpg_35be5faf.jpeg`;

export function DaftarMitraPage({
  onNavigate,
}: {
  onNavigate: (path: string, options?: { replace?: boolean }) => void;
}) {
  const {
    authReady,
    roleLoading,
    user,
    isAdmin,
    partner,
    partnerLoading,
    setIsRegistering,
    signInWithGoogle,
    registerWithEmail,
    refreshProfile,
  } = useAuth();
  const { showToast } = useToast();

  // Form Fields sesuai spesifikasi Registrasi Mitra
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('Bank Sampah');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [memberCount, setMemberCount] = useState('10');
  const [picName, setPicName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [registrationSuccessOpen, setRegistrationSuccessOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    return () => {
      setIsRegistering(false);
    };
  }, [setIsRegistering]);

  useEffect(() => {
    if (submitting || registrationSuccessOpen) return;
    if (user?.email && !email) setEmail(user.email);
    if (user?.displayName && !picName) setPicName(user.displayName);
  }, [user, email, picName, submitting, registrationSuccessOpen]);

  const isResolvingAuth = !authReady || (!submitting && !registrationSuccessOpen && (roleLoading || partnerLoading));

  useEffect(() => {
    if (isResolvingAuth || submitting || registrationSuccessOpen) return;
    if (isAdmin) {
      setIsRegistering(false);
      onNavigate('/admin', { replace: true });
      return;
    }
    if (partner) {
      setIsRegistering(false);
      onNavigate(
        resolveAccountDestination({
          hasUser: true,
          isAdmin: false,
          partnerStatus: partner.status,
        }),
        { replace: true }
      );
    }
  }, [isResolvingAuth, submitting, registrationSuccessOpen, isAdmin, partner, setIsRegistering, onNavigate]);
