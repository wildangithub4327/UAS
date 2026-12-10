import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  PackagePlus,
  Save,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import {
  cancelPartnerPickup,
  createPickupRequest,
  DEFAULT_PICKUP_SCHEDULE,
  fetchPartnerPickups,
  fetchPickupSchedule,
  updatePartnerProfile,
} from '@/src/lib/firestoreService';
import {
  BUSINESS_TYPES,
  formatShortDateId,
  getIndonesianDayName,
  mapFirebaseErrorMessage,
  PLASTIC_TYPES,
  resolveAccountDestination,
  VALIDATION_LIMITS,
} from '@/src/lib/validation';
import type {
  BusinessType,
  PickupRequest,
  PickupScheduleSetting,
} from '@/src/types/bangbin';
import { BANGBIN_LOGO_PATH } from '@/src/components/layout/Navbar';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  LoadingSkeleton,
  Select,
  StatusIndicator,
  Textarea,
} from '@/src/components/ui/DesignSystem';

type MitraTab = 'ringkasan' | 'pickup' | 'profil';

export function MitraDashboardPage({
  onNavigate,
}: {
  onNavigate: (path: string, options?: { replace?: boolean }) => void;
}) {
  const { authReady, roleLoading, user, isAdmin, partner, partnerLoading, logout } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<MitraTab>('ringkasan');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [schedule, setSchedule] = useState<PickupScheduleSetting>(DEFAULT_PICKUP_SCHEDULE);
  const [pickups, setPickups] = useState<PickupRequest[]>([]);
  const [pickupsLoading, setPickupsLoading] = useState(false);

  // Profile form state
  const [businessName, setBusinessName] = useState('');
  const [picName, setPicName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('Bank Sampah');
  const [capacityKgPerMonth, setCapacityKgPerMonth] = useState('0');
  const [notes, setNotes] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Pickup request form state
  const [pickupDate, setPickupDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [estimatedWeightKg, setEstimatedWeightKg] = useState('50');
  const [selectedPlasticTypes, setSelectedPlasticTypes] = useState<string[]>([PLASTIC_TYPES[0]]);
  const [pickupNotes, setPickupNotes] = useState('');
  const [submittingPickup, setSubmittingPickup] = useState(false);

  // Cancel confirmation dialog
  const [cancelTarget, setCancelTarget] = useState<PickupRequest | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const isCheckingAccess = !authReady || roleLoading || partnerLoading;

  useEffect(() => {
    if (isCheckingAccess) return;
    if (
      !user ||
