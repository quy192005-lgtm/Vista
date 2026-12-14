'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SkeletonProfilePage } from '@/components/common/Skeleton';
import { uploadFileToCloud } from '@/utils/cloudImage';
import { apiRequest } from '@/lib/api';
import { resolveTripStatus } from '@/utils/tripDateUtils';
import {
  User,
  ShieldCheck,
  Compass,
  CreditCard,
  Lock,
  Check,
  Copy,
  Calendar,
  Users as UsersIcon,
  QrCode,
  ArrowRight,
  Palmtree,
  Landmark,
  UtensilsCrossed,
  Trees,
  FerrisWheel,
  Camera,
  Coffee,
  MoonStar,
  Mountain,
  Flower2,
  Sailboat,
  ShoppingBag,
  Loader2,
  Eye,
  EyeOff,
  LogOut,
  Trash2,
  AlertTriangle,
  RotateCcw,
  Download,
} from 'lucide-react';
import styles from './profile.module.css';

interface UserProfileData {
  id: string;
  email: string;
  displayName: string;
  phoneNumber?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  roles: string[];
  travelPreferences?: string[];
  bankCode?: string | null;
  bankBin?: string | null;
  bankAccountNumber?: string | null;
  bankAccountName?: string | null;
}

interface TripItem {
  id: string;
  title: string;
  destinationSummary?: string;
  startDate?: string;
  endDate?: string;
  membershipRole?: string;
  memberCount?: number;
  status?: string;
}

const POPULAR_BANKS = [
  { code: 'MB', bin: '970422', name: 'MBBank (Ngân hàng Quân Đội)' },
  { code: 'VCB', bin: '970436', name: 'Vietcombank (Ngoại Thương Việt Nam)' },
  { code: 'TCB', bin: '970407', name: 'Techcombank (Kỹ Thương Việt Nam)' },
  { code: 'BIDV', bin: '970418', name: 'BIDV (Đầu tư và Phát triển Việt Nam)' },
  { code: 'CTG', bin: '970415', name: 'VietinBank (Công Thương Việt Nam)' },
  { code: 'ACB', bin: '970416', name: 'ACB (Ngân hàng Á Châu)' },
  { code: 'VPB', bin: '970432', name: 'VPBank (Việt Nam Thịnh Vượng)' },
  { code: 'TPB', bin: '970423', name: 'TPBank (Tiên Phong)' },
  { code: 'VIB', bin: '970441', name: 'VIB (Quốc Tế)' },
  { code: 'STB', bin: '970403', name: 'Sacombank (Sài Gòn Thương Tín)' },
  { code: 'HDB', bin: '970437', name: 'HDBank (Phát triển TP.HCM)' },
  { code: 'MSB', bin: '970426', name: 'MSB (Hàng Hải)' },
  { code: 'SHB', bin: '970443', name: 'SHB (Sài Gòn - Hà Nội)' },
];

const PREFERENCE_OPTIONS = [
  { id: 'BEACH', label: 'Biển & Nghỉ dưỡng', icon: Palmtree, color: '#0284C7', bg: '#E0F2FE' },
  { id: 'CULTURE', label: 'Văn hóa & Di sản', icon: Landmark, color: '#B45309', bg: '#FEF3C7' },
  { id: 'CUISINE', label: 'Ẩm thực bản địa', icon: UtensilsCrossed, color: '#E11D48', bg: '#FFE4E6' },
  { id: 'NATURE', label: 'Thiên nhiên sinh thái', icon: Trees, color: '#16A34A', bg: '#DCFCE7' },
  { id: 'ENTERTAINMENT', label: 'Vui chơi giải trí', icon: FerrisWheel, color: '#7C3AED', bg: '#F3E8FF' },
  { id: 'PHOTO', label: 'Check-in sống ảo', icon: Camera, color: '#DB2777', bg: '#FCE7F3' },
  { id: 'CAFE', label: 'Cà phê & Thư giãn', icon: Coffee, color: '#92400E', bg: '#FEF3C7' },
  { id: 'NIGHTLIFE', label: 'Chợ đêm & Phố đi bộ', icon: MoonStar, color: '#4F46E5', bg: '#EEF2FF' },
  { id: 'ADVENTURE', label: 'Trekking & Khám phá', icon: Mountain, color: '#0D9488', bg: '#CCFBF1' },
  { id: 'WELLNESS', label: 'Khoáng nóng & Spa', icon: Flower2, color: '#059669', bg: '#D1FAE5' },
  { id: 'WATERSPORTS', label: 'Chèo Sup & Lặn biển', icon: Sailboat, color: '#0284C7', bg: '#E0F2FE' },
  { id: 'CRAFTS', label: 'Làng nghề & Mua sắm', icon: ShoppingBag, color: '#D97706', bg: '#FEF3C7' },
];

