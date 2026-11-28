import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { ASSETS } from '../assets.js';
import { BRANCHES, HOURS, MENU_ITEMS, offers as DEFAULT_OFFERS } from '../data.js';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import type {
  AdminStaffMember,
  BranchId,
  BranchInfo,
  FirestoreOrder,
  MenuCategory,
  MenuItem,
  OfferEntry,
  OrderLineItem,
  OrderStatus,
  OrderType,
} from '../types/restaurant';

const ALLOWED_CATEGORIES: MenuCategory[] = [
  'Mandi Platters',
  'Al Faham Grills',
  'Mutton',
  'Sides',
  'Drinks',
];

const ALLOWED_BRANCH_IDS: BranchId[] = ['kk-nagar', 'sambakulam'];

export const BOOTSTRAPPED_OWNER_EMAIL = 'guru42ragav@gmail.com';

export function slugifyId(input: string, fallbackPrefix = 'item'): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function resolveImageAsset(
  imageKey: string,
  imageSrc: string,
  imageAlt: string,
  name: string
): { imageKey: string; src: string; alt: string } {
  const assetMap = ASSETS.dishes as Record<
    string,
    { src: string; alt: string } | undefined
  >;
  const matchedAsset = imageKey ? assetMap[imageKey] : undefined;
  return {
    imageKey: clampString(imageKey, 100),
    src: clampString(imageSrc || matchedAsset?.src || '', 500),
    alt: clampString(imageAlt || matchedAsset?.alt || `${name} platter`, 250),
  };
}

export function getDefaultMenuItems(): MenuItem[] {
  return MENU_ITEMS.map((item, idx) => {
    const basePrice = clampNumber(item.price, 0, 50000, 0);
    return {
      id: item.id,
      name: item.name,
      price: basePrice,
      pricesByBranch: {
        'kk-nagar': basePrice,
        sambakulam: basePrice,
      },
      soldOut: false,
      soldOutByBranch: {
        'kk-nagar': false,
        sambakulam: false,
      },
      description: item.description || '',
      portionNote: item.portionNote || '',
      category: (ALLOWED_CATEGORIES.includes(item.category as MenuCategory)
        ? item.category
        : 'Mandi Platters') as MenuCategory,
      spiceLevel: clampNumber(item.spiceLevel, 1, 3, 2),
      imageKey: item.id,
      image: {
        src: item.image?.src || '',
        alt: item.image?.alt || item.name,
      },
      sortOrder: idx,
    };
  });
}

export function getDefaultOffers(): OfferEntry[] {
  return DEFAULT_OFFERS.map((offer, idx) => ({
    id: offer.id,
    title: offer.title,
    badge: offer.badge || '',
    description: offer.description || '',
    price: offer.price,
    dates: offer.dates,
    featured: Boolean(offer.featured),
    active: true,
    sortOrder: idx,
  }));
}

export function getDefaultBranchHours(): Record<BranchId, string> {
  return {
    'kk-nagar':
      BRANCHES.find((b) => b.id === 'kk-nagar')?.hours || HOURS.schedule || '',
    sambakulam:
      BRANCHES.find((b) => b.id === 'sambakulam')?.hours || HOURS.schedule || '',
  };
}

export function getMergedBranches(
  branchHoursById: Record<BranchId, string>
): BranchInfo[] {
  return BRANCHES.map((branch) => {
    const branchId = branch.id as BranchId;
    return {
      ...branch,
      id: branchId,
      hours: branchHoursById[branchId] ?? branch.hours ?? HOURS.schedule ?? '',
    };
  });
}

export function getItemPriceForBranch(item: MenuItem, branchId: string): number {
  if (branchId === 'kk-nagar' || branchId === 'sambakulam') {
    const branchPrice = item.pricesByBranch?.[branchId];
    if (typeof branchPrice === 'number' && Number.isFinite(branchPrice)) {
      return branchPrice;
    }
  }
  return item.price;
}

export function isItemSoldOutForBranch(
  item: MenuItem,
  branchId: string
): boolean {
  if (item.soldOut) return true;
  if (branchId === 'kk-nagar' || branchId === 'sambakulam') {
    return Boolean(item.soldOutByBranch?.[branchId]);
  }
  return false;
}

