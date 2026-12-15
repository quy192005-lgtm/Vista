'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  Eye,
  Flag,
  Globe,
  Hash,
  Heart,
  House,
  ImagePlus,
  Landmark,
  Lightbulb,
  Lock,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Mountain,
  Pencil,
  PenLine,
  Search,
  Share2,
  Smile,
  Sparkles,
  Star,
  Trash2,
  Users,
  UsersRound,
  Utensils,
  X,
  Link as LinkIcon,
  CalendarDays,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { components } from '@/types/api.generated';
import { CommunityComments } from '@/features/community/CommunityComments';
import { FeelingPicker, PlacePicker, PublicAvatar } from '@/features/community/CommunityTools';
import { feelingText, type FeelingCode, type Place } from '@/features/community/model';
import extras from '@/features/community/communityExtras.module.css';
import styles from './page.module.css';

type ApiPost = components['schemas']['Post'];
type ReactionType = 'LIKE' | 'LOVE' | 'HAHA' | 'WOW' | 'SAD' | 'ANGRY';

const REACTION_LIST: Array<{ type: ReactionType; emoji: string; label: string; color: string }> = [
  { type: 'LIKE', emoji: '👍', label: 'Thích', color: '#0284C7' },
  { type: 'LOVE', emoji: '❤️', label: 'Yêu thích', color: '#E11D48' },
  { type: 'HAHA', emoji: '😂', label: 'Haha', color: '#D97706' },
  { type: 'WOW', emoji: '😮', label: 'Wow', color: '#D97706' },
  { type: 'SAD', emoji: '😢', label: 'Buồn', color: '#D97706' },
  { type: 'ANGRY', emoji: '😡', label: 'Phẫn nộ', color: '#DC2626' },
];

const REACTION_MAP = Object.fromEntries(REACTION_LIST.map((r) => [r.type, r])) as Record<
  ReactionType,
  (typeof REACTION_LIST)[number]
>;

type ReactionSummary = {
  postId: string;
  totalCount: number;
  myReaction?: ReactionType | null;
  counts: Record<string, number>;
  users: Array<{
    userId: string;
    displayName: string;
    avatarUrl?: string | null;
    reactionType: ReactionType;
  }>;
};

type CommunityPost = ApiPost & {
  categorySlug?: string | null;
  categoryName?: string | null;
  visibility?: 'PUBLIC' | 'PRIVATE' | string;
  shareCount?: number;
  likeCount?: number;
  liked?: boolean;
  saved?: boolean;
  myReaction?: ReactionType | null;
  reactionCounts?: Record<string, number>;
};

type PostPageResponse = {
  items: CommunityPost[];
  total: number;
  page: number;
  size: number;
};

type CategorySummary = {
  id: string;
  slug: string;
  name: string;
  iconKey: string;
  description?: string | null;
  postCount: number;
  followerCount: number;
  followed: boolean;
};

type FeaturedDestination = {
  id: string;
  name: string;
  provinceName?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  postCount: number;
  favoriteCount: number;
  favorited: boolean;
};

type CommunityStats = {
  memberCount: number;
  postCount: number;
  recentAuthors: Array<{ id: string; displayName: string; avatarUrl?: string | null }>;
};

type FeaturedProvince = {
  id: string;
  name: string;
  imageUrl?: string | null;
  postCount: number;
};

type CommunityMember = {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
  postCount: number;
};

type Photo = { file: File; preview: string; uploadId?: string };

const base = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8081/api/v1').replace(/\/+$/, '');
const message = (error: unknown) =>
  error instanceof Error ? error.message : 'Không kết nối được máy chủ. Vui lòng thử lại.';
const json = (method: string, value?: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  ...(value !== undefined ? { body: JSON.stringify(value) } : {}),
});
const date = (value: string) => new Date(value).toLocaleString('vi-VN');

function resolvePlaceImage(name?: string | null, provinceName?: string | null, dbUrl?: string | null): string {
  const key = `${name ?? ''} ${provinceName ?? ''}`.toLowerCase();
  if (key.includes('cầu rồng') || key.includes('đà nẵng')) {
    return 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=400&auto=format&fit=crop';
  }
  if (key.includes('chùa cầu') || key.includes('hội an') || key.includes('quảng nam')) {
    return 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?w=400&auto=format&fit=crop';
  }
  if (key.includes('sa pa') || key.includes('tả van') || key.includes('fansipan') || key.includes('lào cai') || key.includes('tú lệ')) {
    return 'https://images.unsplash.com/photo-1570366583862-f91883984fde?w=400&auto=format&fit=crop';
  }
  if (key.includes('hà giang') || key.includes('mã pì lèng')) {
    return 'https://images.unsplash.com/photo-1528127269322-539801943592?w=400&auto=format&fit=crop';
  }
  if (key.includes('huế') || key.includes('hải vân')) {
    return 'https://images.unsplash.com/photo-1555921015-5532091f6026?w=400&auto=format&fit=crop';
  }
  if (key.includes('nha trang') || key.includes('khánh hòa')) {
    return 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&auto=format&fit=crop';
  }
  if (key.includes('đà lạt') || key.includes('lâm đồng')) {
    return 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=400&auto=format&fit=crop';
  }
  if (key.includes('phú quốc') || key.includes('kiên giang')) {
    return 'https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=400&auto=format&fit=crop';
  }
  if (key.includes('hà nội') || key.includes('hoàn kiếm')) {
    return 'https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?w=400&auto=format&fit=crop';
  }
  if (key.includes('hồ chí minh') || key.includes('sài gòn')) {
    return 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=400&auto=format&fit=crop';
  }
  if (dbUrl && (dbUrl.startsWith('http://') || dbUrl.startsWith('https://'))) {
    return dbUrl;
  }
  return 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=400&auto=format&fit=crop';
}

function CategoryIcon({ iconKey, size = 17 }: { iconKey: string; size?: number }) {
  switch (iconKey) {
    case 'camera':
      return <Camera size={size} strokeWidth={1.8} />;
    case 'star':
      return <Star size={size} strokeWidth={1.8} />;
    case 'lightbulb':
      return <Lightbulb size={size} strokeWidth={1.8} />;
    case 'utensils':
      return <Utensils size={size} strokeWidth={1.8} />;
    case 'mountain':
      return <Mountain size={size} strokeWidth={1.8} />;
    case 'landmark':
      return <Landmark size={size} strokeWidth={1.8} />;
    case 'compass':
      return <Compass size={size} strokeWidth={1.8} />;
    case 'map-pin':
      return <MapPin size={size} strokeWidth={1.8} />;
    default:
      return <Hash size={size} strokeWidth={1.8} />;
  }
}