export default function ProfilePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'profile' | 'trips' | 'banking'>('profile');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserProfileData | null>(null);
  const [trips, setTrips] = useState<TripItem[]>([]);
  const [tripsLoading, setTripsLoading] = useState(false);

  // Profile Form State
  const [displayName, setDisplayName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [bio, setBio] = useState('');
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>([]);
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pwdSaving, setPwdSaving] = useState(false);

  // Banking Form State
  const [selectedBankCode, setSelectedBankCode] = useState('MB');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [bankingMsg, setBankingMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [bankingSaving, setBankingSaving] = useState(false);
  const [copiedAcc, setCopiedAcc] = useState(false);
  const [qrLoadError, setQrLoadError] = useState(false);
  const [tripRoleFilter, setTripRoleFilter] = useState<'ALL' | 'OWNER' | 'MEMBER'>('ALL');

  // Account Deactivation Modal State
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState<string | null>(null);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('vista_token') : null;
    if (!token) {
      router.replace('/login?returnUrl=/profile');
      return;
    }
    if (!document.cookie.includes('vista_token=')) {
      document.cookie = `vista_token=${token}; path=/; max-age=604800; SameSite=Lax`;
    }

    const fetchInitialData = async () => {
      try {
        const [profileData, tripsData] = await Promise.all([
          apiRequest<UserProfileData>('/users/me'),
          apiRequest<TripItem[] | { content?: TripItem[] }>('/users/me/trips').catch(() => []),
        ]);

        setUser(profileData);
        setAvatarLoadError(false);
        setDisplayName(profileData.displayName || '');
        setPhoneNumber(profileData.phoneNumber || '');
        setBio(profileData.bio || '');
        setSelectedPrefs(profileData.travelPreferences || []);
        setSelectedBankCode(profileData.bankCode || 'MB');
        setBankAccountNumber(profileData.bankAccountNumber || '');
        setBankAccountName(profileData.bankAccountName || '');

        const parsedTrips = Array.isArray(tripsData) ? tripsData : tripsData?.content || [];
        setTrips(parsedTrips);
      } catch (err: any) {
        if (err?.status === 401) {
          router.replace('/login?returnUrl=/profile');
          return;
        }
        console.error('Fetch profile error:', err);
        try {
          const userStr = localStorage.getItem('vista_user');
          if (userStr) {
            const cached = JSON.parse(userStr);
            setUser({
              id: cached.id || 'usr-cached',
              email: cached.email || '',
              displayName: cached.displayName || 'VISTA Traveler',
              avatarUrl: cached.avatarUrl || null,
              roles: cached.roles || ['USER'],
            });
            setDisplayName(cached.displayName || '');
          }
        } catch {}
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, [router]);

  // Refresh Trips when Trips Tab is selected
  useEffect(() => {
    if (activeTab === 'trips' && user) {
      const fetchTrips = async () => {
        setTripsLoading(true);
        try {
          const data = await apiRequest<TripItem[] | { content?: TripItem[] }>('/users/me/trips');
          setTrips(Array.isArray(data) ? data : data?.content || []);
        } catch (err) {
          console.error('Fetch trips error:', err);
        } finally {
          setTripsLoading(false);
        }
      };
      fetchTrips();
    }
  }, [activeTab, user]);

  const isAdmin = useMemo(() => {
    return Boolean(user && Array.isArray(user.roles) && user.roles.some((r) => r.includes('ADMIN')));
  }, [user]);

  const userInitials = useMemo(() => {
    if (!user) return 'U';
    const name = user.displayName || user.email;
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }, [user]);

  const isProfileDirty = useMemo(() => {
    if (!user) return false;
    const origPrefs = [...(user.travelPreferences || [])].sort().join(',');
    const curPrefs = [...selectedPrefs].sort().join(',');
    return (
      displayName.trim() !== (user.displayName || '').trim() ||
      phoneNumber.trim() !== (user.phoneNumber || '').trim() ||
      bio.trim() !== (user.bio || '').trim() ||
      curPrefs !== origPrefs
    );
  }, [user, displayName, phoneNumber, bio, selectedPrefs]);

  const passwordChecks = useMemo(() => {
    const hasMinLen = newPassword.length >= 8;
    const hasCase = /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword);
    const hasNumber = /\d/.test(newPassword);
    const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);
    const score = [hasMinLen, hasCase, hasNumber, hasSpecial].filter(Boolean).length;
    return { hasMinLen, hasCase, hasNumber, hasSpecial, score };
  }, [newPassword]);

  const handleResetProfile = () => {
    if (!user) return;
    setDisplayName(user.displayName || '');
    setPhoneNumber(user.phoneNumber || '');
    setBio(user.bio || '');
    setSelectedPrefs(user.travelPreferences || []);
    setProfileMsg(null);
  };

  // Save Profile Handler
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);

    const cleanedPhone = phoneNumber.replace(/\s+/g, '');
    if (cleanedPhone && !/^(\+84|0)[0-9]{8,10}$/.test(cleanedPhone)) {
      setProfileMsg({
        type: 'error',
        text: 'Số điện thoại không hợp lệ. Vui lòng nhập theo định dạng +84... hoặc 0... (9–11 chữ số).',
      });
      return;
    }

    setProfileSaving(true);
    try {
      const updated = await apiRequest<UserProfileData>('/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: displayName.trim(),
          phoneNumber: cleanedPhone || null,
          bio: bio.trim() || null,
          travelPreferences: selectedPrefs,
        }),
      });

      setUser(updated);
      const currentSaved = localStorage.getItem('vista_user');
      const parsed = currentSaved ? JSON.parse(currentSaved) : {};
      parsed.displayName = updated.displayName;
      localStorage.setItem('vista_user', JSON.stringify(parsed));
      window.dispatchEvent(new Event('vista-auth-change'));

      setProfileMsg({ type: 'success', text: '✓ Đã cập nhật hồ sơ cá nhân thành công!' });
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: err?.detail || err?.message || 'Không thể lưu hồ sơ. Vui lòng kiểm tra lại.' });
    } finally {
      setProfileSaving(false);
    }
  };

  // Change Password Handler
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);

    if (passwordChecks.score < 4) {
      setPwdMsg({ type: 'error', text: 'Mật khẩu mới cần tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwdMsg({ type: 'error', text: 'Mật khẩu xác nhận không khớp.' });
      return;
    }

    setPwdSaving(true);
    try {
      await apiRequest('/users/me/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      setPwdMsg({ type: 'success', text: '✓ Đã đổi mật khẩu thành công!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPwdMsg({ type: 'error', text: err?.detail || err?.message || 'Đổi mật khẩu thất bại.' });
    } finally {
      setPwdSaving(false);
    }
  };

  // Save Banking Handler
  const handleSaveBanking = async (e: React.FormEvent) => {
    e.preventDefault();
    setBankingMsg(null);

    const cleanAcc = bankAccountNumber.replace(/\s+/g, '').trim();
    if (!/^[A-Za-z0-9]{6,20}$/.test(cleanAcc)) {
      setBankingMsg({
        type: 'error',
        text: 'Số tài khoản không hợp lệ (cần 6–20 ký tự chữ/số, không chứa khoảng trắng hoặc ký tự đặc biệt).',
      });
      return;
    }

    setBankingSaving(true);
    const bankObj = POPULAR_BANKS.find((b) => b.code === selectedBankCode);

    try {
      const updated = await apiRequest<UserProfileData>('/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bankCode: selectedBankCode,
          bankBin: bankObj?.bin || '',
          bankAccountNumber: cleanAcc,
          bankAccountName: bankAccountName.trim().toUpperCase(),
        }),
      });

      setUser(updated);
      setBankAccountNumber(cleanAcc);
      setQrLoadError(false);
      setBankingMsg({ type: 'success', text: '✓ Đã lưu thông tin tài khoản ngân hàng & VietQR!' });
    } catch (err: any) {
      setBankingMsg({ type: 'error', text: err?.detail || err?.message || 'Không thể lưu thông tin ngân hàng.' });
    } finally {
      setBankingSaving(false);
    }
  };

  const currentBankObj = useMemo(() => {
    return POPULAR_BANKS.find((b) => b.code === selectedBankCode) || POPULAR_BANKS[0];
  }, [selectedBankCode]);

  const vietQrUrl = useMemo(() => {
    const cleanAcc = bankAccountNumber.replace(/\s+/g, '').trim();
    if (!cleanAcc || !currentBankObj?.bin) return null;
    const cleanName = encodeURIComponent(bankAccountName.trim().toUpperCase() || 'VISTA MEMBER');
    return `https://img.vietqr.io/image/${currentBankObj.bin}-${cleanAcc}-compact2.png?accountName=${cleanName}`;
  }, [bankAccountNumber, bankAccountName, currentBankObj]);

  useEffect(() => {
    setQrLoadError(false);
  }, [vietQrUrl]);

  const profileCompletion = useMemo(() => {
    const hasBioOrName = Boolean(user?.displayName?.trim() && user?.bio?.trim());
    const hasPhone = Boolean(user?.phoneNumber?.trim());
    const hasPrefs = Boolean(user?.travelPreferences && user.travelPreferences.length > 0);
    const hasVietQr = Boolean(user?.bankAccountNumber?.trim());
    const items = [
      { id: 'bio', label: 'Tên & Bio', done: hasBioOrName, tab: 'profile' as const },
      { id: 'phone', label: 'Số điện thoại', done: hasPhone, tab: 'profile' as const },
      { id: 'prefs', label: 'Sở thích AI', done: hasPrefs, tab: 'profile' as const },
      { id: 'qr', label: 'VietQR nhóm', done: hasVietQr, tab: 'banking' as const },
    ];
    const doneCount = items.filter((i) => i.done).length;
    return {
      items,
      percent: Math.round((doneCount / items.length) * 100),
    };
  }, [user]);

  const formatTripDate = (raw?: string) => {
    if (!raw) return 'Chưa có ngày';
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
      return raw.trim().split('-').reverse().join('/');
    }
    return raw;
  };

  const handleDownloadQr = async () => {
    if (!vietQrUrl) return;
    try {
      const response = await fetch(vietQrUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `vista-vietqr-${selectedBankCode}-${bankAccountNumber.trim()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(vietQrUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const togglePreference = (prefId: string) => {
    setSelectedPrefs((prev) =>
      prev.includes(prefId) ? prev.filter((p) => p !== prefId) : [...prev, prefId]
    );
  };

  const copyAccountToClipboard = () => {
    if (bankAccountNumber) {
      navigator.clipboard.writeText(bankAccountNumber);
      setCopiedAcc(true);
      setTimeout(() => setCopiedAcc(false), 2000);
    }
  };

  const syncAvatarToLocal = (url: string | null) => {
    const userStr = localStorage.getItem('vista_user');
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr);
        parsed.avatarUrl = url;
        localStorage.setItem('vista_user', JSON.stringify(parsed));
        window.dispatchEvent(new Event('vista-auth-change'));
      } catch {}
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setProfileMsg({ type: 'error', text: 'Chỉ chấp nhận file định dạng hình ảnh (JPG, PNG, WebP).' });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setProfileMsg({ type: 'error', text: 'Dung lượng ảnh tối đa là 10MB.' });
      return;
    }

    setUploadingAvatar(true);
    setProfileMsg(null);
    try {
      const publicUrl = await uploadFileToCloud(file, 'avatars');
      const updated = await apiRequest<UserProfileData>('/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: publicUrl }),
      });

      setUser(updated);
      setAvatarLoadError(false);
      syncAvatarToLocal(publicUrl);
      setProfileMsg({ type: 'success', text: '✓ Đã cập nhật ảnh đại diện thành công!' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối khi tải ảnh lên Cloud.';
      setProfileMsg({ type: 'error', text: msg });
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveAvatar = async () => {
    setUploadingAvatar(true);
    setProfileMsg(null);
    try {
      const updated = await apiRequest<UserProfileData>('/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: '' }),
      });
      setUser({ ...updated, avatarUrl: null });
      setAvatarLoadError(false);
      syncAvatarToLocal(null);
      setProfileMsg({ type: 'success', text: '✓ Đã gỡ ảnh đại diện, dùng avatar chữ cái mặc định.' });
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: err?.detail || err?.message || 'Không thể gỡ ảnh đại diện.' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('vista_token');
    localStorage.removeItem('vista_access_token');
    localStorage.removeItem('vista_refresh_token');
    localStorage.removeItem('vista_user');
    document.cookie = 'vista_token=; path=/; max-age=0; SameSite=Lax';
    window.dispatchEvent(new Event('vista-auth-change'));
    router.replace('/login');
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    setDeleteAccountError(null);
    try {
      await apiRequest('/users/me', { method: 'DELETE' });
      handleLogout();
    } catch (err: any) {
      setDeleteAccountError(
        err?.detail ||
          err?.message ||
          'Không thể vô hiệu hóa tài khoản lúc này (vui lòng chuyển quyền Trưởng nhóm các chuyến đi đang hoạt động trước).'
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  if (loading) {
    return <SkeletonProfilePage />;
  }

  return (
    <div className={styles.profilePageContainer}>
      <main className={styles.profileContent}>
        {/* ─── 1. HERO HEADER ─── */}
        <section className={styles.profileHeroCard}>
          <div className={styles.profileHeroLeft}>
            <div className={styles.avatarWrapper}>
              {user?.avatarUrl && !avatarLoadError ? (
                <img
                  src={user.avatarUrl}
                  alt={user.displayName || 'Avatar'}
                  className={styles.profileAvatarImg}
                  onError={() => setAvatarLoadError(true)}
                />
              ) : (
                <div className={styles.profileAvatarLarge}>{userInitials}</div>
              )}
              <button
                type="button"
                className={styles.avatarUploadBtn}
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                title="Thay đổi ảnh đại diện"
                aria-label="Tải ảnh đại diện mới"
              >
                {uploadingAvatar ? <Loader2 size={14} className={styles.spin} /> : <Camera size={14} />}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleAvatarUpload}
              />
            </div>
            <div className={styles.profileHeroInfo}>
              <div className={styles.profileDisplayNameRow}>
                <h1 className={styles.profileDisplayName}>{user?.displayName || 'VISTA Traveler'}</h1>
                {isAdmin ? (
                  <span className={styles.roleBadgeAdmin}>
                    <ShieldCheck size={14} />
                    <span>QUẢN TRỊ VIÊN HỆ THỐNG</span>
                  </span>
                ) : (
                  <span className={styles.roleBadgeMember}>
                    <span>✓ THÀNH VIÊN VISTA</span>
                  </span>
                )}
              </div>
              <p className={styles.profileEmail}>{user?.email}</p>
              {user?.bio && <p className={styles.profileBioPreview}>{user.bio}</p>}
              {user?.avatarUrl && (
                <button
                  type="button"
                  className={styles.avatarRemoveBtn}
                  onClick={handleRemoveAvatar}
                  disabled={uploadingAvatar}
                >
                  Gỡ ảnh đại diện
                </button>
              )}
            </div>
          </div>

          <div className={styles.profileHeroRight}>
            <button
              type="button"
              className={styles.heroStatCard}
              onClick={() => setActiveTab('trips')}
            >
              <span className={styles.heroStatLabel}>Chuyến đi</span>
              <span className={styles.heroStatValue}>{trips.length}</span>
            </button>
            <button
              type="button"
              className={styles.heroStatCard}
              onClick={() => setActiveTab('profile')}
            >
              <span className={styles.heroStatLabel}>Sở thích</span>
              <span className={styles.heroStatValue}>
                {selectedPrefs.length}/{PREFERENCE_OPTIONS.length}
              </span>
            </button>
            <button
              type="button"
              className={styles.heroStatCard}
              onClick={() => setActiveTab('banking')}
            >
              <span className={styles.heroStatLabel}>Nhận tiền VietQR</span>
              {user?.bankAccountNumber ? (
                <span className={styles.heroStatBadgeOk}>✓ {user.bankCode || 'Đã liên kết'}</span>
              ) : (
                <span className={styles.heroStatBadgeWarn}>Chưa cài đặt</span>
              )}
            </button>
          </div>
        </section>

        {/* ─── 1.5 PROFILE COMPLETION BAR ─── */}
        {profileCompletion.percent < 100 && (
          <section className={styles.completionCard}>
            <div className={styles.completionHeader}>
              <span className={styles.completionTitle}>Hoàn thiện hồ sơ du lịch để AI &amp; Thủ quỹ hoạt động tối ưu</span>
              <span className={styles.completionPercent}>{profileCompletion.percent}%</span>
            </div>
            <div className={styles.completionTrack}>
              <div className={styles.completionFill} style={{ width: `${profileCompletion.percent}%` }} />
            </div>
            <div className={styles.completionChips}>
              {profileCompletion.items.map((item) =>
                item.done ? (
                  <span key={item.id} className={styles.completionChipDone}>
                    <Check size={12} />
                    <span>{item.label}</span>
                  </span>
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    className={styles.completionChipTodo}
                    onClick={() => setActiveTab(item.tab)}
                  >
                    <span>+ {item.label}</span>
                  </button>
                )
              )}
            </div>
          </section>
        )}

        {/* ─── 2. ADMIN CALLOUT BANNER (Only when ROLE_ADMIN) ─── */}
        {isAdmin && (
          <section className={styles.adminCalloutCard}>
            <div className={styles.adminCalloutLeft}>
              <div className={styles.adminCalloutIcon}>
                <ShieldCheck size={24} />
              </div>
              <div>
                <h3 className={styles.adminCalloutTitle}>Đặc quyền Quản trị viên (Super Admin)</h3>
                <p className={styles.adminCalloutDesc}>
                  Tài khoản của bạn được cấp quyền quản lý điểm đến, xử lý vi phạm cộng đồng và cấu hình hệ thống VISTA.
                </p>
              </div>
            </div>
            <Link href="/dashboard" className={styles.adminCalloutBtn}>
              <span>Vào Admin Dashboard</span>
              <ArrowRight size={15} />
            </Link>
          </section>
        )}

        {/* ─── 3. TAB NAVIGATION ─── */}
        <nav className={styles.tabNavList} aria-label="Menu hồ sơ">
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'profile' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <User size={16} />
            <span>Hồ sơ & Bảo mật</span>
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'trips' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('trips')}
          >
            <Compass size={16} />
            <span>Chuyến đi của tôi</span>
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'banking' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('banking')}
          >
            <CreditCard size={16} />
            <span>Nhận tiền & VietQR</span>
          </button>
        </nav>

        {/* ─── TAB 1: HỒ SƠ CÁ NHÂN & BẢO MẬT ─── */}
        {activeTab === 'profile' && (
          <div>
            {/* Basic Info Form */}
            <div className={styles.panelCard}>
              <h2 className={styles.panelTitle}>Thông tin cá nhân</h2>
              <p className={styles.panelSubtitle}>Quản lý tên hiển thị, số điện thoại và giới thiệu bản thân.</p>

              {profileMsg && (
                <div className={profileMsg.type === 'success' ? styles.alertSuccess : styles.alertError}>
                  {profileMsg.text}
                </div>
              )}

              <form onSubmit={handleSaveProfile}>
                <div className={styles.formGridTwoCol}>
                  <div className={styles.formGroup}>
                    <label className={styles.fieldLabel}>Họ và tên hiển thị</label>
                    <input
                      type="text"
                      className={styles.textInput}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="VD: Lê Thị Vân Anh"
                      required
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.fieldLabel}>Số điện thoại (+84)</label>
                    <input
                      type="tel"
                      className={styles.textInput}
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="VD: +84912345678"
                    />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <div className={styles.labelRow}>
                    <label className={styles.fieldLabel}>Giới thiệu ngắn (Bio)</label>
                    <span className={styles.charCount}>{bio.length} / 300</span>
                  </div>
                  <textarea
                    className={styles.textareaInput}
                    value={bio}
                    maxLength={300}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Chia sẻ một vài điều về phong cách du lịch của bạn..."
                  />
                </div>

                {/* Travel Preferences */}
                <div className={styles.formGroup}>
                  <label className={styles.fieldLabel}>Sở thích du lịch ưa chuộng</label>
                  <p style={{ fontSize: '12px', color: '#64748B', margin: '0 0 10px 0' }}>
                    VISTA AI sẽ ưu tiên gợi ý các điểm đến và hoạt động phù hợp với sở thích của bạn.
                  </p>
                  <div className={styles.prefChipsGrid}>
                    {PREFERENCE_OPTIONS.map((opt) => {
                      const isSelected = selectedPrefs.includes(opt.id);
                      const IconCmp = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`${styles.prefChipBtn} ${isSelected ? styles.prefChipBtnActive : ''}`}
                          onClick={() => togglePreference(opt.id)}
                        >
                          <div
                            className={styles.prefIconBox}
                            style={{
                              backgroundColor: isSelected ? '#BAE6FD' : opt.bg,
                              color: opt.color,
                            }}
                          >
                            <IconCmp size={14} strokeWidth={2.4} />
                          </div>
                          <span>{opt.label}</span>
                          {isSelected && <Check size={14} style={{ marginLeft: 'auto', color: '#0284C7' }} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={styles.formActionsRow}>
                  <button type="submit" className={styles.btnPrimary} disabled={profileSaving}>
                    {profileSaving ? 'Đang lưu...' : 'Lưu thay đổi hồ sơ'}
                  </button>
                  {isProfileDirty && (
                    <>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={handleResetProfile}
                        disabled={profileSaving}
                      >
                        <RotateCcw size={14} />
                        <span>Khôi phục</span>
                      </button>
                      <span className={styles.dirtyHint}>• Bạn có thay đổi chưa lưu</span>
                    </>
                  )}
                </div>
              </form>
            </div>

            {/* Password Change Form */}
            <div className={styles.panelCard}>
              <h2 className={styles.panelTitle}>Bảo mật &amp; Đổi mật khẩu</h2>
              <p className={styles.panelSubtitle}>Để đảm bảo an toàn, không chia sẻ mật khẩu của bạn với bất kỳ ai.</p>

              <div className={styles.oauthHintBox}>
                Nếu bạn đăng nhập bằng <strong>Google</strong> và chưa từng đặt mật khẩu riêng cho VISTA, hãy dùng{' '}
                <Link href="/forgot-password" style={{ color: '#0284C7', fontWeight: 700, textDecoration: 'underline' }}>
                  Quên mật khẩu
                </Link>{' '}
                để tạo mật khẩu lần đầu trước khi đổi tại đây.
              </div>

              {pwdMsg && (
                <div className={pwdMsg.type === 'success' ? styles.alertSuccess : styles.alertError}>
                  {pwdMsg.text}
                </div>
              )}

              <form onSubmit={handleChangePassword}>
                <div className={styles.formGroup}>
                  <label className={styles.fieldLabel}>Mật khẩu hiện tại</label>
                  <div className={styles.pwdInputWrap}>
                    <input
                      type={showCurrentPwd ? 'text' : 'password'}
                      className={styles.textInput}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className={styles.pwdEyeBtn}
                      onClick={() => setShowCurrentPwd((p) => !p)}
                      aria-label={showCurrentPwd ? 'Ẩn mật khẩu hiện tại' : 'Hiện mật khẩu hiện tại'}
                    >
                      {showCurrentPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div className={styles.formGridTwoCol}>
                  <div className={styles.formGroup}>
                    <label className={styles.fieldLabel}>Mật khẩu mới (Tối thiểu 8 ký tự)</label>
                    <div className={styles.pwdInputWrap}>
                      <input
                        type={showNewPwd ? 'text' : 'password'}
                        className={styles.textInput}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Bao gồm chữ hoa, thường, số & ký tự đặc biệt"
                        required
                      />
                      <button
                        type="button"
                        className={styles.pwdEyeBtn}
                        onClick={() => setShowNewPwd((p) => !p)}
                        aria-label={showNewPwd ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                      >
                        {showNewPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {newPassword.length > 0 && (
                      <div className={styles.strengthRow}>
                        <div className={styles.strengthTrack}>
                          <div
                            className={styles.strengthFill}
                            style={{
                              width: `${(passwordChecks.score / 4) * 100}%`,
                              backgroundColor:
                                passwordChecks.score <= 1
                                  ? '#EF4444'
                                  : passwordChecks.score <= 3
                                  ? '#F59E0B'
                                  : '#16A34A',
                            }}
                          />
                        </div>
                        <div className={styles.strengthChecks}>
                          <span style={{ color: passwordChecks.hasMinLen ? '#16A34A' : '#64748B' }}>
                            {passwordChecks.hasMinLen ? '✓' : '○'} ≥ 8 ký tự
                          </span>
                          <span style={{ color: passwordChecks.hasCase ? '#16A34A' : '#64748B' }}>
                            {passwordChecks.hasCase ? '✓' : '○'} Hoa &amp; thường
                          </span>
                          <span style={{ color: passwordChecks.hasNumber ? '#16A34A' : '#64748B' }}>
                            {passwordChecks.hasNumber ? '✓' : '○'} Chữ số
                          </span>
                          <span style={{ color: passwordChecks.hasSpecial ? '#16A34A' : '#64748B' }}>
                            {passwordChecks.hasSpecial ? '✓' : '○'} Ký tự đặc biệt
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.fieldLabel}>Xác nhận mật khẩu mới</label>
                    <div className={styles.pwdInputWrap}>
                      <input
                        type={showConfirmPwd ? 'text' : 'password'}
                        className={styles.textInput}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className={styles.pwdEyeBtn}
                        onClick={() => setShowConfirmPwd((p) => !p)}
                        aria-label={showConfirmPwd ? 'Ẩn xác nhận mật khẩu' : 'Hiện xác nhận mật khẩu'}
                      >
                        {showConfirmPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {confirmPassword.length > 0 && (
                      <div
                        style={{
                          marginTop: '6px',
                          fontSize: '12px',
                          fontWeight: 600,
                          color: newPassword === confirmPassword ? '#16A34A' : '#E11D48',
                        }}
                      >
                        {newPassword === confirmPassword ? '✓ Mật khẩu khớp' : '✕ Mật khẩu xác nhận chưa khớp'}
                      </div>
                    )}
                  </div>
                </div>

                <button type="submit" className={styles.btnPrimary} disabled={pwdSaving}>
                  <Lock size={15} />
                  <span>{pwdSaving ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</span>
                </button>
              </form>
            </div>

            {/* Account Management / Danger Zone */}
            <div className={styles.accountManageCard}>
              <div>
                <h2 className={styles.panelTitle} style={{ marginBottom: '4px' }}>
                  Quản lý phiên &amp; Tài khoản
                </h2>
                <p className={styles.panelSubtitle} style={{ marginBottom: 0 }}>
                  Đăng xuất khỏi thiết bị hiện tại hoặc vô hiệu hóa tài khoản VISTA của bạn.
                </p>
              </div>
              <div className={styles.accountManageActions}>
                <button type="button" className={styles.btnSecondary} onClick={handleLogout}>
                  <LogOut size={15} />
                  <span>Đăng xuất</span>
                </button>
                <button
                  type="button"
                  className={styles.btnDangerOutline}
                  onClick={() => {
                    setDeleteAccountError(null);
                    setShowDeleteAccountModal(true);
                  }}
                >
                  <Trash2 size={15} />
                  <span>Vô hiệu hóa tài khoản</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── TAB 2: CHUYẾN ĐI CỦA TÔI ─── */}
        {activeTab === 'trips' && (
          <div className={styles.panelCard}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 className={styles.panelTitle}>Chuyến đi của tôi</h2>
                <p className={styles.panelSubtitle} style={{ marginBottom: 0 }}>
                  Danh sách các chuyến đi bạn đứng ra tổ chức hoặc tham gia cùng bạn bè.
                </p>
              </div>
              <Link href="/trips" className={styles.btnPrimary}>
                + Tạo chuyến đi mới
              </Link>
            </div>

            {trips.length > 0 && (
              <div className={styles.tripFilterRow}>
                <button
                  type="button"
                  className={`${styles.tripFilterPill} ${tripRoleFilter === 'ALL' ? styles.tripFilterPillActive : ''}`}
                  onClick={() => setTripRoleFilter('ALL')}
                >
                  Tất cả ({trips.length})
                </button>
                <button
                  type="button"
                  className={`${styles.tripFilterPill} ${tripRoleFilter === 'OWNER' ? styles.tripFilterPillActive : ''}`}
                  onClick={() => setTripRoleFilter('OWNER')}
                >
                  Tôi làm Trưởng nhóm ({trips.filter((t) => t.membershipRole === 'OWNER').length})
                </button>
                <button
                  type="button"
                  className={`${styles.tripFilterPill} ${tripRoleFilter === 'MEMBER' ? styles.tripFilterPillActive : ''}`}
                  onClick={() => setTripRoleFilter('MEMBER')}
                >
                  Tôi tham gia ({trips.filter((t) => t.membershipRole !== 'OWNER').length})
                </button>
              </div>
            )}

            {tripsLoading ? (
              <div style={{ textAlign: 'center', padding: '32px', color: '#64748B' }}>Đang tải danh sách chuyến đi...</div>
            ) : trips.length === 0 ? (
              <div className={styles.emptyState}>
                <Compass size={40} style={{ opacity: 0.4, marginBottom: '12px' }} />
                <p>Bạn chưa tham gia chuyến đi nào.</p>
                <Link href="/trips" style={{ color: '#0284C7', fontWeight: 700, textDecoration: 'underline' }}>
                  Khám phá và lên kế hoạch cho chuyến đi đầu tiên ngay!
                </Link>
              </div>
            ) : (
              <div className={styles.tripsGrid}>
                {trips
                  .filter((tr) => {
                    if (tripRoleFilter === 'OWNER') return tr.membershipRole === 'OWNER';
                    if (tripRoleFilter === 'MEMBER') return tr.membershipRole !== 'OWNER';
                    return true;
                  })
                  .map((tr) => {
                    const isOwner = tr.membershipRole === 'OWNER';
                    const effectiveStatus = resolveTripStatus(
                      tr.startDate,
                      tr.endDate,
                      (tr.status as any) || 'PLANNING'
                    );
                    const statusStyle =
                      effectiveStatus === 'ACTIVE' || effectiveStatus === 'ONGOING'
                        ? { label: '● Đang diễn ra', bg: '#DCFCE7', color: '#15803D' }
                        : effectiveStatus === 'COMPLETED'
                        ? { label: '✓ Đã hoàn thành', bg: '#F1F5F9', color: '#475569' }
                        : { label: '○ Đang lên kế hoạch', bg: '#E0F2FE', color: '#0284C7' };

                    return (
                      <div key={tr.id} className={styles.tripCard}>
                        <div>
                          <span
                            className={styles.tripStatusBadge}
                            style={{ backgroundColor: statusStyle.bg, color: statusStyle.color }}
                          >
                            {statusStyle.label}
                          </span>
                          <div className={styles.tripCardHeader}>
                            <div>
                              <h3 className={styles.tripTitle}>{tr.title}</h3>
                              <p className={styles.tripDestination}>📍 {tr.destinationSummary || 'Việt Nam'}</p>
                            </div>
                            {isOwner ? (
                              <span className={styles.badgeOwner}>👑 Trưởng nhóm</span>
                            ) : (
                              <span className={styles.badgeMember}>👥 Thành viên</span>
                            )}
                          </div>
                        </div>

                        <div className={styles.tripMeta}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Calendar size={13} />
                            {tr.startDate
                              ? tr.endDate
                                ? `${formatTripDate(tr.startDate)} – ${formatTripDate(tr.endDate)}`
                                : formatTripDate(tr.startDate)
                              : 'Chưa thiết lập ngày'}
                          </span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <UsersIcon size={13} />
                            {tr.memberCount || 1} người
                          </span>
                        </div>

                        <Link href={`/trips/${tr.id}`} className={styles.btnViewTrip}>
                          Xem chi tiết lịch trình &amp; chi phí →
                        </Link>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 3: NHẬN TIỀN & VIETQR ─── */}
        {activeTab === 'banking' && (
          <div className={styles.panelCard}>
            <h2 className={styles.panelTitle}>Nhận tiền & Mã VietQR (Dành cho Thủ quỹ & Chi tiêu nhóm)</h2>
            <p className={styles.panelSubtitle}>
              Khi bạn ứng trước tiền vé máy bay, phòng khách sạn hoặc bữa ăn cho cả nhóm, mã VietQR cá nhân sẽ giúp bạn bè quét trả tiền lại cho bạn ngay tức thì.
            </p>

            {bankingMsg && (
              <div className={bankingMsg.type === 'success' ? styles.alertSuccess : styles.alertError}>
                {bankingMsg.text}
              </div>
            )}

            <form onSubmit={handleSaveBanking}>
              <div className={styles.formGridTwoCol}>
                <div className={styles.formGroup}>
                  <label className={styles.fieldLabel}>Ngân hàng thụ hưởng</label>
                  <select
                    className={styles.selectInput}
                    value={selectedBankCode}
                    onChange={(e) => setSelectedBankCode(e.target.value)}
                  >
                    {POPULAR_BANKS.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.fieldLabel}>Số tài khoản ngân hàng</label>
                  <input
                    type="text"
                    className={styles.textInput}
                    value={bankAccountNumber}
                    onChange={(e) => setBankAccountNumber(e.target.value)}
                    placeholder="VD: 09012345678"
                    required
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.fieldLabel}>Tên chủ tài khoản (Viết hoa không dấu)</label>
                <input
                  type="text"
                  className={styles.textInput}
                  value={bankAccountName}
                  onChange={(e) => setBankAccountName(e.target.value.toUpperCase())}
                  placeholder="VD: LE THI VAN ANH"
                  required
                />
              </div>

              <button type="submit" className={styles.btnPrimary} disabled={bankingSaving}>
                {bankingSaving ? 'Đang lưu...' : 'Lưu tài khoản nhận tiền'}
              </button>
            </form>

            {/* Dynamic VietQR Preview Box */}
            {vietQrUrl ? (
              <div className={styles.vietQrPreviewBox}>
                <div className={styles.vietQrImageWrapper}>
                  {!qrLoadError ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={vietQrUrl}
                      alt="Mã VietQR cá nhân"
                      className={styles.vietQrImg}
                      onError={() => setQrLoadError(true)}
                    />
                  ) : (
                    <div style={{ padding: '24px 12px', textAlign: 'center', color: '#64748B', fontSize: '12px' }}>
                      <QrCode size={32} style={{ opacity: 0.4, marginBottom: '6px' }} />
                      <div>Không tải được ảnh VietQR. Vui lòng kiểm tra lại số tài khoản.</div>
                    </div>
                  )}
                </div>
                <div className={styles.vietQrDetails}>
                  <h4 className={styles.qrBankName}>{currentBankObj.name}</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <p className={styles.qrAccountNumber}>{bankAccountNumber}</p>
                    <button
                      type="button"
                      onClick={copyAccountToClipboard}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#0284C7' }}
                      title="Sao chép số tài khoản"
                    >
                      {copiedAcc ? <Check size={16} color="#16A34A" /> : <Copy size={16} />}
                    </button>
                    {!qrLoadError && (
                      <button
                        type="button"
                        onClick={handleDownloadQr}
                        className={styles.btnSecondary}
                        style={{ height: '30px', padding: '0 10px', fontSize: '12px' }}
                      >
                        <Download size={13} />
                        <span>Tải mã VietQR</span>
                      </button>
                    )}
                  </div>
                  <p className={styles.qrAccountName}>{bankAccountName || 'TÊN CHỦ TÀI KHOẢN'}</p>
                  <p className={styles.qrGuideText}>
                    ✨ <strong>Chuẩn VietQR Napas247:</strong> Bạn bè có thể mở bất kỳ ứng dụng ngân hàng nào (MB, Vietcombank, Techcombank, Momo, VNPay...) quét mã này để hoàn tiền chia chi phí cho bạn 24/7.
                  </p>
                </div>
              </div>
            ) : (
              <div style={{ marginTop: '20px', padding: '16px', background: '#F8FAFC', borderRadius: '12px', border: '1px dashed #CBD5E1', display: 'flex', alignItems: 'center', gap: '12px', color: '#64748B', fontSize: '13px' }}>
                <QrCode size={24} style={{ opacity: 0.5 }} />
                <span>Nhập Số tài khoản và Tên chủ tài khoản ở trên để hệ thống tự động khởi tạo mã VietQR cho bạn.</span>
              </div>
            )}
          </div>
        )}
      </main>

      {showDeleteAccountModal && (
        <div
          className={styles.modalBackdrop}
          onClick={() => !deletingAccount && setShowDeleteAccountModal(false)}
        >
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: '#FEE2E2',
                  color: '#DC2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#0F172A' }}>
                  Xác nhận vô hiệu hóa tài khoản
                </h3>
                <span style={{ fontSize: '12.5px', color: '#64748B' }}>{user?.email}</span>
              </div>
            </div>

            <p style={{ fontSize: '13.5px', color: '#475569', lineHeight: 1.55, margin: '0 0 14px 0' }}>
              Tài khoản của bạn sẽ bị vô hiệu hóa (xóa mềm) và tự động đăng xuất. Dữ liệu lịch sử chuyến đi và chi tiêu nhóm vẫn được bảo toàn.
            </p>

            {deleteAccountError && (
              <div className={styles.alertError} style={{ marginBottom: '14px' }}>
                {deleteAccountError}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className={styles.btnSecondary}
                disabled={deletingAccount}
                onClick={() => setShowDeleteAccountModal(false)}
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                className={styles.btnDangerOutline}
                disabled={deletingAccount}
                onClick={handleDeleteAccount}
              >
                {deletingAccount ? 'Đang xử lý...' : 'Xác nhận vô hiệu hóa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── EDITORIAL FOOTER (Đồng nhất Homepage) ─── */}
      <footer className={styles.footerRoot}>
        <div className={styles.footerInnerContainer}>
          <div className={styles.footerGrid}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#0088CC', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF' }}>
                  <Compass size={18} color="#FFFFFF" />
                </div>
                <span style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.3px' }}>VISTA</span>
              </div>
              <p style={{ fontSize: '13.5px', color: '#94A3B8', lineHeight: 1.6, maxWidth: '320px', margin: 0 }}>
                Nền tảng du lịch thông minh Việt Nam, tiên phong kết nối di sản văn hóa, trí tuệ nhân tạo và trải nghiệm cộng tác nhóm trọn vẹn.
              </p>
            </div>

            <div>
              <h4 className={styles.footerColTitle}>Sản phẩm</h4>
              <div className={styles.footerLinksList}>
                <Link href="/planner" className={styles.footerLink}>AI Planner Pro</Link>
                <Link href="/map" className={styles.footerLink}>Bản đồ số GPS</Link>
                <Link href="/trips" className={styles.footerLink}>Quản lý chuyến đi</Link>
                <Link href="/trips" className={styles.footerLink}>Thủ quỹ &amp; VietQR</Link>
              </div>
            </div>

            <div>
              <h4 className={styles.footerColTitle}>Di sản 4 miền</h4>
              <div className={styles.footerLinksList}>
                <Link href="/planner?dest=Hà Nội" className={styles.footerLink}>Hà Nội &amp; Miền Bắc</Link>
                <Link href="/planner?dest=Thừa Thiên Huế" className={styles.footerLink}>Cố đô Huế &amp; Miền Trung</Link>
                <Link href="/planner?dest=Hồ Chí Minh" className={styles.footerLink}>Sài Gòn &amp; Nam Bộ</Link>
                <Link href="/planner?dest=Lâm Đồng" className={styles.footerLink}>Đà Lạt &amp; Tây Nguyên</Link>
              </div>
            </div>

            <div>
              <h4 className={styles.footerColTitle}>Dự án VISTA</h4>
              <div className={styles.footerLinksList}>
                <span className={styles.footerLink}>Đồ án tốt nghiệp 2026</span>
                <span className={styles.footerLink}>Kiến trúc Monolith &amp; Next.js</span>
                <span className={styles.footerLink}>Bảo mật RBAC &amp; Supabase</span>
                <span className={styles.footerLink}>Tích hợp AI Gemini</span>
              </div>
            </div>
          </div>

          <div className={styles.footerBottom}>
            <span>© 2026 VISTA Travel Platform. Bản quyền thuộc về Đội ngũ phát triển VISTA.</span>
            <span>Tự hào lan tỏa vẻ đẹp non nước Việt Nam 🇻🇳</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