function parseMenuItemDoc(id: string, raw: Record<string, unknown>): MenuItem {
  const basePrice = clampNumber(raw.price, 0, 50000, 0);
  const rawPrices =
    raw.pricesByBranch && typeof raw.pricesByBranch === 'object'
      ? (raw.pricesByBranch as Record<string, unknown>)
      : {};
  const rawSoldOut =
    raw.soldOutByBranch && typeof raw.soldOutByBranch === 'object'
      ? (raw.soldOutByBranch as Record<string, unknown>)
      : {};

  const name = clampString(raw.name, 120) || 'Unnamed Dish';
  const resolvedImage = resolveImageAsset(
    clampString(raw.imageKey, 100),
    clampString(raw.imageSrc, 500),
    clampString(raw.imageAlt, 250),
    name
  );

  const category = ALLOWED_CATEGORIES.includes(raw.category as MenuCategory)
    ? (raw.category as MenuCategory)
    : 'Mandi Platters';

  return {
    id,
    name,
    price: basePrice,
    pricesByBranch: {
      'kk-nagar': clampNumber(rawPrices['kk-nagar'], 0, 50000, basePrice),
      sambakulam: clampNumber(rawPrices['sambakulam'], 0, 50000, basePrice),
    },
    soldOut: Boolean(raw.soldOut),
    soldOutByBranch: {
      'kk-nagar': Boolean(rawSoldOut['kk-nagar']),
      sambakulam: Boolean(rawSoldOut['sambakulam']),
    },
    description: clampString(raw.description, 400),
    portionNote: clampString(raw.portionNote, 100),
    category,
    spiceLevel: clampNumber(raw.spiceLevel, 1, 3, 2),
    imageKey: resolvedImage.imageKey,
    image: {
      src: resolvedImage.src,
      alt: resolvedImage.alt,
    },
    sortOrder: clampNumber(raw.sortOrder, 0, 1000, 0),
  };
}

function parseOfferDoc(id: string, raw: Record<string, unknown>): OfferEntry {
  return {
    id,
    title: clampString(raw.title, 140) || 'Special Offer',
    badge: clampString(raw.badge, 60),
    description: clampString(raw.description, 400),
    price: clampString(raw.price, 100) || 'Ask branch for details',
    dates: clampString(raw.dates, 120) || 'Limited period',
    featured: Boolean(raw.featured),
    active: raw.active !== false,
    sortOrder: clampNumber(raw.sortOrder, 0, 1000, 0),
  };
}

