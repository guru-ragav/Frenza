import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Database,
  Lock,
  LogOut,
  PackageCheck,
  Plus,
  RefreshCw,
  ShieldCheck,
  Tag,
  Trash2,
  UserPlus,
  UtensilsCrossed,
} from 'lucide-react';
import { ASSETS } from '../assets.js';
import { BRANCHES, BRAND, MENU_CATEGORIES } from '../data.js';
import { auth, googleProvider } from '../firebase';
import {
  BOOTSTRAPPED_OWNER_EMAIL,
  addAdminStaff,
  checkIsCurrentUserAdmin,
  removeAdminStaff,
  removeMenuItem,
  removeOffer,
  saveBranchHours,
  seedDefaultsToFirestore,
  slugifyId,
  subscribeAdmins,
  subscribeOrders,
  updateOrderStatus,
  upsertMenuItem,
  upsertOffer,
} from '../services/firestoreService';
import type {
  AdminStaffMember,
  BranchId,
  FirestoreOrder,
  MenuCategory,
  MenuItem,
  OfferEntry,
  OrderStatus,
} from '../types/restaurant';
import { Heading } from './Heading';

interface AdminPageProps {
  authReady: boolean;
  currentUser: User | null;
  menuItems: MenuItem[];
  offers: OfferEntry[];
  branchHoursById: Record<BranchId, string>;
  menuSource: 'firestore' | 'fallback';
  offersSource: 'firestore' | 'fallback';
  branchesSource: 'firestore' | 'fallback';
  onNavigateHome: () => void;
}

type AdminTab = 'orders' | 'menu' | 'offers' | 'hours';

const ORDER_STATUSES: OrderStatus[] = [
  'received',
  'preparing',
  'out for delivery',
  'delivered',
];

const STATUS_STYLE: Record<OrderStatus, string> = {
  received: 'bg-[#2a2416] text-[#d4a24c] border-[#d4a24c]/45',
  preparing: 'bg-[#2c1c12] text-[#f08b49] border-[#f08b49]/45',
  'out for delivery': 'bg-[#172830] text-[#7cc4e8] border-[#7cc4e8]/45',
  delivered: 'bg-[#14291d] text-[#6ed495] border-[#6ed495]/45',
};

const ASSET_PRESETS = Object.entries(
  ASSETS.dishes as Record<string, { src: string; alt: string }>
);

function createEmptyMenuItem(sortOrder: number): MenuItem {
  const firstAsset = ASSET_PRESETS[0];
  return {
    id: '',
    name: '',
    price: 270,
    pricesByBranch: {
      'kk-nagar': 270,
      sambakulam: 270,
    },
    soldOut: false,
    soldOutByBranch: {
      'kk-nagar': false,
      sambakulam: false,
    },
    description: '',
    portionNote: '',
    category: 'Mandi Platters',
    spiceLevel: 2,
    imageKey: firstAsset ? firstAsset[0] : '',
    image: {
      src: firstAsset ? firstAsset[1].src : '',
      alt: firstAsset ? firstAsset[1].alt : '',
    },
    sortOrder,
  };
}

function createEmptyOffer(sortOrder: number): OfferEntry {
  return {
    id: '',
    title: '',
    badge: 'Limited Offer',
    description: '',
    price: '',
    dates: '',
    featured: false,
    active: true,
    sortOrder,
  };
}