export default function CommunityPage() {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<{ id?: string; displayName?: string; avatarUrl?: string | null } | null>(null);

  // Real data from DB
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [featuredDests, setFeaturedDests] = useState<FeaturedDestination[]>([]);
  const [featuredProvinces, setFeaturedProvinces] = useState<FeaturedProvince[]>([]);
  const [stats, setStats] = useState<CommunityStats | null>(null);

  // Active filters
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>('all');
  const [activeDestination, setActiveDestination] = useState<{ id: string; name: string } | null>(null);
  const [activeProvince, setActiveProvince] = useState<{ id: string; name: string } | null>(null);
  const [savedOnly, setSavedOnly] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllTopics, setShowAllTopics] = useState(false);

  // Composer state
  const [expanded, setExpanded] = useState(false);
  const [categorySlug, setCategorySlug] = useState<string>('khoanh-khac');
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
  const [previewMode, setPreviewMode] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [showPlacePicker, setShowPlacePicker] = useState(false);
  const [showTopicPicker, setShowTopicPicker] = useState(false);
  const [feeling, setFeeling] = useState<FeelingCode | null>(null);
  const [showFeelings, setShowFeelings] = useState(false);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  // Modals & notifications
  const [sharedPost, setSharedPost] = useState<CommunityPost | null>(null);
  const [sharedPostLoading, setSharedPostLoading] = useState(false);
  const [sharedPostError, setSharedPostError] = useState('');
  const [reportingPost, setReportingPost] = useState<CommunityPost | null>(null);
  const [editingPost, setEditingPost] = useState<CommunityPost | null>(null);
  const [deletingPost, setDeletingPost] = useState<CommunityPost | null>(null);
  const [showAllDestsModal, setShowAllDestsModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [reactionsModalPostId, setReactionsModalPostId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const sendLock = useRef(false);
  const postRequest = useRef<{ key: string; clientRequestId: string } | null>(null);
  const loadLock = useRef(false);
  const photoRef = useRef<Photo[]>([]);
  const placeTrigger = useRef<HTMLButtonElement>(null);
  const feelingTrigger = useRef<HTMLButtonElement>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, 320);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadSidebarData = useCallback(async () => {
    try {
      const [cats, dests, provs, st] = await Promise.all([
        apiRequest<CategorySummary[]>('/community/categories').catch(() => []),
        apiRequest<FeaturedDestination[]>('/community/destinations/featured?limit=4').catch(() => []),
        apiRequest<FeaturedProvince[]>('/community/provinces/featured?limit=3').catch(() => []),
        apiRequest<CommunityStats>('/community/stats').catch(() => null),
      ]);
      setCategories(cats);
      setFeaturedDests(dests);
      setFeaturedProvinces(provs);
      if (st) setStats(st);
    } catch {
      // Handled per-call
    }
  }, []);

  const loadFeed = useCallback(
    async (nextPage: number) => {
      if (loadLock.current && nextPage > 0) return;
      loadLock.current = true;
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({
          page: String(nextPage),
          size: '10',
        });
        if (activeCategorySlug && activeCategorySlug !== 'all') {
          params.set('category', activeCategorySlug);
        }
        if (activeDestination) {
          params.set('destinationId', activeDestination.id);
        }
        if (activeProvince) {
          params.set('provinceId', activeProvince.id);
        }
        if (searchQuery) {
          params.set('q', searchQuery);
        }
        if (savedOnly) {
          params.set('savedOnly', 'true');
        }
        const data = await apiRequest<PostPageResponse>(`/posts?${params.toString()}`);
        setPosts((old) =>
          nextPage === 0
            ? data.items
            : [...new Map([...old, ...data.items].map((p) => [p.id, p])).values()]
        );
        setTotal(data.total);
        setPage(nextPage);
      } catch (reason) {
        setError(message(reason));
      } finally {
        loadLock.current = false;
        setLoading(false);
      }
    },
    [activeCategorySlug, activeDestination, activeProvince, searchQuery, savedOnly]
  );

  // Auth session sync
  useEffect(() => {
    const syncSession = () => {
      try {
        const token = localStorage.getItem('vista_token') || localStorage.getItem('vista_access_token');
        const userStr = localStorage.getItem('vista_user');
        if (token) {
          if (userStr) {
            const user = JSON.parse(userStr);
            setUserId(user.id ?? null);
            setUserProfile(user);
          }
          void apiRequest<{ id: string; displayName?: string; avatarUrl?: string }>('/users/me')
            .then((profile) => {
              if (localStorage.getItem('vista_token') || localStorage.getItem('vista_access_token')) {
                setUserId(profile.id ?? null);
                setUserProfile(profile);
              }
            })
            .catch(() => {});
        } else {
          setUserId(null);
          setUserProfile(null);
        }
      } catch {
        setUserId(null);
        setUserProfile(null);
      }
    };
    syncSession();
    const refresh = () => {
      syncSession();
      void loadSidebarData();
      void loadFeed(0);
    };
    window.addEventListener('focus', refresh);
    window.addEventListener('vista-auth-change', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('vista-auth-change', refresh);
    };
  }, [loadFeed, loadSidebarData]);

  // Initial load + filter reload
  useEffect(() => {
    void loadFeed(0);
  }, [loadFeed]);

  useEffect(() => {
    void loadSidebarData();
  }, [loadSidebarData, userId]);

  // URL params: ?postId=... or ?category=... or ?topic=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get('category') || params.get('topic');
    if (catParam) {
      setActiveCategorySlug(catParam);
    }
    const sharedId = params.get('postId');
    if (!sharedId) return;
    let active = true;
    setSharedPostLoading(true);
    setSharedPostError('');
    apiRequest<CommunityPost>(`/posts/${encodeURIComponent(sharedId)}`)
      .then((data) => {
        if (active) setSharedPost(data);
      })
      .catch(() => {
        if (active) setSharedPostError('Bài viết được chia sẻ không tồn tại hoặc đã bị xóa.');
      })
      .finally(() => {
        if (active) setSharedPostLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => () => {
    photoRef.current.forEach((p) => URL.revokeObjectURL(p.preview));
  }, []);

  const updatePhotos = (value: Photo[]) => {
    photoRef.current = value;
    setPhotos(value);
  };

  const removePhoto = (index: number) => {
    const photo = photos[index];
    URL.revokeObjectURL(photo.preview);
    if (photo.uploadId) void apiRequest(`/post-uploads/${photo.uploadId}`, { method: 'DELETE' }).catch(() => {});
    updatePhotos(photos.filter((_, i) => i !== index));
  };

  const handleToggleSavePost = async (post: CommunityPost) => {
    if (!userId) {
      showToast('Vui lòng đăng nhập để lưu bài viết.');
      return;
    }
    const nextSaved = !post.saved;
    const applyLocal = (val: boolean) => {
      setPosts((prev) => {
        if (savedOnly && !val) return prev.filter((p) => p.id !== post.id);
        return prev.map((p) => (p.id === post.id ? { ...p, saved: val } : p));
      });
      if (sharedPost?.id === post.id) {
        setSharedPost((prev) => (prev ? { ...prev, saved: val } : prev));
      }
    };
    applyLocal(nextSaved);
    try {
      await apiRequest(`/posts/${post.id}/save`, { method: nextSaved ? 'PUT' : 'DELETE' });
      showToast(nextSaved ? 'Đã lưu bài viết vào danh sách cá nhân.' : 'Đã bỏ lưu bài viết.');
    } catch (err) {
      applyLocal(!nextSaved);
      showToast(message(err));
    }
  };

  const handleToggleFavoriteDest = async (dest: FeaturedDestination) => {
    if (!userId) {
      showToast('Vui lòng đăng nhập để lưu điểm đến.');
      return;
    }
    const nextFav = !dest.favorited;
    setFeaturedDests((prev) =>
      prev.map((d) =>
        d.id === dest.id
          ? {
              ...d,
              favorited: nextFav,
              favoriteCount: Math.max(0, d.favoriteCount + (nextFav ? 1 : -1)),
            }
          : d
      )
    );
    try {
      await apiRequest(`/users/me/favorites/${dest.id}`, { method: nextFav ? 'PUT' : 'DELETE' });
      showToast(nextFav ? `Đã lưu điểm đến ${dest.name}.` : `Đã bỏ lưu điểm đến ${dest.name}.`);
    } catch (err) {
      setFeaturedDests((prev) =>
        prev.map((d) =>
          d.id === dest.id
            ? {
                ...d,
                favorited: !nextFav,
                favoriteCount: Math.max(0, d.favoriteCount + (nextFav ? -1 : 1)),
              }
            : d
        )
      );
      showToast(message(err));
    }
  };

  const handleToggleFollowCategory = async (cat: CategorySummary) => {
    if (!userId) {
      showToast('Vui lòng đăng nhập để theo dõi chủ đề.');
      return;
    }
    const nextFollowed = !cat.followed;
    setCategories((prev) =>
      prev.map((c) =>
        c.slug === cat.slug
          ? {
              ...c,
              followed: nextFollowed,
              followerCount: Math.max(0, c.followerCount + (nextFollowed ? 1 : -1)),
            }
          : c
      )
    );
    try {
      const res = await apiRequest<{ slug: string; followed: boolean; followerCount: number }>(
        `/community/categories/${encodeURIComponent(cat.slug)}/follow`,
        { method: nextFollowed ? 'PUT' : 'DELETE' }
      );
      setCategories((prev) =>
        prev.map((c) =>
          c.slug === cat.slug
            ? { ...c, followed: res.followed, followerCount: res.followerCount }
            : c
        )
      );
      showToast(nextFollowed ? `Đã theo dõi chủ đề ${cat.name}.` : `Đã bỏ theo dõi chủ đề ${cat.name}.`);
    } catch (err) {
      setCategories((prev) =>
        prev.map((c) =>
          c.slug === cat.slug
            ? {
                ...c,
                followed: !nextFollowed,
                followerCount: Math.max(0, c.followerCount + (nextFollowed ? -1 : 1)),
              }
            : c
        )
      );
      showToast(message(err));
    }
  };

  const publish = async () => {
    const body = text.trim();
    if (!body || sendLock.current) return;
    if (!userId) {
      setSendError('Vui lòng đăng nhập để đăng bài.');
      return;
    }
    sendLock.current = true;
    setSending(true);
    setSendError('');
    try {
      const uploadIds: string[] = [];
      for (const photo of photos) {
        if (photo.uploadId) {
          uploadIds.push(photo.uploadId);
          continue;
        }
        const form = new FormData();
        form.append('file', photo.file);
        const uploaded = await apiRequest<{ id: string }>('/post-uploads', { method: 'POST', body: form });
        photo.uploadId = uploaded.id;
        uploadIds.push(uploaded.id);
      }

      const key = JSON.stringify({
        body,
        destinationId: place?.id ?? null,
        uploadIds,
        feeling,
        categorySlug,
        visibility,
      });
      if (!postRequest.current || postRequest.current.key !== key) {
        postRequest.current = { key, clientRequestId: crypto.randomUUID() };
      }

      const created = await apiRequest<CommunityPost>(
        '/posts',
        json('POST', {
          body,
          destinationId: place?.id ?? null,
          uploadIds,
          feeling,
          categorySlug,
          visibility,
          clientRequestId: postRequest.current.clientRequestId,
        })
      );

      postRequest.current = null;
      photos.forEach((p) => URL.revokeObjectURL(p.preview));
      updatePhotos([]);
      setText('');
      setPlace(null);
      setFeeling(null);
      setVisibility('PUBLIC');
      setPreviewMode(false);
      setShowPlacePicker(false);
      setShowFeelings(false);
      setExpanded(false);

      // Immediately show on feed if filter matches or reset to show new post
      if (savedOnly || (activeCategorySlug !== 'all' && activeCategorySlug !== created.categorySlug)) {
        setSavedOnly(false);
        setActiveCategorySlug('all');
        setActiveDestination(null);
      }
      setPosts((old) => [created, ...old.filter((p) => p.id !== created.id)]);
      setTotal((old) => old + 1);
      void loadSidebarData();
      showToast('Đăng bài thành công! Câu chuyện của bạn đã được chia sẻ.');
    } catch (reason) {
      setSendError(message(reason));
    } finally {
      sendLock.current = false;
      setSending(false);
    }
  };

  const selectCategory = useCallback((slug: string) => {
    setSavedOnly(false);
    setActiveCategorySlug(slug);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (slug === 'all') {
        url.searchParams.delete('category');
        url.searchParams.delete('topic');
      } else {
        url.searchParams.set('category', slug);
        url.searchParams.delete('topic');
      }
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  }, []);

  const rankedTopics = useMemo(
    () =>
      [...categories].sort(
        (a, b) => b.postCount + b.followerCount - (a.postCount + a.followerCount)
      ),
    [categories]
  );

  const visibleSidebarTopics = showAllTopics ? categories : categories.slice(0, 6);
  const selectedCategoryObj = categories.find((c) => c.slug === categorySlug);

  return (
    <div className={styles.pageRoot}>
      <div className={styles.container3Col}>
        {/* ══════════════════════════════════════════════════════════════════
            COLUMN 1: LEFT NAVIGATION SIDEBAR
           ══════════════════════════════════════════════════════════════════ */}
        <aside className={styles.leftSidebar} aria-label="Điều hướng cộng đồng">
          <div className={styles.navSection}>
            <Link href="/" className={styles.navItem}>
              <span className={styles.navIcon}>
                <House size={19} strokeWidth={1.8} />
              </span>
              <span>Trang chủ</span>
            </Link>

            <Link href="/map" className={styles.navItem}>
              <span className={styles.navIcon}>
                <Compass size={19} strokeWidth={1.8} />
              </span>
              <span>Khám phá</span>
            </Link>

            <Link href="/trips" className={styles.navItem}>
              <span className={styles.navIcon}>
                <CalendarDays size={19} strokeWidth={1.8} />
              </span>
              <span>Lịch trình của tôi</span>
            </Link>

            <button
              type="button"
              className={`${styles.navItem} ${!savedOnly && activeCategorySlug === 'all' && !activeDestination ? styles.navItemActive : ''}`}
              onClick={() => {
                setSavedOnly(false);
                setActiveCategorySlug('all');
                setActiveDestination(null);
              }}
            >
              <span className={styles.navIcon}>
                <UsersRound size={19} strokeWidth={1.8} />
              </span>
              <span>Cộng đồng</span>
            </button>

            <button
              type="button"
              className={`${styles.navItem} ${savedOnly ? styles.navItemActive : ''}`}
              onClick={() => {
                if (!userId) {
                  showToast('Vui lòng đăng nhập để xem bài viết đã lưu.');
                  return;
                }
                setSavedOnly((prev) => !prev);
              }}
            >
              <span className={styles.navIcon}>
                <Bookmark size={19} strokeWidth={1.8} />
              </span>
              <span>Bài viết đã lưu</span>
            </button>
          </div>

          <div className={styles.sidebarDivider} />

          <div className={styles.navSection}>
            <h4 className={styles.topicHeading}>Chủ đề bài viết</h4>

            <button
              type="button"
              className={`${styles.topicItem} ${!savedOnly && activeCategorySlug === 'all' ? styles.topicItemActive : ''}`}
              onClick={() => selectCategory('all')}
            >
              <span className={styles.topicIcon}>
                <Hash size={18} strokeWidth={1.8} />
              </span>
              <span>Tất cả bài viết</span>
            </button>

            {visibleSidebarTopics.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                className={`${styles.topicItem} ${!savedOnly && activeCategorySlug === cat.slug ? styles.topicItemActive : ''}`}
                onClick={() => selectCategory(cat.slug)}
              >
                <span className={styles.topicIcon}>
                  <CategoryIcon iconKey={cat.iconKey} size={18} />
                </span>
                <span style={{ flex: 1, textAlign: 'left' }}>{cat.name}</span>
                {cat.postCount > 0 && (
                  <span style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>
                    {cat.postCount}
                  </span>
                )}
              </button>
            ))}

            {categories.length > 6 && (
              <button
                type="button"
                className={styles.seeMoreTopicsBtn}
                onClick={() => setShowAllTopics(!showAllTopics)}
              >
                <span>{showAllTopics ? 'Thu gọn' : 'Xem thêm chủ đề'}</span>
                {showAllTopics ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
            )}
          </div>
        </aside>

        {/* ══════════════════════════════════════════════════════════════════
            COLUMN 2: CENTER COMMUNITY FEED
           ══════════════════════════════════════════════════════════════════ */}
        <main className={styles.feedCenter}>
          {/* Redesigned Community Banner */}
          <div className={styles.communityBannerCard}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1528127269322-539801943592?w=1200&auto=format&fit=crop"
              alt="Cộng đồng du lịch VISTA"
              className={styles.communityBannerBg}
            />
            <div className={styles.communityBannerContent}>
              <div>
                <h1 className={styles.bannerTitle}>Cộng đồng VISTA</h1>
                <p className={styles.bannerSubtitle}>
                  Chia sẻ hành trình, khám phá điểm đến và kết nối cộng đồng du lịch thực tế.
                </p>
              </div>

              <div className={styles.bannerStatsRow}>
                {stats && stats.recentAuthors.length > 0 && (
                  <div
                    className={styles.memberAvatars}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setShowMembersModal(true)}
                    title="Xem danh sách thành viên"
                  >
                    {stats.recentAuthors.slice(0, 3).map((a) => (
                      <PublicAvatar key={a.id} author={a} />
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  className={styles.bannerStatPill}
                  style={{ border: 'none', cursor: 'pointer' }}
                  onClick={() => setShowMembersModal(true)}
                  title="Xem danh sách thành viên"
                >
                  <Users size={14} />
                  {stats ? `${stats.memberCount} thành viên` : 'Thành viên VISTA'}
                </button>
                <span className={styles.bannerStatPill}>
                  {stats ? `${stats.postCount} bài viết` : `${total} bài viết`}
                </span>
                <button
                  type="button"
                  className={styles.bannerWriteBtn}
                  onClick={() => {
                    setExpanded(true);
                    window.scrollTo({ top: 140, behavior: 'smooth' });
                  }}
                >
                  <PenLine size={15} />
                  <span>Viết bài</span>
                </button>
              </div>
            </div>
          </div>

          {/* Mobile quick access bar */}
          <div className={styles.mobileQuickBar}>
            <button
              type="button"
              className={`${styles.filterChip} ${savedOnly ? styles.filterChipActive : ''}`}
              onClick={() => {
                if (!userId) {
                  showToast('Vui lòng đăng nhập để xem bài viết đã lưu.');
                  return;
                }
                setSavedOnly((prev) => !prev);
              }}
            >
              Đã lưu
            </button>
            <button
              type="button"
              className={styles.filterChip}
              onClick={() => setShowAllDestsModal(true)}
            >
              Điểm đến nổi bật
            </button>
          </div>

          {/* Story Composer Card */}
          <section className={styles.composerCard} aria-label="Soạn bài chia sẻ">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: '#0F172A' }}>
                {userProfile?.displayName || (userId ? 'Người dùng VISTA' : 'Đăng nhập để chia sẻ câu chuyện của bạn')}
              </p>
              {expanded && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <select
                    aria-label="Quyền riêng tư"
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as 'PUBLIC' | 'PRIVATE')}
                    className={styles.visibilitySelect}
                    disabled={sending}
                  >
                    <option value="PUBLIC">Công khai</option>
                    <option value="PRIVATE">Chỉ mình tôi</option>
                  </select>
                  <button
                    type="button"
                    className={styles.visibilitySelect}
                    onClick={() => setPreviewMode((p) => !p)}
                  >
                    <Eye size={14} />
                    <span>{previewMode ? 'Chỉnh sửa' : 'Xem trước'}</span>
                  </button>
                </div>
              )}
            </div>

            <div className={styles.composerTopRow}>
              <PublicAvatar author={userProfile} />
              {!expanded ? (
                <div className={styles.composerInputFake} onClick={() => setExpanded(true)}>
                  Bạn vừa khám phá điều gì? Chia sẻ ngay cùng cộng đồng VISTA...
                </div>
              ) : previewMode ? (
                <div className={styles.previewBox} style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <strong style={{ fontSize: 14 }}>{userProfile?.displayName || 'Bạn'}</strong>
                    {feeling && <span style={{ fontSize: 13, color: '#64748B' }}>đang cảm thấy {feelingText(feeling)}</span>}
                    <span style={{ fontSize: 11.5, color: '#0284C7', background: '#E0F2FE', padding: '2px 8px', borderRadius: 999 }}>
                      {visibility === 'PUBLIC' ? 'Công khai' : 'Chỉ mình tôi'}
                    </span>
                  </div>
                  <div className={styles.postBadgesRow}>
                    {selectedCategoryObj && (
                      <span className={styles.postCategoryBadge}>
                        <CategoryIcon iconKey={selectedCategoryObj.iconKey} size={12} />
                        {selectedCategoryObj.name}
                      </span>
                    )}
                    {place && (
                      <span className={styles.postPlaceBadge}>
                        <MapPin size={12} />
                        {place.name}
                      </span>
                    )}
                  </div>
                  <p style={{ margin: '6px 0', whiteSpace: 'pre-wrap', fontSize: 14, color: '#1E293B' }}>
                    {text.trim() || '(Chưa nhập nội dung bài viết)'}
                  </p>
                  {photos.length > 0 && (
                    <div className={`${styles.mediaGrid} ${photos.length === 1 ? styles.mediaGrid1 : styles.mediaGrid2}`}>
                      {photos.map((p, i) => (
                        <div key={p.preview} className={styles.mediaTile}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.preview} alt={`Xem trước ${i + 1}`} className={styles.mediaTileImg} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ flex: 1 }}>
                  {/* Synced Category Selector */}
                  <div className={styles.categoryPillsRow}>
                    {categories.map((cat) => (
                      <button
                        key={cat.slug}
                        type="button"
                        className={`${styles.categoryPill} ${categorySlug === cat.slug ? styles.categoryPillActive : ''}`}
                        onClick={() => setCategorySlug(cat.slug)}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>

                  <textarea
                    className={styles.composerTextarea}
                    placeholder="Chia sẻ trải nghiệm, mẹo nhỏ hoặc cảm xúc của bạn..."
                    value={text}
                    maxLength={4000}
                    disabled={sending}
                    onChange={(e) => {
                      setText(e.target.value);
                      e.currentTarget.style.height = 'auto';
                      e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`;
                    }}
                    autoFocus
                  />

                  {photos.length > 0 && (
                    <div className={styles.photoFilmstrip}>
                      {photos.map((p, i) => (
                        <div key={p.preview} className={styles.photoFrame}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.preview} alt={`Ảnh ${i + 1}`} />
                          <button
                            type="button"
                            className={styles.photoRemoveBtn}
                            onClick={() => removePhoto(i)}
                            title="Xóa ảnh này"
                          >
                            <X size={13} strokeWidth={2.5} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {feeling && (
              <span className={extras.chip}>
                <button type="button" disabled={sending} onClick={() => { setShowPlacePicker(false); setShowFeelings(true); }}>
                  {feelingText(feeling)}
                </button>
                <button type="button" aria-label="Bỏ cảm xúc" disabled={sending} onClick={() => setFeeling(null)}>×</button>
              </span>
            )}
            {place && (
              <span className={extras.chip}>
                <button type="button" disabled={sending} onClick={() => { setShowFeelings(false); setShowPlacePicker(true); }}>
                  📍 {place.name}
                </button>
                <button type="button" aria-label="Bỏ địa điểm" disabled={sending} onClick={() => setPlace(null)}>×</button>
              </span>
            )}
            {showFeelings && (
              <FeelingPicker
                value={feeling}
                onChange={setFeeling}
                onClose={() => {
                  setShowFeelings(false);
                  feelingTrigger.current?.focus();
                }}
              />
            )}
            {showPlacePicker && (
              <PlacePicker
                value={place?.id}
                onSelect={setPlace}
                onClose={() => {
                  setShowPlacePicker(false);
                  placeTrigger.current?.focus();
                }}
              />
            )}

            <div className={styles.composerBottomBar}>
              <div className={styles.composerToolsLeft}>
                <label className={styles.toolButton} style={{ cursor: 'pointer' }}>
                  <ImagePlus size={17} strokeWidth={1.8} className={styles.toolIcon} />
                  <span>Thêm ảnh ({photos.length}/8)</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    multiple
                    style={{ display: 'none' }}
                    disabled={sending || photos.length >= 8}
                    onChange={(e) => {
                      setExpanded(true);
                      const files = [...(e.target.files ?? [])];
                      e.target.value = '';
                      if (
                        photos.length + files.length > 8 ||
                        files.some((f) => !['image/jpeg', 'image/png'].includes(f.type) || f.size > 5242880)
                      ) {
                        setSendError('Chọn tối đa 8 ảnh định dạng JPEG/PNG, mỗi ảnh ≤ 5 MiB.');
                        return;
                      }
                      updatePhotos([
                        ...photos,
                        ...files.map((file) => ({ file, preview: URL.createObjectURL(file) })),
                      ]);
                    }}
                  />
                </label>

                <button
                  type="button"
                  ref={placeTrigger}
                  disabled={sending}
                  className={styles.toolButton}
                  onClick={() => {
                    setExpanded(true);
                    setShowFeelings(false);
                    setShowPlacePicker(true);
                  }}
                >
                  <MapPin size={17} strokeWidth={1.8} className={styles.toolIcon} />
                  <span>{place ? place.name : 'Gắn địa điểm'}</span>
                </button>

                <button
                  type="button"
                  ref={feelingTrigger}
                  disabled={sending}
                  className={styles.toolButton}
                  onClick={() => {
                    setExpanded(true);
                    setShowPlacePicker(false);
                    setShowFeelings(true);
                  }}
                >
                  <Smile size={17} strokeWidth={1.8} className={styles.toolIcon} />
                  <span>{feeling ? feelingText(feeling) : 'Cảm xúc'}</span>
                </button>
              </div>

              <div className={styles.composerActionRight}>
                {expanded && (
                  <button
                    type="button"
                    className={styles.btnCancelComposer}
                    disabled={sending}
                    onClick={() => {
                      setExpanded(false);
                      setPreviewMode(false);
                    }}
                  >
                    Hủy
                  </button>
                )}
                <button
                  type="button"
                  className={styles.btnShareSubmit}
                  disabled={sending || !text.trim()}
                  onClick={() => void publish()}
                >
                  {sending ? 'Đang chia sẻ…' : 'Chia sẻ ngay'}
                </button>
              </div>
            </div>
            {sendError && (
              <p role="alert" style={{ color: '#E11D48', fontSize: 13, margin: '8px 0 0' }}>
                {sendError}
              </p>
            )}
          </section>

          {/* Search Bar */}
          <div className={styles.searchBarRow}>
            <div className={styles.searchInputWrap}>
              <Search size={16} className={styles.searchIcon} />
              <input
                type="search"
                className={styles.searchInput}
                placeholder="Tìm kiếm bài viết theo nội dung hoặc địa điểm..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              {searchInput && (
                <button
                  type="button"
                  className={styles.searchClearBtn}
                  onClick={() => setSearchInput('')}
                  aria-label="Xóa tìm kiếm"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Active filter indicator */}
          {(activeDestination || activeProvince || savedOnly) && (
            <div className={styles.activeFilterBanner}>
              <span>
                {savedOnly ? 'Đang xem: Bài viết đã lưu' : ''}
                {savedOnly && (activeDestination || activeProvince) ? ' • ' : ''}
                {activeProvince ? `Tỉnh/thành: ${activeProvince.name}` : ''}
                {activeProvince && activeDestination ? ' • ' : ''}
                {activeDestination ? `Địa điểm: ${activeDestination.name}` : ''}
              </span>
              <button
                type="button"
                className={styles.clearFilterBtn}
                onClick={() => {
                  setSavedOnly(false);
                  setActiveDestination(null);
                  setActiveProvince(null);
                }}
              >
                Bỏ lọc
              </button>
            </div>
          )}

          {/* Shared Post Highlight (when opened via ?postId=...) */}
          {(sharedPostLoading || sharedPostError || sharedPost) && (
            <div
              style={{
                background: '#F0F9FF',
                border: '1.5px solid #38BDF8',
                borderRadius: 16,
                padding: 14,
                marginBottom: 18,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: 13.5, fontWeight: 700, color: '#0369A1' }}>
                  Bài viết được chia sẻ
                </span>
                <button
                  type="button"
                  className={styles.clearFilterBtn}
                  onClick={() => {
                    setSharedPost(null);
                    setSharedPostError('');
                    const url = new URL(window.location.href);
                    url.searchParams.delete('postId');
                    window.history.replaceState({}, '', url.pathname + url.search);
                  }}
                >
                  Xem tất cả bài viết
                </button>
              </div>
              {sharedPostLoading && <p style={{ fontSize: 13.5, color: '#0369A1', margin: 0 }}>Đang tải bài viết được chia sẻ…</p>}
              {sharedPostError && <p style={{ fontSize: 13.5, color: '#E11D48', margin: 0 }}>{sharedPostError}</p>}
              {sharedPost && (
                <LivePostCard
                  key={`shared-${sharedPost.id}:${userId ?? 'guest'}`}
                  post={sharedPost}
                  userId={userId}
                  viewer={userProfile}
                  onToggleSave={() => void handleToggleSavePost(sharedPost)}
                  onFilterCategory={(slug) => selectCategory(slug)}
                  onFilterDestination={(id, name) => setActiveDestination({ id, name })}
                  onEdit={() => setEditingPost(sharedPost)}
                  onReport={() => setReportingPost(sharedPost)}
                  onShareUpdated={(count) =>
                    setSharedPost((prev) => (prev ? { ...prev, shareCount: count } : prev))
                  }
                  onOpenReactions={() => setReactionsModalPostId(sharedPost.id)}
                  onToast={showToast}
                  onDeleteRequest={() => setDeletingPost(sharedPost)}
                />
              )}
            </div>
          )}

          {/* Posts Feed List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {error && (
              <div className={styles.emptyStateCard} role="alert">
                <p style={{ margin: '0 0 10px', color: '#E11D48', fontWeight: 600 }}>{error}</p>
                <button type="button" className={styles.btnShareSubmit} onClick={() => void loadFeed(0)}>
                  Thử tải lại bảng tin
                </button>
              </div>
            )}

            {loading && posts.length === 0 && (
              <>
                <PostSkeleton />
                <PostSkeleton />
              </>
            )}

            {!loading && !error && posts.length === 0 && (
              <div className={styles.emptyStateCard}>
                <Compass size={32} color="#0284C7" style={{ marginBottom: 8 }} />
                <p style={{ margin: '0 0 6px', fontWeight: 700, color: '#0F172A' }}>
                  {savedOnly
                    ? 'Bạn chưa lưu bài viết nào'
                    : 'Không tìm thấy bài viết phù hợp'}
                </p>
                <p style={{ margin: 0, fontSize: 13.5 }}>
                  {savedOnly
                    ? 'Nhấn nút Lưu trên bài viết để xem lại câu chuyện bạn yêu thích tại đây.'
                    : 'Hãy thử đổi từ khóa tìm kiếm, chọn chủ đề khác hoặc viết bài chia sẻ đầu tiên!'}
                </p>
              </div>
            )}

            {posts.map((post) => (
              <LivePostCard
                key={`${post.id}:${userId ?? 'guest'}`}
                post={post}
                userId={userId}
                viewer={userProfile}
                onToggleSave={() => void handleToggleSavePost(post)}
                onFilterCategory={(slug) => selectCategory(slug)}
                onFilterDestination={(id, name) => setActiveDestination({ id, name })}
                onEdit={() => setEditingPost(post)}
                onReport={() => setReportingPost(post)}
                onShareUpdated={(count) =>
                  setPosts((prev) =>
                    prev.map((p) => (p.id === post.id ? { ...p, shareCount: count } : p))
                  )
                }
                onOpenReactions={() => setReactionsModalPostId(post.id)}
                onToast={showToast}
                onDeleteRequest={() => setDeletingPost(post)}
              />
            ))}

            {loading && posts.length > 0 && (
              <p style={{ textAlign: 'center', color: '#64748B', padding: '16px 0', fontSize: 13.5 }}>
                Đang tải thêm những câu chuyện tiếp theo…
              </p>
            )}

            {posts.length < total && !loading && (
              <button
                type="button"
                className={styles.btnShareSubmit}
                style={{ width: '100%', margin: '10px 0 20px', background: '#F1F5F9', color: '#0284C7' }}
                onClick={() => void loadFeed(page + 1)}
              >
                Xem thêm câu chuyện khác
              </button>
            )}
          </div>
        </main>

        {/* ══════════════════════════════════════════════════════════════════
            COLUMN 3: RIGHT SIDEBAR (REAL DESTINATIONS & TOPICS)
           ══════════════════════════════════════════════════════════════════ */}
        <aside className={styles.rightSidebar} aria-label="Khám phá điểm đến & chủ đề">
          {/* Card 1: Điểm đến đang nổi bật */}
          <div className={styles.sidebarCardBlock}>
            <div className={styles.sidebarCardTop}>
              <h3 className={styles.sidebarSectionTitle}>Điểm đến đang nổi bật</h3>
              <button
                type="button"
                className={styles.seeAllLink}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                onClick={() => setShowAllDestsModal(true)}
              >
                Xem tất cả ›
              </button>
            </div>

            {/* Group 1: Tỉnh thành nổi bật */}
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0284C7', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
              <MapPin size={13} />
              <span>Tỉnh thành nổi bật</span>
            </div>
            {featuredProvinces.length === 0 ? (
              <p style={{ fontSize: 12.5, color: '#64748B', margin: '0 0 14px' }}>
                Chưa có thống kê tỉnh/thành.
              </p>
            ) : (
              <div className={styles.destinationList} style={{ marginBottom: 18 }}>
                {featuredProvinces.map((prov, idx) => (
                  <div
                    key={prov.id}
                    className={styles.destinationRowItem}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      setSavedOnly(false);
                      setActiveDestination(null);
                      setActiveProvince({ id: prov.id, name: prov.name });
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    <span className={styles.topicRankIndex}>{idx + 1}</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolvePlaceImage(prov.name, prov.name, prov.imageUrl)}
                      alt={prov.name}
                      loading="lazy"
                      className={styles.destinationThumbImg}
                    />
                    <div className={styles.destinationDetails}>
                      <h4 className={styles.destinationNameTitle}>{prov.name}</h4>
                      <div className={styles.destinationPostCountLabel}>{prov.postCount} bài viết</div>
                    </div>
                    <ChevronRight size={15} color="#94A3B8" />
                  </div>
                ))}
              </div>
            )}

            {/* Group 2: Địa điểm được gắn thẻ nhiều nhất */}
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0284C7', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Star size={13} />
              <span>Địa điểm được gắn thẻ nhiều nhất</span>
            </div>
            {featuredDests.length === 0 ? (
              <p style={{ fontSize: 13, color: '#64748B', margin: 0 }}>
                Chưa có điểm đến nào được công bố.
              </p>
            ) : (
              <div className={styles.destinationList}>
                {featuredDests.map((dest) => (
                  <div key={dest.id} className={styles.destinationRowItem}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolvePlaceImage(dest.name, dest.provinceName, dest.imageUrl)}
                      alt={dest.name}
                      loading="lazy"
                      className={styles.destinationThumbImg}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        setSavedOnly(false);
                        setActiveDestination({ id: dest.id, name: dest.name });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                    <div
                      className={styles.destinationDetails}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        setSavedOnly(false);
                        setActiveDestination({ id: dest.id, name: dest.name });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      <h4 className={styles.destinationNameTitle}>{dest.name}</h4>
                      <p className={styles.destinationShortDesc}>
                        {dest.provinceName ? `${dest.provinceName} • ` : ''}
                        {dest.description || 'Khám phá trải nghiệm du lịch nổi bật'}
                      </p>
                      <div className={styles.destinationPostCountLabel}>
                        {dest.postCount} bài viết • {dest.favoriteCount} quan tâm
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`${styles.destSaveBookmarkBtn} ${dest.favorited ? styles.destSaveBookmarkBtnActive : ''}`}
                      onClick={() => void handleToggleFavoriteDest(dest)}
                      title={dest.favorited ? 'Đã lưu điểm đến' : 'Lưu điểm đến'}
                    >
                      <Bookmark size={16} strokeWidth={1.8} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Modals */}
      {reportingPost && (
        <ReportDialogModal
          post={reportingPost}
          onClose={() => setReportingPost(null)}
          onSuccess={() => {
            setReportingPost(null);
            showToast('Đã gửi báo cáo vi phạm tới ban kiểm duyệt VISTA.');
          }}
        />
      )}

      {editingPost && (
        <EditPostModal
          post={editingPost}
          categories={categories}
          onClose={() => setEditingPost(null)}
          onSaved={(updated) => {
            setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
            if (sharedPost?.id === updated.id) setSharedPost(updated);
            setEditingPost(null);
            void loadSidebarData();
            showToast('Đã cập nhật bài viết.');
          }}
        />
      )}

      {deletingPost && (
        <DeleteConfirmModal
          onClose={() => setDeletingPost(null)}
          onConfirm={async () => {
            const target = deletingPost;
            await apiRequest(`/posts/${target.id}`, { method: 'DELETE' });
            setPosts((old) => old.filter((p) => p.id !== target.id));
            setTotal((old) => Math.max(0, old - 1));
            if (sharedPost?.id === target.id) setSharedPost(null);
            setDeletingPost(null);
            void loadSidebarData();
            showToast('Đã xóa bài viết.');
          }}
        />
      )}

      {showAllDestsModal && (
        <AllDestinationsModal
          userId={userId}
          onClose={() => setShowAllDestsModal(false)}
          onSelectDestination={(dest) => {
            setSavedOnly(false);
            setActiveDestination({ id: dest.id, name: dest.name });
            setShowAllDestsModal(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onToggleFavorite={(dest) => void handleToggleFavoriteDest(dest)}
        />
      )}

      {reactionsModalPostId && (
        <ReactionsModal
          postId={reactionsModalPostId}
          onClose={() => setReactionsModalPostId(null)}
        />
      )}

      {showMembersModal && (
        <MembersModal onClose={() => setShowMembersModal(false)} />
      )}

      {toastMessage && (
        <div className={styles.toastPill}>
          <Sparkles size={16} color="#38BDF8" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

function PostSkeleton() {
  return (
    <div className={styles.skeletonCard} aria-hidden="true">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div className={styles.skeletonLine} style={{ width: 42, height: 42, borderRadius: '50%' }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className={styles.skeletonLine} style={{ width: '40%' }} />
          <div className={styles.skeletonLine} style={{ width: '25%', height: 11 }} />
        </div>
      </div>
      <div className={styles.skeletonLine} style={{ width: '92%' }} />
      <div className={styles.skeletonLine} style={{ width: '74%' }} />
      <div className={styles.skeletonImg} />
    </div>
  );
}

function PostDropdownMenu({
  onCopy,
  onEdit,
  onReport,
  onDelete,
}: {
  onCopy: () => void;
  onEdit?: () => void;
  onReport?: () => void;
  onDelete?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div className={styles.moreMenuWrap} ref={menuRef}>
      <button
        type="button"
        className={styles.moreMenuBtn}
        onClick={() => setOpen(!open)}
        title="Tùy chọn bài viết"
      >
        <MoreHorizontal size={18} />
      </button>

      {open && (
        <div className={styles.dropdownBox}>
          <button
            type="button"
            className={styles.dropdownItem}
            onClick={() => {
              setOpen(false);
              onCopy();
            }}
          >
            <LinkIcon size={15} strokeWidth={1.8} />
            <span>Sao chép liên kết</span>
          </button>

          {onEdit && (
            <button
              type="button"
              className={styles.dropdownItem}
              onClick={() => {
                setOpen(false);
                onEdit();
              }}
            >
              <Pencil size={15} strokeWidth={1.8} />
              <span>Chỉnh sửa bài viết</span>
            </button>
          )}

          {onReport && (
            <button
              type="button"
              className={`${styles.dropdownItem} ${styles.dropdownItemDanger}`}
              onClick={() => {
                setOpen(false);
                onReport();
              }}
            >
              <Flag size={15} strokeWidth={1.8} />
              <span>Báo cáo vi phạm</span>
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              className={`${styles.dropdownItem} ${styles.dropdownItemDanger}`}
              onClick={() => {
                setOpen(false);
                onDelete();
              }}
            >
              <Trash2 size={15} strokeWidth={1.8} />
              <span>Xóa bài viết</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function LivePostCard({
  post,
  userId,
  viewer,
  onToggleSave,
  onFilterCategory,
  onFilterDestination,
  onEdit,
  onReport,
  onShareUpdated,
  onOpenReactions,
  onToast,
  onDeleteRequest,
}: {
  post: CommunityPost;
  userId: string | null;
  viewer: { displayName?: string; avatarUrl?: string | null } | null;
  onToggleSave: () => void;
  onFilterCategory: (slug: string) => void;
  onFilterDestination: (id: string, name: string) => void;
  onEdit: () => void;
  onReport: () => void;
  onShareUpdated: (shareCount: number) => void;
  onOpenReactions: () => void;
  onToast: (msg: string) => void;
  onDeleteRequest: () => void;
}) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentCount, setCommentCount] = useState(post.commentCount);
  useEffect(() => {
    queueMicrotask(() => setCommentCount(post.commentCount));
  }, [post.commentCount]);

  const [myReaction, setMyReaction] = useState<ReactionType | null>(
    post.myReaction ?? (post.liked ? 'LIKE' : null)
  );
  const [likeCount, setLikeCount] = useState<number>(post.likeCount ?? 0);
  const [reactionCounts, setReactionCounts] = useState<Record<string, number>>(
    post.reactionCounts ?? {}
  );
  const [showReactionPopup, setShowReactionPopup] = useState(false);
  const reactionHoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMyReaction(post.myReaction ?? (post.liked ? 'LIKE' : null));
    setLikeCount(post.likeCount ?? 0);
    setReactionCounts(post.reactionCounts ?? {});
  }, [post.myReaction, post.liked, post.likeCount, post.reactionCounts]);

  const [liking, setLiking] = useState(false);
  const [likeError, setLikeError] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const likeLock = useRef(false);

  const sendReaction = async (targetType: ReactionType | null) => {
    if (!userId) {
      onToast('Vui lòng đăng nhập để thả cảm xúc.');
      return;
    }
    if (likeLock.current) return;
    likeLock.current = true;
    setLiking(true);
    setLikeError('');
    setShowReactionPopup(false);

    const prevReaction = myReaction;
    const prevCount = likeCount;
    const prevCounts = { ...reactionCounts };

    // Optimistic update
    const nextCounts = { ...reactionCounts };
    if (prevReaction) {
      nextCounts[prevReaction] = Math.max(0, (nextCounts[prevReaction] ?? 1) - 1);
      if (nextCounts[prevReaction] === 0) delete nextCounts[prevReaction];
    }
    if (targetType) {
      nextCounts[targetType] = (nextCounts[targetType] ?? 0) + 1;
    }
    setMyReaction(targetType);
    setReactionCounts(nextCounts);
    setLikeCount(
      Math.max(0, prevCount + (targetType && !prevReaction ? 1 : !targetType && prevReaction ? -1 : 0))
    );

    try {
      const state = await apiRequest<components['schemas']['PostLike']>(`/posts/${post.id}/like`, {
        method: targetType ? 'PUT' : 'DELETE',
        ...(targetType
          ? {
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ reactionType: targetType }),
            }
          : {}),
      });
      setLikeCount(state.likeCount);
      setMyReaction(state.liked ? (targetType ?? 'LIKE') : null);
    } catch (reason) {
      setMyReaction(prevReaction);
      setLikeCount(prevCount);
      setReactionCounts(prevCounts);
      setLikeError(message(reason));
    } finally {
      likeLock.current = false;
      setLiking(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/community?postId=${post.id}`;
    try {
      await navigator.clipboard?.writeText(shareUrl);
    } catch {
      // Clipboard fallback ignored
    }
    try {
      const res = await apiRequest<{ postId: string; shareCount: number }>(`/posts/${post.id}/share`, {
        method: 'POST',
      });
      onShareUpdated(res.shareCount);
    } catch {
      // Non-blocking
    }
    onToast('Đã sao chép liên kết bài viết!');
  };

  const isOwner = !!userId && post.author.id.toLowerCase() === userId.toLowerCase();
  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/community?postId=${post.id}`
      : `/community?postId=${post.id}`;

  const mediaGridClass =
    post.media.length === 1
      ? styles.mediaGrid1
      : post.media.length === 2
        ? styles.mediaGrid2
        : post.media.length === 3
          ? styles.mediaGrid3
          : styles.mediaGrid4;

  return (
    <article className={styles.storyPostCard}>
      <header className={styles.postHeaderRow}>
        <div className={styles.authorContainer}>
          <PublicAvatar author={post.author} />
          <div className={styles.authorMetaCol}>
            <div className={`${styles.authorTopLine} ${extras.authorLine}`}>
              <span className={styles.authorDisplayName}>{post.author.displayName}</span>
              {feelingText(post.feeling) && (
                <span className={extras.muted}>đang cảm thấy {feelingText(post.feeling)}</span>
              )}
            </div>
            <div className={styles.postSubMeta}>
              <span>{date(post.createdAt)}</span>
              <span>•</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                {post.visibility === 'PRIVATE' ? <Lock size={12} /> : <Globe size={12} />}
                <span>{post.visibility === 'PRIVATE' ? 'Chỉ mình tôi' : 'Công khai'}</span>
              </span>
            </div>
          </div>
        </div>

        <PostDropdownMenu
          onCopy={() => {
            void navigator.clipboard?.writeText(shareUrl);
            onToast('Đã sao chép liên kết bài viết!');
          }}
          onEdit={isOwner ? onEdit : undefined}
          onReport={!isOwner ? onReport : undefined}
          onDelete={isOwner ? onDeleteRequest : undefined}
        />
      </header>

      {(post.categoryName || post.destination) && (
        <div className={styles.postBadgesRow}>
          {post.categorySlug && post.categoryName && (
            <button
              type="button"
              className={styles.postCategoryBadge}
              onClick={() => onFilterCategory(post.categorySlug!)}
            >
              <Hash size={12} />
              <span>{post.categoryName}</span>
            </button>
          )}
          {post.destination && (
            <button
              type="button"
              className={styles.postPlaceBadge}
              onClick={() => onFilterDestination(post.destination!.id, post.destination!.name)}
            >
              <MapPin size={12} />
              <span>
                {post.destination.name}
                {post.destination.area ? `, ${post.destination.area}` : ''}
              </span>
            </button>
          )}
        </div>
      )}

      <p className={styles.postBodyContent}>{post.body}</p>

      {post.media.length > 0 && (
        <div className={`${styles.mediaGrid} ${mediaGridClass}`}>
          {post.media.slice(0, 4).map((m, idx) => {
            const extraCount = post.media.length - 4;
            const showMoreOverlay = idx === 3 && extraCount > 0;
            return (
              <div
                key={m.id}
                className={styles.mediaTile}
                style={{ cursor: 'pointer' }}
                onClick={() => setLightboxIndex(idx)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.path.startsWith('http') ? m.path : `${base}${m.path}`}
                  alt={`Ảnh bài viết ${idx + 1}`}
                  loading="lazy"
                  className={styles.mediaTileImg}
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
                {showMoreOverlay && (
                  <div className={styles.mediaMoreOverlay}>+{extraCount}</div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {lightboxIndex !== null && (
        <ImageLightboxModal
          media={post.media}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}

      {/* Reaction & Stats Summary Row */}
      {(likeCount > 0 || commentCount > 0 || (post.shareCount ?? 0) > 0) && (
        <div className={styles.reactionSummaryRow}>
          <div>
            {likeCount > 0 && (
              <button
                type="button"
                className={styles.reactionSummaryBtn}
                onClick={onOpenReactions}
                title="Xem chi tiết cảm xúc"
              >
                <span className={styles.reactionEmojiStack}>
                  {Object.entries(reactionCounts)
                    .filter(([, cnt]) => cnt > 0)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 3)
                    .map(([type]) => (
                      <span key={type} className={styles.reactionEmojiChip}>
                        {REACTION_MAP[type as ReactionType]?.emoji ?? '👍'}
                      </span>
                    ))}
                  {Object.keys(reactionCounts).length === 0 && (
                    <span className={styles.reactionEmojiChip}>👍</span>
                  )}
                </span>
                <span>{likeCount}</span>
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            {commentCount > 0 && <span>{commentCount} bình luận</span>}
            {(post.shareCount ?? 0) > 0 && <span>{post.shareCount} chia sẻ</span>}
          </div>
        </div>
      )}

      <footer className={styles.interactionDockRow}>
        <div
          className={styles.reactionDockWrap}
          onMouseEnter={() => {
            if (reactionHoverTimer.current) clearTimeout(reactionHoverTimer.current);
            setShowReactionPopup(true);
          }}
          onMouseLeave={() => {
            reactionHoverTimer.current = setTimeout(() => setShowReactionPopup(false), 220);
          }}
        >
          {showReactionPopup && (
            <div className={styles.reactionPopup} role="menu" aria-label="Chọn cảm xúc">
              {REACTION_LIST.map((r) => (
                <button
                  key={r.type}
                  type="button"
                  className={styles.reactionOptionBtn}
                  title={r.label}
                  onClick={() => void sendReaction(r.type)}
                >
                  {r.emoji}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            className={`${styles.dockActionBtn} ${myReaction ? styles.dockBtnLiked : ''}`}
            style={myReaction ? { color: REACTION_MAP[myReaction]?.color ?? '#0284C7' } : undefined}
            aria-pressed={Boolean(myReaction)}
            disabled={liking}
            onClick={() => void sendReaction(myReaction ? null : 'LIKE')}
          >
            {myReaction ? (
              <span style={{ fontSize: 16, lineHeight: 1 }}>{REACTION_MAP[myReaction]?.emoji}</span>
            ) : (
              <Heart size={18} strokeWidth={1.8} />
            )}
            <span>{myReaction ? REACTION_MAP[myReaction]?.label : 'Thích'}</span>
          </button>
        </div>

        <button
          type="button"
          className={styles.dockActionBtn}
          onClick={() => setCommentsOpen(!commentsOpen)}
        >
          <MessageCircle size={18} strokeWidth={1.8} />
          <span>{commentCount} bình luận</span>
        </button>

        <button type="button" className={styles.dockActionBtn} onClick={() => void handleShare()}>
          <Share2 size={18} strokeWidth={1.8} />
          <span>Chia sẻ{post.shareCount ? ` (${post.shareCount})` : ''}</span>
        </button>

        <button
          type="button"
          className={`${styles.dockActionBtn} ${post.saved ? styles.dockBtnSaved : ''}`}
          onClick={onToggleSave}
        >
          <Bookmark size={18} strokeWidth={1.8} />
          <span>{post.saved ? 'Đã lưu' : 'Lưu'}</span>
        </button>
      </footer>

      {likeError && (
        <div role="alert" style={{ color: '#E11D48', fontSize: 12.5, marginTop: 6 }}>
          {likeError}
        </div>
      )}

      {commentsOpen && (
        <CommunityComments
          postId={post.id}
          userId={userId}
          viewer={viewer}
          onCountChange={setCommentCount}
        />
      )}
    </article>
  );
}

function EditPostModal({
  post,
  categories,
  onClose,
  onSaved,
}: {
  post: CommunityPost;
  categories: CategorySummary[];
  onClose: () => void;
  onSaved: (updated: CommunityPost) => void;
}) {
  const [body, setBody] = useState(post.body);
  const [categorySlug, setCategorySlug] = useState(post.categorySlug || '');
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>(
    post.visibility === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC'
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) {
      setError('Nội dung bài viết không được để trống.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const updated = await apiRequest<CommunityPost>(
        `/posts/${post.id}`,
        json('PATCH', {
          body: body.trim(),
          version: post.version,
          categorySlug: categorySlug || null,
          visibility,
        })
      );
      onSaved(updated);
    } catch (err) {
      setError(message(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div className={styles.modalContentCard} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 className={styles.modalTitleText}>
            <Pencil size={17} color="#0284C7" />
            <span>Chỉnh sửa bài viết</span>
          </h3>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave}>
          <div className={styles.categoryPillsRow}>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                className={`${styles.categoryPill} ${categorySlug === cat.slug ? styles.categoryPillActive : ''}`}
                onClick={() => setCategorySlug(cat.slug)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div style={{ marginBottom: 10 }}>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as 'PUBLIC' | 'PRIVATE')}
              className={styles.visibilitySelect}
            >
              <option value="PUBLIC">Công khai</option>
              <option value="PRIVATE">Chỉ mình tôi</option>
            </select>
          </div>

          <textarea
            className={styles.composerTextarea}
            value={body}
            maxLength={4000}
            onChange={(e) => setBody(e.target.value)}
            rows={5}
          />

          {error && <p style={{ color: '#E11D48', fontSize: 13, marginTop: 8 }}>{error}</p>}

          <div className={styles.modalActionsRow}>
            <button type="button" className={styles.btnCancelModal} onClick={onClose} disabled={saving}>
              Hủy
            </button>
            <button type="submit" className={styles.btnShareSubmit} disabled={saving}>
              {saving ? 'Đang lưu…' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteConfirmModal({
  onClose,
  onConfirm,
}: {
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setDeleting(true);
    setError('');
    try {
      await onConfirm();
    } catch (err) {
      setError(message(err));
      setDeleting(false);
    }
  };

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div className={styles.modalContentCard} onClick={(e) => e.stopPropagation()}>
        <h3 className={styles.modalTitleText}>
          <Trash2 size={18} color="#E11D48" />
          <span>Xác nhận xóa bài viết</span>
        </h3>
        <p style={{ fontSize: 13.5, color: '#64748B', lineHeight: 1.5, margin: '8px 0 14px' }}>
          Bài viết này và các bình luận liên quan sẽ bị xóa khỏi bảng tin. Bạn có chắc muốn tiếp tục?
        </p>
        {error && <p style={{ color: '#E11D48', fontSize: 13 }}>{error}</p>}
        <div className={styles.modalActionsRow}>
          <button type="button" className={styles.btnCancelModal} disabled={deleting} onClick={onClose}>
            Hủy bỏ
          </button>
          <button type="button" className={styles.btnSubmitReport} disabled={deleting} onClick={() => void handleConfirm()}>
            {deleting ? 'Đang xóa…' : 'Xóa bài viết'}
          </button>
        </div>
      </div>
    </div>
  );
}

function AllDestinationsModal({
  userId,
  onClose,
  onSelectDestination,
  onToggleFavorite,
}: {
  userId: string | null;
  onClose: () => void;
  onSelectDestination: (dest: FeaturedDestination) => void;
  onToggleFavorite: (dest: FeaturedDestination) => void;
}) {
  const [q, setQ] = useState('');
  const [items, setItems] = useState<FeaturedDestination[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = setTimeout(() => {
      apiRequest<FeaturedDestination[]>(
        `/community/destinations/featured?limit=50${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ''}`
      )
        .then((res) => {
          if (active) setItems(res);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [q, userId]);

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div className={styles.modalContentCard} style={{ maxWidth: 560, maxHeight: '82vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 className={styles.modalTitleText}>
            <MapPin size={18} color="#0284C7" />
            <span>Tất cả điểm đến nổi bật</span>
          </h3>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}>
            <X size={18} />
          </button>
        </div>

        <div className={styles.searchInputWrap} style={{ marginBottom: 14 }}>
          <Search size={15} className={styles.searchIcon} />
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Tìm địa điểm hoặc tỉnh thành..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        {loading ? (
          <p style={{ fontSize: 13.5, color: '#64748B' }}>Đang tải danh sách điểm đến...</p>
        ) : items.length === 0 ? (
          <p style={{ fontSize: 13.5, color: '#64748B' }}>Không tìm thấy điểm đến phù hợp.</p>
        ) : (
          <div className={styles.destinationList}>
            {items.map((dest) => (
              <div key={dest.id} className={styles.destinationRowItem}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvePlaceImage(dest.name, dest.provinceName, dest.imageUrl)}
                  alt={dest.name}
                  className={styles.destinationThumbImg}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onSelectDestination(dest)}
                />
                <div className={styles.destinationDetails} style={{ cursor: 'pointer' }} onClick={() => onSelectDestination(dest)}>
                  <h4 className={styles.destinationNameTitle}>{dest.name}</h4>
                  <p className={styles.destinationShortDesc}>
                    {dest.provinceName ? `${dest.provinceName} • ` : ''}
                    {dest.description || 'Điểm đến du lịch'}
                  </p>
                  <div className={styles.destinationPostCountLabel}>
                    {dest.postCount} bài viết • {dest.favoriteCount} quan tâm
                  </div>
                </div>
                <button
                  type="button"
                  className={`${styles.destSaveBookmarkBtn} ${dest.favorited ? styles.destSaveBookmarkBtnActive : ''}`}
                  onClick={() => onToggleFavorite(dest)}
                >
                  <Bookmark size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ReactionsModal({
  postId,
  onClose,
}: {
  postId: string;
  onClose: () => void;
}) {
  const [summary, setSummary] = useState<ReactionSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest<ReactionSummary>(`/posts/${postId}/reactions`)
      .then((res) => {
        if (active) setSummary(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [postId]);

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div className={styles.modalContentCard} style={{ maxWidth: 460, maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 className={styles.modalTitleText}>
            <span>Cảm xúc về bài viết</span>
          </h3>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}>
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <p style={{ fontSize: 13.5, color: '#64748B' }}>Đang tải danh sách tương tác...</p>
        ) : !summary || summary.totalCount === 0 ? (
          <p style={{ fontSize: 13.5, color: '#64748B' }}>Chưa có cảm xúc nào.</p>
        ) : (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
              {Object.entries(summary.counts).map(([type, count]) => {
                const meta = REACTION_MAP[type as ReactionType];
                return (
                  <span
                    key={type}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: '#F1F5F9',
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#334155',
                    }}
                  >
                    <span>{meta?.emoji ?? '👍'}</span>
                    <span>{count}</span>
                  </span>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {summary.users.map((u) => {
                const meta = REACTION_MAP[u.reactionType];
                return (
                  <div key={u.userId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <PublicAvatar author={{ displayName: u.displayName, avatarUrl: u.avatarUrl }} />
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0F172A' }}>{u.displayName}</span>
                    </div>
                    <span style={{ fontSize: 18 }} title={meta?.label}>{meta?.emoji ?? '👍'}</span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ReportDialogModal({
  post,
  onClose,
  onSuccess,
}: {
  post: CommunityPost;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [selectedReason, setSelectedReason] = useState('Spam hoặc quảng cáo không liên quan');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const REASONS = [
    'Spam hoặc quảng cáo không liên quan',
    'Nội dung phản cảm, kích động hoặc độc hại',
    'Thông tin sai lệch hoặc lừa đảo du khách',
    'Xúc phạm cá nhân hoặc tổ chức',
    'Lý do khác',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const fullReason = (note.trim() ? `${selectedReason}: ${note.trim()}` : selectedReason).slice(0, 500);
      await apiRequest(
        `/posts/${post.id}/reports`,
        json('POST', { reason: fullReason, targetType: 'POST' })
      );
      onSuccess();
    } catch (err) {
      setError(message(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div className={styles.modalContentCard} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <h3 className={styles.modalTitleText}>
            <Flag size={18} color="#E11D48" />
            <span>Báo cáo vi phạm nội dung</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94A3B8' }}
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ fontSize: 13.5, color: '#64748B', lineHeight: 1.5, margin: '0 0 14px' }}>
          Vui lòng cho ban kiểm duyệt VISTA biết lý do bài viết này vi phạm tiêu chuẩn cộng đồng:
        </p>

        <form onSubmit={handleSubmit}>
          <div className={styles.reportOptionsStack}>
            {REASONS.map((r) => (
              <label key={r} className={styles.radioRowLabel}>
                <input
                  type="radio"
                  name="reportReason"
                  value={r}
                  checked={selectedReason === r}
                  onChange={() => setSelectedReason(r)}
                />
                <span>{r}</span>
              </label>
            ))}
          </div>

          <textarea
            className={styles.reportNoteTextarea}
            placeholder="Mô tả bổ sung nếu có (không bắt buộc)..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
          />

          {error && (
            <p style={{ color: '#E11D48', fontSize: 13, marginTop: 10 }}>⚠️ {error}</p>
          )}

          <div className={styles.modalActionsRow}>
            <button
              type="button"
              className={styles.btnCancelModal}
              disabled={submitting}
              onClick={onClose}
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className={styles.btnSubmitReport}
              disabled={submitting}
            >
              {submitting ? 'Đang gửi…' : 'Gửi báo cáo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MembersModal({ onClose }: { onClose: () => void }) {
  const [members, setMembers] = useState<CommunityMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest<CommunityMember[]>('/community/members?limit=50')
      .then((res) => {
        if (active) setMembers(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div className={styles.modalContentCard} style={{ maxWidth: 480, maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 className={styles.modalTitleText}>
            <Users size={18} color="#0284C7" />
            <span>Thành viên Cộng đồng VISTA</span>
          </h3>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}>
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <p style={{ fontSize: 13.5, color: '#64748B' }}>Đang tải danh sách thành viên...</p>
        ) : members.length === 0 ? (
          <p style={{ fontSize: 13.5, color: '#64748B' }}>Chưa có thành viên nào.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {members.map((m) => (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: '#F8FAFC',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <PublicAvatar author={{ displayName: m.displayName, avatarUrl: m.avatarUrl }} />
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0F172A' }}>{m.displayName}</span>
                </div>
                <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>
                  {m.postCount} bài viết
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ImageLightboxModal({
  media,
  initialIndex,
  onClose,
}: {
  media: Array<{ id: string; path: string }>;
  initialIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % media.length);
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + media.length) % media.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [media.length, onClose]);

  const current = media[index];
  if (!current) return null;
  const src = current.path.startsWith('http') ? current.path : `${base}${current.path}`;

  return (
    <div className={styles.lightboxBackdrop} onClick={onClose}>
      <button
        type="button"
        onClick={onClose}
        style={{
          position: 'fixed',
          top: 18,
          right: 20,
          width: 40,
          height: 40,
          borderRadius: '50%',
          border: 'none',
          background: 'rgba(255,255,255,0.16)',
          color: '#FFFFFF',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
        aria-label="Đóng"
      >
        <X size={20} />
      </button>

      {media.length > 1 && (
        <button
          type="button"
          className={styles.lightboxNavBtn}
          style={{ left: 20 }}
          onClick={(e) => {
            e.stopPropagation();
            setIndex((i) => (i - 1 + media.length) % media.length);
          }}
          aria-label="Ảnh trước"
        >
          <ChevronRight size={22} style={{ transform: 'rotate(180deg)' }} />
        </button>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`Ảnh ${index + 1}`}
        className={styles.lightboxImg}
        onClick={(e) => e.stopPropagation()}
      />

      {media.length > 1 && (
        <button
          type="button"
          className={styles.lightboxNavBtn}
          style={{ right: 20 }}
          onClick={(e) => {
            e.stopPropagation();
            setIndex((i) => (i + 1) % media.length);
          }}
          aria-label="Ảnh tiếp theo"
        >
          <ChevronRight size={22} />
        </button>
      )}

      <div
        style={{
          position: 'fixed',
          bottom: 20,
          color: '#FFFFFF',
          fontSize: 13.5,
          fontWeight: 600,
          background: 'rgba(15, 23, 42, 0.7)',
          padding: '5px 12px',
          borderRadius: 999,
        }}
      >
        {index + 1} / {media.length}
      </div>
    </div>
  );
}