function toEpochMs(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export interface PublicCatalogState {
  menuItems: MenuItem[];
  offers: OfferEntry[];
  branchHoursById: Record<BranchId, string>;
  menuSource: 'firestore' | 'fallback';
  offersSource: 'firestore' | 'fallback';
  branchesSource: 'firestore' | 'fallback';
}

export function subscribePublicCatalog(
  onUpdate: (partial: Partial<PublicCatalogState>) => void,
  onWarning?: (message: string) => void
): Unsubscribe {
  const unsubMenu = onSnapshot(
    query(collection(db, 'menuItems'), orderBy('sortOrder', 'asc')),
    (snapshot) => {
      if (snapshot.empty) {
        onUpdate({
          menuItems: getDefaultMenuItems(),
          menuSource: 'fallback',
        });
        return;
      }
      const items = snapshot.docs.map((docSnap) =>
        parseMenuItemDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
      );
      onUpdate({
        menuItems: items,
        menuSource: 'firestore',
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'menuItems');
      } catch (err) {
        onWarning?.(err instanceof Error ? err.message : 'Unable to sync menu.');
      }
      onUpdate({
        menuItems: getDefaultMenuItems(),
        menuSource: 'fallback',
      });
    }
  );

  const unsubOffers = onSnapshot(
    query(collection(db, 'offers'), orderBy('sortOrder', 'asc')),
    (snapshot) => {
      if (snapshot.empty) {
        onUpdate({
          offers: getDefaultOffers(),
          offersSource: 'fallback',
        });
        return;
      }
      const list = snapshot.docs.map((docSnap) =>
        parseOfferDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
      );
      onUpdate({
        offers: list,
        offersSource: 'firestore',
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'offers');
      } catch (err) {
        onWarning?.(err instanceof Error ? err.message : 'Unable to sync offers.');
      }
      onUpdate({
        offers: getDefaultOffers(),
        offersSource: 'fallback',
      });
    }
  );

  const unsubBranches = onSnapshot(
    collection(db, 'branches'),
    (snapshot) => {
      if (snapshot.empty) {
        onUpdate({
          branchHoursById: getDefaultBranchHours(),
          branchesSource: 'fallback',
        });
        return;
      }
      const defaults = getDefaultBranchHours();
      const nextHours: Record<BranchId, string> = { ...defaults };
      snapshot.docs.forEach((docSnap) => {
        if (docSnap.id === 'kk-nagar' || docSnap.id === 'sambakulam') {
          const data = docSnap.data() as Record<string, unknown>;
          nextHours[docSnap.id] = clampString(data.hours, 160);
        }
      });
      onUpdate({
        branchHoursById: nextHours,
        branchesSource: 'firestore',
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'branches');
      } catch (err) {
        onWarning?.(
          err instanceof Error ? err.message : 'Unable to sync branch hours.'
        );
      }
      onUpdate({
        branchHoursById: getDefaultBranchHours(),
        branchesSource: 'fallback',
      });
    }
  );

  return () => {
    unsubMenu();
    unsubOffers();
    unsubBranches();
  };
}

function sanitizeMenuPayload(item: MenuItem) {
  const safeId = slugifyId(item.id || item.name, 'dish');
  const safeName = clampString(item.name, 120) || 'Dish';
  const basePrice = clampNumber(item.price, 0, 50000, 0);
  const kkPrice = clampNumber(
    item.pricesByBranch?.['kk-nagar'],
    0,
    50000,
    basePrice
  );
  const sambPrice = clampNumber(
    item.pricesByBranch?.sambakulam,
    0,
    50000,
    basePrice
  );
  const resolvedImage = resolveImageAsset(
    item.imageKey,
    item.image?.src || '',
    item.image?.alt || '',
    safeName
  );
  const category = ALLOWED_CATEGORIES.includes(item.category)
    ? item.category
    : 'Mandi Platters';

  return {
    id: safeId,
    name: safeName,
    price: basePrice,
    pricesByBranch: {
      'kk-nagar': kkPrice,
      sambakulam: sambPrice,
    },
    soldOut: Boolean(item.soldOut),
    soldOutByBranch: {
      'kk-nagar': Boolean(item.soldOutByBranch?.['kk-nagar']),
      sambakulam: Boolean(item.soldOutByBranch?.sambakulam),
    },
    description: clampString(item.description, 400),
    portionNote: clampString(item.portionNote, 100),
    category,
    spiceLevel: clampNumber(item.spiceLevel, 1, 3, 2),
    imageKey: resolvedImage.imageKey,
    imageSrc: resolvedImage.src,
    imageAlt: resolvedImage.alt,
    sortOrder: clampNumber(item.sortOrder, 0, 1000, 0),
    updatedAt: serverTimestamp(),
  };
}

function sanitizeOfferPayload(offer: OfferEntry) {
  const safeId = slugifyId(offer.id || offer.title, 'offer');
  return {
    id: safeId,
    title: clampString(offer.title, 140) || 'Offer',
    badge: clampString(offer.badge, 60),
    description: clampString(offer.description, 400),
    price: clampString(offer.price, 100) || 'See branch for pricing',
    dates: clampString(offer.dates, 120) || 'Limited period',
    featured: Boolean(offer.featured),
    active: Boolean(offer.active),
    sortOrder: clampNumber(offer.sortOrder, 0, 1000, 0),
    updatedAt: serverTimestamp(),
  };
}

export async function seedDefaultsToFirestore(): Promise<void> {
  const batch = writeBatch(db);

  getDefaultMenuItems().forEach((item) => {
    const payload = sanitizeMenuPayload(item);
    batch.set(doc(db, 'menuItems', payload.id), payload);
  });

  getDefaultOffers().forEach((offer) => {
    const payload = sanitizeOfferPayload(offer);
    batch.set(doc(db, 'offers', payload.id), payload);
  });

  BRANCHES.forEach((branch) => {
    const safeId = branch.id as BranchId;
    batch.set(doc(db, 'branches', safeId), {
      id: safeId,
      name: clampString(branch.name, 80),
      hours: clampString(branch.hours || HOURS.schedule || '', 160),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'menuItems,offers,branches');
  }
}

export async function upsertMenuItem(item: MenuItem): Promise<string> {
  const payload = sanitizeMenuPayload(item);
  const path = `menuItems/${payload.id}`;
  try {
    await setDoc(doc(db, 'menuItems', payload.id), payload);
    return payload.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeMenuItem(itemId: string): Promise<void> {
  const safeId = slugifyId(itemId);
  const path = `menuItems/${safeId}`;
  try {
    await deleteDoc(doc(db, 'menuItems', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertOffer(offer: OfferEntry): Promise<string> {
  const payload = sanitizeOfferPayload(offer);
  const path = `offers/${payload.id}`;
  try {
    await setDoc(doc(db, 'offers', payload.id), payload);
    return payload.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeOffer(offerId: string): Promise<void> {
  const safeId = slugifyId(offerId);
  const path = `offers/${safeId}`;
  try {
    await deleteDoc(doc(db, 'offers', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveBranchHours(
  branchId: BranchId,
  name: string,
  hours: string
): Promise<void> {
  const safeBranchId = ALLOWED_BRANCH_IDS.includes(branchId)
    ? branchId
    : 'kk-nagar';
  const path = `branches/${safeBranchId}`;
  try {
    await setDoc(doc(db, 'branches', safeBranchId), {
      id: safeBranchId,
      name: clampString(name, 80) || safeBranchId,
      hours: clampString(hours, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createFirestoreOrder(input: {
  branchId: BranchId;
  branchName: string;
  orderType: OrderType;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  orderNotes: string;
  items: OrderLineItem[];
  subtotal: number;
}): Promise<string> {
  const randomSuffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  const orderId = `FM-${Date.now()}-${randomSuffix}`;
  const safePhoneDigits = input.customerPhone.replace(/\D/g, '').slice(-10);

  const boundedItems = input.items.slice(0, 30).map((entry) => ({
    itemId: clampString(entry.itemId, 100) || 'item',
    name: clampString(entry.name, 120) || 'Dish',
    quantity: clampNumber(entry.quantity, 1, 100, 1),
    unitPrice: clampNumber(entry.unitPrice, 0, 50000, 0),
    lineTotal: clampNumber(entry.lineTotal, 0, 1000000, 0),
    note: clampString(entry.note, 160),
  }));

  const payload = {
    id: orderId,
    branchId: ALLOWED_BRANCH_IDS.includes(input.branchId)
      ? input.branchId
      : 'kk-nagar',
    branchName: clampString(input.branchName, 80) || 'KK Nagar',
    orderType: input.orderType,
    status: 'received' as const,
    customerName: clampString(input.customerName, 100),
    customerPhone: safePhoneDigits,
    deliveryAddress:
      input.orderType === 'Delivery'
        ? clampString(input.deliveryAddress, 350)
        : '',
    orderNotes: clampString(input.orderNotes, 300),
    items: boundedItems,
    subtotal: clampNumber(input.subtotal, 0, 1000000, 0),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const path = `orders/${orderId}`;
  try {
    await setDoc(doc(db, 'orders', orderId), payload);
    return orderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeOrders(
  onOrders: (orders: FirestoreOrder[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'orders'), orderBy('createdAt', 'desc')),
    (snapshot) => {
      const orders: FirestoreOrder[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        const rawItems = Array.isArray(data.items) ? data.items : [];
        const items: OrderLineItem[] = rawItems.map((entry) => {
          const itemObj =
            entry && typeof entry === 'object'
              ? (entry as Record<string, unknown>)
              : {};
          return {
            itemId: clampString(itemObj.itemId, 100),
            name: clampString(itemObj.name, 120),
            quantity: clampNumber(itemObj.quantity, 1, 100, 1),
            unitPrice: clampNumber(itemObj.unitPrice, 0, 50000, 0),
            lineTotal: clampNumber(itemObj.lineTotal, 0, 1000000, 0),
            note: clampString(itemObj.note, 160),
          };
        });

        return {
          id: docSnap.id,
          branchId:
            data.branchId === 'sambakulam' ? 'sambakulam' : 'kk-nagar',
          branchName: clampString(data.branchName, 80) || 'KK Nagar',
          orderType: (data.orderType as OrderType) || 'Delivery',
          status: (data.status as OrderStatus) || 'received',
          customerName: clampString(data.customerName, 100),
          customerPhone: clampString(data.customerPhone, 10),
          deliveryAddress: clampString(data.deliveryAddress, 350),
          orderNotes: clampString(data.orderNotes, 300),
          items,
          subtotal: clampNumber(data.subtotal, 0, 1000000, 0),
          createdAtMs: toEpochMs(data.createdAt),
          updatedAtMs: toEpochMs(data.updatedAt),
        };
      });
      onOrders(orders);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      } catch (err) {
        onError(
          err instanceof Error ? err.message : 'Unable to load orders.'
        );
      }
    }
  );
}

export async function updateOrderStatus(
  orderId: string,
  nextStatus: OrderStatus
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkIsCurrentUserAdmin(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_OWNER_EMAIL) return true;

  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, path);
    } catch {
      return false;
    }
  }
}

export function subscribeAdmins(
  onAdmins: (members: AdminStaffMember[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'admins'),
    (snapshot) => {
      const members: AdminStaffMember[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        return {
          uid: docSnap.id,
          email: clampString(data.email, 150),
          role: data.role === 'owner' ? 'owner' : 'staff',
        };
      });
      onAdmins(members);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'admins');
      } catch (err) {
        onError(err instanceof Error ? err.message : 'Unable to load staff list.');
      }
    }
  );
}

export async function addAdminStaff(
  uid: string,
  email: string,
  role: 'staff' | 'owner'
): Promise<void> {
  const safeUid = uid.trim();
  const path = `admins/${safeUid}`;
  try {
    await setDoc(doc(db, 'admins', safeUid), {
      uid: safeUid,
      email: clampString(email, 150),
      role,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminStaff(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