export function AdminPage({
  authReady,
  currentUser,
  menuItems,
  offers,
  branchHoursById,
  menuSource,
  offersSource,
  branchesSource,
  onNavigateHome,
}: AdminPageProps) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  // Status feedback
  const [actionStatus, setActionStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Orders state
  const [orders, setOrders] = useState<FirestoreOrder[]>([]);
  const [ordersError, setOrdersError] = useState('');
  const [orderBranchFilter, setOrderBranchFilter] = useState<'all' | BranchId>(
    'all'
  );
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    'all' | OrderStatus
  >('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Menu editor state
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null);
  const [isNewDish, setIsNewDish] = useState(false);
  const [savingDish, setSavingDish] = useState(false);
  const [confirmDeleteDishId, setConfirmDeleteDishId] = useState<string | null>(
    null
  );

  // Offers editor state
  const [editingOffer, setEditingOffer] = useState<OfferEntry | null>(null);
  const [isNewOffer, setIsNewOffer] = useState(false);
  const [savingOffer, setSavingOffer] = useState(false);
  const [confirmDeleteOfferId, setConfirmDeleteOfferId] = useState<
    string | null
  >(null);

  // Opening hours editor state
  const [hoursDraft, setHoursDraft] = useState<Record<BranchId, string>>({
    'kk-nagar': branchHoursById['kk-nagar'] || '',
    sambakulam: branchHoursById.sambakulam || '',
  });
  const [savingBranchId, setSavingBranchId] = useState<BranchId | null>(null);

  // Staff list (owner only)
  const [staffList, setStaffList] = useState<AdminStaffMember[]>([]);
  const [newStaffUid, setNewStaffUid] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [savingStaff, setSavingStaff] = useState(false);

  const isOwner =
    Boolean(currentUser?.emailVerified) &&
    currentUser?.email === BOOTSTRAPPED_OWNER_EMAIL;

  useEffect(() => {
    setHoursDraft({
      'kk-nagar': branchHoursById['kk-nagar'] || '',
      sambakulam: branchHoursById.sambakulam || '',
    });
  }, [branchHoursById]);

  useEffect(() => {
    let active = true;
    if (!authReady) return;
    if (!currentUser) {
      setIsAdmin(false);
      setCheckingRole(false);
      return;
    }

    setCheckingRole(true);
    void checkIsCurrentUserAdmin().then((allowed) => {
      if (!active) return;
      setIsAdmin(allowed);
      setCheckingRole(false);
    });

    return () => {
      active = false;
    };
  }, [authReady, currentUser]);

  // Real-time orders & staff subscriptions (only when authenticated admin)
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setOrders([]);
      setStaffList([]);
      return;
    }

    const unsubOrders = subscribeOrders(
      (list) => {
        setOrders(list);
        setOrdersError('');
      },
      (msg) => setOrdersError(msg)
    );

    const unsubAdmins = subscribeAdmins(
      (members) => setStaffList(members),
      () => {
        // Non-owner staff may not need staff list errors surfaced loudly
      }
    );

    return () => {
      unsubOrders();
      unsubAdmins();
    };
  }, [authReady, isAdmin]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (orderBranchFilter !== 'all' && order.branchId !== orderBranchFilter) {
        return false;
      }
      if (orderStatusFilter !== 'all' && order.status !== orderStatusFilter) {
        return false;
      }
      return true;
    });
  }, [orders, orderBranchFilter, orderStatusFilter]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setActionStatus({ type, message });
    setTimeout(() => {
      setActionStatus((current) =>
        current?.message === message ? null : current
      );
    }, 4500);
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing.');
      } else {
        setAuthError(
          err instanceof Error ? err.message : 'Google Sign-In failed.'
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasswordLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError('');
    setAuthNotice('');

    if (!loginEmail.trim() || !loginPassword) {
      setAuthError('Enter both staff email and password.');
      return;
    }

    setAuthLoading(true);
    try {
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      setLoginPassword('');
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Email/Password login is not enabled yet in Firebase Console. Enable it under Authentication > Sign-in method > Email/Password, create your staff user under Authentication > Users, or use Google Sign-In above.'
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setAuthError('Invalid email or password.');
      } else {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to sign in.'
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!currentUser) return;
    try {
      await sendEmailVerification(currentUser);
      setAuthNotice(
        'Verification email sent. Verify your email, then sign out and sign back in.'
      );
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Could not send verification email.'
      );
    }
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      await seedDefaultsToFirestore();
      showToast(
        'success',
        'Default menu, offers, and branch hours synced to Firestore.'
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to sync defaults.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingOrderId(orderId);
    try {
      await updateOrderStatus(orderId, nextStatus);
      showToast('success', `Order ${orderId} marked as "${nextStatus}".`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Could not update order status.'
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleQuickToggleSoldOut = async (
    item: MenuItem,
    scope: 'global' | BranchId
  ) => {
    const updated: MenuItem = {
      ...item,
      soldOut: scope === 'global' ? !item.soldOut : item.soldOut,
      soldOutByBranch: {
        ...item.soldOutByBranch,
        ...(scope === 'kk-nagar'
          ? { 'kk-nagar': !item.soldOutByBranch['kk-nagar'] }
          : {}),
        ...(scope === 'sambakulam'
          ? { sambakulam: !item.soldOutByBranch.sambakulam }
          : {}),
      },
    };
    try {
      await upsertMenuItem(updated);
      showToast('success', `Updated availability for ${item.name}.`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to update availability.'
      );
    }
  };

  const handleSaveDish = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingDish) return;
    if (!editingDish.name.trim()) {
      showToast('error', 'Dish name is required.');
      return;
    }

    setSavingDish(true);
    try {
      const nextDish: MenuItem = {
        ...editingDish,
        id: isNewDish
          ? slugifyId(editingDish.id || editingDish.name, 'dish')
          : editingDish.id,
      };
      await upsertMenuItem(nextDish);
      showToast('success', `Saved "${nextDish.name}".`);
      setEditingDish(null);
      setIsNewDish(false);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to save dish.'
      );
    } finally {
      setSavingDish(false);
    }
  };

  const handleDeleteDish = async (itemId: string) => {
    try {
      await removeMenuItem(itemId);
      setConfirmDeleteDishId(null);
      showToast('success', 'Dish deleted from Firestore menu.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to delete dish.'
      );
    }
  };

  const handleSaveOffer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingOffer) return;
    if (
      !editingOffer.title.trim() ||
      !editingOffer.price.trim() ||
      !editingOffer.dates.trim()
    ) {
      showToast('error', 'Offer title, price text, and dates are required.');
      return;
    }

    setSavingOffer(true);
    try {
      const nextOffer: OfferEntry = {
        ...editingOffer,
        id: isNewOffer
          ? slugifyId(editingOffer.id || editingOffer.title, 'offer')
          : editingOffer.id,
      };
      await upsertOffer(nextOffer);
      showToast('success', `Saved offer "${nextOffer.title}".`);
      setEditingOffer(null);
      setIsNewOffer(false);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to save offer.'
      );
    } finally {
      setSavingOffer(false);
    }
  };

  const handleDeleteOffer = async (offerId: string) => {
    try {
      await removeOffer(offerId);
      setConfirmDeleteOfferId(null);
      showToast('success', 'Offer removed.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to delete offer.'
      );
    }
  };

  const handleSaveHours = async (branchId: BranchId, name: string) => {
    setSavingBranchId(branchId);
    try {
      await saveBranchHours(branchId, name, hoursDraft[branchId] || '');
      showToast('success', `Updated opening hours for ${name}.`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to update opening hours.'
      );
    } finally {
      setSavingBranchId(null);
    }
  };

  const handleAddStaff = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newStaffUid.trim() || !newStaffEmail.trim()) {
      showToast('error', 'Both Firebase UID and staff email are required.');
      return;
    }
    setSavingStaff(true);
    try {
      await addAdminStaff(newStaffUid.trim(), newStaffEmail.trim(), 'staff');
      setNewStaffUid('');
      setNewStaffEmail('');
      showToast('success', 'Staff access granted.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Could not add staff user.'
      );
    } finally {
      setSavingStaff(false);
    }
  };

  const needsSeed =
    menuSource === 'fallback' ||
    offersSource === 'fallback' ||
    branchesSource === 'fallback';

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-[#f5f0e8]">
      <header className="sticky top-0 z-30 bg-[#0d0d0d]/90 backdrop-blur-md border-b border-[#d4a24c]/20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="/"
              onClick={(event) => {
                event.preventDefault();
                onNavigateHome();
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-[#a89f91] hover:text-[#f5f0e8] bg-[#151412] border border-[#d4a24c]/20 rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a24c]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Public Site</span>
            </a>
            <Heading
              as="h1"
              center={false}
              className="font-serif text-lg sm:text-xl font-semibold text-[#f5f0e8] truncate"
            >
              {BRAND.name} Staff Admin
            </Heading>
          </div>

          {currentUser && (
            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden sm:inline-block text-xs text-[#a89f91] truncate max-w-[200px]">
                {currentUser.email}
              </span>
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-[#f5f0e8] bg-[#1c1a17] hover:bg-[#26231e] border border-[#d4a24c]/25 rounded-lg cursor-pointer"
              >
                <LogOut className="h-4 w-4 text-[#d4a24c]" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {!authReady || checkingRole ? (
          <div className="max-w-md mx-auto rounded-xl bg-[#151412] border border-[#d4a24c]/20 p-8 text-center">
            <RefreshCw
              className="h-6 w-6 text-[#d4a24c] mx-auto animate-spin"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm text-[#a89f91]">
              Verifying staff session...
            </p>
          </div>
        ) : !currentUser ? (
          <div className="max-w-md mx-auto rounded-xl bg-[#151412] border border-[#d4a24c]/25 p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-2">
              <div className="mx-auto h-11 w-11 rounded-full bg-[#1c1a17] border border-[#d4a24c]/30 flex items-center justify-center">
                <Lock className="h-5 w-5 text-[#d4a24c]" aria-hidden="true" />
              </div>
              <Heading
                as="h2"
                className="font-serif text-2xl sm:text-3xl font-semibold text-[#f5f0e8]"
              >
                Staff Sign In
              </Heading>
              <p className="text-xs sm:text-sm text-[#a89f91]">
                Sign in with an authorized Frenza Mandi account to manage branch menus, offers, hours, and orders.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="rounded-lg bg-[#2a1716] border border-[#8f2524]/60 p-3 text-xs text-[#f5f0e8] flex items-start gap-2"
              >
                <AlertCircle
                  className="h-4 w-4 text-[#e06c5c] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={authLoading}
              onClick={() => void handleGoogleLogin()}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Sign in with Google</span>
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-[#d4a24c]/15" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-[#151412] px-3 text-[#a89f91]">
                  or staff email &amp; password
                </span>
              </div>
            </div>

            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-medium text-[#a89f91] mb-1.5"
                >
                  Staff Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="staff@frenzamandi.in"
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/20 focus:border-[#d4a24c] rounded-lg focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium text-[#a89f91] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/20 focus:border-[#d4a24c] rounded-lg focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-[#f5f0e8] bg-[#1c1a17] hover:bg-[#26231e] border border-[#d4a24c]/30 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {authLoading ? 'Signing in...' : 'Sign in with Password'}
              </button>
            </form>
          </div>
        ) : !isAdmin ? (
          <div className="max-w-lg mx-auto rounded-xl bg-[#151412] border border-[#8f2524]/50 p-6 sm:p-8 space-y-4">
            <Heading
              as="h2"
              center={false}
              className="font-serif text-2xl font-semibold text-[#f5f0e8]"
            >
              {!currentUser.emailVerified
                ? 'Email Verification Required'
                : 'Staff Access Required'}
            </Heading>

            {!currentUser.emailVerified ? (
              <>
                <p className="text-sm text-[#a89f91] leading-relaxed">
                  Your account ({currentUser.email}) must have a verified email before accessing Firestore admin tools.
                </p>
                {authNotice && (
                  <p className="text-xs text-[#6ed495]">{authNotice}</p>
                )}
                {authError && (
                  <p className="text-xs text-[#e06c5c]">{authError}</p>
                )}
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void handleResendVerification()}
                    className="min-h-[42px] px-4 py-2 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg cursor-pointer"
                  >
                    Send verification email
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOut(auth)}
                    className="min-h-[42px] px-4 py-2 text-sm text-[#f5f0e8] bg-[#1c1a17] border border-[#d4a24c]/25 rounded-lg cursor-pointer"
                  >
                    Sign out
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-[#a89f91] leading-relaxed">
                  Signed in as <strong className="text-[#f5f0e8]">{currentUser.email}</strong>, which is not authorized in the staff roster yet. Ask the owner ({BOOTSTRAPPED_OWNER_EMAIL}) to add your User ID below under Opening Hours &amp; Staff.
                </p>
                <div className="rounded-lg bg-[#0d0d0d] border border-[#d4a24c]/15 p-3 text-xs font-mono text-[#d4a24c] break-all">
                  UID: {currentUser.uid}
                </div>
                <button
                  type="button"
                  onClick={() => void signOut(auth)}
                  className="min-h-[42px] px-4 py-2 text-sm font-medium text-[#f5f0e8] bg-[#1c1a17] border border-[#d4a24c]/25 rounded-lg cursor-pointer"
                >
                  Switch account
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {actionStatus && (
              <div
                role="status"
                className={`rounded-xl border px-4 py-3 text-sm flex items-center gap-2.5 ${
                  actionStatus.type === 'success'
                    ? 'bg-[#14291d] border-[#6ed495]/40 text-[#f5f0e8]'
                    : 'bg-[#2a1716] border-[#8f2524]/60 text-[#f5f0e8]'
                }`}
              >
                {actionStatus.type === 'success' ? (
                  <CheckCircle2
                    className="h-4 w-4 text-[#6ed495] shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="h-4 w-4 text-[#e06c5c] shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{actionStatus.message}</span>
              </div>
            )}

            {needsSeed && (
              <div className="rounded-xl bg-[#1c1813] border border-[#d4a24c]/40 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Database
                    className="h-5 w-5 text-[#d4a24c] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <Heading
                      as="h2"
                      center={false}
                      className="font-serif text-lg font-semibold text-[#f5f0e8]"
                    >
                      Initialize Firestore Catalog
                    </Heading>
                    <p className="mt-1 text-xs sm:text-sm text-[#a89f91]">
                      Some collections are currently reading fallback data from src/data.js. Import baseline dishes, offers, and branches into Firestore so you can edit them live.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedDefaults()}
                  className="min-h-[42px] px-4 py-2 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {seeding ? 'Importing...' : 'Import from src/data.js'}
                </button>
              </div>
            )}

            {/* Admin Tabs */}
            <div
              role="tablist"
              aria-label="Admin sections"
              className="flex flex-wrap gap-2 p-1.5 rounded-xl bg-[#151412] border border-[#d4a24c]/15"
            >
              {(
                [
                  { id: 'orders', label: `Orders (${orders.length})`, icon: PackageCheck },
                  { id: 'menu', label: `Menu & Prices (${menuItems.length})`, icon: UtensilsCrossed },
                  { id: 'offers', label: `Offers (${offers.length})`, icon: Tag },
                  { id: 'hours', label: 'Hours & Staff', icon: Clock },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(id)}
                    className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#d4a24c] text-[#0d0d0d] font-semibold'
                        : 'text-[#a89f91] hover:text-[#f5f0e8]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: ORDERS */}
            {activeTab === 'orders' && (
              <section className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <Heading
                    as="h2"
                    center={false}
                    className="font-serif text-2xl sm:text-3xl font-semibold text-[#f5f0e8]"
                  >
                    Incoming Orders
                  </Heading>

                  <div className="flex flex-wrap gap-2">
                    <select
                      aria-label="Filter orders by branch"
                      value={orderBranchFilter}
                      onChange={(e) =>
                        setOrderBranchFilter(e.target.value as 'all' | BranchId)
                      }
                      className="min-h-[40px] px-3 py-1.5 text-xs sm:text-sm text-[#f5f0e8] bg-[#151412] border border-[#d4a24c]/25 rounded-lg focus:outline-none focus:border-[#d4a24c]"
                    >
                      <option value="all">All Branches</option>
                      {BRANCHES.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter orders by status"
                      value={orderStatusFilter}
                      onChange={(e) =>
                        setOrderStatusFilter(
                          e.target.value as 'all' | OrderStatus
                        )
                      }
                      className="min-h-[40px] px-3 py-1.5 text-xs sm:text-sm text-[#f5f0e8] bg-[#151412] border border-[#d4a24c]/25 rounded-lg focus:outline-none focus:border-[#d4a24c]"
                    >
                      <option value="all">All Statuses</option>
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {ordersError && (
                  <p role="alert" className="text-xs text-[#e06c5c]">
                    {ordersError}
                  </p>
                )}

                {filteredOrders.length === 0 ? (
                  <div className="rounded-xl bg-[#151412] border border-[#d4a24c]/15 p-8 text-center text-sm text-[#a89f91]">
                    No orders match the current filters yet. New orders placed from checkout will appear here live.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredOrders.map((order) => (
                      <article
                        key={order.id}
                        className="rounded-xl bg-[#151412] border border-[#d4a24c]/20 p-5 sm:p-6 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Heading
                                as="h3"
                                center={false}
                                className="font-serif text-lg sm:text-xl font-semibold text-[#f5f0e8]"
                              >
                                {order.customerName}
                              </Heading>
                              <span
                                className={`px-2.5 py-0.5 text-xs font-semibold rounded-md border capitalize ${STATUS_STYLE[order.status]}`}
                              >
                                {order.status}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#a89f91] tabular-nums">
                              {order.id} · {order.branchName} · {order.orderType} ·{' '}
                              {new Date(order.createdAtMs).toLocaleString()}
                            </p>
                          </div>

                          <div className="text-left sm:text-right">
                            <p className="tabular-nums text-lg font-semibold text-[#d4a24c]">
                              {BRAND.currency}
                              {order.subtotal}
                            </p>
                            <a
                              href={`tel:+91${order.customerPhone}`}
                              className="text-xs text-[#f5f0e8]/90 hover:text-[#d4a24c] tabular-nums underline underline-offset-2"
                            >
                              {order.customerPhone}
                            </a>
                          </div>
                        </div>

                        {order.deliveryAddress && (
                          <p className="text-xs text-[#f5f0e8]/90 bg-[#0d0d0d] border border-[#d4a24c]/15 rounded-lg p-3">
                            <span className="text-[#a89f91]">Address: </span>
                            {order.deliveryAddress}
                          </p>
                        )}

                        {order.orderNotes && (
                          <p className="text-xs text-[#a89f91]">
                            <strong className="text-[#f5f0e8]">Order notes:</strong>{' '}
                            {order.orderNotes}
                          </p>
                        )}

                        <ul className="space-y-1.5 text-xs sm:text-sm border-t border-[#d4a24c]/15 pt-3">
                          {order.items.map((item, idx) => (
                            <li
                              key={`${order.id}-${item.itemId}-${idx}`}
                              className="flex justify-between gap-4"
                            >
                              <span className="text-[#f5f0e8]/90">
                                {item.name} × {item.quantity}
                                {item.note ? (
                                  <span className="text-[#a89f91]">
                                    {' '}
                                    ({item.note})
                                  </span>
                                ) : null}
                              </span>
                              <span className="tabular-nums text-[#a89f91] shrink-0">
                                {BRAND.currency}
                                {item.lineTotal}
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="pt-3 border-t border-[#d4a24c]/15 flex flex-wrap items-center gap-2">
                          <span className="text-xs text-[#a89f91] mr-1">
                            Update status:
                          </span>
                          {ORDER_STATUSES.map((statusOption) => {
                            const isCurrent = order.status === statusOption;
                            return (
                              <button
                                key={statusOption}
                                type="button"
                                disabled={
                                  isCurrent || updatingOrderId === order.id
                                }
                                onClick={() =>
                                  void handleStatusChange(order.id, statusOption)
                                }
                                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer disabled:cursor-default ${
                                  isCurrent
                                    ? 'bg-[#d4a24c] text-[#0d0d0d] font-semibold'
                                    : 'bg-[#1c1a17] text-[#a89f91] hover:text-[#f5f0e8] border border-[#d4a24c]/20'
                                }`}
                              >
                                {statusOption}
                              </button>
                            );
                          })}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* TAB 2: MENU & PER-BRANCH PRICES */}
            {activeTab === 'menu' && (
              <section className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <Heading
                      as="h2"
                      center={false}
                      className="font-serif text-2xl sm:text-3xl font-semibold text-[#f5f0e8]"
                    >
                      Menu, Branch Pricing &amp; Availability
                    </Heading>
                    <p className="mt-1 text-xs sm:text-sm text-[#a89f91]">
                      Edit dishes, customize prices separately for KK Nagar and Sambakulam, or mark dishes sold out.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsNewDish(true);
                      setEditingDish(createEmptyMenuItem(menuItems.length));
                    }}
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Dish</span>
                  </button>
                </div>

                {editingDish && (
                  <form
                    onSubmit={handleSaveDish}
                    className="rounded-xl bg-[#181613] border border-[#d4a24c]/45 p-5 sm:p-6 space-y-5"
                  >
                    <Heading
                      as="h3"
                      center={false}
                      className="font-serif text-xl font-semibold text-[#f5f0e8]"
                    >
                      {isNewDish ? 'New Dish' : `Edit ${editingDish.name}`}
                    </Heading>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label
                          htmlFor="dish-name"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Dish Name
                        </label>
                        <input
                          id="dish-name"
                          type="text"
                          required
                          maxLength={120}
                          value={editingDish.name}
                          onChange={(e) =>
                            setEditingDish({
                              ...editingDish,
                              name: e.target.value,
                            })
                          }
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/25 rounded-lg"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="dish-category"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Category
                        </label>
                        <select
                          id="dish-category"
                          value={editingDish.category}
                          onChange={(e) =>
                            setEditingDish({
                              ...editingDish,
                              category: e.target.value as MenuCategory,
                            })
                          }
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/25 rounded-lg"
                        >
                          {MENU_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="dish-spice"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Spice Level (1–3)
                        </label>
                        <select
                          id="dish-spice"
                          value={editingDish.spiceLevel}
                          onChange={(e) =>
                            setEditingDish({
                              ...editingDish,
                              spiceLevel: Number(e.target.value),
                            })
                          }
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/25 rounded-lg"
                        >
                          <option value={1}>1 — Mild</option>
                          <option value={2}>2 — Medium</option>
                          <option value={3}>3 — Spicy</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="dish-price-kk"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          KK Nagar Price (₹)
                        </label>
                        <input
                          id="dish-price-kk"
                          type="number"
                          min={0}
                          max={50000}
                          required
                          value={editingDish.pricesByBranch['kk-nagar']}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setEditingDish({
                              ...editingDish,
                              price: val,
                              pricesByBranch: {
                                ...editingDish.pricesByBranch,
                                'kk-nagar': val,
                              },
                            });
                          }}
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/25 rounded-lg tabular-nums"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="dish-price-samb"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Sambakulam Price (₹)
                        </label>
                        <input
                          id="dish-price-samb"
                          type="number"
                          min={0}
                          max={50000}
                          required
                          value={editingDish.pricesByBranch.sambakulam}
                          onChange={(e) =>
                            setEditingDish({
                              ...editingDish,
                              pricesByBranch: {
                                ...editingDish.pricesByBranch,
                                sambakulam: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/25 rounded-lg tabular-nums"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="dish-portion"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Portion Note
                        </label>
                        <input
                          id="dish-portion"
                          type="text"
                          maxLength={100}
                          value={editingDish.portionNote}
                          onChange={(e) =>
                            setEditingDish({
                              ...editingDish,
                              portionNote: e.target.value,
                            })
                          }
                          placeholder="e.g. portion for 2"
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/25 rounded-lg"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="dish-desc"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Description
                        </label>
                        <input
                          id="dish-desc"
                          type="text"
                          maxLength={400}
                          value={editingDish.description}
                          onChange={(e) =>
                            setEditingDish({
                              ...editingDish,
                              description: e.target.value,
                            })
                          }
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/25 rounded-lg"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="dish-image-preset"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Dish Photo Preset
                        </label>
                        <select
                          id="dish-image-preset"
                          value={editingDish.imageKey}
                          onChange={(e) => {
                            const key = e.target.value;
                            const preset = (
                              ASSETS.dishes as Record<
                                string,
                                { src: string; alt: string } | undefined
                              >
                            )[key];
                            setEditingDish({
                              ...editingDish,
                              imageKey: key,
                              image: preset
                                ? { src: preset.src, alt: preset.alt }
                                : editingDish.image,
                            });
                          }}
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/25 rounded-lg"
                        >
                          <option value="">Custom photo URL</option>
                          {ASSET_PRESETS.map(([key]) => (
                            <option key={key} value={key}>
                              {key}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-1 text-xs">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingDish.soldOut}
                          onChange={(e) =>
                            setEditingDish({
                              ...editingDish,
                              soldOut: e.target.checked,
                            })
                          }
                          className="accent-[#d4a24c]"
                        />
                        <span>Sold out (all branches)</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingDish.soldOutByBranch['kk-nagar']}
                          onChange={(e) =>
                            setEditingDish({
                              ...editingDish,
                              soldOutByBranch: {
                                ...editingDish.soldOutByBranch,
                                'kk-nagar': e.target.checked,
                              },
                            })
                          }
                          className="accent-[#d4a24c]"
                        />
                        <span>Sold out at KK Nagar</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingDish.soldOutByBranch.sambakulam}
                          onChange={(e) =>
                            setEditingDish({
                              ...editingDish,
                              soldOutByBranch: {
                                ...editingDish.soldOutByBranch,
                                sambakulam: e.target.checked,
                              },
                            })
                          }
                          className="accent-[#d4a24c]"
                        />
                        <span>Sold out at Sambakulam</span>
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={savingDish}
                        className="min-h-[42px] px-5 py-2 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] disabled:opacity-60 rounded-lg cursor-pointer"
                      >
                        {savingDish ? 'Saving...' : 'Save Dish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDish(null);
                          setIsNewDish(false);
                        }}
                        className="min-h-[42px] px-5 py-2 text-sm font-medium text-[#f5f0e8] bg-[#1c1a17] border border-[#d4a24c]/25 rounded-lg cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-3">
                  {menuItems.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl bg-[#151412] border border-[#d4a24c]/15 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Heading
                            as="h3"
                            center={false}
                            className="font-serif text-lg font-semibold text-[#f5f0e8]"
                          >
                            {item.name}
                          </Heading>
                          <span className="text-xs text-[#a89f91]">
                            {item.category}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#d4a24c] tabular-nums">
                          KK Nagar: {BRAND.currency}
                          {item.pricesByBranch['kk-nagar']} · Sambakulam:{' '}
                          {BRAND.currency}
                          {item.pricesByBranch.sambakulam}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void handleQuickToggleSoldOut(item, 'kk-nagar')
                          }
                          className={`min-h-[36px] px-3 py-1 text-xs font-medium rounded-lg border cursor-pointer ${
                            item.soldOutByBranch['kk-nagar'] || item.soldOut
                              ? 'bg-[#2a1716] border-[#8f2524]/70 text-[#e06c5c]'
                              : 'bg-[#1c1a17] border-[#d4a24c]/20 text-[#a89f91] hover:text-[#f5f0e8]'
                          }`}
                        >
                          KK Nagar:{' '}
                          {item.soldOutByBranch['kk-nagar'] || item.soldOut
                            ? 'Sold Out'
                            : 'In Stock'}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void handleQuickToggleSoldOut(item, 'sambakulam')
                          }
                          className={`min-h-[36px] px-3 py-1 text-xs font-medium rounded-lg border cursor-pointer ${
                            item.soldOutByBranch.sambakulam || item.soldOut
                              ? 'bg-[#2a1716] border-[#8f2524]/70 text-[#e06c5c]'
                              : 'bg-[#1c1a17] border-[#d4a24c]/20 text-[#a89f91] hover:text-[#f5f0e8]'
                          }`}
                        >
                          Sambakulam:{' '}
                          {item.soldOutByBranch.sambakulam || item.soldOut
                            ? 'Sold Out'
                            : 'In Stock'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setIsNewDish(false);
                            setEditingDish(item);
                          }}
                          className="min-h-[36px] px-3.5 py-1 text-xs font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg cursor-pointer"
                        >
                          Edit
                        </button>

                        {confirmDeleteDishId === item.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleDeleteDish(item.id)}
                              className="min-h-[36px] px-3 py-1 text-xs font-semibold bg-[#8f2524] text-[#f5f0e8] rounded-lg cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDishId(null)}
                              className="min-h-[36px] px-2.5 py-1 text-xs text-[#a89f91] bg-[#1c1a17] rounded-lg cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDishId(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[#a89f91] hover:text-[#e06c5c] bg-[#1c1a17] rounded-lg cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* TAB 3: OFFERS */}
            {activeTab === 'offers' && (
              <section className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <Heading
                    as="h2"
                    center={false}
                    className="font-serif text-2xl sm:text-3xl font-semibold text-[#f5f0e8]"
                  >
                    Promotional Offers
                  </Heading>

                  <button
                    type="button"
                    onClick={() => {
                      setIsNewOffer(true);
                      setEditingOffer(createEmptyOffer(offers.length));
                    }}
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Offer</span>
                  </button>
                </div>

                {editingOffer && (
                  <form
                    onSubmit={handleSaveOffer}
                    className="rounded-xl bg-[#181613] border border-[#d4a24c]/45 p-5 sm:p-6 space-y-4"
                  >
                    <Heading
                      as="h3"
                      center={false}
                      className="font-serif text-xl font-semibold text-[#f5f0e8]"
                    >
                      {isNewOffer ? 'New Offer' : `Edit ${editingOffer.title}`}
                    </Heading>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="offer-title"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Offer Title
                        </label>
                        <input
                          id="offer-title"
                          type="text"
                          required
                          maxLength={140}
                          value={editingOffer.title}
                          onChange={(e) =>
                            setEditingOffer({
                              ...editingOffer,
                              title: e.target.value,
                            })
                          }
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/25 rounded-lg"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="offer-badge"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Badge Label
                        </label>
                        <input
                          id="offer-badge"
                          type="text"
                          maxLength={60}
                          value={editingOffer.badge}
                          onChange={(e) =>
                            setEditingOffer({
                              ...editingOffer,
                              badge: e.target.value,
                            })
                          }
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/25 rounded-lg"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="offer-price"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Price Text
                        </label>
                        <input
                          id="offer-price"
                          type="text"
                          required
                          maxLength={100}
                          value={editingOffer.price}
                          onChange={(e) =>
                            setEditingOffer({
                              ...editingOffer,
                              price: e.target.value,
                            })
                          }
                          placeholder="e.g. ₹399 per person"
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/25 rounded-lg"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="offer-dates"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Valid Dates
                        </label>
                        <input
                          id="offer-dates"
                          type="text"
                          required
                          maxLength={120}
                          value={editingOffer.dates}
                          onChange={(e) =>
                            setEditingOffer({
                              ...editingOffer,
                              dates: e.target.value,
                            })
                          }
                          placeholder="e.g. Weekdays · 12 PM to 4 PM"
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/25 rounded-lg"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="offer-desc"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Description
                        </label>
                        <textarea
                          id="offer-desc"
                          rows={2}
                          maxLength={400}
                          value={editingOffer.description}
                          onChange={(e) =>
                            setEditingOffer({
                              ...editingOffer,
                              description: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/25 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-5 text-xs">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingOffer.active}
                          onChange={(e) =>
                            setEditingOffer({
                              ...editingOffer,
                              active: e.target.checked,
                            })
                          }
                          className="accent-[#d4a24c]"
                        />
                        <span>Visible on public site</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingOffer.featured}
                          onChange={(e) =>
                            setEditingOffer({
                              ...editingOffer,
                              featured: e.target.checked,
                            })
                          }
                          className="accent-[#d4a24c]"
                        />
                        <span>Featured banner</span>
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={savingOffer}
                        className="min-h-[42px] px-5 py-2 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] disabled:opacity-60 rounded-lg cursor-pointer"
                      >
                        {savingOffer ? 'Saving...' : 'Save Offer'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingOffer(null);
                          setIsNewOffer(false);
                        }}
                        className="min-h-[42px] px-5 py-2 text-sm font-medium text-[#f5f0e8] bg-[#1c1a17] border border-[#d4a24c]/25 rounded-lg cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-3">
                  {offers.map((offer) => (
                    <article
                      key={offer.id}
                      className="rounded-xl bg-[#151412] border border-[#d4a24c]/15 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Heading
                            as="h3"
                            center={false}
                            className="font-serif text-lg font-semibold text-[#f5f0e8]"
                          >
                            {offer.title}
                          </Heading>
                          {!offer.active && (
                            <span className="text-[11px] px-2 py-0.5 rounded bg-[#2a1716] text-[#e06c5c]">
                              Hidden
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#d4a24c]">
                          {offer.price} · {offer.dates}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewOffer(false);
                            setEditingOffer(offer);
                          }}
                          className="min-h-[36px] px-3.5 py-1 text-xs font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg cursor-pointer"
                        >
                          Edit
                        </button>
                        {confirmDeleteOfferId === offer.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleDeleteOffer(offer.id)}
                              className="min-h-[36px] px-3 py-1 text-xs font-semibold bg-[#8f2524] text-[#f5f0e8] rounded-lg cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteOfferId(null)}
                              className="min-h-[36px] px-2.5 py-1 text-xs text-[#a89f91] bg-[#1c1a17] rounded-lg cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteOfferId(offer.id)}
                            aria-label={`Delete ${offer.title}`}
                            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[#a89f91] hover:text-[#e06c5c] bg-[#1c1a17] rounded-lg cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* TAB 4: OPENING HOURS & STAFF */}
            {activeTab === 'hours' && (
              <section className="space-y-8">
                <div className="space-y-4">
                  <Heading
                    as="h2"
                    center={false}
                    className="font-serif text-2xl sm:text-3xl font-semibold text-[#f5f0e8]"
                  >
                    Branch Opening Hours
                  </Heading>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {BRANCHES.map((branch) => {
                      const bId = branch.id as BranchId;
                      return (
                        <div
                          key={branch.id}
                          className="rounded-xl bg-[#151412] border border-[#d4a24c]/20 p-5 space-y-4"
                        >
                          <Heading
                            as="h3"
                            center={false}
                            className="font-serif text-xl font-semibold text-[#f5f0e8]"
                          >
                            {branch.name}
                          </Heading>
                          <div>
                            <label
                              htmlFor={`hours-${branch.id}`}
                              className="block text-xs font-medium text-[#a89f91] mb-1.5"
                            >
                              Opening Hours
                            </label>
                            <input
                              id={`hours-${branch.id}`}
                              type="text"
                              maxLength={160}
                              value={hoursDraft[bId]}
                              onChange={(e) =>
                                setHoursDraft((prev) => ({
                                  ...prev,
                                  [bId]: e.target.value,
                                }))
                              }
                              placeholder="e.g. Daily · 12:00 PM – 11:00 PM"
                              className="w-full min-h-[42px] px-3.5 py-2 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/20 focus:border-[#d4a24c] rounded-lg focus:outline-none"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={savingBranchId === bId}
                            onClick={() =>
                              void handleSaveHours(bId, branch.name)
                            }
                            className="min-h-[40px] px-4 py-2 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] disabled:opacity-60 rounded-lg cursor-pointer"
                          >
                            {savingBranchId === bId
                              ? 'Saving...'
                              : `Save ${branch.name} Hours`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {isOwner && (
                  <div className="space-y-4 pt-4 border-t border-[#d4a24c]/15">
                    <Heading
                      as="h2"
                      center={false}
                      className="font-serif text-2xl font-semibold text-[#f5f0e8]"
                    >
                      Staff Access Roster
                    </Heading>
                    <p className="text-xs sm:text-sm text-[#a89f91]">
                      Owner ({BOOTSTRAPPED_OWNER_EMAIL}) is always authorized. Add verified staff Firebase Auth UIDs below.
                    </p>

                    <form
                      onSubmit={handleAddStaff}
                      className="rounded-xl bg-[#151412] border border-[#d4a24c]/20 p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
                    >
                      <div>
                        <label
                          htmlFor="staff-uid"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Firebase User UID
                        </label>
                        <input
                          id="staff-uid"
                          type="text"
                          required
                          value={newStaffUid}
                          onChange={(e) => setNewStaffUid(e.target.value)}
                          placeholder="Staff UID"
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/20 rounded-lg"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="staff-email"
                          className="block text-xs font-medium text-[#a89f91] mb-1.5"
                        >
                          Verified Staff Email
                        </label>
                        <input
                          id="staff-email"
                          type="email"
                          required
                          value={newStaffEmail}
                          onChange={(e) => setNewStaffEmail(e.target.value)}
                          placeholder="staff@frenzamandi.in"
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm text-[#f5f0e8] bg-[#0d0d0d] border border-[#d4a24c]/20 rounded-lg"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={savingStaff}
                        className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-[#0d0d0d] bg-[#d4a24c] hover:bg-[#e4b868] rounded-lg cursor-pointer"
                      >
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                        <span>{savingStaff ? 'Adding...' : 'Add Staff'}</span>
                      </button>
                    </form>

                    {staffList.length > 0 && (
                      <div className="space-y-2">
                        {staffList.map((member) => (
                          <div
                            key={member.uid}
                            className="rounded-lg bg-[#151412] border border-[#d4a24c]/15 px-4 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm"
                          >
                            <div>
                              <p className="text-[#f5f0e8] font-medium">
                                {member.email}
                              </p>
                              <p className="text-[#a89f91] font-mono text-xs">
                                {member.uid}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void removeAdminStaff(member.uid)}
                              className="min-h-[34px] px-3 py-1 text-xs text-[#e06c5c] bg-[#2a1716] rounded-md cursor-pointer"
                            >
                              Revoke
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
